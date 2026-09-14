class_name SettlementPanel
extends CanvasLayer
## Compact end-of-run summary (Phaser SettlementScreen core fields).

signal retry_pressed
signal menu_pressed

var _root: Control
var _title: Label
var _stars: Label
var _time: Label
var _total: Label
var _record: Label
var _splits: Label
var _gains: Label
var _retry: Button
var _menu: Button


func _ready() -> void:
	layer = 20
	_root = Control.new()
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(_root)

	var dim := ColorRect.new()
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0.06, 0.02, 0.08, 0.82)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(dim)

	var panel := PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.offset_left = -210
	panel.offset_right = 210
	panel.offset_top = -200
	panel.offset_bottom = 200
	_root.add_child(panel)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	panel.add_child(v)

	_title = Label.new()
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("font_size", 28)
	_title.add_theme_color_override("font_color", Color(1.0, 0.35, 0.35))
	v.add_child(_title)

	_stars = Label.new()
	_stars.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_stars.add_theme_font_size_override("font_size", 32)
	_stars.add_theme_color_override("font_color", Color(1.0, 0.85, 0.25))
	v.add_child(_stars)

	_time = Label.new()
	_time.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_time.add_theme_font_size_override("font_size", 16)
	_time.add_theme_color_override("font_color", Color(0.75, 0.85, 0.95))
	v.add_child(_time)

	_total = Label.new()
	_total.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_total.add_theme_font_size_override("font_size", 22)
	_total.add_theme_color_override("font_color", Color(0.3, 1.0, 1.0))
	v.add_child(_total)

	_record = Label.new()
	_record.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_record.add_theme_font_size_override("font_size", 14)
	_record.add_theme_color_override("font_color", Color(1.0, 0.75, 0.2))
	v.add_child(_record)

	_splits = Label.new()
	_splits.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_splits.add_theme_font_size_override("font_size", 13)
	_splits.add_theme_color_override("font_color", Color(0.85, 0.85, 0.9))
	v.add_child(_splits)

	_gains = Label.new()
	_gains.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_gains.add_theme_font_size_override("font_size", 14)
	_gains.add_theme_color_override("font_color", Color(0.55, 0.85, 1.0))
	v.add_child(_gains)

	_retry = Button.new()
	_retry.text = LanguageManager.t("game.retry")
	_retry.pressed.connect(func(): retry_pressed.emit())
	v.add_child(_retry)

	_menu = Button.new()
	_menu.text = LanguageManager.t("game.menu")
	_menu.pressed.connect(func(): menu_pressed.emit())
	v.add_child(_menu)

	visible = false


func show_result(data: Dictionary) -> void:
	var cleared := bool(data.get("cleared", false))
	if cleared:
		_title.text = LanguageManager.t("settlement.clear")
		_title.add_theme_color_override("font_color", Color(0.35, 1.0, 0.55))
	else:
		_title.text = LanguageManager.t("game.over")
		_title.add_theme_color_override("font_color", Color(1.0, 0.35, 0.35))

	var stars := clampi(int(data.get("stars", 0)), 0, 3)
	_stars.text = _star_glyphs(stars)

	var surv := float(data.get("survival", 0.0))
	_time.text = "%s  %s" % [LanguageManager.t("settlement.survival"), _fmt_time(surv)]

	var score := int(data.get("score", 0))
	_total.text = "%s  %d" % [LanguageManager.t("settlement.total"), score]

	var bits: PackedStringArray = []
	if bool(data.get("new_record", false)):
		bits.append(LanguageManager.t("settlement.new_record"))
	if bool(data.get("new_time", false)):
		bits.append(LanguageManager.t("settlement.new_time"))
	_record.text = " · ".join(bits)
	_record.visible = not bits.is_empty()

	var split: Dictionary = data.get("splits", {})
	var lines: PackedStringArray = []
	_append_split(lines, "settlement.survival_score", int(split.get("survival", 0)))
	_append_split(lines, "settlement.graze_score", int(split.get("graze", 0)))
	_append_split(lines, "settlement.flash_score", int(split.get("flash_graze", 0)))
	_append_split(lines, "settlement.freeze_graze", int(split.get("freeze_graze", 0)))
	_append_split(lines, "settlement.plasma_score", int(split.get("plasma", 0)))
	_append_split(lines, "settlement.thunder", int(split.get("time_thunder", 0)))
	_append_split(lines, "settlement.storm", int(split.get("thunderstorm", 0)))
	_append_split(lines, "settlement.buster", int(split.get("overload_buster", 0)))
	_splits.text = "\n".join(lines)

	var blue := int(data.get("blue", 0))
	var yellow := int(data.get("yellow", 0))
	var red := int(data.get("red", 0))
	_gains.text = "%s  B+%d  Y+%d  R+%d" % [LanguageManager.t("settlement.gains"), blue, yellow, red]

	_retry.text = LanguageManager.t("game.retry")
	_menu.text = LanguageManager.t("game.menu")
	visible = true


func hide_result() -> void:
	visible = false


func _append_split(lines: PackedStringArray, key: String, value: int) -> void:
	if value <= 0:
		return
	lines.append("%s  %d" % [LanguageManager.t(key), value])


func _star_glyphs(n: int) -> String:
	var filled := ""
	for _i in n:
		filled += "★"
	for _j in (3 - n):
		filled += "☆"
	return filled


func _fmt_time(sec: float) -> String:
	var s := int(floor(sec))
	var m := int(s / 60)
	var r := s % 60
	return "%d:%02d" % [m, r]
