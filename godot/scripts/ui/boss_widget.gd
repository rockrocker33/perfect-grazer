class_name BossWidget
extends CanvasLayer
## Phaser BossWidget: vinyl core, clear-score progress bar, floating +score.

const CLEAR_TARGET := HeatManager.CLEAR_SCORE

var _root: Control
var _vinyl: Control
var _bar_shell: PanelContainer
var _bar_shell_style: StyleBoxFlat
var _bar_bg: ColorRect
var _bar_fill: ColorRect
var _pct: Label
var _floater_layer: Control

var _progress := 0.0
var _bar_width := 0.0
var _spin := 0.0
var _hit_t := 0.0
var _shake := Vector2.ZERO
var _plasma_hit := false
var _hit_hold := false ## Keep hit chrome for smoke/capture.
var _shattered := false
var _condensing := false
var _condense_t := 0.0
var _intro_t := 0.0
var _accent := Color(0.25, 0.9, 1.0)
## Idle vinyl rim (Phaser border-gray-800).
var _rim_idle := Color(0.12, 0.14, 0.18)
var _rim_color := Color(0.12, 0.14, 0.18)


func _ready() -> void:
	layer = 9
	_build()
	set_process(true)
	_play_intro()


func set_accent(color: Color) -> void:
	_accent = color
	if _vinyl:
		_vinyl.queue_redraw()


func set_clear_progress(score: float, clear_score: float = CLEAR_TARGET) -> void:
	if _shattered:
		return
	_progress = clampf(score / maxf(1.0, clear_score), 0.0, 1.0)
	_apply_bar()


func flash_hit(score_amount: float, is_plasma: bool = false) -> void:
	if _shattered or score_amount <= 0.0:
		return
	_hit_t = 0.12
	_hit_hold = false
	_plasma_hit = is_plasma
	_shake = Vector2(randf_range(-5.0, 5.0), randf_range(-5.0, 5.0))
	_apply_hit_chrome(1.0)
	_spawn_floater(score_amount, is_plasma)
	if _vinyl:
		_vinyl.queue_redraw()


func hold_hit_for_test(is_plasma: bool = true) -> void:
	## Freeze Phaser hit chrome (plasma: yellow-400 / brightness-150 / scale-105).
	_plasma_hit = is_plasma
	_hit_t = 0.12
	_hit_hold = true
	_shake = Vector2(3.0, -2.0)
	_apply_hit_chrome(1.0)
	if _vinyl:
		_vinyl.queue_redraw()


func get_vinyl_scale() -> float:
	return _vinyl.scale.x if _vinyl else 1.0


func get_vinyl_modulate() -> Color:
	return _vinyl.modulate if _vinyl else Color.WHITE


func get_vinyl_rim_color() -> Color:
	return _rim_color


func is_plasma_hit() -> bool:
	return _plasma_hit and (_hit_t > 0.0 or _hit_hold)


func _apply_hit_chrome(k: float) -> void:
	## Phaser BossWidget isHit:
	## plasma → border-yellow-400 brightness-150 scale-105
	## normal → border-white brightness-125 (no scale)
	if _vinyl == null:
		return
	if _plasma_hit:
		_rim_color = Color(0.981, 0.800, 0.082) # yellow-400 #facc15
		_vinyl.modulate = Color(1.5, 1.5, 1.5) # brightness-150
		_vinyl.scale = Vector2(1.05, 1.05) # scale-105
	else:
		_rim_color = Color(1, 1, 1) # border-white
		_vinyl.modulate = Color(1.25, 1.25, 1.25) # brightness-125
		_vinyl.scale = Vector2.ONE # no scale on non-plasma hit
	_vinyl.position = _shake * k
	_vinyl.queue_redraw()


func _clear_hit_chrome() -> void:
	if _vinyl == null:
		return
	_rim_color = _rim_idle
	_vinyl.modulate = Color.WHITE
	_vinyl.scale = Vector2.ONE
	_vinyl.position = Vector2.ZERO
	_vinyl.queue_redraw()


func play_condense() -> void:
	## Phaser boss:condense — vibrating core overlay before shatter.
	# Allow re-entry after a prior shatter (retry / smoke re-arm).
	_shattered = false
	_condensing = true
	_condense_t = 0.0
	if _root:
		_root.modulate = Color.WHITE
		_root.scale = Vector2.ONE
	if _vinyl:
		_vinyl.modulate = Color.WHITE
		_vinyl.position = Vector2.ZERO
		_vinyl.scale = Vector2.ONE
		_vinyl.queue_redraw()


func is_condensing() -> bool:
	return _condensing


func play_shatter() -> void:
	_condensing = false
	_shattered = true
	var tw := create_tween()
	tw.set_parallel(true)
	tw.tween_property(_root, "modulate:a", 0.0, 0.35)
	tw.tween_property(_root, "scale", Vector2(0.72, 0.72), 0.35)
	tw.tween_property(_vinyl, "modulate", Color(2, 2, 2, 0), 0.28)


func reset_visual() -> void:
	_shattered = false
	_condensing = false
	_condense_t = 0.0
	_progress = 0.0
	_hit_t = 0.0
	_hit_hold = false
	_plasma_hit = false
	_rim_color = _rim_idle
	_root.modulate = Color.WHITE
	_root.scale = Vector2.ONE
	_vinyl.modulate = Color.WHITE
	_vinyl.position = Vector2.ZERO
	_vinyl.scale = Vector2.ONE
	_apply_bar()
	_play_intro()


func _process(delta: float) -> void:
	_spin += delta * 1.55
	if _condensing:
		_condense_t += delta
		_spin += delta * 8.0
	if _vinyl:
		_vinyl.queue_redraw()
	if _shattered:
		return
	if _hit_t > 0.0 and not _condensing:
		if not _hit_hold:
			_hit_t = maxf(0.0, _hit_t - delta)
		var k := 1.0 if _hit_hold else (_hit_t / 0.12)
		if _hit_t > 0.0 or _hit_hold:
			_apply_hit_chrome(k)
		else:
			_clear_hit_chrome()
	elif _condensing:
		# Rapid vibrate / pulse while condensing (Phaser animate-ping core).
		_hit_hold = false
		_hit_t = 0.0
		_rim_color = _rim_idle
		var pulse := 1.0 + 0.06 * sin(_condense_t * TAU * 14.0)
		_vinyl.position = Vector2(randf_range(-2.5, 2.5), randf_range(-2.5, 2.5))
		_vinyl.modulate = Color(1.35, 1.55, 1.9)
		_vinyl.scale = Vector2.ONE * pulse
	elif _intro_t >= 1.0:
		if _rim_color != _rim_idle:
			_rim_color = _rim_idle
		_vinyl.position = Vector2.ZERO
		_vinyl.modulate = Color.WHITE
		_vinyl.scale = Vector2.ONE
	if _intro_t < 1.0 and not _condensing and _hit_t <= 0.0 and not _hit_hold:
		_intro_t = minf(1.0, _intro_t + delta * 1.35)
		var s := lerpf(2.6, 1.0, ease(_intro_t, 0.4))
		_vinyl.scale = Vector2.ONE * s
		_bar_width = lerpf(0.0, 380.0, clampf((_intro_t - 0.35) / 0.65, 0.0, 1.0))
		if _bar_shell:
			_bar_shell.custom_minimum_size.x = _bar_width
			_bar_shell.size.x = _bar_width
		_bar_bg.custom_minimum_size.x = _bar_width
		_bar_bg.size.x = _bar_width
		_pct.modulate.a = clampf((_intro_t - 0.5) * 2.0, 0.0, 1.0)
		_apply_bar()


func _play_intro() -> void:
	_intro_t = 0.0
	_bar_width = 0.0
	_pct.modulate.a = 0.0
	if _vinyl:
		_vinyl.scale = Vector2(2.6, 2.6)


func _apply_bar() -> void:
	if _bar_fill == null:
		return
	var w := _bar_width * _progress
	_bar_fill.size = Vector2(w, 12)
	_bar_fill.custom_minimum_size = Vector2(w, 12)
	_bar_fill.color = _bar_color()
	_pct.text = "%.1f%%" % (_progress * 100.0)
	if _bar_shell:
		_bar_shell.custom_minimum_size = Vector2(_bar_width, 16)
		_bar_shell.size = Vector2(_bar_width, 16)
	if _bar_bg:
		_bar_bg.custom_minimum_size = Vector2(_bar_width, 12)
		_bar_bg.size = Vector2(_bar_width, 12)
	_apply_bar_border()


func _apply_bar_border() -> void:
	## Phaser BossWidget getBorderColor: yellow → orange → red (+ glow).
	if _bar_shell_style == null:
		return
	if _progress >= 1.0:
		_bar_shell_style.border_color = Color(0.95, 0.25, 0.28)
		_bar_shell_style.shadow_color = Color(0.95, 0.2, 0.22, 0.85)
		_bar_shell_style.shadow_size = 14
	elif _progress >= 0.5:
		_bar_shell_style.border_color = Color(0.98, 0.55, 0.15)
		_bar_shell_style.shadow_color = Color(0.95, 0.45, 0.1, 0.65)
		_bar_shell_style.shadow_size = 10
	else:
		_bar_shell_style.border_color = Color(0.92, 0.75, 0.08)
		_bar_shell_style.shadow_color = Color(0.9, 0.7, 0.05, 0.45)
		_bar_shell_style.shadow_size = 8
	_bar_shell.add_theme_stylebox_override("panel", _bar_shell_style)


func get_bar_border_color() -> Color:
	return _bar_shell_style.border_color if _bar_shell_style else Color.BLACK


func get_progress() -> float:
	return _progress


func _bar_color() -> Color:
	if _progress < 0.5:
		return Color(1.0, 0.85, 0.2).lerp(Color(1.0, 0.55, 0.15), _progress * 2.0)
	return Color(1.0, 0.55, 0.15).lerp(Color(1.0, 0.22, 0.28), (_progress - 0.5) * 2.0)


func _spawn_floater(amount: float, is_plasma: bool) -> void:
	var lab := Label.new()
	lab.text = "+%d" % int(round(amount))
	lab.add_theme_font_size_override("font_size", 28 if is_plasma else 20)
	lab.add_theme_color_override("font_color", Color(1.0, 0.92, 0.2) if is_plasma else Color(0.55, 1.0, 1.0))
	lab.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9))
	lab.add_theme_constant_override("outline_size", 4)
	lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	lab.position = Vector2(randf_range(-100.0, 100.0), randf_range(-6.0, 20.0))
	_floater_layer.add_child(lab)
	var ang := randf_range(1.2, 1.85) * PI
	var dest := lab.position + Vector2(cos(ang), sin(ang)) * randf_range(55.0, 115.0)
	lab.scale = Vector2(0.8, 0.8)
	var tw := create_tween()
	tw.set_parallel(true)
	tw.tween_property(lab, "position", dest, 0.7).set_ease(Tween.EASE_OUT)
	tw.tween_property(lab, "scale", Vector2(1.12, 1.12), 0.7).set_ease(Tween.EASE_OUT)
	tw.tween_property(lab, "modulate:a", 0.0, 0.7).set_delay(0.55)
	tw.chain().tween_callback(lab.queue_free)


func _build() -> void:
	_root = Control.new()
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.pivot_offset = Vector2(640, 70)
	add_child(_root)

	var col := VBoxContainer.new()
	col.set_anchors_preset(Control.PRESET_CENTER_TOP)
	col.anchor_left = 0.5
	col.anchor_right = 0.5
	col.offset_left = -200.0
	col.offset_right = 200.0
	col.offset_top = 6.0
	col.offset_bottom = 170.0
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.add_theme_constant_override("separation", 4)
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(col)

	_vinyl = Control.new()
	_vinyl.custom_minimum_size = Vector2(96, 96)
	_vinyl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_vinyl.pivot_offset = Vector2(48, 48)
	_vinyl.draw.connect(_draw_vinyl)
	col.add_child(_vinyl)

	var bar_wrap := Control.new()
	bar_wrap.custom_minimum_size = Vector2(380, 18)
	bar_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(bar_wrap)

	_bar_shell = PanelContainer.new()
	_bar_shell.name = "BarShell"
	_bar_shell.position = Vector2(0, 0)
	_bar_shell.custom_minimum_size = Vector2(0, 16)
	_bar_shell.size = Vector2(0, 16)
	_bar_shell.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_bar_shell_style = StyleBoxFlat.new()
	_bar_shell_style.bg_color = Color(0.06, 0.07, 0.09, 0.85)
	_bar_shell_style.border_color = Color(0.92, 0.75, 0.08)
	_bar_shell_style.set_border_width_all(2)
	_bar_shell_style.set_corner_radius_all(8)
	_bar_shell_style.content_margin_left = 0
	_bar_shell_style.content_margin_right = 0
	_bar_shell_style.content_margin_top = 0
	_bar_shell_style.content_margin_bottom = 0
	_bar_shell_style.shadow_color = Color(0.9, 0.7, 0.05, 0.45)
	_bar_shell_style.shadow_size = 8
	_bar_shell.add_theme_stylebox_override("panel", _bar_shell_style)
	bar_wrap.add_child(_bar_shell)

	var bar_inner := Control.new()
	bar_inner.custom_minimum_size = Vector2(0, 12)
	bar_inner.clip_contents = true
	bar_inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_bar_shell.add_child(bar_inner)

	_bar_bg = ColorRect.new()
	_bar_bg.position = Vector2(0, 0)
	_bar_bg.size = Vector2(0, 12)
	_bar_bg.color = Color(0.08, 0.09, 0.12, 0.9)
	_bar_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bar_inner.add_child(_bar_bg)

	_bar_fill = ColorRect.new()
	_bar_fill.position = Vector2(0, 0)
	_bar_fill.size = Vector2(0, 12)
	_bar_fill.color = Color(1.0, 0.85, 0.2)
	_bar_fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bar_inner.add_child(_bar_fill)

	_pct = Label.new()
	_pct.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_pct.add_theme_font_size_override("font_size", 14)
	_pct.add_theme_color_override("font_color", Color(1, 1, 1, 0.85))
	_pct.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_pct.text = "0.0%"
	col.add_child(_pct)

	_floater_layer = Control.new()
	_floater_layer.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_floater_layer.anchor_left = 0.5
	_floater_layer.anchor_right = 0.5
	_floater_layer.offset_left = -130.0
	_floater_layer.offset_right = 130.0
	_floater_layer.offset_top = 36.0
	_floater_layer.offset_bottom = 150.0
	_floater_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(_floater_layer)


func _draw_vinyl() -> void:
	var c := Vector2(48, 48)
	# Outer rim
	_vinyl.draw_circle(c, 47.0, Color(0.14, 0.14, 0.16))
	# Grooves — denser rings like Phaser vinyl (≈40).
	for i in 28:
		var r := 45.0 - float(i) * 1.15
		var a := 0.45 if i % 3 == 0 else (0.28 if i % 3 == 1 else 0.18)
		_vinyl.draw_arc(c, r, 0.0, TAU, 56, Color(0.35, 0.35, 0.37, a), 0.8, true)
	# Spinning highlight wedge
	var a0 := _spin
	_vinyl.draw_colored_polygon(
		PackedVector2Array([
			c,
			c + Vector2(cos(a0), sin(a0)) * 44.0,
			c + Vector2(cos(a0 + 0.35), sin(a0 + 0.35)) * 44.0,
		]),
		Color(1, 1, 1, 0.07)
	)
	# Label
	_vinyl.draw_circle(c, 16.0, _accent)
	_vinyl.draw_circle(c, 14.0, _accent.darkened(0.25))
	_vinyl.draw_circle(c, 3.0, Color(0.02, 0.02, 0.03))
	# Outer rim — Phaser border-4 gray-800 idle / yellow-400|white on hit.
	_vinyl.draw_arc(c, 46.0, 0.0, TAU, 64, _rim_color, 4.0, true)
	# Condensing sphere overlay (Phaser BossWidget isCondensing)
	if _condensing:
		var ping := 0.5 + 0.5 * sin(_condense_t * TAU * 12.0)
		var ping2 := 0.5 + 0.5 * sin(_condense_t * TAU * 18.0 + 1.2)
		_vinyl.draw_circle(c, 40.0, Color(0.15, 0.35, 1.0, 0.22 + 0.18 * ping2))
		_vinyl.draw_circle(c, 24.0, Color(0.2, 0.95, 1.0, 0.35 + 0.25 * ping))
		_vinyl.draw_circle(c, 10.0, Color(1, 1, 1, 0.92))
		var spin_a := _spin * 6.0
		_vinyl.draw_arc(c, 14.0, spin_a, spin_a + PI * 0.55, 16, Color(0.55, 1.0, 1.0, 0.95), 3.0, true)
		_vinyl.draw_arc(c, 14.0, spin_a + PI, spin_a + PI + PI * 0.55, 16, Color(0.55, 1.0, 1.0, 0.95), 3.0, true)
