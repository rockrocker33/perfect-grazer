class_name SkillVfx
extends Node2D
## Plasma ring / Flash dash beam / Flash Combo banner (Phaser skill graphics).

signal combo_banner_finished

var _plasma_t := 0.0
var _plasma_dur := 0.35
var _plasma_pos := Vector2.ZERO
var _plasma_radius := 120.0
var _flash_t := 0.0
var _flash_from := Vector2.ZERO
var _flash_to := Vector2.ZERO
var _flash_chain := false
var _star_t := 0.0
var _star_pos := Vector2.ZERO
var _bolts: Array[PackedVector2Array] = []
var _combo_label: RichTextLabel
var _combo_shell: PanelContainer
var _combo_count := 0

# Phaser flash-phase telegraph at the player (shrink ring → yellow combo orb).
var _cue_invuln_left := 0.0
var _cue_combo_left := 0.0
var _cue_pos := Vector2.ZERO
var _cue_pulse := 0.0


func _ready() -> void:
	z_index = 45
	var layer := CanvasLayer.new()
	layer.layer = 9
	add_child(layer)
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(root)

	## Phaser beatComboText: center x, y≈240, italic orange #ffaa00, stroke 4.
	_combo_shell = PanelContainer.new()
	_combo_shell.name = "FlashComboShell"
	_combo_shell.visible = false
	_combo_shell.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_combo_shell.anchor_left = 0.5
	_combo_shell.anchor_right = 0.5
	_combo_shell.offset_left = -200.0
	_combo_shell.offset_right = 200.0
	_combo_shell.offset_top = 220.0
	_combo_shell.offset_bottom = 268.0
	_combo_shell.pivot_offset = Vector2(200.0, 24.0)
	_combo_shell.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var shell_st := StyleBoxFlat.new()
	shell_st.bg_color = Color(0.0, 0.0, 0.0, 0.35)
	shell_st.border_color = Color(1.0, 0.67, 0.0, 0.35)
	shell_st.set_border_width_all(1)
	shell_st.set_corner_radius_all(4)
	shell_st.content_margin_left = 12
	shell_st.content_margin_right = 12
	shell_st.content_margin_top = 4
	shell_st.content_margin_bottom = 4
	shell_st.shadow_color = Color(1.0, 0.55, 0.0, 0.25)
	shell_st.shadow_size = 10
	_combo_shell.add_theme_stylebox_override("panel", shell_st)
	root.add_child(_combo_shell)

	_combo_label = RichTextLabel.new()
	_combo_label.name = "FlashComboLabel"
	_combo_label.bbcode_enabled = true
	_combo_label.fit_content = true
	_combo_label.scroll_active = false
	_combo_label.autowrap_mode = TextServer.AUTOWRAP_OFF
	_combo_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_combo_label.add_theme_font_size_override("normal_font_size", 24)
	_combo_label.add_theme_color_override("default_color", Color(1.0, 0.667, 0.0)) # #ffaa00
	_combo_label.add_theme_constant_override("outline_size", 4)
	_combo_label.add_theme_color_override("font_outline_color", Color(0, 0, 0))
	_combo_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_combo_shell.add_child(_combo_label)


func play_plasma(at: Vector2, radius: float, duration: float = 0.5) -> void:
	_plasma_pos = at
	_plasma_radius = radius
	_plasma_dur = maxf(0.05, duration)
	_plasma_t = _plasma_dur
	_rebuild_bolts()
	queue_redraw()


func play_flash_dash(from: Vector2, to: Vector2, is_chain: bool = false) -> void:
	_flash_from = from
	_flash_to = to
	_flash_chain = is_chain
	_flash_t = 0.28
	if is_chain:
		_star_pos = from
		_star_t = 0.6
	queue_redraw()


func show_flash_combo(combo: int) -> void:
	if _combo_label == null or combo <= 0:
		return
	_combo_count = combo
	_combo_label.text = "[center][i]FLASH COMBO x%d[/i][/center]" % combo
	_combo_shell.visible = true
	_combo_label.visible = true
	_combo_shell.modulate.a = 1.0
	_combo_shell.scale = Vector2(1.5, 1.5)
	var tw := create_tween()
	tw.tween_property(_combo_shell, "scale", Vector2.ONE, 0.2).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_interval(0.55)
	tw.tween_property(_combo_shell, "modulate:a", 0.0, 0.2)
	tw.tween_callback(func():
		_combo_shell.visible = false
		_combo_label.visible = false
		combo_banner_finished.emit()
	)


func hide_flash_combo() -> void:
	if _combo_shell == null:
		return
	_combo_shell.visible = false
	_combo_shell.modulate.a = 0.0
	if _combo_label:
		_combo_label.visible = false


func get_combo_text() -> String:
	if _combo_label == null:
		return ""
	return _combo_label.get_parsed_text().strip_edges()


func get_combo_font_size() -> int:
	return _combo_label.get_theme_font_size("normal_font_size") if _combo_label else 0


func get_combo_color() -> Color:
	return _combo_label.get_theme_color("default_color") if _combo_label else Color.BLACK


func get_combo_shell_border_color() -> Color:
	if _combo_shell == null:
		return Color.BLACK
	var st := _combo_shell.get_theme_stylebox("panel")
	if st is StyleBoxFlat:
		return (st as StyleBoxFlat).border_color
	return Color.BLACK


func get_combo_offset_top() -> float:
	return _combo_shell.offset_top if _combo_shell else 0.0


func set_flash_phase(invuln_left: float, combo_left: float, player_pos: Vector2) -> void:
	## INVULNERABLE shrink ring (last 0.25s) + COMBO_WINDOW yellow orb (Phaser MainScene).
	_cue_invuln_left = maxf(0.0, invuln_left)
	_cue_combo_left = maxf(0.0, combo_left)
	_cue_pos = player_pos
	queue_redraw()


func clear_flash_phase() -> void:
	_cue_invuln_left = 0.0
	_cue_combo_left = 0.0
	queue_redraw()


func get_plasma_remaining() -> float:
	return maxf(0.0, _plasma_t)


func get_plasma_duration() -> float:
	return _plasma_dur


func is_plasma_playing() -> bool:
	return _plasma_t > 0.0


func is_flash_playing() -> bool:
	return _flash_t > 0.0


func is_combo_visible() -> bool:
	return _combo_shell != null and _combo_shell.visible and _combo_shell.modulate.a > 0.05


func is_flash_cue_active() -> bool:
	return is_shrink_ring_visible() or is_combo_orb_visible()


func is_shrink_ring_visible() -> bool:
	return _cue_invuln_left > 0.0 and _cue_invuln_left <= 0.25 and _cue_combo_left <= 0.0


func is_combo_orb_visible() -> bool:
	return _cue_combo_left > 0.0


func get_shrink_ring_radius() -> float:
	if not is_shrink_ring_visible():
		return 0.0
	return 55.0 * clampf(_cue_invuln_left / 0.25, 0.0, 1.0)


func _rebuild_bolts() -> void:
	_bolts.clear()
	var n := randi_range(5, 8)
	for _i in n:
		var ang := randf() * TAU
		var edge := _plasma_pos + Vector2(cos(ang), sin(ang)) * (_plasma_radius * 0.9)
		var mid1 := _plasma_pos.lerp(edge, 0.33) + Vector2(randf_range(-20, 20), randf_range(-20, 20))
		var mid2 := _plasma_pos.lerp(edge, 0.66) + Vector2(randf_range(-20, 20), randf_range(-20, 20))
		_bolts.append(PackedVector2Array([_plasma_pos, mid1, mid2, edge]))


func _process(delta: float) -> void:
	if GameState.is_paused:
		return
	var dirty := false
	if _plasma_t > 0.0:
		_plasma_t = maxf(0.0, _plasma_t - delta)
		dirty = true
	if _flash_t > 0.0:
		_flash_t = maxf(0.0, _flash_t - delta)
		dirty = true
	if _star_t > 0.0:
		_star_t = maxf(0.0, _star_t - delta)
		dirty = true
	if is_shrink_ring_visible() or is_combo_orb_visible():
		_cue_pulse += delta
		dirty = true
	if dirty:
		queue_redraw()


func _draw() -> void:
	if _plasma_t > 0.0:
		var a := clampf(_plasma_t / maxf(0.05, _plasma_dur), 0.0, 1.0)
		draw_circle(_plasma_pos, _plasma_radius, Color(0.0, 0.0, 1.0, a * 0.15))
		draw_arc(_plasma_pos, _plasma_radius, 0.0, TAU, 48, Color(0.29, 0.0, 0.51, a * 0.85), 4.0, true)
		draw_arc(_plasma_pos, _plasma_radius, 0.0, TAU, 48, Color(0.82, 0.0, 1.0, a), 2.0, true)
		for bolt in _bolts:
			if bolt.size() >= 2:
				draw_polyline(bolt, Color(0.88, 0.5, 1.0, a), 3.0, true)
	if _star_t > 0.0:
		var sa := clampf(_star_t / 0.6, 0.0, 1.0)
		var gold := Color(1.0, 0.84, 0.0, sa)
		var sz := 50.0 * (0.5 + 0.5 * sa)
		draw_colored_polygon(PackedVector2Array([
			_star_pos + Vector2(-sz, 0), _star_pos + Vector2(0, -5), _star_pos + Vector2(0, 5)
		]), gold)
		draw_colored_polygon(PackedVector2Array([
			_star_pos + Vector2(sz, 0), _star_pos + Vector2(0, -5), _star_pos + Vector2(0, 5)
		]), gold)
		draw_colored_polygon(PackedVector2Array([
			_star_pos + Vector2(0, -sz), _star_pos + Vector2(-5, 0), _star_pos + Vector2(5, 0)
		]), gold)
		draw_colored_polygon(PackedVector2Array([
			_star_pos + Vector2(0, sz), _star_pos + Vector2(-5, 0), _star_pos + Vector2(5, 0)
		]), gold)
		draw_circle(_star_pos, 10.0 * sa, Color(1, 1, 1, sa))
	if _flash_t > 0.0:
		var a2 := clampf(_flash_t / 0.28, 0.0, 1.0)
		var col := Color(1.0, 0.84, 0.0, a2) if _flash_chain else Color(0.0, 1.0, 1.0, a2)
		draw_line(_flash_from, _flash_to, Color(col.r, col.g, col.b, a2 * 0.3), 16.0, true)
		draw_line(_flash_from, _flash_to, Color(col.r, col.g, col.b, a2 * 0.85), 6.0, true)
		draw_line(_flash_from, _flash_to, Color(1, 1, 1, a2), 2.0, true)
		draw_circle(_flash_from, 8.0, Color(col.r, col.g, col.b, a2 * 0.85))
		draw_circle(_flash_from, 3.0, Color(1, 1, 1, a2))
		# Spindle tip at destination (Phaser flash end-cap).
		var dir := (_flash_to - _flash_from).normalized()
		if dir.length_squared() < 0.001:
			dir = Vector2.UP
		var perp := Vector2(-dir.y, dir.x)
		var tip := PackedVector2Array([
			_flash_to + dir * 35.0,
			_flash_to + perp * 12.0,
			_flash_to - dir * 35.0,
			_flash_to - perp * 12.0,
		])
		draw_colored_polygon(tip, Color(col.r, col.g, col.b, a2 * 0.9))
		draw_colored_polygon(PackedVector2Array([
			_flash_to + dir * 25.0,
			_flash_to + perp * 5.0,
			_flash_to - dir * 25.0,
			_flash_to - perp * 5.0,
		]), Color(1, 1, 1, a2))
	_draw_flash_phase_cue()


func _draw_flash_phase_cue() -> void:
	# Last 250ms of invulnerability: pale-yellow ring shrinks into the player.
	if _cue_invuln_left > 0.0 and _cue_invuln_left <= 0.25 and _cue_combo_left <= 0.0:
		var ratio := clampf(_cue_invuln_left / 0.25, 0.0, 1.0)
		var radius := 55.0 * ratio
		draw_arc(_cue_pos, radius, 0.0, TAU, 40, Color(1.0, 1.0, 0.8, 0.8), 2.0, true)
	# Combo window: pulsing yellow orb — press K again to chain.
	if _cue_combo_left > 0.0:
		var pulse := 1.0 + sin(_cue_pulse * 12.0) * 0.2
		var r := 6.0 * pulse
		draw_circle(_cue_pos, r, Color(1.0, 1.0, 0.0, 1.0))
		draw_arc(_cue_pos, r + 2.0, 0.0, TAU, 24, Color(1.0, 1.0, 1.0, 0.5), 2.0, true)
