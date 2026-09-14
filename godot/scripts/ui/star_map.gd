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


func _ready() -> void:
	title.text = LanguageManager.t("starmap.title")
	back_btn.text = LanguageManager.t("menu.back")
	_tutorial = TutorialOverlay.new()
	add_child(_tutorial)
	_tutorial.dismissed.connect(_on_tutorial_dismissed)
	_refresh_currency()
	await _build_nodes()
	_maybe_show_tutorials()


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
	var first_unlock := lvl <= 0
	if cost <= 0:
		SaveManager.unlock_node(id, maxi(1, lvl + 1))
		info.text = "Unlocked %s Lv %d" % [str(n.get("label", "")), maxi(1, lvl + 1)]
		_refresh_currency()
		await _build_nodes()
		_after_unlock(id, first_unlock)
		return
	var have := int(SaveManager.currency.get(cur, 0))
	if have < cost:
		info.text = "Not enough %s (%d / %d)" % [cur, have, cost]
		return
	SaveManager.currency[cur] = have - cost
	var new_lvl := lvl + 1
	SaveManager.unlock_node(id, new_lvl)
	info.text = "Unlocked %s Lv %d" % [str(n.get("label", "")), new_lvl]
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
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")
