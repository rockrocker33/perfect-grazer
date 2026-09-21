extends Control
## Phaser-style dashed border panel (border-2 border-dashed).


@export var border_color: Color = Color(0.22, 0.25, 0.29) # gray-700
@export var fill_color: Color = Color(0.07, 0.08, 0.11, 0.5) # gray-900/50
@export var border_width: float = 2.0
@export var corner_radius: float = 12.0
@export var dash_len: float = 8.0
@export var gap_len: float = 6.0


func _notification(what: int) -> void:
	if what == NOTIFICATION_RESIZED:
		queue_redraw()


func _draw() -> void:
	var r := Rect2(Vector2.ZERO, size)
	if r.size.x < 4.0 or r.size.y < 4.0:
		return
	draw_rect(r, fill_color, true)
	_draw_dashed_rect(r.grow(-border_width * 0.5), border_color, border_width, dash_len, gap_len)


func _draw_dashed_rect(r: Rect2, col: Color, width: float, dash: float, gap: float) -> void:
	var pts: Array[Vector2] = [
		r.position,
		Vector2(r.end.x, r.position.y),
		r.end,
		Vector2(r.position.x, r.end.y),
		r.position,
	]
	for i in 4:
		_draw_dashed_segment(pts[i], pts[i + 1], col, width, dash, gap)


func _draw_dashed_segment(a: Vector2, b: Vector2, col: Color, width: float, dash: float, gap: float) -> void:
	var delta := b - a
	var length := delta.length()
	if length < 0.001:
		return
	var dir := delta / length
	var pos := 0.0
	var draw_on := true
	while pos < length:
		var seg := dash if draw_on else gap
		var next := minf(pos + seg, length)
		if draw_on:
			draw_line(a + dir * pos, a + dir * next, col, width, true)
		pos = next
		draw_on = not draw_on
