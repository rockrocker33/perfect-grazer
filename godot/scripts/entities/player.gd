class_name Player
extends Node2D
## Neon triangle ship — WASD/arrow movement, tiny hitbox + graze radius.

signal died

@export var base_speed: float = 400.0
@export var hit_radius: float = 4.0
@export var graze_radius: float = 30.0

var speed_multiplier: float = 1.0
var is_disabled: bool = false
var is_dead: bool = false
var is_overload: bool = false

var _ship: Polygon2D
var _glow: Line2D
var _core: Polygon2D
var _bounds: Rect2


func _ready() -> void:
	_build_visuals()
	_on_viewport_resized()
	get_viewport().size_changed.connect(_on_viewport_resized)


func _build_visuals() -> void:
	_glow = Line2D.new()
	_glow.width = 6.0
	_glow.default_color = Color(0.0, 1.0, 1.0, 0.35)
	_glow.closed = true
	_glow.points = PackedVector2Array([
		Vector2(0, -20), Vector2(15, 15), Vector2(0, 10), Vector2(-15, 15)
	])
	add_child(_glow)

	_ship = Polygon2D.new()
	_ship.color = Color(0, 0, 0, 1)
	_ship.polygon = PackedVector2Array([
		Vector2(0, -20), Vector2(15, 15), Vector2(0, 10), Vector2(-15, 15)
	])
	add_child(_ship)

	var outline := Line2D.new()
	outline.width = 2.0
	outline.default_color = Color(0, 1, 1, 1)
	outline.closed = true
	outline.points = _glow.points
	outline.name = "Outline"
	add_child(outline)

	_core = Polygon2D.new()
	_core.color = Color(1, 0, 0.2, 1)
	_core.polygon = PackedVector2Array([
		Vector2(0, -3), Vector2(3, 0), Vector2(0, 3), Vector2(-3, 0)
	])
	add_child(_core)


func set_overload_visuals(active: bool) -> void:
	is_overload = active
	var outline := get_node_or_null("Outline") as Line2D
	if active:
		_glow.default_color = Color(1.0, 0.13, 0.0, 0.6)
		_glow.width = 14.0
		if outline:
			outline.default_color = Color(1, 0, 0, 1)
			outline.width = 3.0
	else:
		_glow.default_color = Color(0.0, 1.0, 1.0, 0.35)
		_glow.width = 6.0
		if outline:
			outline.default_color = Color(0, 1, 1, 1)
			outline.width = 2.0


func _physics_process(delta: float) -> void:
	if is_disabled or is_dead or GameState.is_paused:
		return

	var dir := Vector2.ZERO
	if Input.is_action_pressed("move_up"):
		dir.y -= 1.0
	if Input.is_action_pressed("move_down"):
		dir.y += 1.0
	if Input.is_action_pressed("move_left"):
		dir.x -= 1.0
	if Input.is_action_pressed("move_right"):
		dir.x += 1.0

	if dir != Vector2.ZERO:
		dir = dir.normalized()
		global_position += dir * base_speed * speed_multiplier * delta
		rotation = dir.angle() + PI / 2.0

	global_position.x = clampf(global_position.x, _bounds.position.x, _bounds.end.x)
	global_position.y = clampf(global_position.y, _bounds.position.y, _bounds.end.y)


func kill() -> void:
	if is_dead:
		return
	is_dead = true
	visible = false
	died.emit()


func revive(at: Vector2) -> void:
	is_dead = false
	is_disabled = false
	visible = true
	global_position = at


func _on_viewport_resized() -> void:
	var size := get_viewport().get_visible_rect().size
	_bounds = Rect2(20, 20, size.x - 40, size.y - 40)
