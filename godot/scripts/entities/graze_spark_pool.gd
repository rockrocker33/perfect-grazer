class_name GrazeSparkPool
extends Node2D
## Graze counter-attack sparks that fly to the boss (Phaser spawnGrazeAttackLine).

signal boss_hit(score: float, damage: float)

const MAX_SPARKS := 96
const HIT_DIST := 22.0
const SPEED := 4800.0

var pos_x := PackedFloat32Array()
var pos_y := PackedFloat32Array()
var score_v := PackedFloat32Array()
var icy := PackedByteArray()
var alive := PackedByteArray()

var _free := PackedInt32Array()
var _active := 0
var _visuals: Array[Line2D] = []
var _heads: Array[Polygon2D] = []
var _boss: Node2D


func _ready() -> void:
	_alloc()


func _alloc() -> void:
	pos_x.resize(MAX_SPARKS)
	pos_y.resize(MAX_SPARKS)
	score_v.resize(MAX_SPARKS)
	icy.resize(MAX_SPARKS)
	alive.resize(MAX_SPARKS)
	_free.resize(MAX_SPARKS)
	_visuals.clear()
	_heads.clear()
	for i in MAX_SPARKS:
		alive[i] = 0
		_free[i] = MAX_SPARKS - 1 - i
		var line := Line2D.new()
		line.width = 3.0
		line.visible = false
		line.z_index = 28
		add_child(line)
		_visuals.append(line)
		var head := Polygon2D.new()
		head.polygon = PackedVector2Array([
			Vector2(0, -3), Vector2(3, 0), Vector2(0, 3), Vector2(-3, 0)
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


func spawn(x: float, y: float, score: float, is_icy: bool = false) -> int:
	if _free.is_empty():
		return -1
	var i: int = _free[_free.size() - 1]
	_free.resize(_free.size() - 1)
	pos_x[i] = x
	pos_y[i] = y
	score_v[i] = score
	icy[i] = 1 if is_icy else 0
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
	_heads[i].visible = false


func _sync(i: int) -> void:
	var line: Line2D = _visuals[i]
	var head: Polygon2D = _heads[i]
	var p := Vector2(pos_x[i], pos_y[i])
	var ang := 0.0
	if is_instance_valid(_boss):
		ang = p.angle_to_point(_boss.global_position)
	var tail := p - Vector2(cos(ang), sin(ang)) * 28.0
	line.points = PackedVector2Array([tail - p, Vector2.ZERO])
	line.position = p
	if icy[i]:
		line.default_color = Color(0.35, 0.95, 1.0, 0.95)
		head.color = Color(0.7, 1.0, 1.0, 1.0)
	else:
		line.default_color = Color(1.0, 0.68, 0.12, 0.95)
		head.color = Color(1.0, 1.0, 1.0, 1.0)
	line.visible = true
	head.position = p
	head.visible = true


func _process(delta: float) -> void:
	if _active == 0 or GameState.is_paused:
		return
	if not is_instance_valid(_boss):
		clear_all()
		return
	var bp: Vector2 = _boss.global_position
	var bx := bp.x
	var by := bp.y
	var step := SPEED * delta
	for i in MAX_SPARKS:
		if not alive[i]:
			continue
		var dx := bx - pos_x[i]
		var dy := by - pos_y[i]
		var dist := sqrt(dx * dx + dy * dy)
		if dist <= HIT_DIST or dist <= step:
			var sc := score_v[i]
			var dmg := sc * 0.04
			_kill(i)
			boss_hit.emit(sc, dmg)
			continue
		var inv := 1.0 / dist
		pos_x[i] += dx * inv * step
		pos_y[i] += dy * inv * step
		_sync(i)
