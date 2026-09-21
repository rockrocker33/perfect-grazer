class_name DeathBurst
extends Node2D
## Player death particle burst (Phaser grazeParticles.explode on hit).

const COUNT := 48
var _life := 0.55
var _pts: Array[Vector2] = []
var _vel: Array[Vector2] = []
var _cols: Array[Color] = []


func play_at(at: Vector2) -> void:
	global_position = at
	z_index = 60
	_pts.clear()
	_vel.clear()
	_cols.clear()
	for i in COUNT:
		_pts.append(Vector2.ZERO)
		var ang := randf() * TAU
		var sp := randf_range(120.0, 520.0)
		_vel.append(Vector2(cos(ang), sin(ang)) * sp)
		var warm := randf() > 0.45
		_cols.append(Color(1.0, 0.85, 0.2, 1.0) if warm else Color(0.2, 1.0, 1.0, 1.0))
	_life = 0.55
	queue_redraw()
	set_process(true)


func _process(delta: float) -> void:
	if _life <= 0.0:
		set_process(false)
		queue_free()
		return
	_life -= delta
	for i in _pts.size():
		_pts[i] += _vel[i] * delta
		_vel[i] *= 0.92
	queue_redraw()


func _draw() -> void:
	if _life <= 0.0:
		return
	var a := clampf(_life / 0.55, 0.0, 1.0)
	for i in _pts.size():
		var c := _cols[i]
		c.a = a
		draw_circle(_pts[i], 2.0 + a * 2.5, c)
		draw_circle(_pts[i], 1.0, Color(1, 1, 1, a))
