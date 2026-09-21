class_name StartOverlay
extends CanvasLayer
## SYSTEM READY / press-any-key overlay (Phaser GameCanvas start buffer).

signal started

var _active := false
var _armed := false
var _root: Control
var _frame: PanelContainer
var _shell: StyleBoxFlat
var _title: RichTextLabel
var _target_label: Label
var _target_value: Label
var _hint: Label
var _hint_margin: MarginContainer
var _pulse := 0.0
var _clear_score := 3000


func _ready() -> void:
	layer = 22
	_root = Control.new()
	_root.name = "Root"
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_STOP
	_root.gui_input.connect(_on_gui_input)
	add_child(_root)

	var dim := ColorRect.new()
	dim.name = "Dim"
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0, 0, 0, 0.4)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(dim)

	var host := Control.new()
	host.name = "FrameHost"
	host.set_anchors_preset(Control.PRESET_CENTER)
	host.offset_left = -480.0
	host.offset_right = 480.0
	# Taller frame for cyber-title !text-8xl (96px).
	host.offset_top = -190.0
	host.offset_bottom = 190.0
	host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(host)

	_frame = PanelContainer.new()
	_frame.name = "Frame"
	_frame.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_frame.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_shell = StyleBoxFlat.new()
	_shell.bg_color = Color(0, 0, 0, 0.6)
	_shell.border_color = Color(0.2, 0.85, 1.0, 0.5)
	_shell.border_width_top = 2
	_shell.border_width_bottom = 2
	_shell.border_width_left = 0
	_shell.border_width_right = 0
	_shell.content_margin_left = 48
	_shell.content_margin_right = 48
	_shell.content_margin_top = 36
	_shell.content_margin_bottom = 36
	_shell.shadow_color = Color(0.05, 0.7, 0.85, 0.22)
	_shell.shadow_size = 28
	_frame.add_theme_stylebox_override("panel", _shell)
	host.add_child(_frame)

	var scan := preload("res://scripts/ui/start_overlay_scanlines.gd").new()
	scan.name = "Scanlines"
	scan.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	scan.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_frame.add_child(scan)
	_frame.move_child(scan, 0)

	# Corner accents on the host (Phaser white L-brackets).
	_add_corner(host, "TL", true, true)
	_add_corner(host, "TR", false, true)
	_add_corner(host, "BL", true, false)
	_add_corner(host, "BR", false, false)

	var box := VBoxContainer.new()
	box.name = "VBox"
	box.add_theme_constant_override("separation", 18)
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_frame.add_child(box)

	_title = RichTextLabel.new()
	_title.name = "Title"
	_title.bbcode_enabled = true
	_title.fit_content = true
	_title.scroll_active = false
	_title.autowrap_mode = TextServer.AUTOWRAP_OFF
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("normal_font_size", 96)
	_title.add_theme_constant_override("outline_size", 4)
	_title.add_theme_color_override("font_outline_color", Color(1.0, 0.0, 1.0, 0.4))
	_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_child(_title)

	var target_row := HBoxContainer.new()
	target_row.name = "TargetRow"
	target_row.alignment = BoxContainer.ALIGNMENT_CENTER
	target_row.add_theme_constant_override("separation", 12)
	target_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_child(target_row)
	_target_label = Label.new()
	_target_label.name = "TargetLabel"
	_target_label.add_theme_font_size_override("font_size", 14)
	_target_label.add_theme_color_override("font_color", Color(0.45, 0.9, 1.0, 0.85))
	_target_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	target_row.add_child(_target_label)
	_target_value = Label.new()
	_target_value.name = "TargetValue"
	_target_value.add_theme_font_size_override("font_size", 26)
	_target_value.add_theme_color_override("font_color", Color(1.0, 0.82, 0.2))
	_target_value.add_theme_color_override("font_outline_color", Color(0.95, 0.7, 0.1, 0.45))
	_target_value.add_theme_constant_override("outline_size", 2)
	_target_value.mouse_filter = Control.MOUSE_FILTER_IGNORE
	target_row.add_child(_target_value)

	var hint_wrap := MarginContainer.new()
	hint_wrap.name = "HintWrap"
	hint_wrap.add_theme_constant_override("margin_top", 6)
	hint_wrap.add_theme_constant_override("margin_bottom", 6)
	hint_wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_child(hint_wrap)
	_hint_margin = hint_wrap
	var hint_row := HBoxContainer.new()
	hint_row.name = "HintRow"
	hint_row.alignment = BoxContainer.ALIGNMENT_CENTER
	hint_row.add_theme_constant_override("separation", 14)
	hint_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hint_wrap.add_child(hint_row)
	hint_row.add_child(_make_magenta_bar("HintLeft"))
	_hint = Label.new()
	_hint.name = "Hint"
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_theme_font_size_override("font_size", 14)
	_hint.add_theme_color_override("font_color", Color(0.35, 0.9, 1.0))
	_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hint_row.add_child(_hint)
	hint_row.add_child(_make_magenta_bar("HintRight"))

	visible = false
	set_process(false)
	set_process_unhandled_input(false)


func _add_corner(host: Control, cname: String, left: bool, top: bool) -> void:
	var corner_host := Control.new()
	corner_host.name = cname
	corner_host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if top and left:
		corner_host.set_anchors_preset(Control.PRESET_TOP_LEFT)
		corner_host.offset_left = 0.0
		corner_host.offset_right = 16.0
		corner_host.offset_top = 0.0
		corner_host.offset_bottom = 16.0
	elif top and not left:
		corner_host.set_anchors_preset(Control.PRESET_TOP_RIGHT)
		corner_host.offset_left = -16.0
		corner_host.offset_right = 0.0
		corner_host.offset_top = 0.0
		corner_host.offset_bottom = 16.0
	elif not top and left:
		corner_host.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
		corner_host.offset_left = 0.0
		corner_host.offset_right = 16.0
		corner_host.offset_top = -16.0
		corner_host.offset_bottom = 0.0
	else:
		corner_host.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
		corner_host.offset_left = -16.0
		corner_host.offset_right = 0.0
		corner_host.offset_top = -16.0
		corner_host.offset_bottom = 0.0
	host.add_child(corner_host)
	var h := ColorRect.new()
	h.color = Color(1, 1, 1, 0.55)
	h.size = Vector2(14, 2)
	h.position = Vector2(0 if left else 2, 0 if top else 14)
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	corner_host.add_child(h)
	var v := ColorRect.new()
	v.color = Color(1, 1, 1, 0.55)
	v.size = Vector2(2, 14)
	v.position = Vector2(0 if left else 14, 0 if top else 2)
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	corner_host.add_child(v)


func _make_magenta_bar(bname: String) -> Control:
	## Thin magenta dash + neon glow (Phaser w-12 h-[2px] shadow-[0_0_10px_#ff00ff]).
	var wrap := Control.new()
	wrap.name = bname
	wrap.custom_minimum_size = Vector2(48, 8)
	wrap.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var glow := ColorRect.new()
	glow.name = "Glow"
	glow.color = Color(1.0, 0.0, 1.0, 0.35)
	glow.position = Vector2(-4, 0)
	glow.size = Vector2(56, 8)
	glow.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wrap.add_child(glow)
	var bar := ColorRect.new()
	bar.name = "Bar"
	bar.color = Color(1.0, 0.15, 1.0)
	bar.position = Vector2(0, 3)
	bar.size = Vector2(48, 2)
	bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wrap.add_child(bar)
	return wrap


func is_active() -> bool:
	return _active


func show_ready(clear_score: int = 3000) -> void:
	_clear_score = clear_score
	_refresh_labels()
	_active = true
	_armed = false
	visible = true
	_pulse = 0.0
	set_process(true)
	set_process_unhandled_input(true)
	# Ignore the same press that dismissed intro / entered the scene.
	get_tree().create_timer(0.2).timeout.connect(func() -> void:
		if _active:
			_armed = true
	)


func _refresh_labels() -> void:
	_title.text = _title_bbcode(str(_lm().call("t", "start.system_ready")))
	_target_label.text = str(_lm().call("t", "start.target_score"))
	_target_value.text = _format_score(_clear_score)
	_hint.text = str(_lm().call("t", "start.press_any"))


func _title_bbcode(raw: String) -> String:
	## Phaser `.cyber-title !text-8xl`: italic magenta→white→cyan neon gradient.
	var safe := raw.replace("[", "(").replace("]", ")")
	if raw == "SYSTEM READY":
		return (
			"[center][font_size=96][b][i]"
			+ "[color=#d946ef]SYS[/color]"
			+ "[color=#ffffff]TEM [/color]"
			+ "[color=#67e8f9]READY[/color]"
			+ "[/i][/b][/font_size][/center]"
		)
	return "[center][font_size=80][b][i][color=#d946ef]%s[/color][/i][/b][/font_size][/center]" % safe


func _lm() -> Node:
	return get_tree().root.get_node("LanguageManager")


func _format_score(n: int) -> String:
	## Simple thousands separator for TARGET SCORE chrome.
	var s := str(n)
	var out := ""
	var count := 0
	for i in range(s.length() - 1, -1, -1):
		if count > 0 and count % 3 == 0:
			out = "," + out
		out = s[i] + out
		count += 1
	return out


func hide_overlay() -> void:
	_active = false
	_armed = false
	visible = false
	set_process(false)
	set_process_unhandled_input(false)


func get_title_text() -> String:
	if _title == null:
		return ""
	return _title.get_parsed_text().strip_edges()


func get_title_font_size() -> int:
	return _title.get_theme_font_size("normal_font_size") if _title else 0


func get_target_label_text() -> String:
	return _target_label.text if _target_label else ""


func get_target_value_text() -> String:
	return _target_value.text if _target_value else ""


func get_hint_text() -> String:
	return _hint.text if _hint else ""


func get_frame_border_color() -> Color:
	return _shell.border_color if _shell else Color.WHITE


func has_corner_accents() -> bool:
	return _root != null and _root.find_child("TL", true, false) != null


func has_magenta_hint_bars() -> bool:
	return _frame != null and _frame.find_child("HintLeft", true, false) != null


func has_hint_bounce_wrap() -> bool:
	return _hint_margin != null and is_instance_valid(_hint_margin)


func has_scanlines() -> bool:
	return _frame != null and _frame.find_child("Scanlines", true, false) != null


func show_for_test(clear_score: int = 3000) -> void:
	## Tooling: show without arming input.
	_clear_score = clear_score
	_refresh_labels()
	_active = true
	_armed = false
	visible = true
	_pulse = 0.0
	set_process(true)


func _process(delta: float) -> void:
	if not _active:
		return
	_pulse += delta * 4.0
	_hint.modulate.a = 0.55 + 0.45 * absf(sin(_pulse))
	_title.modulate.a = 0.85 + 0.15 * absf(sin(_pulse * 0.7))
	if _target_value:
		_target_value.modulate.a = 0.75 + 0.25 * absf(sin(_pulse * 0.9))
	# Phaser animate-bounce on press-any row (margin wobble survives BoxContainer layout).
	if _hint_margin:
		var bounce := int(round(5.0 * sin(_pulse * 0.85)))
		_hint_margin.add_theme_constant_override("margin_top", 6 + bounce)
		_hint_margin.add_theme_constant_override("margin_bottom", 6 - bounce)


func _on_gui_input(event: InputEvent) -> void:
	if not _active or not _armed:
		return
	if event is InputEventMouseButton and event.pressed:
		_confirm()


func _unhandled_input(event: InputEvent) -> void:
	if not _active or not _armed:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		_confirm()
	elif event is InputEventJoypadButton and event.pressed:
		_confirm()


func _confirm() -> void:
	if not _active or not _armed:
		return
	get_viewport().set_input_as_handled()
	hide_overlay()
	started.emit()
