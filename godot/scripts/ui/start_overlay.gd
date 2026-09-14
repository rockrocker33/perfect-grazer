class_name StartOverlay
extends CanvasLayer
## SYSTEM READY / press-any-key overlay (Phaser GameCanvas start buffer).

signal started

var _active := false
var _armed := false
var _root: Control
var _title: Label
var _target: Label
var _hint: Label
var _pulse := 0.0


func _ready() -> void:
	layer = 22
	_root = Control.new()
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_STOP
	_root.gui_input.connect(_on_gui_input)
	add_child(_root)

	var dim := ColorRect.new()
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0, 0, 0, 0.45)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(dim)

	var box := VBoxContainer.new()
	box.set_anchors_preset(Control.PRESET_CENTER)
	box.offset_left = -280.0
	box.offset_right = 280.0
	box.offset_top = -110.0
	box.offset_bottom = 110.0
	box.add_theme_constant_override("separation", 14)
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(box)

	_title = Label.new()
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("font_size", 42)
	_title.add_theme_color_override("font_color", Color(0.2, 1.0, 1.0))
	_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_child(_title)

	_target = Label.new()
	_target.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_target.add_theme_font_size_override("font_size", 18)
	_target.add_theme_color_override("font_color", Color(1.0, 0.85, 0.25))
	_target.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_child(_target)

	_hint = Label.new()
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_theme_font_size_override("font_size", 14)
	_hint.add_theme_color_override("font_color", Color(0.4, 0.9, 1.0))
	_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_child(_hint)

	visible = false
	set_process(false)
	set_process_unhandled_input(false)


func is_active() -> bool:
	return _active


func show_ready(clear_score: int = 3000) -> void:
	_title.text = LanguageManager.t("start.system_ready")
	_target.text = "%s  %s" % [LanguageManager.t("start.target_score"), str(clear_score)]
	_hint.text = LanguageManager.t("start.press_any")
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


func hide_overlay() -> void:
	_active = false
	_armed = false
	visible = false
	set_process(false)
	set_process_unhandled_input(false)


func _process(delta: float) -> void:
	if not _active:
		return
	_pulse += delta * 4.0
	_hint.modulate.a = 0.55 + 0.45 * absf(sin(_pulse))
	_title.modulate.a = 0.85 + 0.15 * absf(sin(_pulse * 0.7))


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
