class_name TutorialOverlay
extends CanvasLayer
## Intro / graze tutorial modals (Phaser GameCanvas tutorial overlays).

signal dismissed(kind: StringName)

var _root: Control
var _title: Label
var _body: Label
var _hint: Label
var _kind: StringName = &""
var _active := false


func _ready() -> void:
	layer = 25
	_root = Control.new()
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(_root)

	var dim := ColorRect.new()
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0.02, 0.04, 0.08, 0.78)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(dim)

	var panel := PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.offset_left = -260.0
	panel.offset_right = 260.0
	panel.offset_top = -180.0
	panel.offset_bottom = 180.0
	_root.add_child(panel)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	panel.add_child(v)

	var tag := Label.new()
	tag.text = LanguageManager.t("tutorial.tag")
	tag.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tag.add_theme_font_size_override("font_size", 12)
	tag.add_theme_color_override("font_color", Color(1.0, 0.85, 0.25))
	v.add_child(tag)

	_title = Label.new()
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("font_size", 26)
	_title.add_theme_color_override("font_color", Color(0.3, 1.0, 1.0))
	v.add_child(_title)

	_body = Label.new()
	_body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_body.add_theme_font_size_override("font_size", 15)
	_body.add_theme_color_override("font_color", Color(0.85, 0.9, 0.95))
	_body.custom_minimum_size = Vector2(480, 0)
	v.add_child(_body)

	_hint = Label.new()
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_theme_font_size_override("font_size", 13)
	_hint.add_theme_color_override("font_color", Color(0.55, 0.75, 0.9))
	v.add_child(_hint)

	visible = false
	set_process_unhandled_input(false)


func is_active() -> bool:
	return _active


func show_intro() -> void:
	_show(&"intro", LanguageManager.t("tutorial.intro.title"), LanguageManager.t("tutorial.intro.body"), LanguageManager.t("tutorial.intro.engage"))


func show_graze() -> void:
	_show(&"graze", LanguageManager.t("tutorial.graze.title"), LanguageManager.t("tutorial.graze.body"), LanguageManager.t("tutorial.acknowledge"))


func show_star_map_intro() -> void:
	_show(&"star_map", LanguageManager.t("tutorial.starmap.title"), LanguageManager.t("tutorial.starmap.body"), LanguageManager.t("tutorial.acknowledge"))


func show_data_intro() -> void:
	_show(&"data_intro", LanguageManager.t("tutorial.data_intro.title"), LanguageManager.t("tutorial.data_intro.body"), LanguageManager.t("tutorial.acknowledge"))


func show_settlement_guide() -> void:
	_show(&"settlement", LanguageManager.t("tutorial.settlement.title"), LanguageManager.t("tutorial.settlement.body"), LanguageManager.t("tutorial.acknowledge"))


func show_system(system_id: StringName) -> void:
	# Phaser StarMap unlock popups (heat / plasma / flash / freeze / gear / overload / transfer).
	var key := String(system_id)
	_show(system_id, LanguageManager.t("tutorial.sys.%s.title" % key), LanguageManager.t("tutorial.sys.%s.body" % key), LanguageManager.t("tutorial.acknowledge"))


func _show(kind: StringName, title: String, body: String, hint: String) -> void:
	_kind = kind
	_title.text = title
	_body.text = body
	_hint.text = hint
	_active = true
	visible = true
	set_process_unhandled_input(true)


func hide_overlay() -> void:
	_active = false
	visible = false
	set_process_unhandled_input(false)


func _unhandled_input(event: InputEvent) -> void:
	if not _active:
		return
	var ok := false
	if event.is_action_pressed("ui_accept") or event.is_action_pressed("skill_plasma"):
		ok = true
	elif event is InputEventKey and event.pressed and not event.echo:
		var k := event as InputEventKey
		if k.keycode in [KEY_J, KEY_SPACE, KEY_ENTER, KEY_KP_ENTER]:
			ok = true
	if not ok:
		return
	get_viewport().set_input_as_handled()
	var kind := _kind
	hide_overlay()
	dismissed.emit(kind)
