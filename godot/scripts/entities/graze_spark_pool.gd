class_name GrazeSparkPool
extends Node2D
## Graze counter-attack sparks (normal / ice eject / ice-fire bezier).

signal boss_hit(score: float, damage: float, mode: int)

enum Mode { NORMAL, ICE, FIRE }

const MAX_SPARKS := 96
const HIT_DIST := 22.0
const SPEED_NORMAL := 4800.0
const SPEED_ICE := 2000.0

var pos_x := PackedFloat32Array()
var pos_y := PackedFloat32Array()
var score_v := PackedFloat32Array()
var mode_v := PackedInt32Array()
var phase := PackedInt32Array() # ICE: 0 eject, 1 aim, 2 fly
var timer := PackedFloat32Array()
var vel_x := PackedFloat32Array()
var vel_y := PackedFloat32Array()
var ctrl_x := PackedFloat32Array()
var ctrl_y := PackedFloat32Array()
var start_x := PackedFloat32Array()
var start_y := PackedFloat32Array()
var t_v := PackedFloat32Array()
var speed_t := PackedFloat32Array()
var alive := PackedByteArray()

var _free := PackedInt32Array()
var _active := 0
var _visuals: Array[Line2D] = []
var _heads: Array[Polygon2D] = []
var _trails: Array[Line2D] = []
var _boss: Node2D


func _ready() -> void:
	_alloc()


func _alloc() -> void:
	pos_x.resize(MAX_SPARKS)
	pos_y.resize(MAX_SPARKS)
	score_v.resize(MAX_SPARKS)
	mode_v.resize(MAX_SPARKS)
	phase.resize(MAX_SPARKS)
	timer.resize(MAX_SPARKS)
	vel_x.resize(MAX_SPARKS)
	vel_y.resize(MAX_SPARKS)
	ctrl_x.resize(MAX_SPARKS)
	ctrl_y.resize(MAX_SPARKS)
	start_x.resize(MAX_SPARKS)
	start_y.resize(MAX_SPARKS)
	t_v.resize(MAX_SPARKS)
	speed_t.resize(MAX_SPARKS)
	alive.resize(MAX_SPARKS)
	_free.resize(MAX_SPARKS)
	_visuals.clear()
	_heads.clear()
	_trails.clear()
	for i in MAX_SPARKS:
		alive[i] = 0
		_free[i] = MAX_SPARKS - 1 - i
		var trail := Line2D.new()
		trail.width = 3.0
		trail.default_color = Color(1.0, 0.35, 0.08, 0.85)
		trail.visible = false
		trail.z_index = 27
		add_child(trail)
		_trails.append(trail)
		var line := Line2D.new()
		line.width = 3.0
		line.visible = false
		line.z_index = 28
		add_child(line)
		_visuals.append(line)
		var head := Polygon2D.new()
		head.polygon = PackedVector2Array([
			Vector2(0, -5), Vector2(4, 0), Vector2(0, 5), Vector2(-4, 0)
		])
		head.visible = false
		head.z_index = 29
		add_child(head)
		_heads.append(head)
	_active = 0


func bind_boss(b: Node2D) -> void:
	_boss = b


func clear_all() -> void:
	for i in MAX_SPARKS:
		if alive[i]:
			_kill(i)


func get_active_count() -> int:
	return _active


## mode: Mode.NORMAL / ICE / FIRE. `is_icy` kept for older call sites.
func spawn(x: float, y: float, score: float, mode_or_icy = false) -> int:
	if _free.is_empty():
		return -1
	var mode := Mode.NORMAL
	if typeof(mode_or_icy) == TYPE_BOOL:
		mode = Mode.ICE if mode_or_icy else Mode.NORMAL
	else:
		mode = int(mode_or_icy)
	var i: int = _free[_free.size() - 1]
	_free.resize(_free.size() - 1)
	pos_x[i] = x
	pos_y[i] = y
	start_x[i] = x
	start_y[i] = y
	score_v[i] = score
	mode_v[i] = mode
	phase[i] = 0
	timer[i] = 0.0
	t_v[i] = 0.0
	vel_x[i] = 0.0
	vel_y[i] = 0.0
	alive[i] = 1
	_active += 1

	if mode == Mode.ICE:
		var eject_ang := randf() * TAU
		var eject_dist := randf_range(40.0, 70.0)
		vel_x[i] = cos(eject_ang) * eject_dist / 0.2
		vel_y[i] = sin(eject_ang) * eject_dist / 0.2
		timer[i] = 0.2
		phase[i] = 0
	elif mode == Mode.FIRE:
		if is_instance_valid(_boss):
			var bp: Vector2 = _boss.global_position
			var to_boss := bp - Vector2(x, y)
			var base := to_boss.angle()
			var side := 1.0 if randf() > 0.5 else -1.0
			var spread := base + side * (PI * 0.4 + randf() * 0.6)
			var offset := to_boss.length() * 0.5
			ctrl_x[i] = x + cos(spread) * offset
			ctrl_y[i] = y + sin(spread) * offset
			var dur := 0.125 + randf() * 0.075
			speed_t[i] = 1.0 / maxf(0.05, dur)
		else:
			speed_t[i] = 8.0

	_sync(i)
	return i


func _kill(i: int) -> void:
	if not alive[i]:
		return
	alive[i] = 0
	_active = maxi(0, _active - 1)
	_free.append(i)
	_visuals[i].visible = false
	_heads[i].visible = false
	_trails[i].visible = false
	_trails[i].clear_points()


func _sync(i: int) -> void:
	var line: Line2D = _visuals[i]
	var head: Polygon2D = _heads[i]
	var trail: Line2D = _trails[i]
	var p := Vector2(pos_x[i], pos_y[i])
	var ang := 0.0
	if mode_v[i] == Mode.FIRE and t_v[i] > 0.0 and t_v[i] < 1.0:
		var nxt := _bezier(i, minf(1.0, t_v[i] + 0.02))
		ang = p.angle_to_point(nxt)
	elif is_instance_valid(_boss):
		ang = p.angle_to_point(_boss.global_position)
	elif mode_v[i] == Mode.ICE and phase[i] == 0:
		ang = atan2(vel_y[i], vel_x[i])

	match mode_v[i]:
		Mode.ICE:
			line.visible = false
			trail.visible = false
			head.polygon = PackedVector2Array([
				Vector2(0, -10), Vector2(5, 0), Vector2(0, 10), Vector2(-5, 0)
			])
			head.color = Color(0.2, 1.0, 1.0, 0.95)
			head.rotation = ang - PI * 0.5
			head.position = p
			head.visible = true
		Mode.FIRE:
			line.width = 2.0
			line.default_color = Color(1.0, 0.9, 0.85, 0.95)
			line.points = PackedVector2Array([Vector2(-10, 0), Vector2.ZERO])
			line.position = p
			line.rotation = ang
			line.visible = true
			head.polygon = PackedVector2Array([
				Vector2(0, -3), Vector2(3, 0), Vector2(0, 3), Vector2(-3, 0)
			])
			head.color = Color(1.0, 1.0, 1.0, 1.0)
			head.rotation = 0.0
			head.position = p
			head.visible = true
			trail.default_color = Color(1.0, 0.35, 0.05, 0.9)
			trail.width = 3.0
			trail.add_point(p)
			if trail.get_point_count() > 18:
				trail.remove_point(0)
			trail.visible = trail.get_point_count() > 1
		_:
			trail.visible = false
			line.width = 3.0
			line.default_color = Color(1.0, 0.68, 0.12, 0.95)
			var tail := Vector2(-28.0, 0.0)
			line.points = PackedVector2Array([tail, Vector2.ZERO])
			line.position = p
			line.rotation = ang
			line.visible = true
			head.polygon = PackedVector2Array([
				Vector2(0, -3), Vector2(3, 0), Vector2(0, 3), Vector2(-3, 0)
			])
			head.color = Color(1.0, 1.0, 1.0, 1.0)
			head.rotation = 0.0
			head.position = p
			head.visible = true


func _bezier(i: int, t: float) -> Vector2:
	var u := 1.0 - t
	var bx := _boss.global_position.x if is_instance_valid(_boss) else start_x[i]
	var by := _boss.global_position.y if is_instance_valid(_boss) else start_y[i]
	return Vector2(
		u * u * start_x[i] + 2.0 * u * t * ctrl_x[i] + t * t * bx,
		u * u * start_y[i] + 2.0 * u * t * ctrl_y[i] + t * t * by
	)


func _hit(i: int) -> void:
	var sc := score_v[i]
	var dmg := sc * 0.04
	var mode := int(mode_v[i])
	_kill(i)
	boss_hit.emit(sc, dmg, mode)


func _process(delta: float) -> void:
	if _active == 0 or GameState.is_paused:
		return
	if not is_instance_valid(_boss):
		clear_all()
		return
	var bp: Vector2 = _boss.global_position
	for i in MAX_SPARKS:
		if not alive[i]:
			continue
		match mode_v[i]:
			Mode.FIRE:
				t_v[i] = minf(1.0, t_v[i] + speed_t[i] * delta)
				var p := _bezier(i, t_v[i])
				pos_x[i] = p.x
				pos_y[i] = p.y
				var dx := bp.x - pos_x[i]
				var dy := bp.y - pos_y[i]
				if t_v[i] >= 0.999 or dx * dx + dy * dy <= HIT_DIST * HIT_DIST:
					_hit(i)
				else:
					_sync(i)
			Mode.ICE:
				_process_ice(i, delta, bp)
			_:
				_process_normal(i, delta, bp)


func _process_normal(i: int, delta: float, bp: Vector2) -> void:
	var step := SPEED_NORMAL * delta
	var dx := bp.x - pos_x[i]
	var dy := bp.y - pos_y[i]
	var dist := sqrt(dx * dx + dy * dy)
	if dist <= HIT_DIST or dist <= step:
		_hit(i)
		return
	var inv := 1.0 / dist
	pos_x[i] += dx * inv * step
	pos_y[i] += dy * inv * step
	_sync(i)


func _process_ice(i: int, delta: float, bp: Vector2) -> void:
	if phase[i] == 0:
		# Eject outwards.
		pos_x[i] += vel_x[i] * delta
		pos_y[i] += vel_y[i] * delta
		timer[i] -= delta
		if timer[i] <= 0.0:
			phase[i] = 1
			timer[i] = 0.3
			vel_x[i] = 0.0
			vel_y[i] = 0.0
		_sync(i)
		return
	if phase[i] == 1:
		# Hover / aim at boss.
		timer[i] -= delta
		_sync(i)
		if timer[i] <= 0.0:
			phase[i] = 2
		return
	# Fly to boss.
	var step := SPEED_ICE * delta
	var dx := bp.x - pos_x[i]
	var dy := bp.y - pos_y[i]
	var dist := sqrt(dx * dx + dy * dy)
	if dist <= HIT_DIST or dist <= step:
		_hit(i)
		return
	var inv := 1.0 / dist
	pos_x[i] += dx * inv * step
	pos_y[i] += dy * inv * step
	_sync(i)
