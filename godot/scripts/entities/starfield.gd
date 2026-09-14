class_name Starfield
extends Node2D

const STAR_COUNT := 220
var _stars: Array[Dictionary] = []
var _mm: MultiMesh
var _speed := 1.0


func _ready() -> void:
	_mm = MultiMesh.new()
	_mm.transform_format = MultiMesh.TRANSFORM_2D
	_mm.use_colors = true
	var mesh := QuadMesh.new()
	mesh.size = Vector2(2, 2)
	_mm.mesh = mesh
	_mm.instance_count = STAR_COUNT
	var mmi := MultiMeshInstance2D.new()
	mmi.multimesh = _mm
	mmi.z_index = -20
	add_child(mmi)
	_respawn()
	get_viewport().size_changed.connect(_respawn)


func set_speed_boost(v: float) -> void:
	_speed = v


func _respawn() -> void:
	_stars.clear()
	var size := get_viewport().get_visible_rect().size
	for i in STAR_COUNT:
		var z := randf_range(0.2, 1.0)
		_stars.append({"x": randf() * size.x, "y": randf() * size.y, "z": z, "speed": 20.0 + z * 90.0})
		_sync(i)


func _process(delta: float) -> void:
	if GameState.is_paused:
		return
	var size := get_viewport().get_visible_rect().size
	for i in STAR_COUNT:
		var s: Dictionary = _stars[i]
		s.y = float(s.y) + float(s.speed) * _speed * delta
		if float(s.y) > size.y:
			s.y = -2.0
			s.x = randf() * size.x
		_stars[i] = s
		_sync(i)


func _sync(i: int) -> void:
	var s: Dictionary = _stars[i]
	var sc := float(s.z) * 1.5
	_mm.set_instance_transform_2d(i, Transform2D(Vector2(sc, 0), Vector2(0, sc), Vector2(float(s.x), float(s.y))))
	_mm.set_instance_color(i, Color(0.7, 0.85, 1.0, 0.3 + float(s.z) * 0.7))
