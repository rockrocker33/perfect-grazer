class_name StatsHelper
extends RefCounted
## Star-map driven stats (aligned with Phaser StatsHelper; compact Godot node IDs).


static func lvl(id: String) -> int:
	return SaveManager.get_node_level(id)


static func unlocked(id: String) -> bool:
	return SaveManager.is_node_unlocked(id)


static func get_player_speed() -> float:
	return 400.0


static func get_player_hitbox() -> float:
	var size := 4.0
	size -= float(lvl("size_reduction"))
	return maxf(1.0, size)


static func get_player_visual_scale() -> float:
	## Phaser StatsHelper.getPlayerVisualScale — −10% ship scale per size_reduction level.
	var steps := lvl("size_reduction")
	return maxf(0.1, 1.0 - float(steps) * 0.1)


static func is_graze_unlocked() -> bool:
	## Phaser StatsHelper.isGrazeUnlocked — star-map node id "Grazer".
	return unlocked("Grazer")


static func get_graze_radius() -> float:
	if not is_graze_unlocked():
		return 0.0
	var r := 30.0
	if unlocked("graze_1"):
		r += 5.0
	r += float(lvl("graze_range")) * 5.0
	return r


static func get_heat_decay() -> float:
	var d := 10.0
	if unlocked("heat_1"):
		d -= 1.0
	d -= float(lvl("heat_decay"))
	return maxf(0.0, d)


static func get_heat_maintain_sec() -> float:
	return 1.0 + float(lvl("heat_maintain")) * 0.5


static func is_heat_unlocked() -> bool:
	## Phaser StatsHelper.isHeatUnlocked — star-map node id "heat_unlock".
	return unlocked("heat_unlock")


static func get_max_heat() -> float:
	## Phaser StatsHelper.getMaxHeat: locked→0; else base 100 + capacity×100 + overload +100.
	if not is_heat_unlocked():
		return 0.0
	var mx := 100.0
	mx += float(lvl("heat_capacity")) * 100.0
	if is_overload_unlocked():
		mx += 100.0
	return mx


static func get_overload_threshold() -> float:
	return maxf(100.0, get_max_heat() - 100.0)


static func get_overload_heat_gain_mult() -> float:
	var mult := 0.5
	var reduction := float(lvl("overload_dampener")) * 0.1
	reduction = minf(1.0, reduction)
	return maxf(0.0, mult * (1.0 - reduction))


static func get_graze_heat() -> float:
	return 10.0 + float(lvl("graze_heat")) * 5.0


static func get_graze_score() -> float:
	var reward := 100.0
	reward += float(lvl("graze_score")) * 50.0
	return reward


static func get_survival_score_rate() -> float:
	## Score awarded every second.
	return 100.0 + float(lvl("score_rate")) * 50.0


static func get_heat_level_multiplier_gain() -> float:
	return 0.1 + float(lvl("heat_multiplier")) * 0.1


static func get_overload_score_bonus() -> float:
	return 1.0 + float(lvl("overload_multiplier")) * 0.5


static func is_plasma_unlocked() -> bool:
	return unlocked("plasma_unlock")


static func is_flash_unlocked() -> bool:
	return unlocked("flash_unlock")


static func is_freeze_unlocked() -> bool:
	return unlocked("freeze_unlock")


static func is_overload_unlocked() -> bool:
	return unlocked("overload_unlock")


static func is_data_collection_unlocked() -> bool:
	return unlocked("data_extractor")


static func is_yellow_data_unlocked() -> bool:
	return unlocked("data_extractor_yellow")


static func is_red_data_unlocked() -> bool:
	return unlocked("data_extractor_red")


static func get_blue_conversion_rate() -> float:
	## Score points needed per 1 blue.
	var reduction := float(lvl("extraction_efficiency")) * 0.10
	reduction = minf(0.9, reduction)
	return floorf(100.0 * (1.0 - reduction))


static func get_yellow_conversion_rate() -> float:
	var reduction := float(lvl("extraction_efficiency_yellow")) * 0.10
	reduction = minf(0.9, reduction)
	return floorf(10000.0 * (1.0 - reduction))


static func get_red_conversion_rate() -> float:
	var reduction := float(lvl("extraction_efficiency_red")) * 0.10
	reduction = minf(0.9, reduction)
	return floorf(1000000.0 * (1.0 - reduction))


static func get_plasma_radius() -> float:
	var r := 125.0
	r += float(lvl("plasma_radius")) * 25.0
	return r


static func get_plasma_heat_cost() -> float:
	return maxf(10.0, 50.0 - float(lvl("plasma_cost")) * 10.0)


static func get_plasma_cooldown() -> float:
	## Seconds.
	return maxf(1.0, 3.0 - float(lvl("plasma_cooldown")) * 1.0)


static func get_plasma_duration() -> float:
	## Seconds. Phaser StatsHelper.getPlasmaDuration: base 500ms + 250ms per plasma_duration level.
	return 0.5 + float(lvl("plasma_duration")) * 0.25


static func get_energy_recovery_rate() -> float:
	## Heat restored after Overload Buster finishes. Phaser: level * 50 (max 250 at 5).
	return minf(250.0, float(lvl("energy_recovery")) * 50.0)


static func get_plasma_boss_damage_per_clear() -> float:
	return 25.0 + float(lvl("plasma_radius")) * 10.0


static func is_plasma_transfer_unlocked() -> bool:
	return unlocked("plasma_transfer")


static func get_plasma_orb_score() -> float:
	var score := 500.0
	score += float(lvl("plasma_score")) * 500.0
	score += float(lvl("plasma_score_2")) * 2500.0
	score += float(lvl("plasma_score_3")) * 5000.0
	return score


static func get_plasma_duplicate_chance() -> float:
	return minf(1.0, float(lvl("plasma_duplicate")) * 0.2)


static func get_plasma_duplicate2_chance() -> float:
	return minf(1.0, float(lvl("plasma_duplicate_2")) * 0.2)


static func get_plasma_gem_chance() -> float:
	return minf(1.0, float(lvl("plasma_gem")) * 0.05)


static func get_flash_heat_cost() -> float:
	return maxf(5.0, 30.0 - float(lvl("flash_cost")) * 5.0)


static func get_flash_duration() -> float:
	## Seconds.
	return 0.5 + float(lvl("flash_duration")) * 0.1


static func get_flash_cooldown() -> float:
	return maxf(2.0, 4.0 - float(lvl("flash_cooldown")) * 0.5)


static func get_freeze_heat_cost() -> float:
	return maxf(10.0, 70.0 - float(lvl("freeze_heat")) * 10.0)


static func get_freeze_duration() -> float:
	## Seconds.
	return 3.0 + float(lvl("freeze_duration")) * 1.0


static func get_freeze_cooldown() -> float:
	var cd := 3.0
	cd += float(lvl("freeze_duration")) * 1.0
	cd -= float(lvl("freeze_cooldown")) * 1.0
	return maxf(3.0, cd)


static func get_freeze_slow() -> float:
	## Bullet time_scale while frozen (lower = slower). Phaser base 0.8 with -0.1/level.
	var factor := 0.8 - float(lvl("freeze_slow")) * 0.1
	return clampf(factor, 0.1, 1.0)


static func is_flash_meteor_unlocked() -> bool:
	return unlocked("flash_meteor")


static func get_flash_meteor_multiplier() -> float:
	var multi := 1.5
	multi += float(lvl("flash_meteor_multiplier")) * 0.5
	return multi


static func get_flash_combo_score_mult() -> float:
	## Phaser flash_score_1/2: +2% combo meteor score per level.
	var bonus := float(lvl("flash_score")) * 0.02
	bonus += float(lvl("flash_score_2")) * 0.02
	return 1.0 + bonus


static func is_beat_flash_unlocked() -> bool:
	return unlocked("unlock_beat_flash")


static func get_beat_flash_window() -> float:
	## Seconds.
	var window_ms := 500.0
	window_ms += float(lvl("flash_window")) * 100.0
	window_ms += float(lvl("flash_window_2")) * 200.0
	return window_ms / 1000.0


static func get_beat_flash_cost_reduction_per_stack() -> float:
	var reduction := 0.05
	reduction += float(lvl("flash_discount_1")) * 0.005
	reduction += float(lvl("flash_discount_2")) * 0.005
	return reduction


static func get_beat_flash_min_cost_ratio() -> float:
	return 0.10


static func get_flash_safety_offset() -> float:
	# Phaser StatsHelper.getFlashSafetyOffset: +100ms per flash_safety level.
	return float(lvl("flash_safety")) * 0.1


static func get_flash_meteor_count(combo: int) -> int:
	var count := 1
	var chance2 := minf(1.0, 0.05 + float(combo) * 0.01)
	if randf() <= chance2:
		count = 2
		if unlocked("meteor_shower_1"):
			var chance3 := minf(1.0, 0.10 + float(lvl("meteor_shower_1")) * 0.10)
			if randf() <= chance3:
				count = 3
				if unlocked("meteor_shower_2"):
					var chance4 := minf(1.0, 0.10 + float(lvl("meteor_shower_2")) * 0.10)
					if randf() <= chance4:
						count = 4
	return mini(10, count)


static func is_ice_and_fire_unlocked() -> bool:
	return unlocked("unlock_ice_fire")


static func get_ice_and_fire_heat_bonus() -> float:
	## Multiplier applied to graze heat while frozen.
	var bonus := 1.5
	bonus += float(lvl("ice_fire_heat_1")) * 0.1
	bonus += float(lvl("ice_fire_heat_2")) * 0.1
	return bonus


static func get_ice_and_fire_score_multiplier() -> float:
	var multi := 1.0
	multi += float(lvl("ice_fire_score_1")) * 0.2
	multi += float(lvl("ice_fire_score_2")) * 0.4
	return multi


static func is_time_thunder_unlocked() -> bool:
	return unlocked("time_thunder")


static func get_time_thunder_chance() -> float:
	return minf(1.0, 0.05 + float(lvl("time_thunder_chance")) * 0.05)


static func get_time_thunder_multiplier() -> float:
	return 3.0 + float(lvl("time_thunder_multiplier")) * 0.5


static func is_thunderstorm_unlocked() -> bool:
	return unlocked("thunderstorm_unlock")


static func get_thunderstorm_chance() -> float:
	return minf(1.0, 0.05 + float(lvl("thunder_chance_1")) * 0.05)


static func get_thunderstorm_count() -> int:
	return 3 + int(lvl("thunder_count_1"))


static func is_overload_buster_unlocked() -> bool:
	return unlocked("overload_buster")


static func get_overload_buster_min_heat() -> float:
	return 1000.0


static func is_gear_unlocked() -> bool:
	return unlocked("unlock_gear")


static func get_min_gear() -> int:
	if not is_gear_unlocked():
		return 3
	return 1 if unlocked("unlock_gear_1") else 2


static func get_max_gear() -> int:
	if not is_gear_unlocked():
		return 3
	if unlocked("unlock_gear_5"):
		return 5
	if unlocked("unlock_gear_4"):
		return 4
	return 3


## Player move speed multipliers for gears 1..5 (Phaser GEAR_SPEED_MULTIPLIERS).
static func get_gear_speed_mult(gear: int) -> float:
	match clampi(gear, 1, 5):
		1:
			return 0.6
		2:
			return 0.8
		3:
			return 1.0
		4:
			return 1.25
		_:
			return 1.5


## Starfield visual speed for gears 1..5.
static func get_gear_bg_mult(gear: int) -> float:
	match clampi(gear, 1, 5):
		1:
			return 0.4
		2:
			return 0.7
		3:
			return 1.0
		4:
			return 1.8
		_:
			return 2.5

