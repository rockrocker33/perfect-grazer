extends Control
## Star-map upgrade UI driven by StarMapCatalog.
## World canvas supports pan (drag / middle-mouse) and wheel zoom; edges follow `req`.


const WORLD_SIZE := Vector2(2200, 1500)
const NODE_SIZE := Vector2(136, 64)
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
var _confirm_layer: CanvasLayer
var _confirm_title: Label
var _confirm_body: Label
var _confirm_desc: Label
var _confirm_cost: Label
var _confirm_pending: Dictionary = {}
var _confirm_open := false

var _world: Control
var _edges: Control
var _zoom := 1.0
var _panning := false
var _did_pan := false
var _edge_count := 0
var _preserve_camera := false


func _ready() -> void:
	title.text = LanguageManager.t("starmap.title")
	back_btn.text = LanguageManager.t("menu.back")
	info.text = LanguageManager.t("starmap.hint")
	map_area.clip_contents = true
	map_area.mouse_filter = Control.MOUSE_FILTER_STOP
	map_area.gui_input.connect(_on_map_gui_input)
	if not LanguageManager.language_changed.is_connected(_on_language_changed):
		LanguageManager.language_changed.connect(_on_language_changed)
	_tutorial = TutorialOverlay.new()
	add_child(_tutorial)
	_tutorial.dismissed.connect(_on_tutorial_dismissed)
	_build_confirm_modal()
	_refresh_currency()
	await _build_nodes()
	_maybe_show_tutorials()


func _on_language_changed(_lang: String) -> void:
	title.text = LanguageManager.t("starmap.title")
	back_btn.text = LanguageManager.t("menu.back")
	info.text = LanguageManager.t("starmap.hint")
	_refresh_currency()
	_refresh_confirm_chrome()
	await _build_nodes()


func _node_title(n: Dictionary) -> String:
	return LanguageManager.starmap_node_title(str(n.get("id", "")), str(n.get("label", "")))


func _node_desc(n: Dictionary) -> String:
	return LanguageManager.starmap_node_desc(str(n.get("id", "")), str(n.get("desc", "")))


func _refresh_confirm_chrome() -> void:
	if _confirm_layer == null:
		return
	# Labels rebuilt when modal opens; update static button captions if present.
	var cancel := _confirm_layer.find_child("CancelBtn", true, false) as Button
	var ok := _confirm_layer.find_child("ConfirmBtn", true, false) as Button
	if cancel:
		cancel.text = LanguageManager.t("settings.cancel")
	if ok:
		ok.text = LanguageManager.t("starmap.confirm")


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
			_did_pan = false
	elif event is InputEventMouseMotion and _panning:
		var mm := event as InputEventMouseMotion
		if _world:
			_world.position += mm.relative
			_did_pan = true
		accept_event()


func _input(event: InputEvent) -> void:
	## Middle-mouse pan works even when hovering node buttons.
	if _confirm_open or map_area == null:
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
	dim.color = Color(0, 0, 0, 0.78)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(dim)
	var panel := PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.offset_left = -210.0
	panel.offset_right = 210.0
	panel.offset_top = -150.0
	panel.offset_bottom = 150.0
	var pstyle := StyleBoxFlat.new()
	pstyle.bg_color = Color(0.05, 0.07, 0.12, 0.96)
	pstyle.border_color = Color(0.35, 0.75, 1.0, 0.55)
	pstyle.set_border_width_all(2)
	pstyle.set_corner_radius_all(10)
	pstyle.content_margin_left = 20
	pstyle.content_margin_right = 20
	pstyle.content_margin_top = 18
	pstyle.content_margin_bottom = 18
	panel.add_theme_stylebox_override("panel", pstyle)
	root.add_child(panel)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	panel.add_child(v)
	_confirm_title = Label.new()
	_confirm_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_confirm_title.add_theme_font_size_override("font_size", 22)
	_confirm_title.add_theme_color_override("font_color", Color(1.0, 0.85, 0.2))
	v.add_child(_confirm_title)
	_confirm_body = Label.new()
	_confirm_body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_confirm_body.add_theme_font_size_override("font_size", 16)
	_confirm_body.add_theme_color_override("font_color", Color(0.85, 0.9, 0.95))
	v.add_child(_confirm_body)
	_confirm_desc = Label.new()
	_confirm_desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_confirm_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_confirm_desc.add_theme_font_size_override("font_size", 13)
	_confirm_desc.add_theme_color_override("font_color", Color(0.65, 0.7, 0.78))
	_confirm_desc.custom_minimum_size = Vector2(360, 0)
	v.add_child(_confirm_desc)
	_confirm_cost = Label.new()
	_confirm_cost.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_confirm_cost.add_theme_font_size_override("font_size", 18)
	v.add_child(_confirm_cost)
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 16)
	v.add_child(row)
	var cancel := Button.new()
	cancel.name = "CancelBtn"
	cancel.text = LanguageManager.t("settings.cancel")
	cancel.custom_minimum_size = Vector2(120, 36)
	cancel.pressed.connect(_hide_confirm)
	row.add_child(cancel)
	var ok := Button.new()
	ok.name = "ConfirmBtn"
	ok.text = LanguageManager.t("starmap.confirm")
	ok.custom_minimum_size = Vector2(120, 36)
	ok.pressed.connect(_on_confirm_upgrade)
	row.add_child(ok)


func is_confirm_open() -> bool:
	return _confirm_open


func get_confirm_pending_id() -> String:
	return str(_confirm_pending.get("id", ""))


func _show_confirm(n: Dictionary, cost: int) -> void:
	_confirm_pending = n.duplicate(true)
	_confirm_pending["_cost"] = cost
	var label := _node_title(n)
	var cur := str(n.get("currency", "blue")).to_upper()
	_confirm_title.text = LanguageManager.t("starmap.confirm_title")
	_confirm_body.text = LanguageManager.t("starmap.confirm_body") % label
	_confirm_desc.text = _node_desc(n)
	_confirm_cost.text = "%s  %d  %s" % [LanguageManager.t("starmap.cost"), cost, cur]
	match str(n.get("currency", "blue")):
		"yellow":
			_confirm_cost.add_theme_color_override("font_color", Color(1.0, 0.9, 0.3))
		"red":
			_confirm_cost.add_theme_color_override("font_color", Color(1.0, 0.4, 0.4))
		_:
			_confirm_cost.add_theme_color_override("font_color", Color(0.4, 0.75, 1.0))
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


func _process(delta: float) -> void:
	if _pulse_btn == null or not is_instance_valid(_pulse_btn):
		return
	_pulse_t += delta
	var a := 0.55 + 0.45 * sin(_pulse_t * 6.0)
	_pulse_btn.modulate = Color(1.0, 0.95, 0.35, 1.0) * Color(1, 1, 1, a)


func _refresh_currency() -> void:
	currency_label.text = LanguageManager.t("starmap.currency") % [
		int(SaveManager.currency.get("blue", 0)),
		int(SaveManager.currency.get("yellow", 0)),
		int(SaveManager.currency.get("red", 0)),
		int(SaveManager.currency.get("score", 0)),
	]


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
		c.queue_free()
	_node_btns.clear()
	_pulse_btn = null
	_edges = null
	_world = null
	await get_tree().process_frame

	_world = Control.new()
	_world.name = "World"
	_world.custom_minimum_size = WORLD_SIZE
	_world.size = WORLD_SIZE
	_world.mouse_filter = Control.MOUSE_FILTER_IGNORE
	map_area.add_child(_world)

	_edges = _EdgesScript.new()
	_edges.name = "Edges"
	_edges.position = Vector2.ZERO
	_edges.size = WORLD_SIZE
	_edges.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_world.add_child(_edges)

	var centers: Dictionary = {} # id -> Vector2
	for n in StarMapCatalog.nodes():
		var btn := _make_node_button(n)
		var id := str(n.get("id", ""))
		btn.position = Vector2(
			float(n.get("x", 0.5)) * WORLD_SIZE.x - NODE_SIZE.x * 0.5,
			float(n.get("y", 0.5)) * WORLD_SIZE.y - NODE_SIZE.y * 0.5
		)
		_world.add_child(btn)
		_node_btns[id] = btn
		centers[id] = btn.position + NODE_SIZE * 0.5

	var pairs: Array = []
	for e in StarMapCatalog.edges():
		var fid := str(e.get("from", ""))
		var tid := str(e.get("to", ""))
		if not centers.has(fid) or not centers.has(tid):
			continue
		var lit := SaveManager.is_node_unlocked(fid) and SaveManager.is_node_unlocked(tid)
		pairs.append({"from": centers[fid], "to": centers[tid], "lit": lit})
	_edge_count = pairs.size()
	_edges.set_edges(pairs)

	if _preserve_camera:
		_zoom = keep_zoom
		_world.scale = Vector2(_zoom, _zoom)
		_world.position = keep_pos
	else:
		_zoom = 1.0
		_center_on("data_extractor")
	_preserve_camera = true


func _make_node_button(n: Dictionary) -> Button:
	var id := str(n.get("id", ""))
	var lvl: int = SaveManager.get_node_level(id)
	var max_lv: int = int(n.get("max", 1))
	var met := _reqs_met(n)
	var at_cap := lvl >= max_lv
	var branch := StarMapCatalog.branch_of(id)
	var accent := StarMapCatalog.branch_color(branch)

	var btn := Button.new()
	btn.focus_mode = Control.FOCUS_NONE
	btn.custom_minimum_size = NODE_SIZE
	btn.size = NODE_SIZE
	btn.text = "%s  %s\nLv %d/%d" % [StarMapCatalog.icon_glyph(id), _node_title(n), lvl, max_lv]
	btn.add_theme_font_size_override("font_size", 12)
	btn.add_theme_color_override("font_color", Color(0.92, 0.95, 1.0))
	btn.add_theme_color_override("font_disabled_color", Color(0.45, 0.48, 0.55))

	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.04, 0.06, 0.10, 0.92)
	style.border_color = accent
	style.set_border_width_all(2)
	style.set_corner_radius_all(8)
	style.content_margin_left = 8
	style.content_margin_right = 8
	style.content_margin_top = 6
	style.content_margin_bottom = 6
	btn.add_theme_stylebox_override("normal", style)
	var hover := style.duplicate() as StyleBoxFlat
	hover.bg_color = Color(0.08, 0.12, 0.18, 0.96)
	hover.border_color = accent.lightened(0.25)
	btn.add_theme_stylebox_override("hover", hover)
	var pressed := style.duplicate() as StyleBoxFlat
	pressed.bg_color = Color(0.10, 0.16, 0.22, 0.98)
	btn.add_theme_stylebox_override("pressed", pressed)
	var disabled := style.duplicate() as StyleBoxFlat
	disabled.bg_color = Color(0.03, 0.03, 0.05, 0.85)
	disabled.border_color = Color(0.25, 0.28, 0.32)
	btn.add_theme_stylebox_override("disabled", disabled)

	if at_cap:
		btn.modulate = Color(0.55, 1.0, 0.82)
	elif lvl > 0:
		btn.modulate = Color(0.70, 0.95, 1.0)
	elif met:
		btn.modulate = Color(0.85, 0.88, 0.95)
	else:
		btn.modulate = Color(0.45, 0.45, 0.50)
		btn.disabled = true

	var captured: Dictionary = n
	btn.pressed.connect(_on_node.bind(captured))
	btn.mouse_entered.connect(_on_hover.bind(captured))
	btn.mouse_exited.connect(_on_hover_exit)
	return btn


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
	set_process(on)
	if not on:
		return
	var btn: Button = _node_btns.get("data_extractor") as Button
	if btn:
		_pulse_btn = btn
		_pulse_t = 0.0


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


func _next_cost(n: Dictionary, current_level: int) -> int:
	var base := int(n.get("cost", 0))
	if base <= 0:
		return 0
	# Mild scaling for multi-level nodes.
	return base + base * current_level


func _on_node(n: Dictionary) -> void:
	if _tutorial != null and _tutorial.is_active():
		return
	if _confirm_open:
		return
	var id := str(n.get("id", ""))
	var cur := str(n.get("currency", "blue"))
	var max_lv := int(n.get("max", 1))
	var lvl := SaveManager.get_node_level(id)
	if not _reqs_met(n):
		info.text = LanguageManager.t("starmap.req_not_met")
		return
	if lvl >= max_lv:
		info.text = LanguageManager.t("starmap.already_maxed") % _node_title(n)
		return
	var cost := _next_cost(n, lvl)
	# Free nodes unlock immediately; paid nodes ask for confirmation (Phaser confirmNode).
	if cost <= 0:
		await _apply_unlock(n)
		return
	var have := int(SaveManager.currency.get(cur, 0))
	if have < cost:
		info.text = LanguageManager.t("starmap.not_enough") % [cur, have, cost]
		return
	_show_confirm(n, cost)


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
		"plasma_transfer":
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
