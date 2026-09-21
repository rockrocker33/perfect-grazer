class_name SkillCdConic
extends Control
## Phaser SkillIcon conic cooldown fill (clockwise from top).

var progress: float = 1.0
var cd_ready: bool = true
var ready_pulse: float = 0.5


func set_conic(p_progress: float, p_ready: bool, p_pulse: float = 0.5) -> void:
	progress = clampf(p_progress, 0.0, 1.0)
	cd_ready = p_ready
	ready_pulse = clampf(p_pulse, 0.0, 1.0)
	queue_redraw()


func _draw() -> void:
	var r := Rect2(Vector2.ZERO, size)
	if r.size.x < 1.0 or r.size.y < 1.0:
		return
	if cd_ready:
		var a := 0.12 + ready_pulse * 0.18
		draw_rect(r, Color(0.05, 0.45, 0.55, a), true)
		return
	var center := r.get_center()
	var radius := maxf(r.size.x, r.size.y)
	# Dark remainder first, then light recharged wedge (Phaser conic-gradient).
	draw_circle(center, radius, Color(0, 0, 0, 0.6))
	if progress <= 0.001:
		return
	var pts: PackedVector2Array = PackedVector2Array()
	pts.append(center)
	var steps := maxi(8, int(ceil(progress * 48.0)))
	for i in range(steps + 1):
		var t := progress * float(i) / float(steps)
		# 0 at top, clockwise (CSS conic default).
		var ang := -PI * 0.5 + t * TAU
		pts.append(center + Vector2(cos(ang), sin(ang)) * radius)
	draw_colored_polygon(pts, Color(1, 1, 1, 0.15))
