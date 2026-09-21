class_name HeatManager
extends RefCounted

signal level_clear_reached
signal survival_tick(base_score: float)

const CLEAR_SCORE := 3000

var clear_score := CLEAR_SCORE
var heat := 0.0
var score := 0.0
var survival_score := 0.0
var graze_score := 0.0
var freeze_graze_score := 0.0
var flash_graze_score := 0.0
var plasma_score := 0.0
var time_thunder_score := 0.0
var thunderstorm_score := 0.0
var overload_buster_score := 0.0
var is_cleared := false
var _last_heat_ms := 0
var _decay := 10.0
var _maintain_ms := 1000
var _max_heat := 1000.0
var _overload_at := 900.0
var _survival_accrual := 0.0


func reset() -> void:
	heat = 0.0
	score = 0.0
	survival_score = 0.0
	graze_score = 0.0
	freeze_graze_score = 0.0
	flash_graze_score = 0.0
	plasma_score = 0.0
	time_thunder_score = 0.0
	thunderstorm_score = 0.0
	overload_buster_score = 0.0
	is_cleared = false
	_decay = StatsHelper.get_heat_decay()
	_maintain_ms = int(StatsHelper.get_heat_maintain_sec() * 1000.0)
	_max_heat = StatsHelper.get_max_heat()
	_overload_at = StatsHelper.get_overload_threshold()
	_survival_accrual = 0.0
	_push()


func set_clear_score(value: int) -> void:
	clear_score = maxi(1, value)


func add_heat(amount: float) -> void:
	# Phaser HeatManager.addHeat: refresh max each call; no-op while locked (maxHeat <= 0).
	_max_heat = StatsHelper.get_max_heat()
	_overload_at = StatsHelper.get_overload_threshold()
	if _max_heat <= 0.0:
		return
	_last_heat_ms = Time.get_ticks_msec()
	var eff := amount
	if heat >= _overload_at:
		eff *= StatsHelper.get_overload_heat_gain_mult()
	heat = minf(heat + eff, _max_heat)
	_push()


func spend_heat(amount: float) -> bool:
	_max_heat = StatsHelper.get_max_heat()
	if _max_heat <= 0.0 or heat < amount:
		return false
	heat -= amount
	_push()
	return true


func set_heat(value: float) -> void:
	_max_heat = StatsHelper.get_max_heat()
	_overload_at = StatsHelper.get_overload_threshold()
	heat = clampf(value, 0.0, maxf(0.0, _max_heat))
	_last_heat_ms = Time.get_ticks_msec()
	_push()


func add_score(points: float, kind: StringName = &"OTHER") -> float:
	var final_p := points * get_total_multiplier()
	score += final_p
	match kind:
		&"GRAZE":
			graze_score += final_p
		&"FREEZE_GRAZE":
			freeze_graze_score += final_p
		&"FLASH_GRAZE":
			flash_graze_score += final_p
		&"PLASMA":
			plasma_score += final_p
		&"TIME_THUNDER":
			time_thunder_score += final_p
		&"THUNDER_STORM":
			thunderstorm_score += final_p
		&"OVERLOAD_BUSTER":
			overload_buster_score += final_p
		_:
			survival_score += final_p
	_push()
	if not is_cleared and score >= clear_score:
		is_cleared = true
		level_clear_reached.emit()
	return final_p


func get_split_scores() -> Dictionary:
	return {
		"survival": int(survival_score),
		"time_thunder": int(time_thunder_score),
		"thunderstorm": int(thunderstorm_score),
		"graze": int(graze_score),
		"freeze_graze": int(freeze_graze_score),
		"flash_graze": int(flash_graze_score),
		"plasma": int(plasma_score),
		"overload_buster": int(overload_buster_score),
	}


func update(delta: float) -> void:
	_survival_accrual += delta
	if _survival_accrual >= 1.0:
		var ticks := floorf(_survival_accrual)
		_survival_accrual -= ticks
		# Score is applied when the survival bolt hits the boss (Phaser parity).
		survival_tick.emit(StatsHelper.get_survival_score_rate() * ticks)
	if heat > 0.0 and Time.get_ticks_msec() - _last_heat_ms > _maintain_ms:
		heat = maxf(0.0, heat - _decay * delta)
		_push()


func get_heat_multiplier() -> float:
	var gain := StatsHelper.get_heat_level_multiplier_gain()
	return 1.0 + floorf((heat + 50.0) / 100.0) * gain


func get_overload_multiplier() -> float:
	if not is_overload():
		return 1.0
	return 1.0 + StatsHelper.get_overload_score_bonus()


func get_total_multiplier() -> float:
	return get_heat_multiplier() * get_overload_multiplier()


func is_overload() -> bool:
	return StatsHelper.is_overload_unlocked() and heat >= _overload_at


func get_max_heat() -> float:
	return _max_heat


func _push() -> void:
	GameState.set_heat(heat)
	GameState.set_score(int(score), int(survival_score), int(graze_score))
	GameState.set_multipliers(get_total_multiplier(), get_heat_multiplier(), get_overload_multiplier())
