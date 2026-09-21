extends Node2D
## Main gameplay: spectrum -> patterns/lasers, graze/heat, skills, boss target.

@onready var player: Player = $Player
@onready var bullet_pool: BulletPool = $BulletPool
@onready var laser_pool: LaserPool = $LaserPool
@onready var orb_pool: OrbPool = $OrbPool
@onready var graze_sparks: GrazeSparkPool = $GrazeSparkPool
@onready var flash_meteors: FlashMeteorPool = $FlashMeteorPool
@onready var survival_bolts: SurvivalBoltPool = $SurvivalBoltPool
@onready var boss: BossTarget = $BossTarget
@onready var pause_layer: CanvasLayer = $PauseLayer
@onready var game_over_layer: CanvasLayer = $GameOverLayer

var heat: HeatManager
var director: DifficultyDirector
var starfield: Starfield
var _level_cfg: Dictionary = {}
var _pause_shell: StyleBoxFlat
var _pause_title_rich: RichTextLabel

var _survival := 0.0
var _intensity := 0.25
var _game_over := false
var _safety := 2.0
var _plasma_cd := 0.0
var _flash_cd := 0.0
var _freeze_cd := 0.0
var _flash_left := 0.0
var _flash_invuln_overlap := 0.0
var _freeze_left := 0.0
var _freeze_stack := 0
var _freeze_remainings: Array[float] = []
var _freeze_overlay: ColorRect
var _currency_granted := false
var _last_graze_spark_ms := 0
var _last_graze_vfx_ms := 0
var _flash_combo := 0
var _combo_window_left := 0.0
var _buster: OverloadBuster
var _buster_heat0 := 0.0
var _next_sniper_at := 2.0
var _last_audio_at := 0.0
var _last_punish_at := -999.0
var _sniper_firing := false
var _gear := 3
var _spawn_sec_bucket := -1
var _spawns_this_sec := 0
var _level_clearing := false
var _clear_bg_mult := 1.0
var _border: Line2D
var _border_pulse := 0.0
var _clear_banner: Label
var _eq_hud: EqHud
var hit_sparks: HitSparkPool
var boss_shatter_fx: BossShatterFx
var skill_vfx: SkillVfx
var _settlement: SettlementPanel
var _ach_toast: AchievementToast
var _tutorial: TutorialOverlay
var _start_overlay: StartOverlay
var _music_loading: MusicLoadingOverlay
var _overload_banner: OverloadBanner
var _shake: ScreenShake
var _waiting_for_start := false
var _combat_hud: CombatHud
var _boss_widget: BossWidget
var _clear_flash: ColorRect
var _clear_dash_beam: Line2D
var _clear_dash_from := Vector2.ZERO
var _clear_hyper_dashing := false


func _ready() -> void:
	GameState.reset_run()
	heat = HeatManager.new()
	heat.reset()
	_buster = OverloadBuster.new()
	add_child(_buster)
	_buster.tick.connect(_on_buster_tick)
	_buster.finished.connect(_on_buster_finished)
	director = DifficultyDirector.new()
	_apply_level_config()
	starfield = Starfield.new()
	add_child(starfield)
	move_child(starfield, 0)

	var vp := get_viewport().get_visible_rect().size
	player.hit_radius = StatsHelper.get_player_hitbox()
	player.graze_radius = StatsHelper.get_graze_radius()
	player.base_speed = StatsHelper.get_player_speed()
	player.apply_visual_scale(StatsHelper.get_player_visual_scale())
	player.global_position = Vector2(vp.x * 0.5, vp.y * 0.78)

	bullet_pool.bind_player(player, player.hit_radius, player.graze_radius)
	bullet_pool.player_hit.connect(_on_hit)
	bullet_pool.bullet_grazed.connect(_on_graze)
	laser_pool.bind_player(player, player.hit_radius)
	laser_pool.player_hit.connect(_on_hit)
	orb_pool.bind_boss(boss)
	orb_pool.boss_hit.connect(_on_orb_boss_hit)
	graze_sparks.bind_boss(boss)
	graze_sparks.boss_hit.connect(_on_graze_spark_hit)
	flash_meteors.bind_boss(boss)
	flash_meteors.boss_hit.connect(_on_flash_meteor_hit)
	survival_bolts.bind_boss(boss)
	survival_bolts.boss_hit.connect(_on_survival_bolt_hit)
	heat.survival_tick.connect(_on_survival_tick)
	heat.level_clear_reached.connect(_on_clear)
	boss.reset_hp(10000.0)
	boss.damaged.connect(_on_boss_damaged)

	($HUD/Root/HeatBar as ProgressBar).max_value = heat.get_max_heat()
	# Legacy debug heat/skills/score replaced by CombatHud (keep nodes for boss).
	# Phaser GameHUD has no EventLabel / bottom Hint strip — hide both.
	($HUD/Root/ScoreLabel as CanvasItem).visible = false
	($HUD/Root/ScoreValue as CanvasItem).visible = false
	($HUD/Root/HeatLabel as CanvasItem).visible = false
	($HUD/Root/HeatBar as CanvasItem).visible = false
	($HUD/Root/HeatValue as CanvasItem).visible = false
	($HUD/Root/MultValue as CanvasItem).visible = false
	($HUD/Root/Skills as CanvasItem).visible = false
	($HUD/Root/BossLabel as CanvasItem).visible = false
	($HUD/Root/BossBar as CanvasItem).visible = false
	($HUD/Root/BossValue as CanvasItem).visible = false
	($HUD/Root/EventLabel as CanvasItem).visible = false
	($HUD/Root/Hint as CanvasItem).visible = false
	pause_layer.visible = false
	game_over_layer.visible = false
	for b in [
		$PauseLayer/Panel/VBox/ResumeBtn,
		$PauseLayer/Panel/VBox/RestartBtn,
		$PauseLayer/Panel/VBox/MenuBtn,
		$GameOverLayer/Panel/VBox/RetryBtn,
		$GameOverLayer/Panel/VBox/MenuBtn,
	]:
		(b as BaseButton).mouse_entered.connect(func(): SfxManager.play_ui_hover())
	bullet_pool.set_invulnerable(true)
	laser_pool.set_invulnerable(true)

	if not MusicController.audio_event.is_connected(_on_audio):
		MusicController.audio_event.connect(_on_audio)

	_refresh_labels()
	_update_boss_hud()
	LanguageManager.language_changed.connect(func(_l): _refresh_labels())
	GameState.score_changed.connect(_on_score_ui)
	GameState.heat_changed.connect(_on_heat_ui)
	GameState.multipliers_changed.connect(_on_mult_ui)
	_init_gear()
	_setup_border()
	_setup_clear_banner()
	_setup_freeze_overlay()
	_setup_eq_and_sparks()
	_setup_skill_vfx()
	_setup_settlement()
	_setup_tutorial()
	_setup_start_overlay()
	_setup_music_loading_overlay()
	_setup_overload_banner()
	_setup_screen_shake()
	_setup_combat_hud()
	_setup_boss_widget()
	_setup_pause_chrome()
	call_deferred("_ensure_music_playing")


func _ensure_music_playing() -> void:
	if MusicController.current_track_id == "":
		MusicController.play_track("neon_space")
	elif not MusicController.is_playing:
		MusicController.play_track(MusicController.current_track_id)


func _setup_music_loading_overlay() -> void:
	_music_loading = MusicLoadingOverlay.new()
	add_child(_music_loading)
	if not MusicController.music_loading_changed.is_connected(_on_music_loading_changed):
		MusicController.music_loading_changed.connect(_on_music_loading_changed)


func _on_music_loading_changed(loading: bool) -> void:
	if _music_loading:
		_music_loading.set_loading(loading)


func _setup_pause_chrome() -> void:
	## Phaser PauseMenu: yellow-bordered shell + gradient PAUSED title + accent buttons.
	var dim := $PauseLayer/Dim as ColorRect
	if dim:
		dim.color = Color(0, 0, 0, 0.6)
	var panel := $PauseLayer/Panel as PanelContainer
	panel.offset_left = -168.0
	panel.offset_right = 168.0
	panel.offset_top = -168.0
	panel.offset_bottom = 168.0
	_pause_shell = StyleBoxFlat.new()
	_pause_shell.bg_color = Color(0.07, 0.08, 0.11, 0.95)
	_pause_shell.border_color = Color(0.92, 0.75, 0.08)
	_pause_shell.set_border_width_all(2)
	_pause_shell.set_corner_radius_all(8)
	_pause_shell.content_margin_left = 28
	_pause_shell.content_margin_right = 28
	_pause_shell.content_margin_top = 28
	_pause_shell.content_margin_bottom = 28
	_pause_shell.shadow_color = Color(0.92, 0.7, 0.05, 0.3)
	_pause_shell.shadow_size = 28
	panel.add_theme_stylebox_override("panel", _pause_shell)

	var vbox := $PauseLayer/Panel/VBox as VBoxContainer
	vbox.add_theme_constant_override("separation", 16)

	var title := $PauseLayer/Panel/VBox/Title as Label
	title.visible = false
	_pause_title_rich = RichTextLabel.new()
	_pause_title_rich.name = "TitleRich"
	_pause_title_rich.bbcode_enabled = true
	_pause_title_rich.fit_content = true
	_pause_title_rich.scroll_active = false
	_pause_title_rich.autowrap_mode = TextServer.AUTOWRAP_OFF
	_pause_title_rich.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_pause_title_rich.add_theme_font_size_override("normal_font_size", 36)
	_pause_title_rich.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_pause_title_rich.text = _pause_title_bbcode(LanguageManager.t("game.paused"))
	vbox.add_child(_pause_title_rich)
	vbox.move_child(_pause_title_rich, title.get_index())

	_ensure_pause_row_content($PauseLayer/Panel/VBox/ResumeBtn as Button)
	_ensure_pause_row_content($PauseLayer/Panel/VBox/RestartBtn as Button)
	_ensure_pause_row_content($PauseLayer/Panel/VBox/MenuBtn as Button)
	_style_pause_button($PauseLayer/Panel/VBox/ResumeBtn as Button, Color(0.98, 0.8, 0.08)) # yellow icon
	_style_pause_button($PauseLayer/Panel/VBox/RestartBtn as Button, Color(0.13, 0.83, 0.93)) # cyan icon
	_style_pause_button($PauseLayer/Panel/VBox/MenuBtn as Button, Color(0.94, 0.27, 0.27)) # red icon
	_refresh_pause_row_labels()
	_wire_pause_row_selection()


func _pause_row_icon(btn: Button) -> String:
	## Phaser PauseMenu trailing icons: Play / RotateCcw / LogOut.
	if btn == null:
		return ""
	match btn.name:
		"ResumeBtn":
			return "▶"
		"RestartBtn":
			return "↻"
		"MenuBtn":
			return "⎋"
	return ""


func _ensure_pause_row_content(btn: Button) -> void:
	## Phaser: flex justify-between — caption left, trailing icon right.
	if btn == null or btn.has_meta("pause_row_ready"):
		return
	btn.text = ""
	btn.clip_text = false
	var margin := MarginContainer.new()
	margin.name = "RowMargin"
	margin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 16)
	margin.add_theme_constant_override("margin_right", 16)
	margin.add_theme_constant_override("margin_top", 12)
	margin.add_theme_constant_override("margin_bottom", 12)
	var host := HBoxContainer.new()
	host.name = "RowHost"
	host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	host.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	host.size_flags_vertical = Control.SIZE_EXPAND_FILL
	host.alignment = BoxContainer.ALIGNMENT_CENTER
	var caption := Label.new()
	caption.name = "Caption"
	caption.mouse_filter = Control.MOUSE_FILTER_IGNORE
	caption.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	caption.size_flags_vertical = Control.SIZE_EXPAND_FILL
	caption.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	caption.add_theme_font_size_override("font_size", 16)
	var icon := Label.new()
	icon.name = "Icon"
	icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	icon.size_flags_vertical = Control.SIZE_EXPAND_FILL
	icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	icon.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	icon.add_theme_font_size_override("font_size", 18)
	host.add_child(caption)
	host.add_child(icon)
	margin.add_child(host)
	var chrome := _ensure_pause_kick_chrome(btn)
	chrome.add_child(margin)
	btn.set_meta("pause_row_ready", true)


func _ensure_pause_kick_chrome(btn: Button) -> PanelContainer:
	## Inner panel so scale-105 survives VBox layout (Button.scale resets next frame).
	var existing := btn.get_node_or_null("KickChrome") as PanelContainer
	if existing:
		return existing
	var chrome := PanelContainer.new()
	chrome.name = "KickChrome"
	chrome.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chrome.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	chrome.clip_contents = false
	btn.add_child(chrome)
	btn.move_child(chrome, 0)
	return chrome


func _pause_row_caption_label(btn: Button) -> Label:
	if btn == null:
		return null
	return btn.find_child("Caption", true, false) as Label


func _pause_row_icon_label(btn: Button) -> Label:
	if btn == null:
		return null
	return btn.find_child("Icon", true, false) as Label


func _refresh_pause_row_labels() -> void:
	var resume := $PauseLayer/Panel/VBox/ResumeBtn as Button
	var restart := $PauseLayer/Panel/VBox/RestartBtn as Button
	var exit_btn := $PauseLayer/Panel/VBox/MenuBtn as Button
	for btn in [resume, restart, exit_btn]:
		if btn == null:
			continue
		_ensure_pause_row_content(btn)
		btn.text = ""
		var caption := _pause_row_caption_label(btn)
		var icon := _pause_row_icon_label(btn)
		var key := "pause.resume"
		match btn.name:
			"RestartBtn":
				key = "pause.restart"
			"MenuBtn":
				key = "pause.exit"
		if caption:
			caption.text = LanguageManager.t(key)
		if icon:
			icon.text = _pause_row_icon(btn)


func _wire_pause_row_selection() -> void:
	for b in [
		$PauseLayer/Panel/VBox/ResumeBtn,
		$PauseLayer/Panel/VBox/RestartBtn,
		$PauseLayer/Panel/VBox/MenuBtn,
	]:
		var btn := b as Button
		if btn == null:
			continue
		btn.focus_mode = Control.FOCUS_ALL
		btn.focus_entered.connect(_on_pause_row_focus.bind(btn))
		btn.mouse_entered.connect(_on_pause_row_focus.bind(btn))
		btn.focus_exited.connect(_on_pause_row_blur.bind(btn))
		btn.mouse_exited.connect(_on_pause_row_mouse_exit.bind(btn))
	_style_all_pause_rows(null)


func _on_pause_row_focus(btn: Button) -> void:
	_style_all_pause_rows(btn)


func _on_pause_row_blur(_btn: Button) -> void:
	_style_all_pause_rows(get_viewport().gui_get_focus_owner() as Button)


func _on_pause_row_mouse_exit(btn: Button) -> void:
	if btn.has_focus():
		return
	_style_all_pause_rows(get_viewport().gui_get_focus_owner() as Button)


func _pause_row_accent(btn: Button) -> Color:
	if btn == null:
		return Color(0.61, 0.64, 0.69)
	match btn.name:
		"ResumeBtn":
			return Color(0.98, 0.8, 0.08) # yellow-400
		"RestartBtn":
			return Color(0.13, 0.83, 0.93) # cyan-400
		"MenuBtn":
			return Color(0.94, 0.27, 0.27) # red-500
	return Color(0.61, 0.64, 0.69)


func _style_all_pause_rows(selected: Button) -> void:
	for b in [
		$PauseLayer/Panel/VBox/ResumeBtn,
		$PauseLayer/Panel/VBox/RestartBtn,
		$PauseLayer/Panel/VBox/MenuBtn,
	]:
		var btn := b as Button
		if btn == null:
			continue
		_style_pause_button(btn, _pause_row_accent(btn), btn == selected)


func _pause_title_bbcode(raw: String) -> String:
	## Phaser PauseMenu: text-4xl font-black italic yellow→orange gradient.
	if raw == "PAUSED":
		return (
			"[center][font_size=36][b][i]"
			+ "[color=#facc15]PAUS[/color]"
			+ "[color=#f97316]ED[/color]"
			+ "[/i][/b][/font_size][/center]"
		)
	return "[center][font_size=32][b][i][color=#facc15]%s[/color][/i][/b][/font_size][/center]" % raw


func _style_pause_button(btn: Button, accent: Color, selected: bool = false) -> void:
	## Phaser PauseMenu rows: idle white/5; selected yellow-900/40 + yellow-400 + scale-105.
	## Caption left / icon right (justify-between); selected icon uses accent.
	if btn == null:
		return
	_ensure_pause_row_content(btn)
	btn.custom_minimum_size = Vector2(0, 48)
	btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
	var normal := StyleBoxFlat.new()
	normal.set_border_width_all(1)
	normal.set_corner_radius_all(6)
	normal.content_margin_left = 16
	normal.content_margin_right = 16
	normal.content_margin_top = 12
	normal.content_margin_bottom = 12
	var caption_col := Color(0.82, 0.84, 0.86) # gray-300
	var icon_col := Color(0.42, 0.45, 0.5) # gray-500
	if selected:
		normal.bg_color = Color(0.45, 0.32, 0.04, 0.4) # yellow-900/40
		normal.border_color = Color(0.98, 0.8, 0.08) # yellow-400
		normal.shadow_color = Color(0.98, 0.8, 0.08, 0.3)
		normal.shadow_size = 12
		caption_col = Color(1, 1, 1)
		icon_col = accent
		btn.add_theme_color_override("font_color", Color(1, 1, 1))
	else:
		normal.bg_color = Color(1, 1, 1, 0.05)
		normal.border_color = Color(1, 1, 1, 0.1)
		normal.shadow_size = 0
		btn.add_theme_color_override("font_color", Color(0.82, 0.84, 0.86)) # gray-300
	btn.add_theme_color_override("font_hover_color", Color(1, 1, 1))
	btn.add_theme_color_override("font_focus_color", Color(1, 1, 1))
	btn.add_theme_color_override("font_pressed_color", Color(1, 1, 1))
	var empty := StyleBoxEmpty.new()
	btn.add_theme_stylebox_override("normal", empty)
	btn.add_theme_stylebox_override("hover", empty)
	btn.add_theme_stylebox_override("focus", empty)
	btn.add_theme_stylebox_override("pressed", empty)
	var chrome := _ensure_pause_kick_chrome(btn)
	chrome.add_theme_stylebox_override("panel", normal)
	# Phaser selected scale-105 (on chrome — Button.scale is reset by containers).
	btn.scale = Vector2.ONE
	var pivot := btn.size * 0.5 if btn.size.x > 1.0 else Vector2(120, 24)
	chrome.pivot_offset = pivot
	chrome.scale = Vector2(1.05, 1.05) if selected else Vector2.ONE
	var caption := _pause_row_caption_label(btn)
	var icon := _pause_row_icon_label(btn)
	if caption:
		caption.add_theme_color_override("font_color", caption_col)
	if icon:
		icon.add_theme_color_override("font_color", icon_col)
	# Keep accent metadata for smoke (icon color intent).
	btn.set_meta("pause_accent", accent)


func get_pause_row_border_color(which: String) -> Color:
	var btn := _pause_btn_by_name(which)
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var st: StyleBoxFlat = chrome.get_theme_stylebox("panel") as StyleBoxFlat if chrome else null
	if st == null:
		st = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func get_pause_row_bg_color(which: String) -> Color:
	var btn := _pause_btn_by_name(which)
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var st: StyleBoxFlat = chrome.get_theme_stylebox("panel") as StyleBoxFlat if chrome else null
	if st == null:
		st = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_pause_row_scale(which: String) -> float:
	var btn := _pause_btn_by_name(which)
	if btn == null:
		return 1.0
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	return chrome.scale.x if chrome else btn.scale.x


func get_pause_row_text(which: String) -> String:
	var btn := _pause_btn_by_name(which)
	if btn == null:
		return ""
	var caption := _pause_row_caption_label(btn)
	var icon := _pause_row_icon_label(btn)
	if caption and icon:
		return "%s  %s" % [caption.text, icon.text]
	return btn.text


func get_pause_row_is_justify_between(which: String) -> bool:
	## Phaser flex justify-between: caption EXPAND_FILL + trailing Icon sibling.
	var btn := _pause_btn_by_name(which)
	if btn == null:
		return false
	var host := btn.find_child("RowHost", true, false) as HBoxContainer
	if host == null or host.get_child_count() < 2:
		return false
	var caption := host.get_child(0) as Label
	var icon := host.get_child(1) as Label
	if caption == null or icon == null:
		return false
	return (caption.size_flags_horizontal & Control.SIZE_EXPAND) != 0


func get_pause_row_icon_color(which: String) -> Color:
	var btn := _pause_btn_by_name(which)
	var icon := _pause_row_icon_label(btn)
	if icon == null:
		return Color(0, 0, 0, 0)
	return icon.get_theme_color("font_color")


func get_pause_row_accent(which: String) -> Color:
	var btn := _pause_btn_by_name(which)
	if btn == null:
		return Color(0, 0, 0, 0)
	return btn.get_meta("pause_accent", Color(0, 0, 0, 0)) as Color


func focus_pause_row_for_test(which: String) -> void:
	var btn := _pause_btn_by_name(which)
	if btn:
		btn.grab_focus()
		_style_all_pause_rows(btn)


func _pause_btn_by_name(which: String) -> Button:
	match which:
		"resume":
			return $PauseLayer/Panel/VBox/ResumeBtn as Button
		"restart":
			return $PauseLayer/Panel/VBox/RestartBtn as Button
		"exit":
			return $PauseLayer/Panel/VBox/MenuBtn as Button
	return null


func get_pause_shell_border_color() -> Color:
	return _pause_shell.border_color if _pause_shell else Color.WHITE


func get_pause_title_color() -> Color:
	## Leading yellow-400 of the PAUSED gradient (Phaser from-yellow-400).
	return Color(0.98, 0.8, 0.08)


func get_pause_title_text() -> String:
	if _pause_title_rich != null:
		return _pause_title_rich.get_parsed_text().strip_edges()
	return ($PauseLayer/Panel/VBox/Title as Label).text


func get_pause_title_font_size() -> int:
	return _pause_title_rich.get_theme_font_size("normal_font_size") if _pause_title_rich else 0


func _process(delta: float) -> void:
	if _music_loading != null and _music_loading.is_blocking():
		return
	if _game_over or GameState.is_paused or _waiting_for_start:
		return
	if _level_clearing:
		_update_border(delta)
		return
	_survival += delta
	heat.update(delta)
	_update_buster_heat()
	player.set_overload_visuals(heat.is_overload())
	player.set_heat_visuals(heat.heat)
	var bg := (1.0 + heat.heat / 500.0) * StatsHelper.get_gear_bg_mult(_gear) * _clear_bg_mult
	if _freeze_stack > 0:
		bg *= pow(StatsHelper.get_freeze_slow(), float(_freeze_stack))
	starfield.set_speed_boost(bg)
	# Phaser matrix rain turns grey in "hacker space" while overloading.
	starfield.set_overload_mode(
		StatsHelper.is_overload_unlocked() and heat.heat >= 900.0
	)
	_intensity = clampf(0.25 + _survival / 90.0 + heat.heat / 2000.0, 0.25, 1.6)
	_update_border(delta)
	if _eq_hud:
		_eq_hud.set_bands(MusicController.get_bands())

	_plasma_cd = maxf(0.0, _plasma_cd - delta)
	_flash_cd = maxf(0.0, _flash_cd - delta)
	_freeze_cd = maxf(0.0, _freeze_cd - delta)

	if _combo_window_left > 0.0:
		_combo_window_left = maxf(0.0, _combo_window_left - delta)
		if _combo_window_left <= 0.0 and _flash_combo > 0:
			_flash_combo = 0
			if skill_vfx:
				skill_vfx.hide_flash_combo()
				skill_vfx.clear_flash_phase()

	if _flash_left > 0.0:
		_flash_left -= delta
		if StatsHelper.is_beat_flash_unlocked():
			_convert_flash_bullets()
			# Phaser: hand off to COMBO_WINDOW when remaining invuln <= safety offset.
			var safety_off := StatsHelper.get_flash_safety_offset()
			if _combo_window_left <= 0.0 and _flash_left <= safety_off:
				_flash_invuln_overlap = maxf(0.0, safety_off)
				_flash_left = 0.0
				_combo_window_left = StatsHelper.get_beat_flash_window()
		if _flash_left <= 0.0 and _flash_invuln_overlap <= 0.0:
			if _combo_window_left <= 0.0 and StatsHelper.is_beat_flash_unlocked():
				_combo_window_left = StatsHelper.get_beat_flash_window()
			if _safety <= 0.0:
				bullet_pool.set_invulnerable(false)
				laser_pool.set_invulnerable(false)

	if _flash_invuln_overlap > 0.0:
		_flash_invuln_overlap = maxf(0.0, _flash_invuln_overlap - delta)
		bullet_pool.set_invulnerable(true)
		laser_pool.set_invulnerable(true)
		if _flash_invuln_overlap <= 0.0 and _flash_left <= 0.0 and _safety <= 0.0:
			bullet_pool.set_invulnerable(false)
			laser_pool.set_invulnerable(false)

	_tick_freeze(delta)

	if _safety > 0.0:
		_safety -= delta
		if _safety <= 0.0 and _flash_left <= 0.0 and _flash_invuln_overlap <= 0.0:
			bullet_pool.set_invulnerable(false)
			laser_pool.set_invulnerable(false)

	if skill_vfx and player and not player.is_dead:
		skill_vfx.set_flash_phase(_flash_left, _combo_window_left, player.global_position)
	elif skill_vfx:
		skill_vfx.clear_flash_phase()
	_process_sniper()
	_process_silence_punishment()
	_update_skill_hud()
	_update_overload_banner()
	if _combat_hud:
		_combat_hud.set_survival(_survival)
		_combat_hud.set_skill(&"freeze", StatsHelper.is_freeze_unlocked(), _freeze_cd, StatsHelper.get_freeze_cooldown(), "L")
		_combat_hud.set_skill(&"plasma", StatsHelper.is_plasma_unlocked(), _plasma_cd, StatsHelper.get_plasma_cooldown(), "J")
		_combat_hud.set_skill(&"flash", StatsHelper.is_flash_unlocked(), _flash_cd, StatsHelper.get_flash_cooldown(), "K")
		if _freeze_stack > 0 and StatsHelper.is_ice_and_fire_unlocked():
			_combat_hud.set_multipliers(
				GameState.total_multiplier,
				GameState.heat_multiplier,
				GameState.overload_multiplier,
				StatsHelper.get_ice_and_fire_score_multiplier()
			)


func _on_audio(kind: StringName, intensity: float) -> void:
	if _game_over or GameState.is_paused or _level_clearing:
		return
	_last_audio_at = _survival
	_border_pulse = maxf(_border_pulse, clampf(intensity, 0.2, 1.0))
	if _eq_hud:
		_eq_hud.pulse(intensity)
	var bucket := int(floor(_survival))
	if bucket != _spawn_sec_bucket:
		_spawn_sec_bucket = bucket
		_spawns_this_sec = 0
	var cap := director.get_rate_cap(_survival)
	if _spawns_this_sec >= cap:
		# Phaser: rate-cap is console-only; no on-HUD event debug string.
		return
	var vp := get_viewport().get_visible_rect().size
	var spawned := director.handle_event(kind, maxf(intensity, _intensity), _survival, bullet_pool, vp, get_tree(), laser_pool, player)
	_spawns_this_sec += spawned


func _on_graze(pos: Vector2) -> void:
	# Phaser handleGraze: gated by Grazer star-map node; skipped while Flash is active.
	if not StatsHelper.is_graze_unlocked():
		return
	if _flash_left > 0.0 or _flash_invuln_overlap > 0.0:
		return
	# Phaser: heat on graze; score arrives when the counter-attack spark hits the boss.
	var heat_gain := StatsHelper.get_graze_heat()
	var score := StatsHelper.get_graze_score()
	var spark_mode := GrazeSparkPool.Mode.NORMAL
	var vfx_intensity := 12
	if _freeze_stack > 0:
		score *= 2.0
		spark_mode = GrazeSparkPool.Mode.ICE
		if StatsHelper.is_ice_and_fire_unlocked():
			heat_gain *= StatsHelper.get_ice_and_fire_heat_bonus()
			score *= StatsHelper.get_ice_and_fire_score_multiplier()
			spark_mode = GrazeSparkPool.Mode.FIRE
			vfx_intensity = 36
	heat.add_heat(heat_gain)
	_spark(pos, vfx_intensity)
	SfxManager.play_graze()
	var now := Time.get_ticks_msec()
	if now - _last_graze_spark_ms < 30:
		_maybe_show_graze_tutorial()
		return
	_last_graze_spark_ms = now
	graze_sparks.spawn(pos.x, pos.y, score, spark_mode)
	_maybe_show_graze_tutorial()


func _spark(pos: Vector2, intensity: int = 12) -> void:
	# Phaser grazeCore + grazeParticles (rate-limited ~20ms).
	var now := Time.get_ticks_msec()
	if now - _last_graze_vfx_ms < 20:
		return
	_last_graze_vfx_ms = now
	var burst := GrazeBurst.new()
	add_child(burst)
	burst.play_at(pos, intensity)


func _beam_to_boss(from: Vector2) -> void:
	var line := Line2D.new()
	line.width = 2.0
	line.default_color = Color(1.0, 0.85, 0.2, 0.85)
	line.points = PackedVector2Array([from, boss.global_position])
	line.z_index = 25
	add_child(line)
	var tw := create_tween()
	tw.tween_property(line, "modulate:a", 0.0, 0.28)
	tw.tween_callback(line.queue_free)


func _on_hit() -> void:
	if _game_over or _level_clearing or _safety > 0.0 or _flash_left > 0.0 or _flash_invuln_overlap > 0.0 or (_buster != null and _buster.is_active()):
		return
	_game_over = true
	var death_pos := player.global_position
	player.kill()
	_spawn_death_burst(death_pos)
	SfxManager.play_death()
	if _shake:
		_shake.shake(0.45, 14.0)
	if _overload_banner:
		_overload_banner.hide_banner()
	bullet_pool.clear_all()
	laser_pool.clear_all()
	orb_pool.clear_all()
	graze_sparks.clear_all()
	flash_meteors.clear_all()
	survival_bolts.clear_all()
	if hit_sparks:
		hit_sparks.clear_all()
	_flash_combo = 0
	_combo_window_left = 0.0
	_flash_invuln_overlap = 0.0
	MusicController.pause_music(true)
	if SaveManager.unlock_achievement("ACH_FIRST_DEATH") and _ach_toast:
		_ach_toast.enqueue("ACH_FIRST_DEATH")
	_show_settlement(false)


func _apply_level_config() -> void:
	## Load Phaser-parity LevelConfig for the active track and push into director/heat.
	var track_id := ""
	var mc := get_node_or_null("/root/MusicController")
	if mc != null:
		track_id = str(mc.get("current_track_id"))
	_level_cfg = SaveManager.get_merged_level_config(track_id)
	if director != null:
		director.apply_config(_level_cfg)
	if heat != null:
		heat.set_clear_score(int(_level_cfg.get("clear_score", HeatManager.CLEAR_SCORE)))


func _grant_currency(force_cleared: bool = false) -> Dictionary:
	if _currency_granted:
		return {}
	_currency_granted = true
	var sc := int(heat.score)
	var blue := 0
	var yellow := 0
	var red := 0
	SaveManager.currency["score"] = int(SaveManager.currency.get("score", 0)) + sc
	if StatsHelper.is_data_collection_unlocked():
		# Phaser SettlementScreen cascade: Red → Yellow → Blue on remainder + pity blue.
		var remaining := float(sc)
		if StatsHelper.is_red_data_unlocked():
			var r_rate := maxf(1.0, StatsHelper.get_red_conversion_rate())
			red = int(floor(remaining / r_rate))
			remaining = fmod(remaining, r_rate)
			SaveManager.currency["red"] = int(SaveManager.currency.get("red", 0)) + red
		if StatsHelper.is_yellow_data_unlocked():
			var y_rate := maxf(1.0, StatsHelper.get_yellow_conversion_rate())
			yellow = int(floor(remaining / y_rate))
			remaining = fmod(remaining, y_rate)
			SaveManager.currency["yellow"] = int(SaveManager.currency.get("yellow", 0)) + yellow
		var blue_rate := maxf(1.0, StatsHelper.get_blue_conversion_rate())
		blue = int(floor(remaining / blue_rate))
		if red == 0 and yellow == 0 and blue == 0:
			blue = 1 # Pity consolation
		SaveManager.currency["blue"] = int(SaveManager.currency.get("blue", 0)) + blue
	SaveManager.save()
	var cleared := force_cleared or heat.is_cleared
	var track := MusicController.current_track_id
	var stars := LevelStars.count_for_survival(_survival, _level_cfg.get("star_thresholds", {}))
	var meta: Dictionary = SaveManager.save_run_score(track, sc, _survival, cleared, stars)
	meta["blue"] = blue
	meta["yellow"] = yellow
	meta["red"] = red
	meta["score"] = sc
	meta["survival"] = _survival
	meta["stars"] = stars
	meta["splits"] = heat.get_split_scores()
	meta["cleared"] = cleared
	meta["blue_rate"] = StatsHelper.get_blue_conversion_rate()
	meta["yellow_rate"] = StatsHelper.get_yellow_conversion_rate()
	meta["red_rate"] = StatsHelper.get_red_conversion_rate()
	meta["yellow_unlocked"] = StatsHelper.is_yellow_data_unlocked()
	meta["red_unlocked"] = StatsHelper.is_red_data_unlocked()
	meta["data_unlocked"] = StatsHelper.is_data_collection_unlocked()
	var next_track: Dictionary = MusicController.find_next_track(track) if cleared else {}
	if not next_track.is_empty():
		meta["next_track_id"] = str(next_track.get("id", ""))
		meta["next_track_title"] = str(next_track.get("title", ""))
	return meta


func _show_settlement(cleared: bool, manual_exit: bool = false) -> void:
	game_over_layer.visible = true
	var data := _grant_currency(cleared)
	if data.is_empty():
		# Already granted — still show a minimal panel from current heat state.
		data = {
			"score": int(heat.score),
			"survival": _survival,
			"splits": heat.get_split_scores(),
			"cleared": cleared or heat.is_cleared,
			"stars": LevelStars.count_for_survival(_survival, _level_cfg.get("star_thresholds", {})),
			"blue": 0,
			"yellow": 0,
			"red": 0,
			"new_record": false,
			"new_time": false,
			"blue_rate": StatsHelper.get_blue_conversion_rate(),
			"yellow_rate": StatsHelper.get_yellow_conversion_rate(),
			"red_rate": StatsHelper.get_red_conversion_rate(),
			"yellow_unlocked": StatsHelper.is_yellow_data_unlocked(),
			"red_unlocked": StatsHelper.is_red_data_unlocked(),
			"data_unlocked": StatsHelper.is_data_collection_unlocked(),
		}
	else:
		data["cleared"] = cleared or bool(data.get("cleared", false))
		if not data.has("blue_rate"):
			data["blue_rate"] = StatsHelper.get_blue_conversion_rate()
			data["yellow_rate"] = StatsHelper.get_yellow_conversion_rate()
			data["red_rate"] = StatsHelper.get_red_conversion_rate()
			data["yellow_unlocked"] = StatsHelper.is_yellow_data_unlocked()
			data["red_unlocked"] = StatsHelper.is_red_data_unlocked()
			data["data_unlocked"] = StatsHelper.is_data_collection_unlocked()
	data["manual_exit"] = manual_exit
	GameState.stash_settlement(data)
	if _settlement:
		_settlement.show_result(data)
		# Phaser initialSkipped when isManualExit — jump straight to DONE.
		if manual_exit:
			_settlement.skip_animation()


func _on_clear() -> void:
	if _level_clearing or _game_over:
		return
	_level_clearing = true
	_clear_hyper_dashing = false
	player.is_disabled = true
	bullet_pool.freeze_all(true, 0.0)
	laser_pool.clear_all()
	bullet_pool.set_invulnerable(true)
	laser_pool.set_invulnerable(true)
	_safety = maxf(_safety, 3.0)
	_clear_bg_mult = 1.0
	# Phaser STAGE 1: stop music + time glitch, snap gear toward max.
	MusicController.pause_music(true)
	SfxManager.play_time_glitch()
	_set_gear(5, false)
	if _clear_banner:
		_clear_banner.visible = true
		_clear_banner.modulate.a = 1.0
		_clear_banner.text = LanguageManager.t("settlement.clear")
	if _boss_widget:
		_boss_widget.set_clear_progress(heat.score, heat.clear_score)
	# Phaser: discharge (buster) skips hyper-dash → mega-laser pierce past boss.
	if _buster != null and is_instance_valid(_buster) and _buster.is_active():
		_start_clear_buster_pierce()
	else:
		_start_clear_hyper_dash()


func _start_clear_condense_shatter(shatter_delay: float) -> void:
	if _boss_widget:
		_boss_widget.play_condense()
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_interval(shatter_delay)
	tw.tween_callback(_play_boss_shatter)
	tw.tween_property(self, "_clear_bg_mult", 6.0, 0.45).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_SINE)
	tw.tween_callback(_clear_combat_fx)
	tw.tween_property(self, "_clear_bg_mult", 0.2, 0.35).set_ease(Tween.EASE_OUT)
	if _clear_banner:
		tw.parallel().tween_property(_clear_banner, "modulate:a", 0.0, 0.35)
	tw.tween_callback(_play_clear_flash)
	tw.tween_interval(0.35)
	tw.tween_callback(_finish_level_clear)


func _start_clear_buster_pierce() -> void:
	## Phaser Mega Laser Pierce Clearance: keep Overload Buster beam alive,
	## condense → 400ms → shatter + extend tip past boss → hold → shrink width → flash.
	if _buster != null and is_instance_valid(_buster):
		_buster.begin_pierce_clear()
	if _boss_widget:
		_boss_widget.play_condense()
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_interval(0.4)
	tw.tween_callback(_on_buster_pierce_shatter)
	# Phaser: bg×6 (~1s) and pierce-hold (~1.2s) overlap after shatter.
	tw.set_parallel(true)
	tw.tween_property(self, "_clear_bg_mult", 6.0, 1.0).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_SINE)
	tw.tween_interval(1.2)
	tw.set_parallel(false)
	tw.tween_method(_set_buster_pierce_progress, 0.5, 0.0, 1.5).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_SINE)
	tw.tween_callback(_end_buster_pierce_beam)
	tw.tween_property(self, "_clear_bg_mult", 0.1, 0.8)
	if _clear_banner:
		tw.parallel().tween_property(_clear_banner, "modulate:a", 0.0, 0.4)
	tw.tween_callback(_play_clear_flash)
	tw.tween_interval(0.55)
	tw.tween_callback(_finish_level_clear)


func _on_buster_pierce_shatter() -> void:
	_play_boss_shatter()
	_clear_combat_fx()
	_start_buster_pierce_tip_extend()


func _start_buster_pierce_tip_extend() -> void:
	if _buster == null or not is_instance_valid(_buster) or not _buster.is_pierce_clear():
		return
	var from := player.global_position
	var boss_pos := boss.global_position
	var tip_start: Vector2 = _buster.get_beam_end()
	var delta := boss_pos - from
	var dist := delta.length()
	var dir := delta / dist if dist > 0.001 else Vector2(0.0, -1.0)
	var tip_end := boss_pos + dir * 2000.0
	var et := create_tween()
	et.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	et.tween_method(
		func(p: Vector2) -> void:
			if _buster != null and is_instance_valid(_buster):
				_buster.set_pierce_end(p),
		tip_start,
		tip_end,
		0.2
	).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_CUBIC)


func _set_buster_pierce_progress(p: float) -> void:
	if _buster != null and is_instance_valid(_buster):
		_buster.set_pierce_progress(p)


func _end_buster_pierce_beam() -> void:
	if _buster != null and is_instance_valid(_buster):
		_buster.end_pierce_clear()


func _start_clear_hyper_dash() -> void:
	## Phaser non-discharge clear: face boss → wind-up → cyan dash → condense → shatter.
	_clear_hyper_dashing = true
	var from := player.global_position
	var to_boss := boss.global_position
	var angle := from.angle_to_point(to_boss)
	var target_rot := angle + PI * 0.5
	var windup := from - Vector2(cos(angle), sin(angle)) * 60.0
	_clear_dash_from = windup
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_interval(0.45)
	tw.tween_property(player, "rotation", target_rot, 0.2)
	tw.tween_callback(func():
		_ensure_clear_dash_beam()
	)
	tw.set_parallel(true)
	tw.tween_property(player, "global_position", windup, 0.75).set_ease(Tween.EASE_IN_OUT).set_trans(Tween.TRANS_SINE)
	tw.tween_property(self, "_clear_bg_mult", 5.0, 0.75).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_SINE)
	tw.set_parallel(false)
	tw.tween_callback(func():
		SfxManager.play_flash()
		if skill_vfx:
			skill_vfx.play_flash_dash(windup, to_boss, false)
		_ensure_clear_dash_beam()
		if _clear_dash_beam:
			_clear_dash_beam.visible = true
			_clear_dash_beam.modulate.a = 1.0
			_clear_dash_beam.points = PackedVector2Array([windup, windup])
	)
	tw.tween_property(player, "global_position", to_boss, 0.15).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_CUBIC)
	tw.parallel().tween_method(func(t: float): _sync_clear_dash_beam(windup, t), 0.0, 1.0, 0.15)
	tw.tween_callback(func():
		player.visible = false
		_fade_clear_dash_beam()
		_clear_hyper_dashing = false
	)
	tw.tween_property(self, "_clear_bg_mult", 0.1, 0.55).set_ease(Tween.EASE_OUT)
	tw.tween_callback(func():
		if _boss_widget:
			_boss_widget.play_condense()
	)
	tw.tween_interval(1.0)
	tw.tween_callback(_play_boss_shatter)
	tw.tween_callback(_clear_combat_fx)
	if _clear_banner:
		tw.parallel().tween_property(_clear_banner, "modulate:a", 0.0, 0.35)
	tw.tween_interval(0.55)
	tw.tween_callback(_play_clear_flash)
	tw.tween_interval(0.35)
	tw.tween_callback(_finish_level_clear)


func _clear_combat_fx() -> void:
	bullet_pool.clear_all()
	orb_pool.clear_all()
	graze_sparks.clear_all()
	flash_meteors.clear_all()
	survival_bolts.clear_all()
	if hit_sparks:
		hit_sparks.clear_all()


func _ensure_clear_dash_beam() -> void:
	if _clear_dash_beam != null and is_instance_valid(_clear_dash_beam):
		return
	_clear_dash_beam = Line2D.new()
	_clear_dash_beam.width = 10.0
	_clear_dash_beam.default_color = Color(0.0, 1.0, 1.0, 0.85)
	_clear_dash_beam.z_index = 99
	_clear_dash_beam.antialiased = true
	add_child(_clear_dash_beam)


func _sync_clear_dash_beam(from: Vector2, _t: float) -> void:
	if _clear_dash_beam == null or not is_instance_valid(_clear_dash_beam):
		return
	_clear_dash_beam.points = PackedVector2Array([from, player.global_position])


func _fade_clear_dash_beam() -> void:
	if _clear_dash_beam == null or not is_instance_valid(_clear_dash_beam):
		return
	var beam := _clear_dash_beam
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(beam, "modulate:a", 0.0, 0.12)
	tw.tween_callback(func():
		if is_instance_valid(beam):
			beam.queue_free()
		if _clear_dash_beam == beam:
			_clear_dash_beam = null
	)


func _play_boss_shatter() -> void:
	if _boss_widget:
		_boss_widget.play_shatter()
	SfxManager.play_massive_shatter()
	if boss_shatter_fx:
		boss_shatter_fx.explode(boss.global_position, 180)
	if _shake:
		_shake.shake(0.55, 18.0)


func _play_clear_flash() -> void:
	if _clear_flash == null:
		return
	_clear_flash.visible = true
	_clear_flash.modulate.a = 1.0
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(_clear_flash, "modulate:a", 0.0, 0.55).set_delay(0.12)
	tw.tween_callback(func():
		if _clear_flash:
			_clear_flash.visible = false
	)


func _finish_level_clear() -> void:
	_clear_bg_mult = 1.0
	_level_clearing = false
	_clear_hyper_dashing = false
	if _clear_banner:
		_clear_banner.visible = false
	# Phaser ends the run at settlement after the clear cinematic.
	_game_over = true
	player.is_disabled = true
	bullet_pool.freeze_all(false)
	bullet_pool.clear_all()
	laser_pool.clear_all()
	MusicController.pause_music(true)
	_show_settlement(true)


func _setup_eq_and_sparks() -> void:
	_eq_hud = EqHud.new()
	($HUD/Root as Control).add_child(_eq_hud)
	hit_sparks = HitSparkPool.new()
	add_child(hit_sparks)
	boss_shatter_fx = BossShatterFx.new()
	add_child(boss_shatter_fx)


func _setup_skill_vfx() -> void:
	skill_vfx = SkillVfx.new()
	add_child(skill_vfx)


func _setup_settlement() -> void:
	var old_panel := get_node_or_null("GameOverLayer/Panel") as Control
	if old_panel:
		old_panel.visible = false
	var old_dim := get_node_or_null("GameOverLayer/Dim") as Control
	if old_dim:
		old_dim.visible = false
	_settlement = SettlementPanel.new()
	add_child(_settlement)
	_settlement.retry_pressed.connect(_on_retry)
	_settlement.menu_pressed.connect(_on_menu)
	_settlement.upgrade_pressed.connect(_on_settlement_upgrade)
	_settlement.next_pressed.connect(_on_next_track)
	_ach_toast = AchievementToast.new()
	add_child(_ach_toast)


func _setup_tutorial() -> void:
	_tutorial = TutorialOverlay.new()
	add_child(_tutorial)
	_tutorial.dismissed.connect(_on_tutorial_dismissed)
	# Defer so HUD / pools finish _ready before we pause.
	call_deferred("_boot_start_flow")


func _setup_start_overlay() -> void:
	_start_overlay = StartOverlay.new()
	add_child(_start_overlay)
	_start_overlay.started.connect(_on_run_started)


func _try_resume_settlement() -> bool:
	## Phaser: closing star-map after Upgrade restores SETTLEMENT mode with lastSettlementResult.
	var data := GameState.consume_settlement_return()
	if data.is_empty():
		return false
	_game_over = true
	_currency_granted = true
	_waiting_for_start = false
	GameState.is_paused = false
	if player:
		player.is_disabled = true
	if bullet_pool:
		bullet_pool.set_invulnerable(true)
		bullet_pool.clear_all()
	if laser_pool:
		laser_pool.set_invulnerable(true)
		laser_pool.clear_all()
	if _start_overlay and _start_overlay.has_method("hide_overlay"):
		_start_overlay.hide_overlay()
	elif _start_overlay:
		_start_overlay.visible = false
	if _tutorial and _tutorial.has_method("hide_overlay"):
		_tutorial.hide_overlay()
	MusicController.pause_music(true)
	game_over_layer.visible = true
	if _settlement:
		_settlement.show_result(data)
		if _settlement.has_method("skip_animation"):
			_settlement.skip_animation()
	return true


func _boot_start_flow() -> void:
	if _try_resume_settlement():
		return
	if _game_over:
		return
	if not SaveManager.is_tutorial_seen("introSeen"):
		if _tutorial and not _tutorial.is_active():
			GameState.is_paused = true
			MusicController.pause_music(true)
			_tutorial.show_intro()
		return
	_show_start_overlay()


func _show_start_overlay() -> void:
	if _game_over:
		return
	if _tutorial != null and _tutorial.is_active():
		return
	if _waiting_for_start and _start_overlay != null and _start_overlay.is_active():
		return
	_waiting_for_start = true
	GameState.is_paused = true
	MusicController.pause_music(true)
	pause_layer.visible = false
	var target := 3000
	if heat != null:
		target = int(heat.clear_score)
	if _start_overlay:
		_start_overlay.show_ready(target)


func _on_run_started() -> void:
	_waiting_for_start = false
	GameState.is_paused = false
	pause_layer.visible = false
	if _start_overlay:
		_start_overlay.hide_overlay()
	_safety = maxf(_safety, 2.0)
	if not _game_over:
		MusicController.pause_music(false)


func _maybe_show_intro_tutorial() -> void:
	# Kept for smoke / manual calls; prefer _boot_start_flow.
	_boot_start_flow()


func _maybe_show_graze_tutorial() -> void:
	if _game_over or _level_clearing or _waiting_for_start:
		return
	if SaveManager.is_tutorial_seen("grazeSeen"):
		return
	if _tutorial == null or _tutorial.is_active():
		return
	GameState.is_paused = true
	MusicController.pause_music(true)
	_tutorial.show_graze()


func _on_tutorial_dismissed(kind: StringName) -> void:
	if kind == &"intro":
		SaveManager.mark_tutorial_seen("introSeen")
		# After intro, wait for explicit start key (Phaser waiting-start).
		_show_start_overlay()
		return
	elif kind == &"graze":
		SaveManager.mark_tutorial_seen("grazeSeen")
	GameState.is_paused = false
	pause_layer.visible = false
	if not _game_over and not _waiting_for_start:
		MusicController.pause_music(false)


func _setup_overload_banner() -> void:
	_overload_banner = OverloadBanner.new()
	add_child(_overload_banner)


func _setup_screen_shake() -> void:
	_shake = ScreenShake.new()
	add_child(_shake)
	_shake.setup(self)


func _setup_combat_hud() -> void:
	_combat_hud = CombatHud.new()
	add_child(_combat_hud)
	if not _combat_hud.gear_clicked.is_connected(_on_hud_gear_clicked):
		_combat_hud.gear_clicked.connect(_on_hud_gear_clicked)
	_combat_hud.refresh_labels()
	_sync_combat_hud()


func _on_hud_gear_clicked(gear: int) -> void:
	## Phaser GameHUD segment click → MainScene.setGear(g).
	if not StatsHelper.is_gear_unlocked():
		return
	var prev := _gear
	_set_gear(gear, true)
	if _gear > prev:
		SfxManager.play_gear_up()
	elif _gear < prev:
		SfxManager.play_gear_down()


func _sync_combat_hud() -> void:
	if _combat_hud == null:
		return
	_combat_hud.set_survival(_survival)
	var max_h := heat.get_max_heat() if heat else 1000.0
	var h := heat.heat if heat else 0.0
	_combat_hud.set_heat(h, max_h)
	var ice := 1.0
	if _freeze_stack > 0 and StatsHelper.is_ice_and_fire_unlocked():
		ice = StatsHelper.get_ice_and_fire_score_multiplier()
	_combat_hud.set_multipliers(
		GameState.total_multiplier,
		GameState.heat_multiplier,
		GameState.overload_multiplier,
		ice
	)
	_combat_hud.set_gear(
		_gear,
		StatsHelper.get_min_gear(),
		StatsHelper.get_max_gear(),
		StatsHelper.is_gear_unlocked()
	)
	_combat_hud.set_skill(&"freeze", StatsHelper.is_freeze_unlocked(), _freeze_cd, StatsHelper.get_freeze_cooldown(), "L")
	_combat_hud.set_skill(&"plasma", StatsHelper.is_plasma_unlocked(), _plasma_cd, StatsHelper.get_plasma_cooldown(), "J")
	_combat_hud.set_skill(&"flash", StatsHelper.is_flash_unlocked(), _flash_cd, StatsHelper.get_flash_cooldown(), "K")


func _setup_boss_widget() -> void:
	_boss_widget = BossWidget.new()
	add_child(_boss_widget)
	_boss_widget.set_clear_progress(0.0)
	_boss_widget.set_accent(Color(0.25, 0.9, 1.0))


func _award_score(points: float, kind: StringName, is_plasma: bool = false) -> float:
	var gained := heat.add_score(points, kind)
	if _boss_widget and gained > 0.0:
		_boss_widget.set_clear_progress(heat.score, heat.clear_score)
		_boss_widget.flash_hit(gained, is_plasma)
	elif _boss_widget:
		_boss_widget.set_clear_progress(heat.score, heat.clear_score)
	return gained


func _update_overload_banner() -> void:
	if _overload_banner == null or _game_over:
		return
	if _buster != null and _buster.is_active():
		return
	if StatsHelper.is_overload_buster_unlocked() and heat.heat >= StatsHelper.get_overload_buster_min_heat():
		_overload_banner.show_ready()
	elif _overload_banner.get_state() == OverloadBanner.State.READY:
		_overload_banner.hide_banner()


func _spawn_death_burst(at: Vector2) -> void:
	var burst := DeathBurst.new()
	add_child(burst)
	burst.play_at(at)


func _setup_border() -> void:
	_border = Line2D.new()
	_border.width = 4.0
	_border.default_color = Color(0.0, 1.0, 1.0, 0.1)
	_border.z_index = 80
	_border.closed = true
	add_child(_border)
	_refresh_border_points()
	get_viewport().size_changed.connect(_refresh_border_points)


func _refresh_border_points() -> void:
	if _border == null:
		return
	var s := get_viewport().get_visible_rect().size
	var m := 3.0
	_border.points = PackedVector2Array([
		Vector2(m, m), Vector2(s.x - m, m), Vector2(s.x - m, s.y - m), Vector2(m, s.y - m)
	])


func border_color_for_heat(heat_v: float) -> Color:
	# Phaser MainScene heat-stage border palette.
	if heat_v >= 900.0:
		return Color(1.0, 0.0, 1.0) # overload magenta
	if heat_v >= 800.0:
		return Color(1.0, 0.533, 0.0) # orange
	if heat_v >= 500.0:
		return Color(1.0, 1.0, 0.0) # yellow
	if heat_v >= 200.0:
		return Color(0.0, 1.0, 0.0) # green
	return Color(0.0, 1.0, 1.0) # cyan


func _update_border(delta: float) -> void:
	if _border == null:
		return
	_border_pulse = maxf(0.0, _border_pulse - delta * 1.8)
	var p := _border_pulse
	# Phaser: BPM-synced exp decay pulse (half-speed when BPM > 80).
	if MusicController.is_playing and MusicController.player != null and not GameState.is_paused:
		var bpm := maxf(MusicController.bpm, 1.0)
		var beat_dur := 60.0 / bpm
		if bpm > 80.0:
			beat_dur *= 2.0
		var t := MusicController.player.get_playback_position()
		var phase := fposmod(t, beat_dur) / beat_dur
		p = maxf(p, exp(-5.0 * phase))
	var heat_v := 0.0
	if heat != null:
		heat_v = float(heat.heat)
	var col := border_color_for_heat(heat_v)
	_border.width = 4.0 + p * 12.0
	_border.default_color = Color(col.r, col.g, col.b, 0.1 + p * 0.4)


func _setup_clear_banner() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 8
	add_child(layer)
	_clear_banner = Label.new()
	_clear_banner.visible = false
	_clear_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_clear_banner.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_clear_banner.add_theme_font_size_override("font_size", 48)
	_clear_banner.add_theme_color_override("font_color", Color(1.0, 0.95, 0.4))
	_clear_banner.set_anchors_preset(Control.PRESET_FULL_RECT)
	_clear_banner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(_clear_banner)
	_clear_flash = ColorRect.new()
	_clear_flash.visible = false
	_clear_flash.color = Color(1, 1, 1, 1)
	_clear_flash.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_clear_flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_clear_flash.modulate.a = 0.0
	layer.add_child(_clear_flash)


func _on_boss_damaged(amount: float, source: StringName) -> void:
	_update_boss_hud()
	if hit_sparks:
		var big := source in [&"OVERLOAD_BUSTER", &"GEM", &"FLASH"]
		var n := 28 if big else clampi(int(8.0 + amount * 0.04), 8, 40)
		hit_sparks.burst(boss.global_position, n, big)


func _update_boss_hud() -> void:
	($HUD/Root/BossBar as ProgressBar).value = boss.get_hp_ratio() * 100.0
	($HUD/Root/BossValue as Label).text = "%d / %d" % [int(boss.hp), int(boss.max_hp)]


func _notification(what: int) -> void:
	# Phaser window blur → auto-pause while a run is live.
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		_pause_from_focus_loss()


func _pause_from_focus_loss() -> void:
	if _game_over or _level_clearing or _waiting_for_start:
		return
	if _tutorial != null and _tutorial.is_active():
		return
	if GameState.is_paused:
		return
	GameState.is_paused = true
	pause_layer.visible = true
	MusicController.pause_music(true)


func pause_from_focus_loss() -> void:
	## Test / tooling hook for focus-loss auto-pause.
	_pause_from_focus_loss()


func _unhandled_input(event: InputEvent) -> void:
	if _music_loading != null and _music_loading.is_blocking():
		return
	if event.is_action_pressed("pause") and not _game_over:
		if _tutorial != null and _tutorial.is_active():
			return
		if _waiting_for_start:
			return
		GameState.is_paused = not GameState.is_paused
		pause_layer.visible = GameState.is_paused
		MusicController.pause_music(GameState.is_paused)
		return
	if _game_over or GameState.is_paused or _waiting_for_start:
		return
	if event.is_action_pressed("skill_plasma") and _plasma_cd <= 0.0:
		_cast_plasma()
	elif event.is_action_pressed("skill_flash") and _flash_cd <= 0.0:
		_cast_flash()
	elif event.is_action_pressed("skill_freeze") and _freeze_cd <= 0.0:
		_cast_freeze()
	elif event.is_action_pressed("skill_buster"):
		_cast_buster()
	elif event.is_action_pressed("gear_up"):
		_change_gear(1)
	elif event.is_action_pressed("gear_down"):
		_change_gear(-1)
	elif event is InputEventMouseButton and event.pressed:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_WHEEL_UP:
			_change_gear(1)
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			_change_gear(-1)


func _init_gear() -> void:
	var saved := int(SaveManager.settings.get("last_gear", 3))
	_set_gear(saved, false)


func _change_gear(delta: int) -> void:
	if not StatsHelper.is_gear_unlocked():
		return
	var prev := _gear
	_set_gear(_gear + delta, true)
	if _gear > prev:
		SfxManager.play_gear_up()
	elif _gear < prev:
		SfxManager.play_gear_down()


func _set_gear(target: int, persist: bool = true) -> void:
	var lo := StatsHelper.get_min_gear()
	var hi := StatsHelper.get_max_gear()
	var next := clampi(target, lo, hi)
	_gear = next
	player.speed_mult = StatsHelper.get_gear_speed_mult(_gear)
	if persist:
		SaveManager.settings["last_gear"] = _gear
		SaveManager.save()
	_update_skill_hud()


func _cast_plasma() -> void:
	if not StatsHelper.is_plasma_unlocked():
		return
	var cost := StatsHelper.get_plasma_heat_cost()
	if not heat.spend_heat(cost):
		return
	_plasma_cd = StatsHelper.get_plasma_cooldown()
	var radius := StatsHelper.get_plasma_radius()
	var cleared := bullet_pool.clear_in_radius(player.global_position, radius)
	SfxManager.play_plasma()
	if skill_vfx:
		skill_vfx.play_plasma(player.global_position, radius, StatsHelper.get_plasma_duration())
	if StatsHelper.is_plasma_transfer_unlocked():
		_spawn_plasma_orbs(cleared)
	else:
		var dmg := float(cleared.size()) * StatsHelper.get_plasma_boss_damage_per_clear()
		if dmg > 0.0:
			boss.apply_damage(dmg, &"PLASMA")
			_beam_to_boss(player.global_position)
		_award_score(float(cleared.size()) * 2.0 + dmg * 0.1, &"PLASMA", true)
	for p in cleared:
		_spark(p)


func _spawn_plasma_orbs(cleared: Array[Vector2]) -> void:
	const MAX_ORBS := 50
	var spawned := 0
	var orb_score := StatsHelper.get_plasma_orb_score()
	var dup1 := StatsHelper.get_plasma_duplicate_chance()
	var dup2 := StatsHelper.get_plasma_duplicate2_chance()
	var gem_chance := StatsHelper.get_plasma_gem_chance()
	for pos in cleared:
		if spawned >= MAX_ORBS:
			break
		spawned += _try_spawn_orb_at(pos, orb_score, gem_chance)
		if spawned >= MAX_ORBS:
			break
		if randf() < dup1:
			var a1 := randf() * TAU
			spawned += _try_spawn_orb_at(pos + Vector2(cos(a1), sin(a1)) * 20.0, orb_score, gem_chance)
			if spawned >= MAX_ORBS:
				break
			if randf() < dup2:
				var a2 := a1 + PI + randf_range(-0.25, 0.25)
				spawned += _try_spawn_orb_at(pos + Vector2(cos(a2), sin(a2)) * 20.0, orb_score, gem_chance)


func _try_spawn_orb_at(pos: Vector2, gold_score: float, gem_chance: float) -> int:
	if randf() < gem_chance:
		return 1 if orb_pool.spawn_gem(pos.x, pos.y, 50000.0) >= 0 else 0
	return 1 if orb_pool.spawn_gold(pos.x, pos.y, gold_score) >= 0 else 0


func _on_orb_boss_hit(score: float, damage: float, is_gem: bool) -> void:
	_award_score(score, &"PLASMA", true)
	boss.apply_damage(damage, &"GEM" if is_gem else &"PLASMA")
	if is_gem:
		SfxManager.play_gem()
	else:
		SfxManager.play_coin()
	_spark(boss.global_position)


func _on_graze_spark_hit(score: float, damage: float, mode: int = 0) -> void:
	var kind: StringName = &"GRAZE"
	if mode == GrazeSparkPool.Mode.ICE or mode == GrazeSparkPool.Mode.FIRE:
		kind = &"FREEZE_GRAZE"
	_award_score(score, kind, kind == &"PLASMA")
	if damage > 0.0:
		boss.apply_damage(damage, &"GRAZE")
	_spark(boss.global_position)



func _on_flash_meteor_hit(score: float, damage: float) -> void:
	_award_score(score, &"FLASH_GRAZE", false)
	if damage > 0.0:
		boss.apply_damage(damage, &"FLASH")
	_spark(boss.global_position)


func _convert_flash_bullets() -> void:
	if not StatsHelper.is_flash_meteor_unlocked():
		return
	var radius := maxf(player.hit_radius * 8.0, StatsHelper.get_graze_radius())
	var cleared := bullet_pool.clear_in_radius(player.global_position, radius)
	if cleared.is_empty():
		return
	var reverse := player.global_position.angle_to_point(boss.global_position) + PI
	_spawn_flash_meteors(cleared, reverse)


func _spawn_flash_meteors(cleared: Array[Vector2], base_angle: float) -> void:
	var score := StatsHelper.get_graze_score() * StatsHelper.get_flash_meteor_multiplier()
	score *= StatsHelper.get_flash_combo_score_mult()
	var per_bullet := mini(10, StatsHelper.get_flash_meteor_count(_flash_combo))
	for pos in cleared:
		for j in per_bullet:
			var ang := base_angle if j == 0 else base_angle + randf_range(-0.5, 0.5)
			flash_meteors.spawn(pos.x, pos.y, score, ang)



func _on_survival_tick(base_score: float) -> void:
	if _game_over or _safety > 0.0:
		return
	survival_bolts.spawn_from_hud(base_score)
	if _combat_hud:
		_combat_hud.flash_survival()


func _on_survival_bolt_hit(score: float, damage: float, kind: StringName) -> void:
	_award_score(score, kind, kind == &"PLASMA")
	if damage > 0.0:
		boss.apply_damage(damage, kind)
	_spark(boss.global_position)


func _cast_flash() -> void:
	if not StatsHelper.is_flash_unlocked():
		return
	# Beat Flash combo: chain within the post-flash window to cut cost.
	if StatsHelper.is_beat_flash_unlocked() and _combo_window_left > 0.0:
		_flash_combo += 1
	else:
		_flash_combo = 0
	_combo_window_left = 0.0
	_flash_invuln_overlap = 0.0

	var cost := StatsHelper.get_flash_heat_cost()
	if _flash_combo > 0:
		var reduction := float(_flash_combo) * StatsHelper.get_beat_flash_cost_reduction_per_stack()
		var ratio := maxf(StatsHelper.get_beat_flash_min_cost_ratio(), 1.0 - reduction)
		cost *= ratio
	if not heat.spend_heat(cost):
		# Failed spend should not keep a phantom combo bump.
		if _flash_combo > 0:
			_flash_combo = maxi(0, _flash_combo - 1)
		return
	_flash_cd = StatsHelper.get_flash_cooldown()
	_flash_left = StatsHelper.get_flash_duration()
	bullet_pool.set_invulnerable(true)
	laser_pool.set_invulnerable(true)
	SfxManager.play_flash()

	var chain := _flash_combo > 0
	_do_flash_dash(chain)
	if skill_vfx:
		if chain:
			skill_vfx.show_flash_combo(_flash_combo)
			SfxManager.play_coin() # Phaser reuses satisfying feedback on combo
		else:
			skill_vfx.hide_flash_combo()

	# Basic Counter Meteor: blast nearby bullets into boss-bound meteors.
	if StatsHelper.is_flash_meteor_unlocked() and not StatsHelper.is_beat_flash_unlocked():
		var radius := StatsHelper.get_graze_radius() * 3.0
		var cleared := bullet_pool.clear_in_radius(player.global_position, radius)
		_spawn_flash_meteors(cleared, player.global_position.angle_to_point(boss.global_position))
	elif StatsHelper.is_beat_flash_unlocked() and StatsHelper.is_flash_meteor_unlocked():
		# Beat Flash also clears a small burst on cast.
		_convert_flash_bullets()


func _flash_dash_dir() -> Vector2:
	var dir := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	if dir != Vector2.ZERO:
		return dir.normalized()
	# Player rotation faces "up" at 0; movement facing is rotation - PI/2.
	return Vector2.from_angle(player.rotation - PI * 0.5)


func _do_flash_dash(is_chain: bool) -> void:
	const DIST := 250.0
	var from := player.global_position
	var dir := _flash_dash_dir()
	var vp := get_viewport().get_visible_rect().size
	var to := from + dir * DIST
	to.x = clampf(to.x, 20.0, vp.x - 20.0)
	to.y = clampf(to.y, 50.0, vp.y - 50.0)
	player.global_position = to
	if skill_vfx:
		skill_vfx.play_flash_dash(from, to, is_chain)


func _process_sniper() -> void:
	if _game_over or player.is_dead or _safety > 0.0 or _sniper_firing:
		return
	if _survival < _next_sniper_at:
		return
	if not director.is_sniper_ready(_survival):
		return
	var params := DifficultyDirector.sniper_params(MusicController.bpm)
	_next_sniper_at = _survival + float(params["interval"])
	_fire_sniper_salvo(int(params["count"]))


func _fire_sniper_salvo(count: int) -> void:
	if player == null or player.is_dead:
		return
	count = clampi(count, 1, 12)
	var vp := get_viewport().get_visible_rect().size
	var edge := randi() % 4
	var sx := 0.0
	var sy := 0.0
	match edge:
		0:
			sx = randf_range(50.0, vp.x - 50.0)
			sy = 40.0
		1:
			sx = randf_range(50.0, vp.x - 50.0)
			sy = vp.y - 40.0
		2:
			sx = 40.0
			sy = randf_range(50.0, vp.y - 50.0)
		_:
			sx = vp.x - 40.0
			sy = randf_range(50.0, vp.y - 50.0)

	_sniper_firing = true
	var warn := _make_sniper_warning(Vector2(sx, sy))
	add_child(warn)
	var tw := create_tween()
	for _k in 4:
		tw.tween_property(warn, "modulate:a", 0.15, 0.125)
		tw.tween_property(warn, "modulate:a", 1.0, 0.125)
	tw.tween_callback(func():
		if is_instance_valid(warn):
			warn.queue_free()
		_spawn_sniper_shots(sx, sy, count)
	)


func _make_sniper_warning(at: Vector2) -> Node2D:
	var root := Node2D.new()
	root.global_position = at
	root.z_index = 50
	var tri := Polygon2D.new()
	tri.color = Color(1.0, 0.8, 0.0, 1.0)
	tri.polygon = PackedVector2Array([
		Vector2(0, -28), Vector2(24, 18), Vector2(-24, 18)
	])
	root.add_child(tri)
	var mark := Label.new()
	mark.text = "!"
	mark.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	mark.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	mark.add_theme_color_override("font_color", Color(1, 0, 0))
	mark.add_theme_font_size_override("font_size", 28)
	mark.position = Vector2(-10, -18)
	mark.size = Vector2(20, 28)
	root.add_child(mark)
	return root


func _spawn_sniper_shots(sx: float, sy: float, count: int) -> void:
	for i in count:
		if _game_over or player == null or player.is_dead:
			break
		var ang := rad_to_deg(atan2(player.global_position.y - sy, player.global_position.x - sx))
		bullet_pool.fire(sx, sy, ang, 675.0, Color(0.0, 1.0, 1.0), BulletPool.Behavior.NORMAL, {"radius": 7.0})
	_sniper_firing = false


func _process_silence_punishment() -> void:
	if _game_over or player.is_dead or _safety > 0.0:
		return
	if _survival <= 2.0:
		return
	if _survival - _last_audio_at <= 12.0:
		return
	if _survival - _last_punish_at <= 0.1:
		return
	_last_punish_at = _survival
	_fire_silence_burst()


func _fire_silence_burst() -> void:
	if player == null or player.is_dead:
		return
	var vp := get_viewport().get_visible_rect().size
	for _i in 5:
		var x := randf_range(0.0, vp.x)
		var y := randf_range(0.0, vp.y * 0.5)
		var ang := atan2(player.global_position.y - y, player.global_position.x - x)
		ang += randf_range(-1.0, 1.0)
		var speed := randf_range(300.0, 600.0)
		bullet_pool.fire(
			x, y, rad_to_deg(ang), speed, Color(1.0, 0.1, 0.1), BulletPool.Behavior.HOMING,
			{"turn_rate": 0.02, "homing_duration": 4.0, "radius": 8.0}
		)


func _cast_buster() -> void:
	if _buster == null or _buster.is_active():
		return
	if not StatsHelper.is_overload_buster_unlocked():
		return
	if heat.heat < StatsHelper.get_overload_buster_min_heat():
		return
	_buster_heat0 = heat.heat
	# Freeze world bullets, grant safety, snapshot for suck-in VFX, then clear.
	bullet_pool.set_invulnerable(true)
	laser_pool.set_invulnerable(true)
	bullet_pool.freeze_all(true, 0.0)
	laser_pool.clear_all()
	var absorb_positions: Array[Vector2] = bullet_pool.snapshot_active_positions()
	var absorbed := absorb_positions.size()
	bullet_pool.clear_all()
	_safety = maxf(_safety, 3.0)
	player.set_overload_visuals(true)
	player.set_heat_visuals(heat.heat)
	_buster.start(player, boss, absorbed, StatsHelper.get_graze_score(), absorb_positions)
	SfxManager.play_buster()
	if _overload_banner:
		_overload_banner.show_fire(2.0)
	if _shake:
		_shake.shake(0.55, 16.0)


func _update_buster_heat() -> void:
	if _buster == null or not _buster.is_active():
		return
	# Drain heat from start value down to 0 across the laser duration.
	heat.set_heat(_buster_heat0 * (1.0 - _buster.get_progress()))


func _on_buster_tick(score: float, damage: float) -> void:
	if score > 0.0:
		_award_score(score, &"OVERLOAD_BUSTER", true)
	if damage > 0.0:
		boss.apply_damage(damage, &"OVERLOAD_BUSTER")


func _on_buster_finished() -> void:
	# Phaser MainScene: restore heat via Energy Recovery (level * 50, else 0).
	heat.set_heat(StatsHelper.get_energy_recovery_rate())
	bullet_pool.freeze_all(false)
	if _safety <= 0.0 and _flash_left <= 0.0 and _flash_invuln_overlap <= 0.0:
		bullet_pool.set_invulnerable(false)
		laser_pool.set_invulnerable(false)
	player.set_overload_visuals(heat.is_overload())
	player.set_heat_visuals(heat.heat)



func _tick_freeze(delta: float) -> void:
	if _freeze_remainings.is_empty():
		return
	for i in range(_freeze_remainings.size() - 1, -1, -1):
		_freeze_remainings[i] = float(_freeze_remainings[i]) - delta
		if float(_freeze_remainings[i]) <= 0.0:
			_freeze_remainings.remove_at(i)
			_freeze_stack = maxi(0, _freeze_stack - 1)
	if _freeze_remainings.is_empty():
		_freeze_stack = 0
		_freeze_left = 0.0
		bullet_pool.freeze_all(false)
		_update_freeze_overlay()
		SfxManager.play_freeze_shatter()
	else:
		_freeze_left = float(_freeze_remainings[0])
		for r in _freeze_remainings:
			_freeze_left = maxf(_freeze_left, float(r))
		_apply_freeze_slow()
		_update_freeze_overlay()


func _apply_freeze_slow() -> void:
	if _freeze_stack <= 0:
		bullet_pool.freeze_all(false)
		return
	var base := StatsHelper.get_freeze_slow()
	var factor := pow(base, float(_freeze_stack))
	bullet_pool.freeze_all(true, factor)


func _setup_freeze_overlay() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 7
	add_child(layer)
	_freeze_overlay = ColorRect.new()
	_freeze_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_freeze_overlay.color = Color(0.2, 0.8, 1.0, 0.0)
	_freeze_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(_freeze_overlay)


func _update_freeze_overlay() -> void:
	if _freeze_overlay == null:
		return
	if _freeze_stack <= 0:
		_freeze_overlay.color.a = 0.0
		return
	var a := minf(0.6, 0.15 + float(_freeze_stack - 1) * 0.15)
	_freeze_overlay.color = Color(0.2, 0.8, 1.0, a)


func _cast_freeze() -> void:
	if not StatsHelper.is_freeze_unlocked():
		return
	var cost := StatsHelper.get_freeze_heat_cost()
	# Free freeze chaining at 1000 heat when overload is unlocked (Phaser Discharge combo).
	if StatsHelper.is_overload_unlocked() and heat.heat >= 1000.0:
		cost = 0.0
	if cost > 0.0 and not heat.spend_heat(cost):
		return
	_freeze_cd = StatsHelper.get_freeze_cooldown()
	var dur := StatsHelper.get_freeze_duration()
	_freeze_stack += 1
	_freeze_remainings.append(dur)
	_freeze_left = dur
	_apply_freeze_slow()
	_update_freeze_overlay()
	SfxManager.play_freeze_start()


func _update_skill_hud() -> void:
	# Skills / gear live on CombatHud; keep Skills label as a hidden debug dump.
	var combo := (" x%d" % _flash_combo) if _flash_combo > 0 else ""
	($HUD/Root/Skills as Label).text = "P%.1f F%.1f%s Z%.1f G%d" % [
		_plasma_cd, _flash_cd, combo, _freeze_cd, _gear
	]
	if _combat_hud:
		_combat_hud.set_gear(
			_gear,
			StatsHelper.get_min_gear(),
			StatsHelper.get_max_gear(),
			StatsHelper.is_gear_unlocked()
		)


func _on_score_ui(score: int, _s: int, graze: int) -> void:
	($HUD/Root/ScoreValue as Label).text = "%d   G %d" % [score, graze]
	if _combat_hud:
		_combat_hud.set_score(score, graze)


func _on_heat_ui(h: float) -> void:
	($HUD/Root/HeatBar as ProgressBar).value = h
	($HUD/Root/HeatValue as Label).text = str(int(h))
	($HUD/Root/HeatBar as ProgressBar).modulate = Color(1, 0.25, 0.15) if heat.is_overload() else Color(1, 1, 0.45)
	if _combat_hud:
		_combat_hud.set_heat(h, heat.get_max_heat())
	if player:
		player.set_heat_visuals(h)


func _on_mult_ui(total: float, heat_m: float, overload_m: float) -> void:
	($HUD/Root/MultValue as Label).text = "x%.1f" % total
	if _combat_hud:
		var ice := 1.0
		if _freeze_stack > 0 and StatsHelper.is_ice_and_fire_unlocked():
			ice = StatsHelper.get_ice_and_fire_score_multiplier()
		_combat_hud.set_multipliers(total, heat_m, overload_m, ice)


func _refresh_labels() -> void:
	($HUD/Root/ScoreLabel as Label).text = LanguageManager.t("hud.score")
	($HUD/Root/HeatLabel as Label).text = LanguageManager.t("hud.heat")
	($HUD/Root/BossLabel as Label).text = "BOSS"
	var pause_raw := LanguageManager.t("game.paused")
	($PauseLayer/Panel/VBox/Title as Label).text = pause_raw
	if _pause_title_rich:
		_pause_title_rich.text = _pause_title_bbcode(pause_raw)
	($PauseLayer/Panel/VBox/ResumeBtn as Button).text = LanguageManager.t("pause.resume")
	($PauseLayer/Panel/VBox/RestartBtn as Button).text = LanguageManager.t("pause.restart")
	($PauseLayer/Panel/VBox/MenuBtn as Button).text = LanguageManager.t("pause.exit")
	_refresh_pause_row_labels()
	if _combat_hud:
		_combat_hud.refresh_labels()
	($GameOverLayer/Panel/VBox/RetryBtn as Button).text = LanguageManager.t("game.retry")
	($GameOverLayer/Panel/VBox/MenuBtn as Button).text = LanguageManager.t("game.menu")


func _on_resume() -> void:
	SfxManager.play_ui_click()
	GameState.is_paused = false
	pause_layer.visible = false
	MusicController.pause_music(false)


func _on_restart_pressed() -> void:
	SfxManager.play_ui_click()
	_show_pause_confirm(
		LanguageManager.t("pause.restart_confirm"),
		LanguageManager.t("pause.restart_message"),
		LanguageManager.t("pause.restart"),
		_do_restart
	)


func _on_menu() -> void:
	# Pause exit asks for confirmation (Phaser PauseMenu); game-over / settlement exits immediately.
	if pause_layer.visible and GameState.is_paused:
		SfxManager.play_ui_click()
		_show_pause_confirm(
			LanguageManager.t("pause.exit_confirm"),
			LanguageManager.t("pause.exit_message"),
			LanguageManager.t("pause.exit"),
			_do_pause_exit_to_settlement
		)
		return
	SfxManager.play_ui_click()
	_do_exit_to_menu()


func _do_restart() -> void:
	GameState.is_paused = false
	pause_layer.visible = false
	MusicController.pause_music(false)
	get_tree().reload_current_scene()


func _do_pause_exit_to_settlement() -> void:
	## Phaser pause Exit → settlement with isManualExit (ABORTED), cascade skipped.
	GameState.is_paused = false
	pause_layer.visible = false
	var existing := pause_layer.get_node_or_null("PauseConfirm")
	if existing:
		existing.queue_free()
	if _game_over:
		_do_exit_to_menu()
		return
	_game_over = true
	player.is_disabled = true
	bullet_pool.freeze_all(false)
	MusicController.pause_music(true)
	var cleared := heat.is_cleared or heat.score >= heat.clear_score
	_show_settlement(cleared, true)


func _do_exit_to_menu() -> void:
	GameState.is_paused = false
	pause_layer.visible = false
	MusicController.stop()
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")


func _show_pause_confirm(title: String, message: String, confirm_label: String, on_ok: Callable) -> void:
	# Replace any prior dialog so smoke / rapid clicks stay clean.
	var existing := pause_layer.get_node_or_null("PauseConfirm")
	if existing:
		existing.queue_free()
	var dlg := ConfirmationModal.new()
	dlg.name = "PauseConfirm"
	dlg.process_mode = Node.PROCESS_MODE_ALWAYS
	dlg.configure(title, message, confirm_label, LanguageManager.t("menu.cancel"), true)
	pause_layer.add_child(dlg)
	dlg.confirmed.connect(func():
		on_ok.call()
	)
	dlg.popup_centered()


func _on_retry() -> void:
	MusicController.pause_music(false)
	get_tree().reload_current_scene()


func _on_next_track(track_id: String) -> void:
	if track_id == "":
		_on_retry()
		return
	MusicController.play_track(track_id)
	get_tree().reload_current_scene()


func _on_settlement_upgrade() -> void:
	GameState.is_paused = false
	GameState.begin_settlement_upgrade()
	MusicController.stop()
	get_tree().change_scene_to_file("res://scenes/star_map.tscn")


func get_flash_safety_offset_sec() -> float:
	return StatsHelper.get_flash_safety_offset()
