class_name RingPattern
extends PatternBase


func _init() -> void:
	id = "RING"
	tier = "SPECIAL"


func spawn(pool: BulletPool, intensity: float, viewport: Vector2, _player: Node2D = null) -> void:
	var cx := viewport.x * 0.5
	var cy := viewport.y / 3.0
	if randf() < 0.3:
		cx = randf_range(100.0, viewport.x - 100.0)
		cy = randf_range(50.0, viewport.y * 0.5)
	var count := 24 + int(intensity * 12.0)
	var col := PatternBase.color_from_hex(0xFF00FF)
	var speeds := [180.0 + intensity * 60.0, 120.0 + intensity * 40.0]
	for idx in speeds.size():
		var spd: float = speeds[idx]
		var angle_offset := (idx * (360.0 / float(count))) / 2.0
		for i in count:
			var a := angle_offset + i * (360.0 / float(count))
			pool.fire(cx, cy, a, spd, col, BulletPool.Behavior.NORMAL, {"scale": 0.7, "radius": 5.0})
