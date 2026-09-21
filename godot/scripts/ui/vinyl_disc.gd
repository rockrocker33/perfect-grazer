class_name VinylDisc
extends Control
## Phaser MusicSelectMenu-style vinyl: concentric grooves + spinning label.


@export var spinning := true
@export var rpm := 15.0 ## visual spin; Phaser ~4s/rev ≈ 15 rpm

var _accent := Color(0.2, 0.75, 0.9)
var _angle := 0.0
var _groove_colors: Array[Color] = []
var _rim_focused := false


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	custom_minimum_size = Vector2(280, 280)
	_rebuild_grooves()


func set_accent(color: Color) -> void:
	_accent = color
	queue_redraw()


func set_spinning(on: bool) -> void:
	spinning = on


func set_rim_focused(on: bool) -> void:
	## Phaser: border-white when active+navIndex else border-gray-800 (border-8).
	if _rim_focused == on:
		return
	_rim_focused = on
	queue_redraw()


func is_rim_focused() -> bool:
	return _rim_focused


func get_rim_color() -> Color:
	return Color(1, 1, 1, 1) if _rim_focused else Color(0.12, 0.14, 0.18, 1) # white / gray-800


func _rebuild_grooves() -> void:
	_groove_colors.clear()
	for i in 40:
		match i % 3:
			0:
				_groove_colors.append(Color(0.31, 0.31, 0.31, 0.5))
			1:
				_groove_colors.append(Color(0.2, 0.2, 0.2, 0.4))
			_:
				_groove_colors.append(Color(0.25, 0.25, 0.25, 0.35))


func _process(delta: float) -> void:
	if not spinning or not visible:
		return
	_angle = fposmod(_angle + deg_to_rad(rpm * 6.0) * delta, TAU)
	queue_redraw()


func _draw() -> void:
	var c := size * 0.5
	var r := minf(size.x, size.y) * 0.5 - 2.0
	# Outer rim — Phaser border-8 white when focused / gray-800 idle.
	draw_circle(c, r, Color(0.06, 0.06, 0.07, 1.0))
	var rim := get_rim_color()
	draw_arc(c, r - 1.0, 0.0, TAU, 64, rim, 8.0 if _rim_focused else 3.0, true)
	if _rim_focused:
		# Soft outer bloom for ring-white read.
		draw_arc(c, r + 1.0, 0.0, TAU, 64, Color(1, 1, 1, 0.35), 4.0, true)
	# Grooves (concentric)
	var n := _groove_colors.size()
	for i in n:
		var inset := 4.0 + float(i) * 2.5
		var gr := r - inset
		if gr < r * 0.38:
			break
		draw_arc(c, gr, 0.0, TAU, 72, _groove_colors[i], 0.75, true)
	# Label disc — asymmetric highlight so spin reads like Phaser gradient.
	var label_r := r * 0.36
	draw_circle(c, label_r, _accent.darkened(0.15))
	var wedge := PackedVector2Array()
	wedge.append(c)
	var steps := 18
	for i in range(steps + 1):
		var a := _angle + (-0.55 + 1.1 * float(i) / float(steps))
		wedge.append(c + Vector2(cos(a), sin(a)) * label_r * 0.98)
	var hi := _accent.lightened(0.25)
	hi.a = 0.85
	draw_colored_polygon(wedge, hi)
	draw_circle(c, label_r * 0.42, _accent.darkened(0.35))
	draw_circle(c, 5.0, Color(0.02, 0.02, 0.02, 1.0))
