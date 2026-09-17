class_name DifficultyDirector
extends RefCounted
## Routes music spectrum events to patterns (mirrors Phaser DifficultyManager).

var schedule := {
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
}

## Phaser LevelConfigStore defaults: max bullets spawned per second by survival time.
var rate_stages: Array = [
	{"time": 0.0, "rate_cap": 8},
	{"time": 10.0, "rate_cap": 20},
	{"time": 20.0, "rate_cap": 40},
	{"time": 30.0, "rate_cap": 80},
]
var endless_ramp_start := 40.0
var endless_ramp_rate := 1.0


func apply_config(cfg: Dictionary) -> void:
	## Apply a LevelConfig dict (pattern schedule + rate stages + endless ramp).
	if cfg.has("pattern_schedule") and typeof(cfg["pattern_schedule"]) == TYPE_DICTIONARY:
		schedule = (cfg["pattern_schedule"] as Dictionary).duplicate(true)
	if cfg.has("difficulty_stages") and typeof(cfg["difficulty_stages"]) == TYPE_ARRAY:
		rate_stages = (cfg["difficulty_stages"] as Array).duplicate(true)
	if cfg.has("endless_ramp_start"):
		endless_ramp_start = float(cfg["endless_ramp_start"])
	if cfg.has("endless_ramp_rate"):
		endless_ramp_rate = float(cfg["endless_ramp_rate"])


func _enabled(pid: String, sec: float) -> bool:
	## Phaser isEnabled: start must be defined and >= 0 (-1 disables the pattern).
	if not schedule.has(pid):
		return false
	var start := float(schedule[pid])
	if start < 0.0:
		return false
	return sec >= start


func get_rate_cap(survival_sec: float) -> int:
	var cap := 80
	for stage in rate_stages:
		if survival_sec >= float(stage["time"]):
			cap = int(stage["rate_cap"])
		else:
			break
	if survival_sec > endless_ramp_start:
		cap += int(floor((survival_sec - endless_ramp_start) * endless_ramp_rate))
	return maxi(1, cap)


func is_sniper_ready(sec: float) -> bool:
	var start := float(schedule.get("SNIPER", -1.0))
	if start < 0.0:
		return false
	return sec >= start


## BPM → sniper interval (sec) and bullet count. Matches Phaser processSniperLogic.
static func sniper_params(bpm: float) -> Dictionary:
	var t := clampf((bpm - 80.0) / 100.0, 0.0, 1.0)
	var min_int := lerpf(3.0, 5.0, t)
	var max_int := lerpf(5.0, 10.0, t)
	var count := int(round(lerpf(16.0, 2.0, t)))
	return {
		"interval": randf_range(min_int, max_int),
		"count": maxi(1, mini(count, 12)),
	}


func is_pattern_unlocked(pid: String, sec: float) -> bool:
	return _enabled(pid, sec)


func spawn_sweep(pool: BulletPool, intensity: float, vp: Vector2, tree: SceneTree) -> int:
	return PatternLibrary.sweep(pool, intensity, vp, tree)


func spawn_cross_sweep(pool: BulletPool, intensity: float, vp: Vector2, tree: SceneTree) -> int:
	return PatternLibrary.cross_sweep(pool, intensity, vp, tree)


func handle_event(
	kind: StringName,
	intensity: float,
	survival_sec: float,
	pool: BulletPool,
	vp: Vector2,
	tree: SceneTree,
	lasers: LaserPool = null,
	player: Node2D = null
) -> int:
	var spawned := 0
	match String(kind):
		"KICK":
			if _enabled("RING", survival_sec) and randf() < 0.22:
				PatternLibrary.ring(pool, intensity, vp); spawned = 24
			elif _enabled("HOMING", survival_sec) and randf() < 0.3:
				PatternLibrary.homing(pool, intensity, vp); spawned = 4
			elif _enabled("PRISM", survival_sec) and randf() < 0.25:
				PatternLibrary.prism(pool, intensity, vp); spawned = 12
			elif _enabled("BASIC", survival_sec):
				PatternLibrary.basic_spread(pool, intensity, vp); spawned = 8
		"HAT":
			if lasers and player and _enabled("MULTI_LASER", survival_sec) and randf() < 0.28:
				_fire_laser(lasers, player, vp, true); spawned = 5
			elif _enabled("BOUNCE", survival_sec) and randf() < 0.25:
				PatternLibrary.bounce(pool, intensity, vp); spawned = 5
			elif _enabled("CHAOTIC_RAIN", survival_sec) and randf() < 0.3:
				PatternLibrary.rain(pool, intensity, vp, true); spawned = 20
			elif _enabled("DNA", survival_sec) and randf() < 0.2:
				PatternLibrary.dna(pool, intensity, vp); spawned = 20
			elif _enabled("RAIN", survival_sec):
				PatternLibrary.rain(pool, intensity, vp, false); spawned = 4
		"PAD":
			# Phaser DifficultyManager PAD: lock-on → CROSS_SWEEP → SWEEP → chaos CROSSFIRE → basic LASER.
			if lasers and player and _enabled("LOCK_ON_LASER", survival_sec) and randf() < 0.3:
				_fire_laser(lasers, player, vp, false); spawned = 1
			elif _enabled("CROSS_SWEEP", survival_sec) and randf() < 0.25:
				spawned = PatternLibrary.cross_sweep(pool, intensity, vp, tree)
			elif _enabled("SWEEP", survival_sec) and randf() < 0.3:
				spawned = PatternLibrary.sweep(pool, intensity, vp, tree)
			elif _enabled("CROSSFIRE", survival_sec) and randf() < 0.3:
				PatternLibrary.crossfire(pool, intensity, vp); spawned = 20
			elif _enabled("LASER", survival_sec):
				# Phaser "LASER" basic = light crossfire fan.
				PatternLibrary.crossfire(pool, intensity * 0.55, vp); spawned = 5
		"VOCAL":
			if _enabled("LOTUS", survival_sec) and randf() < 0.4:
				PatternLibrary.lotus(pool, intensity, vp, tree); spawned = 40
			elif _enabled("SPIRAL", survival_sec) and randf() < 0.35:
				PatternLibrary.spiral(pool, intensity, vp, tree); spawned = 60
			elif _enabled("GALAXY", survival_sec) and randf() < 0.35:
				PatternLibrary.galaxy(pool, intensity, vp); spawned = 40
			elif _enabled("MANDALA", survival_sec):
				PatternLibrary.mandala(pool, intensity, vp); spawned = 36
		"FALLBACK", "BEAT":
			if _enabled("BASIC", survival_sec):
				PatternLibrary.basic_spread(pool, intensity * 0.7, vp); spawned = 8
	return spawned


func _fire_laser(lasers: LaserPool, player: Node2D, vp: Vector2, multi: bool) -> void:
	var side := randi() % 4
	var buf := 40.0
	var x := 0.0
	var y := 0.0
	match side:
		0:
			x = randf_range(buf, vp.x - buf); y = buf
		1:
			x = randf_range(buf, vp.x - buf); y = vp.y - buf
		2:
			x = buf; y = randf_range(buf, vp.y - buf)
		_:
			x = vp.x - buf; y = randf_range(buf, vp.y - buf)
	var ang := Vector2(player.global_position.x - x, player.global_position.y - y).angle()
	if multi:
		lasers.fire_fan(x, y, rad_to_deg(ang), 5, 60.0, 1500.0)
	else:
		lasers.fire_lock_on(x, y, ang, 1500.0)
