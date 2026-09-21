class_name SettlementPanel
extends CanvasLayer
## End-of-run summary with Phaser SettlementScreen cascade phases + Next Track.

signal retry_pressed
signal menu_pressed
signal upgrade_pressed
signal next_pressed(track_id: String)

const TIME_DUR := 2.0
const SCORE_DUR := 1.5
const RES_DUR := 1.0
const TICK_INTERVAL := 0.05 # Phaser SettlementScreen TICK_INTERVAL = 50ms

var _root: Control
var _dim: ColorRect
var _columns: HBoxContainer
var _left_panel: Control
var _left_accent: Control
var _right_panel: Control
var _title: RichTextLabel
var _stars: Label
var _time_caption: Label
var _time: Label
var _total_caption: Label
var _total: Label
var _record: Label # legacy joined text (hidden); badges are Phaser chrome
var _badge_time: PanelContainer
var _badge_score: PanelContainer
var _badge_time_label: Label
var _badge_score_label: Label
var _status_badge: PanelContainer
var _status_badge_label: Label
var _has_new_record := false
var _has_new_time := false
var _badge_bounce := 0.0
var _status_pulse := 0.0
var _manual_exit := false
var _cleared_run := false
var _splits: Label
var _breakdown_box: VBoxContainer
var _gains: Label
var _gains_box: VBoxContainer
var _conv_panel: PanelContainer
var _conv_title: Label
var _conv_status: Label
var _upgrade_sub: Label
var _cta_divider: ColorRect
var _blue_rate := 100.0
var _yellow_rate := 10000.0
var _red_rate := 1000000.0
var _yellow_unlocked := false
var _red_unlocked := false
var _data_unlocked := false
var _phase_label: Label
var _skip_hint: HBoxContainer
var _skip_hint_glyph: Label
var _skip_hint_label: Label
var _skip_pulse := 0.0
var _next_btn: Button
var _upgrade: Button
var _retry: Button
var _menu: Button
var _tutorial: TutorialOverlay

var _data: Dictionary = {}
var _phase: StringName = &"DONE"
var _elapsed := 0.0
var _animating := false
var _tick_accum := 0.0
var _chime_time := false
var _chime_score := false
var _chime_res := false
var _final_survival := 0.0
var _final_score := 0
var _final_blue := 0
var _final_yellow := 0
var _final_red := 0
var _final_splits: Dictionary = {}
var _next_track_id := ""


func _ready() -> void:
	layer = 20
	process_mode = Node.PROCESS_MODE_ALWAYS
	_root = Control.new()
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_STOP
	_root.gui_input.connect(_on_root_input)
	add_child(_root)

	var dim := ColorRect.new()
	dim.name = "Backdrop"
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	## Phaser SettlementScreen: bg-black/95 (near-opaque black overlay).
	dim.color = Color(0.0, 0.0, 0.0, 0.95)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_dim = dim
	_root.add_child(dim)

	# Phaser SettlementScreen: Keyboard glyph + skip hint (top-12 right-12, gray-600, pulse).
	_skip_hint = HBoxContainer.new()
	_skip_hint.name = "SkipHint"
	_skip_hint.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	_skip_hint.anchor_left = 1.0
	_skip_hint.anchor_right = 1.0
	_skip_hint.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	_skip_hint.offset_left = -360.0
	_skip_hint.offset_right = -48.0 # right-12
	_skip_hint.offset_top = 48.0 # top-12
	_skip_hint.offset_bottom = 72.0
	_skip_hint.alignment = BoxContainer.ALIGNMENT_END
	_skip_hint.add_theme_constant_override("separation", 8) # gap-2
	_skip_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_skip_hint.visible = false
	_skip_hint_glyph = Label.new()
	_skip_hint_glyph.name = "KeyboardGlyph"
	_skip_hint_glyph.text = "⌨" # lucide Keyboard
	_skip_hint_glyph.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_skip_hint_glyph.add_theme_font_size_override("font_size", 16)
	_skip_hint_glyph.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5)) # gray-600
	_skip_hint_glyph.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_skip_hint.add_child(_skip_hint_glyph)
	_skip_hint_label = Label.new()
	_skip_hint_label.name = "SkipText"
	_skip_hint_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_skip_hint_label.add_theme_font_size_override("font_size", 12) # text-xs
	_skip_hint_label.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5)) # gray-600
	_skip_hint_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_skip_hint.add_child(_skip_hint_label)
	_root.add_child(_skip_hint)

	# Phaser SettlementScreen: RESULT absolute top-center (text-8xl gradient).
	_title = RichTextLabel.new()
	_title.name = "ResultTitle"
	_title.set_anchors_preset(Control.PRESET_TOP_WIDE)
	_title.offset_top = 18.0
	_title.offset_bottom = 110.0
	_title.bbcode_enabled = true
	_title.fit_content = false
	_title.scroll_active = false
	_title.autowrap_mode = TextServer.AUTOWRAP_OFF
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("normal_font_size", 96)
	_title.add_theme_color_override("default_color", Color(0.95, 0.98, 1.0))
	_title.add_theme_constant_override("outline_size", 3)
	_title.add_theme_color_override("font_outline_color", Color(1, 1, 1, 0.25))
	_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(_title)

	# Phaser flex two-column: left stats (w-1/2) | right conversion + CTAs (w-1/2).
	_columns = HBoxContainer.new()
	_columns.name = "SettlementColumns"
	_columns.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_columns.offset_top = 108.0
	_columns.add_theme_constant_override("separation", 0)
	_columns.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(_columns)

	_left_panel = Control.new()
	_left_panel.name = "LeftPanel"
	_left_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_left_panel.size_flags_stretch_ratio = 1.0
	_left_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_left_panel.clip_contents = true
	_columns.add_child(_left_panel)

	# Phaser left cyan accent rail: gradient-to-b from-cyan-500/0 via-cyan-500/50 to-cyan-500/0.
	_left_accent = SettlementLeftAccent.new()
	_left_accent.name = "LeftAccent"
	_left_panel.add_child(_left_accent)

	var left_v := VBoxContainer.new()
	left_v.name = "LeftColumn"
	left_v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	left_v.offset_left = 48.0
	left_v.offset_right = -32.0
	left_v.offset_top = 8.0
	left_v.offset_bottom = -24.0
	left_v.add_theme_constant_override("separation", 8)
	left_v.alignment = BoxContainer.ALIGNMENT_BEGIN
	left_v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_left_panel.add_child(left_v)

	_phase_label = Label.new()
	_phase_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	_phase_label.add_theme_font_size_override("font_size", 12)
	_phase_label.add_theme_color_override("font_color", Color(0.55, 0.65, 0.75))
	left_v.add_child(_phase_label)

	_total_caption = Label.new()
	_total_caption.name = "TotalCaption"
	_total_caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	_total_caption.add_theme_font_size_override("font_size", 18)
	_total_caption.add_theme_color_override("font_color", Color(0.05, 0.75, 0.85)) # cyan-500
	_total_caption.text = LanguageManager.t("settlement.total")
	left_v.add_child(_total_caption)

	var total_row := HBoxContainer.new()
	total_row.alignment = BoxContainer.ALIGNMENT_BEGIN
	total_row.add_theme_constant_override("separation", 16)
	left_v.add_child(total_row)

	var total_stack := VBoxContainer.new()
	total_stack.add_theme_constant_override("separation", 0)
	total_row.add_child(total_stack)

	_total = Label.new()
	_total.name = "TotalScore"
	_total.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	_total.add_theme_font_size_override("font_size", 72)
	_total.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0))
	total_stack.add_child(_total)

	_badge_score = _make_new_badge()
	_badge_score_label = _badge_score.get_node("Label") as Label
	_badge_score.rotation_degrees = 12.0
	# Overlay-ish beside total: keep in row for layout simplicity.
	total_row.add_child(_badge_score)

	_status_badge = _make_status_badge()
	_status_badge_label = _status_badge.get_node("Label") as Label
	total_row.add_child(_status_badge)

	var time_row := HBoxContainer.new()
	time_row.alignment = BoxContainer.ALIGNMENT_BEGIN
	time_row.add_theme_constant_override("separation", 12)
	left_v.add_child(time_row)

	_badge_time = _make_new_badge()
	_badge_time_label = _badge_time.get_node("Label") as Label
	time_row.add_child(_badge_time)

	# Phaser: gray tracking-widest SURVIVAL TIME caption + text-3xl mono clock.
	_time_caption = Label.new()
	_time_caption.name = "TimeCaption"
	_time_caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	_time_caption.add_theme_font_size_override("font_size", 14)
	_time_caption.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5)) # gray-500
	_time_caption.add_theme_constant_override("letter_spacing", 2) # tracking-widest
	_time_caption.text = LanguageManager.t("settlement.survival")
	time_row.add_child(_time_caption)

	_time = Label.new()
	_time.name = "SurvivalClock"
	_time.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	_time.add_theme_font_size_override("font_size", 30) # text-3xl
	_time.add_theme_color_override("font_color", Color(0.75, 0.8, 0.85)) # gray-300
	time_row.add_child(_time)

	_stars = Label.new()
	_stars.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	_stars.add_theme_font_size_override("font_size", 28)
	_stars.add_theme_color_override("font_color", Color(1.0, 0.85, 0.25))
	left_v.add_child(_stars)

	# Keep a hidden legacy label so older smoke can still query _record.
	_record = Label.new()
	_record.visible = false
	_record.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	left_v.add_child(_record)

	## Left SCORE BREAKDOWN scroll (Phaser min-h-[40vh] max-h-[50vh]).
	var body_scroll := ScrollContainer.new()
	body_scroll.name = "SettlementBodyScroll"
	body_scroll.custom_minimum_size = Vector2(0, 220)
	body_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	left_v.add_child(body_scroll)
	var body := VBoxContainer.new()
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation", 6)
	body_scroll.add_child(body)

	_splits = Label.new()
	_splits.name = "SplitsLegacy"
	_splits.visible = false
	_splits.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	_splits.add_theme_font_size_override("font_size", 13)
	_splits.add_theme_color_override("font_color", Color(0.85, 0.85, 0.9))
	_splits.autowrap_mode = TextServer.AUTOWRAP_OFF
	body.add_child(_splits)

	# Phaser SCORE BREAKDOWN: colored category headers + indented value/% rows.
	_breakdown_box = VBoxContainer.new()
	_breakdown_box.name = "BreakdownBox"
	_breakdown_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_breakdown_box.add_theme_constant_override("separation", 14)
	body.add_child(_breakdown_box)

	_right_panel = Control.new()
	_right_panel.name = "RightPanel"
	_right_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_right_panel.size_flags_stretch_ratio = 1.0
	_right_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_right_panel.clip_contents = true
	_columns.add_child(_right_panel)

	var right_v := VBoxContainer.new()
	right_v.name = "RightColumn"
	right_v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	right_v.offset_left = 32.0
	right_v.offset_right = -48.0
	right_v.offset_top = 8.0
	right_v.offset_bottom = -24.0
	right_v.add_theme_constant_override("separation", 14)
	right_v.alignment = BoxContainer.ALIGNMENT_CENTER
	right_v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_right_panel.add_child(right_v)

	# Phaser SCORE CONVERSION panel on right (w-80).
	_conv_panel = PanelContainer.new()
	_conv_panel.name = "ConversionPanel"
	_conv_panel.custom_minimum_size = Vector2(320, 0)
	_conv_panel.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	var conv_shell := StyleBoxFlat.new()
	conv_shell.bg_color = Color(0.05, 0.12, 0.28, 0.22) # blue-950/20
	conv_shell.border_color = Color(0.23, 0.51, 0.96, 0.25) # blue-500/20
	conv_shell.set_border_width_all(1)
	conv_shell.set_corner_radius_all(12)
	conv_shell.content_margin_left = 20
	conv_shell.content_margin_right = 20
	conv_shell.content_margin_top = 16
	conv_shell.content_margin_bottom = 16
	_conv_panel.add_theme_stylebox_override("panel", conv_shell)
	right_v.add_child(_conv_panel)
	var conv_v := VBoxContainer.new()
	conv_v.add_theme_constant_override("separation", 8)
	_conv_panel.add_child(conv_v)

	var conv_head := HBoxContainer.new()
	conv_head.add_theme_constant_override("separation", 8)
	conv_v.add_child(conv_head)
	_conv_title = Label.new()
	_conv_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_conv_title.add_theme_font_size_override("font_size", 12)
	_conv_title.add_theme_color_override("font_color", Color(0.55, 0.78, 1.0)) # blue-300
	conv_head.add_child(_conv_title)
	_conv_status = Label.new()
	_conv_status.add_theme_font_size_override("font_size", 10)
	_conv_status.add_theme_color_override("font_color", Color(1.0, 0.75, 0.35))
	conv_head.add_child(_conv_status)

	_gains_box = VBoxContainer.new()
	_gains_box.name = "GainsBox"
	_gains_box.add_theme_constant_override("separation", 6)
	conv_v.add_child(_gains_box)

	# Legacy joined text for smoke / get_gains_text (hidden).
	_gains = Label.new()
	_gains.visible = false
	_gains.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_gains.add_theme_font_size_override("font_size", 14)
	_gains.add_theme_color_override("font_color", Color(0.55, 0.85, 1.0))
	right_v.add_child(_gains)

	_next_btn = Button.new()
	_next_btn.name = "NextTrackBtn"
	_next_btn.visible = false
	_next_btn.focus_mode = Control.FOCUS_NONE
	_next_btn.custom_minimum_size = Vector2(320, 64)
	_next_btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_next_btn.text = LanguageManager.t("settlement.next_track")
	_next_btn.pressed.connect(_on_next_pressed)
	right_v.add_child(_next_btn)

	_upgrade = Button.new()
	_upgrade.name = "UpgradeBtn"
	_upgrade.focus_mode = Control.FOCUS_NONE
	_upgrade.custom_minimum_size = Vector2(320, 76)
	_upgrade.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_upgrade.text = LanguageManager.t("settlement.upgrade")
	_upgrade.pressed.connect(func():
		if not _actions_enabled():
			return
		if _tutorial != null and _tutorial.is_active():
			return
		SfxManager.play_ui_click()
		upgrade_pressed.emit()
	)
	right_v.add_child(_upgrade)

	_upgrade_sub = Label.new()
	_upgrade_sub.name = "UpgradeSub"
	_upgrade_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_upgrade_sub.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_upgrade_sub.add_theme_font_size_override("font_size", 11)
	_upgrade_sub.add_theme_color_override("font_color", Color(0.78, 0.72, 0.98)) # indigo-200
	_upgrade_sub.visible = false
	right_v.add_child(_upgrade_sub)

	## Phaser h-px w-32 bg-gray-800 divider above secondary actions.
	_cta_divider = ColorRect.new()
	_cta_divider.name = "CtaDivider"
	_cta_divider.custom_minimum_size = Vector2(128, 1)
	_cta_divider.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_cta_divider.color = Color(0.12, 0.14, 0.18) # gray-800
	right_v.add_child(_cta_divider)

	_retry = Button.new()
	_retry.name = "RetryBtn"
	_retry.focus_mode = Control.FOCUS_NONE
	_retry.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_retry.text = LanguageManager.t("game.retry")
	_retry.pressed.connect(func():
		if not _actions_enabled():
			return
		if _tutorial != null and _tutorial.is_active():
			return
		SfxManager.play_ui_click()
		retry_pressed.emit()
	)
	right_v.add_child(_retry)

	_menu = Button.new()
	_menu.name = "AbortBtn"
	_menu.focus_mode = Control.FOCUS_NONE
	_menu.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	_menu.text = LanguageManager.t("game.menu")
	_menu.pressed.connect(func():
		if not _actions_enabled():
			return
		if _tutorial != null and _tutorial.is_active():
			return
		SfxManager.play_ui_click()
		menu_pressed.emit()
	)
	right_v.add_child(_menu)
	## Compact secondary actions so primary CTAs stay fully on-screen.
	_retry.custom_minimum_size = Vector2(256, 40)
	_menu.custom_minimum_size = Vector2(256, 36)
	for b in [_next_btn, _upgrade, _retry, _menu]:
		b.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_style_settlement_ctas(false)

	_tutorial = TutorialOverlay.new()
	add_child(_tutorial)
	_tutorial.dismissed.connect(_on_tutorial_dismissed)

	visible = false
	set_process(false)


func is_animating() -> bool:
	return _animating


func get_phase() -> StringName:
	return _phase


func is_skip_hint_visible() -> bool:
	return _skip_hint != null and _skip_hint.visible


func get_skip_hint_text() -> String:
	return _skip_hint_label.text if _skip_hint_label else ""


func get_skip_hint_glyph() -> String:
	return _skip_hint_glyph.text if _skip_hint_glyph else ""


func has_skip_hint_keyboard_glyph() -> bool:
	## Phaser lucide Keyboard leading the skip caption.
	return _skip_hint_glyph != null and _skip_hint_glyph.text == "⌨" and _skip_hint_label != null


func get_new_record_badge_text() -> String:
	if _badge_score_label == null or not _badge_score.visible:
		return ""
	return _badge_score_label.text


func get_new_time_badge_text() -> String:
	if _badge_time_label == null or not _badge_time.visible:
		return ""
	return _badge_time_label.text


func is_new_record_badge_visible() -> bool:
	return _badge_score != null and _badge_score.visible


func is_new_time_badge_visible() -> bool:
	return _badge_time != null and _badge_time.visible


func get_status_badge_text() -> String:
	return _status_badge_label.text if _status_badge_label else ""


func get_result_title_text() -> String:
	if _title == null:
		return ""
	return _title.get_parsed_text().strip_edges()


func get_result_title_font_size() -> int:
	return _title.get_theme_font_size("normal_font_size") if _title else 0


func get_status_badge_font_size() -> int:
	return _status_badge_label.get_theme_font_size("font_size") if _status_badge_label else 0


func get_status_badge_border_color() -> Color:
	if _status_badge == null:
		return Color.BLACK
	var style: StyleBoxFlat = _status_badge.get_meta("style") as StyleBoxFlat
	return style.border_color if style else Color.BLACK


func is_status_badge_clear() -> bool:
	return _cleared_run and not _manual_exit


func get_splits_text() -> String:
	return _splits.text if _splits else ""


func is_two_column_layout() -> bool:
	return _columns != null and _left_panel != null and _right_panel != null and _columns.get_child_count() >= 2


func get_layout_column_count() -> int:
	return _columns.get_child_count() if _columns else 0


func get_total_caption_text() -> String:
	return _total_caption.text if _total_caption else ""


func is_conversion_on_right() -> bool:
	## Phaser: SCORE CONVERSION sits in the right actions column.
	if _conv_panel == null or _right_panel == null:
		return false
	return _right_panel.is_ancestor_of(_conv_panel)


func is_breakdown_on_left() -> bool:
	if _breakdown_box == null or _left_panel == null:
		return false
	return _left_panel.is_ancestor_of(_breakdown_box)


func count_breakdown_categories() -> int:
	return _breakdown_box.get_child_count() if _breakdown_box else 0


func get_breakdown_header_color(index: int) -> Color:
	if _breakdown_box == null or index < 0 or index >= _breakdown_box.get_child_count():
		return Color(0, 0, 0, 0)
	var cat := _breakdown_box.get_child(index) as Control
	if cat == null:
		return Color(0, 0, 0, 0)
	var title := cat.find_child("CatTitle", true, false) as Label
	if title == null:
		return Color(0, 0, 0, 0)
	return title.get_theme_color("font_color")


func get_breakdown_header_text(index: int) -> String:
	if _breakdown_box == null or index < 0 or index >= _breakdown_box.get_child_count():
		return ""
	var cat := _breakdown_box.get_child(index) as Control
	if cat == null:
		return ""
	var title := cat.find_child("CatTitle", true, false) as Label
	return title.text if title else ""


func has_breakdown_underline(index: int) -> bool:
	if _breakdown_box == null or index < 0 or index >= _breakdown_box.get_child_count():
		return false
	var cat := _breakdown_box.get_child(index) as Control
	if cat == null:
		return false
	return cat.find_child("CatRule", true, false) != null


func has_left_accent_rail() -> bool:
	return _left_accent != null and is_instance_valid(_left_accent)


func get_left_accent_width() -> float:
	if _left_accent == null:
		return 0.0
	var w := _left_accent.size.x
	if w < 1.0:
		w = absf(_left_accent.offset_right - _left_accent.offset_left)
	return w


func is_left_accent_gradient() -> bool:
	## SettlementLeftAccent draws a vertical cyan fade (not a flat ColorRect).
	return _left_accent != null and _left_accent.get_script() != null


func _fmt_int(n: int) -> String:
	## Phaser toLocaleString()-style thousands separators.
	var neg := n < 0
	var s := str(absi(n))
	var out := ""
	var i := 0
	for j in range(s.length() - 1, -1, -1):
		if i > 0 and i % 3 == 0:
			out = "," + out
		out = s[j] + out
		i += 1
	return ("-" if neg else "") + out


func show_result(data: Dictionary) -> void:
	_data = data.duplicate(true)
	_cleared_run = bool(data.get("cleared", false))
	_manual_exit = bool(data.get("manual_exit", false))
	# Phaser hero header is always RESULT; CLEAR/FAILED/ABORTED live in the status badge.
	var result_txt := LanguageManager.t("settlement.result")
	if result_txt == "RESULT":
		_title.text = (
			"[center][font_size=96][b][i]"
			+ "[color=#ffffff]RE[/color]"
			+ "[color=#e0f7fa]S[/color]"
			+ "[color=#b2ebf2]U[/color]"
			+ "[color=#90a4ae]LT[/color]"
			+ "[/i][/b][/font_size][/center]"
		)
	else:
		_title.text = "[center][font_size=80][b][i][color=#e8f4ff]%s[/color][/i][/b][/font_size][/center]" % result_txt
	if _total_caption:
		_total_caption.text = LanguageManager.t("settlement.total")
	if _time_caption:
		_time_caption.text = LanguageManager.t("settlement.survival")
	_apply_status_badge()

	var stars := clampi(int(data.get("stars", 0)), 0, 3)
	_stars.text = _star_glyphs(stars)

	_final_survival = float(data.get("survival", 0.0))
	_final_score = int(data.get("score", 0))
	_final_blue = int(data.get("blue", 0))
	_final_yellow = int(data.get("yellow", 0))
	_final_red = int(data.get("red", 0))
	_final_splits = data.get("splits", {})
	_next_track_id = str(data.get("next_track_id", ""))

	_has_new_record = bool(data.get("new_record", false))
	_has_new_time = bool(data.get("new_time", false))
	if _badge_score_label:
		_badge_score_label.text = LanguageManager.t("settlement.new_record")
	if _badge_time_label:
		_badge_time_label.text = LanguageManager.t("settlement.new_time")
	# Legacy joined text for any old readers of _record.
	var bits: PackedStringArray = []
	if _has_new_record:
		bits.append(LanguageManager.t("settlement.new_record"))
	if _has_new_time:
		bits.append(LanguageManager.t("settlement.new_time"))
	_record.text = " · ".join(bits)
	_record.visible = false
	_refresh_new_badges()

	_upgrade.text = "⬆  %s" % LanguageManager.t("settlement.upgrade")
	if _upgrade_sub:
		_upgrade_sub.text = LanguageManager.t("settlement.spend_resources")
	_retry.text = "↻  %s" % LanguageManager.t("settlement.retry")
	_menu.text = "⌂  %s" % LanguageManager.t("settlement.abort")
	_next_btn.text = "%s  ▶" % LanguageManager.t("settlement.next_track")
	_blue_rate = float(data.get("blue_rate", 100.0))
	_yellow_rate = float(data.get("yellow_rate", 10000.0))
	_red_rate = float(data.get("red_rate", 1000000.0))
	_yellow_unlocked = bool(data.get("yellow_unlocked", false))
	_red_unlocked = bool(data.get("red_unlocked", false))
	_data_unlocked = bool(data.get("data_unlocked", true))
	if _conv_title:
		_conv_title.text = LanguageManager.t("settlement.score_conversion")
	if _next_track_id != "":
		var next_title := str(data.get("next_track_title", ""))
		if next_title != "":
			_next_btn.text = "%s  ▶  ·  %s" % [LanguageManager.t("settlement.next_track"), next_title]
	_next_btn.visible = _cleared_run and not _manual_exit and _next_track_id != ""
	_style_settlement_ctas(false)

	_elapsed = 0.0
	_tick_accum = 0.0
	_chime_time = false
	_chime_score = false
	_chime_res = false
	_badge_bounce = 0.0
	_status_pulse = 0.0
	_animating = true
	_phase = &"TIME"
	_apply_progress(0.0, 0.0, 0.0)
	_set_actions_enabled(false)
	_set_skip_hint_visible(true)
	_mute_world_hud(true)
	visible = true
	set_process(true)


func skip_animation() -> void:
	if not _animating:
		return
	_finish_animation()


func hide_result() -> void:
	_animating = false
	set_process(false)
	_set_skip_hint_visible(false)
	if _tutorial:
		_tutorial.hide_overlay()
	_mute_world_hud(false)
	visible = false
	if _badge_time:
		_badge_time.visible = false
		_badge_time.scale = Vector2.ONE
	if _badge_score:
		_badge_score.visible = false
		_badge_score.scale = Vector2.ONE


func get_backdrop_color() -> Color:
	return _dim.color if _dim else Color(0, 0, 0, 0)


func is_backdrop_near_opaque() -> bool:
	## Phaser bg-black/95 → alpha ≥ 0.9.
	return _dim != null and _dim.color.a >= 0.9 and _dim.color.r < 0.08 and _dim.color.g < 0.08 and _dim.color.b < 0.08


func _mute_world_hud(mute: bool) -> void:
	## Phaser settlement covers the combat HUD; hide sibling chrome while open.
	var p := get_parent()
	if p == null:
		return
	for c in p.get_children():
		if c == self or c == null:
			continue
		# CombatHud / BossWidget / OverloadBanner are CanvasLayers (not CanvasItem).
		if c is CombatHud or c is BossWidget or c is OverloadBanner:
			c.visible = not mute
	var hud := p.get_node_or_null("HUD")
	if hud != null:
		hud.visible = not mute


func _process(delta: float) -> void:
	if not _animating and _phase != &"DONE":
		return
	# Bounce NEW badges while visible (Phaser animate-bounce).
	if (_badge_time != null and _badge_time.visible) or (_badge_score != null and _badge_score.visible):
		_badge_bounce = fmod(_badge_bounce + delta * 6.0, TAU)
		var s := 1.0 + 0.08 * absf(sin(_badge_bounce))
		if _badge_time and _badge_time.visible:
			_badge_time.pivot_offset = _badge_time.size * 0.5
			_badge_time.scale = Vector2(s, s)
		if _badge_score and _badge_score.visible:
			_badge_score.pivot_offset = _badge_score.size * 0.5
			_badge_score.scale = Vector2(s, s)
	# Pulse CLEAR status badge (Phaser animate-pulse).
	if _status_badge != null and _cleared_run and not _manual_exit:
		_status_pulse = fmod(_status_pulse + delta * 3.0, TAU)
		var a := 0.72 + 0.28 * (0.5 + 0.5 * sin(_status_pulse))
		_status_badge.modulate = Color(1, 1, 1, a)
	elif _status_badge:
		_status_badge.modulate = Color.WHITE
	if not _animating:
		return
	_skip_pulse = fmod(_skip_pulse + delta * 2.5, TAU)
	if _skip_hint:
		var a := 0.45 + 0.35 * (0.5 + 0.5 * sin(_skip_pulse))
		_skip_hint.modulate = Color(1, 1, 1, a)
	_elapsed += delta
	_tick_accum += delta
	var time_end := TIME_DUR
	var score_end := TIME_DUR + SCORE_DUR
	var res_end := score_end + RES_DUR

	if _elapsed < time_end:
		_phase = &"TIME"
		_phase_label.text = LanguageManager.t("settlement.phase_time")
		var tp := clampf(_elapsed / TIME_DUR, 0.0, 1.0)
		_apply_progress(tp, 0.0, 0.0)
		_maybe_tick()
	elif _elapsed < score_end:
		if not _chime_time:
			_chime_time = true
			# Phaser: playMenuSelect on TIME→SCORE.
			SfxManager.play_menu_select()
			SfxManager.play_phase_chime()
		_phase = &"SCORE"
		_phase_label.text = LanguageManager.t("settlement.phase_score")
		var sp := clampf((_elapsed - time_end) / SCORE_DUR, 0.0, 1.0)
		_apply_progress(1.0, sp, 0.0)
		_maybe_tick()
	elif _elapsed < res_end:
		if not _chime_score:
			_chime_score = true
			SfxManager.play_menu_select()
			SfxManager.play_phase_chime()
		_phase = &"RESOURCE"
		_phase_label.text = LanguageManager.t("settlement.phase_resource")
		var rp := clampf((_elapsed - score_end) / RES_DUR, 0.0, 1.0)
		_apply_progress(1.0, 1.0, rp)
		_maybe_tick()
	else:
		if not _chime_res:
			_chime_res = true
			# Phaser: playPowerUp when resource cascade finishes.
			SfxManager.play_power_up()
			SfxManager.play_phase_chime()
		_finish_animation()


func _set_skip_hint_visible(on: bool) -> void:
	if _skip_hint == null:
		return
	if _skip_hint_label:
		_skip_hint_label.text = LanguageManager.t("settlement.skip")
	_skip_hint.visible = on
	if on:
		_skip_pulse = 0.0
		_skip_hint.modulate = Color(1, 1, 1, 0.8)


func _maybe_tick() -> void:
	if _tick_accum < TICK_INTERVAL:
		return
	_tick_accum = 0.0
	SfxManager.play_ui_tick()


func _finish_animation() -> void:
	_animating = false
	# Keep process for badge bounce while DONE and visible.
	set_process(true)
	_phase = &"DONE"
	_phase_label.text = ""
	_apply_progress(1.0, 1.0, 1.0)
	_set_actions_enabled(true)
	_set_skip_hint_visible(false)
	call_deferred("_maybe_show_guide")


func _apply_progress(time_p: float, score_p: float, res_p: float) -> void:
	if _time_caption:
		_time_caption.text = LanguageManager.t("settlement.survival")
	# Phaser: caption + formatTime MM:SS.mm (seconds → clock).
	_time.text = _fmt_time(_final_survival * time_p)
	var score_i := int(floor(float(_final_score) * score_p))
	# Phaser: TOTAL SCORE caption is separate; big label is digits only (locale commas).
	_total.text = _fmt_int(score_i)
	_refresh_total_score_chrome(score_i)
	_splits.text = _build_breakdown_text(score_p)
	_refresh_breakdown_chrome(score_p)
	_refresh_conversion(res_p)
	_refresh_new_badges()


func _refresh_total_score_chrome(score_i: int) -> void:
	## Phaser: text-7xl / text-6xl / text-5xl by digit length of displayTotalScore.
	if _total == null:
		return
	var digits := str(absi(score_i)).length()
	var px := 72
	if digits > 10:
		px = 48
	elif digits > 8:
		px = 60
	_total.add_theme_font_size_override("font_size", px)
	_total.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0))


func _style_settlement_ctas(enabled: bool) -> void:
	## Phaser SettlementScreen primary + secondary CTAs + navIndex focus rings.
	_wire_settlement_cta(_next_btn, "next")
	_wire_settlement_cta(_upgrade, "upgrade")
	_wire_settlement_cta(_retry, "retry")
	_wire_settlement_cta(_menu, "abort")
	_apply_settlement_cta_visual(_next_btn, "next", false, enabled)
	_apply_settlement_cta_visual(_upgrade, "upgrade", false, enabled)
	_apply_settlement_cta_visual(_retry, "retry", false, enabled)
	_apply_settlement_cta_visual(_menu, "abort", false, enabled)
	if _cta_divider:
		_cta_divider.visible = true
		_cta_divider.modulate.a = 1.0 if enabled else 0.35
	if _upgrade_sub:
		_upgrade_sub.add_theme_color_override(
			"font_color",
			Color(0.85, 0.82, 1.0) if enabled else Color(0.45, 0.45, 0.5)
		)


func _wire_settlement_cta(btn: Button, which: String) -> void:
	if btn == null:
		return
	btn.focus_mode = Control.FOCUS_ALL
	btn.set_meta("settle_which", which)
	if not btn.has_meta("settle_focus_wired"):
		btn.focus_entered.connect(_on_settlement_cta_focus.bind(btn))
		btn.focus_exited.connect(_on_settlement_cta_blur.bind(btn))
		btn.mouse_entered.connect(_on_settlement_cta_focus.bind(btn))
		btn.mouse_exited.connect(_on_settlement_cta_mouse_exit.bind(btn))
		btn.set_meta("settle_focus_wired", true)


func _ensure_settlement_cta_chrome(btn: Button) -> PanelContainer:
	var existing := btn.get_node_or_null("KickChrome") as PanelContainer
	if existing:
		return existing
	var chrome := PanelContainer.new()
	chrome.name = "KickChrome"
	chrome.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chrome.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	chrome.clip_contents = false
	var lab := Label.new()
	lab.name = "ActionLabel"
	lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lab.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lab.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chrome.add_child(lab)
	btn.add_child(chrome)
	btn.move_child(chrome, 0)
	return chrome


func _apply_settlement_cta_visual(btn: Button, which: String, focused: bool, enabled: bool = true) -> void:
	## Phaser SettlementScreen navIndex rings:
	## next: ring-4 cyan-400 scale-105 · upgrade: ring-4 white scale-110
	## retry: border-white bg-white/10 ring-2 white/50 · abort: bg-red-500/20 ring-2 red-500/50
	if btn == null:
		return
	var chrome := _ensure_settlement_cta_chrome(btn)
	var st := StyleBoxFlat.new()
	var font := Color.WHITE
	var scale := 1.0
	match which:
		"next":
			st.set_corner_radius_all(12)
			st.content_margin_left = 24
			st.content_margin_right = 24
			st.content_margin_top = 18
			st.content_margin_bottom = 18
			font = Color(0.13, 0.83, 0.93) # cyan-400
			if focused and enabled:
				st.bg_color = Color(0.08, 0.35, 0.42, 0.55)
				st.border_color = Color(0.13, 0.83, 0.93) # cyan-400 ring
				st.set_border_width_all(4)
				st.shadow_color = Color(0.13, 0.83, 0.93, 0.45)
				st.shadow_size = 14
				scale = 1.05
				font = Color(0.4, 0.95, 1.0)
			else:
				st.bg_color = Color(0.06, 0.28, 0.35, 0.35)
				st.border_color = Color(0.02, 0.71, 0.83, 0.55)
				st.set_border_width_all(1)
				st.shadow_color = Color(0.02, 0.71, 0.83, 0.2)
				st.shadow_size = 10
			btn.add_theme_font_size_override("font_size", 20)
		"upgrade":
			st.set_corner_radius_all(12)
			st.content_margin_left = 20
			st.content_margin_right = 20
			st.content_margin_top = 14
			st.content_margin_bottom = 14
			font = Color.WHITE
			if not enabled:
				st.bg_color = Color(0.12, 0.14, 0.18, 0.95)
				st.border_color = Color(0.28, 0.3, 0.34)
				st.set_border_width_all(1)
				st.shadow_size = 0
				font = Color(0.45, 0.48, 0.52)
				focused = false
			elif focused:
				st.bg_color = Color(0.45, 0.22, 0.90, 0.98)
				st.border_color = Color(1, 1, 1)
				st.set_border_width_all(4)
				st.shadow_color = Color(1, 1, 1, 0.35)
				st.shadow_size = 16
				scale = 1.1
			else:
				st.bg_color = Color(0.45, 0.22, 0.90, 0.98)
				st.border_color = Color(0.65, 0.45, 1.0, 0.85)
				st.set_border_width_all(1)
				st.shadow_color = Color(0.45, 0.2, 0.9, 0.45)
				st.shadow_size = 14
			btn.add_theme_font_size_override("font_size", 26)
		"retry":
			st.set_corner_radius_all(8)
			st.content_margin_left = 18
			st.content_margin_right = 18
			st.content_margin_top = 10
			st.content_margin_bottom = 10
			if focused and enabled:
				st.bg_color = Color(1, 1, 1, 0.10) # white/10
				st.border_color = Color(1, 1, 1, 0.95)
				st.set_border_width_all(2)
				st.shadow_color = Color(1, 1, 1, 0.35) # ring-white/50 soft
				st.shadow_size = 8
				font = Color.WHITE
			else:
				st.bg_color = Color(0, 0, 0, 0)
				st.border_color = Color(0.25, 0.28, 0.32)
				st.set_border_width_all(1)
				st.shadow_size = 0
				font = Color(0.61, 0.64, 0.69)
			btn.add_theme_font_size_override("font_size", 14)
		"abort":
			st.set_corner_radius_all(8)
			st.content_margin_left = 18
			st.content_margin_right = 18
			st.content_margin_top = 8
			st.content_margin_bottom = 8
			if focused and enabled:
				st.bg_color = Color(0.94, 0.27, 0.27, 0.22) # red-500/20
				st.border_color = Color(0.94, 0.27, 0.27, 0.55) # red-500/50 ring
				st.set_border_width_all(2)
				st.shadow_color = Color(0.94, 0.27, 0.27, 0.35)
				st.shadow_size = 8
				font = Color(0.97, 0.45, 0.45) # red-400
			else:
				st.bg_color = Color(0, 0, 0, 0)
				st.border_color = Color(0, 0, 0, 0)
				st.set_border_width_all(0)
				st.shadow_size = 0
				font = Color(0.45, 0.48, 0.52)
			btn.add_theme_font_size_override("font_size", 13)
		_:
			return
	var empty := StyleBoxEmpty.new()
	for sk in ["normal", "hover", "pressed", "focus", "disabled"]:
		btn.add_theme_stylebox_override(sk, empty)
	chrome.add_theme_stylebox_override("panel", st)
	btn.scale = Vector2.ONE
	var pivot := btn.size * 0.5 if btn.size.x > 1.0 else Vector2(maxf(btn.custom_minimum_size.x, 160.0) * 0.5, maxf(btn.custom_minimum_size.y, 40.0) * 0.5)
	chrome.pivot_offset = pivot
	chrome.scale = Vector2(scale, scale)
	var lab := chrome.get_node_or_null("ActionLabel") as Label
	if lab:
		lab.text = btn.text
		lab.add_theme_color_override("font_color", font)
		var fs := btn.get_theme_font_size("font_size")
		lab.add_theme_font_size_override("font_size", fs if fs > 0 else 14)
	btn.add_theme_color_override("font_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_hover_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_pressed_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_focus_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_disabled_color", Color(1, 1, 1, 0))
	btn.set_meta("settle_focused", focused)


func _settlement_actions_enabled() -> bool:
	return _upgrade != null and not _upgrade.disabled


func _on_settlement_cta_focus(btn: Button) -> void:
	if not _settlement_actions_enabled():
		return
	var which := str(btn.get_meta("settle_which")) if btn.has_meta("settle_which") else ""
	_apply_settlement_cta_visual(btn, which, true, true)
	for other in [_next_btn, _upgrade, _retry, _menu]:
		if other == null or other == btn:
			continue
		var ow := str(other.get_meta("settle_which")) if other.has_meta("settle_which") else ""
		_apply_settlement_cta_visual(other, ow, false, true)


func _on_settlement_cta_blur(btn: Button) -> void:
	var owner := get_viewport().gui_get_focus_owner() as Button
	if owner == btn:
		return
	var which := str(btn.get_meta("settle_which")) if btn.has_meta("settle_which") else ""
	_apply_settlement_cta_visual(btn, which, false, _settlement_actions_enabled())


func _on_settlement_cta_mouse_exit(btn: Button) -> void:
	if btn.has_focus():
		return
	var which := str(btn.get_meta("settle_which")) if btn.has_meta("settle_which") else ""
	_apply_settlement_cta_visual(btn, which, false, _settlement_actions_enabled())


func _settlement_cta_btn(which: String) -> Button:
	match which:
		"next":
			return _next_btn
		"upgrade":
			return _upgrade
		"retry":
			return _retry
		"abort", "menu":
			return _menu
	return null


func _settlement_panel_style(btn: Button) -> StyleBoxFlat:
	if btn == null:
		return null
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	if chrome:
		return chrome.get_theme_stylebox("panel") as StyleBoxFlat
	return btn.get_theme_stylebox("normal") as StyleBoxFlat


func get_settlement_cta_border_color(which: String) -> Color:
	var st := _settlement_panel_style(_settlement_cta_btn(which))
	return st.border_color if st else Color(0, 0, 0, 0)


func get_settlement_cta_bg_color(which: String) -> Color:
	var st := _settlement_panel_style(_settlement_cta_btn(which))
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_settlement_cta_scale(which: String) -> float:
	var btn := _settlement_cta_btn(which)
	if btn == null:
		return 1.0
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	return chrome.scale.x if chrome else btn.scale.x


func focus_settlement_cta_for_test(which: String) -> void:
	var btn := _settlement_cta_btn(which)
	if btn == null:
		return
	btn.grab_focus()
	_apply_settlement_cta_visual(btn, which if which != "menu" else "abort", true, true)
	for other_name in ["next", "upgrade", "retry", "abort"]:
		var ob := _settlement_cta_btn(other_name)
		if ob == null or ob == btn:
			continue
		_apply_settlement_cta_visual(ob, other_name, false, true)


func clear_settlement_cta_focus_for_test() -> void:
	var en := _settlement_actions_enabled()
	for which in ["next", "upgrade", "retry", "abort"]:
		var btn := _settlement_cta_btn(which)
		if btn:
			_apply_settlement_cta_visual(btn, which, false, en)


func get_upgrade_bg_color() -> Color:
	return get_settlement_cta_bg_color("upgrade")


func get_next_track_border_color() -> Color:
	return get_settlement_cta_border_color("next")


func get_next_track_text() -> String:
	return _next_btn.text if _next_btn else ""


func get_upgrade_text() -> String:
	return _upgrade.text if _upgrade else ""


func get_retry_text() -> String:
	return _retry.text if _retry else ""


func get_abort_text() -> String:
	return _menu.text if _menu else ""


func get_retry_border_color() -> Color:
	return get_settlement_cta_border_color("retry")


func get_abort_font_color() -> Color:
	var btn := _menu
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var lab := chrome.get_node_or_null("ActionLabel") as Label if chrome else null
	if lab:
		return lab.get_theme_color("font_color")
	return btn.get_theme_color("font_color")


func has_cta_divider() -> bool:
	return _cta_divider != null and is_instance_valid(_cta_divider)


func get_total_font_size() -> int:
	if _total == null:
		return 0
	return int(_total.get_theme_font_size("font_size"))


func get_total_text() -> String:
	return _total.text if _total else ""


func _split_disp(key: String, score_p: float) -> int:
	return int(floor(float(_final_splits.get(key, 0)) * score_p))


func _breakdown_denom() -> float:
	## Phaser % denominator is final totalScore (sum of all split buckets).
	var denom := float(_final_score)
	if denom > 0.0:
		return denom
	var sum := 0.0
	for k in _final_splits.keys():
		sum += float(_final_splits[k])
	return sum


func _build_breakdown_text(score_p: float) -> String:
	## Phaser SettlementScreen left panel: Survival / Graze / Weapons categories
	## with category totals, indented sub-rows, and % share of total score.
	var denom := _breakdown_denom()
	var lines: PackedStringArray = []

	var v_surv := _split_disp("survival", score_p)
	var v_th := _split_disp("time_thunder", score_p)
	var v_st := _split_disp("thunderstorm", score_p)
	if v_surv + v_th + v_st > 0:
		lines.append("%s  %d" % [LanguageManager.t("settlement.survival_score"), v_surv + v_th + v_st])
		_append_breakdown_row(lines, "settlement.base_survival", v_surv, denom)
		_append_breakdown_row(lines, "settlement.thunder", v_th, denom)
		_append_breakdown_row(lines, "settlement.storm", v_st, denom)

	var v_gr := _split_disp("graze", score_p)
	var v_fr := _split_disp("freeze_graze", score_p)
	var v_fl := _split_disp("flash_graze", score_p)
	if v_gr + v_fr + v_fl > 0:
		if lines.size() > 0:
			lines.append("")
		lines.append("%s  %d" % [LanguageManager.t("settlement.graze_score"), v_gr + v_fr + v_fl])
		_append_breakdown_row(lines, "settlement.base_graze", v_gr, denom)
		_append_breakdown_row(lines, "settlement.freeze_graze", v_fr, denom)
		_append_breakdown_row(lines, "settlement.flash_score", v_fl, denom)

	var v_pl := _split_disp("plasma", score_p)
	var v_bu := _split_disp("overload_buster", score_p)
	if v_pl + v_bu > 0:
		if lines.size() > 0:
			lines.append("")
		lines.append("%s  %d" % [LanguageManager.t("settlement.weapon_scores"), v_pl + v_bu])
		_append_breakdown_row(lines, "settlement.plasma_score", v_pl, denom)
		_append_breakdown_row(lines, "settlement.buster", v_bu, denom)

	return "\n".join(lines)


func _append_breakdown_row(lines: PackedStringArray, key: String, value: int, denom: float) -> void:
	if value <= 0:
		return
	var pct := 0.0 if denom <= 0.0 else (float(value) / denom) * 100.0
	lines.append("  %s  %d  %.1f%%" % [LanguageManager.t(key), value, pct])


func _clear_breakdown_chrome() -> void:
	if _breakdown_box == null:
		return
	while _breakdown_box.get_child_count() > 0:
		var c: Node = _breakdown_box.get_child(0)
		_breakdown_box.remove_child(c)
		c.free()


func _refresh_breakdown_chrome(score_p: float) -> void:
	## Phaser SettlementScreen SCORE BREAKDOWN: cyan/pink/yellow category chrome.
	_clear_breakdown_chrome()
	if _breakdown_box == null:
		return
	var denom := _breakdown_denom()

	var v_surv := _split_disp("survival", score_p)
	var v_th := _split_disp("time_thunder", score_p)
	var v_st := _split_disp("thunderstorm", score_p)
	if v_surv + v_th + v_st > 0:
		var surv_rows: Array = []
		if v_surv > 0:
			surv_rows.append({
				"label": LanguageManager.t("settlement.base_survival"),
				"value": v_surv,
				"label_c": Color(0.61, 0.64, 0.69), # gray-400
				"value_c": Color(0.82, 0.84, 0.86), # gray-300
			})
		if v_th > 0:
			surv_rows.append({
				"label": LanguageManager.t("settlement.thunder"),
				"value": v_th,
				"label_c": Color(0.03, 0.65, 0.75), # cyan-600
				"value_c": Color(0.4, 0.9, 0.95), # cyan-300
			})
		if v_st > 0:
			surv_rows.append({
				"label": LanguageManager.t("settlement.storm"),
				"value": v_st,
				"label_c": Color(0.02, 0.71, 0.83), # cyan-500
				"value_c": Color(0.65, 0.95, 0.98), # cyan-200
			})
		_add_breakdown_category(
			LanguageManager.t("settlement.survival_score"),
			v_surv + v_th + v_st,
			Color(0.02, 0.71, 0.83), # cyan-500
			Color(0.08, 0.35, 0.45, 0.55), # cyan-900/50
			surv_rows,
			denom
		)

	var v_gr := _split_disp("graze", score_p)
	var v_fr := _split_disp("freeze_graze", score_p)
	var v_fl := _split_disp("flash_graze", score_p)
	if v_gr + v_fr + v_fl > 0:
		var graze_rows: Array = []
		if v_gr > 0:
			graze_rows.append({
				"label": LanguageManager.t("settlement.base_graze"),
				"value": v_gr,
				"label_c": Color(0.61, 0.64, 0.69),
				"value_c": Color(0.98, 0.55, 0.75), # pink-300
			})
		if v_fr > 0:
			graze_rows.append({
				"label": LanguageManager.t("settlement.freeze_graze"),
				"value": v_fr,
				"label_c": Color(0.18, 0.85, 0.78), # teal-400
				"value_c": Color(0.6, 0.95, 0.9), # teal-200
			})
		if v_fl > 0:
			graze_rows.append({
				"label": LanguageManager.t("settlement.flash_score"),
				"value": v_fl,
				"label_c": Color(0.75, 0.45, 0.95), # purple-400
				"value_c": Color(0.9, 0.75, 0.98), # purple-200
			})
		_add_breakdown_category(
			LanguageManager.t("settlement.graze_score"),
			v_gr + v_fr + v_fl,
			Color(0.86, 0.15, 0.5), # pink-600
			Color(0.5, 0.08, 0.28, 0.55), # pink-900/50
			graze_rows,
			denom
		)

	var v_pl := _split_disp("plasma", score_p)
	var v_bu := _split_disp("overload_buster", score_p)
	if v_pl + v_bu > 0:
		var weap_rows: Array = []
		if v_pl > 0:
			weap_rows.append({
				"label": LanguageManager.t("settlement.plasma_score"),
				"value": v_pl,
				"label_c": Color(0.92, 0.7, 0.08), # yellow-500
				"value_c": Color(0.99, 0.88, 0.4), # yellow-300
			})
		if v_bu > 0:
			weap_rows.append({
				"label": LanguageManager.t("settlement.buster"),
				"value": v_bu,
				"label_c": Color(0.94, 0.27, 0.27), # red-500
				"value_c": Color(0.97, 0.45, 0.45), # red-400
			})
		_add_breakdown_category(
			LanguageManager.t("settlement.weapon_scores"),
			v_pl + v_bu,
			Color(0.79, 0.55, 0.05), # yellow-600
			Color(0.45, 0.3, 0.04, 0.55), # yellow-900/50
			weap_rows,
			denom
		)


func _add_breakdown_category(
	title: String,
	total: int,
	title_color: Color,
	rule_color: Color,
	rows: Array,
	denom: float
) -> void:
	if _breakdown_box == null:
		return
	var cat := VBoxContainer.new()
	cat.add_theme_constant_override("separation", 4)
	_breakdown_box.add_child(cat)

	var head := HBoxContainer.new()
	head.add_theme_constant_override("separation", 8)
	cat.add_child(head)
	var title_l := Label.new()
	title_l.name = "CatTitle"
	title_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_l.text = title
	title_l.add_theme_font_size_override("font_size", 13)
	title_l.add_theme_color_override("font_color", title_color)
	title_l.add_theme_constant_override("letter_spacing", 2)
	head.add_child(title_l)
	var total_l := Label.new()
	total_l.name = "CatTotal"
	total_l.text = _fmt_int(total)
	total_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	total_l.add_theme_font_size_override("font_size", 18)
	total_l.add_theme_color_override("font_color", Color(1, 1, 1))
	head.add_child(total_l)

	var rule := ColorRect.new()
	rule.name = "CatRule"
	rule.custom_minimum_size = Vector2(0, 2)
	rule.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rule.color = rule_color
	cat.add_child(rule)

	for row_d in rows:
		var d: Dictionary = row_d
		var val := int(d.get("value", 0))
		if val <= 0:
			continue
		var pct := 0.0 if denom <= 0.0 else (float(val) / denom) * 100.0
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		cat.add_child(row)
		var pad := Control.new()
		pad.custom_minimum_size = Vector2(14, 0)
		row.add_child(pad)
		var lab := Label.new()
		lab.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		lab.text = str(d.get("label", ""))
		lab.add_theme_font_size_override("font_size", 13)
		lab.add_theme_color_override("font_color", d.get("label_c", Color(0.7, 0.7, 0.7)))
		row.add_child(lab)
		var amt := Label.new()
		amt.text = _fmt_int(val)
		amt.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		amt.add_theme_font_size_override("font_size", 16)
		amt.add_theme_color_override("font_color", d.get("value_c", Color(0.9, 0.9, 0.9)))
		row.add_child(amt)
		var pct_l := Label.new()
		pct_l.custom_minimum_size = Vector2(48, 0)
		pct_l.text = "%.1f%%" % pct
		pct_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		pct_l.add_theme_font_size_override("font_size", 11)
		pct_l.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5)) # gray-500
		row.add_child(pct_l)


func _refresh_new_badges() -> void:
	## Phaser: time badge from TIME+; score badge from SCORE+.
	var time_on := _has_new_time and (_phase == &"TIME" or _phase == &"SCORE" or _phase == &"RESOURCE" or _phase == &"DONE")
	var score_on := _has_new_record and (_phase == &"SCORE" or _phase == &"RESOURCE" or _phase == &"DONE")
	if _badge_time:
		_badge_time.visible = time_on
	if _badge_score:
		_badge_score.visible = score_on


func _make_new_badge() -> PanelContainer:
	## Phaser yellow NEW sticker (bounce + slight rotate on score).
	var panel := PanelContainer.new()
	panel.visible = false
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.95, 0.75, 0.05)
	style.set_corner_radius_all(4)
	style.content_margin_left = 8
	style.content_margin_right = 8
	style.content_margin_top = 2
	style.content_margin_bottom = 2
	style.shadow_color = Color(0.95, 0.75, 0.05, 0.45)
	style.shadow_size = 4
	panel.add_theme_stylebox_override("panel", style)
	var lab := Label.new()
	lab.name = "Label"
	lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lab.add_theme_font_size_override("font_size", 11)
	lab.add_theme_color_override("font_color", Color(0.05, 0.05, 0.05))
	lab.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0))
	lab.text = "NEW"
	lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(lab)
	return panel


func _make_status_badge() -> PanelContainer:
	## Phaser CLEAR / FAILED / ABORTED badge beside total score.
	var panel := PanelContainer.new()
	panel.visible = true
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var style := StyleBoxFlat.new()
	style.set_corner_radius_all(6)
	style.content_margin_left = 12
	style.content_margin_right = 12
	style.content_margin_top = 4
	style.content_margin_bottom = 4
	style.border_width_left = 2
	style.border_width_right = 2
	style.border_width_top = 2
	style.border_width_bottom = 2
	panel.set_meta("style", style)
	panel.add_theme_stylebox_override("panel", style)
	var lab := Label.new()
	lab.name = "Label"
	lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lab.add_theme_font_size_override("font_size", 36)
	lab.add_theme_color_override("font_color", Color(0.25, 0.92, 1.0))
	lab.add_theme_color_override("font_outline_color", Color(0.15, 0.85, 0.95, 0.45))
	lab.add_theme_constant_override("outline_size", 2)
	lab.text = "CLEAR"
	lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(lab)
	return panel


func _apply_status_badge() -> void:
	if _status_badge == null or _status_badge_label == null:
		return
	var style: StyleBoxFlat = _status_badge.get_meta("style") as StyleBoxFlat
	if style == null:
		return
	_status_badge.visible = true
	if _cleared_run and not _manual_exit:
		_status_badge_label.text = LanguageManager.t("settlement.status_clear")
		_status_badge_label.add_theme_font_size_override("font_size", 36)
		_status_badge_label.add_theme_color_override("font_color", Color(0.25, 0.92, 1.0))
		_status_badge_label.add_theme_color_override("font_outline_color", Color(0.15, 0.85, 0.95, 0.55))
		_status_badge_label.add_theme_constant_override("outline_size", 2)
		style.bg_color = Color(0.04, 0.22, 0.32, 0.45)
		style.border_color = Color(0.25, 0.9, 1.0)
		style.content_margin_left = 18
		style.content_margin_right = 18
		style.content_margin_top = 8
		style.content_margin_bottom = 8
		style.shadow_color = Color(0.15, 0.85, 0.95, 0.55)
		style.shadow_size = 14
	else:
		_status_badge_label.text = LanguageManager.t("settlement.status_aborted" if _manual_exit else "settlement.status_failed")
		_status_badge_label.add_theme_font_size_override("font_size", 36)
		_status_badge_label.add_theme_color_override("font_color", Color(1.0, 0.28, 0.28))
		_status_badge_label.add_theme_color_override("font_outline_color", Color(0.4, 0.05, 0.05, 0.5))
		_status_badge_label.add_theme_constant_override("outline_size", 2)
		style.bg_color = Color(0.35, 0.05, 0.08, 0.65)
		style.border_color = Color(0.55, 0.1, 0.12)
		style.content_margin_left = 14
		style.content_margin_right = 14
		style.content_margin_top = 8
		style.content_margin_bottom = 8
		style.shadow_color = Color(0, 0, 0, 0.55)
		style.shadow_size = 8
	_status_badge.add_theme_stylebox_override("panel", style)
	_status_badge.modulate = Color.WHITE


func _currency_glyph(cur: String) -> String:
	## Match star-map / Phaser Triangle·Square·Pentagon.
	match cur:
		"blue":
			return "▲"
		"yellow":
			return "■"
		"red":
			return "⬢"
		_:
			return "●"


func _clear_gains_rows() -> void:
	if _gains_box == null:
		return
	while _gains_box.get_child_count() > 0:
		var c: Node = _gains_box.get_child(0)
		_gains_box.remove_child(c)
		c.free()


func _add_gains_row(cur: String, label: String, rate: int, amount: int, amount_px: int) -> void:
	if _gains_box == null:
		return
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	_gains_box.add_child(row)
	var glyph := Label.new()
	glyph.text = _currency_glyph(cur)
	glyph.add_theme_font_size_override("font_size", 18 if cur == "blue" else 16)
	match cur:
		"yellow":
			glyph.add_theme_color_override("font_color", Color(0.95, 0.8, 0.2))
		"red":
			glyph.add_theme_color_override("font_color", Color(0.95, 0.4, 0.4))
		_:
			glyph.add_theme_color_override("font_color", Color(0.2, 0.85, 0.95)) # cyan-400
	row.add_child(glyph)
	var name_l := Label.new()
	name_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	name_l.text = "%s (%d:1)" % [label, rate]
	name_l.add_theme_font_size_override("font_size", 12 if cur == "blue" else 11)
	match cur:
		"yellow":
			name_l.add_theme_color_override("font_color", Color(1.0, 0.85, 0.35))
		"red":
			name_l.add_theme_color_override("font_color", Color(0.95, 0.45, 0.45))
		_:
			name_l.add_theme_color_override("font_color", Color(0.85, 0.9, 0.95, 0.75))
	row.add_child(name_l)
	var amt := Label.new()
	amt.text = str(amount)
	amt.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	amt.add_theme_font_size_override("font_size", amount_px)
	match cur:
		"yellow":
			amt.add_theme_color_override("font_color", Color(1.0, 0.9, 0.4))
		"red":
			amt.add_theme_color_override("font_color", Color(1.0, 0.5, 0.5))
		_:
			amt.add_theme_color_override("font_color", Color(0.35, 0.95, 1.0))
	row.add_child(amt)


func _refresh_conversion(res_p: float) -> void:
	## Phaser SettlementScreen SCORE CONVERSION cascade panel.
	if _conv_title:
		_conv_title.text = LanguageManager.t("settlement.score_conversion")
		_conv_title.visible = _data_unlocked
	if _conv_panel:
		_conv_panel.visible = _data_unlocked
	if _conv_status:
		if not _data_unlocked:
			_conv_status.visible = false
		elif _phase == &"RESOURCE":
			_conv_status.visible = true
			_conv_status.text = LanguageManager.t("settlement.extracting")
			_conv_status.add_theme_color_override("font_color", Color(1.0, 0.75, 0.35))
		elif _phase == &"DONE":
			_conv_status.visible = true
			_conv_status.text = LanguageManager.t("settlement.complete")
			_conv_status.add_theme_color_override("font_color", Color(0.45, 0.95, 0.55))
		else:
			# TIME / SCORE: keep title, soft status
			_conv_status.visible = true
			_conv_status.text = LanguageManager.t("settlement.phase_resource")
			_conv_status.add_theme_color_override("font_color", Color(0.55, 0.65, 0.75))
	_clear_gains_rows()
	if not _data_unlocked:
		_gains.text = LanguageManager.t("settlement.gains") + "  —"
		return
	var b := int(floor(float(_final_blue) * res_p))
	var y := int(floor(float(_final_yellow) * res_p))
	var r := int(floor(float(_final_red) * res_p))
	var lines: PackedStringArray = []
	if _red_unlocked:
		_add_gains_row("red", LanguageManager.t("settlement.red_data"), int(_red_rate), r, 18)
		lines.append("%s %s (%d:1)  +%d" % [_currency_glyph("red"), LanguageManager.t("settlement.red_data"), int(_red_rate), r])
	if _yellow_unlocked:
		_add_gains_row("yellow", LanguageManager.t("settlement.yellow_data"), int(_yellow_rate), y, 18)
		lines.append("%s %s (%d:1)  +%d" % [_currency_glyph("yellow"), LanguageManager.t("settlement.yellow_data"), int(_yellow_rate), y])
	_add_gains_row("blue", LanguageManager.t("settlement.blue_data"), int(_blue_rate), b, 28)
	lines.append("%s %s (%d:1)  +%d" % [_currency_glyph("blue"), LanguageManager.t("settlement.blue_data"), int(_blue_rate), b])
	_gains.text = "\n".join(lines)


func get_conversion_title_text() -> String:
	return _conv_title.text if _conv_title else ""


func get_conversion_status_text() -> String:
	return _conv_status.text if _conv_status else ""


func get_gains_text() -> String:
	return _gains.text if _gains else ""


func has_conversion_panel() -> bool:
	return _conv_panel != null and is_instance_valid(_conv_panel) and _conv_panel.visible


func get_conversion_panel_border_color() -> Color:
	if _conv_panel == null:
		return Color(0, 0, 0, 0)
	var st: StyleBoxFlat = _conv_panel.get_theme_stylebox("panel") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func count_gains_rows() -> int:
	if _gains_box == null:
		return 0
	return _gains_box.get_child_count()


func get_gains_row_glyph(index: int) -> String:
	if _gains_box == null or index < 0 or index >= _gains_box.get_child_count():
		return ""
	var row := _gains_box.get_child(index) as HBoxContainer
	if row == null or row.get_child_count() < 1:
		return ""
	var glyph := row.get_child(0) as Label
	return glyph.text if glyph else ""


func get_upgrade_sub_text() -> String:
	return _upgrade_sub.text if _upgrade_sub else ""


func is_upgrade_sub_visible() -> bool:
	return _upgrade_sub != null and _upgrade_sub.visible


func _set_actions_enabled(on: bool) -> void:
	_upgrade.disabled = not on
	_retry.disabled = not on
	_menu.disabled = not on
	_next_btn.disabled = not on
	_upgrade.modulate.a = 1.0 if on else 0.55
	_retry.modulate.a = 1.0 if on else 0.45
	_menu.modulate.a = 1.0 if on else 0.45
	_next_btn.modulate.a = 1.0 if on else 0.45
	if _upgrade_sub:
		_upgrade_sub.visible = on
	_style_settlement_ctas(on)


func _actions_enabled() -> bool:
	return not _animating and _phase == &"DONE"


func _on_next_pressed() -> void:
	if not _actions_enabled():
		return
	SfxManager.play_ui_click()
	next_pressed.emit(_next_track_id)


func _on_root_input(event: InputEvent) -> void:
	if not _animating:
		return
	if event is InputEventMouseButton and event.pressed:
		skip_animation()
		_root.accept_event()
	elif event.is_action_pressed("ui_accept") or event.is_action_pressed("ui_cancel"):
		skip_animation()
		_root.accept_event()


func _unhandled_input(event: InputEvent) -> void:
	if not visible or not _animating:
		return
	if event.is_pressed() and (event is InputEventKey or event is InputEventMouseButton):
		skip_animation()
		get_viewport().set_input_as_handled()


func _maybe_show_guide() -> void:
	# Phaser SettlementScreen: first DONE focuses Upgrade + marks settlementGuideSeen on show.
	if not visible or _animating:
		return
	if SaveManager.is_tutorial_seen("settlementGuideSeen"):
		return
	if _tutorial == null:
		return
	await get_tree().create_timer(0.2).timeout
	if not visible or _animating or SaveManager.is_tutorial_seen("settlementGuideSeen"):
		return
	SaveManager.mark_tutorial_seen("settlementGuideSeen")
	_tutorial.show_settlement_guide()
	if _upgrade:
		_upgrade.grab_focus()


func _on_tutorial_dismissed(kind: StringName) -> void:
	if kind == &"settlement":
		if _upgrade:
			_upgrade.grab_focus()


func _star_glyphs(n: int) -> String:
	var filled := ""
	for _i in n:
		filled += "★"
	for _j in (3 - n):
		filled += "☆"
	return filled


func _fmt_time(sec: float) -> String:
	## Phaser SettlementScreen formatTime: MM:SS.mm (centiseconds).
	var total_ms := int(floor(maxf(0.0, sec) * 1000.0))
	var mins := int(total_ms / 60000)
	var secs := int((total_ms % 60000) / 1000)
	var cs := int((total_ms % 1000) / 10)
	return "%02d:%02d.%02d" % [mins, secs, cs]


func get_survival_caption_text() -> String:
	return _time_caption.text if _time_caption else ""


func get_survival_clock_text() -> String:
	return _time.text if _time else ""


func get_survival_clock_font_size() -> int:
	return _time.get_theme_font_size("font_size") if _time else 0


func get_survival_caption_letter_spacing() -> int:
	return _time_caption.get_theme_constant("letter_spacing") if _time_caption else 0
