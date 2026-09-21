class_name ConfirmationModal
extends Control
## Phaser ConfirmationModal — danger/yellow shell + [A/D] SELECT [J] CONFIRM.

signal confirmed
signal canceled

const FOOTER_HINT := "[A/D] SELECT  [J] CONFIRM"

var title: String = ""
var dialog_text: String = ""
var ok_button_text: String = "CONFIRM"
var cancel_button_text: String = "CANCEL"
var is_danger: bool = true

var _panel: PanelContainer
var _title_label: Label
var _warn_icon: Label
var _body_label: Label
var _cancel_btn: Button
var _confirm_btn: Button
var _footer: Label
var _shell: StyleBoxFlat
var _selection_cancel := true
var _built := false


func _ready() -> void:
	_ensure_built()
	_apply_chrome()
	_refresh_labels()
	_refresh_selection()
	set_process_unhandled_input(true)
	visible = true


func _ensure_built() -> void:
	if _built:
		return
	_built = true
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	z_index = 80

	var dim := ColorRect.new()
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0.0, 0.0, 0.0, 0.8)
	dim.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(dim)

	_panel = PanelContainer.new()
	_panel.set_anchors_preset(Control.PRESET_CENTER)
	_panel.offset_left = -220.0
	_panel.offset_right = 220.0
	_panel.offset_top = -160.0
	_panel.offset_bottom = 160.0
	add_child(_panel)

	_shell = StyleBoxFlat.new()
	_shell.bg_color = Color(0.07, 0.08, 0.11, 0.98)
	_shell.set_border_width_all(2)
	_shell.set_corner_radius_all(8)
	_shell.content_margin_left = 20
	_shell.content_margin_right = 20
	_shell.content_margin_top = 16
	_shell.content_margin_bottom = 16
	_shell.shadow_size = 18
	_panel.add_theme_stylebox_override("panel", _shell)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 14)
	_panel.add_child(v)

	var header := HBoxContainer.new()
	header.add_theme_constant_override("separation", 10)
	v.add_child(header)
	_warn_icon = Label.new()
	_warn_icon.text = "⚠"
	_warn_icon.add_theme_font_size_override("font_size", 22)
	header.add_child(_warn_icon)
	_title_label = Label.new()
	_title_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_title_label.add_theme_font_size_override("font_size", 20)
	header.add_child(_title_label)

	var rule := ColorRect.new()
	rule.custom_minimum_size = Vector2(0, 1)
	rule.color = Color(0.45, 0.12, 0.15, 0.55)
	rule.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_child(rule)

	_body_label = Label.new()
	_body_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_body_label.add_theme_font_size_override("font_size", 14)
	_body_label.add_theme_color_override("font_color", Color(0.78, 0.8, 0.84))
	_body_label.custom_minimum_size = Vector2(380, 0)
	v.add_child(_body_label)

	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 12)
	v.add_child(row)

	_cancel_btn = Button.new()
	_cancel_btn.name = "CancelBtn"
	_cancel_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_cancel_btn.custom_minimum_size = Vector2(0, 36)
	_cancel_btn.pressed.connect(_on_cancel_pressed)
	row.add_child(_cancel_btn)

	_confirm_btn = Button.new()
	_confirm_btn.name = "ConfirmBtn"
	_confirm_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_confirm_btn.custom_minimum_size = Vector2(0, 36)
	_confirm_btn.pressed.connect(_on_confirm_pressed)
	row.add_child(_confirm_btn)

	_footer = Label.new()
	_footer.name = "FooterHint"
	_footer.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_footer.add_theme_font_size_override("font_size", 10)
	_footer.add_theme_color_override("font_color", Color(0.45, 0.48, 0.52))
	_footer.text = FOOTER_HINT
	v.add_child(_footer)


func configure(
	p_title: String,
	p_message: String,
	p_confirm: String,
	p_cancel: String,
	p_danger: bool = true
) -> void:
	title = p_title
	dialog_text = p_message
	ok_button_text = p_confirm
	cancel_button_text = p_cancel
	is_danger = p_danger
	_selection_cancel = true
	_ensure_built()
	_apply_chrome()
	_refresh_labels()
	_refresh_selection()


func popup_centered() -> void:
	_ensure_built()
	_apply_chrome()
	_refresh_labels()
	_selection_cancel = true
	_refresh_selection()
	visible = true
	show()
	move_to_front()


func get_ok_button() -> Button:
	_ensure_built()
	return _confirm_btn


func get_cancel_button() -> Button:
	_ensure_built()
	return _cancel_btn


func get_footer_text() -> String:
	_ensure_built()
	return _footer.text if _footer else FOOTER_HINT


func get_border_color() -> Color:
	_ensure_built()
	return _shell.border_color if _shell else Color.WHITE


func is_selection_cancel() -> bool:
	return _selection_cancel


func select_confirm_for_test() -> void:
	_selection_cancel = false
	_refresh_selection()


func select_cancel_for_test() -> void:
	_selection_cancel = true
	_refresh_selection()


func activate_selection_for_test() -> void:
	if _selection_cancel:
		_on_cancel_pressed()
	else:
		_on_confirm_pressed()


func _apply_chrome() -> void:
	if _shell == null:
		return
	if is_danger:
		_shell.border_color = Color(0.92, 0.22, 0.28)
		_shell.shadow_color = Color(0.85, 0.15, 0.2, 0.28)
		if _title_label:
			_title_label.add_theme_color_override("font_color", Color(0.95, 0.35, 0.4))
		if _warn_icon:
			_warn_icon.add_theme_color_override("font_color", Color(0.95, 0.35, 0.4))
	else:
		_shell.border_color = Color(0.92, 0.75, 0.12)
		_shell.shadow_color = Color(0.85, 0.7, 0.1, 0.28)
		if _title_label:
			_title_label.add_theme_color_override("font_color", Color(0.95, 0.82, 0.25))
		if _warn_icon:
			_warn_icon.add_theme_color_override("font_color", Color(0.95, 0.82, 0.25))


func _refresh_labels() -> void:
	if _title_label:
		_title_label.text = title
	if _body_label:
		_body_label.text = dialog_text
	if _cancel_btn:
		_cancel_btn.text = cancel_button_text
	if _confirm_btn:
		_confirm_btn.text = ok_button_text
	if _footer:
		_footer.text = FOOTER_HINT


func _refresh_selection() -> void:
	if _cancel_btn == null or _confirm_btn == null:
		return
	_style_choice_btn(_cancel_btn, _selection_cancel, false)
	_style_choice_btn(_confirm_btn, not _selection_cancel, true)


func _style_choice_btn(btn: Button, selected: bool, is_confirm: bool) -> void:
	## Phaser ConfirmationModal:
	## CONFIRM selected → yellow-500/black + white border + scale-105 (danger → red-500)
	## CONFIRM idle → yellow-600 hover:yellow-500 (danger → red-600 hover:red-500)
	## CANCEL selected → gray-300/black + scale-105
	## CANCEL idle → border-gray-600 text-gray-400 hover:bg-gray-800
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(6)
	st.content_margin_top = 8
	st.content_margin_bottom = 8
	st.content_margin_left = 12
	st.content_margin_right = 12
	var hover := st.duplicate() as StyleBoxFlat
	if is_confirm:
		if is_danger:
			st.bg_color = Color(0.937, 0.267, 0.267) if selected else Color(0.863, 0.149, 0.149) # red-500 / red-600
			if not selected:
				hover.bg_color = Color(0.937, 0.267, 0.267) # red-500
				hover.set_border_width_all(0)
		else:
			st.bg_color = (
				Color(0.918, 0.702, 0.031) if selected else Color(0.792, 0.541, 0.016)
			) # yellow-500 / yellow-600
			if not selected:
				hover.bg_color = Color(0.918, 0.702, 0.031) # yellow-500
				hover.set_border_width_all(0)
		if selected:
			st.border_color = Color(1, 1, 1)
			st.set_border_width_all(2)
			st.shadow_color = Color(0.918, 0.702, 0.031, 0.45) if not is_danger else Color(0.94, 0.27, 0.27, 0.4)
			st.shadow_size = 10
			hover = st.duplicate() as StyleBoxFlat
		else:
			st.set_border_width_all(0)
			st.shadow_size = 0
		btn.add_theme_color_override(
			"font_color",
			Color(0, 0, 0) if (selected and not is_danger) else Color(1, 1, 1)
		)
	else:
		if selected:
			st.bg_color = Color(0.820, 0.835, 0.859) # gray-300
			st.border_color = Color(0.820, 0.835, 0.859)
			st.set_border_width_all(1)
			st.shadow_color = Color(0.78, 0.78, 0.78, 0.5)
			st.shadow_size = 10
			btn.add_theme_color_override("font_color", Color(0, 0, 0))
			hover = st.duplicate() as StyleBoxFlat
		else:
			st.bg_color = Color(0, 0, 0, 0)
			st.border_color = Color(0.294, 0.333, 0.388) # gray-600
			st.set_border_width_all(1)
			st.shadow_size = 0
			btn.add_theme_color_override("font_color", Color(0.612, 0.639, 0.686)) # gray-400
			hover.bg_color = Color(0.122, 0.161, 0.216) # gray-800 #1f2937
			hover.border_color = Color(0.294, 0.333, 0.388)
			hover.set_border_width_all(1)
	btn.add_theme_stylebox_override("normal", st)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", hover if not selected else st)
	btn.add_theme_stylebox_override("focus", hover if not selected else st)
	btn.scale = Vector2(1.05, 1.05) if selected else Vector2.ONE
	if not bool(btn.get_meta("confirm_modal_hover_sfx_wired", false)):
		btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
		btn.set_meta("confirm_modal_hover_sfx_wired", true)


func get_confirm_btn_bg_color(hot: bool = false) -> Color:
	if _confirm_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _confirm_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_confirm_btn_font_color() -> Color:
	if _confirm_btn == null:
		return Color(0, 0, 0, 0)
	return _confirm_btn.get_theme_color("font_color", "Button")


func get_confirm_btn_scale() -> float:
	return _confirm_btn.scale.x if _confirm_btn else 1.0


func get_cancel_btn_bg_color(hot: bool = false) -> Color:
	if _cancel_btn == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _cancel_btn.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func hover_confirm_for_test() -> void:
	## Force idle CONFIRM hover (CANCEL stays selected) — danger red-500 / yellow-500.
	if _confirm_btn == null:
		return
	_selection_cancel = true
	_refresh_selection()
	var hot := _confirm_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_confirm_btn.add_theme_stylebox_override("normal", hot.duplicate())
	_confirm_btn.set_meta("confirm_hovered", true)


func hover_cancel_for_test() -> void:
	## Force idle CANCEL gray-800 hover (CONFIRM selected).
	if _cancel_btn == null:
		return
	_selection_cancel = false
	_refresh_selection()
	var hot := _cancel_btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_cancel_btn.add_theme_stylebox_override("normal", hot.duplicate())
	_cancel_btn.set_meta("cancel_hovered", true)


func _toggle_selection() -> void:
	_selection_cancel = not _selection_cancel
	_refresh_selection()
	SfxManager.play_ui_hover()


func _on_cancel_pressed() -> void:
	SfxManager.play_ui_click()
	canceled.emit()
	queue_free()


func _on_confirm_pressed() -> void:
	SfxManager.play_ui_click()
	confirmed.emit()
	queue_free()


func _unhandled_input(event: InputEvent) -> void:
	if not visible:
		return
	if event.is_action_pressed("ui_left") or event.is_action_pressed("ui_right"):
		_toggle_selection()
		get_viewport().set_input_as_handled()
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var k := event as InputEventKey
		var code := k.keycode
		if code == KEY_A or code == KEY_D or code == KEY_LEFT or code == KEY_RIGHT:
			_toggle_selection()
			get_viewport().set_input_as_handled()
			return
		if code == KEY_J or code == KEY_ENTER or code == KEY_KP_ENTER or code == KEY_SPACE:
			activate_selection_for_test()
			get_viewport().set_input_as_handled()
			return
		if code == KEY_ESCAPE or code == KEY_X or code == KEY_BACKSPACE:
			_on_cancel_pressed()
			get_viewport().set_input_as_handled()
			return
