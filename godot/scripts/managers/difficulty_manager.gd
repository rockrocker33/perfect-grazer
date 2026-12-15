class_name DifficultyManager
extends RefCounted
## Routes audio-like spawn events to patterns (simplified schedule for MVP).

var basic_spread := BasicSpreadPattern.new()
var rain := RainPattern.new(false)
var chaotic_rain := RainPattern.new(true)
var spiral := SpiralPattern.new()
var ring := RingPattern.new()
var homing := HomingPattern.new()
var bounce := BouncePattern.new()

## Seconds -> enabled pattern ids (mirrors LevelConfig schedule loosely)
var schedule := {
	"BASIC": {"start": 0.0},
	"RAIN": {"start": 0.0},
	"SPIRAL": {"start": 15.0},
	"RING": {"start": 20.0},
	"HOMING": {"start": 25.0},
	"BOUNCE": {"start": 30.0},
	"CHAOTIC_RAIN": {"start": 40.0},
}


func is_enabled(pid: String, survival_sec: float) -> bool:
	if not schedule.has(pid):
		return false
	var sched: Dictionary = schedule[pid]
	var start: float = float(sched.get("start", -1.0))
	if start < 0.0 or survival_sec < start:
		return false
	if sched.has("end") and float(sched.end) >= 0.0 and survival_sec > float(sched.end):
		return false
	return true


func handle_event(
	type: String,
	intensity: float,
	survival_sec: float,
	pool: BulletPool,
	viewport: Vector2,
	player: Node2D
) -> int:
	var spawned := 0
	match type:
		"KICK":
			if is_enabled("RING", survival_sec) and randf() < 0.2:
				ring.spawn(pool, intensity, viewport, player)
				spawned = 24
			elif is_enabled("HOMING", survival_sec) and randf() < 0.3:
				homing.spawn(pool, intensity, viewport, player)
				spawned = 4
			elif is_enabled("BASIC", survival_sec):
				basic_spread.spawn(pool, intensity, viewport, player)
				spawned = 8
		"HAT":
			if is_enabled("BOUNCE", survival_sec) and randf() < 0.25:
				bounce.spawn(pool, intensity, viewport, player)
				spawned = 5
			elif is_enabled("CHAOTIC_RAIN", survival_sec) and randf() < 0.3:
				chaotic_rain.spawn(pool, intensity, viewport, player)
				spawned = 20
			elif is_enabled("RAIN", survival_sec):
				rain.spawn(pool, intensity, viewport, player)
				spawned = 4
		"PAD":
			if is_enabled("SPIRAL", survival_sec):
				spiral.spawn(pool, intensity, viewport, player)
				spawned = 60
			elif is_enabled("BASIC", survival_sec):
				basic_spread.spawn(pool, intensity, viewport, player)
				spawned = 8
		"SNARE":
			if is_enabled("RING", survival_sec):
				ring.spawn(pool, intensity, viewport, player)
				spawned = 24
			elif is_enabled("HOMING", survival_sec):
				homing.spawn(pool, intensity, viewport, player)
				spawned = 4
	return spawned
