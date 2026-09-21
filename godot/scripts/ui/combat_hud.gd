class_name CombatHud
extends CanvasLayer
## Phaser-style combat HUD: survival timer, segmented heat, gear + skill CDs.

const HeatSegmentFillScript := preload("res://scripts/ui/heat_segment_fill.gd")

## Phaser GameHUD per-segment from→to gradient stops (Yellow → Orange → Red → Purple).
static func _seg_gradient(i: int) -> PackedColorArray:
	match i:
		0:
			return PackedColorArray([Color(0.99, 0.93, 0.35), Color(0.98, 0.88, 0.22)])
		1:
			return PackedColorArray([Color(0.98, 0.88, 0.22), Color(0.99, 0.72, 0.35)])
		2:
			return PackedColorArray([Color(0.99, 0.72, 0.35), Color(0.98, 0.55, 0.15)])
		3:
			return PackedColorArray([Color(0.98, 0.55, 0.15), Color(0.97, 0.4, 0.3)])
		4:
			return PackedColorArray([Color(0.97, 0.4, 0.3), Color(0.94, 0.25, 0.25)])
		5:
			return PackedColorArray([Color(0.94, 0.25, 0.25), Color(0.88, 0.15, 0.2)])
		6:
			return PackedColorArray([Color(0.88, 0.15, 0.2), Color(0.75, 0.1, 0.2)])
		7:
			return PackedColorArray([Color(0.75, 0.1, 0.2), Color(0.55, 0.08, 0.25)])
		8:
			return PackedColorArray([Color(0.55, 0.08, 0.25), Color(0.5, 0.15, 0.55)])
		_:
			return PackedColorArray([Color(0.58, 0.25, 0.75), Color(0.25, 0.05, 0.35)])


const SEG_COLORS: Array[Color] = [
	Color(1.0, 0.95, 0.35),
	Color(1.0, 0.75, 0.25),
	Color(1.0, 0.55, 0.2),
	Color(1.0, 0.4, 0.25),
	Color(0.95, 0.25, 0.25),
	Color(0.85, 0.15, 0.2),
	Color(0.7, 0.1, 0.2),
	Color(0.55, 0.08, 0.25),
	Color(0.45, 0.1, 0.45),
	Color(0.55, 0.2, 0.75),
]

const SkillCdConicScript := preload("res://scripts/ui/skill_cd_conic.gd")

var _timer_label: Label
var _timer_title: Label
var _score_title: Label
var _score_value: Label
var _mult_total: PanelContainer
var _mult_heat: PanelContainer
var _mult_overload: PanelContainer
var _mult_ice: PanelContainer
var _heat_title: Label
var _heat_value: Label
var _heat_status: Label
var _status_row: HBoxContainer
var _heat_status_pulse := false
var _ice_status_pulse := false
var _segments_box: HBoxContainer
var _segment_fills: Array = [] # HeatSegmentFillScript instances
var _segment_slots: Array[Control] = []
var _segment_frames: Array[PanelContainer] = []
const HEAT_SEGMENT_SKEW_DEG := -12.0
var _heat_pulse_t := 0.0
var _gear_box: HBoxContainer
var _gear_bars: Array[ColorRect] = []
var _gear_shell: PanelContainer
var _gear_root: Control
var _gear_label: Label
var _skills_shell: PanelContainer
var _skills_box: HBoxContainer
var _skill_panels: Dictionary = {} # id -> {panel, fill, mat, cd, label, key, ready_border, progress, ready}
var _skill_pulse_t := 0.0

var _displayed_heat := 0.0
var _target_heat := 0.0
var _max_heat := 1000.0
var _prev_heat_for_level := 0.0
var _survival_flash := 0.0
var _survival_flash_hold := false
var _timer_host: Control
var _timer_flash_scale := 1.0
var _timer_flash_nudge := 0.0
var _gear := 3
var _gear_min := 3
var _gear_max := 3
var _gear_unlocked := false

## Phaser GameHUD: click a gear segment to jump to that gear.
signal gear_clicked(gear: int)


func _ready() -> void:
	layer = 8
	_build()
	set_process(true)


func _process(delta: float) -> void:
	_heat_pulse_t += delta
	_animate_heat(delta)
	_animate_skill_ready_pulse(delta)
	_animate_status_pulse()
	if _survival_flash > 0.0 or _survival_flash_hold:
		if not _survival_flash_hold:
			_survival_flash = maxf(0.0, _survival_flash - delta)
		var f := 1.0 if _survival_flash_hold else clampf(_survival_flash / 0.12, 0.0, 1.0)
		# Phaser: text-cyan-300 scale-110 translate-x-1 + text-shadow 20px/40px cyan.
		_timer_flash_scale = 1.0 + 0.10 * f
		_timer_flash_nudge = 4.0 * f
		_timer_label.modulate = Color(0.65, 0.95, 1.0) # cyan-300
		_timer_label.add_theme_color_override("font_color", Color(0.65, 0.95, 1.0))
		_timer_label.add_theme_color_override("font_outline_color", Color(0.0, 1.0, 1.0, 0.45 + 0.5 * f))
		_timer_label.add_theme_constant_override("outline_size", int(round(4.0 + 14.0 * f)))
		if _timer_host:
			_timer_host.pivot_offset = _timer_host.size * 0.5 if _timer_host.size.x > 1.0 else Vector2(110, 20)
			_timer_host.scale = Vector2(_timer_flash_scale, _timer_flash_scale)
		_timer_label.position = Vector2(_timer_flash_nudge, 0.0) # translate-x-1
	else:
		_timer_flash_scale = 1.0
		_timer_flash_nudge = 0.0
		_timer_label.modulate = Color(1, 1, 1)
		_timer_label.add_theme_color_override("font_color", Color(1, 1, 1))
		# Idle soft cyan glow (Phaser text-shadow 0_0_5px cyan/50).
		_timer_label.add_theme_color_override("font_outline_color", Color(0.05, 0.85, 0.95, 0.45))
		_timer_label.add_theme_constant_override("outline_size", 2)
		if _timer_host:
			_timer_host.scale = Vector2.ONE
		_timer_label.position = Vector2.ZERO


func _animate_status_pulse() -> void:
	var pulse := 0.65 + 0.35 * absf(sin(_skill_pulse_t * 3.5))
	if _heat_status and _heat_status_pulse and _heat_status.visible:
		var base := _heat_status.modulate
		_heat_status.modulate = Color(base.r, base.g, base.b, pulse)
	elif _heat_status and not _heat_status_pulse:
		var b2 := _heat_status.modulate
		_heat_status.modulate = Color(b2.r, b2.g, b2.b, 1.0)
	if _mult_ice and _ice_status_pulse and _mult_ice.visible:
		_mult_ice.modulate.a = pulse
	elif _mult_ice and not _ice_status_pulse:
		_mult_ice.modulate.a = 1.0


func _animate_skill_ready_pulse(delta: float) -> void:
	_skill_pulse_t += delta
	var pulse := 0.5 + 0.5 * sin(_skill_pulse_t * 4.0)
	for id in _skill_panels.keys():
		var pack: Dictionary = _skill_panels[id]
		if not bool(pack.get("ready", false)):
			continue
		var fill = pack.get("fill")
		if fill and fill.has_method("set_conic"):
			fill.call("set_conic", 1.0, true, pulse)
		var border := pack.get("ready_border") as Control
		if border:
			border.modulate.a = 0.45 + 0.35 * pulse
		var ready_bg: ColorRect = pack.get("ready_bg")
		if ready_bg and ready_bg.visible:
			ready_bg.modulate.a = 0.55 + 0.45 * pulse


func set_survival(seconds: float) -> void:
	var ms := int(seconds * 1000.0)
	var minutes := ms / 60000
	var secs := (ms % 60000) / 1000
	var centis := (ms % 1000) / 10
	_timer_label.text = "%02d:%02d.%02d" % [minutes, secs, centis]


func set_score(score: int, graze: int) -> void:
	_score_value.text = "%d   G %d" % [score, graze]


func flash_survival() -> void:
	## Phaser GameHUD survivalFlash: cyan-300 + scale-110 + translate-x + cyan glow.
	_survival_flash = 0.12


func is_survival_flashing() -> bool:
	return _survival_flash > 0.0


func get_survival_timer_scale() -> float:
	return _timer_flash_scale


func get_survival_timer_nudge_x() -> float:
	return _timer_flash_nudge


func get_survival_timer_font_color() -> Color:
	if _timer_label == null:
		return Color(0, 0, 0, 0)
	return _timer_label.get_theme_color("font_color")


func get_survival_timer_outline_size() -> int:
	return _timer_label.get_theme_constant("outline_size") if _timer_label else 0


func get_survival_timer_outline_color() -> Color:
	if _timer_label == null:
		return Color(0, 0, 0, 0)
	return _timer_label.get_theme_color("font_outline_color")


func flash_survival_for_test() -> void:
	flash_survival()
	_survival_flash_hold = true
	_timer_flash_scale = 1.1
	_timer_flash_nudge = 4.0
	# Force peak flash chrome so captures/smoke can assert mid-flash.
	_timer_label.modulate = Color(0.65, 0.95, 1.0)
	_timer_label.add_theme_color_override("font_color", Color(0.65, 0.95, 1.0))
	_timer_label.add_theme_color_override("font_outline_color", Color(0.0, 1.0, 1.0, 0.95))
	_timer_label.add_theme_constant_override("outline_size", 18)
	if _timer_host:
		_timer_host.pivot_offset = _timer_host.size * 0.5 if _timer_host.size.x > 1.0 else Vector2(110, 20)
		_timer_host.scale = Vector2(1.1, 1.1)
	_timer_label.position = Vector2(4.0, 0.0)


func clear_survival_flash_for_test() -> void:
	_survival_flash = 0.0
	_survival_flash_hold = false
	_timer_flash_scale = 1.0
	_timer_flash_nudge = 0.0
	_timer_label.modulate = Color(1, 1, 1)
	_timer_label.add_theme_color_override("font_color", Color(1, 1, 1))
	_timer_label.add_theme_color_override("font_outline_color", Color(0.05, 0.85, 0.95, 0.45))
	_timer_label.add_theme_constant_override("outline_size", 2)
	if _timer_host:
		_timer_host.scale = Vector2.ONE
	_timer_label.position = Vector2.ZERO


func set_heat(heat: float, max_heat: float) -> void:
	# Phaser: maxHeat 0 while heat system locked — show HEAT SYSTEM OFFLINE.
	_max_heat = maxf(0.0, max_heat)
	if _max_heat > 0.0:
		_maybe_heat_level_up(heat)
	else:
		_prev_heat_for_level = 0.0
	_target_heat = clampf(heat, 0.0, _max_heat) if _max_heat > 0.0 else 0.0
	if _max_heat <= 0.0 or heat <= 0.01:
		_displayed_heat = 0.0
	_apply_segments()
	_apply_heat_lock_ui()
	if _max_heat <= 0.0:
		return
	_heat_value.text = "%d%%" % int(heat)
	# Phaser GameHUD: >=900 overload (if unlocked); 800–899 overdrive (if max>=800).
	_heat_status_pulse = false
	if heat >= 900.0 and StatsHelper.is_overload_unlocked():
		_heat_status.text = LanguageManager.t("hud.overload")
		_heat_status.modulate = Color(1.0, 0.2, 0.28, 1.0)
		_heat_status_pulse = true
	elif heat >= 800.0 and heat < 900.0 and _max_heat >= 800.0:
		_heat_status.text = LanguageManager.t("hud.overdrive")
		_heat_status.modulate = Color(1.0, 0.35, 0.65, 1.0)
		_heat_status_pulse = true
	else:
		_heat_status.text = ""
		_heat_status.modulate = Color(1, 1, 1, 1)


func _maybe_heat_level_up(heat: float) -> void:
	## Phaser GameHUD: floor(heat/100) increase → playHeatLevelUp.
	var prev_level := int(floor(_prev_heat_for_level / 100.0))
	var cur_level := int(floor(heat / 100.0))
	if cur_level > prev_level and cur_level > 0:
		SfxManager.play_heat_level_up()
	_prev_heat_for_level = heat


func is_heat_offline() -> bool:
	return _max_heat <= 0.0


func get_heat_status_text() -> String:
	return _heat_status.text if _heat_status else ""


func set_multipliers(total: float, heat_m: float, overload_m: float, ice_fire: float = 1.0) -> void:
	# Phaser hides multiplier chips entirely while heat is locked.
	if _max_heat <= 0.0:
		_mult_total.visible = false
		_mult_heat.visible = false
		_mult_overload.visible = false
		_mult_ice.visible = false
		return
	_mult_total.visible = true
	_set_chip_text(_mult_total, "x%.2f" % total)
	_style_total_chip(total > 1.01)
	_mult_heat.visible = heat_m > 1.01
	_set_chip_text(_mult_heat, "Heat x%.1f" % heat_m)
	_mult_overload.visible = overload_m > 1.01
	_set_chip_text(_mult_overload, "Overload x%.1f" % overload_m)
	## Phaser: Ice & Fire sits on the heat-status row (right), not under left chips.
	_ice_status_pulse = ice_fire > 1.01
	_mult_ice.visible = ice_fire > 1.01
	_set_chip_text(_mult_ice, "Ice & Fire x%.1f" % ice_fire)


func get_mult_total_text() -> String:
	return _chip_text(_mult_total)


func get_mult_heat_text() -> String:
	return _chip_text(_mult_heat)


func get_mult_ice_text() -> String:
	return _chip_text(_mult_ice)


func is_ice_chip_on_status_row() -> bool:
	return _status_row != null and _mult_ice != null and _mult_ice.get_parent() == _status_row


func get_heat_title_color() -> Color:
	return _heat_title.get_theme_color("font_color") if _heat_title else Color.WHITE


func get_heat_value_outline_size() -> int:
	return _heat_value.get_theme_constant("outline_size") if _heat_value else 0


func get_mult_total_bg_color() -> Color:
	if _mult_total == null:
		return Color.BLACK
	var st := _mult_total.get_theme_stylebox("panel")
	if st is StyleBoxFlat:
		return (st as StyleBoxFlat).bg_color
	return Color.BLACK


func set_gear(gear: int, gear_min: int, gear_max: int, unlocked: bool) -> void:
	_gear = gear
	_gear_min = gear_min
	_gear_max = gear_max
	_gear_unlocked = unlocked
	if _gear_shell:
		_gear_shell.visible = unlocked
	elif _gear_root:
		_gear_root.visible = unlocked
	if _gear_label:
		_gear_label.text = LanguageManager.t("hud.speed_gear")
	if not unlocked:
		return
	for i in range(_gear_bars.size()):
		var g := i + 1
		var bar := _gear_bars[i]
		var locked := g < gear_min or g > gear_max
		bar.mouse_filter = Control.MOUSE_FILTER_IGNORE if locked else Control.MOUSE_FILTER_STOP
		bar.mouse_default_cursor_shape = Control.CURSOR_ARROW if locked else Control.CURSOR_POINTING_HAND
		if locked:
			bar.color = Color(0.12, 0.12, 0.14)
			bar.custom_minimum_size = Vector2(12, 6)
			bar.modulate.a = 0.45
			bar.set_meta("base_color", bar.color)
		elif g <= gear:
			## Phaser: current h-4 (16), other unlocked h-2 (8) whether filled or not.
			bar.color = Color(0.25, 0.95, 1.0)
			bar.custom_minimum_size = Vector2(12, 16 if g == gear else 8)
			bar.modulate.a = 1.0
			bar.set_meta("base_color", bar.color)
		else:
			bar.color = Color(0.2, 0.22, 0.25)
			bar.custom_minimum_size = Vector2(12, 8)
			bar.modulate.a = 1.0
			bar.set_meta("base_color", bar.color)
		if not bar.has_meta("gear_hover_wired"):
			bar.mouse_entered.connect(_on_gear_bar_hover.bind(bar, true))
			bar.mouse_exited.connect(_on_gear_bar_hover.bind(bar, false))
			bar.set_meta("gear_hover_wired", true)


func get_gear_bar_height(gear: int) -> float:
	if gear < 1 or gear > _gear_bars.size():
		return 0.0
	return _gear_bars[gear - 1].custom_minimum_size.y


func get_gear_panel_border_color() -> Color:
	return _panel_border_color(_gear_shell)


func get_gear_shell_bg_color() -> Color:
	if _gear_shell == null:
		return Color(0, 0, 0, 0)
	var st := _gear_shell.get_theme_stylebox("panel") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func is_gear_shell_hovered() -> bool:
	return _gear_shell != null and bool(_gear_shell.get_meta("shell_hovered", false))


func hover_gear_shell_for_test() -> void:
	_set_gear_shell_hover(true)


func _set_gear_shell_hover(hot: bool) -> void:
	## Phaser GameHUD gear panel hover:bg-black/60 (idle bg-black/40).
	if _gear_shell == null:
		return
	var st := StyleBoxFlat.new()
	st.bg_color = Color(0.0, 0.0, 0.0, 0.6) if hot else Color(0.0, 0.0, 0.0, 0.4)
	st.border_color = Color(1.0, 1.0, 1.0, 0.08)
	st.set_border_width_all(1)
	st.set_corner_radius_all(6)
	st.content_margin_left = 8
	st.content_margin_right = 8
	st.content_margin_top = 6
	st.content_margin_bottom = 6
	_gear_shell.add_theme_stylebox_override("panel", st)
	_gear_shell.set_meta("shell_hovered", hot)


func get_skills_panel_border_color() -> Color:
	return _panel_border_color(_skills_shell)


func _panel_border_color(shell: PanelContainer) -> Color:
	if shell == null:
		return Color.BLACK
	var st := shell.get_theme_stylebox("panel")
	if st is StyleBoxFlat:
		return (st as StyleBoxFlat).border_color
	return Color.BLACK


func get_gear_label_text() -> String:
	return _gear_label.text if _gear_label else ""


func get_current_gear() -> int:
	return _gear


func is_gear_bar_clickable(gear: int) -> bool:
	if not _gear_unlocked:
		return false
	if gear < _gear_min or gear > _gear_max:
		return false
	return gear >= 1 and gear <= _gear_bars.size()


func click_gear_for_test(gear: int) -> void:
	## Smoke helper: emulate Phaser segment click.
	if not is_gear_bar_clickable(gear):
		return
	gear_clicked.emit(gear)


func set_skill(id: StringName, unlocked: bool, cd_left: float, cd_total: float, key_hint: String) -> void:
	if not _skill_panels.has(id):
		return
	var pack: Dictionary = _skill_panels[id]
	var panel: Control = pack["panel"]
	panel.visible = unlocked
	if not unlocked:
		pack["ready"] = false
		return
	var fill = pack["fill"]
	var cd_lab: Label = pack["cd"]
	var ready_border: Control = pack["ready_border"]
	var ready := cd_left <= 0.05
	## Phaser SkillIcon progress = elapsed/total (recharged wedge).
	var ratio := 1.0 if cd_total <= 0.0 else clampf(1.0 - cd_left / cd_total, 0.0, 1.0)
	pack["progress"] = ratio
	pack["ready"] = ready
	if fill and fill.has_method("set_conic"):
		fill.call("set_conic", ratio, ready, 0.5)
	fill.visible = true
	ready_border.visible = ready
	var ready_bg: ColorRect = pack.get("ready_bg")
	if ready_bg:
		ready_bg.visible = ready
	cd_lab.visible = not ready
	if not ready:
		cd_lab.text = "%.1fs" % cd_left
	(pack["label"] as Label).modulate = Color(0.35, 0.95, 1.0) if ready else Color(0.45, 0.45, 0.5)
	var icon_lab: Label = pack.get("icon")
	if icon_lab:
		icon_lab.modulate = Color(0.35, 0.95, 1.0) if ready else Color(0.4, 0.4, 0.45)
	(pack["key"] as Label).text = key_hint
	(pack["key"] as Label).modulate = Color(0.55, 0.95, 1.0) if ready else Color(0.55, 0.55, 0.6)
	_sync_skills_shell()


func _sync_skills_shell() -> void:
	if _skills_shell == null:
		return
	var any := false
	for id in _skill_panels.keys():
		var panel: Control = _skill_panels[id]["panel"]
		if panel.visible:
			any = true
			break
	_skills_shell.visible = any


func get_skill_cd_text(id: StringName) -> String:
	if not _skill_panels.has(id):
		return ""
	var cd_lab: Label = _skill_panels[id]["cd"]
	return cd_lab.text if cd_lab.visible else ""


func get_skill_progress(id: StringName) -> float:
	if not _skill_panels.has(id):
		return 0.0
	return float(_skill_panels[id].get("progress", 0.0))


func is_skill_ready(id: StringName) -> bool:
	if not _skill_panels.has(id):
		return false
	return bool(_skill_panels[id].get("ready", false))


func get_skill_outer_border_color(id: StringName) -> Color:
	if not _skill_panels.has(id):
		return Color.BLACK
	var outer: PanelContainer = _skill_panels[id]["panel"]
	if outer == null:
		return Color.BLACK
	var st := outer.get_theme_stylebox("panel")
	if st is StyleBoxFlat:
		return (st as StyleBoxFlat).border_color
	return Color.BLACK


func get_skill_icon_glyph(id: StringName) -> String:
	if not _skill_panels.has(id):
		return ""
	var icon_lab: Label = _skill_panels[id].get("icon")
	return icon_lab.text if icon_lab else ""


func uses_skill_conic_shader(id: StringName) -> bool:
	if not _skill_panels.has(id):
		return false
	var fill = _skill_panels[id].get("fill")
	return fill != null and fill.has_method("set_conic")


func refresh_labels() -> void:
	_timer_title.text = LanguageManager.t("hud.survival_time")
	_score_title.text = LanguageManager.t("hud.score")
	_heat_title.text = LanguageManager.t("hud.heat")
	if _gear_label:
		_gear_label.text = LanguageManager.t("hud.speed_gear")
	if _skill_panels.has(&"freeze"):
		(_skill_panels[&"freeze"]["label"] as Label).text = LanguageManager.t("hud.skill_freeze")
	if _skill_panels.has(&"plasma"):
		(_skill_panels[&"plasma"]["label"] as Label).text = LanguageManager.t("hud.skill_plasma")
	if _skill_panels.has(&"flash"):
		(_skill_panels[&"flash"]["label"] as Label).text = LanguageManager.t("hud.skill_flash")
	_apply_heat_lock_ui()


func _apply_heat_lock_ui() -> void:
	## Phaser GameHUD: replace gauge with localized heatOffline when maxHeat == 0.
	var offline := _max_heat <= 0.0
	if _heat_title:
		_heat_title.visible = not offline
	if _heat_value:
		_heat_value.visible = not offline
		if offline:
			_heat_value.text = ""
	if _segments_box:
		_segments_box.visible = not offline
	if _heat_status == null:
		return
	if offline:
		_heat_status.text = LanguageManager.t("hud.heat_offline")
		_heat_status.modulate = Color(0.45, 0.48, 0.52)
		_heat_status.visible = true
		if _mult_total:
			_mult_total.visible = false
		if _mult_heat:
			_mult_heat.visible = false
		if _mult_overload:
			_mult_overload.visible = false
		if _mult_ice:
			_mult_ice.visible = false
	elif _heat_status.text == LanguageManager.t("hud.heat_offline"):
		_heat_status.text = ""



func _animate_heat(delta: float) -> void:
	var diff := _target_heat - _displayed_heat
	if absf(diff) <= 0.5:
		_displayed_heat = _target_heat
	else:
		var step := mini(absf(diff), 300.0 * delta) * signf(diff)
		_displayed_heat += step
	_apply_segments()


func _apply_segments() -> void:
	var seg_count := maxi(1, int(ceil(_max_heat / 100.0)))
	_ensure_segments(seg_count)
	for i in range(_segment_fills.size()):
		var start := float(i) * 100.0
		var raw := (_displayed_heat - start) / 100.0
		var fill := clampf(raw, 0.0, 1.0)
		var pair: PackedColorArray = _seg_gradient(i)
		var from_c: Color = pair[0]
		var to_c: Color = pair[1]
		## Last segment pulses like Phaser purple animate-pulse when near full.
		if i >= 9 and fill > 0.01:
			var pulse := 0.85 + 0.15 * absf(sin(_heat_pulse_t * 4.0))
			from_c = from_c * pulse
			to_c = to_c * pulse
			from_c.a = 1.0
			to_c.a = 1.0
		var fill_node = _segment_fills[i]
		fill_node.visible = fill > 0.001
		if fill_node.has_method("set_fill"):
			fill_node.call("set_fill", fill, from_c, to_c, fill > 0.9)


func get_heat_segment_fill_colors(index: int) -> PackedColorArray:
	if index < 0 or index >= _segment_fills.size():
		return PackedColorArray()
	var fill_node = _segment_fills[index]
	return PackedColorArray([fill_node.color_from, fill_node.color_to])


func uses_heat_segment_gradient(index: int) -> bool:
	if index < 0 or index >= _segment_fills.size():
		return false
	var fill_node = _segment_fills[index]
	return fill_node.has_method("set_fill") and not fill_node.color_from.is_equal_approx(fill_node.color_to)


func get_heat_segment_rotation_deg(index: int) -> float:
	if index < 0 or index >= _segment_slots.size():
		return 0.0
	var skewed := _segment_slots[index].get_node_or_null("Skewed") as Control
	return skewed.rotation_degrees if skewed else 0.0


func get_heat_segment_border_color(index: int) -> Color:
	if index < 0 or index >= _segment_frames.size():
		return Color.BLACK
	var st := _segment_frames[index].get_theme_stylebox("panel")
	if st is StyleBoxFlat:
		return (st as StyleBoxFlat).border_color
	return Color.BLACK


func _ensure_segments(count: int) -> void:
	while _segment_fills.size() < count:
		var slot := Control.new()
		slot.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		slot.custom_minimum_size = Vector2(12, 28)
		slot.clip_contents = true
		slot.mouse_filter = Control.MOUSE_FILTER_IGNORE

		var skewed := Control.new()
		skewed.name = "Skewed"
		skewed.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		skewed.rotation_degrees = HEAT_SEGMENT_SKEW_DEG
		skewed.pivot_offset = Vector2(6, 14)
		skewed.mouse_filter = Control.MOUSE_FILTER_IGNORE
		slot.add_child(skewed)

		var frame := PanelContainer.new()
		frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		frame.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var frame_st := StyleBoxFlat.new()
		frame_st.bg_color = Color(0.06, 0.07, 0.09, 0.85)
		frame_st.border_color = Color(0.35, 0.38, 0.42, 0.55)
		frame_st.set_border_width_all(1)
		frame_st.set_corner_radius_all(2)
		frame.add_theme_stylebox_override("panel", frame_st)
		skewed.add_child(frame)

		var inner := Control.new()
		inner.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		inner.offset_left = 1.0
		inner.offset_top = 1.0
		inner.offset_right = -1.0
		inner.offset_bottom = -1.0
		inner.clip_contents = true
		inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
		frame.add_child(inner)

		var fill = HeatSegmentFillScript.new()
		fill.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(fill)

		_segments_box.add_child(slot)
		_segment_fills.append(fill)
		_segment_slots.append(slot)
		_segment_frames.append(frame)
	for i in range(_segment_fills.size()):
		var slot := _segment_slots[i]
		slot.visible = i < count


func _build() -> void:
	var root := Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)

	# Top-left: survival timer + multipliers
	var left := VBoxContainer.new()
	left.position = Vector2(18, 14)
	left.add_theme_constant_override("separation", 4)
	left.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(left)

	_timer_title = Label.new()
	_timer_title.add_theme_font_size_override("font_size", 16)
	_timer_title.add_theme_color_override("font_color", Color(0.25, 0.85, 1.0, 0.85))
	_timer_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	left.add_child(_timer_title)

	_timer_host = Control.new()
	_timer_host.name = "TimerHost"
	_timer_host.custom_minimum_size = Vector2(220, 40)
	_timer_host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_timer_host.clip_contents = false
	left.add_child(_timer_host)

	_timer_label = Label.new()
	_timer_label.name = "TimerLabel"
	_timer_label.add_theme_font_size_override("font_size", 34)
	_timer_label.add_theme_color_override("font_color", Color(1, 1, 1))
	_timer_label.add_theme_color_override("font_outline_color", Color(0.05, 0.85, 0.95, 0.45))
	_timer_label.add_theme_constant_override("outline_size", 2)
	_timer_label.pivot_offset = Vector2(80, 20)
	_timer_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_timer_host.add_child(_timer_label)

	_score_title = Label.new()
	_score_title.add_theme_font_size_override("font_size", 12)
	_score_title.add_theme_color_override("font_color", Color(0.55, 0.75, 0.9))
	_score_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	left.add_child(_score_title)

	_score_value = Label.new()
	_score_value.add_theme_font_size_override("font_size", 20)
	_score_value.add_theme_color_override("font_color", Color(0.9, 0.95, 1.0))
	_score_value.mouse_filter = Control.MOUSE_FILTER_IGNORE
	left.add_child(_score_value)

	_mult_total = _chip(
		Color(0.122, 0.161, 0.216), # gray-800
		Color(0.612, 0.639, 0.686), # gray-400
		Color(0, 0, 0, 0),
		24 # text-2xl
	)
	_style_total_chip(false)
	left.add_child(_mult_total)

	var chips := HBoxContainer.new()
	chips.add_theme_constant_override("separation", 6)
	chips.mouse_filter = Control.MOUSE_FILTER_IGNORE
	left.add_child(chips)
	## Phaser: red-900/80 + red-700/50 border / purple-900 under left timer.
	_mult_heat = _chip(Color(0.45, 0.05, 0.08, 0.82), Color(1.0, 0.78, 0.78), Color(0.72, 0.18, 0.22, 0.55), 11)
	_mult_overload = _chip(Color(0.32, 0.08, 0.45, 0.82), Color(0.88, 0.75, 1.0), Color(0.55, 0.25, 0.75, 0.55), 11)
	chips.add_child(_mult_heat)
	chips.add_child(_mult_overload)

	# Top-right: segmented heat
	var right := VBoxContainer.new()
	right.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	right.anchor_left = 1.0
	right.anchor_right = 1.0
	right.offset_left = -420.0
	right.offset_right = -18.0
	right.offset_top = 14.0
	right.offset_bottom = 120.0
	right.add_theme_constant_override("separation", 4)
	right.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(right)

	var heat_row := HBoxContainer.new()
	heat_row.alignment = BoxContainer.ALIGNMENT_END
	heat_row.add_theme_constant_override("separation", 2)
	heat_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	right.add_child(heat_row)
	## Phaser: red HEAT label + white % inline with glow outlines.
	_heat_title = Label.new()
	_heat_title.add_theme_font_size_override("font_size", 14)
	_heat_title.add_theme_color_override("font_color", Color(0.95, 0.2, 0.22))
	_heat_title.add_theme_color_override("font_outline_color", Color(0.95, 0.15, 0.18, 0.55))
	_heat_title.add_theme_constant_override("outline_size", 2)
	_heat_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	heat_row.add_child(_heat_title)
	_heat_value = Label.new()
	_heat_value.add_theme_font_size_override("font_size", 20)
	_heat_value.add_theme_color_override("font_color", Color(1, 1, 1))
	_heat_value.add_theme_color_override("font_outline_color", Color(1, 1, 1, 0.35))
	_heat_value.add_theme_constant_override("outline_size", 2)
	_heat_value.mouse_filter = Control.MOUSE_FILTER_IGNORE
	heat_row.add_child(_heat_value)

	_segments_box = HBoxContainer.new()
	_segments_box.add_theme_constant_override("separation", 4)
	_segments_box.custom_minimum_size = Vector2(0, 28)
	_segments_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	right.add_child(_segments_box)

	_status_row = HBoxContainer.new()
	_status_row.name = "StatusRow"
	_status_row.alignment = BoxContainer.ALIGNMENT_END
	_status_row.add_theme_constant_override("separation", 8)
	_status_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	right.add_child(_status_row)

	## Phaser Ice & Fire badge lives next to OVERLOAD / OVERDRIVE status.
	_mult_ice = _chip(Color(0.02, 0.12, 0.18, 0.55), Color(0.35, 0.92, 1.0), Color(0.2, 0.85, 0.95, 0.5), 11)
	_status_row.add_child(_mult_ice)

	_heat_status = Label.new()
	_heat_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_heat_status.add_theme_font_size_override("font_size", 12)
	_heat_status.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_status_row.add_child(_heat_status)

	# Bottom-left: gear + skills
	var bottom := HBoxContainer.new()
	bottom.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	bottom.anchor_top = 1.0
	bottom.anchor_bottom = 1.0
	bottom.offset_left = 16.0
	bottom.offset_right = 420.0
	bottom.offset_top = -92.0
	bottom.offset_bottom = -16.0
	bottom.add_theme_constant_override("separation", 12)
	bottom.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(bottom)

	_gear_shell = PanelContainer.new()
	_gear_shell.name = "GearShell"
	_gear_shell.mouse_filter = Control.MOUSE_FILTER_STOP
	_gear_shell.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var gear_style := StyleBoxFlat.new()
	gear_style.bg_color = Color(0.0, 0.0, 0.0, 0.4) # bg-black/40
	gear_style.border_color = Color(1.0, 1.0, 1.0, 0.08) # border-white/5
	gear_style.set_border_width_all(1)
	gear_style.set_corner_radius_all(6)
	gear_style.content_margin_left = 8
	gear_style.content_margin_right = 8
	gear_style.content_margin_top = 6
	gear_style.content_margin_bottom = 6
	_gear_shell.add_theme_stylebox_override("panel", gear_style)
	_gear_shell.set_meta("shell_hovered", false)
	_gear_shell.mouse_entered.connect(func(): _set_gear_shell_hover(true))
	_gear_shell.mouse_exited.connect(func(): _set_gear_shell_hover(false))
	bottom.add_child(_gear_shell)

	_gear_root = VBoxContainer.new()
	_gear_root.add_theme_constant_override("separation", 4)
	_gear_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_gear_shell.add_child(_gear_root)
	_gear_label = Label.new()
	_gear_label.text = LanguageManager.t("hud.speed_gear")
	_gear_label.add_theme_font_size_override("font_size", 10)
	_gear_label.add_theme_color_override("font_color", Color(0.55, 0.55, 0.6))
	_gear_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_gear_root.add_child(_gear_label)
	_gear_box = HBoxContainer.new()
	_gear_box.add_theme_constant_override("separation", 4)
	_gear_box.alignment = BoxContainer.ALIGNMENT_BEGIN
	_gear_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_gear_root.add_child(_gear_box)
	for i in range(5):
		var bar := ColorRect.new()
		bar.custom_minimum_size = Vector2(12, 8)
		bar.color = Color(0.2, 0.22, 0.25)
		bar.mouse_filter = Control.MOUSE_FILTER_STOP
		bar.gui_input.connect(_on_gear_bar_gui_input.bind(i + 1))
		_gear_box.add_child(bar)
		_gear_bars.append(bar)

	_skills_shell = PanelContainer.new()
	_skills_shell.name = "SkillsShell"
	_skills_shell.visible = false
	_skills_shell.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var skill_style := StyleBoxFlat.new()
	skill_style.bg_color = Color(0.0, 0.0, 0.0, 0.4)
	skill_style.border_color = Color(1.0, 1.0, 1.0, 0.08)
	skill_style.set_border_width_all(1)
	skill_style.set_corner_radius_all(6)
	skill_style.content_margin_left = 8
	skill_style.content_margin_right = 8
	skill_style.content_margin_top = 6
	skill_style.content_margin_bottom = 6
	_skills_shell.add_theme_stylebox_override("panel", skill_style)
	bottom.add_child(_skills_shell)

	_skills_box = HBoxContainer.new()
	_skills_box.add_theme_constant_override("separation", 8)
	_skills_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_skills_shell.add_child(_skills_box)
	_add_skill(&"freeze", Color(0.45, 0.85, 1.0), "❄")
	_add_skill(&"plasma", Color(1.0, 0.85, 0.25), "◆")
	_add_skill(&"flash", Color(0.55, 0.75, 1.0), "⚡")

	set_survival(0.0)
	set_score(0, 0)
	set_multipliers(1.0, 1.0, 1.0, 1.0)
	set_heat(0.0, 1000.0)
	set_gear(3, 3, 3, false)
	refresh_labels()


func _chip(bg: Color, fg: Color, border: Color, font_size: int) -> PanelContainer:
	## Phaser GameHUD multiplier chips (rounded pill panels).
	var panel := PanelContainer.new()
	panel.visible = false
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var st := StyleBoxFlat.new()
	st.bg_color = bg
	st.border_color = border
	st.set_border_width_all(1)
	st.set_corner_radius_all(4)
	st.content_margin_left = 8
	st.content_margin_right = 8
	st.content_margin_top = 3
	st.content_margin_bottom = 3
	panel.add_theme_stylebox_override("panel", st)
	var lab := Label.new()
	lab.name = "Label"
	lab.add_theme_font_size_override("font_size", font_size)
	lab.add_theme_color_override("font_color", fg)
	lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(lab)
	return panel


func _style_total_chip(active: bool) -> void:
	## Phaser GameHUD total chip: yellow-500/black when >1, gray-800/gray-400 idle; no border.
	if _mult_total == null:
		return
	var st := StyleBoxFlat.new()
	if active:
		st.bg_color = Color(0.918, 0.702, 0.031) # yellow-500 #eab308
	else:
		st.bg_color = Color(0.122, 0.161, 0.216) # gray-800
	st.set_border_width_all(0)
	st.set_corner_radius_all(4) # rounded
	st.content_margin_left = 8 # px-2
	st.content_margin_right = 8
	st.content_margin_top = 2 # py-0.5
	st.content_margin_bottom = 2
	_mult_total.add_theme_stylebox_override("panel", st)
	var lab := _mult_total.get_node_or_null("Label") as Label
	if lab:
		lab.add_theme_font_size_override("font_size", 24) # text-2xl
		lab.add_theme_color_override(
			"font_color",
			Color(0, 0, 0) if active else Color(0.612, 0.639, 0.686) # black / gray-400
		)


func get_mult_total_border_width() -> int:
	if _mult_total == null:
		return -1
	var st := _mult_total.get_theme_stylebox("panel") as StyleBoxFlat
	return st.get_border_width(SIDE_LEFT) if st else -1


func get_mult_total_font_size() -> int:
	if _mult_total == null:
		return 0
	var lab := _mult_total.get_node_or_null("Label") as Label
	return lab.get_theme_font_size("font_size") if lab else 0


func get_mult_total_font_color() -> Color:
	if _mult_total == null:
		return Color(0, 0, 0, 0)
	var lab := _mult_total.get_node_or_null("Label") as Label
	return lab.get_theme_color("font_color", "Label") if lab else Color(0, 0, 0, 0)


func _set_chip_text(chip: PanelContainer, text: String) -> void:
	if chip == null:
		return
	var lab := chip.get_node_or_null("Label") as Label
	if lab:
		lab.text = text


func _chip_text(chip: PanelContainer) -> String:
	if chip == null:
		return ""
	var lab := chip.get_node_or_null("Label") as Label
	return lab.text if lab else ""


func _add_skill(id: StringName, accent: Color, icon_glyph: String) -> void:
	## Phaser SkillIcon: 56×56 black/60 tile, white/10 border, icon + label, conic CD.
	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(56, 56)
	panel.clip_contents = true
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var outer_st := StyleBoxFlat.new()
	outer_st.bg_color = Color(0.0, 0.0, 0.0, 0.6)
	outer_st.border_color = Color(1.0, 1.0, 1.0, 0.1)
	outer_st.set_border_width_all(2)
	outer_st.set_corner_radius_all(6)
	outer_st.shadow_color = Color(0.0, 0.0, 0.0, 0.5)
	outer_st.shadow_size = 8
	panel.add_theme_stylebox_override("panel", outer_st)
	_skills_box.add_child(panel)

	var inner := Control.new()
	inner.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(inner)

	var ready_bg := ColorRect.new()
	ready_bg.name = "ReadyPulse"
	ready_bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ready_bg.color = Color(0.05, 0.45, 0.55, 0.2)
	ready_bg.visible = false
	ready_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inner.add_child(ready_bg)

	var fill = SkillCdConicScript.new()
	fill.name = "ConicFill"
	fill.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fill.call("set_conic", 1.0, true, 0.5)
	inner.add_child(fill)

	var ready_border := Panel.new()
	ready_border.name = "ReadyFrame"
	ready_border.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ready_border.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var frame_sb := StyleBoxFlat.new()
	frame_sb.bg_color = Color(0, 0, 0, 0)
	frame_sb.border_color = Color(0.25, 0.9, 1.0, 0.55)
	frame_sb.set_border_width_all(2)
	frame_sb.set_corner_radius_all(6)
	frame_sb.shadow_color = Color(0.15, 0.85, 0.95, 0.3)
	frame_sb.shadow_size = 6
	ready_border.add_theme_stylebox_override("panel", frame_sb)
	ready_border.visible = false
	inner.add_child(ready_border)

	var icon_lab := Label.new()
	icon_lab.name = "Icon"
	icon_lab.set_anchors_preset(Control.PRESET_CENTER)
	icon_lab.offset_left = -20.0
	icon_lab.offset_right = 20.0
	icon_lab.offset_top = -22.0
	icon_lab.offset_bottom = -2.0
	icon_lab.text = icon_glyph
	icon_lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	icon_lab.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	icon_lab.add_theme_font_size_override("font_size", 16)
	icon_lab.add_theme_color_override("font_color", accent)
	icon_lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inner.add_child(icon_lab)

	var name_lab := Label.new()
	name_lab.set_anchors_preset(Control.PRESET_CENTER)
	name_lab.offset_left = -26.0
	name_lab.offset_right = 26.0
	name_lab.offset_top = 4.0
	name_lab.offset_bottom = 18.0
	name_lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_lab.add_theme_font_size_override("font_size", 8)
	name_lab.add_theme_color_override("font_color", accent)
	name_lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inner.add_child(name_lab)

	var key_lab := Label.new()
	key_lab.set_anchors_preset(Control.PRESET_TOP_WIDE)
	key_lab.offset_top = 1.0
	key_lab.offset_bottom = 14.0
	key_lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	key_lab.add_theme_font_size_override("font_size", 9)
	key_lab.add_theme_color_override("font_color", Color(0.7, 0.7, 0.75))
	key_lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inner.add_child(key_lab)

	var cd_lab := Label.new()
	cd_lab.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	cd_lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	cd_lab.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	cd_lab.add_theme_font_size_override("font_size", 11)
	cd_lab.add_theme_color_override("font_color", Color(1, 1, 1))
	cd_lab.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	cd_lab.add_theme_constant_override("outline_size", 2)
	cd_lab.visible = false
	cd_lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inner.add_child(cd_lab)

	_skill_panels[id] = {
		"panel": panel,
		"fill": fill,
		"cd": cd_lab,
		"label": name_lab,
		"icon": icon_lab,
		"key": key_lab,
		"ready_border": ready_border,
		"ready_bg": ready_bg,
		"progress": 1.0,
		"ready": true,
	}
	panel.visible = false


func _on_gear_bar_gui_input(event: InputEvent, gear: int) -> void:
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.pressed and mb.button_index == MOUSE_BUTTON_LEFT:
			if is_gear_bar_clickable(gear):
				gear_clicked.emit(gear)


func _on_gear_bar_hover(bar: ColorRect, hot: bool) -> void:
	## Phaser GameHUD gear segment hover:brightness-125.
	if bar == null or not is_instance_valid(bar):
		return
	if bar.mouse_filter == Control.MOUSE_FILTER_IGNORE:
		hot = false
	var base: Color = bar.get_meta("base_color") if bar.has_meta("base_color") else bar.color
	if hot:
		bar.color = Color(
			minf(base.r * 1.25, 1.0),
			minf(base.g * 1.25, 1.0),
			minf(base.b * 1.25, 1.0),
			base.a
		)
	else:
		bar.color = base
	bar.set_meta("gear_hovered", hot)


func hover_gear_bar_for_test(gear: int) -> void:
	if gear < 1 or gear > _gear_bars.size():
		return
	_on_gear_bar_hover(_gear_bars[gear - 1], true)


func get_gear_bar_color(gear: int) -> Color:
	if gear < 1 or gear > _gear_bars.size():
		return Color(0, 0, 0, 0)
	return _gear_bars[gear - 1].color


func is_gear_bar_hovered(gear: int) -> bool:
	if gear < 1 or gear > _gear_bars.size():
		return false
	return bool(_gear_bars[gear - 1].get_meta("gear_hovered", false))
