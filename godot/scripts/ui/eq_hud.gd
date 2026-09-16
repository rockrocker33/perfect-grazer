class_name EqHud
extends Control
## Bottom-right 4-band EQ (Phaser MainScene eqTargets / eqCurrent).

var _targets := PackedFloat32Array([0.0, 0.0, 0.0, 0.0])
var _current := PackedFloat32Array([0.0, 0.0, 0.0, 0.0])


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)
	queue_redraw()


func pulse(intensity: float) -> void:
	for i in 4:
		var val := intensity * randf_range(0.6, 1.0)
		if val > _targets[i]:
			_targets[i] = val


func set_bands(bands: PackedFloat32Array) -> void:
	for i in mini(4, bands.size()):
		var v := clampf(bands[i] * 8.0, 0.0, 1.5)
		if v > _targets[i]:
			_targets[i] = v


func _process(delta: float) -> void:
	var changed := false
	for i in 4:
		_targets[i] = maxf(0.0, _targets[i] - delta * 1.2)
		if _targets[i] > _current[i]:
			_current[i] = _targets[i]
			changed = true
		else:
			var next := lerpf(_current[i], _targets[i], clampf(delta * 8.0, 0.0, 1.0))
			if absf(next - _current[i]) > 0.001:
				_current[i] = next
				changed = true
	if changed:
		queue_redraw()


func _draw() -> void:
	var s := size
	if s.x < 8.0 or s.y < 8.0:
		return
	var bar_w := 10.0
	var gap := 4.0
	var max_h := 60.0
	var start_x := s.x - 40.0 - (bar_w + gap) * 4.0
	var base_y := s.y - 40.0
	for i in 4:
		var h := maxf(2.0, _current[i] * max_h)
		var x := start_x + float(i) * (bar_w + gap)
		var y := base_y - h
		# Dark track behind bar (subtle chrome).
		draw_rect(Rect2(x, base_y - max_h, bar_w, max_h), Color(0.05, 0.08, 0.07, 0.35))
		draw_rect(Rect2(x, y, bar_w, h), Color(0.0, 1.0, 0.53, 0.8))
		draw_rect(Rect2(x, y - 2.0, bar_w, 2.0), Color(1, 1, 1, 1))


func get_band_gap() -> float:
	return 4.0


func get_band_width() -> float:
	return 10.0


func get_current_heights() -> PackedFloat32Array:
	return _current.duplicate()
