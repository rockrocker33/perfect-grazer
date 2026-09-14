class_name GrazeBurst
extends Node2D
## Local graze shower (Phaser grazeCore flash + grazeParticles).

const COUNT := 18
var _life := 0.55
var _core_life := 0.1
var _pts: Array[Vector2] = []
var _vel: Array[Vector2] = []
var _cols: Array[Color] = []
var _intensity := 12


func play_at(at: Vector2, intensity: int = 12) -> void:
	global_position = at
	z_index = 55
	_intensity = clampi(intensity, 6, 36)
	_pts.clear()
	_vel.clear()
	_cols.clear()
	for _i in _intensity:
		_pts.append(Vector2.ZERO)
		var ang := randf() * TAU
		var sp := randf_range(350.0, 750.0)
		_vel.append(Vector2(cos(ang), sin(ang)) * sp)
		var roll := randf()
		if roll < 0.34:
			_cols.append(Color(1, 1, 1, 1))
		elif roll < 0.67:
			_cols.append(Color(1, 1, 0, 1))
		else:
			_cols.append(Color(1.0, 0.533, 0.0, 1))
	_life = 0.55
	_core_life = 0.1
	queue_redraw()
	set_process(true)


func _process(delta: float) -> void:
	if _life <= 0.0 and _core_life <= 0.0:
		set_process(false)
		queue_free()
		return
	_life = maxf(0.0, _life - delta)
	_core_life = maxf(0.0, _core_life - delta)
	for i in _pts.size():
		_pts[i] += _vel[i] * delta
		_vel[i].y += 500.0 * delta # Phaser gravityY
		_vel[i] *= 0.96
	queue_redraw()


func _draw() -> void:
	if _core_life > 0.0:
		var ca := clampf(_core_life / 0.1, 0.0, 1.0)
		draw_circle(Vector2.ZERO, 10.0 * ca, Color(1, 1, 1, ca))
		draw_circle(Vector2.ZERO, 4.0 * ca, Color(1, 1, 0.85, ca))
	if _life <= 0.0:
		return
	var a := clampf(_life / 0.55, 0.0, 1.0)
	for i in _pts.size():
		var c := _cols[i]
		c.a = a
		draw_circle(_pts[i], 1.5 + a * 1.5, c)
		draw_circle(_pts[i], 0.8, Color(1, 1, 1, a * 0.85))
