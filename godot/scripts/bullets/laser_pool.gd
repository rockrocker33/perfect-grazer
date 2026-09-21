class_name LaserPool
extends Node2D
## Warning -> beam lasers with manual segment-vs-circle collision.

signal player_hit

const MAX_LASERS := 48
const WARNING_SEC := 1.0
const FIRE_SEC := 0.45

enum Phase { FREE, WARNING, FIRING }

var origin_x := PackedFloat32Array()
var origin_y := PackedFloat32Array()
var ang := PackedFloat32Array()
var length := PackedFloat32Array()
var width := PackedFloat32Array()
var phase := PackedInt32Array()
var life := PackedFloat32Array()

var _free := PackedInt32Array()
var _active := 0
var _lines: Array[Line2D] = []
var _player: Node2D
var _hit_r := 4.0
var _invuln := false


func _ready() -> void:
	_alloc()


func _alloc() -> void:
	origin_x.resize(MAX_LASERS)
	origin_y.resize(MAX_LASERS)
	ang.resize(MAX_LASERS)
	length.resize(MAX_LASERS)
	width.resize(MAX_LASERS)
	phase.resize(MAX_LASERS)
	life.resize(MAX_LASERS)
	_free.resize(MAX_LASERS)
	_lines.clear()
	for i in MAX_LASERS:
		phase[i] = Phase.FREE
		_free[i] = MAX_LASERS - 1 - i
		var line := Line2D.new()
		line.width = 2.0
		line.default_color = Color(1, 0.2, 0.2, 0.0)
		line.visible = false
		line.z_index = 15
		add_child(line)
		_lines.append(line)
	_active = 0


func bind_player(p: Node2D, hit_r: float) -> void:
	_player = p
	_hit_r = hit_r


func set_invulnerable(v: bool) -> void:
	_invuln = v


func clear_all() -> void:
	for i in MAX_LASERS:
		if phase[i] != Phase.FREE:
			_kill(i)


func fire_lock_on(x: float, y: float, angle_rad: float, len: float = 1500.0) -> int:
	if _free.is_empty():
		return -1
	var i: int = _free[_free.size() - 1]
	_free.resize(_free.size() - 1)
	origin_x[i] = x
	origin_y[i] = y
	ang[i] = angle_rad
	length[i] = len
	width[i] = 50.0
	phase[i] = Phase.WARNING
	life[i] = 0.0
	_active += 1
	_sync(i)
	return i


func fire_fan(x: float, y: float, base_deg: float, count: int = 5, spread_deg: float = 60.0, len: float = 1500.0) -> void:
	if count <= 1:
		fire_lock_on(x, y, deg_to_rad(base_deg), len)
		return
	var step := spread_deg / float(count - 1)
	var start := base_deg - spread_deg * 0.5
	for n in count:
		fire_lock_on(x, y, deg_to_rad(start + step * n), len)


func get_active_count() -> int:
	return _active


func _kill(i: int) -> void:
	if phase[i] == Phase.FREE:
		return
	phase[i] = Phase.FREE
	_active = maxi(0, _active - 1)
	_free.append(i)
	_lines[i].visible = false


func _sync(i: int) -> void:
	var line: Line2D = _lines[i]
	var end := Vector2(origin_x[i], origin_y[i]) + Vector2.from_angle(ang[i]) * length[i]
	line.points = PackedVector2Array([Vector2(origin_x[i], origin_y[i]), end])
	match phase[i]:
		Phase.WARNING:
			var t := clampf(life[i] / WARNING_SEC, 0.0, 1.0)
			line.width = lerpf(48.0, 2.0, t)
			line.default_color = Color(1.0, 0.25, 0.25, lerpf(0.25, 0.7, t))
			line.visible = true
		Phase.FIRING:
			line.width = 18.0
			line.default_color = Color(0.75, 0.2, 1.0, 1.0)
			line.visible = true
		_:
			line.visible = false


func _physics_process(delta: float) -> void:
	if GameState.is_paused or _active == 0:
		return
	var has_player := is_instance_valid(_player)
	var px := 0.0
	var py := 0.0
	if has_player:
		var pp: Vector2 = _player.global_position
		px = pp.x
		py = pp.y
	var hit_once := false
	for i in MAX_LASERS:
		if phase[i] == Phase.FREE:
			continue
		life[i] += delta
		if phase[i] == Phase.WARNING:
			if life[i] >= WARNING_SEC:
				phase[i] = Phase.FIRING
				life[i] = 0.0
			_sync(i)
		elif phase[i] == Phase.FIRING:
			_sync(i)
			if has_player and not _invuln and not hit_once:
				if _segment_hits_circle(i, px, py, _hit_r):
					hit_once = true
					player_hit.emit()
			if life[i] >= FIRE_SEC:
				_kill(i)


func _segment_hits_circle(i: int, cx: float, cy: float, cr: float) -> bool:
	var ax := origin_x[i]
	var ay := origin_y[i]
	var bx := ax + cos(ang[i]) * length[i]
	var by := ay + sin(ang[i]) * length[i]
	var abx := bx - ax
	var aby := by - ay
	var ab_len2 := abx * abx + aby * aby
	if ab_len2 <= 0.0001:
		return false
	var t := clampf(((cx - ax) * abx + (cy - ay) * aby) / ab_len2, 0.0, 1.0)
	var px := ax + abx * t
	var py := ay + aby * t
	var dx := cx - px
	var dy := cy - py
	var beam_r := 9.0
	var sum := cr + beam_r
	return dx * dx + dy * dy <= sum * sum
