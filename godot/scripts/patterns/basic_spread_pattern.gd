class_name BasicSpreadPattern
extends PatternBase


func _init() -> void:
	id = "BASIC_SPREAD"
	tier = "BASIC"


func spawn(pool: BulletPool, intensity: float, viewport: Vector2, _player: Node2D = null) -> void:
	var speed := 150.0 + intensity * 80.0
	var col := PatternBase.color_from_hex(0xADFF2F)
	for _i in 8:
		var edge := randi() % 3
		var x := 0.0
		var y := 0.0
		match edge:
			0:
				x = randf() * viewport.x
				y = -20.0
			1:
				x = -20.0
				y = randf() * viewport.y * 0.7
			2:
				x = viewport.x + 20.0
				y = randf() * viewport.y * 0.7
		var to_center := rad_to_deg(atan2(viewport.y * 0.5 - y, viewport.x * 0.5 - x))
		var angle := to_center + randf_range(-60.0, 60.0)
		pool.fire(x, y, angle, speed, col, BulletPool.Behavior.NORMAL, {"scale": 0.5, "radius": 4.0})
