class_name StarMapEdges
extends Control
## Draws prerequisite edges between star-map nodes.


var edge_pairs: Array = [] # Array of { "from": Vector2, "to": Vector2, "lit": bool }
var edit_mode := false


func set_edges(pairs: Array) -> void:
	edge_pairs = pairs
	queue_redraw()


func set_edit_mode(on: bool) -> void:
	edit_mode = on
	queue_redraw()


func _draw() -> void:
	for e in edge_pairs:
		var a: Vector2 = e.get("from", Vector2.ZERO)
		var b: Vector2 = e.get("to", Vector2.ZERO)
		var lit: bool = bool(e.get("lit", false))
		if edit_mode:
			# Phaser design mode: yellow dashed links.
			_draw_dashed(a, b, Color(0.984, 0.749, 0.141, 0.95), 2.0, 5.0, 5.0)
			continue
		var col := Color(0.0, 1.0, 1.0, 0.85) if lit else Color(0.22, 0.30, 0.40, 0.70)
		var width := 2.5 if lit else 1.6
		draw_line(a, b, col, width, true)
		# Soft glow for unlocked links.
		if lit:
			draw_line(a, b, Color(0.0, 0.85, 1.0, 0.22), width + 3.0, true)


func _draw_dashed(a: Vector2, b: Vector2, col: Color, width: float, dash: float, gap: float) -> void:
	var delta := b - a
	var length := delta.length()
	if length < 0.5:
		return
	var dir := delta / length
	var pos := 0.0
	while pos < length:
		var start := a + dir * pos
		var end := a + dir * minf(pos + dash, length)
		draw_line(start, end, col, width, true)
		pos += dash + gap
