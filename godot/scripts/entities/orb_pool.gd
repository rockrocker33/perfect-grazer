class_name OrbPool
extends Node2D
## Plasma energy orbs: scatter briefly, then home to the boss target.

signal boss_hit(score: float, damage: float, is_gem: bool)

const MAX_ORBS := 64
const COLLECT_DIST := 28.0

enum Kind { GOLD, GEM }

var pos_x := PackedFloat32Array()
var pos_y := PackedFloat32Array()
var vel_x := PackedFloat32Array()
var vel_y := PackedFloat32Array()
var wait := PackedFloat32Array()
var speed := PackedFloat32Array()
var score_v := PackedFloat32Array()
var kind := PackedInt32Array()
var alive := PackedByteArray()

var _free := PackedInt32Array()
var _active := 0
var _visuals: Array[Polygon2D] = []
var _boss: Node2D


func _ready() -> void:
	_alloc()


func _alloc() -> void:
	pos_x.resize(MAX_ORBS)
	pos_y.resize(MAX_ORBS)
	vel_x.resize(MAX_ORBS)
	vel_y.resize(MAX_ORBS)
	wait.resize(MAX_ORBS)
	speed.resize(MAX_ORBS)
	score_v.resize(MAX_ORBS)
	kind.resize(MAX_ORBS)
	alive.resize(MAX_ORBS)
	_free.resize(MAX_ORBS)
	_visuals.clear()
	for i in MAX_ORBS:
		alive[i] = 0
		_free[i] = MAX_ORBS - 1 - i
		var poly := Polygon2D.new()
		poly.polygon = PackedVector2Array([
			Vector2(0, -6), Vector2(5, 0), Vector2(0, 6), Vector2(-5, 0)
		])
		poly.visible = false
		poly.z_index = 20
		add_child(poly)
		_visuals.append(poly)
	_active = 0


func bind_boss(b: Node2D) -> void:
	_boss = b


func clear_all() -> void:
	for i in MAX_ORBS:
		if alive[i]:
			_kill(i)


func get_active_count() -> int:
	return _active


func spawn_gold(x: float, y: float, score: float) -> int:
	return _spawn(x, y, score, Kind.GOLD)


func spawn_gem(x: float, y: float, score: float = 50000.0) -> int:
	return _spawn(x, y, score, Kind.GEM)


func _spawn(x: float, y: float, score: float, k: Kind) -> int:
	if _free.is_empty():
		return -1
	var i: int = _free[_free.size() - 1]
	_free.resize(_free.size() - 1)
	pos_x[i] = x
	pos_y[i] = y
	var ang := randf() * TAU
	var force := randf_range(40.0, 110.0) if k == Kind.GEM else randf_range(25.0, 70.0)
	vel_x[i] = cos(ang) * force
	vel_y[i] = sin(ang) * force
	wait[i] = randf_range(0.28, 0.5)
	speed[i] = 700.0
	score_v[i] = score
	kind[i] = k
	alive[i] = 1
	_active += 1
	_sync(i)
	return i


func _kill(i: int) -> void:
	if not alive[i]:
		return
	alive[i] = 0
	_active = maxi(0, _active - 1)
	_free.append(i)
	_visuals[i].visible = false


func _sync(i: int) -> void:
	var v: Polygon2D = _visuals[i]
	v.position = Vector2(pos_x[i], pos_y[i])
	if kind[i] == Kind.GEM:
		v.color = Color(0.35, 1.0, 0.85, 0.95)
		v.scale = Vector2(1.35, 1.35)
	else:
		v.color = Color(1.0, 0.85, 0.2, 0.95)
		v.scale = Vector2(1.0, 1.0)
	v.visible = true


func _process(delta: float) -> void:
	if _active == 0 or GameState.is_paused:
		return
	var has_boss := is_instance_valid(_boss)
	var bx := 0.0
	var by := 0.0
	if has_boss:
		var bp: Vector2 = _boss.global_position
		bx = bp.x
		by = bp.y
	for i in MAX_ORBS:
		if not alive[i]:
			continue
		if wait[i] > 0.0:
			wait[i] -= delta
			# Scatter with drag.
			vel_x[i] *= 0.90
			vel_y[i] *= 0.90
			pos_x[i] += vel_x[i] * delta
			pos_y[i] += vel_y[i] * delta
			_sync(i)
			continue
		if not has_boss:
			_kill(i)
			continue
		var dx := bx - pos_x[i]
		var dy := by - pos_y[i]
		var dist_sq := dx * dx + dy * dy
		if dist_sq <= COLLECT_DIST * COLLECT_DIST:
			var sc := score_v[i]
			var dmg := sc * 0.02 if kind[i] == Kind.GEM else sc * 0.05
			var is_gem := kind[i] == Kind.GEM
			_kill(i)
			boss_hit.emit(sc, dmg, is_gem)
			continue
		var ang := atan2(dy, dx)
		speed[i] += delta * 900.0
		pos_x[i] += cos(ang) * speed[i] * delta
		pos_y[i] += sin(ang) * speed[i] * delta
		_sync(i)
