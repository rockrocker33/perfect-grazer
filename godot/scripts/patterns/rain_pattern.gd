class_name RainPattern
extends PatternBase

var is_chaotic: bool = false


func _init(chaotic: bool = false) -> void:
	is_chaotic = chaotic
	id = "CHAOTIC_RAIN" if chaotic else "RAIN"
	tier = "ADVANCED" if chaotic else "BASIC"


func spawn(pool: BulletPool, intensity: float, viewport: Vector2, _player: Node2D = null) -> void:
	if is_chaotic:
		var count := 20 + int(intensity * 10.0)
		var col := PatternBase.color_from_hex(0x00FF00)
		for _i in count:
			pool.fire(
				randf() * viewport.x, -20.0,
				90.0 + randf_range(-20.0, 20.0),
				randf_range(300.0, 600.0),
				col
			)
	else:
		var count2 := (4 if randf() > 0.8 else 1) + int(ceil(intensity * 2.0))
		var col2 := PatternBase.color_from_hex(0x00BFFF)
		for _i in count2:
			pool.fire(
				randf() * viewport.x, -20.0,
				90.0 + randf_range(-5.0, 5.0),
				randf_range(300.0, 500.0),
				col2
			)
