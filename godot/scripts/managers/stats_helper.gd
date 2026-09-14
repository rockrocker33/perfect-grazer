class_name StatsHelper
extends RefCounted


static func get_player_speed() -> float:
	return 400.0


static func get_graze_radius() -> float:
	var r := 30.0
	if SaveManager.is_node_unlocked("graze_1"):
		r += 5.0
	r += float(SaveManager.get_node_level("graze_range")) * 5.0
	return r


static func get_heat_decay() -> float:
	var d := 10.0
	if SaveManager.is_node_unlocked("heat_1"):
		d -= 1.0
	d -= float(SaveManager.get_node_level("heat_decay"))
	return maxf(0.0, d)


static func get_max_heat() -> float:
	return 1000.0


static func get_graze_heat() -> float:
	return 8.0 + float(SaveManager.get_node_level("graze_heat"))


static func get_graze_score() -> float:
	return 10.0 + float(SaveManager.get_node_level("graze_score")) * 2.0
