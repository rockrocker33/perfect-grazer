class_name MusicLoadingOverlay
extends CanvasLayer
## Full-screen ANALYZING AUDIO overlay (Phaser GameCanvas musicLoading).

var _root: Control
var _headline: Label
var _wait: Label
var _spinner_label: Label
var _spinner: Control
var _spin_angle := 0.0
var _active := false


func _lm() -> Node:
	return get_tree().root.get_node("LanguageManager")


func _ready() -> void:
	layer = 120
	_root = Control.new()
	_root.name = "Root"
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(_root)

	var dim := ColorRect.new()
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0.0, 0.0, 0.0, 0.95)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(dim)

	var col := VBoxContainer.new()
	col.set_anchors_preset(Control.PRESET_CENTER)
	col.offset_left = -220.0
	col.offset_right = 220.0
	col.offset_top = -120.0
	col.offset_bottom = 120.0
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.add_theme_constant_override("separation", 24)
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(col)

	var spin_host := Control.new()
	spin_host.custom_minimum_size = Vector2(80, 80)
	spin_host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(spin_host)

	_spinner = preload("res://scripts/ui/music_loading_spinner.gd").new()
	_spinner.set_anchors_preset(Control.PRESET_FULL_RECT)
	_spinner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	spin_host.add_child(_spinner)

	_spinner_label = Label.new()
	_spinner_label.set_anchors_preset(Control.PRESET_CENTER)
	_spinner_label.offset_left = -40.0
	_spinner_label.offset_right = 40.0
	_spinner_label.offset_top = -10.0
	_spinner_label.offset_bottom = 10.0
	_spinner_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_spinner_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_spinner_label.add_theme_font_size_override("font_size", 12)
	_spinner_label.add_theme_color_override("font_color", Color(0.133, 0.827, 0.933, 1)) # cyan-400
	_spinner_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	spin_host.add_child(_spinner_label)

	_headline = Label.new()
	_headline.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	## Phaser GameCanvas: text-2xl font-bold white tracking-widest.
	_headline.add_theme_font_size_override("font_size", 24)
	_headline.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0))
	_headline.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(_headline)

	_wait = Label.new()
	_wait.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	## Phaser: text-sm text-cyan-500/70.
	_wait.add_theme_font_size_override("font_size", 14)
	_wait.add_theme_color_override("font_color", Color(0.024, 0.714, 0.831, 0.7)) # #06b6d4 @ 70%
	_wait.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(_wait)

	var lm := _lm()
	if lm.has_signal("language_changed"):
		lm.language_changed.connect(func(_l): refresh_labels())
	call_deferred("refresh_labels")
	visible = false
	set_process(false)


func refresh_labels() -> void:
	var lm := _lm()
	_headline.text = str(lm.call("t", "music.analyzing"))
	_wait.text = str(lm.call("t", "music.analyzing_wait"))
	_spinner_label.text = str(lm.call("t", "music.load_spinner"))


func set_loading(on: bool) -> void:
	_active = on
	visible = on
	set_process(on)
	if on:
		_spin_angle = 0.0


func is_blocking() -> bool:
	return _active


func get_headline_text() -> String:
	return _headline.text if _headline else ""


func get_headline_font_size() -> int:
	return _headline.get_theme_font_size("font_size") if _headline else 0


func get_wait_text() -> String:
	return _wait.text if _wait else ""


func get_wait_font_size() -> int:
	return _wait.get_theme_font_size("font_size") if _wait else 0


func get_spinner_label_text() -> String:
	return _spinner_label.text if _spinner_label else ""


func get_spinner_font_size() -> int:
	return _spinner_label.get_theme_font_size("font_size") if _spinner_label else 0


func show_for_test() -> void:
	set_loading(true)


func _process(delta: float) -> void:
	if not _active:
		return
	_spin_angle += delta * 5.5
	_spinner.angle = _spin_angle
	_spinner.queue_redraw()
	var pulse := 0.65 + 0.35 * absf(sin(_spin_angle * 2.0))
	_wait.modulate.a = pulse
