class_name Starfield
extends Node2D
## Lightweight parallax starfield drawn with MultiMesh (no per-star nodes).

const STAR_COUNT := 200

var _stars: Array[Dictionary] = []
var _multimesh: MultiMesh
var _instance: MultiMeshInstance2D
var _speed_boost: float = 1.0


func _ready() -> void:
	var mesh := QuadMesh.new()
	mesh.size = Vector2(2, 2)
	_multimesh = MultiMesh.new()
	_multimesh.transform_format = MultiMesh.TRANSFORM_2D
	_multimesh.use_colors = true
	_multimesh.mesh = mesh
	_multimesh.instance_count = STAR_COUNT
	_instance = MultiMeshInstance2D.new()
	_instance.multimesh = _multimesh
	_instance.z_index = -10
	add_child(_instance)
	_respawn_all()
	get_viewport().size_changed.connect(_respawn_all)


func set_speed_boost(v: float) -> void:
	_speed_boost = v


func _respawn_all() -> void:
	_stars.clear()
	var size := get_viewport().get_visible_rect().size
	for i in STAR_COUNT:
		var z := randf_range(0.2, 1.0)
		_stars.append({
			"x": randf() * size.x,
			"y": randf() * size.y,
			"z": z,
			"speed": 20.0 + z * 80.0,
		})
		_sync(i)


func _process(delta: float) -> void:
	if GameState.is_paused:
		return
	var size := get_viewport().get_visible_rect().size
	for i in STAR_COUNT:
		var s: Dictionary = _stars[i]
		s.y += s.speed * _speed_boost * delta
		if s.y > size.y:
			s.y = -2.0
			s.x = randf() * size.x
		_stars[i] = s
		_sync(i)


func _sync(i: int) -> void:
	var s: Dictionary = _stars[i]
	var scale: float = float(s.z) * 1.5
	var xf := Transform2D(Vector2(scale, 0.0), Vector2(0.0, scale), Vector2(float(s.x), float(s.y)))
	_multimesh.set_instance_transform_2d(i, xf)
	var a: float = 0.3 + float(s.z) * 0.7
	_multimesh.set_instance_color(i, Color(0.7, 0.85, 1.0, a))
