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
var _title: RichTextLabel
var _body: Label
var _rich_body: RichTextLabel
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
	_cta.mouse_entered.connect(func():
		SfxManager.play_ui_hover()
		_apply_cta_hover(true)
	)
	_cta.mouse_exited.connect(func():
		if _cta and _cta.has_focus():
			return
		_apply_cta_hover(false)
	)
	_cta.focus_entered.connect(func(): _apply_cta_hover(true))
	_cta.focus_exited.connect(func():
		if _cta and _cta.is_hovered():
			return
		_apply_cta_hover(false)
	)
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

	_title = RichTextLabel.new()
	_title.name = "Title"
	_title.bbcode_enabled = true
	_title.fit_content = true
	_title.scroll_active = false
	_title.autowrap_mode = TextServer.AUTOWRAP_OFF
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("normal_font_size", 36)
	_title.add_theme_color_override("default_color", Color(0.25, 0.9, 1.0))
	_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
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
		Color(0.42, 0.32, 0.04, 0.5)
	)
	cards.add_child(move_card)
	_move_title = move_card.get_node("VBox/HeadRow/Title") as Label
	_move_body = move_card.get_node("VBox/Body") as Label

	var score_card := _make_info_card(
		"ScoreCard",
		"PTS",
		Color(0.95, 0.25, 0.85),
		Color(0.38, 0.05, 0.28, 0.5)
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
	st.border_color = Color(0.15, 0.16, 0.18)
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
	badge_wrap.custom_minimum_size = Vector2(32, 32)
	head.add_child(badge_wrap)
	var badge_l := Label.new()
	badge_l.name = "BadgeText"
	badge_l.text = badge
	badge_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	badge_l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	badge_l.add_theme_font_size_override("font_size", 12)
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
	## Phaser: text-3xl font-black (graze yellow / star-map cyan titles).
	_alert_label.add_theme_font_size_override("font_size", 30)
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
	## Phaser: text-xs.
	_tag_badge.add_theme_font_size_override("font_size", 12)
	_tag_badge.add_theme_color_override("font_color", Color(0.95, 0.8, 0.2))
	badge.add_child(_tag_badge)

	_body = Label.new()
	_body.name = "Body"
	_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_body.add_theme_font_size_override("font_size", 15)
	_body.add_theme_color_override("font_color", Color(0.92, 0.94, 0.96))
	_body.custom_minimum_size = Vector2(560, 0)
	_simple_block.add_child(_body)

	_rich_body = RichTextLabel.new()
	_rich_body.name = "RichBody"
	_rich_body.bbcode_enabled = true
	_rich_body.fit_content = true
	_rich_body.scroll_active = false
	_rich_body.custom_minimum_size = Vector2(560, 0)
	_rich_body.add_theme_font_size_override("normal_font_size", 16)
	_rich_body.add_theme_color_override("default_color", Color(0.95, 0.96, 0.98))
	_rich_body.visible = false
	_simple_block.add_child(_rich_body)


func is_active() -> bool:
	return _active


func show_intro() -> void:
	_kind = &"intro"
	_apply_shell(Color(0.15, 0.85, 0.95), Color(0.05, 0.7, 0.85, 0.35), false)
	_intro_block.visible = true
	_simple_block.visible = false
	_panel.offset_left = -340.0
	_panel.offset_right = 340.0
	_panel.offset_top = -240.0
	_panel.offset_bottom = 240.0
	_title.text = _intro_title_bbcode(str(_lm().call("t", "tutorial.intro.title")))
	_move_title.text = str(_lm().call("t", "tutorial.intro.movement_title"))
	_move_body.text = str(_lm().call("t", "tutorial.intro.movement_desc"))
	_score_title.text = str(_lm().call("t", "tutorial.intro.scoring_title"))
	_score_body.text = str(_lm().call("t", "tutorial.intro.scoring_desc"))
	_style_cta(Color(0.031, 0.647, 0.722), Color(1, 1, 1)) # cyan-600
	_cta.text = str(_lm().call("t", "tutorial.intro.engage"))
	_apply_cta_visual(false)
	_activate()


func _intro_title_bbcode(raw: String) -> String:
	## Phaser GameCanvas intro: text-4xl font-black italic cyan-400 mono.
	var safe := raw.replace("[", "(").replace("]", ")")
	if raw == "SYSTEM INITIALIZED":
		return (
			"[center][font_size=36][b][i]"
			+ "[color=#22d3ee]SYSTEM [/color]"
			+ "[color=#67e8f9]INITIALIZED[/color]"
			+ "[/i][/b][/font_size][/center]"
		)
	return "[center][font_size=32][b][i][color=#22d3ee]%s[/color][/i][/b][/font_size][/center]" % safe


func show_graze() -> void:
	## Phaser graze tutorial: yellow shell + SYSTEM ALERT + NEW MECHANIC + colored HEAT/SCORE.
	_kind = &"graze"
	_apply_shell(Color(0.92, 0.75, 0.08), Color(0.92, 0.7, 0.05, 0.45), true)
	## Phaser ACKNOWLEDGE: bg-yellow-600 hover:bg-yellow-500 text-black (no scale).
	_style_cta(Color(0.792, 0.541, 0.016), Color(0, 0, 0)) # yellow-600 / black
	_intro_block.visible = false
	_simple_block.visible = true
	_title.text = str(_lm().call("t", "tutorial.graze.title"))
	_alert_row.visible = true
	_alert_label.text = str(_lm().call("t", "tutorial.alert"))
	_alert_label.add_theme_color_override("font_color", Color(1.0, 0.82, 0.2))
	_tag_badge.text = str(_lm().call("t", "tutorial.tag"))
	_tag_badge.get_parent().visible = true
	_body.visible = false
	_rich_body.visible = true
	var graze_word := str(_lm().call("t", "tutorial.graze"))
	var online := str(_lm().call("t", "tutorial.online"))
	var d1 := str(_lm().call("t", "tutorial.desc1"))
	var pre := str(_lm().call("t", "tutorial.desc2_pre"))
	var heat := str(_lm().call("t", "tutorial.desc2_heat"))
	var mid := str(_lm().call("t", "tutorial.desc2_mid"))
	var score := str(_lm().call("t", "tutorial.desc2_score"))
	var post := str(_lm().call("t", "tutorial.desc2_post"))
	var d3 := str(_lm().call("t", "tutorial.desc3"))
	_rich_body.text = (
		"[b][color=#40e0ff]%s[/color][/b]%s\n\n%s\n\n%s[color=#ff9a3c][b]%s[/b][/color]%s[color=#e84dff][b]%s[/b][/color]%s\n%s"
		% [graze_word, online, d1, pre, heat, mid, score, post, d3]
	)
	_cta.text = str(_lm().call("t", "tutorial.acknowledge"))
	_apply_cta_visual(false)
	_panel.offset_left = -300.0
	_panel.offset_right = 300.0
	_panel.offset_top = -200.0
	_panel.offset_bottom = 200.0
	_activate()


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
		_style_cta(Color(0.792, 0.541, 0.016), Color(0, 0, 0)) # yellow-600 / black
	else:
		_apply_shell(Color(0.15, 0.85, 0.95), Color(0.05, 0.7, 0.85, 0.35), false)
		_style_cta(Color(0.031, 0.647, 0.722), Color(1, 1, 1)) # cyan-600
	_intro_block.visible = false
	_simple_block.visible = true
	_panel.offset_left = -340.0
	_panel.offset_right = 340.0
	_panel.offset_top = -240.0
	_panel.offset_bottom = 240.0
	# Keep legacy `_title` in sync — smoke reads `_title.text` for system unlocks.
	_title.text = title
	_alert_row.visible = true
	_tag_badge.text = str(_lm().call("t", "tutorial.tag"))
	_body.visible = true
	if _rich_body:
		_rich_body.visible = false
	if yellow:
		_alert_label.text = str(_lm().call("t", "tutorial.alert"))
		_alert_label.add_theme_color_override("font_color", Color(1.0, 0.82, 0.2))
		_tag_badge.get_parent().visible = true
		_body.text = "%s\n\n%s" % [title, body]
	else:
		_alert_label.text = title
		_alert_label.add_theme_color_override("font_color", Color(0.25, 0.9, 1.0))
		_tag_badge.get_parent().visible = false
		_body.text = body
	_cta.text = str(_lm().call("t", "tutorial.acknowledge"))
	_apply_cta_visual(false)
	_activate()


func _apply_shell(border: Color, glow: Color, _yellow: bool) -> void:
	_shell.border_color = border
	_shell.shadow_color = glow
	_panel.add_theme_stylebox_override("panel", _shell)


func _style_cta(bg: Color, font_col: Color) -> void:
	_cta.set_meta("cta_bg", bg)
	_cta.set_meta("cta_font", font_col)
	## Phaser intro ENGAGE: hover:scale-105 + cyan-500; graze ACKNOWLEDGE: yellow-500 no scale.
	_cta.set_meta("cta_scale_hot", _kind == &"intro")
	if _kind == &"intro":
		_cta.set_meta("cta_hot_bg", Color(0.024, 0.714, 0.831)) # cyan-500
	elif _kind == &"graze":
		_cta.set_meta("cta_hot_bg", Color(0.918, 0.702, 0.031)) # yellow-500
	else:
		_cta.set_meta("cta_hot_bg", bg.lightened(0.12))
	_apply_cta_visual(bool(_cta.get_meta("cta_hot", false)))


func _ensure_cta_chrome() -> PanelContainer:
	if _cta == null:
		return null
	var existing := _cta.get_node_or_null("KickChrome") as PanelContainer
	if existing:
		return existing
	var chrome := PanelContainer.new()
	chrome.name = "KickChrome"
	chrome.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chrome.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	chrome.clip_contents = false
	var lab := Label.new()
	lab.name = "ActionLabel"
	lab.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lab.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lab.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chrome.add_child(lab)
	_cta.add_child(chrome)
	_cta.move_child(chrome, 0)
	return chrome


func _apply_cta_hover(hot: bool) -> void:
	_apply_cta_visual(hot)


func _apply_cta_visual(hot: bool) -> void:
	if _cta == null:
		return
	var bg: Color = _cta.get_meta("cta_bg") if _cta.has_meta("cta_bg") else Color(0.1, 0.65, 0.85)
	var font_col: Color = _cta.get_meta("cta_font") if _cta.has_meta("cta_font") else Color.WHITE
	var scale_hot: bool = bool(_cta.get_meta("cta_scale_hot", false))
	var hot_bg: Color = _cta.get_meta("cta_hot_bg") if _cta.has_meta("cta_hot_bg") else bg.lightened(0.12)
	var chrome := _ensure_cta_chrome()
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(6)
	st.content_margin_left = 16
	st.content_margin_right = 16
	st.content_margin_top = 10
	st.content_margin_bottom = 10
	st.bg_color = hot_bg if hot else bg
	var empty := StyleBoxEmpty.new()
	for sk in ["normal", "hover", "pressed", "focus", "disabled"]:
		_cta.add_theme_stylebox_override(sk, empty)
	chrome.add_theme_stylebox_override("panel", st)
	_cta.scale = Vector2.ONE
	var pivot := (
		_cta.size * 0.5
		if _cta.size.x > 1.0
		else Vector2(280.0, 24.0)
	)
	chrome.pivot_offset = pivot
	chrome.scale = Vector2(1.05, 1.05) if (hot and scale_hot) else Vector2.ONE
	var lab := chrome.get_node_or_null("ActionLabel") as Label
	if lab:
		lab.text = _cta.text
		lab.add_theme_color_override("font_color", font_col)
		lab.add_theme_font_size_override("font_size", 18) # text-xl-ish
	_cta.add_theme_color_override("font_color", Color(1, 1, 1, 0))
	_cta.add_theme_color_override("font_hover_color", Color(1, 1, 1, 0))
	_cta.add_theme_color_override("font_pressed_color", Color(1, 1, 1, 0))
	_cta.add_theme_color_override("font_focus_color", Color(1, 1, 1, 0))
	_cta.set_meta("cta_hot", hot)


func get_cta_bg_color() -> Color:
	if _cta == null:
		return Color(0, 0, 0, 0)
	var chrome := _cta.get_node_or_null("KickChrome") as PanelContainer
	if chrome:
		var st := chrome.get_theme_stylebox("panel") as StyleBoxFlat
		return st.bg_color if st else Color(0, 0, 0, 0)
	return Color(0, 0, 0, 0)


func get_cta_scale() -> float:
	if _cta == null:
		return 1.0
	var chrome := _cta.get_node_or_null("KickChrome") as PanelContainer
	return chrome.scale.x if chrome else _cta.scale.x


func is_cta_hot() -> bool:
	return _cta != null and bool(_cta.get_meta("cta_hot", false))


func focus_cta_for_test() -> void:
	if _cta == null:
		return
	_cta.grab_focus()
	_apply_cta_visual(true)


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
		if _title == null:
			return ""
		return _title.get_parsed_text().strip_edges()
	return _alert_label.text if _alert_label else ""


func get_title_font_size() -> int:
	if _intro_block != null and _intro_block.visible:
		return _title.get_theme_font_size("normal_font_size") if _title else 0
	return get_alert_font_size()


func get_alert_font_size() -> int:
	return _alert_label.get_theme_font_size("font_size") if _alert_label else 0


func get_tag_font_size() -> int:
	return _tag_badge.get_theme_font_size("font_size") if _tag_badge else 0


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


func get_intro_badge_text(card_name: String) -> String:
	if _intro_block == null:
		return ""
	var card := _intro_block.find_child(card_name, true, false) as PanelContainer
	if card == null:
		return ""
	var badge_l := card.get_node_or_null("VBox/HeadRow/Badge/BadgeText") as Label
	return badge_l.text if badge_l else ""


func get_alert_text() -> String:
	return _alert_label.text if _alert_label else ""


func get_tag_text() -> String:
	return _tag_badge.text if _tag_badge else ""


func get_rich_body_text() -> String:
	return _rich_body.get_parsed_text() if _rich_body else ""


func is_graze_layout() -> bool:
	return _kind == &"graze" and _rich_body != null and _rich_body.visible


func has_tag_badge() -> bool:
	return _tag_badge != null and _tag_badge.get_parent() != null and bool(_tag_badge.get_parent().visible)


func show_intro_for_test() -> void:
	show_intro()


func show_graze_for_test() -> void:
	show_graze()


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
