class_name StatsHelper
extends RefCounted
## Star-map driven stats (Phaser StatsHelper parity; JSON catalog type/prefix summing).


static func lvl(id: String) -> int:
	return SaveManager.get_node_level(id)


static func unlocked(id: String) -> bool:
	return SaveManager.is_node_unlocked(id)


## Sum levels of unlocked nodes matching Phaser `type`, with optional compact-id fallback.
static func sum_type(type_name: String, compact_id: String = "") -> int:
	var total := 0
	var found := false
	for n in StarMapCatalog.nodes():
		if str(n.get("type", "")) != type_name:
			continue
		found = true
		var id := str(n.get("id", ""))
		if unlocked(id):
			total += maxi(0, lvl(id))
	if found:
		return total
	if compact_id != "":
		return maxi(0, lvl(compact_id))
	return 0


## Sum levels of unlocked nodes whose id starts with prefix (e.g. "graze_heat_").
static func sum_prefix(prefix: String, compact_id: String = "") -> int:
	var total := 0
	var found := false
	for n in StarMapCatalog.nodes():
		var id := str(n.get("id", ""))
		if not id.begins_with(prefix):
			continue
		found = true
		if unlocked(id):
			total += maxi(0, lvl(id))
	if found:
		return total
	if compact_id != "":
		return maxi(0, lvl(compact_id))
	return 0


static func count_unlocked_prefix(prefix: String) -> int:
	var total := 0
	for n in StarMapCatalog.nodes():
		var id := str(n.get("id", ""))
		if id.begins_with(prefix) and unlocked(id):
			total += 1
	return total


static func get_player_speed() -> float:
	return 400.0


static func get_player_hitbox() -> float:
	var size := 4.0
	size -= float(sum_prefix("size_reduction_", "size_reduction"))
	return maxf(1.0, size)


static func get_player_visual_scale() -> float:
	## Phaser StatsHelper.getPlayerVisualScale — −10% ship scale per size_reduction level.
	var steps := sum_prefix("size_reduction_", "size_reduction")
	return maxf(0.1, 1.0 - float(steps) * 0.1)


static func is_graze_unlocked() -> bool:
	return unlocked("Grazer")


static func get_graze_radius() -> float:
	if not is_graze_unlocked():
		return 0.0
	var r := 30.0
	if unlocked("graze_1"):
		r += 5.0
	r += float(sum_prefix("graze_range_", "graze_range")) * 5.0
	return r


static func get_heat_decay() -> float:
	var d := 10.0
	if unlocked("heat_1"):
		d -= 1.0
	d -= float(sum_prefix("heat_decay_", "heat_decay"))
	return maxf(0.0, d)


static func get_heat_maintain_sec() -> float:
	return 1.0 + float(sum_prefix("heat_maintain_", "heat_maintain")) * 0.5


static func is_heat_unlocked() -> bool:
	return unlocked("heat_unlock")


static func get_max_heat() -> float:
	## Phaser: locked→0; else base 100 + capacity levels×100 + overload +100.
	if not is_heat_unlocked():
		return 0.0
	var mx := 100.0
	mx += float(sum_type("stat_heat_capacity", "heat_capacity")) * 100.0
	if is_overload_unlocked():
		mx += 100.0
	return mx


static func get_overload_threshold() -> float:
	return maxf(100.0, get_max_heat() - 100.0)


static func get_overload_heat_gain_mult() -> float:
	var mult := 0.5
	var reduction := float(sum_prefix("overload_dampener_", "overload_dampener")) * 0.1
	reduction = minf(1.0, reduction)
	return maxf(0.0, mult * (1.0 - reduction))


static func get_graze_heat() -> float:
	return 10.0 + float(sum_prefix("graze_heat_", "graze_heat")) * 5.0


static func get_graze_score() -> float:
	var reward := 100.0
	reward += float(sum_prefix("graze_score_", "graze_score")) * 50.0
	return reward


static func get_survival_score_rate() -> float:
	return 100.0 + float(sum_prefix("score_rate_", "score_rate")) * 50.0


static func get_heat_level_multiplier_gain() -> float:
	## Phaser sums type stat_heat_multiplier (includes overload_multiplier_* too in filter by type).
	## Use heat_multiplier_ prefix to avoid double-counting overload nodes.
	var gain := 0.1
	gain += float(sum_prefix("heat_multiplier_", "heat_multiplier")) * 0.1
	return gain


static func get_overload_score_bonus() -> float:
	return 1.0 + float(sum_prefix("overload_multiplier_", "overload_multiplier")) * 0.5


static func is_plasma_unlocked() -> bool:
	## Phaser: burst_unlock (legacy alias plasma_unlock).
	return unlocked("burst_unlock") or unlocked("plasma_unlock")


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
	var reduction := 0.0
	for n in StarMapCatalog.nodes():
		var id := str(n.get("id", ""))
		if id.begins_with("extraction_efficiency_yellow") or id.begins_with("extraction_efficiency_red"):
			continue
		if (id.begins_with("extraction_efficiency_") or id == "extraction_efficiency") and unlocked(id):
			reduction += float(lvl(id)) * 0.10
	if reduction <= 0.0:
		reduction = float(lvl("extraction_efficiency")) * 0.10
	reduction = minf(0.9, reduction)
	return floorf(100.0 * (1.0 - reduction))


static func get_yellow_conversion_rate() -> float:
	var reduction := float(sum_prefix("extraction_efficiency_yellow_", "extraction_efficiency_yellow")) * 0.10
	reduction = minf(0.9, reduction)
	return floorf(10000.0 * (1.0 - reduction))


static func get_red_conversion_rate() -> float:
	var reduction := float(sum_prefix("extraction_efficiency_red_", "extraction_efficiency_red")) * 0.10
	reduction = minf(0.9, reduction)
	return floorf(1000000.0 * (1.0 - reduction))


static func get_plasma_radius() -> float:
	## Prefer Phaser flat unlock bonuses; fall back to compact level×25.
	if unlocked("plasma_radius_1") or unlocked("plasma_radius_2") or unlocked("plasma_radius_3"):
		var r := 125.0
		if unlocked("plasma_radius_1"):
			r += 25.0
		if unlocked("plasma_radius_2"):
			r += 50.0
		if unlocked("plasma_radius_3"):
			r += 50.0
		return r
	return 125.0 + float(lvl("plasma_radius")) * 25.0


static func get_plasma_heat_cost() -> float:
	var levels := sum_prefix("plasma_cost_", "plasma_cost")
	return maxf(10.0, 50.0 - float(levels) * 10.0)


static func get_plasma_cooldown() -> float:
	var levels := sum_prefix("plasma_cooldown_", "plasma_cooldown")
	return maxf(1.0, 3.0 - float(levels) * 1.0)


static func get_plasma_duration() -> float:
	## Compact levels or sum of Phaser plasma_duration_* levels.
	var steps := sum_prefix("plasma_duration_", "plasma_duration")
	return 0.5 + float(steps) * 0.25


static func get_energy_recovery_rate() -> float:
	return minf(250.0, float(lvl("energy_recovery")) * 50.0)


static func get_plasma_boss_damage_per_clear() -> float:
	var steps := sum_prefix("plasma_radius_", "plasma_radius")
	return 25.0 + float(steps) * 10.0


static func is_plasma_transfer_unlocked() -> bool:
	return unlocked("plasma_unlock_transfer") or unlocked("plasma_transfer")


static func get_plasma_orb_score() -> float:
	var score := 500.0
	var s1 := lvl("plasma_score_1") if unlocked("plasma_score_1") else lvl("plasma_score")
	score += float(s1) * 500.0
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
	var levels := sum_prefix("flash_cost_", "flash_cost")
	return maxf(5.0, 30.0 - float(levels) * 5.0)


static func get_flash_duration() -> float:
	var levels := sum_prefix("flash_duration_", "flash_duration")
	return 0.5 + float(levels) * 0.1


static func get_flash_cooldown() -> float:
	## Phaser catalog has no flash_cooldown nodes; keep compact fallback.
	return maxf(2.0, 4.0 - float(sum_prefix("flash_cooldown_", "flash_cooldown")) * 0.5)


static func get_freeze_heat_cost() -> float:
	var levels := sum_prefix("freeze_heat_", "freeze_heat")
	return maxf(10.0, 70.0 - float(levels) * 10.0)


static func get_freeze_duration() -> float:
	var levels := sum_prefix("freeze_duration_", "freeze_duration")
	return 3.0 + float(levels) * 1.0


static func get_freeze_cooldown() -> float:
	var cd := 3.0
	cd += float(sum_prefix("freeze_duration_", "freeze_duration")) * 1.0
	cd -= float(sum_prefix("freeze_cooldown_", "freeze_cooldown")) * 1.0
	return maxf(3.0, cd)


static func get_freeze_slow() -> float:
	var factor := 0.8 - float(sum_prefix("freeze_slow_", "freeze_slow")) * 0.1
	return clampf(factor, 0.1, 1.0)


static func is_flash_meteor_unlocked() -> bool:
	return unlocked("flash_meteor")


static func get_flash_meteor_multiplier() -> float:
	var multi := 1.5
	multi += float(lvl("flash_meteor_multiplier")) * 0.5
	return multi


static func get_flash_combo_score_mult() -> float:
	var s1 := lvl("flash_score_1") if unlocked("flash_score_1") else lvl("flash_score")
	var bonus := float(s1) * 0.02
	bonus += float(lvl("flash_score_2")) * 0.02
	return 1.0 + bonus


static func is_beat_flash_unlocked() -> bool:
	return unlocked("unlock_beat_flash")


static func get_beat_flash_window() -> float:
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
