class_name HeatManager
extends RefCounted

signal level_clear_reached

const CLEAR_SCORE := 3000
const MAINTAIN_MS := 1000

var heat := 0.0
var score := 0.0
var survival_score := 0.0
var graze_score := 0.0
var is_cleared := false
var _last_heat_ms := 0
var _decay := 10.0


func reset() -> void:
	heat = 0.0
	score = 0.0
	survival_score = 0.0
	graze_score = 0.0
	is_cleared = false
	_decay = StatsHelper.get_heat_decay()
	_push()


func add_heat(amount: float) -> void:
	_last_heat_ms = Time.get_ticks_msec()
	var eff := amount
	if heat >= 900.0:
		eff *= 0.5
	heat = minf(heat + eff, StatsHelper.get_max_heat())
	_push()


func add_score(points: float, kind: StringName = &"OTHER") -> void:
	var final_p := points * get_total_multiplier()
	score += final_p
	if kind in [&"GRAZE", &"FLASH_GRAZE", &"FREEZE_GRAZE"]:
		graze_score += final_p
	else:
		survival_score += final_p
	_push()
	if not is_cleared and score >= CLEAR_SCORE:
		is_cleared = true
		level_clear_reached.emit()


func update(delta: float) -> void:
	if heat > 0.0 and Time.get_ticks_msec() - _last_heat_ms > MAINTAIN_MS:
		heat = maxf(0.0, heat - _decay * delta)
		_push()


func get_heat_multiplier() -> float:
	return 1.0 + floorf((heat + 50.0) / 100.0) * 0.1


func get_overload_multiplier() -> float:
	return 2.0 if heat >= 900.0 else 1.0


func get_total_multiplier() -> float:
	return get_heat_multiplier() * get_overload_multiplier()


func is_overload() -> bool:
	return heat >= 900.0


func _push() -> void:
	GameState.set_heat(heat)
	GameState.set_score(int(score), int(survival_score), int(graze_score))
	GameState.set_multipliers(get_total_multiplier(), get_heat_multiplier(), get_overload_multiplier())
