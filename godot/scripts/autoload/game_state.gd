extends Node
## Shared runtime game state.

signal heat_changed(heat: float)
signal score_changed(score: int, survival: int, graze: int)
signal multipliers_changed(total: float, heat_m: float, overload_m: float)
signal track_changed(track_id: String, title: String)

var heat: float = 0.0
var score: int = 0
var survival_score: int = 0
var graze_score: int = 0
var total_multiplier: float = 1.0
var heat_multiplier: float = 1.0
var overload_multiplier: float = 1.0
var track_id: String = ""
var track_title: String = ""
var is_paused: bool = false


func set_heat(value: float) -> void:
	heat = value
	heat_changed.emit(heat)


func set_score(total: int, survival: int, graze: int) -> void:
	score = total
	survival_score = survival
	graze_score = graze
	score_changed.emit(score, survival_score, graze_score)


func set_multipliers(total: float, heat_m: float, overload_m: float) -> void:
	total_multiplier = total
	heat_multiplier = heat_m
	overload_multiplier = overload_m
	multipliers_changed.emit(total, heat_m, overload_m)


func set_track(id: String, title: String) -> void:
	track_id = id
	track_title = title
	track_changed.emit(id, title)


func reset_run() -> void:
	heat = 0.0
	score = 0
	survival_score = 0
	graze_score = 0
	total_multiplier = 1.0
	heat_multiplier = 1.0
	overload_multiplier = 1.0
	is_paused = false
	heat_changed.emit(0.0)
	score_changed.emit(0, 0, 0)
	multipliers_changed.emit(1.0, 1.0, 1.0)
