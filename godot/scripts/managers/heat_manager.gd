class_name HeatManager
extends RefCounted
## Heat / score system ported from the Phaser HeatManager.

signal level_clear_reached

const MAX_HEAT := 1000.0
const HEAT_MAINTAIN_MS := 1000
const DECAY_RATE := 10.0
const CLEAR_SCORE := 3000

var heat: float = 0.0
var score: float = 0.0
var survival_score: float = 0.0
var graze_score: float = 0.0
var is_frozen: bool = false
var is_cleared: bool = false

var _last_heat_time_ms: int = 0
var _decay_rate: float = DECAY_RATE


func reset() -> void:
	heat = 0.0
	score = 0.0
	survival_score = 0.0
	graze_score = 0.0
	is_cleared = false
	_decay_rate = DECAY_RATE
	_push_state()


func add_heat(amount: float) -> void:
	_last_heat_time_ms = Time.get_ticks_msec()
	var effective := amount
	if heat >= 900.0:
		effective *= 0.5
	heat = minf(heat + effective, MAX_HEAT)
	_push_state()


func add_score(points: float, type: StringName = &"OTHER") -> void:
	var final_points := points * get_total_multiplier()
	score += final_points
	match type:
		&"GRAZE", &"FREEZE_GRAZE", &"FLASH_GRAZE":
			graze_score += final_points
		_:
			survival_score += final_points
	_push_state()
	if not is_cleared and score >= CLEAR_SCORE:
		is_cleared = true
		level_clear_reached.emit()


func update(delta: float) -> void:
	if heat > 0.0 and Time.get_ticks_msec() - _last_heat_time_ms > HEAT_MAINTAIN_MS:
		heat = maxf(0.0, heat - _decay_rate * delta)
		_push_state()


func get_heat_multiplier() -> float:
	return 1.0 + floorf((heat + 50.0) / 100.0) * 0.1


func get_overload_multiplier() -> float:
	return 2.0 if heat >= 900.0 else 1.0


func get_total_multiplier() -> float:
	return get_heat_multiplier() * get_overload_multiplier()


func is_overload() -> bool:
	return heat >= 900.0


func _push_state() -> void:
	GameState.set_heat(heat)
	GameState.set_score(int(score), int(survival_score), int(graze_score))
	GameState.set_multipliers(
		get_total_multiplier(),
		get_heat_multiplier(),
		get_overload_multiplier(),
		1.0
	)
