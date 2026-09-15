extends Control
## Star-map upgrade UI driven by StarMapCatalog.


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


func _ready() -> void:
	title.text = LanguageManager.t("starmap.title")
	back_btn.text = LanguageManager.t("menu.back")
	_tutorial = TutorialOverlay.new()
	add_child(_tutorial)
	_tutorial.dismissed.connect(_on_tutorial_dismissed)
	_build_confirm_modal()
	_refresh_currency()
	await _build_nodes()
	_maybe_show_tutorials()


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
	cancel.text = LanguageManager.t("menu.cancel")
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
	var label := str(n.get("label", ""))
	var cur := str(n.get("currency", "blue")).to_upper()
	_confirm_title.text = LanguageManager.t("starmap.confirm_title")
	_confirm_body.text = LanguageManager.t("starmap.confirm_body") % label
	_confirm_desc.text = str(n.get("desc", ""))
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
	currency_label.text = "BLUE %d  YELLOW %d  RED %d  SCORE %d" % [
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
	for c in map_area.get_children():
		c.queue_free()
	_node_btns.clear()
	_pulse_btn = null
	await get_tree().process_frame
	var size: Vector2 = map_area.size
	if size.x < 10.0:
		size = get_viewport().get_visible_rect().size - Vector2(80, 160)
	for n in StarMapCatalog.nodes():
		var btn := Button.new()
		var id := str(n.get("id", ""))
		var lvl: int = SaveManager.get_node_level(id)
		var max_lv: int = int(n.get("max", 1))
		var met := _reqs_met(n)
		var at_cap := lvl >= max_lv
		btn.text = "%s\nLv %d/%d" % [str(n.get("label", "")), lvl, max_lv]
		btn.custom_minimum_size = Vector2(128, 60)
		btn.position = Vector2(float(n.get("x", 0.5)) * size.x - 64.0, float(n.get("y", 0.5)) * size.y - 30.0)
		if at_cap:
			btn.modulate = Color(0.35, 1.0, 0.75)
		elif lvl > 0:
			btn.modulate = Color(0.45, 0.95, 1.0)
		elif met:
			btn.modulate = Color(0.75, 0.8, 0.9)
		else:
			btn.modulate = Color(0.4, 0.4, 0.45)
			btn.disabled = true
		var captured: Dictionary = n
		btn.pressed.connect(_on_node.bind(captured))
		btn.mouse_entered.connect(_on_hover.bind(captured))
		map_area.add_child(btn)
		_node_btns[id] = btn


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


func _on_hover(n: Dictionary) -> void:
	var id := str(n.get("id", ""))
	var lvl := SaveManager.get_node_level(id)
	var max_lv := int(n.get("max", 1))
	var cost := _next_cost(n, lvl) if lvl < max_lv else 0
	info.text = "%s — %s | Lv %d/%d | next %d %s" % [
		str(n.get("label", "")),
		str(n.get("desc", "")),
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
		info.text = "Requirements not met"
		return
	if lvl >= max_lv:
		info.text = "%s already maxed" % str(n.get("label", ""))
		return
	var cost := _next_cost(n, lvl)
	# Free nodes unlock immediately; paid nodes ask for confirmation (Phaser confirmNode).
	if cost <= 0:
		await _apply_unlock(n)
		return
	var have := int(SaveManager.currency.get(cur, 0))
	if have < cost:
		info.text = "Not enough %s (%d / %d)" % [cur, have, cost]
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
			info.text = "Not enough %s (%d / %d)" % [cur, have, cost]
			return
		SaveManager.currency[cur] = have - cost
	var new_lvl := maxi(1, lvl + 1)
	SaveManager.unlock_node(id, new_lvl)
	info.text = "Unlocked %s Lv %d" % [str(n.get("label", "")), new_lvl]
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
		"heat_1":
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
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")
