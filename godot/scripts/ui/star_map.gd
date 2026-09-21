extends Control
## Star-map upgrade UI driven by StarMapCatalog.
## World canvas supports pan (drag / middle-mouse) and wheel zoom; edges follow `req`.


const WORLD_SIZE := Vector2(2200, 1500)
## Phaser StarMap node disc: w-16 h-16 rounded-full (icon-only).
const NODE_SIZE := Vector2(64, 64)
const NODE_RADIUS := 32
const ZOOM_MIN := 0.45
const ZOOM_MAX := 2.25
const _EdgesScript = preload("res://scripts/ui/star_map_edges.gd")


@onready var title: Label = $Top/Title
@onready var currency_label: Label = $Top/Currency
@onready var back_btn: Button = $Top/BackBtn
@onready var map_area: Control = $MapArea
@onready var info: Label = $Info

var _tutorial: TutorialOverlay
var _node_btns: Dictionary = {} # id -> Button
var _pulse_btn: Button
var _pulse_t := 0.0
var _selected_node_id := ""
var _focus_glow: Panel
var _confirm_layer: CanvasLayer
var _confirm_title: Label
var _confirm_body: Label
var _confirm_desc: Label
var _confirm_cost: Label
var _confirm_pending: Dictionary = {}
var _confirm_open := false
## Phaser modalSelection: default CONFIRM (true) vs CANCEL (false).
var _confirm_sel_confirm := true
var _confirm_cancel_btn: Button
var _confirm_ok_btn: Button
var _confirm_footer: Label
const CONFIRM_FOOTER_HINT := "[A/D] SELECT  [J] CONFIRM"

var _world: Control
var _edges: Control
var _zoom := 1.0
var _panning := false
var _did_pan := false
var _edge_count := 0
var _preserve_camera := false

var _data_panel: PanelContainer
var _data_label: Label
var _blue_row: HBoxContainer
var _blue_count: Label
var _yellow_row: HBoxContainer
var _yellow_count: Label
var _red_row: HBoxContainer
var _red_count: Label

## Phaser StarMap isEditing chrome (PLAY / EDITING MODE + design overlays).
var _is_editing := false
var _mode_btn: Button
var _save_json_btn: Button
var _enable_design_btn: Button
var _exit_design_btn: Button
var _save_config_btn: Button
var _design_banner: Label
var _map_frame: Panel
var _last_export_path := ""
## Mutable edge list for design-mode link/unlink (Phaser localEdges).
var _local_edges: Array = []
## Phaser localNodes.x/y (raw design coords); mutated by drag.
var _local_raw: Dictionary = {} # id -> Vector2
## Phaser node.prerequisites: key "from|to" -> reqLevel (0..10).
var _local_prereqs: Dictionary = {}
var _prereq_badges: Array = [] # Button
var _drag_node_id := ""
var _did_node_drag := false
var _moving_hud: Label
var _moving_hud_panel: PanelContainer
var _design_cursor: Control
var _design_ring: Panel
var _design_ring_spin := 0.0
var _inspector: PanelContainer
var _inspector_node_lbl: Label
var _inspector_max_lbl: Label
var _inspector_hint_lbl: Label
var _inspector_cost_lbl: Label
## Phaser EDIT NODE modal (design double-click).
var _local_edits: Dictionary = {} # id -> {cost, currency, levelCosts}
var _edit_layer: CanvasLayer
var _edit_open := false
var _edit_node_id := ""
var _edit_level := 0
var _edit_title: Label
var _edit_cost_spin: SpinBox
var _edit_level_row: HBoxContainer
var _edit_level_hint: Label
var _edit_cur_blue: Button
var _edit_cur_yellow: Button
var _edit_cur_red: Button
var _edit_cancel_btn: Button
var _edit_save_btn: Button
var _edit_currency := "blue"
var _dbl_click_id := ""
var _dbl_click_msec := 0
## Phaser StarMap bottom-right zoom chrome (+/− + [R]/[E] hints).
var _zoom_chrome: HBoxContainer
var _zoom_in_btn: Button
var _zoom_out_btn: Button
var _zoom_hint_in: Label
var _zoom_hint_out: Label
## Phaser play-mode node hover card (title/desc/MAXED|Cost/Lv).
var _node_tip: PanelContainer
var _tip_title: Label
var _tip_desc: Label
var _tip_cost: Label
var _tip_level: Label
var _tip_node_id := ""


func _ready() -> void:
	title.text = LanguageManager.t("starmap.title")
	_style_title_chrome()
	back_btn.text = LanguageManager.t("starmap.close")
	_style_close_link_btn()
	info.text = LanguageManager.t("starmap.hint")
	if currency_label:
		currency_label.visible = false
	map_area.clip_contents = true
	map_area.mouse_filter = Control.MOUSE_FILTER_STOP
	map_area.gui_input.connect(_on_map_gui_input)
	if not LanguageManager.language_changed.is_connected(_on_language_changed):
		LanguageManager.language_changed.connect(_on_language_changed)
	_tutorial = TutorialOverlay.new()
	add_child(_tutorial)
	_tutorial.dismissed.connect(_on_tutorial_dismissed)
	_build_confirm_modal()
	_build_edit_node_modal()
	_build_data_panel()
	_build_editing_chrome()
	_build_zoom_chrome()
	_build_node_tip()
	_ensure_local_edges()
	_ensure_local_raw()
	_refresh_currency()
	await _build_nodes()
	_maybe_show_tutorials()


func _on_language_changed(_lang: String) -> void:
	title.text = LanguageManager.t("starmap.title")
	back_btn.text = LanguageManager.t("starmap.close")
	info.text = LanguageManager.t("starmap.hint")
	_refresh_zoom_chrome_labels()
	_refresh_currency()
	_refresh_confirm_chrome()
	await _build_nodes()


func _style_title_chrome() -> void:
	## Phaser StarMap: text-4xl font-bold text-cyan-400 font-mono.
	if title == null:
		return
	title.add_theme_font_size_override("font_size", 36)
	title.add_theme_color_override("font_color", Color(0.133, 0.827, 0.933, 1)) # #22d3ee


func get_title_text() -> String:
	return title.text if title else ""


func get_title_font_size() -> int:
	return title.get_theme_font_size("font_size") if title else 0


func _style_close_link_btn() -> void:
	## Phaser StarMap CLOSE LINK: bg-red-600 hover:bg-red-500.
	if back_btn == null:
		return
	var st := StyleBoxFlat.new()
	st.bg_color = Color(0.863, 0.149, 0.149) # red-600 #dc2626
	st.set_border_width_all(0)
	st.set_corner_radius_all(6)
	st.content_margin_left = 14
	st.content_margin_right = 14
	st.content_margin_top = 8
	st.content_margin_bottom = 8
	back_btn.add_theme_stylebox_override("normal", st)
	var hot := st.duplicate() as StyleBoxFlat
	hot.bg_color = Color(0.937, 0.267, 0.267) # red-500 #ef4444
	back_btn.add_theme_stylebox_override("hover", hot)
	back_btn.add_theme_stylebox_override("pressed", hot)
	back_btn.add_theme_stylebox_override("focus", hot)
	back_btn.add_theme_color_override("font_color", Color(1, 1, 1))
	back_btn.add_theme_color_override("font_hover_color", Color(1, 1, 1))
	if not back_btn.has_meta("close_link_hover_sfx"):
		back_btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
		back_btn.set_meta("close_link_hover_sfx", true)
	# Move to bottom-center area under map (Phaser places CLOSE LINK under the canvas).
	var parent := back_btn.get_parent()
	if parent and parent.name == "Top":
		parent.remove_child(back_btn)
		add_child(back_btn)
		back_btn.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
		back_btn.offset_left = -70.0
		back_btn.offset_right = 70.0
		back_btn.offset_top = -72.0
		back_btn.offset_bottom = -36.0


func get_close_link_bg_color(hot: bool = false) -> Color:
	if back_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := back_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func hover_close_link_for_test() -> void:
	if back_btn == null:
		return
	var hot := back_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		back_btn.add_theme_stylebox_override("normal", hot.duplicate())
	back_btn.set_meta("close_link_hovered", true)


func is_close_link_hovered() -> bool:
	return back_btn != null and bool(back_btn.get_meta("close_link_hovered", false))


func _build_data_panel() -> void:
	## Phaser StarMap bottom-right DATA resources panel.
	if _data_panel != null:
		return
	_data_panel = PanelContainer.new()
	_data_panel.name = "DataPanel"
	_data_panel.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	_data_panel.offset_left = -320.0
	_data_panel.offset_right = -24.0
	_data_panel.offset_top = -88.0
	_data_panel.offset_bottom = -24.0
	var shell := StyleBoxFlat.new()
	shell.bg_color = Color(0.07, 0.08, 0.11, 0.95)
	shell.border_color = Color(0.1, 0.75, 0.85, 0.55)
	shell.set_border_width_all(1)
	shell.set_corner_radius_all(6)
	shell.content_margin_left = 14
	shell.content_margin_right = 14
	shell.content_margin_top = 10
	shell.content_margin_bottom = 10
	shell.shadow_color = Color(0.1, 0.7, 0.85, 0.28)
	shell.shadow_size = 12
	_data_panel.add_theme_stylebox_override("panel", shell)
	add_child(_data_panel)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 16)
	_data_panel.add_child(row)

	_data_label = Label.new()
	_data_label.name = "DataTitle"
	## Phaser StarMap: text-lg font-bold font-mono tracking-widest white.
	_data_label.add_theme_font_size_override("font_size", 18)
	_data_label.add_theme_color_override("font_color", Color(1, 1, 1))
	row.add_child(_data_label)

	_blue_row = _make_resource_row("BlueRow", Color(0.35, 0.65, 1.0), "▲")
	_blue_count = _blue_row.get_node("Count") as Label
	row.add_child(_blue_row)

	_yellow_row = _make_resource_row("YellowRow", Color(0.95, 0.8, 0.2), "■")
	_yellow_count = _yellow_row.get_node("Count") as Label
	row.add_child(_yellow_row)

	_red_row = _make_resource_row("RedRow", Color(0.95, 0.35, 0.35), "⬢")
	_red_count = _red_row.get_node("Count") as Label
	row.add_child(_red_row)


func _make_resource_row(node_name: String, color: Color, glyph: String) -> HBoxContainer:
	var box := HBoxContainer.new()
	box.name = node_name
	box.add_theme_constant_override("separation", 6)
	var count := Label.new()
	count.name = "Count"
	## Phaser resource counts: text-xl font-mono.
	count.add_theme_font_size_override("font_size", 20)
	count.add_theme_color_override("font_color", color)
	box.add_child(count)
	var icon := Label.new()
	icon.name = "Icon"
	icon.text = glyph
	icon.add_theme_font_size_override("font_size", 16)
	icon.add_theme_color_override("font_color", color)
	box.add_child(icon)
	return box


func get_data_label_text() -> String:
	return _data_label.text if _data_label else ""


func get_data_label_font_size() -> int:
	return _data_label.get_theme_font_size("font_size") if _data_label else 0


func get_data_count_font_size() -> int:
	return _blue_count.get_theme_font_size("font_size") if _blue_count else 0


func get_data_blue() -> int:
	return int(_blue_count.text) if _blue_count else 0


func get_data_yellow_visible() -> bool:
	return _yellow_row != null and _yellow_row.visible


func get_data_red_visible() -> bool:
	return _red_row != null and _red_row.visible


func get_close_link_text() -> String:
	return back_btn.text if back_btn else ""


func is_data_panel_present() -> bool:
	return _data_panel != null and _data_panel.visible


func _build_zoom_chrome() -> void:
	## Phaser StarMap: absolute bottom-right [R]/[E] hints + − / + buttons.
	if _zoom_chrome != null or map_area == null:
		return
	_zoom_chrome = HBoxContainer.new()
	_zoom_chrome.name = "ZoomChrome"
	_zoom_chrome.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	_zoom_chrome.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	_zoom_chrome.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_zoom_chrome.offset_left = -168.0
	_zoom_chrome.offset_right = -12.0
	_zoom_chrome.offset_top = -52.0
	_zoom_chrome.offset_bottom = -12.0
	_zoom_chrome.add_theme_constant_override("separation", 8)
	_zoom_chrome.mouse_filter = Control.MOUSE_FILTER_STOP
	map_area.add_child(_zoom_chrome)
	_zoom_chrome.z_index = 20

	var hints := VBoxContainer.new()
	hints.name = "ZoomHints"
	hints.add_theme_constant_override("separation", 0)
	hints.alignment = BoxContainer.ALIGNMENT_CENTER
	_zoom_chrome.add_child(hints)

	_zoom_hint_in = Label.new()
	_zoom_hint_in.name = "ZoomHintIn"
	_zoom_hint_in.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_zoom_hint_in.add_theme_font_size_override("font_size", 10)
	_zoom_hint_in.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	hints.add_child(_zoom_hint_in)

	_zoom_hint_out = Label.new()
	_zoom_hint_out.name = "ZoomHintOut"
	_zoom_hint_out.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_zoom_hint_out.add_theme_font_size_override("font_size", 10)
	_zoom_hint_out.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	hints.add_child(_zoom_hint_out)

	_zoom_out_btn = _make_zoom_btn("ZoomOutBtn", "-")
	_zoom_out_btn.pressed.connect(_on_zoom_out_pressed)
	_zoom_chrome.add_child(_zoom_out_btn)

	_zoom_in_btn = _make_zoom_btn("ZoomInBtn", "+")
	_zoom_in_btn.pressed.connect(_on_zoom_in_pressed)
	_zoom_chrome.add_child(_zoom_in_btn)

	_refresh_zoom_chrome_labels()


func _make_zoom_btn(node_name: String, glyph: String) -> Button:
	var btn := Button.new()
	btn.name = node_name
	btn.text = glyph
	btn.focus_mode = Control.FOCUS_NONE
	btn.custom_minimum_size = Vector2(32, 32)
	btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	var st := StyleBoxFlat.new()
	## Phaser: bg-gray-800 border-gray-600 hover:bg-gray-700 active:bg-gray-600.
	st.bg_color = Color(0.122, 0.161, 0.216) # gray-800 #1f2937
	st.border_color = Color(0.294, 0.333, 0.388) # gray-600
	st.set_border_width_all(1)
	st.set_corner_radius_all(4)
	btn.add_theme_stylebox_override("normal", st)
	var hover := st.duplicate() as StyleBoxFlat
	hover.bg_color = Color(0.216, 0.255, 0.318) # gray-700 #374151
	btn.add_theme_stylebox_override("hover", hover)
	var pressed := st.duplicate() as StyleBoxFlat
	pressed.bg_color = Color(0.294, 0.333, 0.388) # gray-600
	btn.add_theme_stylebox_override("pressed", pressed)
	btn.add_theme_stylebox_override("focus", hover)
	btn.add_theme_color_override("font_color", Color(0.92, 0.94, 0.96))
	btn.add_theme_font_size_override("font_size", 16)
	return btn


func get_save_json_bg_color(hot: bool = false) -> Color:
	if _save_json_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _save_json_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func hover_save_json_for_test() -> void:
	if _save_json_btn == null:
		return
	var hot := _save_json_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_save_json_btn.add_theme_stylebox_override("normal", hot.duplicate())
	_save_json_btn.set_meta("save_json_hovered", true)


func get_zoom_btn_bg_color(which: String = "in", hot: bool = false) -> Color:
	var btn := _zoom_in_btn if which == "in" else _zoom_out_btn
	if btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func hover_zoom_btn_for_test(which: String = "in") -> void:
	var btn := _zoom_in_btn if which == "in" else _zoom_out_btn
	if btn == null:
		return
	var hot := btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		btn.add_theme_stylebox_override("normal", hot.duplicate())
	btn.set_meta("zoom_hovered", true)


func _refresh_zoom_chrome_labels() -> void:
	if _zoom_hint_in:
		_zoom_hint_in.text = str(LanguageManager.t("starmap.zoom_in_hint"))
	if _zoom_hint_out:
		_zoom_hint_out.text = str(LanguageManager.t("starmap.zoom_out_hint"))


func _on_zoom_in_pressed() -> void:
	SfxManager.play_ui_click()
	zoom_step(0.1)


func _on_zoom_out_pressed() -> void:
	SfxManager.play_ui_click()
	zoom_step(-0.1)


func zoom_step(delta: float) -> void:
	## Phaser handleZoomIn/Out: ±0.1 clamped ~0.5..2.0 (Godot keeps existing min/max).
	if map_area == null:
		return
	var old := _zoom
	var target := clampf(old + delta, maxf(ZOOM_MIN, 0.5), minf(ZOOM_MAX, 2.0))
	if is_equal_approx(target, old) or old <= 0.001:
		return
	_zoom_at(map_area.size * 0.5, target / old)


func has_zoom_chrome() -> bool:
	return _zoom_chrome != null and is_instance_valid(_zoom_chrome) and _zoom_chrome.visible


func get_zoom_in_hint_text() -> String:
	return _zoom_hint_in.text if _zoom_hint_in else ""


func get_zoom_out_hint_text() -> String:
	return _zoom_hint_out.text if _zoom_hint_out else ""


func get_zoom_in_btn_text() -> String:
	return _zoom_in_btn.text if _zoom_in_btn else ""


func get_zoom_out_btn_text() -> String:
	return _zoom_out_btn.text if _zoom_out_btn else ""


func _build_node_tip() -> void:
	## Phaser StarMap hover card under focused/hovered node (play mode only).
	if _node_tip != null and is_instance_valid(_node_tip):
		return
	_node_tip = PanelContainer.new()
	_node_tip.name = "NodeTip"
	_node_tip.visible = false
	_node_tip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_node_tip.z_index = 40
	_node_tip.custom_minimum_size = Vector2(224, 0)
	var shell := StyleBoxFlat.new()
	shell.bg_color = Color(0.0, 0.0, 0.0, 0.92)
	shell.border_color = Color(0.22, 0.24, 0.28)
	shell.set_border_width_all(1)
	shell.set_corner_radius_all(4)
	shell.content_margin_left = 12
	shell.content_margin_right = 12
	shell.content_margin_top = 10
	shell.content_margin_bottom = 10
	_node_tip.add_theme_stylebox_override("panel", shell)
	add_child(_node_tip)

	var v := VBoxContainer.new()
	v.name = "TipVBox"
	v.add_theme_constant_override("separation", 6)
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_node_tip.add_child(v)

	_tip_title = Label.new()
	_tip_title.name = "TipTitle"
	_tip_title.add_theme_font_size_override("font_size", 13)
	_tip_title.add_theme_color_override("font_color", Color(0.4, 0.9, 1.0))
	_tip_title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_tip_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(_tip_title)

	_tip_desc = Label.new()
	_tip_desc.name = "TipDesc"
	_tip_desc.add_theme_font_size_override("font_size", 11)
	_tip_desc.add_theme_color_override("font_color", Color(0.72, 0.74, 0.78))
	_tip_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_tip_desc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(_tip_desc)

	var rule := ColorRect.new()
	rule.name = "TipRule"
	rule.custom_minimum_size = Vector2(0, 1)
	rule.color = Color(0.22, 0.24, 0.28)
	rule.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rule.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(rule)

	var meta := HBoxContainer.new()
	meta.name = "TipMeta"
	meta.add_theme_constant_override("separation", 8)
	meta.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.add_child(meta)

	_tip_cost = Label.new()
	_tip_cost.name = "TipCost"
	_tip_cost.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_tip_cost.add_theme_font_size_override("font_size", 11)
	_tip_cost.mouse_filter = Control.MOUSE_FILTER_IGNORE
	meta.add_child(_tip_cost)

	_tip_level = Label.new()
	_tip_level.name = "TipLevel"
	_tip_level.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_tip_level.add_theme_font_size_override("font_size", 11)
	_tip_level.add_theme_color_override("font_color", Color(0.55, 0.58, 0.62))
	_tip_level.mouse_filter = Control.MOUSE_FILTER_IGNORE
	meta.add_child(_tip_level)


func has_node_tip() -> bool:
	return _node_tip != null and is_instance_valid(_node_tip)


func is_node_tip_visible() -> bool:
	return has_node_tip() and _node_tip.visible


func get_node_tip_title() -> String:
	return _tip_title.text if _tip_title else ""


func get_node_tip_cost_text() -> String:
	return _tip_cost.text if _tip_cost else ""


func get_node_tip_level_text() -> String:
	return _tip_level.text if _tip_level else ""


func get_node_tip_node_id() -> String:
	return _tip_node_id


func show_node_tip_for_test(node_id: String) -> bool:
	for n in StarMapCatalog.nodes():
		if str(n.get("id", "")) == node_id:
			_show_node_tip(n)
			return true
	return false


func hide_node_tip_for_test() -> void:
	_hide_node_tip()


func _show_node_tip(n: Dictionary) -> void:
	if _node_tip == null or _is_editing:
		_hide_node_tip()
		return
	var id := str(n.get("id", ""))
	if id == "" or not _node_btns.has(id):
		_hide_node_tip()
		return
	var eff := _effective_node(n)
	_tip_node_id = id
	_tip_title.text = _node_title(eff)
	_tip_desc.text = _node_desc(eff)
	var lvl := SaveManager.get_node_level(id)
	var max_lv := int(eff.get("max", 1))
	_tip_level.text = "Lv %d/%d" % [lvl, max_lv]
	var is_maxed := lvl >= max_lv
	if is_maxed:
		_tip_cost.text = str(LanguageManager.t("starmap.maxed"))
		_tip_cost.add_theme_color_override("font_color", Color(0.3, 0.9, 0.45))
	else:
		var cost := _next_cost(eff, lvl)
		var cur := str(eff.get("currency", "blue"))
		_tip_cost.text = "%s %d %s" % [LanguageManager.t("starmap.cost_label"), cost, _currency_glyph(cur)]
		var afford := int(SaveManager.currency.get(cur, 0)) >= cost
		_tip_cost.add_theme_color_override("font_color", Color(0.95, 0.8, 0.2) if afford else Color(0.95, 0.35, 0.35))
	_node_tip.visible = true
	_reposition_node_tip()


func _currency_glyph(cur: String) -> String:
	## Phaser Lucide Triangle / Square / Pentagon shapes as compact glyphs.
	match cur:
		"blue":
			return "▲"
		"yellow":
			return "■"
		"red":
			return "⬢"
		_:
			return "Data"


func _hide_node_tip() -> void:
	_tip_node_id = ""
	if _node_tip:
		_node_tip.visible = false


func _reposition_node_tip() -> void:
	if _node_tip == null or not _node_tip.visible or _tip_node_id == "":
		return
	if not _node_btns.has(_tip_node_id) or _world == null or map_area == null:
		return
	var btn: Button = _node_btns[_tip_node_id] as Button
	if btn == null:
		return
	# World → map_area local → star_map local.
	var below := NODE_SIZE.y + 8.0
	var dots := btn.get_node_or_null("LevelDots") as Control
	if dots != null and dots.visible:
		below = maxf(below, dots.position.y + dots.size.y + 6.0)
	var world_pt := btn.position + Vector2(NODE_SIZE.x * 0.5, below)
	var map_pt := _world.position + world_pt * _zoom
	var tip_sz := _node_tip.get_combined_minimum_size()
	if tip_sz.x < 8.0:
		tip_sz = Vector2(224, 90)
	var local := map_area.position + map_pt - Vector2(tip_sz.x * 0.5, 0.0)
	# Clamp inside map_area bounds (approx).
	var area_rect := Rect2(map_area.position, map_area.size)
	local.x = clampf(local.x, area_rect.position.x + 8.0, area_rect.end.x - tip_sz.x - 8.0)
	local.y = clampf(local.y, area_rect.position.y + 8.0, area_rect.end.y - tip_sz.y - 8.0)
	_node_tip.position = local
	_node_tip.size = tip_sz


func is_editing() -> bool:
	return _is_editing


func get_mode_toggle_text() -> String:
	return _mode_btn.text if _mode_btn else ""


func get_design_banner_text() -> String:
	return _design_banner.text if _design_banner else ""


func is_design_banner_visible() -> bool:
	return _design_banner != null and _design_banner.visible


func is_enable_design_visible() -> bool:
	return _enable_design_btn != null and _enable_design_btn.visible


func get_enable_design_bg_color(hot: bool = false) -> Color:
	if _enable_design_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _enable_design_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func hover_enable_design_for_test() -> void:
	## Force yellow-500 hover chrome for smoke/capture.
	if _enable_design_btn == null:
		return
	var hot := _enable_design_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_enable_design_btn.add_theme_stylebox_override("normal", hot.duplicate())
	_enable_design_btn.set_meta("design_hovered", true)


func is_enable_design_hovered() -> bool:
	return _enable_design_btn != null and bool(_enable_design_btn.get_meta("design_hovered", false))


func is_exit_design_visible() -> bool:
	return _exit_design_btn != null and _exit_design_btn.visible


func is_save_config_visible() -> bool:
	return _save_config_btn != null and _save_config_btn.visible


func get_exit_design_bg_color(hot: bool = false) -> Color:
	if _exit_design_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _exit_design_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_save_config_bg_color(hot: bool = false) -> Color:
	if _save_config_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _save_config_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_save_config_text() -> String:
	return _save_config_btn.text if _save_config_btn else ""


func hover_exit_design_for_test() -> void:
	if _exit_design_btn == null:
		return
	var hot := _exit_design_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_exit_design_btn.add_theme_stylebox_override("normal", hot.duplicate())
	_exit_design_btn.set_meta("exit_hovered", true)


func hover_save_config_for_test() -> void:
	if _save_config_btn == null:
		return
	var hot := _save_config_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_save_config_btn.add_theme_stylebox_override("normal", hot.duplicate())
	_save_config_btn.set_meta("save_hovered", true)


func is_save_json_visible() -> bool:
	return _save_json_btn != null and _save_json_btn.visible


func get_map_frame_border_color() -> Color:
	if _map_frame == null:
		return Color.BLACK
	var st := _map_frame.get_theme_stylebox("panel") as StyleBoxFlat
	return st.border_color if st else Color.BLACK


func get_last_export_path() -> String:
	return _last_export_path


func get_local_edge_count() -> int:
	_ensure_local_edges()
	return _local_edges.size()


func has_local_edge(from_id: String, to_id: String) -> bool:
	_ensure_local_edges()
	for e in _local_edges:
		var a := str(e.get("from", ""))
		var b := str(e.get("to", ""))
		if (a == from_id and b == to_id) or (a == to_id and b == from_id):
			return true
	return false


func is_inspector_visible() -> bool:
	return _inspector != null and _inspector.visible


func get_inspector_node_text() -> String:
	return _inspector_node_lbl.text if _inspector_node_lbl else ""


func get_inspector_max_text() -> String:
	return _inspector_max_lbl.text if _inspector_max_lbl else ""


func get_inspector_cost_text() -> String:
	return _inspector_cost_lbl.text if _inspector_cost_lbl else ""


func get_inspector_hint_text() -> String:
	return _inspector_hint_lbl.text if _inspector_hint_lbl else ""


func select_edit_level_for_test(idx: int) -> void:
	_select_edit_level(idx)


func get_edit_level() -> int:
	return _edit_level


func get_edit_level_hint() -> String:
	return _edit_level_hint.text if _edit_level_hint else ""


func link_nodes_for_test(from_id: String, to_id: String) -> void:
	## Force-select from then click to for smoke (Phaser link toggle).
	_selected_node_id = from_id
	_apply_focus_chrome(from_id)
	_toggle_or_select_edit_link(to_id)


func get_drag_node_id() -> String:
	return _drag_node_id


func get_local_raw(node_id: String) -> Vector2:
	_ensure_local_raw()
	return _local_raw.get(node_id, Vector2.ZERO)


func drag_node_to_for_test(node_id: String, raw_xy: Vector2) -> void:
	## Place node at snapped Phaser raw coords (design drag).
	_ensure_local_raw()
	_is_editing = true
	_apply_mode_chrome()
	_set_node_raw_pos(node_id, StarMapCatalog.snap_raw(raw_xy))
	_refresh_edge_draw()
	_refresh_moving_hud()


func begin_drag_for_test(node_id: String) -> void:
	_drag_node_id = node_id
	_did_node_drag = false
	_refresh_moving_hud()


func end_drag_for_test() -> void:
	_drag_node_id = ""
	_did_node_drag = false
	_refresh_moving_hud()


func get_moving_hud_text() -> String:
	return _moving_hud.text if _moving_hud else ""


func is_moving_hud_visible() -> bool:
	return _moving_hud != null and _moving_hud.visible


func get_prereq_level(from_id: String, to_id: String) -> int:
	var key := "%s|%s" % [from_id, to_id]
	return int(_local_prereqs.get(key, 0))


func cycle_prereq_for_test(from_id: String, to_id: String) -> int:
	_cycle_prereq(from_id, to_id)
	return get_prereq_level(from_id, to_id)


func count_prereq_badges() -> int:
	var n := 0
	for b in _prereq_badges:
		if b != null and is_instance_valid(b):
			n += 1
	return n


func set_editing_for_test(on: bool) -> void:
	_set_editing(on)


func toggle_editing_for_test() -> void:
	_set_editing(not _is_editing)


func _ensure_local_edges() -> void:
	if not _local_edges.is_empty():
		return
	for e in StarMapCatalog.edges():
		_local_edges.append({"from": str(e.get("from", "")), "to": str(e.get("to", ""))})


func _ensure_local_raw() -> void:
	if not _local_raw.is_empty():
		return
	for n in StarMapCatalog.nodes():
		var id := str(n.get("id", ""))
		_local_raw[id] = Vector2(float(n.get("raw_x", 0)), float(n.get("raw_y", 0)))


func _layout_pos_from_raw(raw: Vector2) -> Vector2:
	var norm := StarMapCatalog.raw_to_norm(raw)
	return Vector2(norm.x * WORLD_SIZE.x - NODE_SIZE.x * 0.5, norm.y * WORLD_SIZE.y - NODE_SIZE.y * 0.5)


func _set_node_raw_pos(node_id: String, raw: Vector2) -> void:
	_local_raw[node_id] = raw
	var btn: Button = _node_btns.get(node_id) as Button
	if btn:
		btn.position = _layout_pos_from_raw(raw)
		if _selected_node_id == node_id and _focus_glow != null and is_instance_valid(_focus_glow):
			_focus_glow.position = btn.position - Vector2(10, 10)


func _build_editing_chrome() -> void:
	## Phaser: PLAY MODE / EDITING MODE header toggle + SAVE JSON + map overlays.
	_mode_btn = Button.new()
	_mode_btn.name = "ModeToggle"
	_mode_btn.focus_mode = Control.FOCUS_NONE
	_mode_btn.custom_minimum_size = Vector2(148, 36)
	_mode_btn.pressed.connect(func(): _set_editing(not _is_editing))
	var top := get_node_or_null("Top") as HBoxContainer
	if top:
		top.add_child(_mode_btn)
	else:
		add_child(_mode_btn)

	_save_json_btn = Button.new()
	_save_json_btn.name = "SaveJsonBtn"
	_save_json_btn.focus_mode = Control.FOCUS_NONE
	_save_json_btn.text = "SAVE JSON"
	_save_json_btn.custom_minimum_size = Vector2(120, 36)
	_save_json_btn.pressed.connect(_export_config_json)
	var sj := StyleBoxFlat.new()
	## Phaser: bg-blue-600 hover:bg-blue-500 border border-blue-400.
	sj.bg_color = Color(0.145, 0.388, 0.922) # blue-600 #2563eb
	sj.border_color = Color(0.376, 0.647, 0.980) # blue-400
	sj.set_border_width_all(1)
	sj.set_corner_radius_all(6)
	sj.content_margin_left = 12
	sj.content_margin_right = 12
	sj.content_margin_top = 6
	sj.content_margin_bottom = 6
	_save_json_btn.add_theme_stylebox_override("normal", sj)
	var sj_h := sj.duplicate() as StyleBoxFlat
	sj_h.bg_color = Color(0.231, 0.510, 0.965) # blue-500 #3b82f6
	_save_json_btn.add_theme_stylebox_override("hover", sj_h)
	_save_json_btn.add_theme_stylebox_override("pressed", sj_h)
	_save_json_btn.add_theme_stylebox_override("focus", sj_h)
	_save_json_btn.add_theme_color_override("font_color", Color.WHITE)
	_save_json_btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	if top:
		top.add_child(_save_json_btn)
	else:
		add_child(_save_json_btn)

	_map_frame = Panel.new()
	_map_frame.name = "MapFrame"
	_map_frame.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_map_frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_map_frame.offset_left = map_area.offset_left
	_map_frame.offset_top = map_area.offset_top
	_map_frame.offset_right = map_area.offset_right
	_map_frame.offset_bottom = map_area.offset_bottom
	add_child(_map_frame)

	_enable_design_btn = Button.new()
	_enable_design_btn.name = "EnableDesignBtn"
	_enable_design_btn.focus_mode = Control.FOCUS_NONE
	_enable_design_btn.text = "ENABLE DESIGN MODE"
	_enable_design_btn.set_anchors_preset(Control.PRESET_TOP_LEFT)
	_enable_design_btn.offset_left = 56.0
	_enable_design_btn.offset_top = 96.0
	_enable_design_btn.offset_right = 240.0
	_enable_design_btn.offset_bottom = 128.0
	var en := StyleBoxFlat.new()
	## Phaser: bg-yellow-600 hover:bg-yellow-500 text-black border-yellow-400.
	en.bg_color = Color(0.792, 0.541, 0.016) # yellow-600 #ca8a04
	en.border_color = Color(0.981, 0.800, 0.082) # yellow-400
	en.set_border_width_all(1)
	en.set_corner_radius_all(6)
	en.content_margin_left = 10
	en.content_margin_right = 10
	en.content_margin_top = 6
	en.content_margin_bottom = 6
	en.shadow_color = Color(0.918, 0.702, 0.031, 0.5)
	en.shadow_size = 8
	_enable_design_btn.add_theme_stylebox_override("normal", en)
	var en_h := en.duplicate() as StyleBoxFlat
	en_h.bg_color = Color(0.918, 0.702, 0.031) # yellow-500 #eab308
	_enable_design_btn.add_theme_stylebox_override("hover", en_h)
	_enable_design_btn.add_theme_stylebox_override("pressed", en_h)
	_enable_design_btn.add_theme_stylebox_override("focus", en_h)
	_enable_design_btn.add_theme_color_override("font_color", Color(0, 0, 0))
	_enable_design_btn.add_theme_color_override("font_hover_color", Color(0, 0, 0))
	_enable_design_btn.add_theme_font_size_override("font_size", 12)
	_enable_design_btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_enable_design_btn.pressed.connect(func(): _set_editing(true))
	add_child(_enable_design_btn)

	_design_banner = Label.new()
	_design_banner.name = "DesignBanner"
	_design_banner.text = "DESIGN MODE ACTIVE"
	_design_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_design_banner.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_design_banner.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_design_banner.offset_left = -140.0
	_design_banner.offset_right = 140.0
	_design_banner.offset_top = 136.0
	_design_banner.offset_bottom = 168.0
	_design_banner.add_theme_font_size_override("font_size", 16)
	_design_banner.add_theme_color_override("font_color", Color.WHITE)
	var ban_bg := Panel.new()
	ban_bg.name = "DesignBannerBg"
	ban_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ban_bg.set_anchors_preset(Control.PRESET_CENTER_TOP)
	ban_bg.offset_left = -150.0
	ban_bg.offset_right = 150.0
	ban_bg.offset_top = 132.0
	ban_bg.offset_bottom = 172.0
	var ban_st := StyleBoxFlat.new()
	ban_st.bg_color = Color(0.85, 0.1, 0.12, 0.92)
	ban_st.border_color = Color.WHITE
	ban_st.set_border_width_all(2)
	ban_st.set_corner_radius_all(6)
	ban_bg.add_theme_stylebox_override("panel", ban_st)
	add_child(ban_bg)
	add_child(_design_banner)
	_design_banner.set_meta("bg", ban_bg)

	_exit_design_btn = Button.new()
	_exit_design_btn.name = "ExitDesignBtn"
	_exit_design_btn.focus_mode = Control.FOCUS_NONE
	_exit_design_btn.text = "EXIT DESIGN"
	_exit_design_btn.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	_exit_design_btn.offset_left = -280.0
	_exit_design_btn.offset_right = -156.0
	_exit_design_btn.offset_top = 96.0
	_exit_design_btn.offset_bottom = 128.0
	var ex := StyleBoxFlat.new()
	## Phaser: bg-red-600 hover:bg-red-500 border-2 border-red-400.
	ex.bg_color = Color(0.863, 0.149, 0.149) # red-600
	ex.border_color = Color(0.973, 0.443, 0.443) # red-400
	ex.set_border_width_all(2)
	ex.set_corner_radius_all(6)
	ex.content_margin_left = 10
	ex.content_margin_right = 10
	ex.content_margin_top = 6
	ex.content_margin_bottom = 6
	ex.shadow_color = Color(0.86, 0.15, 0.15, 0.35)
	ex.shadow_size = 8
	_exit_design_btn.add_theme_stylebox_override("normal", ex)
	var ex_h := ex.duplicate() as StyleBoxFlat
	ex_h.bg_color = Color(0.937, 0.267, 0.267) # red-500
	_exit_design_btn.add_theme_stylebox_override("hover", ex_h)
	_exit_design_btn.add_theme_stylebox_override("pressed", ex_h)
	_exit_design_btn.add_theme_stylebox_override("focus", ex_h)
	_exit_design_btn.add_theme_color_override("font_color", Color.WHITE)
	_exit_design_btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_exit_design_btn.pressed.connect(func(): _set_editing(false))
	add_child(_exit_design_btn)

	_save_config_btn = Button.new()
	_save_config_btn.name = "SaveConfigBtn"
	_save_config_btn.focus_mode = Control.FOCUS_NONE
	_save_config_btn.text = "⚡  SAVE CONFIG"
	_save_config_btn.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	_save_config_btn.offset_left = -148.0
	_save_config_btn.offset_right = -20.0
	_save_config_btn.offset_top = 96.0
	_save_config_btn.offset_bottom = 128.0
	var sc := StyleBoxFlat.new()
	## Phaser: bg-green-600 hover:bg-green-500 border-2 border-green-400 + Zap.
	sc.bg_color = Color(0.086, 0.639, 0.290) # green-600 #16a34a
	sc.border_color = Color(0.290, 0.871, 0.502) # green-400
	sc.set_border_width_all(2)
	sc.set_corner_radius_all(6)
	sc.content_margin_left = 10
	sc.content_margin_right = 10
	sc.content_margin_top = 6
	sc.content_margin_bottom = 6
	sc.shadow_color = Color(0.09, 0.64, 0.29, 0.35)
	sc.shadow_size = 8
	_save_config_btn.add_theme_stylebox_override("normal", sc)
	var sc_h := sc.duplicate() as StyleBoxFlat
	sc_h.bg_color = Color(0.133, 0.773, 0.369) # green-500 #22c55e
	_save_config_btn.add_theme_stylebox_override("hover", sc_h)
	_save_config_btn.add_theme_stylebox_override("pressed", sc_h)
	_save_config_btn.add_theme_stylebox_override("focus", sc_h)
	_save_config_btn.add_theme_color_override("font_color", Color.WHITE)
	_save_config_btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_save_config_btn.pressed.connect(_export_config_json)
	add_child(_save_config_btn)

	_inspector = PanelContainer.new()
	_inspector.name = "Inspector"
	_inspector.visible = false
	_inspector.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	_inspector.offset_left = -300.0
	_inspector.offset_right = -24.0
	_inspector.offset_top = 140.0
	_inspector.offset_bottom = 280.0
	var insp_st := StyleBoxFlat.new()
	insp_st.bg_color = Color(0.07, 0.08, 0.11, 0.96)
	insp_st.border_color = Color(0.92, 0.7, 0.08, 0.55)
	insp_st.set_border_width_all(1)
	insp_st.set_corner_radius_all(8)
	insp_st.content_margin_left = 14
	insp_st.content_margin_right = 14
	insp_st.content_margin_top = 12
	insp_st.content_margin_bottom = 12
	insp_st.shadow_color = Color(0, 0, 0, 0.45)
	insp_st.shadow_size = 10
	_inspector.add_theme_stylebox_override("panel", insp_st)
	var insp_v := VBoxContainer.new()
	insp_v.add_theme_constant_override("separation", 6)
	_inspector.add_child(insp_v)
	var insp_title := Label.new()
	insp_title.text = "INSPECTOR"
	insp_title.add_theme_font_size_override("font_size", 16)
	insp_title.add_theme_color_override("font_color", Color(0.98, 0.8, 0.15))
	insp_v.add_child(insp_title)
	_inspector_node_lbl = Label.new()
	_inspector_node_lbl.add_theme_font_size_override("font_size", 12)
	_inspector_node_lbl.add_theme_color_override("font_color", Color(0.65, 0.68, 0.72))
	insp_v.add_child(_inspector_node_lbl)
	_inspector_max_lbl = Label.new()
	_inspector_max_lbl.add_theme_font_size_override("font_size", 12)
	_inspector_max_lbl.add_theme_color_override("font_color", Color(0.85, 0.88, 0.92))
	insp_v.add_child(_inspector_max_lbl)
	_inspector_cost_lbl = Label.new()
	_inspector_cost_lbl.add_theme_font_size_override("font_size", 12)
	_inspector_cost_lbl.add_theme_color_override("font_color", Color(0.75, 0.8, 0.88))
	insp_v.add_child(_inspector_cost_lbl)
	_inspector_hint_lbl = Label.new()
	_inspector_hint_lbl.text = "Double-click node to edit"
	_inspector_hint_lbl.add_theme_font_size_override("font_size", 11)
	_inspector_hint_lbl.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	insp_v.add_child(_inspector_hint_lbl)
	add_child(_inspector)

	_design_cursor = Control.new()
	_design_cursor.name = "DesignCursor"
	_design_cursor.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_design_cursor.visible = false
	_design_cursor.z_index = 50
	_design_cursor.custom_minimum_size = Vector2(64, 64)
	_design_cursor.size = Vector2(64, 64)
	# Phaser: dashed green ring + crosshair (animate-spin-slow).
	_design_ring = Panel.new()
	_design_ring.name = "DesignRing"
	_design_ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_design_ring.position = Vector2(-8, -8)
	_design_ring.size = Vector2(80, 80)
	var ring_st := StyleBoxFlat.new()
	ring_st.bg_color = Color(0, 0, 0, 0)
	ring_st.border_color = Color(0.29, 0.87, 0.5, 0.55)
	ring_st.set_border_width_all(2)
	ring_st.set_corner_radius_all(40)
	ring_st.shadow_color = Color(0.29, 0.87, 0.5, 0.25)
	ring_st.shadow_size = 6
	_design_ring.add_theme_stylebox_override("panel", ring_st)
	_design_cursor.add_child(_design_ring)
	# Crosshair drawn as child ColorRects.
	var h := ColorRect.new()
	h.name = "CrossH"
	h.color = Color(0.3, 0.9, 0.4, 0.95)
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.position = Vector2(0, 31)
	h.size = Vector2(64, 2)
	_design_cursor.add_child(h)
	var v := ColorRect.new()
	v.name = "CrossV"
	v.color = Color(0.3, 0.9, 0.4, 0.95)
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	v.position = Vector2(31, 0)
	v.size = Vector2(2, 64)
	_design_cursor.add_child(v)

	# Phaser drag tip HUD sits offset from the cursor (not fixed screen corner).
	_moving_hud_panel = PanelContainer.new()
	_moving_hud_panel.name = "MovingHudPanel"
	_moving_hud_panel.visible = false
	_moving_hud_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_moving_hud_panel.position = Vector2(40, 40)
	var hud_shell := StyleBoxFlat.new()
	hud_shell.bg_color = Color(0, 0, 0, 0.9)
	hud_shell.border_color = Color(0.13, 0.77, 0.37)
	hud_shell.set_border_width_all(1)
	hud_shell.set_corner_radius_all(4)
	hud_shell.content_margin_left = 8
	hud_shell.content_margin_right = 8
	hud_shell.content_margin_top = 4
	hud_shell.content_margin_bottom = 4
	_moving_hud_panel.add_theme_stylebox_override("panel", hud_shell)
	_design_cursor.add_child(_moving_hud_panel)
	_moving_hud = Label.new()
	_moving_hud.name = "MovingHud"
	_moving_hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_moving_hud.add_theme_font_size_override("font_size", 10)
	_moving_hud.add_theme_color_override("font_color", Color(0.55, 0.95, 0.65))
	_moving_hud_panel.add_child(_moving_hud)
	add_child(_design_cursor)

	_apply_mode_chrome()


func _set_editing(on: bool) -> void:
	if _is_editing == on:
		_apply_mode_chrome()
		_refresh_inspector()
		return
	_is_editing = on
	SfxManager.play_ui_click()
	if _is_editing:
		_hide_confirm()
		_hide_node_tip()
		_ensure_local_edges()
		_ensure_local_raw()
	else:
		_selected_node_id = ""
		_drag_node_id = ""
		_did_node_drag = false
		_hide_node_tip()
	_apply_mode_chrome()
	_refresh_inspector()
	_refresh_moving_hud()
	# Rebuild so grid / edge style / unlocked buttons refresh.
	_preserve_camera = true
	await _build_nodes()


func _apply_mode_chrome() -> void:
	if _mode_btn:
		_mode_btn.text = "EDITING MODE" if _is_editing else "PLAY MODE"
		var st := StyleBoxFlat.new()
		if _is_editing:
			st.bg_color = Color(0.79, 0.45, 0.05)
			st.border_color = Color(0.98, 0.8, 0.15)
			_mode_btn.add_theme_color_override("font_color", Color.WHITE)
		else:
			st.bg_color = Color(0.12, 0.14, 0.18)
			st.border_color = Color(0.35, 0.38, 0.42)
			_mode_btn.add_theme_color_override("font_color", Color(0.65, 0.68, 0.72))
		st.set_border_width_all(1)
		st.set_corner_radius_all(6)
		st.content_margin_left = 12
		st.content_margin_right = 12
		st.content_margin_top = 6
		st.content_margin_bottom = 6
		_mode_btn.add_theme_stylebox_override("normal", st)
	if _save_json_btn:
		_save_json_btn.visible = _is_editing
	if _enable_design_btn:
		_enable_design_btn.visible = not _is_editing
	if _exit_design_btn:
		_exit_design_btn.visible = _is_editing
	if _save_config_btn:
		_save_config_btn.visible = _is_editing
	if _design_banner:
		_design_banner.visible = _is_editing
		var bg = _design_banner.get_meta("bg", null)
		if bg is CanvasItem:
			(bg as CanvasItem).visible = _is_editing
	if _map_frame:
		var frame := StyleBoxFlat.new()
		frame.bg_color = Color(0, 0, 0, 0)
		frame.set_corner_radius_all(12)
		frame.set_border_width_all(2)
		if _is_editing:
			frame.border_color = Color(0.92, 0.7, 0.08, 0.55)
		else:
			frame.border_color = Color(0.05, 0.35, 0.42, 0.85)
		_map_frame.add_theme_stylebox_override("panel", frame)
	if _design_cursor:
		_design_cursor.visible = _is_editing
	_refresh_inspector()
	_refresh_moving_hud()


func _refresh_moving_hud() -> void:
	if _moving_hud == null:
		return
	var show := _is_editing and _drag_node_id != ""
	if _moving_hud_panel:
		_moving_hud_panel.visible = show
	_moving_hud.visible = show
	if not show:
		return
	var raw: Vector2 = _local_raw.get(_drag_node_id, Vector2.ZERO)
	# Phaser cursor tip: MOVING / POS / [ENTER] DROP
	_moving_hud.text = "MOVING: %s\nPOS: %d, %d\n[ENTER] DROP" % [
		_drag_node_id, int(raw.x), int(raw.y)
	]


func _refresh_inspector() -> void:
	if _inspector == null:
		return
	var show := _is_editing and _selected_node_id != ""
	_inspector.visible = show
	if not show:
		return
	_inspector_node_lbl.text = "Node: %s" % _selected_node_id
	var n: Dictionary = _effective_node(StarMapCatalog.by_id(_selected_node_id))
	_inspector_max_lbl.text = "Max Level: %d" % int(n.get("max", 1))
	if _inspector_cost_lbl:
		_inspector_cost_lbl.text = "Cost: %d  %s" % [int(n.get("cost", 0)), _currency_glyph(str(n.get("currency", "blue")))]
	if _inspector_hint_lbl:
		_inspector_hint_lbl.text = "Double-click node to edit"


func _effective_node(n: Dictionary) -> Dictionary:
	## Merge design-mode local edits (cost / currency / levelCosts) onto catalog node.
	if n.is_empty():
		return n
	var id := str(n.get("id", ""))
	if id == "" or not _local_edits.has(id):
		return n
	var out := n.duplicate(true)
	var ed: Dictionary = _local_edits[id]
	if ed.has("cost"):
		out["cost"] = int(ed["cost"])
	if ed.has("currency"):
		out["currency"] = str(ed["currency"])
	if ed.has("levelCosts"):
		out["levelCosts"] = (ed["levelCosts"] as Array).duplicate()
	return out


func _export_config_json() -> void:
	## Phaser handleSaveConfig / SAVE JSON — nodes + localEdges → user://.
	SfxManager.play_ui_click()
	_ensure_local_edges()
	_ensure_local_raw()
	var src := StarMapCatalog.CONFIG_PATH
	if not FileAccess.file_exists(src):
		info.text = "EXPORT FAILED"
		return
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(src))
	if typeof(parsed) != TYPE_DICTIONARY:
		info.text = "EXPORT FAILED"
		return
	var data: Dictionary = (parsed as Dictionary).duplicate(true)
	# Build per-node prerequisites from edge badge map (Phaser localNodes.prerequisites).
	var prereq_by_to: Dictionary = {}
	for key in _local_prereqs.keys():
		var parts: PackedStringArray = str(key).split("|")
		if parts.size() != 2:
			continue
		var from_id := str(parts[0])
		var to_id := str(parts[1])
		if not prereq_by_to.has(to_id):
			prereq_by_to[to_id] = []
		(prereq_by_to[to_id] as Array).append({"nodeId": from_id, "reqLevel": int(_local_prereqs[key])})
	var nodes_out: Array = data.get("nodes", [])
	for i in nodes_out.size():
		var nd: Dictionary = nodes_out[i]
		var nid := str(nd.get("id", ""))
		if _local_raw.has(nid):
			var raw: Vector2 = _local_raw[nid]
			nd["x"] = raw.x
			nd["y"] = raw.y
		if prereq_by_to.has(nid):
			nd["prerequisites"] = prereq_by_to[nid]
		elif nd.has("prerequisites"):
			nd.erase("prerequisites")
		if _local_edits.has(nid):
			var ed: Dictionary = _local_edits[nid]
			if ed.has("cost"):
				nd["cost"] = int(ed["cost"])
			if ed.has("currency"):
				nd["currencyType"] = str(ed["currency"])
			if ed.has("levelCosts"):
				nd["levelCosts"] = (ed["levelCosts"] as Array).duplicate()
		nodes_out[i] = nd
	data["nodes"] = nodes_out
	var edge_out: Array = []
	for e in _local_edges:
		edge_out.append({"from": str(e.get("from", "")), "to": str(e.get("to", ""))})
	data["edges"] = edge_out
	var out_path := "user://star-map-config.json"
	var f := FileAccess.open(out_path, FileAccess.WRITE)
	if f == null:
		info.text = "EXPORT FAILED"
		return
	f.store_string(JSON.stringify(data, "\t"))
	f.close()
	_last_export_path = out_path
	info.text = "SAVED  %s" % out_path
	SfxManager.play_unlock()


func _node_title(n: Dictionary) -> String:
	return LanguageManager.starmap_node_title(str(n.get("id", "")), str(n.get("label", "")))


func _node_desc(n: Dictionary) -> String:
	return LanguageManager.starmap_node_desc(str(n.get("id", "")), str(n.get("desc", "")))


func _refresh_confirm_chrome() -> void:
	if _confirm_layer == null:
		return
	if _confirm_cancel_btn:
		_confirm_cancel_btn.text = LanguageManager.t("settings.cancel")
	if _confirm_ok_btn:
		_confirm_ok_btn.text = LanguageManager.t("starmap.confirm")
	if _confirm_footer:
		_confirm_footer.text = CONFIRM_FOOTER_HINT
	_refresh_confirm_selection()


func get_zoom() -> float:
	return _zoom


func get_edge_count() -> int:
	return _edge_count


func get_world_position() -> Vector2:
	return _world.position if _world else Vector2.ZERO


func pan_by(delta: Vector2) -> void:
	if _world == null:
		return
	_world.position += delta


func zoom_by(factor: float) -> void:
	if map_area == null:
		return
	_zoom_at(map_area.size * 0.5, factor)


func _unhandled_input(event: InputEvent) -> void:
	## Phaser: confirm/edit modals first; else R zoom in / E zoom out.
	if _edit_open:
		if event is InputEventKey and event.pressed and not event.echo:
			var k := event as InputEventKey
			if k.keycode == KEY_ESCAPE or k.keycode == KEY_K:
				_hide_edit_node_modal()
				get_viewport().set_input_as_handled()
		return
	if _confirm_open:
		if _handle_confirm_input(event):
			get_viewport().set_input_as_handled()
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var key := event as InputEventKey
		if key.keycode == KEY_R:
			zoom_step(0.1)
			get_viewport().set_input_as_handled()
		elif key.keycode == KEY_E:
			zoom_step(-0.1)
			get_viewport().set_input_as_handled()


func _handle_confirm_input(event: InputEvent) -> bool:
	if event.is_action_pressed("ui_left") or event.is_action_pressed("ui_right"):
		_toggle_confirm_selection()
		return true
	if event is InputEventKey and event.pressed and not event.echo:
		var k := event as InputEventKey
		var code := k.keycode
		if code == KEY_A or code == KEY_D or code == KEY_LEFT or code == KEY_RIGHT:
			_toggle_confirm_selection()
			return true
		if code == KEY_J or code == KEY_ENTER or code == KEY_KP_ENTER or code == KEY_SPACE:
			_activate_confirm_selection()
			return true
		if code == KEY_ESCAPE or code == KEY_K:
			_hide_confirm()
			return true
	return false


func _toggle_confirm_selection() -> void:
	_confirm_sel_confirm = not _confirm_sel_confirm
	_refresh_confirm_selection()
	SfxManager.play_ui_hover()


func _activate_confirm_selection() -> void:
	if _confirm_sel_confirm:
		_on_confirm_upgrade()
	else:
		_hide_confirm()


func _refresh_confirm_selection() -> void:
	if _confirm_cancel_btn == null or _confirm_ok_btn == null:
		return
	_style_confirm_choice(_confirm_cancel_btn, not _confirm_sel_confirm, false)
	_style_confirm_choice(_confirm_ok_btn, _confirm_sel_confirm, true)


func _style_confirm_choice(btn: Button, selected: bool, is_confirm: bool) -> void:
	## Phaser confirmNode CANCEL (red focus) / CONFIRM (yellow focus).
	## Idle: CANCEL hover:bg-gray-800 · CONFIRM bg-yellow-600 hover:bg-yellow-500.
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(6)
	st.content_margin_top = 8
	st.content_margin_bottom = 8
	st.content_margin_left = 12
	st.content_margin_right = 12
	var hover := st.duplicate() as StyleBoxFlat
	if is_confirm:
		if selected:
			st.bg_color = Color(0.918, 0.702, 0.031) # yellow-500 #eab308
			st.border_color = Color(1, 1, 1)
			st.set_border_width_all(2)
			st.shadow_color = Color(0.918, 0.702, 0.031, 0.45)
			st.shadow_size = 10
			btn.add_theme_color_override("font_color", Color(0, 0, 0))
			hover = st.duplicate() as StyleBoxFlat
		else:
			st.bg_color = Color(0.792, 0.541, 0.016) # yellow-600 #ca8a04
			st.set_border_width_all(0)
			btn.add_theme_color_override("font_color", Color(1, 1, 1))
			hover.bg_color = Color(0.918, 0.702, 0.031) # yellow-500
			hover.set_border_width_all(0)
	else:
		if selected:
			st.bg_color = Color(0.5, 0.1, 0.12, 0.45) # red-900/40
			st.border_color = Color(0.94, 0.27, 0.27) # red-500
			st.set_border_width_all(1)
			btn.add_theme_color_override("font_color", Color(0.97, 0.45, 0.45)) # red-400
			hover = st.duplicate() as StyleBoxFlat
		else:
			st.bg_color = Color(0, 0, 0, 0)
			st.border_color = Color(0.294, 0.333, 0.388) # gray-600
			st.set_border_width_all(1)
			btn.add_theme_color_override("font_color", Color(0.612, 0.639, 0.686)) # gray-400
			hover.bg_color = Color(0.122, 0.161, 0.216) # gray-800 #1f2937
			hover.border_color = Color(0.294, 0.333, 0.388)
			hover.set_border_width_all(1)
	btn.add_theme_stylebox_override("normal", st)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", hover if not selected else st)
	btn.add_theme_stylebox_override("focus", hover if not selected else st)
	btn.scale = Vector2(1.05, 1.05) if selected else Vector2.ONE
	if not bool(btn.get_meta("confirm_hover_sfx_wired", false)):
		btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
		btn.set_meta("confirm_hover_sfx_wired", true)


func get_confirm_ok_bg_color(hot: bool = false) -> Color:
	if _confirm_ok_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _confirm_ok_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_confirm_cancel_bg_color(hot: bool = false) -> Color:
	if _confirm_cancel_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _confirm_cancel_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func hover_confirm_ok_for_test() -> void:
	## Force idle CONFIRM yellow-500 hover without changing selection.
	if _confirm_ok_btn == null:
		return
	_confirm_sel_confirm = false
	_refresh_confirm_selection()
	var hot := _confirm_ok_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_confirm_ok_btn.add_theme_stylebox_override("normal", hot.duplicate())
	_confirm_ok_btn.set_meta("confirm_ok_hovered", true)


func hover_confirm_cancel_for_test() -> void:
	## Force idle CANCEL gray-800 hover (CONFIRM stays selected).
	if _confirm_cancel_btn == null:
		return
	_confirm_sel_confirm = true
	_refresh_confirm_selection()
	var hot := _confirm_cancel_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_confirm_cancel_btn.add_theme_stylebox_override("normal", hot.duplicate())
	_confirm_cancel_btn.set_meta("confirm_cancel_hovered", true)


func _zoom_at(local_mouse: Vector2, factor: float) -> void:
	if _world == null:
		return
	var old := _zoom
	_zoom = clampf(old * factor, ZOOM_MIN, ZOOM_MAX)
	if is_equal_approx(_zoom, old):
		return
	var before := (local_mouse - _world.position) / old
	_world.scale = Vector2(_zoom, _zoom)
	_world.position = local_mouse - before * _zoom


func _center_on(node_id: String) -> void:
	if _world == null:
		return
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return
	var center := btn.position + NODE_SIZE * 0.5
	_world.scale = Vector2(_zoom, _zoom)
	_world.position = map_area.size * 0.5 - center * _zoom


func _on_map_gui_input(event: InputEvent) -> void:
	if _confirm_open:
		return
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_WHEEL_UP and mb.pressed:
			_zoom_at(map_area.get_local_mouse_position(), 1.12)
			accept_event()
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN and mb.pressed:
			_zoom_at(map_area.get_local_mouse_position(), 1.0 / 1.12)
			accept_event()
		elif mb.button_index == MOUSE_BUTTON_MIDDLE:
			_panning = mb.pressed
			_did_pan = false
			accept_event()
		elif mb.button_index == MOUSE_BUTTON_LEFT:
			# Empty-space drag (children consume clicks on nodes).
			_panning = mb.pressed
			if not mb.pressed:
				_panning = false
				# Phaser handleBackgroundClick: clear selection in design mode.
				if _is_editing and not _did_pan:
					_set_selected_node("")
					info.text = LanguageManager.t("starmap.hint")
			_did_pan = false
	elif event is InputEventMouseMotion and _panning:
		var mm := event as InputEventMouseMotion
		if _world:
			_world.position += mm.relative
			_did_pan = true
		accept_event()


func _input(event: InputEvent) -> void:
	## Middle-mouse pan works even when hovering node buttons.
	## Design-mode node drag follows pointer (Phaser handleMouseMove).
	if _confirm_open or map_area == null:
		return
	if _is_editing and event is InputEventMouseMotion:
		_update_design_cursor()
		if _drag_node_id != "":
			_drag_follow_mouse()
			get_viewport().set_input_as_handled()
			return
	if _is_editing and event is InputEventMouseButton:
		var mb_up := event as InputEventMouseButton
		if mb_up.button_index == MOUSE_BUTTON_LEFT and not mb_up.pressed and _drag_node_id != "":
			# Release outside button still drops (pressed signal may not fire).
			if _did_node_drag:
				_drag_node_id = ""
				_did_node_drag = false
				_refresh_moving_hud()
				get_viewport().set_input_as_handled()
				return
	if not map_area.get_global_rect().has_point(get_global_mouse_position()):
		return
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_MIDDLE:
			_panning = mb.pressed
			_did_pan = false
			get_viewport().set_input_as_handled()
		elif mb.button_index == MOUSE_BUTTON_WHEEL_UP and mb.pressed:
			_zoom_at(map_area.get_local_mouse_position(), 1.12)
			get_viewport().set_input_as_handled()
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN and mb.pressed:
			_zoom_at(map_area.get_local_mouse_position(), 1.0 / 1.12)
			get_viewport().set_input_as_handled()
	elif event is InputEventMouseMotion and _panning:
		var mm := event as InputEventMouseMotion
		if _world:
			_world.position += mm.relative
			_did_pan = true
		get_viewport().set_input_as_handled()


func _build_confirm_modal() -> void:
	_confirm_layer = CanvasLayer.new()
	_confirm_layer.layer = 30
	_confirm_layer.visible = false
	add_child(_confirm_layer)
	var root := Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_STOP
	_confirm_layer.add_child(root)
	var dim := ColorRect.new()
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0, 0, 0, 0.8) # Phaser bg-black/80
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(dim)
	var panel := PanelContainer.new()
	panel.name = "ConfirmPanel"
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.offset_left = -210.0
	panel.offset_right = 210.0
	panel.offset_top = -160.0
	panel.offset_bottom = 160.0
	# Phaser: border-yellow-500 + yellow glow shadow.
	var pstyle := StyleBoxFlat.new()
	pstyle.bg_color = Color(0.07, 0.08, 0.10, 0.98) # gray-900
	pstyle.border_color = Color(0.92, 0.7, 0.08, 1.0) # yellow-500
	pstyle.set_border_width_all(2)
	pstyle.set_corner_radius_all(8)
	pstyle.shadow_color = Color(0.92, 0.7, 0.08, 0.3)
	pstyle.shadow_size = 18
	pstyle.content_margin_left = 22
	pstyle.content_margin_right = 22
	pstyle.content_margin_top = 18
	pstyle.content_margin_bottom = 18
	panel.add_theme_stylebox_override("panel", pstyle)
	root.add_child(panel)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	panel.add_child(v)
	# Phaser header: AlertTriangle + CONFIRM UPGRADE.
	var title_row := HBoxContainer.new()
	title_row.name = "ConfirmTitleRow"
	title_row.alignment = BoxContainer.ALIGNMENT_CENTER
	title_row.add_theme_constant_override("separation", 10)
	v.add_child(title_row)
	var warn := Label.new()
	warn.name = "ConfirmWarn"
	warn.text = "⚠"
	warn.add_theme_font_size_override("font_size", 22)
	warn.add_theme_color_override("font_color", Color(0.98, 0.8, 0.15)) # yellow-400
	title_row.add_child(warn)
	_confirm_title = Label.new()
	_confirm_title.name = "ConfirmTitle"
	_confirm_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_confirm_title.add_theme_font_size_override("font_size", 20)
	_confirm_title.add_theme_color_override("font_color", Color(0.98, 0.8, 0.15))
	title_row.add_child(_confirm_title)
	var title_rule := ColorRect.new()
	title_rule.name = "ConfirmTitleRule"
	title_rule.custom_minimum_size = Vector2(0, 1)
	title_rule.color = Color(0.45, 0.32, 0.05, 0.55) # yellow-900/50
	title_rule.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_child(title_rule)
	_confirm_body = Label.new()
	_confirm_body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_confirm_body.add_theme_font_size_override("font_size", 16)
	_confirm_body.add_theme_color_override("font_color", Color(0.82, 0.84, 0.88))
	v.add_child(_confirm_body)
	_confirm_desc = Label.new()
	_confirm_desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_confirm_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_confirm_desc.add_theme_font_size_override("font_size", 13)
	_confirm_desc.add_theme_color_override("font_color", Color(0.6, 0.64, 0.7))
	_confirm_desc.custom_minimum_size = Vector2(360, 0)
	v.add_child(_confirm_desc)
	# Phaser COST row: black/50 box with COST: + amount + currency icon.
	var cost_shell := PanelContainer.new()
	cost_shell.name = "ConfirmCostShell"
	var cost_st := StyleBoxFlat.new()
	cost_st.bg_color = Color(0, 0, 0, 0.5)
	cost_st.border_color = Color(0.28, 0.32, 0.38)
	cost_st.set_border_width_all(1)
	cost_st.set_corner_radius_all(6)
	cost_st.content_margin_left = 14
	cost_st.content_margin_right = 14
	cost_st.content_margin_top = 10
	cost_st.content_margin_bottom = 10
	cost_shell.add_theme_stylebox_override("panel", cost_st)
	v.add_child(cost_shell)
	var cost_row := HBoxContainer.new()
	cost_row.add_theme_constant_override("separation", 10)
	cost_shell.add_child(cost_row)
	var cost_lbl := Label.new()
	cost_lbl.name = "ConfirmCostLabel"
	cost_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cost_lbl.add_theme_font_size_override("font_size", 13)
	cost_lbl.add_theme_color_override("font_color", Color(0.6, 0.64, 0.7))
	cost_row.add_child(cost_lbl)
	_confirm_cost = Label.new()
	_confirm_cost.name = "ConfirmCost"
	_confirm_cost.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_confirm_cost.add_theme_font_size_override("font_size", 18)
	cost_row.add_child(_confirm_cost)
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 16)
	v.add_child(row)
	_confirm_cancel_btn = Button.new()
	_confirm_cancel_btn.name = "CancelBtn"
	_confirm_cancel_btn.focus_mode = Control.FOCUS_NONE
	_confirm_cancel_btn.text = LanguageManager.t("settings.cancel")
	_confirm_cancel_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_confirm_cancel_btn.custom_minimum_size = Vector2(120, 36)
	_confirm_cancel_btn.pressed.connect(_hide_confirm)
	row.add_child(_confirm_cancel_btn)
	_confirm_ok_btn = Button.new()
	_confirm_ok_btn.name = "ConfirmBtn"
	_confirm_ok_btn.focus_mode = Control.FOCUS_NONE
	_confirm_ok_btn.text = LanguageManager.t("starmap.confirm")
	_confirm_ok_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_confirm_ok_btn.custom_minimum_size = Vector2(120, 36)
	_confirm_ok_btn.pressed.connect(_on_confirm_upgrade)
	row.add_child(_confirm_ok_btn)
	_confirm_footer = Label.new()
	_confirm_footer.name = "ConfirmFooter"
	_confirm_footer.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_confirm_footer.add_theme_font_size_override("font_size", 10)
	_confirm_footer.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	_confirm_footer.text = CONFIRM_FOOTER_HINT
	v.add_child(_confirm_footer)
	_refresh_confirm_selection()


func is_confirm_open() -> bool:
	return _confirm_open


func get_confirm_pending_id() -> String:
	return str(_confirm_pending.get("id", ""))


func get_confirm_border_color() -> Color:
	var panel := _confirm_layer.find_child("ConfirmPanel", true, false) as PanelContainer if _confirm_layer else null
	if panel == null:
		return Color(0, 0, 0, 0)
	var st: StyleBoxFlat = panel.get_theme_stylebox("panel") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func get_confirm_title_text() -> String:
	return _confirm_title.text if _confirm_title else ""


func get_confirm_cost_text() -> String:
	return _confirm_cost.text if _confirm_cost else ""


func has_confirm_warn_icon() -> bool:
	if _confirm_layer == null:
		return false
	return _confirm_layer.find_child("ConfirmWarn", true, false) != null


func get_currency_glyph(cur: String) -> String:
	return _currency_glyph(cur)


func get_confirm_selection() -> String:
	return "CONFIRM" if _confirm_sel_confirm else "CANCEL"


func get_confirm_footer_text() -> String:
	return _confirm_footer.text if _confirm_footer else ""


func is_confirm_ok_selected() -> bool:
	return _confirm_sel_confirm


func get_confirm_ok_font_color() -> Color:
	if _confirm_ok_btn == null:
		return Color(0, 0, 0, 0)
	return _confirm_ok_btn.get_theme_color("font_color")


func get_confirm_cancel_font_color() -> Color:
	if _confirm_cancel_btn == null:
		return Color(0, 0, 0, 0)
	return _confirm_cancel_btn.get_theme_color("font_color")


func toggle_confirm_selection_for_test() -> void:
	_toggle_confirm_selection()


func select_confirm_for_test(on_confirm: bool) -> void:
	_confirm_sel_confirm = on_confirm
	_refresh_confirm_selection()


func activate_confirm_selection_for_test() -> void:
	_activate_confirm_selection()


func _show_confirm(n: Dictionary, cost: int) -> void:
	_confirm_pending = n.duplicate(true)
	_confirm_pending["_cost"] = cost
	var label := _node_title(n)
	var cur := str(n.get("currency", "blue"))
	_confirm_title.text = LanguageManager.t("starmap.confirm_title")
	_confirm_body.text = LanguageManager.t("starmap.confirm_body") % label
	_confirm_desc.text = _node_desc(n)
	var cost_lbl := _confirm_layer.find_child("ConfirmCostLabel", true, false) as Label if _confirm_layer else null
	if cost_lbl:
		cost_lbl.text = LanguageManager.t("starmap.cost")
	# Phaser: amount + Triangle/Square/Pentagon (not "BLUE" text).
	_confirm_cost.text = "%d  %s" % [cost, _currency_glyph(cur)]
	match cur:
		"yellow":
			_confirm_cost.add_theme_color_override("font_color", Color(0.98, 0.85, 0.25))
		"red":
			_confirm_cost.add_theme_color_override("font_color", Color(0.95, 0.4, 0.4))
		_:
			_confirm_cost.add_theme_color_override("font_color", Color(0.4, 0.7, 1.0))
	_confirm_sel_confirm = true # Phaser resets modalSelection to CONFIRM
	_refresh_confirm_chrome()
	_refresh_confirm_selection()
	_confirm_open = true
	_confirm_layer.visible = true
	SfxManager.play_ui_click()


func _hide_confirm() -> void:
	_confirm_open = false
	_confirm_pending = {}
	if _confirm_layer:
		_confirm_layer.visible = false
	SfxManager.play_ui_click()


func _on_confirm_upgrade() -> void:
	if _confirm_pending.is_empty():
		_hide_confirm()
		return
	var n: Dictionary = _confirm_pending.duplicate(true)
	_hide_confirm()
	await _apply_unlock(n)


func _build_edit_node_modal() -> void:
	## Phaser EDIT NODE modal (green shell) opened by design-mode double-click.
	_edit_layer = CanvasLayer.new()
	_edit_layer.layer = 35
	_edit_layer.visible = false
	add_child(_edit_layer)
	var root := Control.new()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_STOP
	_edit_layer.add_child(root)
	var dim := ColorRect.new()
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0, 0, 0, 0.9)
	dim.mouse_filter = Control.MOUSE_FILTER_STOP
	root.add_child(dim)
	var panel := PanelContainer.new()
	panel.name = "EditNodePanel"
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.offset_left = -210.0
	panel.offset_right = 210.0
	panel.offset_top = -200.0
	panel.offset_bottom = 200.0
	var pst := StyleBoxFlat.new()
	pst.bg_color = Color(0.12, 0.14, 0.18, 0.98) # gray-800
	pst.border_color = Color(0.13, 0.83, 0.4) # green-500
	pst.set_border_width_all(2)
	pst.set_corner_radius_all(8)
	pst.shadow_color = Color(0.1, 0.6, 0.3, 0.25)
	pst.shadow_size = 16
	pst.content_margin_left = 20
	pst.content_margin_right = 20
	pst.content_margin_top = 16
	pst.content_margin_bottom = 16
	panel.add_theme_stylebox_override("panel", pst)
	root.add_child(panel)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	panel.add_child(v)
	_edit_title = Label.new()
	_edit_title.name = "EditNodeTitle"
	_edit_title.add_theme_font_size_override("font_size", 18)
	_edit_title.add_theme_color_override("font_color", Color(0.3, 0.95, 0.55)) # green-400
	v.add_child(_edit_title)
	var rule := ColorRect.new()
	rule.custom_minimum_size = Vector2(0, 1)
	rule.color = Color(0.35, 0.38, 0.42)
	rule.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_child(rule)
	var lv_lbl := Label.new()
	lv_lbl.text = "Editing Cost for Level:"
	lv_lbl.add_theme_font_size_override("font_size", 11)
	lv_lbl.add_theme_color_override("font_color", Color(0.6, 0.64, 0.7))
	v.add_child(lv_lbl)
	_edit_level_row = HBoxContainer.new()
	_edit_level_row.name = "EditLevelRow"
	_edit_level_row.add_theme_constant_override("separation", 4)
	v.add_child(_edit_level_row)
	_edit_level_hint = Label.new()
	_edit_level_hint.add_theme_font_size_override("font_size", 10)
	_edit_level_hint.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	v.add_child(_edit_level_hint)
	var cost_lbl := Label.new()
	cost_lbl.text = "Cost Amount"
	cost_lbl.add_theme_font_size_override("font_size", 11)
	cost_lbl.add_theme_color_override("font_color", Color(0.6, 0.64, 0.7))
	v.add_child(cost_lbl)
	_edit_cost_spin = SpinBox.new()
	_edit_cost_spin.name = "EditCostSpin"
	_edit_cost_spin.min_value = 0
	_edit_cost_spin.max_value = 999999
	_edit_cost_spin.step = 1
	_edit_cost_spin.custom_minimum_size = Vector2(0, 32)
	v.add_child(_edit_cost_spin)
	var cur_lbl := Label.new()
	cur_lbl.text = "Currency Type"
	cur_lbl.add_theme_font_size_override("font_size", 11)
	cur_lbl.add_theme_color_override("font_color", Color(0.6, 0.64, 0.7))
	v.add_child(cur_lbl)
	var cur_row := HBoxContainer.new()
	cur_row.add_theme_constant_override("separation", 8)
	v.add_child(cur_row)
	_edit_cur_blue = _make_edit_currency_btn("▲ Blue", "blue")
	_edit_cur_yellow = _make_edit_currency_btn("■ Yellow", "yellow")
	_edit_cur_red = _make_edit_currency_btn("⬢ Red", "red")
	cur_row.add_child(_edit_cur_blue)
	cur_row.add_child(_edit_cur_yellow)
	cur_row.add_child(_edit_cur_red)
	var btn_row := HBoxContainer.new()
	btn_row.add_theme_constant_override("separation", 12)
	v.add_child(btn_row)
	var cancel := Button.new()
	cancel.name = "EditCancelBtn"
	cancel.focus_mode = Control.FOCUS_NONE
	cancel.text = str(LanguageManager.t("settings.cancel"))
	cancel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cancel.custom_minimum_size = Vector2(0, 36)
	## Phaser: border-gray-600 text-gray-400 hover:bg-gray-700.
	var cancel_st := StyleBoxFlat.new()
	cancel_st.bg_color = Color(0, 0, 0, 0)
	cancel_st.border_color = Color(0.294, 0.333, 0.388) # gray-600
	cancel_st.set_border_width_all(1)
	cancel_st.set_corner_radius_all(6)
	cancel_st.content_margin_left = 12
	cancel_st.content_margin_right = 12
	cancel_st.content_margin_top = 8
	cancel_st.content_margin_bottom = 8
	cancel.add_theme_stylebox_override("normal", cancel_st)
	var cancel_h := cancel_st.duplicate() as StyleBoxFlat
	cancel_h.bg_color = Color(0.216, 0.255, 0.318) # gray-700
	cancel.add_theme_stylebox_override("hover", cancel_h)
	cancel.add_theme_stylebox_override("pressed", cancel_h)
	cancel.add_theme_stylebox_override("focus", cancel_h)
	cancel.add_theme_color_override("font_color", Color(0.612, 0.639, 0.686)) # gray-400
	cancel.add_theme_color_override("font_hover_color", Color(0.612, 0.639, 0.686))
	cancel.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	cancel.pressed.connect(_hide_edit_node_modal)
	btn_row.add_child(cancel)
	_edit_cancel_btn = cancel
	var save := Button.new()
	save.name = "EditSaveBtn"
	save.focus_mode = Control.FOCUS_NONE
	save.text = str(LanguageManager.t("editor.apply"))
	save.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	save.custom_minimum_size = Vector2(0, 36)
	## Phaser APPLY: bg-green-600 hover:bg-green-500.
	var save_st := StyleBoxFlat.new()
	save_st.bg_color = Color(0.086, 0.639, 0.290) # green-600
	save_st.border_color = Color(0.086, 0.639, 0.290)
	save_st.set_border_width_all(0)
	save_st.set_corner_radius_all(6)
	save_st.content_margin_left = 12
	save_st.content_margin_right = 12
	save_st.content_margin_top = 8
	save_st.content_margin_bottom = 8
	save_st.shadow_color = Color(0.09, 0.64, 0.29, 0.35)
	save_st.shadow_size = 10
	save.add_theme_stylebox_override("normal", save_st)
	var save_h := save_st.duplicate() as StyleBoxFlat
	save_h.bg_color = Color(0.133, 0.773, 0.369) # green-500
	save.add_theme_stylebox_override("hover", save_h)
	save.add_theme_stylebox_override("pressed", save_h)
	save.add_theme_stylebox_override("focus", save_h)
	save.add_theme_color_override("font_color", Color.WHITE)
	save.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	save.pressed.connect(_save_edit_node_modal)
	btn_row.add_child(save)
	_edit_save_btn = save


func get_edit_cancel_text() -> String:
	return _edit_cancel_btn.text if _edit_cancel_btn else ""


func get_edit_apply_text() -> String:
	return _edit_save_btn.text if _edit_save_btn else ""


func get_edit_cancel_bg_color(hot: bool = false) -> Color:
	if _edit_cancel_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _edit_cancel_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_edit_apply_bg_color(hot: bool = false) -> Color:
	if _edit_save_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _edit_save_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func hover_edit_cancel_for_test() -> void:
	if _edit_cancel_btn == null:
		return
	var hot := _edit_cancel_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_edit_cancel_btn.add_theme_stylebox_override("normal", hot.duplicate())
	_edit_cancel_btn.set_meta("edit_cancel_hovered", true)


func hover_edit_apply_for_test() -> void:
	if _edit_save_btn == null:
		return
	var hot := _edit_save_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_edit_save_btn.add_theme_stylebox_override("normal", hot.duplicate())
	_edit_save_btn.set_meta("edit_apply_hovered", true)


func _make_edit_currency_btn(label: String, cur: String) -> Button:
	var b := Button.new()
	b.focus_mode = Control.FOCUS_NONE
	b.text = label
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.custom_minimum_size = Vector2(0, 32)
	b.pressed.connect(func(): _set_edit_currency(cur))
	return b


func _set_edit_currency(cur: String) -> void:
	_edit_currency = cur
	_refresh_edit_currency_btns()
	SfxManager.play_ui_hover()


func _refresh_edit_currency_btns() -> void:
	_style_edit_currency_btn(_edit_cur_blue, _edit_currency == "blue", Color(0.2, 0.45, 0.9))
	_style_edit_currency_btn(_edit_cur_yellow, _edit_currency == "yellow", Color(0.85, 0.7, 0.1))
	_style_edit_currency_btn(_edit_cur_red, _edit_currency == "red", Color(0.85, 0.25, 0.25))


func _style_edit_currency_btn(btn: Button, on: bool, accent: Color) -> void:
	if btn == null:
		return
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(6)
	st.content_margin_top = 6
	st.content_margin_bottom = 6
	if on:
		## Phaser selected: accent fill + border.
		st.bg_color = Color(accent.r * 0.35, accent.g * 0.35, accent.b * 0.35, 0.95)
		st.border_color = accent
		st.set_border_width_all(1)
		btn.add_theme_color_override("font_color", Color.WHITE)
		btn.add_theme_stylebox_override("normal", st)
		btn.add_theme_stylebox_override("hover", st)
		btn.add_theme_stylebox_override("pressed", st)
	else:
		## Phaser idle: bg-gray-700 border-gray-600 hover:bg-gray-600.
		st.bg_color = Color(0.216, 0.255, 0.318) # gray-700
		st.border_color = Color(0.294, 0.333, 0.388) # gray-600
		st.set_border_width_all(1)
		btn.add_theme_color_override("font_color", Color(0.612, 0.639, 0.686)) # gray-400
		btn.add_theme_stylebox_override("normal", st)
		var hot := st.duplicate() as StyleBoxFlat
		hot.bg_color = Color(0.294, 0.333, 0.388) # gray-600
		btn.add_theme_stylebox_override("hover", hot)
		btn.add_theme_stylebox_override("pressed", hot)
	if not bool(btn.get_meta("edit_cur_hover_wired", false)):
		btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
		btn.set_meta("edit_cur_hover_wired", true)


func _rebuild_edit_level_btns(max_lv: int) -> void:
	if _edit_level_row == null:
		return
	for c in _edit_level_row.get_children():
		_edit_level_row.remove_child(c)
		c.free()
	_edit_level_row.visible = max_lv > 1
	if max_lv <= 1:
		return
	for i in max_lv:
		var b := Button.new()
		b.focus_mode = Control.FOCUS_NONE
		b.text = "Lv%d" % (i + 1)
		b.custom_minimum_size = Vector2(36, 32)
		var idx := i
		b.pressed.connect(func(): _select_edit_level(idx))
		_edit_level_row.add_child(b)
	_refresh_edit_level_btns()


func _select_edit_level(idx: int) -> void:
	_commit_edit_cost_to_buffer()
	_edit_level = idx
	_load_edit_cost_from_buffer()
	_refresh_edit_level_btns()
	if _edit_level_hint:
		_edit_level_hint.text = "Cost to reach Level %d from Level %d" % [_edit_level + 1, _edit_level]
	SfxManager.play_ui_hover()


func _refresh_edit_level_btns() -> void:
	if _edit_level_row == null:
		return
	for i in _edit_level_row.get_child_count():
		var b := _edit_level_row.get_child(i) as Button
		if b == null:
			continue
		var on := i == _edit_level
		var st := StyleBoxFlat.new()
		st.set_corner_radius_all(4)
		if on:
			## Phaser selected: bg-cyan-600 border-cyan-400 text-white.
			st.bg_color = Color(0.031, 0.647, 0.722) # cyan-600
			st.border_color = Color(0.133, 0.827, 0.933) # cyan-400
			st.set_border_width_all(1)
			b.add_theme_color_override("font_color", Color.WHITE)
			b.add_theme_stylebox_override("normal", st)
			b.add_theme_stylebox_override("hover", st)
			b.add_theme_stylebox_override("pressed", st)
		else:
			## Phaser idle: bg-gray-700 border-gray-600 hover:bg-gray-600.
			st.bg_color = Color(0.216, 0.255, 0.318) # gray-700
			st.border_color = Color(0.294, 0.333, 0.388) # gray-600
			st.set_border_width_all(1)
			b.add_theme_color_override("font_color", Color(0.612, 0.639, 0.686)) # gray-400
			b.add_theme_stylebox_override("normal", st)
			var hot := st.duplicate() as StyleBoxFlat
			hot.bg_color = Color(0.294, 0.333, 0.388) # gray-600
			b.add_theme_stylebox_override("hover", hot)
			b.add_theme_stylebox_override("pressed", hot)


func _commit_edit_cost_to_buffer() -> void:
	if _edit_node_id == "" or _edit_cost_spin == null:
		return
	if not _local_edits.has(_edit_node_id):
		_local_edits[_edit_node_id] = {}
	var ed: Dictionary = _local_edits[_edit_node_id]
	var costs: Array = ed.get("levelCosts", []).duplicate()
	while costs.size() <= _edit_level:
		costs.append(null)
	costs[_edit_level] = int(_edit_cost_spin.value)
	ed["levelCosts"] = costs
	if _edit_level == 0:
		ed["cost"] = int(_edit_cost_spin.value)
	ed["currency"] = _edit_currency
	_local_edits[_edit_node_id] = ed


func _load_edit_cost_from_buffer() -> void:
	if _edit_cost_spin == null or _edit_node_id == "":
		return
	var n := _effective_node(StarMapCatalog.by_id(_edit_node_id))
	var costs = n.get("levelCosts", [])
	var val := int(n.get("cost", 0))
	if costs is Array and _edit_level < costs.size() and costs[_edit_level] != null:
		val = int(costs[_edit_level])
	elif _edit_level > 0:
		val = int(n.get("cost", 0)) * (_edit_level + 1)
	_edit_cost_spin.value = val


func open_edit_node_for_test(node_id: String) -> bool:
	return _open_edit_node_modal(node_id)


func _open_edit_node_modal(node_id: String) -> bool:
	if not _is_editing or node_id == "":
		return false
	var base: Dictionary = StarMapCatalog.by_id(node_id)
	if base.is_empty():
		return false
	_edit_node_id = node_id
	_edit_level = 0
	var n := _effective_node(base)
	_edit_currency = str(n.get("currency", "blue"))
	if _edit_title:
		_edit_title.text = "EDIT NODE: %s" % node_id
	_rebuild_edit_level_btns(int(n.get("max", 1)))
	_load_edit_cost_from_buffer()
	_refresh_edit_currency_btns()
	if _edit_level_hint:
		_edit_level_hint.text = "Cost to reach Level 1 from Level 0"
		_edit_level_hint.visible = int(n.get("max", 1)) > 1
	_edit_open = true
	_edit_layer.visible = true
	_set_selected_node(node_id)
	SfxManager.play_ui_click()
	return true


func _hide_edit_node_modal() -> void:
	_edit_open = false
	_edit_node_id = ""
	if _edit_layer:
		_edit_layer.visible = false
	SfxManager.play_ui_click()


func _save_edit_node_modal() -> void:
	if _edit_node_id == "":
		_hide_edit_node_modal()
		return
	_commit_edit_cost_to_buffer()
	_refresh_inspector()
	info.text = "NODE EDITED  %s" % _edit_node_id
	_hide_edit_node_modal()
	SfxManager.play_unlock()


func is_edit_node_open() -> bool:
	return _edit_open


func get_edit_node_id() -> String:
	return _edit_node_id


func get_edit_node_title() -> String:
	return _edit_title.text if _edit_title else ""


func get_edit_cost_value() -> float:
	return _edit_cost_spin.value if _edit_cost_spin else 0.0


func set_edit_cost_for_test(v: float) -> void:
	if _edit_cost_spin:
		_edit_cost_spin.value = v


func get_edit_currency() -> String:
	return _edit_currency


func set_edit_currency_for_test(cur: String) -> void:
	_set_edit_currency(cur)


func save_edit_node_for_test() -> void:
	_save_edit_node_modal()


func hide_edit_node_for_test() -> void:
	_hide_edit_node_modal()


func get_local_edit_cost(node_id: String) -> int:
	if not _local_edits.has(node_id):
		return -1
	return int((_local_edits[node_id] as Dictionary).get("cost", -1))


func get_local_edit_currency(node_id: String) -> String:
	if not _local_edits.has(node_id):
		return ""
	return str((_local_edits[node_id] as Dictionary).get("currency", ""))


func get_edit_panel_border_color() -> Color:
	if _edit_layer == null:
		return Color(0, 0, 0, 0)
	var panel := _edit_layer.find_child("EditNodePanel", true, false) as PanelContainer
	if panel == null:
		return Color(0, 0, 0, 0)
	var st: StyleBoxFlat = panel.get_theme_stylebox("panel") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func _process(delta: float) -> void:
	_pulse_t += delta
	if _pulse_btn != null and is_instance_valid(_pulse_btn):
		var a := 0.55 + 0.45 * sin(_pulse_t * 6.0)
		_pulse_btn.modulate = Color(1.0, 0.95, 0.35, 1.0) * Color(1, 1, 1, a)
	# Phaser animate-pulse-slow on unlocked non-maxed play-mode nodes.
	if not _is_editing:
		var pulse_a := 0.72 + 0.28 * (0.5 + 0.5 * sin(_pulse_t * 2.2))
		for id in _node_btns.keys():
			var b: Button = _node_btns[id] as Button
			if b == null or not is_instance_valid(b):
				continue
			if _selected_node_id != "" and str(id) == _selected_node_id:
				continue
			if b == _pulse_btn:
				continue
			if bool(b.get_meta("chrome_unlocked", false)) and not bool(b.get_meta("chrome_maxed", false)):
				b.modulate = Color(1, 1, 1, pulse_a)
			elif bool(b.get_meta("chrome_unlocked", false)):
				b.modulate = Color.WHITE
			else:
				b.modulate = Color(0.6, 0.6, 0.6, 0.85)
	# Phaser play-mode focus: pulsing yellow/20 inset glow behind selected node.
	if _focus_glow != null and is_instance_valid(_focus_glow) and _selected_node_id != "":
		var ga := 0.28 + 0.32 * (0.5 + 0.5 * sin(_pulse_t * 3.0))
		_focus_glow.modulate = Color(1, 1, 1, ga)
	if _node_tip != null and _node_tip.visible:
		_reposition_node_tip()
	# Phaser design cursor: slow spin on dashed ring.
	if _is_editing and _design_ring != null and is_instance_valid(_design_ring) and _design_cursor != null and _design_cursor.visible:
		_design_ring_spin += delta * 0.6
		_design_ring.rotation = _design_ring_spin
		_design_ring.pivot_offset = _design_ring.size * 0.5
	_sync_process()


func _refresh_currency() -> void:
	## Phaser StarMap DATA panel — blue always; yellow/red only when > 0.
	if _data_label:
		_data_label.text = LanguageManager.t("starmap.data")
	var blue := int(SaveManager.currency.get("blue", 0))
	var yellow := int(SaveManager.currency.get("yellow", 0))
	var red := int(SaveManager.currency.get("red", 0))
	if _blue_count:
		_blue_count.text = str(blue)
	if _yellow_count:
		_yellow_count.text = str(yellow)
	if _red_count:
		_red_count.text = str(red)
	if _yellow_row:
		_yellow_row.visible = yellow > 0
	if _red_row:
		_red_row.visible = red > 0
	# Legacy top currency label kept hidden for scene compatibility.
	if currency_label:
		currency_label.visible = false
		currency_label.text = LanguageManager.t("starmap.currency") % [blue, yellow, red, int(SaveManager.currency.get("score", 0))]


func _reqs_met(n: Dictionary) -> bool:
	for r in n.get("req", []):
		if not SaveManager.is_node_unlocked(str(r)):
			return false
	return true


func _build_nodes() -> void:
	var keep_pos := Vector2.ZERO
	var keep_zoom := _zoom
	if _preserve_camera and _world != null:
		keep_pos = _world.position
	for c in map_area.get_children():
		if c == _zoom_chrome:
			continue
		c.queue_free()
	_node_btns.clear()
	_pulse_btn = null
	_focus_glow = null
	_edges = null
	_world = null
	await get_tree().process_frame

	_world = Control.new()
	_world.name = "World"
	_world.custom_minimum_size = WORLD_SIZE
	_world.size = WORLD_SIZE
	_world.mouse_filter = Control.MOUSE_FILTER_IGNORE
	map_area.add_child(_world)
	if _zoom_chrome != null and is_instance_valid(_zoom_chrome):
		map_area.move_child(_zoom_chrome, -1)
	else:
		_zoom_chrome = null
		_build_zoom_chrome()

	if _is_editing:
		var grid := _EditGrid.new()
		grid.name = "EditGrid"
		grid.position = Vector2(-WORLD_SIZE.x, -WORLD_SIZE.y)
		grid.size = WORLD_SIZE * 3.0
		grid.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_world.add_child(grid)

	_edges = _EdgesScript.new()
	_edges.name = "Edges"
	_edges.position = Vector2.ZERO
	_edges.size = WORLD_SIZE
	_edges.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_edges.set_edit_mode(_is_editing)
	_world.add_child(_edges)

	var centers: Dictionary = {} # id -> Vector2
	_ensure_local_raw()
	for n in StarMapCatalog.nodes():
		var btn := _make_node_button(n)
		var id := str(n.get("id", ""))
		var raw: Vector2 = _local_raw.get(id, Vector2(float(n.get("raw_x", 0)), float(n.get("raw_y", 0))))
		_local_raw[id] = raw
		btn.position = _layout_pos_from_raw(raw)
		_world.add_child(btn)
		_node_btns[id] = btn
		centers[id] = btn.position + NODE_SIZE * 0.5
		if _is_editing:
			var id_tag := Label.new()
			id_tag.text = id
			id_tag.mouse_filter = Control.MOUSE_FILTER_IGNORE
			id_tag.add_theme_font_size_override("font_size", 10)
			id_tag.add_theme_color_override("font_color", Color(0.98, 0.85, 0.35))
			id_tag.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			## Phaser edit id chip sits above the disc (-top-8).
			id_tag.position = Vector2(-36, -22)
			id_tag.size = Vector2(NODE_SIZE.x + 72, 16)
			btn.add_child(id_tag)

	var pairs: Array = []
	_ensure_local_edges()
	for e in _local_edges:
		var fid := str(e.get("from", ""))
		var tid := str(e.get("to", ""))
		if not centers.has(fid) or not centers.has(tid):
			continue
		var lit := SaveManager.is_node_unlocked(fid) and SaveManager.is_node_unlocked(tid)
		pairs.append({
			"from": centers[fid],
			"to": centers[tid],
			"lit": lit,
			"req": get_prereq_level(fid, tid),
			"from_id": fid,
			"to_id": tid,
		})
	_edge_count = pairs.size()
	_edges.set_edges(pairs)
	_rebuild_prereq_badges(centers)

	if _preserve_camera:
		_zoom = keep_zoom
		_world.scale = Vector2(_zoom, _zoom)
		_world.position = keep_pos
	else:
		_zoom = 1.0
		_center_on("data_extractor")
	_preserve_camera = true
	if _selected_node_id != "":
		_apply_focus_chrome(_selected_node_id)
	_refresh_inspector()
	_sync_process()


func _refresh_edge_draw() -> void:
	if _edges == null or _world == null:
		return
	var centers: Dictionary = {}
	for id in _node_btns.keys():
		var btn: Button = _node_btns[id] as Button
		if btn == null:
			continue
		centers[str(id)] = btn.position + NODE_SIZE * 0.5
	var pairs: Array = []
	for e in _local_edges:
		var fid := str(e.get("from", ""))
		var tid := str(e.get("to", ""))
		if not centers.has(fid) or not centers.has(tid):
			continue
		var lit := SaveManager.is_node_unlocked(fid) and SaveManager.is_node_unlocked(tid)
		pairs.append({
			"from": centers[fid],
			"to": centers[tid],
			"lit": lit,
			"req": get_prereq_level(fid, tid),
			"from_id": fid,
			"to_id": tid,
		})
	_edge_count = pairs.size()
	_edges.set_edit_mode(_is_editing)
	_edges.set_edges(pairs)
	_rebuild_prereq_badges(centers)


func _clear_prereq_badges() -> void:
	for b in _prereq_badges:
		if b != null and is_instance_valid(b):
			b.queue_free()
	_prereq_badges.clear()


func _rebuild_prereq_badges(centers: Dictionary) -> void:
	## Phaser edit-mode midpoint badges showing reqLevel (click cycles 0..10).
	_clear_prereq_badges()
	if not _is_editing or _world == null:
		return
	for e in _local_edges:
		var fid := str(e.get("from", ""))
		var tid := str(e.get("to", ""))
		if not centers.has(fid) or not centers.has(tid):
			continue
		var mid: Vector2 = (centers[fid] + centers[tid]) * 0.5
		var badge := Button.new()
		badge.focus_mode = Control.FOCUS_NONE
		badge.text = str(get_prereq_level(fid, tid))
		badge.custom_minimum_size = Vector2(22, 22)
		badge.size = Vector2(22, 22)
		badge.position = mid - Vector2(11, 11)
		badge.z_index = 20
		var st := StyleBoxFlat.new()
		st.bg_color = Color(0, 0, 0, 1)
		st.border_color = Color(0.984, 0.749, 0.141)
		st.set_border_width_all(2)
		st.set_corner_radius_all(11)
		badge.add_theme_stylebox_override("normal", st)
		badge.add_theme_stylebox_override("hover", st)
		badge.add_theme_stylebox_override("pressed", st)
		badge.add_theme_color_override("font_color", Color(0.984, 0.749, 0.141))
		badge.add_theme_font_size_override("font_size", 10)
		## Phaser prereq badge hover:scale-110.
		badge.pivot_offset = Vector2(11, 11)
		badge.mouse_entered.connect(func():
			badge.scale = Vector2(1.1, 1.1)
			badge.set_meta("badge_hovered", true)
			SfxManager.play_ui_hover()
		)
		badge.mouse_exited.connect(func():
			badge.scale = Vector2.ONE
			badge.set_meta("badge_hovered", false)
		)
		var from_cap := fid
		var to_cap := tid
		badge.pressed.connect(func(): _cycle_prereq(from_cap, to_cap))
		badge.button_down.connect(func(): pass) # absorb so map pan does not steal
		_world.add_child(badge)
		_prereq_badges.append(badge)


func hover_prereq_badge_for_test(index: int = 0) -> void:
	if index < 0 or index >= _prereq_badges.size():
		return
	var badge := _prereq_badges[index] as Button
	if badge == null:
		return
	badge.scale = Vector2(1.1, 1.1)
	badge.set_meta("badge_hovered", true)


func get_prereq_badge_scale(index: int = 0) -> float:
	if index < 0 or index >= _prereq_badges.size():
		return 1.0
	var badge := _prereq_badges[index] as Button
	return badge.scale.x if badge else 1.0


func is_prereq_badge_hovered(index: int = 0) -> bool:
	if index < 0 or index >= _prereq_badges.size():
		return false
	var badge := _prereq_badges[index] as Button
	return badge != null and bool(badge.get_meta("badge_hovered", false))


func _cycle_prereq(from_id: String, to_id: String) -> void:
	if not _is_editing:
		return
	var key := "%s|%s" % [from_id, to_id]
	var cur := int(_local_prereqs.get(key, 0))
	var nxt := 0 if cur >= 10 else cur + 1
	_local_prereqs[key] = nxt
	SfxManager.play_ui_click()
	info.text = "PREREQ  %s → %s  Lv%d" % [from_id, to_id, nxt]
	_refresh_edge_draw()


func get_selected_node_id() -> String:
	return _selected_node_id


func is_node_focused(node_id: String) -> bool:
	return _selected_node_id != "" and _selected_node_id == node_id


func get_focus_border_color(node_id: String) -> Color:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return Color.BLACK
	var style: StyleBoxFlat = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return style.border_color if style else Color.BLACK


func get_focus_glow_visible() -> bool:
	return _focus_glow != null and is_instance_valid(_focus_glow) and _focus_glow.visible


func select_node_for_test(node_id: String) -> void:
	_set_selected_node(node_id)


func _set_selected_node(node_id: String) -> void:
	_selected_node_id = node_id
	_apply_focus_chrome(node_id)
	_refresh_inspector()
	_sync_process()


func _toggle_or_select_edit_link(target_id: String) -> void:
	## Phaser design click: select if none/same; else toggle undirected edge.
	_ensure_local_edges()
	if _selected_node_id == "" or _selected_node_id == target_id:
		_set_selected_node(target_id)
		info.text = "EDIT  %s" % target_id
		return
	var from_id := _selected_node_id
	var found := -1
	for i in _local_edges.size():
		var e: Dictionary = _local_edges[i]
		var a := str(e.get("from", ""))
		var b := str(e.get("to", ""))
		if (a == from_id and b == target_id) or (a == target_id and b == from_id):
			found = i
			break
	if found >= 0:
		var rem: Dictionary = _local_edges[found]
		var ra := str(rem.get("from", ""))
		var rb := str(rem.get("to", ""))
		_local_edges.remove_at(found)
		_local_prereqs.erase("%s|%s" % [ra, rb])
		_local_prereqs.erase("%s|%s" % [rb, ra])
		info.text = "UNLINK  %s ↔ %s" % [from_id, target_id]
		SfxManager.play_ui_click()
	else:
		_local_edges.append({"from": from_id, "to": target_id})
		info.text = "LINK  %s → %s" % [from_id, target_id]
		SfxManager.play_ui_click()
	_refresh_edge_draw()
	_refresh_inspector()


func _apply_focus_chrome(node_id: String) -> void:
	## Phaser play-mode focus: yellow-400 border + yellow glow shadow + pulse halo.
	if _focus_glow != null and is_instance_valid(_focus_glow):
		_focus_glow.queue_free()
	_focus_glow = null
	for id in _node_btns.keys():
		var btn: Button = _node_btns[id] as Button
		if btn == null:
			continue
		var focused := str(id) == node_id
		_restyle_node_button(btn, str(id), focused)
		_apply_node_modulate(btn, str(id), focused)
	var focused_btn: Button = _node_btns.get(node_id) as Button
	if focused_btn == null or _world == null:
		return
	_focus_glow = Panel.new()
	_focus_glow.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_focus_glow.z_index = -1
	var glow_style := StyleBoxFlat.new()
	glow_style.bg_color = Color(0.98, 0.8, 0.15, 0.22)
	glow_style.set_corner_radius_all(NODE_RADIUS + 10)
	glow_style.shadow_color = Color(0.98, 0.8, 0.15, 0.45)
	glow_style.shadow_size = 14
	_focus_glow.add_theme_stylebox_override("panel", glow_style)
	_focus_glow.size = NODE_SIZE + Vector2(20, 20)
	_focus_glow.position = focused_btn.position - Vector2(10, 10)
	_world.add_child(_focus_glow)
	_world.move_child(_focus_glow, focused_btn.get_index())
	_focus_glow.modulate = Color(1, 1, 1, 0.55)
	if not _is_editing:
		var n: Dictionary = StarMapCatalog.by_id(node_id)
		if not n.is_empty():
			_show_node_tip(n)
	else:
		_hide_node_tip()


func _apply_node_modulate(btn: Button, id: String, focused: bool) -> void:
	## Focus needs untinted modulate so yellow-400 reads correctly (Phaser does not multiply).
	## Play-mode unlocked nodes stay near-white; locked stay dim (Phaser opacity-60).
	if focused:
		btn.modulate = Color.WHITE
		return
	if _is_editing:
		btn.modulate = Color.WHITE
		return
	var unlocked := SaveManager.is_node_unlocked(id)
	if unlocked:
		btn.modulate = Color.WHITE
	else:
		btn.modulate = Color(0.6, 0.6, 0.6, 0.85)


func _restyle_node_button(btn: Button, id: String, focused: bool) -> void:
	var n: Dictionary = StarMapCatalog.by_id(id)
	var unlocked := SaveManager.is_node_unlocked(id)
	var max_lv: int = int(n.get("max", 1))
	var lvl: int = SaveManager.get_node_level(id)
	var at_cap := unlocked and max_lv > 0 and lvl >= max_lv
	var style := StyleBoxFlat.new()
	## Phaser w-16 h-16 rounded-full disc.
	style.set_corner_radius_all(NODE_RADIUS)
	style.content_margin_left = 0
	style.content_margin_right = 0
	style.content_margin_top = 0
	style.content_margin_bottom = 0
	style.set_border_width_all(2)
	if focused:
		## Phaser play-mode selectedNodeId: yellow-400 + glow (also used in edit selection).
		style.border_color = Color(0.98, 0.8, 0.15)
		style.shadow_color = Color(0.98, 0.8, 0.15, 0.5)
		style.shadow_size = 12
		style.bg_color = Color(0.12, 0.10, 0.02, 0.94) if not _is_editing else Color(0.45, 0.35, 0.05, 0.85)
	elif _is_editing:
		## Phaser edit: bg-gray-800 border-gray-600.
		style.bg_color = Color(0.12, 0.14, 0.18, 0.95)
		style.border_color = Color(0.35, 0.38, 0.42)
		style.shadow_size = 0
	elif unlocked:
		## Phaser: maxed cyan-900/80 + cyan-400; else cyan-900/40 + cyan-400/50.
		if at_cap:
			style.bg_color = Color(0.05, 0.28, 0.35, 0.85)
			style.border_color = Color(0.13, 0.83, 0.93) # cyan-400
			style.shadow_color = Color(0.13, 0.83, 0.93, 0.25)
			style.shadow_size = 6
		else:
			style.bg_color = Color(0.05, 0.28, 0.35, 0.45)
			style.border_color = Color(0.13, 0.83, 0.93, 0.55)
			style.shadow_size = 0
	else:
		## Phaser locked: bg-gray-800 border-gray-600 opacity-60.
		style.bg_color = Color(0.12, 0.14, 0.18, 0.95)
		style.border_color = Color(0.35, 0.38, 0.42)
		style.shadow_size = 0
	btn.add_theme_stylebox_override("normal", style)
	var hover := style.duplicate() as StyleBoxFlat
	if focused:
		hover.bg_color = Color(0.16, 0.14, 0.04, 0.96)
		hover.border_color = Color(1.0, 0.88, 0.25)
	elif _is_editing:
		hover.border_color = Color(0.79, 0.55, 0.05) # yellow-600 hover
	elif unlocked:
		hover.border_color = Color(0.2, 0.9, 1.0)
		hover.bg_color = Color(0.06, 0.32, 0.4, 0.7)
	else:
		hover.bg_color = Color(0.16, 0.18, 0.22, 0.98)
		hover.border_color = Color(0.45, 0.48, 0.52)
	btn.add_theme_stylebox_override("hover", hover)
	var pressed := style.duplicate() as StyleBoxFlat
	pressed.bg_color = Color(0.10, 0.16, 0.22, 0.98) if not focused else Color(0.18, 0.15, 0.05, 0.98)
	btn.add_theme_stylebox_override("pressed", pressed)
	var disabled := style.duplicate() as StyleBoxFlat
	disabled.bg_color = Color(0.03, 0.03, 0.05, 0.85)
	disabled.border_color = Color(0.25, 0.28, 0.32)
	disabled.shadow_size = 0
	btn.add_theme_stylebox_override("disabled", disabled)
	_refresh_unlock_ring(btn, id)
	btn.set_meta("chrome_unlocked", unlocked)
	btn.set_meta("chrome_maxed", at_cap)


func get_node_border_color(node_id: String) -> Color:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return Color(0, 0, 0, 0)
	var st: StyleBoxFlat = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func get_node_disc_size() -> Vector2:
	return NODE_SIZE


func get_node_corner_radius(node_id: String) -> int:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return -1
	var st: StyleBoxFlat = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return int(st.corner_radius_top_left) if st else -1


func get_node_button_text(node_id: String) -> String:
	var btn: Button = _node_btns.get(node_id) as Button
	return btn.text if btn else ""


func is_node_chrome_maxed(node_id: String) -> bool:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return false
	return bool(btn.get_meta("chrome_maxed", false))


func is_node_chrome_unlocked(node_id: String) -> bool:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return false
	return bool(btn.get_meta("chrome_unlocked", false))


func _is_unlock_node(n: Dictionary) -> bool:
	## Phaser getNodeIcon isUnlock: start / unlock* / special system nodes.
	var id := str(n.get("id", ""))
	var typ := str(n.get("type", "")).to_lower()
	if typ == "start" or typ.find("unlock") >= 0 or id.find("unlock") >= 0:
		return true
	if id in ["flash_meteor", "time_thunder", "Grazer"]:
		return true
	if id.find("overload") >= 0:
		return true
	return false


func _type_modifier_kind(n: Dictionary) -> String:
	## Phaser getNodeIcon modifier from node.type keywords.
	## clock = duration/cooldown/time; plus = score; up = radius/size/multi.
	var typ := str(n.get("type", "")).to_lower()
	if typ.find("duration") >= 0 or typ.find("cooldown") >= 0 or typ.find("time") >= 0:
		return "clock"
	if typ.find("score") >= 0:
		return "plus"
	if typ.find("radius") >= 0 or typ.find("size") >= 0 or typ.find("multi") >= 0:
		return "up"
	return ""


func _type_modifier_glyph(kind: String) -> String:
	match kind:
		"clock":
			return "◷"
		"plus":
			return "+"
		"up":
			return "⇈"
		_:
			return ""


func _attach_type_modifier(btn: Button, n: Dictionary) -> void:
	## Phaser corner badge: yellow glyph on black/80 disc (clock/plus/chevrons-up).
	if btn == null:
		return
	var kind := _type_modifier_kind(n)
	var existing := btn.get_node_or_null("TypeMod") as Panel
	if kind == "":
		if existing:
			existing.queue_free()
		return
	btn.clip_contents = false
	var large := kind == "up"
	var side := 18.0 if large else 16.0
	var inset := 2.0 if large else 3.0
	var badge: Panel = existing
	if badge == null:
		badge = Panel.new()
		badge.name = "TypeMod"
		badge.mouse_filter = Control.MOUSE_FILTER_IGNORE
		badge.z_index = 10
		btn.add_child(badge)
		var lbl := Label.new()
		lbl.name = "Glyph"
		lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		lbl.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		lbl.add_theme_color_override("font_color", Color(0.99, 0.88, 0.2)) # yellow-300
		badge.add_child(lbl)
	badge.position = Vector2(NODE_SIZE.x - side - inset, inset)
	badge.size = Vector2(side, side)
	badge.set_meta("mod_kind", kind)
	var st := StyleBoxFlat.new()
	st.bg_color = Color(0, 0, 0, 0.8)
	st.set_corner_radius_all(int(side * 0.5))
	st.set_border_width_all(1)
	st.border_color = Color(0.92, 0.7, 0.08, 0.8) # yellow-500/80
	st.shadow_color = Color(0, 0, 0, 1)
	st.shadow_size = 3
	badge.add_theme_stylebox_override("panel", st)
	var glyph := badge.get_node_or_null("Glyph") as Label
	if glyph:
		glyph.text = _type_modifier_glyph(kind)
		glyph.add_theme_font_size_override("font_size", 12 if large else 10)
	badge.visible = true


func has_type_modifier(node_id: String) -> bool:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return false
	return btn.get_node_or_null("TypeMod") != null


func get_type_modifier_kind(node_id: String) -> String:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return ""
	var badge := btn.get_node_or_null("TypeMod") as Panel
	if badge == null:
		return ""
	return str(badge.get_meta("mod_kind", ""))


func get_type_modifier_glyph(node_id: String) -> String:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return ""
	var badge := btn.get_node_or_null("TypeMod") as Panel
	if badge == null:
		return ""
	var glyph := badge.get_node_or_null("Glyph") as Label
	return glyph.text if glyph else ""


func count_type_modifiers() -> int:
	var n := 0
	for id in _node_btns.keys():
		if has_type_modifier(str(id)):
			n += 1
	return n


func _attach_level_dots(btn: Button, n: Dictionary) -> void:
	## Phaser StarMap: yellow/gray progress dots under nodes with maxLevel > 1 (play mode only).
	if btn == null:
		return
	var existing := btn.get_node_or_null("LevelDots") as VBoxContainer
	if existing:
		existing.queue_free()
	var max_lv := int(n.get("max", 1))
	if _is_editing or max_lv <= 1:
		return
	btn.clip_contents = false
	var id := str(n.get("id", ""))
	var lvl := SaveManager.get_node_level(id)
	var wrap := VBoxContainer.new()
	wrap.name = "LevelDots"
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wrap.z_index = 5
	wrap.add_theme_constant_override("separation", 4)
	var row1_n := mini(max_lv, 5)
	var row1 := _make_level_dot_row(row1_n, 0, lvl)
	wrap.add_child(row1)
	if max_lv > 5:
		var row2 := _make_level_dot_row(max_lv - 5, 5, lvl)
		wrap.add_child(row2)
	# Center under node (Phaser -bottom-6 / -bottom-7).
	var rows := 2 if max_lv > 5 else 1
	var wrap_h := float(rows) * 8.0 + float(rows - 1) * 4.0
	var wrap_w := float(row1_n) * 8.0 + float(maxi(row1_n - 1, 0)) * 4.0
	if max_lv > 5:
		var r2n := max_lv - 5
		wrap_w = maxf(wrap_w, float(r2n) * 8.0 + float(maxi(r2n - 1, 0)) * 4.0)
	wrap.custom_minimum_size = Vector2(wrap_w, wrap_h)
	wrap.size = Vector2(wrap_w, wrap_h)
	wrap.position = Vector2((NODE_SIZE.x - wrap_w) * 0.5, NODE_SIZE.y + 4.0)
	wrap.set_meta("max_lv", max_lv)
	wrap.set_meta("filled", lvl)
	btn.add_child(wrap)


func _make_level_dot_row(count: int, index_offset: int, filled: int) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 4)
	for i in count:
		var idx := index_offset + i
		var dot := Panel.new()
		dot.mouse_filter = Control.MOUSE_FILTER_IGNORE
		dot.custom_minimum_size = Vector2(8, 8)
		dot.size = Vector2(8, 8)
		var st := StyleBoxFlat.new()
		st.set_corner_radius_all(4)
		st.set_border_width_all(2)
		st.border_color = Color(0, 0, 0, 1)
		if idx < filled:
			st.bg_color = Color(0.98, 0.8, 0.15) # yellow-400
		else:
			st.bg_color = Color(0.12, 0.14, 0.18) # gray-800
		dot.add_theme_stylebox_override("panel", st)
		dot.set_meta("filled", idx < filled)
		row.add_child(dot)
	return row


func has_level_dots(node_id: String) -> bool:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return false
	var dots := btn.get_node_or_null("LevelDots") as Control
	return dots != null and dots.visible


func get_level_dots_filled(node_id: String) -> int:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return 0
	var dots := btn.get_node_or_null("LevelDots") as Control
	if dots == null:
		return 0
	return int(dots.get_meta("filled", 0))


func get_level_dots_max(node_id: String) -> int:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return 0
	var dots := btn.get_node_or_null("LevelDots") as Control
	if dots == null:
		return 0
	return int(dots.get_meta("max_lv", 0))


func get_level_dot_row_count(node_id: String) -> int:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return 0
	var dots := btn.get_node_or_null("LevelDots") as VBoxContainer
	if dots == null:
		return 0
	return dots.get_child_count()


func count_level_dot_nodes() -> int:
	var n := 0
	for id in _node_btns.keys():
		if has_level_dots(str(id)):
			n += 1
	return n


func _attach_unlock_ring(btn: Button, n: Dictionary) -> void:
	if btn == null or not _is_unlock_node(n):
		return
	btn.clip_contents = false
	var existing := btn.get_node_or_null("UnlockRing") as Panel
	if existing:
		_refresh_unlock_ring(btn, str(n.get("id", "")))
		return
	var ring := Panel.new()
	ring.name = "UnlockRing"
	ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ring.z_index = -1
	ring.position = Vector2(-8, -8)
	ring.size = NODE_SIZE + Vector2(16, 16)
	btn.add_child(ring)
	btn.move_child(ring, 0)
	_refresh_unlock_ring(btn, str(n.get("id", "")))


func _refresh_unlock_ring(btn: Button, id: String) -> void:
	var ring := btn.get_node_or_null("UnlockRing") as Panel
	if ring == null:
		return
	var unlocked := SaveManager.is_node_unlocked(id)
	var st := StyleBoxFlat.new()
	st.bg_color = Color(0, 0, 0, 0)
	## Outer ring for circular discs (Phaser inset-[-8px] rounded-full).
	st.set_corner_radius_all(NODE_RADIUS + 8)
	st.set_border_width_all(3)
	if _is_editing:
		st.border_color = Color(0.92, 0.7, 0.08, 0.95)
		st.shadow_color = Color(0.92, 0.7, 0.08, 0.45)
		st.shadow_size = 10
	elif unlocked:
		st.border_color = Color(0.13, 0.83, 0.93, 0.95) # cyan-400
		st.shadow_color = Color(0.13, 0.83, 0.93, 0.45)
		st.shadow_size = 10
	else:
		st.border_color = Color(0.42, 0.45, 0.50, 0.55)
		st.shadow_color = Color(0.42, 0.45, 0.50, 0.25)
		st.shadow_size = 6
	ring.add_theme_stylebox_override("panel", st)
	ring.visible = true


func has_unlock_ring(node_id: String) -> bool:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return false
	return btn.get_node_or_null("UnlockRing") != null


func get_unlock_ring_border_color(node_id: String) -> Color:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return Color(0, 0, 0, 0)
	var ring := btn.get_node_or_null("UnlockRing") as Panel
	if ring == null:
		return Color(0, 0, 0, 0)
	var st: StyleBoxFlat = ring.get_theme_stylebox("panel") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func count_unlock_rings() -> int:
	var n := 0
	for id in _node_btns.keys():
		if has_unlock_ring(str(id)):
			n += 1
	return n


func _sync_process() -> void:
	var need := (_pulse_btn != null and is_instance_valid(_pulse_btn)) \
		or (_selected_node_id != "" and _focus_glow != null and is_instance_valid(_focus_glow)) \
		or (_is_editing and _design_cursor != null and _design_cursor.visible) \
		or (_node_tip != null and _node_tip.visible) \
		or (not _is_editing and _node_btns.size() > 0)
	set_process(need)


func _make_node_button(n: Dictionary) -> Button:
	var id := str(n.get("id", ""))
	var met := _reqs_met(n)

	var btn := Button.new()
	btn.focus_mode = Control.FOCUS_NONE
	btn.clip_contents = false
	btn.custom_minimum_size = NODE_SIZE
	btn.size = NODE_SIZE
	## Phaser: icon-only disc; title/Lv live in the hover tip.
	btn.text = _node_icon_glyph(n)
	btn.add_theme_font_size_override("font_size", 22)
	btn.add_theme_color_override("font_color", Color(0.92, 0.95, 1.0))
	btn.add_theme_color_override("font_disabled_color", Color(0.45, 0.48, 0.55))
	_attach_unlock_ring(btn, n)
	_attach_type_modifier(btn, n)
	_attach_level_dots(btn, n)
	_restyle_node_button(btn, id, _selected_node_id == id)
	_apply_node_modulate(btn, id, _selected_node_id == id)
	# Phaser design mode: all nodes remain interactive for linking/drag.
	if not met and not _is_editing:
		btn.disabled = true

	var captured: Dictionary = n
	btn.pressed.connect(_on_node.bind(captured))
	btn.button_down.connect(_on_node_button_down.bind(id))
	btn.mouse_entered.connect(_on_hover.bind(captured))
	btn.mouse_exited.connect(_on_hover_exit)
	return btn


func _node_icon_glyph(n: Dictionary) -> String:
	## Phaser getNodeIcon: locked (not purchased) play-mode nodes show Lock.
	var id := str(n.get("id", ""))
	if not _is_editing and not SaveManager.is_node_unlocked(id):
		return "⊠"
	return StarMapCatalog.icon_glyph_for_node(n)


func get_node_icon_glyph(node_id: String) -> String:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return ""
	return btn.text.strip_edges()


func catalog_icon_glyph(node_id: String) -> String:
	return StarMapCatalog.icon_glyph(node_id)


func uses_lock_glyph(node_id: String) -> bool:
	var btn: Button = _node_btns.get(node_id) as Button
	if btn == null:
		return false
	return btn.text.strip_edges() == "⊠"


func count_lock_glyphs() -> int:
	var n := 0
	for id in _node_btns.keys():
		if uses_lock_glyph(str(id)):
			n += 1
	return n


func _on_node_button_down(node_id: String) -> void:
	if not _is_editing or _confirm_open:
		return
	_drag_node_id = node_id
	_did_node_drag = false
	_refresh_moving_hud()


func _drag_follow_mouse() -> void:
	if _drag_node_id == "" or _world == null or map_area == null:
		return
	var local := map_area.get_local_mouse_position()
	# Convert map-local mouse → world coords accounting for pan/zoom.
	var world_pt := (local - _world.position) / maxf(_zoom, 0.001)
	var norm := Vector2(world_pt.x / WORLD_SIZE.x, world_pt.y / WORLD_SIZE.y)
	var raw := StarMapCatalog.snap_raw(StarMapCatalog.norm_to_raw(norm))
	var prev: Vector2 = _local_raw.get(_drag_node_id, raw)
	if prev.distance_to(raw) > 0.5:
		_did_node_drag = true
	_set_node_raw_pos(_drag_node_id, raw)
	_refresh_edge_draw()
	_refresh_moving_hud()


func _update_design_cursor() -> void:
	if _design_cursor == null or not _is_editing or map_area == null:
		return
	var gp := get_global_mouse_position()
	if not map_area.get_global_rect().has_point(gp):
		_design_cursor.visible = false
		_sync_process()
		return
	_design_cursor.visible = true
	_design_cursor.global_position = gp - _design_cursor.size * 0.5
	_sync_process()


func has_design_cursor() -> bool:
	return _design_cursor != null and is_instance_valid(_design_cursor)


func has_design_ring() -> bool:
	return _design_ring != null and is_instance_valid(_design_ring)


func is_design_cursor_visible() -> bool:
	return has_design_cursor() and _design_cursor.visible


func is_moving_hud_on_cursor() -> bool:
	## Phaser: MOVING tip is a child of the design cursor, not a fixed screen corner.
	return _moving_hud_panel != null and _design_cursor != null and _design_cursor.is_ancestor_of(_moving_hud_panel)


func get_moving_drop_hint() -> String:
	if _moving_hud == null:
		return ""
	var t := _moving_hud.text
	if t.find("[ENTER] DROP") >= 0:
		return "[ENTER] DROP"
	if t.find("[RELEASE] DROP") >= 0:
		return "[RELEASE] DROP"
	return ""


func _maybe_show_tutorials() -> void:
	# Phaser StarMap: dataIntro if extractor unlocked; else first-visit starMapGuide.
	var extractor_on := SaveManager.is_node_unlocked("data_extractor")
	if extractor_on and not SaveManager.is_tutorial_seen("dataIntroSeen"):
		_tutorial.show_data_intro()
		return
	if not extractor_on and not SaveManager.is_tutorial_seen("starMapGuideSeen"):
		_tutorial.show_star_map_intro()
		_set_extractor_pulse(true)


func _set_extractor_pulse(on: bool) -> void:
	_pulse_btn = null
	if on:
		var btn: Button = _node_btns.get("data_extractor") as Button
		if btn:
			_pulse_btn = btn
			_pulse_t = 0.0
	_sync_process()


func _on_tutorial_dismissed(kind: StringName) -> void:
	if kind == &"star_map":
		SaveManager.mark_tutorial_seen("starMapGuideSeen")
		# Keep pulsing until unlocked.
		_set_extractor_pulse(not SaveManager.is_node_unlocked("data_extractor"))
	elif kind == &"data_intro":
		SaveManager.mark_tutorial_seen("dataIntroSeen")
		_set_extractor_pulse(false)


func _on_hover_exit() -> void:
	info.text = LanguageManager.t("starmap.hint")
	# Keep tip while a play-mode node stays focused (Phaser selectedNodeId).
	if _is_editing or _selected_node_id == "" or _selected_node_id != _tip_node_id:
		if _selected_node_id != "" and not _is_editing and _node_btns.has(_selected_node_id):
			for n in StarMapCatalog.nodes():
				if str(n.get("id", "")) == _selected_node_id:
					_show_node_tip(n)
					return
		_hide_node_tip()


func _on_hover(n: Dictionary) -> void:
	SfxManager.play_ui_hover()
	var id := str(n.get("id", ""))
	var lvl := SaveManager.get_node_level(id)
	var max_lv := int(n.get("max", 1))
	var cost := _next_cost(n, lvl) if lvl < max_lv else 0
	info.text = LanguageManager.t("starmap.hover") % [
		_node_title(n),
		_node_desc(n),
		lvl,
		max_lv,
		cost,
		str(n.get("currency", "")),
	]
	_show_node_tip(n)


func _next_cost(n: Dictionary, current_level: int) -> int:
	var eff := _effective_node(n)
	var costs = eff.get("levelCosts", [])
	if costs is Array and current_level < costs.size() and costs[current_level] != null:
		return int(costs[current_level])
	var base := int(eff.get("cost", 0))
	if base <= 0:
		return 0
	# Mild scaling for multi-level nodes.
	return base + base * current_level


func _on_node(n: Dictionary) -> void:
	if _tutorial != null and _tutorial.is_active():
		return
	if _confirm_open or _edit_open:
		return
	var id := str(n.get("id", ""))
	if _is_editing:
		# Phaser: mouse-up after drag should not link; plain click toggles link.
		# Double-click opens EDIT NODE modal.
		var dragged := _did_node_drag
		_drag_node_id = ""
		_did_node_drag = false
		_refresh_moving_hud()
		if dragged:
			return
		var now := Time.get_ticks_msec()
		if id == _dbl_click_id and now - _dbl_click_msec < 400:
			_dbl_click_id = ""
			_dbl_click_msec = 0
			_open_edit_node_modal(id)
			return
		_dbl_click_id = id
		_dbl_click_msec = now
		_toggle_or_select_edit_link(id)
		return
	_set_selected_node(id)
	var eff := _effective_node(n)
	var cur := str(eff.get("currency", "blue"))
	var max_lv := int(eff.get("max", 1))
	var lvl := SaveManager.get_node_level(id)
	if not _reqs_met(eff):
		info.text = LanguageManager.t("starmap.req_not_met")
		return
	if lvl >= max_lv:
		info.text = LanguageManager.t("starmap.already_maxed") % _node_title(eff)
		return
	var cost := _next_cost(eff, lvl)
	# Free nodes unlock immediately; paid nodes ask for confirmation (Phaser confirmNode).
	if cost <= 0:
		await _apply_unlock(eff)
		return
	var have := int(SaveManager.currency.get(cur, 0))
	if have < cost:
		info.text = LanguageManager.t("starmap.not_enough") % [cur, have, cost]
		return
	_show_confirm(eff, cost)


func _apply_unlock(n: Dictionary) -> void:
	var id := str(n.get("id", ""))
	var cur := str(n.get("currency", "blue"))
	var lvl := SaveManager.get_node_level(id)
	var cost := _next_cost(n, lvl)
	var first_unlock := lvl <= 0
	if cost > 0:
		var have := int(SaveManager.currency.get(cur, 0))
		if have < cost:
			info.text = LanguageManager.t("starmap.not_enough") % [cur, have, cost]
			return
		SaveManager.currency[cur] = have - cost
	var new_lvl := maxi(1, lvl + 1)
	SaveManager.unlock_node(id, new_lvl)
	info.text = LanguageManager.t("starmap.unlocked") % [_node_title(n), new_lvl]
	SfxManager.play_unlock()
	_refresh_currency()
	await _build_nodes()
	_after_unlock(id, first_unlock)


func _after_unlock(node_id: String, first_unlock: bool) -> void:
	if node_id == "data_extractor" and first_unlock:
		_set_extractor_pulse(false)
		if not SaveManager.is_tutorial_seen("dataIntroSeen"):
			_tutorial.show_data_intro()
			return
	if not first_unlock:
		return
	# Phaser StarMap unlock tutorials (one-shot popups on first unlock).
	match node_id:
		"Grazer":
			_tutorial.show_system(&"grazer")
		"heat_unlock":
			_tutorial.show_system(&"heat")
		"plasma_unlock":
			_tutorial.show_system(&"plasma")
		"burst_unlock":
			_tutorial.show_system(&"plasma")
		"plasma_transfer":
			_tutorial.show_system(&"transfer")
		"plasma_unlock_transfer":
			_tutorial.show_system(&"transfer")
		"flash_unlock":
			_tutorial.show_system(&"flash")
		"freeze_unlock":
			_tutorial.show_system(&"freeze")
		"unlock_gear":
			_tutorial.show_system(&"gear")
		"overload_unlock":
			_tutorial.show_system(&"overload")


func _on_back() -> void:
	SfxManager.play_ui_click()
	if GameState.return_to_settlement and not GameState.last_settlement.is_empty():
		get_tree().change_scene_to_file("res://scenes/game.tscn")
	else:
		GameState.clear_settlement_return()
		get_tree().change_scene_to_file("res://scenes/main_menu.tscn")


class _EditGrid extends Control:
	## Phaser design-mode grid (50px, low opacity).

	func _draw() -> void:
		var step := 50.0
		var col := Color(0.27, 0.27, 0.27, 0.35)
		var x := 0.0
		while x <= size.x:
			draw_line(Vector2(x, 0), Vector2(x, size.y), col, 1.0)
			x += step
		var y := 0.0
		while y <= size.y:
			draw_line(Vector2(0, y), Vector2(size.x, y), col, 1.0)
			y += step
