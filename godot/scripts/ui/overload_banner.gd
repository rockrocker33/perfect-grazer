class_name OverloadBanner
extends CanvasLayer
## OVERLOAD BUSTER ready / FIRE banner (Phaser GameHUD charge overlay).

enum State { HIDDEN, READY, FIRE }

var _state: State = State.HIDDEN
var _root: Control
var _ready_block: Control
var _fire_block: Control
var _title: RichTextLabel
var _sub: Label
var _fire_title: RichTextLabel
var _fire_rings: Array[Control] = []
var _fire_left := 0.0
var _pulse := 0.0


func _ready() -> void:
	layer = 12
	_root = Control.new()
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)

	_ready_block = _build_ready_block()
	_root.add_child(_ready_block)

	_fire_block = _build_fire_block()
	_root.add_child(_fire_block)

	visible = false
	set_process(true)


func _build_ready_block() -> Control:
	var wrap := Control.new()
	wrap.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	wrap.offset_left = -280.0
	wrap.offset_right = 280.0
	wrap.offset_top = -150.0
	wrap.offset_bottom = -52.0
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE

	var col := VBoxContainer.new()
	col.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	col.add_theme_constant_override("separation", 6)
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wrap.add_child(col)

	var main_row := HBoxContainer.new()
	main_row.alignment = BoxContainer.ALIGNMENT_CENTER
	main_row.add_theme_constant_override("separation", 8)
	main_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(main_row)

	main_row.add_child(_stripe_cluster(true, Color(0.92, 0.2, 0.18)))
	main_row.add_child(_buster_title_shell(false))
	main_row.add_child(_stripe_cluster(false, Color(0.92, 0.2, 0.18)))

	var sub_bar := PanelContainer.new()
	sub_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sub_style := StyleBoxFlat.new()
	sub_style.bg_color = Color(0.0, 0.0, 0.0, 0.82)
	sub_style.border_color = Color(0.92, 0.2, 0.18, 0.55)
	sub_style.set_border_width_all(0)
	sub_style.border_width_top = 1
	sub_style.border_width_bottom = 1
	sub_style.content_margin_left = 28
	sub_style.content_margin_right = 28
	sub_style.content_margin_top = 4
	sub_style.content_margin_bottom = 4
	sub_bar.add_theme_stylebox_override("panel", sub_style)

	var sub_row := HBoxContainer.new()
	sub_row.alignment = BoxContainer.ALIGNMENT_CENTER
	sub_row.add_theme_constant_override("separation", 10)
	sub_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sub_bar.add_child(sub_row)

	sub_row.add_child(_ping_dot())
	_sub = Label.new()
	_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_sub.add_theme_font_size_override("font_size", 11)
	_sub.add_theme_color_override("font_color", Color(1.0, 0.78, 0.72))
	_sub.text = LanguageManager.t("hud.system_ready")
	_sub.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sub_row.add_child(_sub)
	sub_row.add_child(_ping_dot())

	col.add_child(sub_bar)
	return wrap


func _build_fire_block() -> Control:
	var wrap := Control.new()
	wrap.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	wrap.offset_left = -300.0
	wrap.offset_right = 300.0
	wrap.offset_top = -170.0
	wrap.offset_bottom = -40.0
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE

	for i in 3:
		var ring := PanelContainer.new()
		ring.set_anchors_preset(Control.PRESET_CENTER)
		var sz := 160.0 - float(i) * 36.0
		ring.offset_left = -sz * 0.5
		ring.offset_right = sz * 0.5
		ring.offset_top = -sz * 0.5 - 20.0
		ring.offset_bottom = sz * 0.5 - 20.0
		ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var rs := StyleBoxFlat.new()
		rs.bg_color = Color(0.92, 0.15, 0.1, 0.08 + float(i) * 0.04)
		rs.border_color = Color(1.0, 0.45, 0.12, 0.45 - float(i) * 0.08)
		rs.set_border_width_all(2 if i == 0 else 1)
		rs.set_corner_radius_all(int(sz * 0.5))
		ring.add_theme_stylebox_override("panel", rs)
		wrap.add_child(ring)
		_fire_rings.append(ring)

	var main_row := HBoxContainer.new()
	main_row.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	main_row.offset_left = -240.0
	main_row.offset_right = 240.0
	main_row.offset_top = -58.0
	main_row.offset_bottom = -10.0
	main_row.alignment = BoxContainer.ALIGNMENT_CENTER
	main_row.add_theme_constant_override("separation", 10)
	main_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wrap.add_child(main_row)

	main_row.add_child(_stripe_cluster(true, Color(1.0, 0.55, 0.1), true))
	var fire_shell := _buster_title_shell(true)
	main_row.add_child(fire_shell)
	main_row.add_child(_stripe_cluster(false, Color(1.0, 0.55, 0.1), true))

	_fire_title = fire_shell.get_node("Inner/FireTitle") as RichTextLabel
	return wrap


func _buster_title_shell(fire: bool) -> PanelContainer:
	var shell := PanelContainer.new()
	shell.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.08, 0.02, 0.02, 0.92) if not fire else Color(0.06, 0.01, 0.01, 0.95)
	style.border_color = Color(0.92, 0.2, 0.18, 0.65 if not fire else 1.0)
	style.set_border_width_all(1 if not fire else 2)
	style.content_margin_left = 18
	style.content_margin_right = 18
	style.content_margin_top = 6
	style.content_margin_bottom = 6
	style.shadow_color = Color(0.95, 0.1, 0.05, 0.35 if not fire else 0.55)
	style.shadow_size = 14 if not fire else 22
	shell.add_theme_stylebox_override("panel", style)

	var inner := HBoxContainer.new()
	inner.name = "Inner"
	inner.alignment = BoxContainer.ALIGNMENT_CENTER
	inner.add_theme_constant_override("separation", 8)
	inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	shell.add_child(inner)

	if fire:
		var fire_lbl := RichTextLabel.new()
		fire_lbl.name = "FireTitle"
		fire_lbl.bbcode_enabled = true
		fire_lbl.fit_content = true
		fire_lbl.scroll_active = false
		fire_lbl.autowrap_mode = TextServer.AUTOWRAP_OFF
		fire_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		fire_lbl.add_theme_font_size_override("normal_font_size", 20)
		fire_lbl.add_theme_constant_override("outline_size", 2)
		fire_lbl.add_theme_color_override("font_outline_color", Color(1.0, 0.4, 0.05, 0.55))
		fire_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		fire_lbl.text = _fire_title_bbcode(LanguageManager.t("hud.overload_fire"))
		inner.add_child(fire_lbl)
	else:
		var warn_l := Label.new()
		warn_l.text = "⚠"
		warn_l.add_theme_font_size_override("font_size", 18)
		warn_l.add_theme_color_override("font_color", Color(0.95, 0.2, 0.15))
		warn_l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(warn_l)

		_title = RichTextLabel.new()
		_title.name = "ReadyTitle"
		_title.bbcode_enabled = true
		_title.fit_content = true
		_title.scroll_active = false
		_title.autowrap_mode = TextServer.AUTOWRAP_OFF
		_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_title.add_theme_font_size_override("normal_font_size", 18)
		_title.add_theme_constant_override("outline_size", 2)
		_title.add_theme_color_override("font_outline_color", Color(1.0, 0.05, 0.05, 0.45))
		_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_title.text = _ready_title_bbcode(LanguageManager.t("hud.overload_ready"))
		inner.add_child(_title)

		var warn_r := Label.new()
		warn_r.text = "⚠"
		warn_r.add_theme_font_size_override("font_size", 18)
		warn_r.add_theme_color_override("font_color", Color(0.95, 0.2, 0.15))
		warn_r.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(warn_r)

	return shell


func _ready_title_bbcode(raw: String) -> String:
	## Phaser: text-lg italic red-400 → white → red-500.
	var safe := raw.replace("[", "(").replace("]", ")")
	if raw == "OVERLOAD BUSTER":
		return (
			"[font_size=18][b][i]"
			+ "[color=#f87171]OVER[/color]"
			+ "[color=#ffffff]LOAD [/color]"
			+ "[color=#ef4444]BUSTER[/color]"
			+ "[/i][/b][/font_size]"
		)
	return "[font_size=18][b][i][color=#f87171]%s[/color][/i][/b][/font_size]" % safe


func _fire_title_bbcode(raw: String) -> String:
	## Phaser: text-xl italic orange-400 → white → red-400 ("F I R E").
	var safe := raw.replace("[", "(").replace("]", ")")
	if raw == "F I R E":
		return (
			"[font_size=20][b][i]"
			+ "[color=#fb923c]F [/color]"
			+ "[color=#ffffff]I [/color]"
			+ "[color=#f87171]R E[/color]"
			+ "[/i][/b][/font_size]"
		)
	return "[font_size=20][b][i][color=#fb923c]%s[/color][/i][/b][/font_size]" % safe


func _stripe_cluster(left_side: bool, col: Color, fire := false) -> Control:
	var box := HBoxContainer.new()
	box.add_theme_constant_override("separation", 3)
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.rotation_degrees = -12.0 if left_side else 12.0
	var w1 := 10.0 if not fire else 12.0
	var w2 := 3.0 if not fire else 5.0
	var h := 26.0 if not fire else 28.0
	if left_side:
		box.add_child(_stripe_rect(w1, h, col))
		box.add_child(_stripe_rect(w2, h, col))
	else:
		box.add_child(_stripe_rect(w2, h, col))
		box.add_child(_stripe_rect(w1, h, col))
	return box


func _stripe_rect(w: float, h: float, col: Color) -> ColorRect:
	var r := ColorRect.new()
	r.custom_minimum_size = Vector2(w, h)
	r.color = col
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return r


func _ping_dot() -> ColorRect:
	var d := ColorRect.new()
	d.custom_minimum_size = Vector2(5, 5)
	d.rotation_degrees = 45.0
	d.color = Color(0.92, 0.2, 0.18)
	d.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return d


func show_ready() -> void:
	if _state == State.FIRE:
		return
	_state = State.READY
	if _title:
		_title.text = _ready_title_bbcode(LanguageManager.t("hud.overload_ready"))
	_sub.text = LanguageManager.t("hud.system_ready")
	_ready_block.visible = true
	_fire_block.visible = false
	visible = true


func show_fire(duration: float = 2.0) -> void:
	_state = State.FIRE
	_fire_left = duration
	if _fire_title:
		_fire_title.text = _fire_title_bbcode(LanguageManager.t("hud.overload_fire"))
	_ready_block.visible = false
	_fire_block.visible = true
	visible = true


func hide_banner() -> void:
	_state = State.HIDDEN
	_fire_left = 0.0
	_ready_block.visible = false
	_fire_block.visible = false
	visible = false


func get_state() -> int:
	return int(_state)


func get_sub_text() -> String:
	return _sub.text if _sub else ""


func get_ready_title_text() -> String:
	if _title == null:
		return ""
	return _title.get_parsed_text().strip_edges()


func get_ready_title_font_size() -> int:
	return _title.get_theme_font_size("normal_font_size") if _title else 0


func get_fire_title_text() -> String:
	if _fire_title == null:
		return ""
	return _fire_title.get_parsed_text().strip_edges()


func get_fire_title_font_size() -> int:
	return _fire_title.get_theme_font_size("normal_font_size") if _fire_title else 0


func _process(delta: float) -> void:
	if _state == State.HIDDEN:
		return
	_pulse += delta * 6.0
	var a := 0.75 + 0.25 * sin(_pulse)
	if _state == State.READY:
		if _title:
			_title.modulate.a = a
		if _sub:
			_sub.modulate.a = a
	elif _state == State.FIRE:
		if _fire_title:
			_fire_title.modulate.a = 0.85 + 0.15 * sin(_pulse * 2.0)
		var ring_pulse := 0.4 + 0.6 * absf(sin(_pulse * 1.4))
		for i in _fire_rings.size():
			var ring := _fire_rings[i]
			var scale := 1.0 + ring_pulse * 0.08 * float(i + 1)
			ring.scale = Vector2(scale, scale)
			ring.modulate.a = 0.35 + 0.45 * absf(sin(_pulse * (1.2 + float(i) * 0.3)))
		_fire_left -= delta
		if _fire_left <= 0.0:
			hide_banner()
