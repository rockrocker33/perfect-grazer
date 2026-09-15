class_name Starfield
extends Node2D
## Matrix-rain background (Phaser MainScene.renderBackgroundGrid).

const DROP_COUNT := 160

var _drops: Array[Dictionary] = []
var _speed := 1.0
var _overload_mode := false
var _vp := Vector2(1280, 720)


func _ready() -> void:
	z_index = -20
	set_process(true)
	get_viewport().size_changed.connect(_on_resize)
	_on_resize()
	_respawn()


func set_speed_boost(v: float) -> void:
	_speed = maxf(0.05, v)


func set_overload_mode(active: bool) -> void:
	## Phaser: dark grey rain while overload heat (>=900) + unlock.
	_overload_mode = active


func get_drop_count() -> int:
	return _drops.size()


func is_overload_mode() -> bool:
	return _overload_mode


func _on_resize() -> void:
	_vp = get_viewport().get_visible_rect().size
	if _drops.is_empty():
		return
	# Keep drops on-screen after resize.
	for i in _drops.size():
		var d: Dictionary = _drops[i]
		d.x = fposmod(float(d.x), maxf(1.0, _vp.x))
		d.y = fposmod(float(d.y), maxf(1.0, _vp.y))
		_drops[i] = d


func _respawn() -> void:
	_drops.clear()
	for _i in DROP_COUNT:
		var z := randf_range(0.2, 1.0)
		_drops.append({
			"x": randf() * _vp.x,
			"y": randf() * _vp.y,
			"z": z,
			"base": 40.0 + z * 140.0,
		})
	queue_redraw()


func _process(delta: float) -> void:
	if GameState.is_paused:
		return
	for i in _drops.size():
		var d: Dictionary = _drops[i]
		var speed: float = float(d.base) * float(d.z) * _speed
		d.y = float(d.y) + speed * delta
		if float(d.y) > _vp.y + 24.0:
			d.y = -randf_range(8.0, 80.0)
			d.x = randf() * _vp.x
			d.z = randf_range(0.2, 1.0)
			d.base = 40.0 + float(d.z) * 140.0
		_drops[i] = d
	queue_redraw()


func _draw() -> void:
	# Phaser matrix rain: faint green (or grey in overload) rectangles + trails.
	var head_col := Color(0.27, 0.27, 0.27, 1.0) if _overload_mode else Color(0.0, 1.0, 0.53, 1.0)
	var trail_col := Color(0.2, 0.2, 0.2, 1.0) if _overload_mode else Color(0.0, 1.0, 0.53, 1.0)
	for d in _drops:
		var z: float = float(d.z)
		var alpha := clampf(z * 0.8, 0.05, 0.6)
		var rw := maxf(2.0, z * 4.0)
		var rh := maxf(6.0, z * 12.0)
		var x: float = float(d.x)
		var y: float = float(d.y)
		var c := head_col
		c.a = alpha
		draw_rect(Rect2(x, y, rw, rh), c)
		if z > 0.5:
			var gap := rh * 1.5
			var t1 := trail_col
			t1.a = alpha * 0.5
			draw_rect(Rect2(x, y - gap, rw, rh), t1)
			var t2 := trail_col
			t2.a = alpha * 0.2
			draw_rect(Rect2(x, y - gap * 2.0, rw, rh), t2)
