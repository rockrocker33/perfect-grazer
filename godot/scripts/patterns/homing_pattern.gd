class_name HomingPattern
extends PatternBase


func _init() -> void:
	id = "HOMING"
	tier = "ADVANCED"


func spawn(pool: BulletPool, intensity: float, viewport: Vector2, player: Node2D = null) -> void:
	var col := PatternBase.color_from_hex(0xFF4500)
	var count := 4 + int(intensity * 2.0)
	var speed := 160.0 + intensity * 40.0
	for i in count:
		var x := viewport.x * (0.2 + 0.6 * (float(i) / maxf(1.0, float(count - 1))))
		pool.fire(
			x, -30.0, 90.0, speed, col, BulletPool.Behavior.HOMING,
			{"scale": 0.9, "turn_rate": 0.04, "homing_duration": 2.5, "radius": 6.0}
		)
