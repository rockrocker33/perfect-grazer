extends Node
## Shared runtime game state (replaces Zustand stores).

signal heat_changed(heat: float)
signal score_changed(score: int, survival: int, graze: int)
signal multipliers_changed(total: float, heat_m: float, overload_m: float, ice_fire_m: float)
signal view_changed(view: StringName)

enum View { MENU, GAME, SETTINGS, MUSIC_SELECT, STAR_MAP, LEVEL_EDITOR }

var current_view: View = View.MENU
var heat: float = 0.0
var score: int = 0
var survival_score: int = 0
var graze_score: int = 0
var total_multiplier: float = 1.0
var heat_multiplier: float = 1.0
var overload_multiplier: float = 1.0
var ice_fire_multiplier: float = 1.0
var track_id: String = ""
var is_paused: bool = false


func set_view(view: View) -> void:
	current_view = view
	view_changed.emit(View.keys()[view])


func set_heat(value: float) -> void:
	heat = value
	heat_changed.emit(heat)


func set_score(total: int, survival: int, graze: int) -> void:
	score = total
	survival_score = survival
	graze_score = graze
	score_changed.emit(score, survival_score, graze_score)


func set_multipliers(total: float, heat_m: float, overload_m: float, ice_fire_m: float) -> void:
	total_multiplier = total
	heat_multiplier = heat_m
	overload_multiplier = overload_m
	ice_fire_multiplier = ice_fire_m
	multipliers_changed.emit(total, heat_m, overload_m, ice_fire_m)


func reset_run() -> void:
	heat = 0.0
	score = 0
	survival_score = 0
	graze_score = 0
	total_multiplier = 1.0
	heat_multiplier = 1.0
	overload_multiplier = 1.0
	ice_fire_multiplier = 1.0
	is_paused = false
	heat_changed.emit(0.0)
	score_changed.emit(0, 0, 0)
	multipliers_changed.emit(1.0, 1.0, 1.0, 1.0)
