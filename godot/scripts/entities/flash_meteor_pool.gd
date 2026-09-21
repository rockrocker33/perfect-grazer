class_name FlashMeteorPool
extends Node2D
## Flash counter-attack meteors that curve toward the boss (Phaser spawnFlashComboMeteor).

signal boss_hit(score: float, damage: float)

const MAX_METEORS := 64
const HIT_DIST := 24.0

var pos_x := PackedFloat32Array()
var pos_y := PackedFloat32Array()
var start_x := PackedFloat32Array()
var start_y := PackedFloat32Array()
var ctrl_x := PackedFloat32Array()
var ctrl_y := PackedFloat32Array()
var t_v := PackedFloat32Array()
var speed_t := PackedFloat32Array()
var score_v := PackedFloat32Array()
var alive := PackedByteArray()
var hue := PackedInt32Array()

var _free := PackedInt32Array()
var _active := 0
var _cores: Array[Polygon2D] = []
var _halos: Array[Polygon2D] = []
var _boss: Node2D

const CORE_COLORS := [
	Color(1.0, 0.25, 0.2),
	Color(0.2, 0.45, 1.0),
	Color(0.25, 1.0, 0.35),
	Color(0.75, 0.25, 1.0),
	Color(1.0, 1.0, 0.25),
	Color(1.0, 1.0, 1.0),
]


func _ready() -> void:
	_alloc()


func _alloc() -> void:
	pos_x.resize(MAX_METEORS)
	pos_y.resize(MAX_METEORS)
	start_x.resize(MAX_METEORS)
	start_y.resize(MAX_METEORS)
	ctrl_x.resize(MAX_METEORS)
	ctrl_y.resize(MAX_METEORS)
	t_v.resize(MAX_METEORS)
	speed_t.resize(MAX_METEORS)
	score_v.resize(MAX_METEORS)
	alive.resize(MAX_METEORS)
	hue.resize(MAX_METEORS)
	_free.resize(MAX_METEORS)
	_cores.clear()
	_halos.clear()
	for i in MAX_METEORS:
		alive[i] = 0
		_free[i] = MAX_METEORS - 1 - i
		var halo := Polygon2D.new()
		halo.polygon = PackedVector2Array([
			Vector2(0, -8), Vector2(8, 0), Vector2(0, 8), Vector2(-8, 0)
		])
		halo.color = Color(1.0, 0.7, 0.15, 0.55)
		halo.visible = false
		halo.z_index = 26
		add_child(halo)
		_halos.append(halo)
		var core := Polygon2D.new()
		core.polygon = PackedVector2Array([
			Vector2(0, -4), Vector2(4, 0), Vector2(0, 4), Vector2(-4, 0)
		])
		core.visible = false
		core.z_index = 27
		add_child(core)
		_cores.append(core)
	_active = 0


func bind_boss(b: Node2D) -> void:
	_boss = b


func clear_all() -> void:
	for i in MAX_METEORS:
		if alive[i]:
			_kill(i)


func get_active_count() -> int:
	return _active


func spawn(x: float, y: float, score: float, initial_angle: float = -9999.0) -> int:
	if _free.is_empty() or not is_instance_valid(_boss):
		return -1
	var i: int = _free[_free.size() - 1]
	_free.resize(_free.size() - 1)
	var bp: Vector2 = _boss.global_position
	start_x[i] = x
	start_y[i] = y
	pos_x[i] = x
	pos_y[i] = y
	var ang := initial_angle
	if ang <= -9000.0:
		ang = atan2(bp.y - y, bp.x - x) + PI + randf_range(-0.6, 0.6)
	else:
		ang += randf_range(-0.6, 0.6)
	var spread := randf_range(150.0, 400.0)
	ctrl_x[i] = x + cos(ang) * spread
	ctrl_y[i] = y + sin(ang) * spread
	t_v[i] = 0.0
	var dist := Vector2(x, y).distance_to(bp)
	# Match Phaser ~1200 px/s plus curve padding.
	var dur := (dist / 2000.0) + 0.12 + randf() * 0.08
	speed_t[i] = 1.0 / maxf(0.08, dur)
	score_v[i] = score
	hue[i] = randi() % CORE_COLORS.size()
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
	_cores[i].visible = false
	_halos[i].visible = false


func _bezier(i: int, t: float) -> Vector2:
	var u := 1.0 - t
	var bx: float = _boss.global_position.x if is_instance_valid(_boss) else start_x[i]
	var by: float = _boss.global_position.y if is_instance_valid(_boss) else start_y[i]
	var x := u * u * start_x[i] + 2.0 * u * t * ctrl_x[i] + t * t * bx
	var y := u * u * start_y[i] + 2.0 * u * t * ctrl_y[i] + t * t * by
	return Vector2(x, y)


func _sync(i: int) -> void:
	var p := Vector2(pos_x[i], pos_y[i])
	_cores[i].position = p
	_cores[i].color = CORE_COLORS[hue[i]]
	_cores[i].visible = true
	_halos[i].position = p
	_halos[i].rotation += 0.2
	_halos[i].visible = true


func _process(delta: float) -> void:
	if _active == 0 or GameState.is_paused:
		return
	if not is_instance_valid(_boss):
		clear_all()
		return
	var bp: Vector2 = _boss.global_position
	for i in MAX_METEORS:
		if not alive[i]:
			continue
		t_v[i] = minf(1.0, t_v[i] + speed_t[i] * delta)
		var p := _bezier(i, t_v[i])
		pos_x[i] = p.x
		pos_y[i] = p.y
		var dx := bp.x - pos_x[i]
		var dy := bp.y - pos_y[i]
		if t_v[i] >= 0.999 or dx * dx + dy * dy <= HIT_DIST * HIT_DIST:
			var sc := score_v[i]
			var dmg := sc * 0.05
			_kill(i)
			boss_hit.emit(sc, dmg)
			continue
		_sync(i)
