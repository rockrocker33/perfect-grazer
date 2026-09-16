class_name TutorialOverlay
extends CanvasLayer
## Intro / graze tutorial modals (Phaser GameCanvas tutorial overlays).

signal dismissed(kind: StringName)

var _root: Control
var _panel: PanelContainer
var _shell: StyleBoxFlat
var _content: VBoxContainer
var _intro_block: VBoxContainer
var _simple_block: VBoxContainer
var _title: Label
var _body: Label
var _alert_row: HBoxContainer
var _alert_label: Label
var _tag_badge: Label
var _move_title: Label
var _move_body: Label
var _score_title: Label
var _score_body: Label
var _cta: Button
var _kind: StringName = &""
var _active := false


func _ready() -> void:
	layer = 25
	_root = Control.new()
	_root.name = "Root"
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(_root)

	var dim := ColorRect.new()
	dim.name = "Dim"
	dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0.0, 0.0, 0.0, 0.92)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(dim)

	_panel = PanelContainer.new()
	_panel.name = "Panel"
	_panel.set_anchors_preset(Control.PRESET_CENTER)
	_panel.offset_left = -340.0
	_panel.offset_right = 340.0
	_panel.offset_top = -240.0
	_panel.offset_bottom = 240.0
	_shell = StyleBoxFlat.new()
	_shell.bg_color = Color(0.07, 0.08, 0.11, 0.96)
	_shell.border_color = Color(0.15, 0.85, 0.95)
	_shell.set_border_width_all(2)
	_shell.set_corner_radius_all(8)
	_shell.content_margin_left = 28
	_shell.content_margin_right = 28
	_shell.content_margin_top = 24
	_shell.content_margin_bottom = 24
	_shell.shadow_color = Color(0.05, 0.7, 0.85, 0.35)
	_shell.shadow_size = 24
	_panel.add_theme_stylebox_override("panel", _shell)
	_root.add_child(_panel)

	_content = VBoxContainer.new()
	_content.name = "Content"
	_content.add_theme_constant_override("separation", 16)
	_panel.add_child(_content)

	_build_intro_block()
	_build_simple_block()

	_cta = Button.new()
	_cta.name = "CtaBtn"
	_cta.custom_minimum_size = Vector2(0, 48)
	_cta.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_cta.pressed.connect(_on_cta_pressed)
	_content.add_child(_cta)

	visible = false
	set_process_unhandled_input(false)


func _lm() -> Node:
	return get_tree().root.get_node("LanguageManager")


func _build_intro_block() -> void:
	_intro_block = VBoxContainer.new()
	_intro_block.name = "IntroBlock"
	_intro_block.add_theme_constant_override("separation", 16)
	_content.add_child(_intro_block)

	_title = Label.new()
	_title.name = "Title"
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("font_size", 32)
	_title.add_theme_color_override("font_color", Color(0.25, 0.9, 1.0))
	_intro_block.add_child(_title)

	var rule := ColorRect.new()
	rule.name = "TitleRule"
	rule.custom_minimum_size = Vector2(0, 1)
	rule.color = Color(0.35, 0.38, 0.42)
	_intro_block.add_child(rule)

	var cards := HBoxContainer.new()
	cards.name = "Cards"
	cards.add_theme_constant_override("separation", 16)
	_intro_block.add_child(cards)

	var move_card := _make_info_card(
		"MoveCard",
		"WASD",
		Color(0.95, 0.75, 0.15),
		Color(0.95, 0.75, 0.15, 0.2)
	)
	cards.add_child(move_card)
	_move_title = move_card.get_node("VBox/HeadRow/Title") as Label
	_move_body = move_card.get_node("VBox/Body") as Label

	var score_card := _make_info_card(
		"ScoreCard",
		"PTS",
		Color(0.95, 0.25, 0.85),
		Color(0.95, 0.25, 0.85, 0.2)
	)
	cards.add_child(score_card)
	_score_title = score_card.get_node("VBox/HeadRow/Title") as Label
	_score_body = score_card.get_node("VBox/Body") as Label


func _make_info_card(cname: String, badge: String, accent: Color, badge_bg: Color) -> PanelContainer:
	var card := PanelContainer.new()
	card.name = cname
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var st := StyleBoxFlat.new()
	st.bg_color = Color(0, 0, 0, 0.5)
	st.border_color = Color(0.22, 0.24, 0.28)
	st.set_border_width_all(1)
	st.set_corner_radius_all(6)
	st.content_margin_left = 14
	st.content_margin_right = 14
	st.content_margin_top = 14
	st.content_margin_bottom = 14
	card.add_theme_stylebox_override("panel", st)
	var v := VBoxContainer.new()
	v.name = "VBox"
	v.add_theme_constant_override("separation", 10)
	card.add_child(v)
	var head := HBoxContainer.new()
	head.name = "HeadRow"
	head.add_theme_constant_override("separation", 8)
	v.add_child(head)
	var badge_wrap := PanelContainer.new()
	badge_wrap.name = "Badge"
	var bst := StyleBoxFlat.new()
	bst.bg_color = badge_bg
	bst.border_color = accent
	bst.set_border_width_all(1)
	bst.set_corner_radius_all(4)
	bst.content_margin_left = 6
	bst.content_margin_right = 6
	bst.content_margin_top = 4
	bst.content_margin_bottom = 4
	badge_wrap.add_theme_stylebox_override("panel", bst)
	head.add_child(badge_wrap)
	var badge_l := Label.new()
	badge_l.text = badge
	badge_l.add_theme_font_size_override("font_size", 11)
	badge_l.add_theme_color_override("font_color", accent)
	badge_wrap.add_child(badge_l)
	var t := Label.new()
	t.name = "Title"
	t.add_theme_font_size_override("font_size", 16)
	t.add_theme_color_override("font_color", accent)
	head.add_child(t)
	var body := Label.new()
	body.name = "Body"
	body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.add_theme_font_size_override("font_size", 13)
	body.add_theme_color_override("font_color", Color(0.78, 0.82, 0.86))
	body.custom_minimum_size = Vector2(240, 0)
	v.add_child(body)
	return card


func _build_simple_block() -> void:
	_simple_block = VBoxContainer.new()
	_simple_block.name = "SimpleBlock"
	_simple_block.add_theme_constant_override("separation", 12)
	_simple_block.visible = false
	_content.add_child(_simple_block)

	_alert_row = HBoxContainer.new()
	_alert_row.name = "AlertRow"
	_alert_row.add_theme_constant_override("separation", 12)
	_simple_block.add_child(_alert_row)
	_alert_label = Label.new()
	_alert_label.name = "Alert"
	_alert_label.add_theme_font_size_override("font_size", 26)
	_alert_label.add_theme_color_override("font_color", Color(1.0, 0.82, 0.2))
	_alert_row.add_child(_alert_label)
	var badge := PanelContainer.new()
	badge.name = "TagBadge"
	var bst := StyleBoxFlat.new()
	bst.bg_color = Color(0.15, 0.12, 0.02, 0.8)
	bst.border_color = Color(0.92, 0.75, 0.08)
	bst.set_border_width_all(1)
	bst.set_corner_radius_all(3)
	bst.content_margin_left = 8
	bst.content_margin_right = 8
	bst.content_margin_top = 2
	bst.content_margin_bottom = 2
	badge.add_theme_stylebox_override("panel", bst)
	_alert_row.add_child(badge)
	_tag_badge = Label.new()
	_tag_badge.name = "Tag"
	_tag_badge.add_theme_font_size_override("font_size", 11)
	_tag_badge.add_theme_color_override("font_color", Color(0.95, 0.8, 0.2))
	badge.add_child(_tag_badge)

	_body = Label.new()
	_body.name = "Body"
	_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_body.add_theme_font_size_override("font_size", 15)
	_body.add_theme_color_override("font_color", Color(0.92, 0.94, 0.96))
	_body.custom_minimum_size = Vector2(560, 0)
	_simple_block.add_child(_body)


func is_active() -> bool:
	return _active


func show_intro() -> void:
	_kind = &"intro"
	_apply_shell(Color(0.15, 0.85, 0.95), Color(0.05, 0.7, 0.85, 0.35), false)
	_intro_block.visible = true
	_simple_block.visible = false
	_title.text = str(_lm().call("t", "tutorial.intro.title"))
	_move_title.text = str(_lm().call("t", "tutorial.intro.movement_title"))
	_move_body.text = str(_lm().call("t", "tutorial.intro.movement_desc"))
	_score_title.text = str(_lm().call("t", "tutorial.intro.scoring_title"))
	_score_body.text = str(_lm().call("t", "tutorial.intro.scoring_desc"))
	_style_cta(Color(0.1, 0.65, 0.85), Color(1, 1, 1))
	_cta.text = str(_lm().call("t", "tutorial.intro.engage"))
	_activate()


func show_graze() -> void:
	_show_simple(
		&"graze",
		str(_lm().call("t", "tutorial.graze.title")),
		str(_lm().call("t", "tutorial.graze.body")),
		true
	)


func show_star_map_intro() -> void:
	_show_simple(
		&"star_map",
		str(_lm().call("t", "tutorial.starmap.title")),
		str(_lm().call("t", "tutorial.starmap.body")),
		false
	)


func show_data_intro() -> void:
	_show_simple(
		&"data_intro",
		str(_lm().call("t", "tutorial.data_intro.title")),
		str(_lm().call("t", "tutorial.data_intro.body")),
		false
	)


func show_settlement_guide() -> void:
	_show_simple(
		&"settlement",
		str(_lm().call("t", "tutorial.settlement.title")),
		str(_lm().call("t", "tutorial.settlement.body")),
		false
	)


func show_system(system_id: StringName) -> void:
	# Phaser StarMap unlock popups (heat / plasma / flash / freeze / gear / overload / transfer).
	var key := String(system_id)
	_show_simple(
		system_id,
		str(_lm().call("t", "tutorial.sys.%s.title" % key)),
		str(_lm().call("t", "tutorial.sys.%s.body" % key)),
		false
	)


func _show_simple(kind: StringName, title: String, body: String, yellow: bool) -> void:
	_kind = kind
	if yellow:
		_apply_shell(Color(0.92, 0.75, 0.08), Color(0.92, 0.7, 0.05, 0.4), true)
		_style_cta(Color(0.85, 0.65, 0.08), Color(0.05, 0.05, 0.08))
	else:
		_apply_shell(Color(0.15, 0.85, 0.95), Color(0.05, 0.7, 0.85, 0.35), false)
		_style_cta(Color(0.1, 0.65, 0.85), Color(1, 1, 1))
	_intro_block.visible = false
	_simple_block.visible = true
	_alert_label.text = title if not yellow else str(_lm().call("t", "tutorial.alert"))
	_tag_badge.text = str(_lm().call("t", "tutorial.tag"))
	_alert_row.visible = yellow
	if not yellow:
		# Non-graze simple popups use title as main heading.
		_alert_label.text = title
		_alert_label.add_theme_color_override("font_color", Color(0.25, 0.9, 1.0))
		_tag_badge.get_parent().visible = false
	else:
		_alert_label.add_theme_color_override("font_color", Color(1.0, 0.82, 0.2))
		_tag_badge.get_parent().visible = true
		# Graze shows SYSTEM ALERT + tag, body carries graze copy; also show title in body header.
		_body.text = "%s\n\n%s" % [title, body]
		_activate()
		_cta.text = str(_lm().call("t", "tutorial.acknowledge"))
		return
	_body.text = body
	_cta.text = str(_lm().call("t", "tutorial.acknowledge"))
	_activate()


func _apply_shell(border: Color, glow: Color, _yellow: bool) -> void:
	_shell.border_color = border
	_shell.shadow_color = glow
	_panel.add_theme_stylebox_override("panel", _shell)


func _style_cta(bg: Color, font_col: Color) -> void:
	_cta.add_theme_color_override("font_color", font_col)
	_cta.add_theme_color_override("font_hover_color", font_col)
	_cta.add_theme_color_override("font_pressed_color", font_col)
	var normal := StyleBoxFlat.new()
	normal.bg_color = bg
	normal.set_corner_radius_all(6)
	normal.content_margin_left = 16
	normal.content_margin_right = 16
	normal.content_margin_top = 10
	normal.content_margin_bottom = 10
	var hover := normal.duplicate() as StyleBoxFlat
	hover.bg_color = bg.lightened(0.12)
	var pressed := normal.duplicate() as StyleBoxFlat
	pressed.bg_color = bg.darkened(0.1)
	_cta.add_theme_stylebox_override("normal", normal)
	_cta.add_theme_stylebox_override("hover", hover)
	_cta.add_theme_stylebox_override("focus", hover)
	_cta.add_theme_stylebox_override("pressed", pressed)


func _activate() -> void:
	_active = true
	visible = true
	set_process_unhandled_input(true)


func hide_overlay() -> void:
	_active = false
	visible = false
	set_process_unhandled_input(false)


func get_title_text() -> String:
	if _intro_block != null and _intro_block.visible:
		return _title.text if _title else ""
	return _alert_label.text if _alert_label else ""


func get_cta_text() -> String:
	return _cta.text if _cta else ""


func get_movement_title() -> String:
	return _move_title.text if _move_title else ""


func get_scoring_title() -> String:
	return _score_title.text if _score_title else ""


func get_border_color() -> Color:
	return _shell.border_color if _shell else Color.WHITE


func is_intro_layout() -> bool:
	return _intro_block != null and _intro_block.visible


func has_move_card() -> bool:
	return _intro_block != null and _intro_block.find_child("MoveCard", true, false) != null


func has_score_card() -> bool:
	return _intro_block != null and _intro_block.find_child("ScoreCard", true, false) != null


func show_intro_for_test() -> void:
	show_intro()


func _on_cta_pressed() -> void:
	if not _active:
		return
	SfxManager.play_ui_click()
	var kind := _kind
	hide_overlay()
	dismissed.emit(kind)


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
