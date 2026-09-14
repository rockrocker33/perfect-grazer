class_name DifficultyDirector
extends RefCounted
## Routes music spectrum events to patterns (mirrors Phaser DifficultyManager).

var schedule := {
	"BASIC": 0.0,
	"RAIN": 0.0,
	"SPIRAL": 12.0,
	"RING": 18.0,
	"HOMING": 22.0,
	"BOUNCE": 28.0,
	"WAVE": 20.0,
	"LOTUS": 35.0,
	"SWEEP": 30.0,
	"CROSSFIRE": 25.0,
	"GALAXY": 40.0,
	"DNA": 45.0,
	"PRISM": 32.0,
	"MANDALA": 50.0,
	"CHAOTIC_RAIN": 38.0,
}


func _enabled(pid: String, sec: float) -> bool:
	return sec >= float(schedule.get(pid, 9999.0))


func handle_event(kind: StringName, intensity: float, survival_sec: float, pool: BulletPool, vp: Vector2, tree: SceneTree) -> int:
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
			if _enabled("BOUNCE", survival_sec) and randf() < 0.25:
				PatternLibrary.bounce(pool, intensity, vp); spawned = 5
			elif _enabled("CHAOTIC_RAIN", survival_sec) and randf() < 0.3:
				PatternLibrary.rain(pool, intensity, vp, true); spawned = 20
			elif _enabled("DNA", survival_sec) and randf() < 0.2:
				PatternLibrary.dna(pool, intensity, vp); spawned = 20
			elif _enabled("RAIN", survival_sec):
				PatternLibrary.rain(pool, intensity, vp, false); spawned = 4
		"PAD":
			if _enabled("SPIRAL", survival_sec) and randf() < 0.4:
				PatternLibrary.spiral(pool, intensity, vp, tree); spawned = 60
			elif _enabled("SWEEP", survival_sec) and randf() < 0.3:
				PatternLibrary.sweep(pool, intensity, vp, tree); spawned = 60
			elif _enabled("CROSSFIRE", survival_sec) and randf() < 0.35:
				PatternLibrary.crossfire(pool, intensity, vp); spawned = 12
			elif _enabled("WAVE", survival_sec):
				PatternLibrary.wave(pool, intensity, vp); spawned = 15
		"VOCAL":
			if _enabled("LOTUS", survival_sec) and randf() < 0.4:
				PatternLibrary.lotus(pool, intensity, vp, tree); spawned = 40
			elif _enabled("GALAXY", survival_sec) and randf() < 0.35:
				PatternLibrary.galaxy(pool, intensity, vp); spawned = 40
			elif _enabled("MANDALA", survival_sec):
				PatternLibrary.mandala(pool, intensity, vp); spawned = 36
		"FALLBACK", "BEAT":
			if _enabled("BASIC", survival_sec):
				PatternLibrary.basic_spread(pool, intensity * 0.7, vp); spawned = 8
	return spawned
