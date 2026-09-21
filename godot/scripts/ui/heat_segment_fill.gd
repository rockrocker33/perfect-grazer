extends Control
## Horizontal gradient heat fill for one skewed segment (Phaser GameHUD).

var fill_ratio := 0.0
var color_from := Color(1.0, 0.95, 0.35)
var color_to := Color(1.0, 0.85, 0.25)
var glow := false


func set_fill(ratio: float, from: Color, to: Color, high_glow: bool = false) -> void:
	fill_ratio = clampf(ratio, 0.0, 1.0)
	color_from = from
	color_to = to
	glow = high_glow
	queue_redraw()


func _draw() -> void:
	if fill_ratio <= 0.001 or size.x < 1.0 or size.y < 1.0:
		return
	var w := size.x * fill_ratio
	var steps := maxi(4, int(w / 2.0))
	var step_w := w / float(steps)
	for i in steps:
		var t := (float(i) + 0.5) / float(steps)
		var col := color_from.lerp(color_to, t)
		if glow:
			col = col.lightened(0.12)
		draw_rect(Rect2(float(i) * step_w, 0.0, step_w + 0.5, size.y), col)
	# Top gloss strip (Phaser from-white/10).
	draw_rect(Rect2(0.0, 0.0, w, size.y * 0.35), Color(1, 1, 1, 0.12))
	if glow:
		draw_rect(Rect2(maxf(0.0, w - 3.0), 0.0, 3.0, size.y), Color(1, 1, 1, 0.35))
