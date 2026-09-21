class_name SettlementLeftAccent
extends Control
## Phaser SettlementScreen left rail: bg-gradient-to-b from-cyan-500/0 via-cyan-500/50 to-cyan-500/0.


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_and_offsets_preset(Control.PRESET_LEFT_WIDE)
	offset_left = 0.0
	offset_right = 4.0


func _notification(what: int) -> void:
	if what == NOTIFICATION_RESIZED:
		queue_redraw()


func _draw() -> void:
	var h := size.y
	var w := maxf(size.x, 3.0)
	if h <= 1.0:
		return
	# Approximate CSS linear gradient with stacked thin rects.
	var steps := maxi(24, int(h / 8.0))
	for i in steps:
		var t0 := float(i) / float(steps)
		var t1 := float(i + 1) / float(steps)
		var a0 := _alpha_at(t0)
		var a1 := _alpha_at(t1)
		var a := (a0 + a1) * 0.5
		if a <= 0.01:
			continue
		var y0 := t0 * h
		var y1 := t1 * h
		draw_rect(Rect2(0.0, y0, w, maxf(y1 - y0, 1.0)), Color(0.02, 0.71, 0.83, a))


func _alpha_at(t: float) -> float:
	## from 0 → via 0.5 → to 0 (peak alpha 0.5 at mid).
	if t <= 0.5:
		return lerpf(0.0, 0.5, t / 0.5)
	return lerpf(0.5, 0.0, (t - 0.5) / 0.5)
