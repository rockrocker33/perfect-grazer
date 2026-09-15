class_name LevelConfig
extends RefCounted
## Per-track level config data (Phaser LevelConfigStore parity).
## Persistence lives on SaveManager — this type stays autoload-free so -s tools can use it.


static func defaults() -> Dictionary:
	return {
		"clear_score": 3000,
		"star_thresholds": {"bronze": 30.0, "silver": 60.0, "gold": 90.0},
		"pattern_schedule": {
			"BASIC": 0.0,
			"RAIN": 0.0,
			"LOTUS": 15.0,
			"MANDALA": 20.0,
			"LASER": 20.0,
			"BOUNCE": 25.0,
			"DNA": 25.0,
			"LOCK_ON_LASER": 25.0,
			"HOMING": 30.0,
			"SWEEP": 30.0,
			"WAVE": 35.0,
			"PRISM": 40.0,
			"SNIPER": 45.0,
			"RING": 50.0,
			"CHAOTIC_RAIN": 50.0,
			"SPIRAL": 60.0,
			"CROSS_SWEEP": 60.0,
			"CROSSFIRE": 60.0,
			"MULTI_LASER": 60.0,
			"GALAXY": 70.0,
		},
		"difficulty_stages": [
			{"time": 0.0, "rate_cap": 8},
			{"time": 10.0, "rate_cap": 20},
			{"time": 20.0, "rate_cap": 40},
			{"time": 30.0, "rate_cap": 80},
		],
		"endless_ramp_start": 40.0,
		"endless_ramp_rate": 1.0,
	}


static func merge(base: Dictionary, over: Dictionary) -> Dictionary:
	var out := base.duplicate(true)
	for k in over.keys():
		var key := str(k)
		var val = over[k]
		if key == "pattern_schedule" and typeof(val) == TYPE_DICTIONARY:
			var sched: Dictionary = out.get("pattern_schedule", {}).duplicate(true)
			for pk in val.keys():
				sched[str(pk)] = float(val[pk])
			out["pattern_schedule"] = sched
		elif key == "star_thresholds" and typeof(val) == TYPE_DICTIONARY:
			var stars: Dictionary = out.get("star_thresholds", {}).duplicate(true)
			for sk in val.keys():
				stars[str(sk)] = float(val[sk])
			out["star_thresholds"] = stars
		elif key == "difficulty_stages" and typeof(val) == TYPE_ARRAY:
			out["difficulty_stages"] = val.duplicate(true)
		else:
			out[key] = val
	return out
