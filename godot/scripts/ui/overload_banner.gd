class_name OverloadBanner
extends CanvasLayer
## OVERLOAD BUSTER ready / FIRE banner (Phaser GameHUD charge overlay).

enum State { HIDDEN, READY, FIRE }

var _state: State = State.HIDDEN
var _root: Control
var _title: Label
var _sub: Label
var _fire_left := 0.0
var _pulse := 0.0


func _ready() -> void:
	layer = 12
	_root = Control.new()
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)

	var box := VBoxContainer.new()
	box.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	box.offset_left = -220.0
	box.offset_right = 220.0
	box.offset_top = -140.0
	box.offset_bottom = -60.0
	box.add_theme_constant_override("separation", 4)
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(box)

	_title = Label.new()
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("font_size", 22)
	_title.add_theme_color_override("font_color", Color(1.0, 0.25, 0.2))
	_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_child(_title)

	_sub = Label.new()
	_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_sub.add_theme_font_size_override("font_size", 12)
	_sub.add_theme_color_override("font_color", Color(1.0, 0.7, 0.55))
	_sub.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_child(_sub)

	visible = false
	set_process(true)


func show_ready() -> void:
	if _state == State.FIRE:
		return
	_state = State.READY
	_title.text = LanguageManager.t("hud.overload_ready")
	_sub.text = LanguageManager.t("hud.system_ready")
	_title.add_theme_color_override("font_color", Color(1.0, 0.25, 0.2))
	visible = true


func show_fire(duration: float = 2.0) -> void:
	_state = State.FIRE
	_fire_left = duration
	_title.text = LanguageManager.t("hud.overload_fire")
	_sub.text = ""
	_title.add_theme_color_override("font_color", Color(1.0, 0.55, 0.15))
	visible = true


func hide_banner() -> void:
	_state = State.HIDDEN
	_fire_left = 0.0
	visible = false


func get_state() -> int:
	return int(_state)


func _process(delta: float) -> void:
	if _state == State.HIDDEN:
		return
	_pulse += delta * 6.0
	var a := 0.75 + 0.25 * sin(_pulse)
	if _state == State.READY:
		_title.modulate.a = a
		_sub.modulate.a = a
	elif _state == State.FIRE:
		_title.modulate.a = 0.85 + 0.15 * sin(_pulse * 2.0)
		_fire_left -= delta
		if _fire_left <= 0.0:
			hide_banner()
