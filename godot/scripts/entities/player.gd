class_name Player
extends Node2D

signal died

@export var base_speed: float = 400.0
@export var hit_radius: float = 4.0
@export var graze_radius: float = 30.0

var speed_mult: float = 1.0
var is_disabled := false
var is_dead := false
var _glow: Line2D
var _outline: Line2D
var _bounds := Rect2()

# Phaser heat gauge (screen-aligned 135°–225° arc).
var _heat := 0.0
var _heat_ratio := 0.0
var _heat_color := Color(0.0, 1.0, 1.0)
var _heat_glow := Color(0.0, 0.53, 1.0)
var _heat_alpha := 0.8
var _base_scale := 1.0
var _pulse_t := 0.0


func _ready() -> void:
	_build()
	graze_radius = StatsHelper.get_graze_radius()
	base_speed = StatsHelper.get_player_speed()
	hit_radius = StatsHelper.get_player_hitbox()
	apply_visual_scale(StatsHelper.get_player_visual_scale())
	_on_resize()
	get_viewport().size_changed.connect(_on_resize)
	set_process(true)


func apply_visual_scale(s: float) -> void:
	## Ship draw scale from hitbox upgrades (hit_radius stays separate).
	_base_scale = maxf(0.1, s)
	scale = Vector2.ONE * _base_scale


func get_visual_scale() -> float:
	return _base_scale


func _build() -> void:
	_glow = Line2D.new()
	_glow.width = 6.0
	_glow.default_color = Color(0, 1, 1, 0.35)
	_glow.closed = true
	_glow.points = PackedVector2Array([Vector2(0, -20), Vector2(15, 15), Vector2(0, 10), Vector2(-15, 15)])
	add_child(_glow)
	var fill := Polygon2D.new()
	fill.color = Color(0, 0, 0, 1)
	fill.polygon = _glow.points
	add_child(fill)
	_outline = Line2D.new()
	_outline.width = 2.0
	_outline.default_color = Color(0, 1, 1, 1)
	_outline.closed = true
	_outline.points = _glow.points
	add_child(_outline)
	var core := Polygon2D.new()
	core.color = Color(1, 0, 0.2)
	core.polygon = PackedVector2Array([Vector2(0, -3), Vector2(3, 0), Vector2(0, 3), Vector2(-3, 0)])
	add_child(core)


func set_overload_visuals(active: bool) -> void:
	if active:
		_glow.default_color = Color(1, 0.15, 0, 0.6)
		_glow.width = 14.0
		_outline.default_color = Color(1, 0, 0)
		_outline.width = 3.0
	else:
		_glow.default_color = Color(0, 1, 1, 0.35)
		_glow.width = 6.0
		_outline.default_color = Color(0, 1, 1)
		_outline.width = 2.0


func set_heat_visuals(heat: float) -> void:
	## Phaser Player.setHeatVisuals — cyan→yellow→orange→magenta arc.
	_heat = maxf(0.0, heat)
	var max_heat := StatsHelper.get_max_heat()
	var overload_unlocked := StatsHelper.is_overload_unlocked()
	var overload_at := maxf(100.0, max_heat - 100.0) if overload_unlocked else max_heat

	if _heat < 100.0:
		_heat_ratio = clampf(_heat / 100.0, 0.0, 1.0)
		_heat_color = Color(0.0, 1.0, 1.0)
		_heat_glow = Color(0.0, 0.53, 1.0)
		_heat_alpha = 0.8
	elif _heat < overload_at:
		_heat_ratio = 1.0
		var span := maxf(1.0, overload_at - 100.0)
		var stack := (_heat - 100.0) / span
		if stack < 0.5:
			_heat_color = Color(1.0, 1.0, 0.0)
			_heat_glow = Color(1.0, 0.67, 0.0)
		else:
			_heat_color = Color(1.0, 0.53, 0.0)
			_heat_glow = Color(1.0, 0.27, 0.0)
		_heat_alpha = 0.9
	else:
		if overload_unlocked:
			_heat_ratio = clampf((_heat - overload_at) / 100.0, 0.0, 1.0)
			_heat_color = Color(1.0, 0.0, 1.0)
			_heat_glow = Color(1.0, 0.0, 0.53)
			_heat_alpha = 0.6 + sin(_pulse_t * 10.0) * 0.2
		else:
			_heat_ratio = 1.0
			_heat_color = Color(1.0, 0.0, 0.0)
			_heat_glow = Color(1.0, 0.0, 0.0)
			_heat_alpha = 0.9

	if _heat > overload_at * 0.9:
		scale = Vector2.ONE * (_base_scale + sin(_pulse_t * 20.0) * 0.1)
	else:
		scale = Vector2.ONE * _base_scale
	queue_redraw()


func _process(delta: float) -> void:
	_pulse_t += delta
	if _heat <= 0.0:
		return
	# Keep arc screen-aligned while ship rotates; refresh pulse near overload.
	var max_heat := StatsHelper.get_max_heat()
	if StatsHelper.is_overload_unlocked() and _heat >= max_heat - 100.0:
		set_heat_visuals(_heat)
	else:
		queue_redraw()


func _draw() -> void:
	# Counter-rotate so the gauge stays screen-aligned (Phaser heatGauge.rotation = -ship.rotation).
	draw_set_transform(Vector2.ZERO, -rotation, Vector2.ONE)
	var radius := 60.0
	var inner := 55.0
	var start := deg_to_rad(135.0)
	var sweep := deg_to_rad(90.0)
	var mid_r := (radius + inner) * 0.5
	draw_arc(Vector2.ZERO, radius, start, start + sweep, 24, Color(0, 0, 0, 0.25), 2.0, true)
	draw_arc(Vector2.ZERO, inner, start, start + sweep, 24, Color(0, 0, 0, 0.25), 2.0, true)
	var a0 := Vector2.from_angle(start)
	var a1 := Vector2.from_angle(start + sweep)
	draw_line(a0 * inner, a0 * radius, Color(0.67, 0.67, 0.67, 0.25), 1.0)
	draw_line(a1 * inner, a1 * radius, Color(0.67, 0.67, 0.67, 0.25), 1.0)
	if _heat_ratio <= 0.001:
		return
	var end_a := start + sweep * _heat_ratio
	var glow := _heat_glow
	glow.a = 0.25 * _heat_alpha
	draw_arc(Vector2.ZERO, mid_r, start, end_a, 28, glow, 8.0, true)
	var main := _heat_color
	main.a = 0.9 * _heat_alpha
	draw_arc(Vector2.ZERO, mid_r, start, end_a, 28, main, 3.0, true)
	var tip := Vector2.from_angle(end_a)
	draw_line(tip * (inner - 2.0), tip * (radius + 2.0), Color(1, 1, 1, 0.8), 1.0)


func _physics_process(delta: float) -> void:
	if is_disabled or is_dead or GameState.is_paused:
		return
	var dir := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	if dir != Vector2.ZERO:
		global_position += dir.normalized() * base_speed * speed_mult * delta
		rotation = dir.angle() + PI * 0.5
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
	scale = Vector2.ONE * _base_scale
	set_heat_visuals(0.0)


func _on_resize() -> void:
	var s := get_viewport().get_visible_rect().size
	_bounds = Rect2(24, 24, s.x - 48, s.y - 48)
