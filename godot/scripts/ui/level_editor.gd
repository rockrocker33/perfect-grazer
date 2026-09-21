extends Control
## Per-track LevelConfig editor (clear score / schedule / stages / endless ramp).
## Phaser LevelEditorScreen header: LEVEL DESIGN // trackId + CTA row.

@onready var _title: Label = $Panel/VBox/Title
@onready var _track_option: OptionButton = $Panel/VBox/TrackRow/TrackOption
@onready var _clear_spin: SpinBox = $Panel/VBox/ClearRow/ClearSpin
@onready var _bronze: SpinBox = $Panel/VBox/StarsRow/Bronze
@onready var _silver: SpinBox = $Panel/VBox/StarsRow/Silver
@onready var _gold: SpinBox = $Panel/VBox/StarsRow/Gold
@onready var _schedule: ItemList = $Panel/VBox/ScheduleList
@onready var _rate_spin: SpinBox = $Panel/VBox/ScheduleEdit/RateSpin
@onready var _rate_apply: Button = $Panel/VBox/ScheduleEdit/RateApply
@onready var _stages: ItemList = $Panel/VBox/StagesList
@onready var _stage_time: SpinBox = $Panel/VBox/StageEdit/StageTime
@onready var _stage_cap: SpinBox = $Panel/VBox/StageEdit/StageCap
@onready var _stage_apply: Button = $Panel/VBox/StageEdit/StageApply
@onready var _ramp_row: HBoxContainer = $Panel/VBox/RampRow
@onready var _ramp_label: Label = $Panel/VBox/RampRow/RampLabel
@onready var _ramp_start: SpinBox = $Panel/VBox/RampRow/RampStart
@onready var _ramp_rate: SpinBox = $Panel/VBox/RampRow/RampRate
@onready var _status: Label = $Panel/VBox/Status
@onready var _btn_save: Button = $Panel/VBox/Buttons/SaveBtn
@onready var _btn_reset: Button = $Panel/VBox/Buttons/ResetBtn
@onready var _btn_back: Button = $Panel/VBox/Buttons/BackBtn

## Phaser PatternConfigPanel: paired Basic|Advanced rows.
const PATTERN_ROWS: Array = [
	{"basic": "BASIC", "adv": "HOMING", "cat": "editor.pattern_cat_spread"},
	{"basic": "RAIN", "adv": "CHAOTIC_RAIN", "cat": "editor.pattern_cat_rain"},
	{"basic": "LASER", "adv": "CROSSFIRE", "cat": "editor.pattern_cat_crossfire"},
	{"basic": "MANDALA", "adv": "SPIRAL", "cat": "editor.pattern_cat_floral"},
	{"basic": "SWEEP", "adv": "CROSS_SWEEP", "cat": "editor.pattern_cat_sweep"},
	{"basic": "LOTUS", "adv": "DNA", "cat": "editor.pattern_cat_artistic"},
	{"basic": "PRISM", "adv": "GALAXY", "cat": "editor.pattern_cat_epic"},
	{"basic": "WAVE", "adv": "RING", "cat": "editor.pattern_cat_special"},
	{"basic": "BOUNCE", "adv": "SNIPER", "cat": "editor.pattern_cat_unique"},
]

var _tracks: Array = []
var _current_id: String = ""
var _current_idx: int = -1
var _cfg: Dictionary = {}
var _sched_keys: Array = []
var _title_prefix: Label
var _title_track: Label
var _btn_export: Button
var _settings_header: Label
var _settings_panel: PanelContainer
var _clear_help: Label
var _editor_scroll: ScrollContainer
var _editor_body: VBoxContainer
var _editor_pad: MarginContainer
var _header_bar: PanelContainer
var _section_rules: Array = [] # ColorRect underlines under section headers
var _last_export_path: String = ""
## Phaser PatternConfigPanel widgets (pid → {enable, start, start_wrap, start_lbl}).
var _pattern_panel: VBoxContainer
var _pattern_scroll: ScrollContainer
var _pattern_widgets: Dictionary = {}
var _selected_pattern_id: String = ""
var _updating_sched_ui := false
var _btn_add_stage: Button
var _btn_del_stage: Button
## Phaser DifficultyCurveEditor: inline TIME / MAX BULLETS / DELETE rows.
var _stages_panel: VBoxContainer
var _stages_header: HBoxContainer
var _stage_hdr_time: Label
var _stage_hdr_cap: Label
var _stage_hdr_action: Label
var _stage_rows: Array = [] # {time: SpinBox, cap: SpinBox, del: Button, cell: PanelContainer}
var _selected_stage_idx: int = -1
var _updating_stages_ui := false
## Phaser TrackSelector left rail (~1/4) + unsaved discard confirm.
var _tracks_sidebar: PanelContainer
var _tracks_header: Label
var _tracks_list: VBoxContainer
var _track_btns: Array = []
var _baseline_json: String = ""
var _pending_track_idx: int = -1
## Phaser DEATH MODE (ENDLESS RAMP) chrome + SAVE dirty-gate / reset confirm.
var _death_panel: PanelContainer
var _death_title: Label
var _death_help: Label
var _ramp_start_lbl: Label
var _ramp_rate_lbl: Label
var _save_accent := Color(0.2, 0.85, 1.0)


func _ready() -> void:
	_setup_editor_chrome()
	_setup_tracks_sidebar()
	_setup_pattern_panel()
	_setup_stage_crud_chrome()
	_setup_death_mode_chrome()
	_wrap_editor_body_scroll()
	_localize()
	_btn_save.pressed.connect(_on_save)
	_btn_reset.pressed.connect(_on_reset)
	_btn_back.pressed.connect(_on_back)
	_btn_export.pressed.connect(_on_export)
	for spin in [_clear_spin, _bronze, _silver, _gold, _ramp_start, _ramp_rate]:
		spin.value_changed.connect(func(_v): _refresh_save_gate())
	for b in [_btn_save, _btn_reset, _btn_back, _btn_export]:
		b.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_reload_tracks()


func _setup_pattern_panel() -> void:
	## Phaser PatternConfigPanel: category rows with Basic|Advanced cells.
	var list := $Panel/VBox/ScheduleList as Control
	var edit := $Panel/VBox/ScheduleEdit as Control
	if list:
		list.visible = false
	if edit:
		edit.visible = false

	var vbox := $Panel/VBox as VBoxContainer
	var sched_lbl := $Panel/VBox/ScheduleLabel as Control
	_pattern_scroll = ScrollContainer.new()
	_pattern_scroll.name = "PatternScroll"
	_pattern_scroll.custom_minimum_size = Vector2(0, 0)
	_pattern_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_pattern_scroll.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	_pattern_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_pattern_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vbox.add_child(_pattern_scroll)
	vbox.move_child(_pattern_scroll, sched_lbl.get_index() + 1)

	_pattern_panel = VBoxContainer.new()
	_pattern_panel.name = "PatternPanel"
	_pattern_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_pattern_panel.add_theme_constant_override("separation", 10)
	_pattern_scroll.add_child(_pattern_panel)
	_rebuild_pattern_panel()


func _rebuild_pattern_panel() -> void:
	if _pattern_panel == null:
		return
	for c in _pattern_panel.get_children():
		c.queue_free()
	_pattern_widgets.clear()
	for row in PATTERN_ROWS:
		var cat_key := str(row.get("cat", ""))
		var block := VBoxContainer.new()
		block.add_theme_constant_override("separation", 4)
		_pattern_panel.add_child(block)

		var cat := Label.new()
		cat.name = "CatLabel"
		cat.set_meta("cat_key", cat_key)
		cat.add_theme_font_size_override("font_size", 11)
		cat.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
		cat.text = str(LanguageManager.t(cat_key))
		block.add_child(cat)

		var pair := HBoxContainer.new()
		pair.add_theme_constant_override("separation", 12)
		pair.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		block.add_child(pair)
		pair.add_child(_make_pattern_cell(str(row.get("basic", ""))))
		pair.add_child(_make_pattern_cell(str(row.get("adv", ""))))


func _make_pattern_cell(pid: String) -> Control:
	var cell := PanelContainer.new()
	cell.name = "Pattern_%s" % pid
	cell.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var shell := StyleBoxFlat.new()
	shell.bg_color = Color(0.0, 0.0, 0.0, 0.5)
	shell.border_color = Color(0.12, 0.14, 0.18)
	shell.set_border_width_all(1)
	shell.content_margin_left = 10
	shell.content_margin_right = 10
	shell.content_margin_top = 8
	shell.content_margin_bottom = 8
	cell.add_theme_stylebox_override("panel", shell)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	cell.add_child(row)

	var enable := CheckBox.new()
	enable.name = "Enable"
	enable.focus_mode = Control.FOCUS_NONE
	enable.text = ""
	enable.toggled.connect(_on_pattern_cell_toggled.bind(pid))
	enable.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	row.add_child(enable)

	var name_l := Label.new()
	name_l.name = "Pid"
	name_l.text = pid
	name_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	name_l.add_theme_font_size_override("font_size", 12)
	row.add_child(name_l)

	var start_wrap := HBoxContainer.new()
	start_wrap.name = "StartWrap"
	start_wrap.add_theme_constant_override("separation", 4)
	row.add_child(start_wrap)

	var start_lbl := Label.new()
	start_lbl.name = "StartLabel"
	start_lbl.add_theme_font_size_override("font_size", 11)
	start_lbl.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	start_lbl.text = str(LanguageManager.t("editor.start_s"))
	start_wrap.add_child(start_lbl)

	var start := SpinBox.new()
	start.name = "StartSpin"
	start.min_value = 0.0
	start.max_value = 600.0
	start.step = 0.5
	start.custom_minimum_size = Vector2(72, 0)
	start.value_changed.connect(_on_pattern_cell_start_changed.bind(pid))
	start_wrap.add_child(start)

	_pattern_widgets[pid] = {
		"enable": enable,
		"start": start,
		"start_wrap": start_wrap,
		"start_lbl": start_lbl,
		"cell": cell,
	}
	return cell


func _setup_stage_crud_chrome() -> void:
	## Phaser DifficultyCurveEditor: inline TIME/MAX/DELETE rows + ADD STAGE.
	var list := $Panel/VBox/StagesList as Control
	var edit := $Panel/VBox/StageEdit as Control
	if list:
		list.visible = false
	if edit:
		edit.visible = false

	var vbox := $Panel/VBox as VBoxContainer
	var stages_lbl := $Panel/VBox/StagesLabel as Control
	_stages_panel = VBoxContainer.new()
	_stages_panel.name = "StagesPanel"
	_stages_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_stages_panel.add_theme_constant_override("separation", 6)
	vbox.add_child(_stages_panel)
	vbox.move_child(_stages_panel, stages_lbl.get_index() + 1)

	_stages_header = HBoxContainer.new()
	_stages_header.name = "StagesHeader"
	_stages_header.add_theme_constant_override("separation", 16)
	_stages_panel.add_child(_stages_header)

	_stage_hdr_time = Label.new()
	_stage_hdr_time.name = "HdrTime"
	_stage_hdr_time.custom_minimum_size = Vector2(96, 0)
	_stage_hdr_time.add_theme_font_size_override("font_size", 11)
	_stage_hdr_time.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	_stages_header.add_child(_stage_hdr_time)

	_stage_hdr_cap = Label.new()
	_stage_hdr_cap.name = "HdrCap"
	_stage_hdr_cap.custom_minimum_size = Vector2(96, 0)
	_stage_hdr_cap.add_theme_font_size_override("font_size", 11)
	_stage_hdr_cap.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	_stages_header.add_child(_stage_hdr_cap)

	_stage_hdr_action = Label.new()
	_stage_hdr_action.name = "HdrAction"
	_stage_hdr_action.add_theme_font_size_override("font_size", 11)
	_stage_hdr_action.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	_stages_header.add_child(_stage_hdr_action)

	_btn_add_stage = Button.new()
	_btn_add_stage.name = "AddStageBtn"
	_btn_add_stage.focus_mode = Control.FOCUS_NONE
	_btn_add_stage.text = "+ ADD STAGE"
	_btn_add_stage.pressed.connect(_on_stage_add)
	vbox.add_child(_btn_add_stage)
	vbox.move_child(_btn_add_stage, _stages_panel.get_index() + 1)
	_style_dashed_add_btn(_btn_add_stage)
	# Keep a styled DELETE reference for smoke get_delete_stage_text().
	_btn_del_stage = Button.new()
	_btn_del_stage.name = "DeleteStageBtnRef"
	_btn_del_stage.visible = false
	_btn_del_stage.text = "DELETE"
	_style_danger_btn(_btn_del_stage)
	add_child(_btn_del_stage)


func _setup_death_mode_chrome() -> void:
	## Phaser DifficultyCurve: red DEATH MODE (ENDLESS RAMP) panel.
	var vbox := $Panel/VBox as VBoxContainer
	var ramp := _ramp_row
	var insert_at := ramp.get_index()
	_death_panel = PanelContainer.new()
	_death_panel.name = "DeathMode"
	var shell := StyleBoxFlat.new()
	shell.bg_color = Color(0.35, 0.05, 0.08, 0.35)
	shell.border_color = Color(0.55, 0.12, 0.15, 0.7)
	shell.set_border_width_all(1)
	shell.set_corner_radius_all(4)
	shell.content_margin_left = 14
	shell.content_margin_right = 14
	shell.content_margin_top = 12
	shell.content_margin_bottom = 12
	_death_panel.add_theme_stylebox_override("panel", shell)
	vbox.add_child(_death_panel)
	vbox.move_child(_death_panel, insert_at)

	var inner := VBoxContainer.new()
	inner.name = "DeathInner"
	inner.add_theme_constant_override("separation", 8)
	_death_panel.add_child(inner)

	var text_col := VBoxContainer.new()
	text_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	text_col.add_theme_constant_override("separation", 2)
	inner.add_child(text_col)

	_death_title = Label.new()
	_death_title.name = "DeathTitle"
	_death_title.add_theme_font_size_override("font_size", 14)
	_death_title.add_theme_color_override("font_color", Color(1.0, 0.35, 0.38))
	text_col.add_child(_death_title)

	_death_help = Label.new()
	_death_help.name = "DeathHelp"
	_death_help.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_death_help.add_theme_font_size_override("font_size", 11)
	_death_help.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	text_col.add_child(_death_help)

	ramp.get_parent().remove_child(ramp)
	inner.add_child(ramp)
	if _ramp_label:
		_ramp_label.visible = false
	_ramp_start.prefix = ""
	_ramp_rate.prefix = ""

	_ramp_start_lbl = Label.new()
	_ramp_start_lbl.name = "RampStartLabel"
	_ramp_start_lbl.add_theme_font_size_override("font_size", 12)
	_ramp_start_lbl.add_theme_color_override("font_color", Color(0.65, 0.68, 0.72))
	ramp.add_child(_ramp_start_lbl)
	ramp.move_child(_ramp_start_lbl, _ramp_start.get_index())

	_ramp_rate_lbl = Label.new()
	_ramp_rate_lbl.name = "RampRateLabel"
	_ramp_rate_lbl.add_theme_font_size_override("font_size", 12)
	_ramp_rate_lbl.add_theme_color_override("font_color", Color(0.65, 0.68, 0.72))
	ramp.add_child(_ramp_rate_lbl)
	ramp.move_child(_ramp_rate_lbl, _ramp_rate.get_index())


func _style_danger_btn(btn: Button) -> void:
	var st := StyleBoxFlat.new()
	st.bg_color = Color(0.12, 0.04, 0.05, 0.9)
	st.border_color = Color(0.85, 0.25, 0.28)
	st.set_border_width_all(1)
	st.set_corner_radius_all(4)
	st.content_margin_left = 10
	st.content_margin_right = 10
	st.content_margin_top = 4
	st.content_margin_bottom = 4
	btn.add_theme_stylebox_override("normal", st)
	btn.add_theme_color_override("font_color", Color(1.0, 0.35, 0.35))
	btn.add_theme_font_size_override("font_size", 12)


func _style_dashed_add_btn(btn: Button) -> void:
	## Phaser DifficultyCurveEditor: border-dashed gray-700 → hover cyan-500 / cyan-900/10 / cyan-400.
	var empty := StyleBoxEmpty.new()
	for sk in ["normal", "hover", "pressed", "focus", "disabled"]:
		btn.add_theme_stylebox_override(sk, empty)
	btn.custom_minimum_size = Vector2(0, 40)
	btn.add_theme_font_size_override("font_size", 13)
	btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var dash: Control = btn.get_node_or_null("DashChrome") as Control
	if dash == null:
		dash = preload("res://scripts/ui/dashed_border_panel.gd").new()
		dash.name = "DashChrome"
		dash.mouse_filter = Control.MOUSE_FILTER_IGNORE
		dash.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		dash.set("border_width", 1.0)
		dash.set("corner_radius", 4.0)
		dash.set("dash_len", 6.0)
		dash.set("gap_len", 4.0)
		btn.add_child(dash)
		btn.move_child(dash, 0)
	_apply_add_stage_visual(btn, false)
	if not bool(btn.get_meta("add_stage_hover_wired", false)):
		btn.mouse_entered.connect(func():
			SfxManager.play_ui_hover()
			_apply_add_stage_visual(btn, true)
		)
		btn.mouse_exited.connect(func(): _apply_add_stage_visual(btn, false))
		btn.set_meta("add_stage_hover_wired", true)


func _apply_add_stage_visual(btn: Button, hot: bool) -> void:
	if btn == null:
		return
	var dash: Control = btn.get_node_or_null("DashChrome") as Control
	if dash == null:
		return
	if hot:
		dash.set("border_color", Color(0.024, 0.714, 0.831)) # cyan-500
		dash.set("fill_color", Color(0.086, 0.306, 0.388, 0.1)) # cyan-900/10
		btn.add_theme_color_override("font_color", Color(0.13, 0.83, 0.93)) # cyan-400
		btn.add_theme_color_override("font_hover_color", Color(0.13, 0.83, 0.93))
	else:
		dash.set("border_color", Color(0.22, 0.25, 0.29)) # gray-700
		dash.set("fill_color", Color(0, 0, 0, 0))
		btn.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5)) # gray-500
		btn.add_theme_color_override("font_hover_color", Color(0.13, 0.83, 0.93))
	dash.queue_redraw()
	btn.set_meta("add_stage_hovered", hot)


func get_add_stage_border_color(_hot: bool = false) -> Color:
	if _btn_add_stage == null:
		return Color(0, 0, 0, 0)
	var dash: Control = _btn_add_stage.get_node_or_null("DashChrome") as Control
	if dash == null:
		return Color(0, 0, 0, 0)
	return dash.get("border_color") as Color


func get_add_stage_bg_color(_hot: bool = false) -> Color:
	if _btn_add_stage == null:
		return Color(0, 0, 0, 0)
	var dash: Control = _btn_add_stage.get_node_or_null("DashChrome") as Control
	if dash == null:
		return Color(0, 0, 0, 0)
	return dash.get("fill_color") as Color


func get_add_stage_font_color(_hot: bool = false) -> Color:
	if _btn_add_stage == null:
		return Color(0, 0, 0, 0)
	return _btn_add_stage.get_theme_color("font_color")


func has_add_stage_dashed_border() -> bool:
	if _btn_add_stage == null:
		return false
	var dash: Control = _btn_add_stage.get_node_or_null("DashChrome") as Control
	if dash == null or dash.get_script() == null:
		return false
	return str(dash.get_script().resource_path).ends_with("dashed_border_panel.gd")


func hover_add_stage_for_test() -> void:
	_apply_add_stage_visual(_btn_add_stage, true)


func is_add_stage_hovered() -> bool:
	return _btn_add_stage != null and bool(_btn_add_stage.get_meta("add_stage_hovered", false))


func scroll_add_stage_into_view_for_test() -> void:
	## Bring DIFFICULTY CURVE ADD STAGE into the editor scroll viewport.
	if _btn_add_stage == null:
		return
	if _editor_scroll:
		_editor_scroll.ensure_control_visible(_btn_add_stage)
	else:
		_btn_add_stage.grab_focus()


func _setup_tracks_sidebar() -> void:
	## Phaser TrackSelector: w-1/4 left rail, TRACKS header, title+desc buttons.
	var track_row := $Panel/VBox/TrackRow as Control
	if track_row:
		track_row.visible = false

	var panel := $Panel as PanelContainer
	panel.set_anchors_preset(Control.PRESET_FULL_RECT)
	panel.anchor_left = 0.25
	panel.offset_left = 0.0
	panel.offset_top = 0.0
	panel.offset_right = 0.0
	panel.offset_bottom = 0.0
	panel.grow_horizontal = Control.GROW_DIRECTION_BOTH
	panel.grow_vertical = Control.GROW_DIRECTION_BOTH

	_tracks_sidebar = PanelContainer.new()
	_tracks_sidebar.name = "TracksSidebar"
	_tracks_sidebar.set_anchors_preset(Control.PRESET_LEFT_WIDE)
	_tracks_sidebar.anchor_right = 0.25
	_tracks_sidebar.offset_left = 0.0
	_tracks_sidebar.offset_right = 0.0
	_tracks_sidebar.offset_top = 0.0
	_tracks_sidebar.offset_bottom = 0.0
	var side_shell := StyleBoxFlat.new()
	side_shell.bg_color = Color(0.04, 0.045, 0.06, 0.98)
	side_shell.border_color = Color(0.12, 0.14, 0.18)
	side_shell.border_width_right = 1
	side_shell.content_margin_left = 16
	side_shell.content_margin_right = 16
	side_shell.content_margin_top = 16
	side_shell.content_margin_bottom = 16
	_tracks_sidebar.add_theme_stylebox_override("panel", side_shell)
	add_child(_tracks_sidebar)
	move_child(_tracks_sidebar, mini(1, get_child_count() - 1))

	var side_v := VBoxContainer.new()
	side_v.name = "SideVBox"
	side_v.add_theme_constant_override("separation", 12)
	_tracks_sidebar.add_child(side_v)

	_tracks_header = Label.new()
	_tracks_header.name = "TracksHeader"
	_tracks_header.add_theme_font_size_override("font_size", 20)
	_tracks_header.add_theme_color_override("font_color", Color(0.25, 0.9, 1.0))
	side_v.add_child(_tracks_header)

	var scroll := ScrollContainer.new()
	scroll.name = "TracksScroll"
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	side_v.add_child(scroll)

	_tracks_list = VBoxContainer.new()
	_tracks_list.name = "TracksList"
	_tracks_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_tracks_list.add_theme_constant_override("separation", 8)
	scroll.add_child(_tracks_list)


func _setup_editor_chrome() -> void:
	## Phaser LevelEditorScreen: dark shell, LEVEL DESIGN // id, accent CTAs.
	var panel := $Panel as PanelContainer
	var shell := StyleBoxFlat.new()
	shell.bg_color = Color(0.06, 0.07, 0.1, 0.96)
	shell.border_color = Color(0.18, 0.22, 0.28)
	shell.set_border_width_all(1)
	shell.set_corner_radius_all(0)
	shell.content_margin_left = 18
	shell.content_margin_right = 18
	shell.content_margin_top = 0
	shell.content_margin_bottom = 16
	panel.add_theme_stylebox_override("panel", shell)

	var vbox := $Panel/VBox as VBoxContainer
	vbox.add_theme_constant_override("separation", 10)

	# Header bar with title + track id (Phaser h-16 header).
	_title.visible = false
	var header := PanelContainer.new()
	header.name = "Header"
	var header_style := StyleBoxFlat.new()
	header_style.bg_color = Color(0.08, 0.09, 0.12, 1)
	header_style.border_color = Color(0.2, 0.22, 0.26)
	header_style.border_width_bottom = 1
	header_style.content_margin_left = 18
	header_style.content_margin_right = 18
	header_style.content_margin_top = 14
	header_style.content_margin_bottom = 14
	header.add_theme_stylebox_override("panel", header_style)
	vbox.add_child(header)
	vbox.move_child(header, 0)
	var header_row := HBoxContainer.new()
	header_row.name = "HeaderRow"
	header_row.add_theme_constant_override("separation", 12)
	header.add_child(header_row)
	_header_bar = header
	_title_prefix = Label.new()
	_title_prefix.name = "TitlePrefix"
	_title_prefix.add_theme_font_size_override("font_size", 22)
	_title_prefix.add_theme_color_override("font_color", Color(1, 1, 1))
	header_row.add_child(_title_prefix)
	_title_track = Label.new()
	_title_track.name = "TitleTrack"
	_title_track.add_theme_font_size_override("font_size", 22)
	_title_track.add_theme_color_override("font_color", Color(0.25, 0.9, 1.0))
	header_row.add_child(_title_track)

	var title_spacer := Control.new()
	title_spacer.name = "TitleSpacer"
	title_spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header_row.add_child(title_spacer)

	# LEVEL SETTINGS panel (Phaser: bordered shell + CLEAR SCORE + helper).
	# Stars thresholds stay in config but UI is hidden (Phaser comments them out).
	var stars_row := $Panel/VBox/StarsRow as Control
	if stars_row:
		stars_row.visible = false

	_settings_panel = PanelContainer.new()
	_settings_panel.name = "LevelSettings"
	var settings_shell := StyleBoxFlat.new()
	settings_shell.bg_color = Color(0.08, 0.09, 0.12, 0.7)
	settings_shell.border_color = Color(0.12, 0.14, 0.18)
	settings_shell.set_border_width_all(1)
	settings_shell.content_margin_left = 14
	settings_shell.content_margin_right = 14
	settings_shell.content_margin_top = 12
	settings_shell.content_margin_bottom = 12
	_settings_panel.add_theme_stylebox_override("panel", settings_shell)
	vbox.add_child(_settings_panel)

	var settings_v := VBoxContainer.new()
	settings_v.name = "SettingsVBox"
	settings_v.add_theme_constant_override("separation", 10)
	_settings_panel.add_child(settings_v)

	_settings_header = Label.new()
	_settings_header.name = "SettingsHeader"
	_settings_header.add_theme_font_size_override("font_size", 16)
	_settings_header.add_theme_color_override("font_color", Color(0.25, 0.9, 1.0))
	settings_v.add_child(_settings_header)

	var header_rule := ColorRect.new()
	header_rule.name = "SettingsRule"
	header_rule.custom_minimum_size = Vector2(0, 1)
	header_rule.color = Color(0.12, 0.14, 0.18)
	header_rule.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	settings_v.add_child(header_rule)

	var clear_row := $Panel/VBox/ClearRow as Control
	var clear_idx := clear_row.get_index()
	vbox.remove_child(clear_row)
	settings_v.add_child(clear_row)
	vbox.move_child(_settings_panel, clear_idx)

	var clear_lbl := clear_row.get_node_or_null("ClearLabel") as Label
	if clear_lbl:
		clear_lbl.add_theme_font_size_override("font_size", 13)
		clear_lbl.add_theme_color_override("font_color", Color(0.55, 0.58, 0.62))
	_clear_spin.custom_minimum_size = Vector2(180, 36)
	_clear_spin.add_theme_color_override("font_color", Color(0.25, 0.9, 1.0))

	_clear_help = Label.new()
	_clear_help.name = "ClearHelp"
	_clear_help.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_clear_help.add_theme_font_size_override("font_size", 11)
	_clear_help.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	clear_row.add_child(_clear_help)

	# Body margins via spacer wrappers — nudge existing rows.
	for child in vbox.get_children():
		if child == header:
			continue
		if child is Control and not (child is PanelContainer):
			(child as Control).size_flags_horizontal = Control.SIZE_EXPAND_FILL

	# Phaser header CTAs: RESET / SAVE / EXPORT / EXIT on the right of the header bar.
	_btn_export = Button.new()
	_btn_export.name = "ExportBtn"
	_btn_export.custom_minimum_size = Vector2(120, 36)
	var buttons := $Panel/VBox/Buttons as HBoxContainer
	buttons.add_theme_constant_override("separation", 10)
	buttons.add_child(_btn_export)
	# Phaser CTA order: RESET / SAVE / EXPORT / EXIT
	buttons.move_child(_btn_reset, 0)
	buttons.move_child(_btn_save, 1)
	buttons.move_child(_btn_export, 2)
	buttons.move_child(_btn_back, 3)
	vbox.remove_child(buttons)
	header_row.add_child(buttons)

	## Phaser LevelEditorScreen header CTA hover fills.
	_style_cta(_btn_reset, &"reset")
	_style_cta(_btn_save, &"save")
	_style_cta(_btn_export, &"export")
	_style_cta(_btn_back, &"exit")


func _wrap_editor_body_scroll() -> void:
	## Phaser: fixed header + scrollable editor body (overflow-y-auto p-8).
	var vbox := $Panel/VBox as VBoxContainer
	_editor_scroll = ScrollContainer.new()
	_editor_scroll.name = "EditorScroll"
	_editor_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_editor_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_editor_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vbox.add_child(_editor_scroll)
	# Keep scroll under header.
	if _header_bar:
		vbox.move_child(_editor_scroll, _header_bar.get_index() + 1)

	_editor_pad = MarginContainer.new()
	_editor_pad.name = "EditorPad"
	_editor_pad.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_editor_pad.add_theme_constant_override("margin_left", 24)
	_editor_pad.add_theme_constant_override("margin_right", 24)
	_editor_pad.add_theme_constant_override("margin_top", 20)
	_editor_pad.add_theme_constant_override("margin_bottom", 28)
	_editor_scroll.add_child(_editor_pad)

	_editor_body = VBoxContainer.new()
	_editor_body.name = "EditorBody"
	_editor_body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_editor_body.add_theme_constant_override("separation", 18)
	_editor_pad.add_child(_editor_body)

	var to_move: Array = []
	for c in vbox.get_children():
		if c == _header_bar or c == _editor_scroll:
			continue
		to_move.append(c)
	for c in to_move:
		vbox.remove_child(c)
		_editor_body.add_child(c)

	# Phaser section headers: cyan title + border-b underline.
	_style_section_header(_find_in_editor("ScheduleLabel") as Label)
	_style_section_header(_find_in_editor("StagesLabel") as Label)
	if _settings_header:
		_settings_header.add_theme_font_size_override("font_size", 16)
		_settings_header.add_theme_color_override("font_color", Color(0.25, 0.9, 1.0))

	# Status is feedback-only (Phaser has no status strip); keep subtle.
	if _status:
		_status.add_theme_font_size_override("font_size", 11)
		_status.add_theme_color_override("font_color", Color(0.45, 0.7, 0.55))


func _style_section_header(lbl: Label) -> void:
	if lbl == null:
		return
	lbl.add_theme_font_size_override("font_size", 16)
	lbl.add_theme_color_override("font_color", Color(0.25, 0.9, 1.0))
	var parent := lbl.get_parent()
	if parent == null:
		return
	# Avoid duplicate rules on re-entry.
	var next_i := lbl.get_index() + 1
	if next_i < parent.get_child_count():
		var nxt := parent.get_child(next_i)
		if nxt is ColorRect and str(nxt.name).begins_with("SectionRule"):
			return
	var rule := ColorRect.new()
	rule.name = "SectionRule_%s" % lbl.name
	rule.custom_minimum_size = Vector2(0, 1)
	rule.color = Color(0.12, 0.14, 0.18)
	rule.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	parent.add_child(rule)
	parent.move_child(rule, lbl.get_index() + 1)
	_section_rules.append(rule)


func _style_cta(btn: Button, kind: StringName) -> void:
	## Phaser LevelEditorScreen header CTAs — exact idle/hover fills.
	if btn == null:
		return
	btn.custom_minimum_size = Vector2(maxf(btn.custom_minimum_size.x, 130), 40)
	btn.set_meta("cta_kind", kind)
	var normal := StyleBoxFlat.new()
	normal.set_corner_radius_all(2)
	normal.content_margin_left = 12
	normal.content_margin_right = 12
	normal.content_margin_top = 8
	normal.content_margin_bottom = 8
	var hover := normal.duplicate() as StyleBoxFlat
	var font_idle := Color.WHITE
	var font_hot := Color.WHITE
	match kind:
		&"reset":
			## text-red-500 hover:bg-red-900/20 hover:border-red-500/50
			font_idle = Color(0.937, 0.267, 0.267) # red-500
			font_hot = font_idle
			normal.bg_color = Color(0, 0, 0, 0)
			normal.border_color = Color(0, 0, 0, 0)
			normal.set_border_width_all(1)
			hover.bg_color = Color(0.498, 0.114, 0.114, 0.2) # red-900/20
			hover.border_color = Color(0.937, 0.267, 0.267, 0.5) # red-500/50
			hover.set_border_width_all(1)
		&"save":
			## dirty: border-cyan-500 bg-cyan-900/30 hover:bg-cyan-500 hover:text-black
			font_idle = Color(0.133, 0.827, 0.933) # cyan-400-ish label
			font_hot = Color(0, 0, 0)
			normal.bg_color = Color(0.086, 0.306, 0.388, 0.3) # cyan-900/30
			normal.border_color = Color(0.024, 0.714, 0.831) # cyan-500
			normal.set_border_width_all(1)
			hover.bg_color = Color(0.024, 0.714, 0.831) # cyan-500
			hover.border_color = Color(0.024, 0.714, 0.831)
			hover.set_border_width_all(1)
		&"export":
			## border-blue-500 text-blue-400 hover:bg-blue-500 hover:text-black
			font_idle = Color(0.376, 0.647, 0.980) # blue-400
			font_hot = Color(0, 0, 0)
			normal.bg_color = Color(0, 0, 0, 0)
			normal.border_color = Color(0.231, 0.510, 0.965) # blue-500
			normal.set_border_width_all(1)
			hover.bg_color = Color(0.231, 0.510, 0.965) # blue-500
			hover.border_color = Color(0.231, 0.510, 0.965)
			hover.set_border_width_all(1)
		&"exit":
			## border-gray-600 hover:bg-white hover:text-black
			font_idle = Color(0.82, 0.84, 0.86)
			font_hot = Color(0, 0, 0)
			normal.bg_color = Color(0, 0, 0, 0)
			normal.border_color = Color(0.294, 0.333, 0.388) # gray-600
			normal.set_border_width_all(1)
			hover.bg_color = Color(1, 1, 1)
			hover.border_color = Color(1, 1, 1)
			hover.set_border_width_all(1)
		_:
			font_idle = _save_accent
			font_hot = Color.WHITE
			normal.bg_color = Color(_save_accent.r, _save_accent.g, _save_accent.b, 0.12)
			normal.border_color = _save_accent
			normal.set_border_width_all(1)
			hover.bg_color = Color(_save_accent.r, _save_accent.g, _save_accent.b, 0.35)
			hover.border_color = _save_accent
			hover.set_border_width_all(1)
	var pressed := hover.duplicate() as StyleBoxFlat
	var disabled := StyleBoxFlat.new()
	disabled.bg_color = Color(0.08, 0.09, 0.11, 0.6)
	disabled.border_color = Color(0.216, 0.255, 0.318) # gray-700
	disabled.set_border_width_all(1)
	disabled.set_corner_radius_all(2)
	disabled.content_margin_left = 12
	disabled.content_margin_right = 12
	disabled.content_margin_top = 8
	disabled.content_margin_bottom = 8
	btn.add_theme_stylebox_override("normal", normal)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("focus", hover)
	btn.add_theme_stylebox_override("pressed", pressed)
	btn.add_theme_stylebox_override("disabled", disabled)
	btn.add_theme_color_override("font_color", font_idle)
	btn.add_theme_color_override("font_hover_color", font_hot)
	btn.add_theme_color_override("font_pressed_color", font_hot)
	btn.add_theme_color_override("font_focus_color", font_hot)
	btn.add_theme_color_override("font_disabled_color", Color(0.42, 0.45, 0.5)) # gray-500
	btn.set_meta("cta_font_idle", font_idle)
	btn.set_meta("cta_font_hot", font_hot)


func get_cta_bg_color(which: String, hot: bool = false) -> Color:
	var btn := _cta_btn(which)
	if btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_cta_font_color(which: String, hot: bool = false) -> Color:
	var btn := _cta_btn(which)
	if btn == null:
		return Color(0, 0, 0, 0)
	if hot:
		return btn.get_meta("cta_font_hot") if btn.has_meta("cta_font_hot") else Color.BLACK
	return btn.get_meta("cta_font_idle") if btn.has_meta("cta_font_idle") else Color.WHITE


func hover_cta_for_test(which: String) -> void:
	var btn := _cta_btn(which)
	if btn == null or btn.disabled:
		return
	var hot := btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		btn.add_theme_stylebox_override("normal", hot.duplicate())
	var font_hot: Color = btn.get_meta("cta_font_hot") if btn.has_meta("cta_font_hot") else Color.BLACK
	btn.add_theme_color_override("font_color", font_hot)
	btn.set_meta("cta_hovered", true)


func _cta_btn(which: String) -> Button:
	match which:
		"reset":
			return _btn_reset
		"save":
			return _btn_save
		"export":
			return _btn_export
		"exit", "back":
			return _btn_back
	return null


func _refresh_save_gate() -> void:
	## Phaser: SAVE CONFIG disabled when !hasUnsavedChanges.
	if _btn_save == null:
		return
	var dirty := _has_unsaved_changes()
	_btn_save.disabled = not dirty


func _localize() -> void:
	_refresh_header_title()
	if _settings_header:
		_settings_header.text = str(LanguageManager.t("editor.settings"))
	if _tracks_header:
		_tracks_header.text = str(LanguageManager.t("editor.tracks"))
	var track_lbl := _find_in_editor("TrackRow/TrackLabel") as Label
	if track_lbl:
		track_lbl.text = str(LanguageManager.t("editor.track"))
	var clear_lbl := _clear_spin.get_parent().get_node_or_null("ClearLabel") as Label
	if clear_lbl:
		clear_lbl.text = str(LanguageManager.t("editor.clear_score"))
	if _clear_help:
		_clear_help.text = str(LanguageManager.t("editor.clear_help"))
	var stars_lbl := _find_in_editor("StarsRow/StarsLabel") as Label
	if stars_lbl:
		stars_lbl.text = str(LanguageManager.t("editor.stars"))
	var sched_lbl := _find_in_editor("ScheduleLabel") as Label
	if sched_lbl:
		sched_lbl.text = str(LanguageManager.t("editor.schedule"))
	var stages_lbl := _find_in_editor("StagesLabel") as Label
	if stages_lbl:
		stages_lbl.text = str(LanguageManager.t("editor.stages"))
	if _stage_hdr_time:
		_stage_hdr_time.text = str(LanguageManager.t("editor.stage_time"))
	if _stage_hdr_cap:
		_stage_hdr_cap.text = str(LanguageManager.t("editor.stage_cap"))
	if _stage_hdr_action:
		_stage_hdr_action.text = str(LanguageManager.t("editor.stage_action"))
	if _btn_del_stage:
		_btn_del_stage.text = str(LanguageManager.t("editor.delete_stage"))
	if _btn_add_stage:
		_btn_add_stage.text = str(LanguageManager.t("editor.add_stage"))
	_refresh_stage_row_labels()
	_refresh_pattern_panel_labels()
	if _death_title:
		_death_title.text = str(LanguageManager.t("editor.endless"))
	if _death_help:
		_death_help.text = str(LanguageManager.t("editor.endless_help"))
	if _ramp_start_lbl:
		_ramp_start_lbl.text = str(LanguageManager.t("editor.endless_start"))
	if _ramp_rate_lbl:
		_ramp_rate_lbl.text = str(LanguageManager.t("editor.endless_rate"))
	if _ramp_label:
		_ramp_label.text = str(LanguageManager.t("editor.endless"))
	_btn_save.text = str(LanguageManager.t("editor.save"))
	_btn_reset.text = str(LanguageManager.t("editor.reset"))
	_btn_export.text = str(LanguageManager.t("editor.export"))
	_btn_back.text = str(LanguageManager.t("editor.exit"))
	_rebuild_tracks_sidebar()
	_refresh_save_gate()


func _find_in_editor(path: String) -> Node:
	## Resolve nodes that may live under EditorBody after scroll wrap.
	var n := get_node_or_null("Panel/VBox/%s" % path)
	if n:
		return n
	if _editor_body:
		return _editor_body.get_node_or_null(path)
	return null


func _refresh_header_title() -> void:
	if _title_prefix == null or _title_track == null:
		return
	_title_prefix.text = "%s // " % str(LanguageManager.t("editor.title"))
	_title_track.text = _current_id if _current_id != "" else "—"


func get_header_title_text() -> String:
	if _title_prefix == null or _title_track == null:
		return _title.text if _title else ""
	return "%s%s" % [_title_prefix.text, _title_track.text]


func get_save_text() -> String:
	return _btn_save.text if _btn_save else ""


func get_reset_text() -> String:
	return _btn_reset.text if _btn_reset else ""


func get_export_text() -> String:
	return _btn_export.text if _btn_export else ""


func get_exit_text() -> String:
	return _btn_back.text if _btn_back else ""


func get_settings_header_text() -> String:
	return _settings_header.text if _settings_header else ""


func get_clear_help_text() -> String:
	return _clear_help.text if _clear_help else ""


func get_clear_score_label_text() -> String:
	var clear_lbl := _clear_spin.get_parent().get_node_or_null("ClearLabel") as Label
	return clear_lbl.text if clear_lbl else ""


func has_level_settings_panel() -> bool:
	return _settings_panel != null and is_instance_valid(_settings_panel) and _settings_panel.visible


func is_stars_row_hidden() -> bool:
	var stars := _find_in_editor("StarsRow") as Control
	return stars == null or not stars.visible


func get_last_export_path() -> String:
	return _last_export_path


func has_export_button() -> bool:
	return _btn_export != null and is_instance_valid(_btn_export)


func get_start_label_text() -> String:
	## Phaser PatternConfigPanel START(s) label (any cell).
	for pid in _pattern_widgets.keys():
		var w: Dictionary = _pattern_widgets[pid]
		var lbl: Label = w.get("start_lbl")
		if lbl:
			return lbl.text
	return str(LanguageManager.t("editor.start_s"))


func get_schedule_item_text(idx: int) -> String:
	if idx < 0 or idx >= _sched_keys.size():
		return ""
	return find_schedule_item_text(str(_sched_keys[idx]))


func get_pattern_start(pattern_id: String) -> float:
	var sched: Dictionary = _cfg.get("pattern_schedule", {})
	return float(sched.get(pattern_id, -1.0))


func is_pattern_enable_checked() -> bool:
	if _selected_pattern_id != "" and _pattern_widgets.has(_selected_pattern_id):
		var en: CheckBox = _pattern_widgets[_selected_pattern_id].get("enable")
		return en != null and en.button_pressed
	return false


func select_pattern_for_test(pattern_id: String) -> bool:
	if not _pattern_widgets.has(pattern_id):
		return false
	_selected_pattern_id = pattern_id
	return true


func find_schedule_item_text(pattern_id: String) -> String:
	var start := get_pattern_start(pattern_id)
	var val_txt := "OFF" if start < 0.0 else str(start)
	return "%s  →  %s" % [pattern_id, val_txt]


func set_pattern_enabled_for_test(pattern_id: String, on: bool) -> void:
	if not select_pattern_for_test(pattern_id):
		return
	_set_pattern_enabled(pattern_id, on)


func set_pattern_start_for_test(pattern_id: String, start_sec: float) -> void:
	if not select_pattern_for_test(pattern_id):
		return
	_set_pattern_start(pattern_id, start_sec)
	_refresh_save_gate()


func has_pattern_panel() -> bool:
	return _pattern_panel != null and is_instance_valid(_pattern_panel)


func get_pattern_row_count() -> int:
	return PATTERN_ROWS.size()


func get_pattern_category_at(idx: int) -> String:
	if idx < 0 or idx >= PATTERN_ROWS.size():
		return ""
	return str(LanguageManager.t(str(PATTERN_ROWS[idx].get("cat", ""))))


func is_pattern_cell_enabled(pattern_id: String) -> bool:
	if not _pattern_widgets.has(pattern_id):
		return false
	var en: CheckBox = _pattern_widgets[pattern_id].get("enable")
	return en != null and en.button_pressed


func is_pattern_enable_checkbox(pattern_id: String) -> bool:
	## Phaser PatternConfigPanel uses <input type="checkbox">, not a toggle switch.
	if not _pattern_widgets.has(pattern_id):
		return false
	var en = _pattern_widgets[pattern_id].get("enable")
	return en is CheckBox and not (en is CheckButton)


func is_schedule_list_hidden() -> bool:
	var list := _find_in_editor("ScheduleList") as Control
	return list == null or not list.visible


func get_schedule_header_text() -> String:
	var lbl := _find_in_editor("ScheduleLabel") as Label
	return lbl.text if lbl else ""


func has_header_ctas() -> bool:
	## Phaser: CTAs live in the header bar, not a bottom Buttons row.
	if _header_bar == null or _btn_save == null:
		return false
	return _header_bar.is_ancestor_of(_btn_save)


func has_editor_scroll() -> bool:
	return _editor_scroll != null and is_instance_valid(_editor_scroll) and _editor_body != null


func has_editor_pad() -> bool:
	return _editor_pad != null and is_instance_valid(_editor_pad)


func has_section_rules() -> bool:
	## Phaser border-b under BULLET PATTERNS / DIFFICULTY CURVE (+ LEVEL SETTINGS rule).
	var n := 0
	for r in _section_rules:
		if r != null and is_instance_valid(r):
			n += 1
	var settings_rule := _settings_panel.get_node_or_null("SettingsVBox/SettingsRule") if _settings_panel else null
	return n >= 2 and settings_rule != null


func get_schedule_header_font_size() -> int:
	var lbl := _find_in_editor("ScheduleLabel") as Label
	if lbl == null:
		return 0
	return int(lbl.get_theme_font_size("font_size"))


func _reload_tracks() -> void:
	_tracks.clear()
	_track_option.clear()
	var music := get_node_or_null("/root/MusicController")
	if music == null:
		_status.text = "MusicController missing"
		_rebuild_tracks_sidebar()
		return
	var list: Array = music.call("get_tracks")
	for t in list:
		if typeof(t) != TYPE_DICTIONARY:
			continue
		_tracks.append(t)
		_track_option.add_item("%s [%s]" % [str(t.get("title", "?")), str(t.get("id", ""))])
	_rebuild_tracks_sidebar()
	if _tracks.is_empty():
		_status.text = str(LanguageManager.t("editor.no_tracks"))
		_current_idx = -1
		_current_id = ""
		_refresh_header_title()
		return
	_load_track(0)


func _rebuild_tracks_sidebar() -> void:
	if _tracks_list == null:
		return
	for c in _tracks_list.get_children():
		c.queue_free()
	_track_btns.clear()
	for i in _tracks.size():
		var t: Dictionary = _tracks[i]
		var row := PanelContainer.new()
		row.name = "TrackBtn_%d" % i
		row.mouse_filter = Control.MOUSE_FILTER_STOP
		row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.gui_input.connect(_on_track_row_gui.bind(i))
		## Phaser TrackSelector: unselected border-gray-800 hover:border-gray-600.
		row.mouse_entered.connect(_on_track_row_entered.bind(i))
		row.mouse_exited.connect(_on_track_row_exited.bind(i))

		var inner := VBoxContainer.new()
		inner.add_theme_constant_override("separation", 2)
		inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(inner)

		var title_l := Label.new()
		title_l.name = "Title"
		title_l.text = str(t.get("title", t.get("id", "?")))
		title_l.add_theme_font_size_override("font_size", 13)
		title_l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(title_l)

		var desc := str(t.get("desc", ""))
		if desc == "":
			var typ := str(t.get("type", "builtin"))
			if typ == "import":
				desc = str(LanguageManager.t("editor.imported_track"))
			else:
				desc = str(LanguageManager.t("editor.system_track"))
		var desc_l := Label.new()
		desc_l.name = "Desc"
		desc_l.text = desc
		desc_l.add_theme_font_size_override("font_size", 11)
		desc_l.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
		desc_l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(desc_l)

		_tracks_list.add_child(row)
		_track_btns.append(row)
	_refresh_sidebar_selection()


func _on_track_row_gui(event: InputEvent, idx: int) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		SfxManager.play_ui_click()
		_request_select_track(idx)


func _on_track_row_entered(idx: int) -> void:
	SfxManager.play_ui_hover()
	if idx < 0 or idx >= _track_btns.size():
		return
	if idx == _current_idx:
		return
	var row: Control = _track_btns[idx]
	if not is_instance_valid(row):
		return
	_style_track_btn(row, false, true)


func _on_track_row_exited(idx: int) -> void:
	if idx < 0 or idx >= _track_btns.size():
		return
	var row: Control = _track_btns[idx]
	if not is_instance_valid(row):
		return
	_style_track_btn(row, idx == _current_idx, false)


func _style_track_btn(row: Control, selected: bool, hovered: bool = false) -> void:
	## Phaser: selected border-cyan-400 bg-cyan-900/30
	## unselected border-gray-800 hover:border-gray-600
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(0)
	st.content_margin_left = 12
	st.content_margin_right = 12
	st.content_margin_top = 10
	st.content_margin_bottom = 10
	st.set_border_width_all(1)
	var hot := hovered and not selected
	if selected:
		st.bg_color = Color(0.05, 0.22, 0.28, 0.55)
		st.border_color = Color(0.25, 0.9, 1.0)
	else:
		st.bg_color = Color(0.04, 0.05, 0.07, 0.6)
		st.border_color = (
			Color(0.294, 0.333, 0.388) if hot else Color(0.12, 0.14, 0.18)
		) # gray-600 / gray-800
	if row is PanelContainer:
		(row as PanelContainer).add_theme_stylebox_override("panel", st)
	row.set_meta("track_hovered", hot)
	var title_l := row.get_node_or_null("VBoxContainer/Title") as Label
	# Inner VBox has no fixed name — find Title child.
	if title_l == null:
		for c in row.get_children():
			var t2 := c.get_node_or_null("Title") as Label
			if t2:
				title_l = t2
				break
	if title_l:
		title_l.add_theme_color_override(
			"font_color",
			Color(0.95, 0.97, 1.0) if selected else Color(0.82, 0.85, 0.88)
		)


func _refresh_sidebar_selection() -> void:
	for i in _track_btns.size():
		var row: Control = _track_btns[i]
		if not is_instance_valid(row):
			continue
		_style_track_btn(row, i == _current_idx)


func _request_select_track(idx: int) -> void:
	if idx < 0 or idx >= _tracks.size():
		return
	if idx == _current_idx:
		return
	if _has_unsaved_changes():
		_pending_track_idx = idx
		_show_discard_confirm()
		return
	_load_track(idx)


func _has_unsaved_changes() -> bool:
	if _current_id == "" or _baseline_json == "":
		return false
	return JSON.stringify(_collect_cfg()) != _baseline_json


func _capture_baseline() -> void:
	_baseline_json = JSON.stringify(_collect_cfg())
	_refresh_save_gate()


func _show_discard_confirm() -> void:
	## Phaser: confirm("Discard unsaved changes?")
	var existing := get_node_or_null("DiscardConfirm")
	if existing:
		existing.queue_free()
	var dlg := ConfirmationModal.new()
	dlg.name = "DiscardConfirm"
	dlg.process_mode = Node.PROCESS_MODE_ALWAYS
	dlg.configure(
		str(LanguageManager.t("editor.discard_title")),
		str(LanguageManager.t("editor.discard_msg")),
		str(LanguageManager.t("editor.discard_confirm")),
		str(LanguageManager.t("settings.cancel")),
		true
	)
	add_child(dlg)
	dlg.confirmed.connect(func():
		var idx := _pending_track_idx
		_pending_track_idx = -1
		if idx >= 0:
			_load_track(idx)
	)
	dlg.canceled.connect(func():
		_pending_track_idx = -1
	)
	dlg.popup_centered()


func _load_track(idx: int) -> void:
	if idx < 0 or idx >= _tracks.size():
		return
	var t: Dictionary = _tracks[idx]
	_current_idx = idx
	_current_id = str(t.get("id", ""))
	if _track_option.item_count > idx:
		_track_option.select(idx)
	var save := get_node_or_null("/root/SaveManager")
	if save:
		_cfg = save.call("get_merged_level_config", _current_id)
	else:
		_cfg = LevelConfig.defaults()
	_populate_fields()
	_capture_baseline()
	_refresh_header_title()
	_refresh_sidebar_selection()
	_status.text = ""


func _on_track_selected(idx: int) -> void:
	## Legacy OptionButton path (hidden); route through unsaved guard.
	_request_select_track(idx)


func _populate_fields() -> void:
	_clear_spin.value = float(_cfg.get("clear_score", 3000))
	var stars: Dictionary = _cfg.get("star_thresholds", {})
	_bronze.value = float(stars.get("bronze", 30.0))
	_silver.value = float(stars.get("silver", 60.0))
	_gold.value = float(stars.get("gold", 90.0))
	_ramp_start.value = float(_cfg.get("endless_ramp_start", 40.0))
	_ramp_rate.value = float(_cfg.get("endless_ramp_rate", 1.0))
	_refresh_schedule_list()
	_refresh_stages_list()


func _refresh_schedule_list() -> void:
	_sched_keys.clear()
	var sched: Dictionary = _cfg.get("pattern_schedule", {})
	var keys: Array = sched.keys()
	keys.sort()
	for k in keys:
		_sched_keys.append(str(k))
	_sync_pattern_widgets_from_cfg()


func _refresh_pattern_panel_labels() -> void:
	if _pattern_panel == null:
		return
	for block in _pattern_panel.get_children():
		for child in block.get_children():
			if child is Label and child.has_meta("cat_key"):
				(child as Label).text = str(LanguageManager.t(str(child.get_meta("cat_key"))))
	for pid in _pattern_widgets.keys():
		var w: Dictionary = _pattern_widgets[pid]
		var lbl: Label = w.get("start_lbl")
		if lbl:
			lbl.text = str(LanguageManager.t("editor.start_s"))


func _sync_pattern_widgets_from_cfg() -> void:
	_updating_sched_ui = true
	var sched: Dictionary = _cfg.get("pattern_schedule", {})
	for pid in _pattern_widgets.keys():
		var w: Dictionary = _pattern_widgets[pid]
		var start := float(sched.get(pid, -1.0))
		var on := start >= 0.0
		var enable: CheckBox = w.get("enable")
		var spin: SpinBox = w.get("start")
		var wrap: Control = w.get("start_wrap")
		if enable:
			enable.button_pressed = on
		if spin:
			spin.value = maxf(0.0, start)
		if wrap:
			wrap.visible = on
	_updating_sched_ui = false


func _on_pattern_cell_toggled(on: bool, pid: String) -> void:
	if _updating_sched_ui:
		return
	_set_pattern_enabled(pid, on)
	SfxManager.play_ui_click()


func _on_pattern_cell_start_changed(value: float, pid: String) -> void:
	if _updating_sched_ui:
		return
	_set_pattern_start(pid, value)


func _set_pattern_enabled(pid: String, on: bool) -> void:
	var sched: Dictionary = _cfg.get("pattern_schedule", {}).duplicate(true)
	if on:
		var cur := float(sched.get(pid, 0.0))
		sched[pid] = cur if cur >= 0.0 else 0.0
	else:
		sched[pid] = -1.0
	_cfg["pattern_schedule"] = sched
	_sync_pattern_widgets_from_cfg()
	_refresh_save_gate()


func _set_pattern_start(pid: String, start_sec: float) -> void:
	var sched: Dictionary = _cfg.get("pattern_schedule", {}).duplicate(true)
	var w: Dictionary = _pattern_widgets.get(pid, {})
	var enable: CheckBox = w.get("enable")
	if enable != null and not enable.button_pressed:
		sched[pid] = -1.0
	else:
		sched[pid] = maxf(0.0, start_sec)
	_cfg["pattern_schedule"] = sched
	_sync_pattern_widgets_from_cfg()
	_refresh_save_gate()


func _refresh_stages_list() -> void:
	_rebuild_stage_rows()


func _refresh_stage_row_labels() -> void:
	for row in _stage_rows:
		var del: Button = row.get("del")
		if del:
			del.text = str(LanguageManager.t("editor.delete_stage"))


func _rebuild_stage_rows() -> void:
	if _stages_panel == null:
		return
	# Keep header; free old rows immediately so rebuilds in the same frame stay clean.
	for c in _stages_panel.get_children():
		if c == _stages_header:
			continue
		_stages_panel.remove_child(c)
		c.free()
	_stage_rows.clear()
	var stages: Array = _cfg.get("difficulty_stages", [])
	for i in stages.size():
		var s: Dictionary = stages[i]
		if typeof(s) != TYPE_DICTIONARY:
			continue
		_stages_panel.add_child(_make_stage_row(i, float(s.get("time", 0)), int(s.get("rate_cap", 1))))


func _make_stage_row(idx: int, time_s: float, cap: int) -> Control:
	var cell := PanelContainer.new()
	cell.name = "StageRow_%d" % idx
	cell.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var shell := StyleBoxFlat.new()
	shell.bg_color = Color(0.0, 0.0, 0.0, 0.5)
	shell.border_color = Color(0.12, 0.14, 0.18)
	shell.set_border_width_all(1)
	shell.content_margin_left = 8
	shell.content_margin_right = 8
	shell.content_margin_top = 6
	shell.content_margin_bottom = 6
	cell.add_theme_stylebox_override("panel", shell)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 16)
	cell.add_child(row)

	var time_spin := SpinBox.new()
	time_spin.name = "TimeSpin"
	time_spin.min_value = 0.0
	time_spin.max_value = 600.0
	time_spin.step = 1.0
	time_spin.custom_minimum_size = Vector2(96, 0)
	time_spin.value = time_s
	time_spin.value_changed.connect(_on_stage_row_time_changed.bind(idx))
	row.add_child(time_spin)

	var cap_spin := SpinBox.new()
	cap_spin.name = "CapSpin"
	cap_spin.min_value = 1.0
	cap_spin.max_value = 200.0
	cap_spin.step = 1.0
	cap_spin.custom_minimum_size = Vector2(96, 0)
	cap_spin.value = float(cap)
	cap_spin.value_changed.connect(_on_stage_row_cap_changed.bind(idx))
	row.add_child(cap_spin)

	var del := Button.new()
	del.name = "DeleteBtn"
	del.focus_mode = Control.FOCUS_NONE
	del.text = str(LanguageManager.t("editor.delete_stage"))
	del.pressed.connect(_on_stage_row_delete.bind(idx))
	del.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_style_danger_btn(del)
	row.add_child(del)

	_stage_rows.append({
		"time": time_spin,
		"cap": cap_spin,
		"del": del,
		"cell": cell,
		"idx": idx,
	})
	return cell


func _on_stage_row_time_changed(value: float, idx: int) -> void:
	if _updating_stages_ui:
		return
	_update_stage_field(idx, "time", value)


func _on_stage_row_cap_changed(value: float, idx: int) -> void:
	if _updating_stages_ui:
		return
	_update_stage_field(idx, "rate_cap", int(value))


func _update_stage_field(idx: int, field: String, value: Variant) -> void:
	var stages: Array = _cfg.get("difficulty_stages", []).duplicate(true)
	if idx < 0 or idx >= stages.size():
		return
	var s: Dictionary = stages[idx].duplicate(true)
	s[field] = value
	stages[idx] = s
	_sort_stages(stages)
	_cfg["difficulty_stages"] = stages
	_updating_stages_ui = true
	_rebuild_stage_rows()
	_updating_stages_ui = false
	_refresh_save_gate()


func _on_stage_row_delete(idx: int) -> void:
	_selected_stage_idx = idx
	_delete_stage_at(idx)


func _sort_stages(stages: Array) -> void:
	stages.sort_custom(func(a, b): return float(a.get("time", 0)) < float(b.get("time", 0)))


func _select_stage_matching(time_s: float, cap: int) -> void:
	var stages: Array = _cfg.get("difficulty_stages", [])
	for i in stages.size():
		var s: Dictionary = stages[i]
		if absf(float(s.get("time", 0)) - time_s) < 0.01 and int(s.get("rate_cap", 0)) == cap:
			_selected_stage_idx = i
			return


func _on_stage_add() -> void:
	## Phaser addStage: lastTime+10, rateCap 20.
	var stages: Array = _cfg.get("difficulty_stages", []).duplicate(true)
	var last_time := 0.0
	if not stages.is_empty():
		var last: Dictionary = stages[stages.size() - 1]
		last_time = float(last.get("time", 0))
	stages.append({"time": last_time + 10.0, "rate_cap": 20})
	_sort_stages(stages)
	_cfg["difficulty_stages"] = stages
	_refresh_stages_list()
	_select_stage_matching(last_time + 10.0, 20)
	_refresh_save_gate()
	SfxManager.play_ui_click()


func _delete_stage_at(i: int) -> void:
	var stages: Array = _cfg.get("difficulty_stages", []).duplicate(true)
	if i < 0 or i >= stages.size():
		return
	if stages.size() <= 1:
		_status.text = "Need at least one stage"
		return
	stages.remove_at(i)
	_cfg["difficulty_stages"] = stages
	_refresh_stages_list()
	_selected_stage_idx = mini(i, stages.size() - 1)
	_refresh_save_gate()
	SfxManager.play_ui_click()


func _on_stage_delete() -> void:
	_delete_stage_at(_selected_stage_idx)


func _collect_cfg() -> Dictionary:
	var out := _cfg.duplicate(true)
	out["clear_score"] = int(_clear_spin.value)
	out["star_thresholds"] = {
		"bronze": float(_bronze.value),
		"silver": float(_silver.value),
		"gold": float(_gold.value),
	}
	out["endless_ramp_start"] = float(_ramp_start.value)
	out["endless_ramp_rate"] = float(_ramp_rate.value)
	return out


func _on_save() -> void:
	if _current_id == "":
		return
	if not _has_unsaved_changes():
		return
	var save := get_node_or_null("/root/SaveManager")
	if save == null:
		return
	save.call("set_level_config", _current_id, _collect_cfg())
	_capture_baseline()
	_status.text = str(LanguageManager.t("editor.saved"))
	SfxManager.play_power_up()


func _on_reset() -> void:
	## Phaser: confirm("Reset to DEFAULT settings?")
	if _current_id == "":
		return
	SfxManager.play_ui_click()
	_show_reset_confirm()


func _show_reset_confirm() -> void:
	var existing := get_node_or_null("ResetConfirm")
	if existing:
		existing.queue_free()
	var dlg := ConfirmationModal.new()
	dlg.name = "ResetConfirm"
	dlg.process_mode = Node.PROCESS_MODE_ALWAYS
	dlg.configure(
		str(LanguageManager.t("editor.reset_title")),
		str(LanguageManager.t("editor.reset_msg")),
		str(LanguageManager.t("editor.reset_confirm")),
		str(LanguageManager.t("settings.cancel")),
		true
	)
	add_child(dlg)
	dlg.confirmed.connect(_do_reset)
	dlg.popup_centered()


func _do_reset() -> void:
	if _current_id == "":
		return
	var save := get_node_or_null("/root/SaveManager")
	if save and save.has_method("clear_level_config"):
		save.call("clear_level_config", _current_id)
	_cfg = LevelConfig.defaults()
	_populate_fields()
	_capture_baseline()
	_status.text = str(LanguageManager.t("editor.reset_done"))
	SfxManager.play_ui_click()


func _on_export() -> void:
	## Phaser EXPORT JSON — write level-config-{id}.json under user://.
	if _current_id == "":
		return
	SfxManager.play_ui_click()
	var payload := _collect_cfg()
	payload["trackId"] = _current_id
	var json := JSON.stringify(payload, "\t")
	var path := "user://level-config-%s.json" % _current_id
	var f := FileAccess.open(path, FileAccess.WRITE)
	if f == null:
		_status.text = "Export failed"
		return
	f.store_string(json)
	f.close()
	_last_export_path = path
	_status.text = str(LanguageManager.t("editor.exported")) % path


func export_for_test() -> String:
	_on_export()
	return _last_export_path


func _on_back() -> void:
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")


func apply_clear_score_for_test(score: int) -> void:
	_clear_spin.step = 1.0
	_clear_spin.value = float(score)
	_cfg["clear_score"] = int(score)
	_refresh_save_gate()


func get_clear_score_for_test() -> int:
	return int(_clear_spin.value)


func save_for_test() -> void:
	_on_save()


func current_track_id() -> String:
	return _current_id


func get_add_stage_text() -> String:
	return _btn_add_stage.text if _btn_add_stage else ""


func get_delete_stage_text() -> String:
	return _btn_del_stage.text if _btn_del_stage else ""


func get_stage_count() -> int:
	var stages: Array = _cfg.get("difficulty_stages", [])
	return stages.size()


func get_stage_time_at(idx: int) -> float:
	var stages: Array = _cfg.get("difficulty_stages", [])
	if idx < 0 or idx >= stages.size():
		return -1.0
	return float(stages[idx].get("time", 0))


func get_stage_cap_at(idx: int) -> int:
	var stages: Array = _cfg.get("difficulty_stages", [])
	if idx < 0 or idx >= stages.size():
		return -1
	return int(stages[idx].get("rate_cap", 0))


func add_stage_for_test() -> void:
	_on_stage_add()


func delete_selected_stage_for_test() -> void:
	_on_stage_delete()


func select_stage_for_test(idx: int) -> void:
	var stages: Array = _cfg.get("difficulty_stages", [])
	if idx < 0 or idx >= stages.size():
		return
	_selected_stage_idx = idx


func has_inline_stages() -> bool:
	return _stages_panel != null and is_instance_valid(_stages_panel)


func is_stages_list_hidden() -> bool:
	var list := _find_in_editor("StagesList") as Control
	return list == null or not list.visible


func is_stage_edit_hidden() -> bool:
	var edit := _find_in_editor("StageEdit") as Control
	return edit == null or not edit.visible


func get_stage_header_action() -> String:
	return _stage_hdr_action.text if _stage_hdr_action else ""


func get_stages_header_text() -> String:
	var lbl := _find_in_editor("StagesLabel") as Label
	return lbl.text if lbl else ""


func get_inline_stage_row_count() -> int:
	return _stage_rows.size()


func set_stage_field_for_test(idx: int, field: String, value: Variant) -> void:
	_update_stage_field(idx, field, value)


func has_tracks_sidebar() -> bool:
	return _tracks_sidebar != null and is_instance_valid(_tracks_sidebar) and _tracks_sidebar.visible


func get_tracks_sidebar_title() -> String:
	return _tracks_header.text if _tracks_header else ""


func get_sidebar_track_count() -> int:
	return _track_btns.size()


func get_sidebar_track_title_at(idx: int) -> String:
	if idx < 0 or idx >= _tracks.size():
		return ""
	return str(_tracks[idx].get("title", ""))


func get_sidebar_track_border_color(idx: int) -> Color:
	if idx < 0 or idx >= _track_btns.size():
		return Color(0, 0, 0, 0)
	var row: Control = _track_btns[idx]
	if not is_instance_valid(row) or not (row is PanelContainer):
		return Color(0, 0, 0, 0)
	var st := (row as PanelContainer).get_theme_stylebox("panel") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func is_track_hovered(idx: int) -> bool:
	if idx < 0 or idx >= _track_btns.size():
		return false
	var row: Control = _track_btns[idx]
	return is_instance_valid(row) and bool(row.get_meta("track_hovered", false))


func hover_track_for_test(idx: int = -1) -> void:
	## Hover an unselected track row (Phaser hover:border-gray-600).
	var target := idx
	if target < 0:
		target = 1 if _current_idx == 0 else 0
	if target < 0 or target >= _track_btns.size() or target == _current_idx:
		return
	_on_track_row_entered(target)


func is_track_row_hidden() -> bool:
	var row := _find_in_editor("TrackRow") as Control
	return row == null or not row.visible


func has_unsaved_changes_for_test() -> bool:
	return _has_unsaved_changes()


func select_track_for_test(idx: int) -> void:
	_request_select_track(idx)


func select_track_by_id_for_test(track_id: String) -> bool:
	for i in _tracks.size():
		if str(_tracks[i].get("id", "")) == track_id:
			_request_select_track(i)
			return true
	return false


func confirm_discard_for_test() -> bool:
	var dlg := get_node_or_null("DiscardConfirm") as ConfirmationModal
	if dlg == null:
		return false
	dlg.select_confirm_for_test()
	dlg.activate_selection_for_test()
	return true


func cancel_discard_for_test() -> bool:
	var dlg := get_node_or_null("DiscardConfirm") as ConfirmationModal
	if dlg == null:
		return false
	dlg.select_cancel_for_test()
	dlg.activate_selection_for_test()
	return true


func has_discard_confirm() -> bool:
	var dlg := get_node_or_null("DiscardConfirm")
	return dlg != null and is_instance_valid(dlg) and (dlg as CanvasItem).visible


func get_death_mode_title() -> String:
	return _death_title.text if _death_title else ""


func get_death_mode_help() -> String:
	return _death_help.text if _death_help else ""


func get_endless_start_label() -> String:
	return _ramp_start_lbl.text if _ramp_start_lbl else ""


func get_endless_rate_label() -> String:
	return _ramp_rate_lbl.text if _ramp_rate_lbl else ""


func has_death_mode_panel() -> bool:
	return _death_panel != null and is_instance_valid(_death_panel)


func is_save_enabled() -> bool:
	return _btn_save != null and not _btn_save.disabled


func has_reset_confirm() -> bool:
	var dlg := get_node_or_null("ResetConfirm")
	return dlg != null and is_instance_valid(dlg) and (dlg as CanvasItem).visible


func confirm_reset_for_test() -> bool:
	var dlg := get_node_or_null("ResetConfirm") as ConfirmationModal
	if dlg == null:
		return false
	dlg.select_confirm_for_test()
	dlg.activate_selection_for_test()
	return true


func cancel_reset_for_test() -> bool:
	var dlg := get_node_or_null("ResetConfirm") as ConfirmationModal
	if dlg == null:
		return false
	dlg.select_cancel_for_test()
	dlg.activate_selection_for_test()
	return true


func request_reset_for_test() -> void:
	_on_reset()
