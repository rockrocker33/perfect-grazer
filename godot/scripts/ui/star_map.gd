extends Control
## Lightweight star-map upgrade shell.

const NODES := [
	{"id": "data_extractor", "label": "Data Extractor", "cost": 0, "currency": "blue", "x": 0.5, "y": 0.5, "desc": "Base unlock"},
	{"id": "graze_1", "label": "Sensors I", "cost": 50, "currency": "blue", "x": 0.35, "y": 0.35, "desc": "+5 graze radius"},
	{"id": "graze_range", "label": "Sensors II", "cost": 100, "currency": "blue", "x": 0.25, "y": 0.25, "desc": "+5 radius / level"},
	{"id": "heat_1", "label": "Heat Decay I", "cost": 50, "currency": "blue", "x": 0.65, "y": 0.35, "desc": "-1 heat decay"},
	{"id": "heat_decay", "label": "Heat Decay II", "cost": 100, "currency": "blue", "x": 0.75, "y": 0.25, "desc": "-1 decay / level"},
	{"id": "graze_heat", "label": "Graze Heat", "cost": 80, "currency": "yellow", "x": 0.35, "y": 0.65, "desc": "+1 heat / graze"},
	{"id": "graze_score", "label": "Graze Score", "cost": 80, "currency": "yellow", "x": 0.65, "y": 0.65, "desc": "+2 score / graze"},
]

@onready var title: Label = $Top/Title
@onready var currency_label: Label = $Top/Currency
@onready var back_btn: Button = $Top/BackBtn
@onready var map_area: Control = $MapArea
@onready var info: Label = $Info


func _ready() -> void:
	title.text = LanguageManager.t("starmap.title")
	back_btn.text = LanguageManager.t("menu.back")
	_refresh_currency()
	_build_nodes()


func _refresh_currency() -> void:
	currency_label.text = "BLUE %d  YELLOW %d  RED %d  SCORE %d" % [
		int(SaveManager.currency.get("blue", 0)),
		int(SaveManager.currency.get("yellow", 0)),
		int(SaveManager.currency.get("red", 0)),
		int(SaveManager.currency.get("score", 0)),
	]


func _build_nodes() -> void:
	for c in map_area.get_children():
		c.queue_free()
	await get_tree().process_frame
	var size: Vector2 = map_area.size
	if size.x < 10.0:
		size = get_viewport().get_visible_rect().size - Vector2(80, 160)
	for n in NODES:
		var btn := Button.new()
		var lvl: int = SaveManager.get_node_level(str(n.get("id", "")))
		var unlocked: bool = lvl > 0 or int(n.get("cost", 0)) == 0
		btn.text = "%s\nLv %d" % [str(n.get("label", "")), lvl]
		btn.custom_minimum_size = Vector2(130, 64)
		btn.position = Vector2(float(n.get("x", 0.5)) * size.x - 65.0, float(n.get("y", 0.5)) * size.y - 32.0)
		btn.modulate = Color(0.4, 1, 1) if unlocked else Color(0.55, 0.55, 0.6)
		var captured: Dictionary = n
		btn.pressed.connect(_on_node.bind(captured))
		btn.mouse_entered.connect(_on_hover.bind(captured))
		map_area.add_child(btn)


func _on_hover(n: Dictionary) -> void:
	info.text = "%s — %s (cost %d %s)" % [
		str(n.get("label", "")), str(n.get("desc", "")), int(n.get("cost", 0)), str(n.get("currency", ""))
	]


func _on_node(n: Dictionary) -> void:
	var id := str(n.get("id", ""))
	var cost := int(n.get("cost", 0))
	var cur := str(n.get("currency", "blue"))
	if cost <= 0:
		SaveManager.unlock_node(id, maxi(1, SaveManager.get_node_level(id)))
		_refresh_currency()
		_build_nodes()
		return
	var have := int(SaveManager.currency.get(cur, 0))
	if have < cost:
		info.text = "Not enough %s" % cur
		return
	SaveManager.currency[cur] = have - cost
	var lvl := SaveManager.get_node_level(id) + 1
	SaveManager.unlock_node(id, lvl)
	info.text = "Unlocked %s Lv %d" % [str(n.get("label", "")), lvl]
	_refresh_currency()
	_build_nodes()


func _on_back() -> void:
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")
