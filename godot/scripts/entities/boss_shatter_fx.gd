class_name BossShatterFx
extends Node2D
## Phaser MainScene boss shatter: radial streak burst + expanding shockwave ring.

const MAX_STREAKS := 220

var _alive := PackedByteArray()
var _x := PackedFloat32Array()
var _y := PackedFloat32Array()
var _vx := PackedFloat32Array()
var _vy := PackedFloat32Array()
var _life := PackedFloat32Array()
var _max_life := PackedFloat32Array()
var _len := PackedFloat32Array()
var _r := PackedFloat32Array()
var _g := PackedFloat32Array()
var _b := PackedFloat32Array()
var _free: Array[int] = []
var _active := 0

var _shock_center := Vector2.ZERO
var _shock_radius := 0.0
var _shock_alpha := 0.0
var _shocking := false


func _ready() -> void:
	_alive.resize(MAX_STREAKS)
	_x.resize(MAX_STREAKS)
	_y.resize(MAX_STREAKS)
	_vx.resize(MAX_STREAKS)
	_vy.resize(MAX_STREAKS)
	_life.resize(MAX_STREAKS)
	_max_life.resize(MAX_STREAKS)
	_len.resize(MAX_STREAKS)
	_r.resize(MAX_STREAKS)
	_g.resize(MAX_STREAKS)
	_b.resize(MAX_STREAKS)
	_free.clear()
	for i in MAX_STREAKS:
		_alive[i] = 0
		_free.append(i)
	z_index = 100
	set_process(true)


func get_active_count() -> int:
	return _active


func is_shocking() -> bool:
	return _shocking


func clear_all() -> void:
	for i in MAX_STREAKS:
		if _alive[i]:
			_kill(i)
	_shocking = false
	_shock_alpha = 0.0
	queue_redraw()


func explode(at: Vector2, count: int = 180) -> void:
	## Phaser bossShatterParticles.explode(800) — fiery radial streaks.
	_shock_center = at
	_shock_radius = 20.0
	_shock_alpha = 1.0
	_shocking = true
	count = clampi(count, 40, MAX_STREAKS)
	for _n in count:
		if _free.is_empty():
			break
		var i: int = _free[_free.size() - 1]
		_free.resize(_free.size() - 1)
		_alive[i] = 1
		_x[i] = at.x
		_y[i] = at.y
		var ang := randf_range(0.0, TAU)
		var spd := randf_range(400.0, 2000.0)
		_vx[i] = cos(ang) * spd
		_vy[i] = sin(ang) * spd
		_life[i] = randf_range(0.55, 1.6)
		_max_life[i] = _life[i]
		_len[i] = randf_range(18.0, 52.0)
		match randi() % 4:
			0:
				_r[i] = 1.0; _g[i] = 0.67; _b[i] = 0.0
			1:
				_r[i] = 1.0; _g[i] = 0.33; _b[i] = 0.0
			2:
				_r[i] = 1.0; _g[i] = 0.8; _b[i] = 0.0
			_:
				_r[i] = 1.0; _g[i] = 0.0; _b[i] = 0.0
		_active += 1
	queue_redraw()


func _process(delta: float) -> void:
	var dirty := false
	if _shocking:
		_shock_radius = minf(700.0, _shock_radius + delta * 1100.0)
		_shock_alpha = maxf(0.0, _shock_alpha - delta * 1.65)
		if _shock_alpha <= 0.01:
			_shocking = false
			_shock_alpha = 0.0
		dirty = true
	for i in MAX_STREAKS:
		if not _alive[i]:
			continue
		_life[i] -= delta
		if _life[i] <= 0.0:
			_kill(i)
			dirty = true
			continue
		_x[i] += _vx[i] * delta
		_y[i] += _vy[i] * delta
		_vx[i] *= 0.985
		_vy[i] *= 0.985
		dirty = true
	if dirty:
		queue_redraw()


func _kill(i: int) -> void:
	if not _alive[i]:
		return
	_alive[i] = 0
	_free.append(i)
	_active = maxi(0, _active - 1)


func _draw() -> void:
	if _shocking and _shock_alpha > 0.0:
		draw_arc(_shock_center, _shock_radius, 0.0, TAU, 64, Color(1, 1, 1, _shock_alpha), 2.0, true)
		draw_arc(_shock_center, _shock_radius * 0.92, 0.0, TAU, 64, Color(1.0, 0.85, 0.4, _shock_alpha * 0.45), 4.0, true)
	for i in MAX_STREAKS:
		if not _alive[i]:
			continue
		var t := clampf(_life[i] / maxf(0.001, _max_life[i]), 0.0, 1.0)
		var spd := Vector2(_vx[i], _vy[i])
		var dir := spd.normalized() if spd.length_squared() > 1.0 else Vector2.RIGHT
		var half := dir * (_len[i] * (0.35 + 0.65 * t))
		var col := Color(_r[i], _g[i], _b[i], t)
		draw_line(Vector2(_x[i], _y[i]) - half, Vector2(_x[i], _y[i]) + half, col, 2.0 + 2.0 * t, true)
