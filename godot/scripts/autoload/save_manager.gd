extends Node
## Persistent save (settings + starmap + currency).

const SAVE_PATH := "user://perfect_grazer_save.json"

var settings := {
	"master_volume": 80,
	"bgm_volume": 70,
	"sfx_volume": 80,
	"language": "zh",
	"last_gear": 3,
	"fullscreen": false,
	"resolution": "1920x1080",
}

const RESOLUTIONS := [
	{"label": "1280 x 720 (HD)", "value": "1280x720"},
	{"label": "1920 x 1080 (FHD)", "value": "1920x1080"},
	{"label": "2560 x 1440 (2K)", "value": "2560x1440"},
	{"label": "3840 x 2160 (4K)", "value": "3840x2160"},
]

var starmap_unlocked: Dictionary = {
	"data_extractor": 1,
	"Grazer": 1,
	"burst_unlock": 1,
	"plasma_unlock_transfer": 1,
	"graze_1": 0,
	"heat_1": 0,
}
var currency := {"blue": 200, "yellow": 0, "red": 0, "score": 0}
## track_id -> {high_score, max_survival, cleared, stars}
var scores: Dictionary = {}
## track_id -> LevelConfig override dict (Phaser LevelConfigStore).
var level_configs: Dictionary = {}
var achievements: Array = []
var tutorials := {
	"introSeen": false,
	"grazeSeen": false,
	"dataIntroSeen": false,
	"settlementGuideSeen": false,
	"starMapGuideSeen": false,
}


func _ready() -> void:
	load_save()
	_apply_audio()
	apply_fullscreen()
	apply_resolution()


func load_save() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		return
	var data = JSON.parse_string(file.get_as_text())
	if typeof(data) != TYPE_DICTIONARY:
		return
	if data.has("settings"):
		settings.merge(data.settings, true)
	if data.has("starmap_unlocked"):
		starmap_unlocked = data.starmap_unlocked
	if data.has("currency"):
		currency.merge(data.currency, true)
	if data.has("scores") and typeof(data.scores) == TYPE_DICTIONARY:
		scores = data.scores
	if data.has("level_configs") and typeof(data.level_configs) == TYPE_DICTIONARY:
		level_configs = data.level_configs
	if data.has("achievements") and typeof(data.achievements) == TYPE_ARRAY:
		achievements = data.achievements
	if data.has("tutorials") and typeof(data.tutorials) == TYPE_DICTIONARY:
		tutorials.merge(data.tutorials, true)
	# Ensure MVP defaults always present.
	if int(starmap_unlocked.get("data_extractor", 0)) <= 0:
		starmap_unlocked["data_extractor"] = 1
	# Phaser star-map-config ships Grazer unlocked; keep gate but default on for playability.
	if int(starmap_unlocked.get("Grazer", 0)) <= 0 and not starmap_unlocked.has("Grazer"):
		starmap_unlocked["Grazer"] = 1
	_migrate_starmap_aliases()
	if int(starmap_unlocked.get("burst_unlock", 0)) <= 0:
		starmap_unlocked["burst_unlock"] = 1
	if int(starmap_unlocked.get("plasma_unlock_transfer", 0)) <= 0:
		starmap_unlocked["plasma_unlock_transfer"] = 1


func _migrate_starmap_aliases() -> void:
	## Compact Godot IDs → Phaser catalog IDs.
	var aliases := {
		"plasma_unlock": "burst_unlock",
		"plasma_transfer": "plasma_unlock_transfer",
		"plasma_score": "plasma_score_1",
		"flash_score": "flash_score_1",
		"graze_range": "graze_range_2",
		"graze_heat": "graze_heat_1",
		"graze_score": "graze_score_1",
		"score_rate": "score_rate_1",
		"size_reduction": "size_reduction_1",
		"heat_decay": "heat_decay_2",
		"heat_capacity": "heat_capacity_1",
		"heat_multiplier": "heat_multiplier_1",
		"heat_maintain": "heat_maintain_1",
		"extraction_efficiency": "extraction_efficiency_1",
		"extraction_efficiency_yellow": "extraction_efficiency_yellow_1",
		"extraction_efficiency_red": "extraction_efficiency_red_1",
		"plasma_radius": "plasma_radius_1",
		"plasma_cost": "plasma_cost_1",
		"plasma_duration": "plasma_duration_1",
		"plasma_cooldown": "plasma_cooldown_1",
		"flash_cost": "flash_cost_1",
		"flash_duration": "flash_duration_1",
		"freeze_slow": "freeze_slow_1",
		"freeze_duration": "freeze_duration_1",
		"freeze_cooldown": "freeze_cooldown_1",
		"freeze_heat": "freeze_heat_1",
		"overload_multiplier": "overload_multiplier_1",
		"overload_dampener": "overload_dampener_1",
	}
	for old_id in aliases.keys():
		var new_id: String = aliases[old_id]
		var old_lv := int(starmap_unlocked.get(old_id, 0))
		if old_lv > 0 and int(starmap_unlocked.get(new_id, 0)) <= 0:
			starmap_unlocked[new_id] = old_lv


func save() -> void:
	var payload := {
		"settings": settings,
		"starmap_unlocked": starmap_unlocked,
		"currency": currency,
		"scores": scores,
		"level_configs": level_configs,
		"achievements": achievements,
		"tutorials": tutorials,
	}
	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify(payload, "\t"))


func unlock_node(id: String, level: int = 1) -> void:
	var resolved := _resolve_starmap_id(id)
	starmap_unlocked[resolved] = level
	# Keep legacy compact key writable for older smoke helpers.
	if resolved != id:
		starmap_unlocked[id] = level
	save()


func _resolve_starmap_id(id: String) -> String:
	var aliases := {
		"plasma_unlock": "burst_unlock",
		"plasma_transfer": "plasma_unlock_transfer",
		"plasma_score": "plasma_score_1",
		"flash_score": "flash_score_1",
		"graze_range": "graze_range_2",
		"graze_heat": "graze_heat_1",
		"graze_score": "graze_score_1",
		"score_rate": "score_rate_1",
		"size_reduction": "size_reduction_1",
		"heat_decay": "heat_decay_2",
		"heat_capacity": "heat_capacity_1",
		"heat_multiplier": "heat_multiplier_1",
		"heat_maintain": "heat_maintain_1",
		"extraction_efficiency": "extraction_efficiency_1",
		"extraction_efficiency_yellow": "extraction_efficiency_yellow_1",
		"extraction_efficiency_red": "extraction_efficiency_red_1",
		"plasma_radius": "plasma_radius_1",
		"plasma_cost": "plasma_cost_1",
		"plasma_duration": "plasma_duration_1",
		"plasma_cooldown": "plasma_cooldown_1",
		"flash_cost": "flash_cost_1",
		"flash_duration": "flash_duration_1",
		"freeze_slow": "freeze_slow_1",
		"freeze_duration": "freeze_duration_1",
		"freeze_cooldown": "freeze_cooldown_1",
		"freeze_heat": "freeze_heat_1",
		"overload_multiplier": "overload_multiplier_1",
		"overload_dampener": "overload_dampener_1",
	}
	return str(aliases.get(id, id))


func is_node_unlocked(id: String) -> bool:
	if int(starmap_unlocked.get(id, 0)) > 0:
		return true
	var resolved := _resolve_starmap_id(id)
	return resolved != id and int(starmap_unlocked.get(resolved, 0)) > 0


func get_node_level(id: String) -> int:
	var lv := int(starmap_unlocked.get(id, 0))
	if lv > 0:
		return lv
	var resolved := _resolve_starmap_id(id)
	if resolved != id:
		return int(starmap_unlocked.get(resolved, 0))
	return 0


func _apply_audio() -> void:
	var master := float(settings.master_volume) / 100.0
	var bgm := float(settings.bgm_volume) / 100.0
	var sfx := float(settings.sfx_volume) / 100.0
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Master"), linear_to_db(maxf(0.0001, master)))
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Music"), linear_to_db(maxf(0.0001, bgm)))
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index("SFX"), linear_to_db(maxf(0.0001, sfx)))


func apply_audio() -> void:
	_apply_audio()


func set_volume(kind: String, value: float) -> void:
	value = clampf(value, 0.0, 100.0)
	match kind:
		"master":
			settings["master_volume"] = value
		"bgm":
			settings["bgm_volume"] = value
		"sfx":
			settings["sfx_volume"] = value
		_:
			return
	_apply_audio()
	save()


func is_fullscreen() -> bool:
	return bool(settings.get("fullscreen", false))


func set_fullscreen(enabled: bool) -> void:
	settings["fullscreen"] = enabled
	apply_fullscreen()
	save()


func apply_fullscreen() -> void:
	## Headless / dummy display: still update preference; mode change is best-effort.
	if bool(settings.get("fullscreen", false)):
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)
	else:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
		apply_resolution()


func toggle_fullscreen() -> bool:
	set_fullscreen(not is_fullscreen())
	return is_fullscreen()


func get_resolution() -> String:
	return str(settings.get("resolution", "1920x1080"))


func set_resolution(value: String) -> void:
	if value == "":
		return
	settings["resolution"] = value
	apply_resolution()
	save()


func apply_resolution() -> void:
	## Windowed only — fullscreen ignores explicit size until restored.
	if bool(settings.get("fullscreen", false)):
		return
	var raw := get_resolution()
	var parts := raw.split("x")
	if parts.size() != 2:
		return
	var w := int(parts[0])
	var h := int(parts[1])
	if w < 640 or h < 360:
		return
	DisplayServer.window_set_size(Vector2i(w, h))


func get_track_score(track_id: String) -> Dictionary:
	var cur = scores.get(track_id, {})
	if typeof(cur) != TYPE_DICTIONARY:
		cur = {}
	return {
		"high_score": int(cur.get("high_score", 0)),
		"max_survival": float(cur.get("max_survival", 0.0)),
		"cleared": bool(cur.get("cleared", false)),
		"stars": int(cur.get("stars", 0)),
	}


func save_run_score(track_id: String, score: int, survival_sec: float, cleared: bool = false, stars: int = -1) -> Dictionary:
	if track_id == "":
		track_id = "unknown"
	var cur := get_track_score(track_id)
	if stars < 0:
		var cfg := get_merged_level_config(track_id)
		stars = LevelStars.count_for_survival(survival_sec, cfg.get("star_thresholds", {}))
	var new_record := score > int(cur["high_score"])
	var new_time := survival_sec > float(cur["max_survival"])
	scores[track_id] = {
		"high_score": maxi(int(cur["high_score"]), score),
		"max_survival": maxf(float(cur["max_survival"]), survival_sec),
		"cleared": bool(cur["cleared"]) or cleared,
		"stars": maxi(int(cur["stars"]), stars),
	}
	save()
	return {
		"new_record": new_record,
		"new_time": new_time,
		"stars": stars,
		"high_score": int(scores[track_id]["high_score"]),
		"max_survival": float(scores[track_id]["max_survival"]),
	}


func has_achievement(id: String) -> bool:
	return achievements.has(id)


func unlock_achievement(id: String) -> bool:
	if has_achievement(id):
		return false
	achievements.append(id)
	save()
	return true


func is_tutorial_seen(key: String) -> bool:
	return bool(tutorials.get(key, false))


func mark_tutorial_seen(key: String) -> void:
	if bool(tutorials.get(key, false)):
		return
	tutorials[key] = true
	save()


func list_achievements() -> Array:
	## Catalog of known achievements (expand as Phaser adds more).
	return [
		{
			"id": "ACH_FIRST_DEATH",
			"title_key": "achievement.ACH_FIRST_DEATH.title",
			"desc_key": "achievement.ACH_FIRST_DEATH.desc",
		},
	]


func get_level_config(track_id: String) -> Dictionary:
	var raw = level_configs.get(track_id, {})
	if typeof(raw) != TYPE_DICTIONARY:
		return {}
	return (raw as Dictionary).duplicate(true)


func get_merged_level_config(track_id: String) -> Dictionary:
	## Defaults ⊕ per-track overrides (Phaser LevelConfigStore.getConfig).
	var base := LevelConfig.defaults()
	if track_id == "":
		return base
	var stored := get_level_config(track_id)
	if stored.is_empty():
		return base
	return LevelConfig.merge(base, stored)


func set_level_config(track_id: String, config: Dictionary) -> void:
	if track_id == "":
		return
	level_configs[track_id] = config.duplicate(true)
	save()


func clear_level_config(track_id: String) -> void:
	if level_configs.has(track_id):
		level_configs.erase(track_id)
		save()


func reset_progress() -> void:
	## Wipe starmap / currency / scores / achievements / tutorials; keep audio + language.
	starmap_unlocked = {
		"data_extractor": 1,
		"Grazer": 1,
		"burst_unlock": 1,
		"plasma_unlock_transfer": 1,
		"graze_1": 0,
		"heat_1": 0,
	}
	currency = {"blue": 200, "yellow": 0, "red": 0, "score": 0}
	scores = {}
	level_configs = {}
	achievements = []
	tutorials = {
		"introSeen": false,
		"grazeSeen": false,
		"dataIntroSeen": false,
		"settlementGuideSeen": false,
		"starMapGuideSeen": false,
	}
	settings["last_gear"] = 3
	save()

