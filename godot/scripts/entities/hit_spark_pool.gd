class_name HitSparkPool
extends Node2D
## Lightweight boss-hit sparks (Phaser hitSparks shower).

const MAX := 128

var _alive := PackedByteArray()
var _x := PackedFloat32Array()
var _y := PackedFloat32Array()
var _vx := PackedFloat32Array()
var _vy := PackedFloat32Array()
var _life := PackedFloat32Array()
var _max_life := PackedFloat32Array()
var _r := PackedFloat32Array()
var _g := PackedFloat32Array()
var _b := PackedFloat32Array()
var _free: Array[int] = []
var _active := 0


func _ready() -> void:
	_alive.resize(MAX)
	_x.resize(MAX)
	_y.resize(MAX)
	_vx.resize(MAX)
	_vy.resize(MAX)
	_life.resize(MAX)
	_max_life.resize(MAX)
	_r.resize(MAX)
	_g.resize(MAX)
	_b.resize(MAX)
	_free.clear()
	for i in MAX:
		_alive[i] = 0
		_free.append(i)
	z_index = 90


func get_active_count() -> int:
	return _active


func clear_all() -> void:
	for i in MAX:
		if _alive[i]:
			_kill(i)


func burst(at: Vector2, count: int = 18, big: bool = false) -> void:
	count = clampi(count, 1, 48)
	for _n in count:
		if _free.is_empty():
			return
		var i: int = _free[_free.size() - 1]
		_free.resize(_free.size() - 1)
		_alive[i] = 1
		_x[i] = at.x
		_y[i] = at.y
		var ang := randf_range(0.0, PI) # downward-ish shower
		var spd := randf_range(200.0, 500.0) * (1.35 if big else 1.0)
		_vx[i] = cos(ang) * spd
		_vy[i] = sin(ang) * spd
		_life[i] = randf_range(0.3, 0.6)
		_max_life[i] = _life[i]
		# white / gold / orange
		match randi() % 3:
			0:
				_r[i] = 1.0; _g[i] = 1.0; _b[i] = 1.0
			1:
				_r[i] = 1.0; _g[i] = 0.67; _b[i] = 0.0
			_:
				_r[i] = 1.0; _g[i] = 0.27; _b[i] = 0.0
		_active += 1
	queue_redraw()


func _kill(i: int) -> void:
	if not _alive[i]:
		return
	_alive[i] = 0
	_active = maxi(0, _active - 1)
	_free.append(i)


func _process(delta: float) -> void:
	if _active == 0 or GameState.is_paused:
		return
	var any := false
	for i in MAX:
		if not _alive[i]:
			continue
		any = true
		_life[i] -= delta
		if _life[i] <= 0.0:
			_kill(i)
			continue
		_vy[i] += 800.0 * delta
		_x[i] += _vx[i] * delta
		_y[i] += _vy[i] * delta
	if any:
		queue_redraw()


func _draw() -> void:
	for i in MAX:
		if not _alive[i]:
			continue
		var u := clampf(_life[i] / maxf(0.001, _max_life[i]), 0.0, 1.0)
		var rad := 1.2 + 2.4 * u
		draw_circle(Vector2(_x[i], _y[i]), rad, Color(_r[i], _g[i], _b[i], u))
