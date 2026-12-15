class_name BouncePattern
extends PatternBase


func _init() -> void:
	id = "BOUNCE"
	tier = "ADVANCED"


func spawn(pool: BulletPool, intensity: float, viewport: Vector2, _player: Node2D = null) -> void:
	var col := PatternBase.color_from_hex(0xFFD700)
	var count := 5 + int(intensity * 2.0)
	for _i in count:
		var x := randf_range(40.0, viewport.x - 40.0)
		pool.fire(
			x, -20.0,
			randf_range(60.0, 120.0),
			220.0 + intensity * 80.0,
			col,
			BulletPool.Behavior.BOUNCE,
			{"bounce_count": 3 + int(intensity * 2.0), "scale": 0.85, "radius": 5.0}
		)
