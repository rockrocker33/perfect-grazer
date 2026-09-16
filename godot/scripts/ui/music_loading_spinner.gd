extends Control
## Cyan arc spinner for music loading overlay.

var angle := 0.0


func _draw() -> void:
	var c := size * 0.5
	var r := minf(size.x, size.y) * 0.42
	var col_hi := Color(0.25, 0.88, 0.95)
	var col_lo := Color(0.25, 0.88, 0.95, 0.15)
	draw_arc(c, r, angle, angle + TAU * 0.62, 56, col_hi, 4.0)
	draw_arc(c, r, angle + TAU * 0.62, angle + TAU * 0.92, 24, col_lo, 4.0)
