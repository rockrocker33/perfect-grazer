extends Control
## Carousel music select with import + delete + vinyl (Phaser MusicSelectMenu).


@onready var title: Label = $Top/Title
@onready var system_lbl: Label = $System
@onready var back_btn: Button = $Top/BackBtn
@onready var import_btn: Button = $Top/ImportBtn
@onready var vinyl_host: Control = $Center/VinylHost
@onready var card_title: Label = $Center/Card/VBox/TrackTitle
@onready var card_meta: Label = $Center/Card/VBox/Meta
@onready var card_status: Label = $Center/Card/VBox/Status
@onready var card_score: Label = $Center/Card/VBox/Score
@onready var prev_btn: Button = $Center/Row/PrevBtn
@onready var next_btn: Button = $Center/Row/NextBtn
@onready var play_btn: Button = $Bottom/PlayBtn
@onready var delete_btn: Button = $Bottom/DeleteBtn
@onready var hint: Label = $Bottom/Hint
@onready var file_dialog: FileDialog = $FileDialog

var _tracks: Array = []
var _index := 0
var _vinyl: VinylDisc
var _vinyl_left: VinylDisc
var _vinyl_right: VinylDisc
var _status_pulse := 0.0
var _title_rich: RichTextLabel
var _track_title_rich: RichTextLabel
var _type_badge: PanelContainer
var _type_badge_lbl: Label
var _meta_row: HBoxContainer
var _stats_pill: PanelContainer
var _hs_caption: Label
var _stats_divider: ColorRect
var _empty_host: Control
var _empty_panel: Control
var _empty_glyph: Label
var _empty_title: Label
var _empty_body: Label
var _empty_import: Button
var _empty_abort: Button
var _force_empty := false
var _empty_bounce := 0.0

const _ACCENTS: Array[Color] = [
	Color(0.15, 0.75, 0.95),
	Color(0.95, 0.35, 0.55),
	Color(0.45, 0.9, 0.4),
	Color(0.95, 0.7, 0.2),
	Color(0.7, 0.4, 0.95),
	Color(0.3, 0.85, 0.75),
]
const _CLEAR_COLOR := Color(0.2, 0.9, 1.0, 1.0)
const _FAILED_COLOR := Color(0.55, 0.55, 0.6, 1.0)


func _ready() -> void:
	_setup_title_chrome()
	title.text = LanguageManager.t("music.select")
	_apply_header_title(LanguageManager.t("music.select"))
	if system_lbl:
		system_lbl.text = LanguageManager.t("music.system")
	back_btn.text = "[ ESC / %s ]" % LanguageManager.t("menu.back")
	import_btn.text = "⇪  %s" % LanguageManager.t("music.import")
	play_btn.text = "▶  %s" % LanguageManager.t("music.play")
	delete_btn.text = "✕"
	prev_btn.text = "◀"
	next_btn.text = "▶"
	_refresh_hint()
	file_dialog.file_mode = FileDialog.FILE_MODE_OPEN_FILE
	file_dialog.access = FileDialog.ACCESS_FILESYSTEM
	file_dialog.filters = PackedStringArray(["*.wav ; WAV", "*.mp3 ; MP3", "*.ogg ; OGG"])
	file_dialog.title = LanguageManager.t("music.import")
	for b in [back_btn, import_btn, prev_btn, next_btn, play_btn, delete_btn]:
		b.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_setup_corner_chrome()
	_setup_type_badge()
	_setup_stats_pill()
	_setup_empty_state()
	_style_play_cta()
	_style_delete_cta()
	_vinyl = VinylDisc.new()
	vinyl_host.add_child(_vinyl)
	_setup_carousel_chrome()
	_reload()


func _setup_empty_state() -> void:
	## Phaser MusicSelectMenu tracks.length===0: dashed gray-700 card + Upload CTA + abort.
	_empty_host = Control.new()
	_empty_host.name = "EmptyHost"
	_empty_host.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_empty_host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_empty_host.visible = false
	add_child(_empty_host)

	var col := VBoxContainer.new()
	col.name = "EmptyCol"
	col.set_anchors_preset(Control.PRESET_CENTER)
	col.anchor_left = 0.5
	col.anchor_right = 0.5
	col.anchor_top = 0.5
	col.anchor_bottom = 0.5
	col.offset_left = -220.0
	col.offset_right = 220.0
	col.offset_top = -160.0
	col.offset_bottom = 200.0
	col.grow_horizontal = Control.GROW_DIRECTION_BOTH
	col.grow_vertical = Control.GROW_DIRECTION_BOTH
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.add_theme_constant_override("separation", 32) # gap-8
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_empty_host.add_child(col)

	_empty_panel = preload("res://scripts/ui/dashed_border_panel.gd").new()
	_empty_panel.name = "EmptyDashed"
	_empty_panel.custom_minimum_size = Vector2(400, 280)
	_empty_panel.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	col.add_child(_empty_panel)

	var inner := VBoxContainer.new()
	inner.name = "EmptyInner"
	inner.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	inner.offset_left = 32.0
	inner.offset_right = -32.0
	inner.offset_top = 32.0
	inner.offset_bottom = -32.0
	inner.alignment = BoxContainer.ALIGNMENT_CENTER
	inner.add_theme_constant_override("separation", 12)
	inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_empty_panel.add_child(inner)

	_empty_glyph = Label.new()
	_empty_glyph.name = "UploadGlyph"
	_empty_glyph.text = "⇪" # lucide Upload
	_empty_glyph.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_empty_glyph.add_theme_font_size_override("font_size", 48)
	_empty_glyph.add_theme_color_override("font_color", Color(0.031, 0.647, 0.722)) # cyan-600
	_empty_glyph.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inner.add_child(_empty_glyph)

	_empty_title = Label.new()
	_empty_title.name = "EmptyTitle"
	_empty_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_empty_title.add_theme_font_size_override("font_size", 20) # text-xl
	_empty_title.add_theme_color_override("font_color", Color(0.82, 0.84, 0.86)) # gray-300
	_empty_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inner.add_child(_empty_title)

	_empty_body = Label.new()
	_empty_body.name = "EmptyBody"
	_empty_body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_empty_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_empty_body.add_theme_font_size_override("font_size", 14)
	_empty_body.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5)) # gray-500
	_empty_body.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inner.add_child(_empty_body)

	_empty_import = Button.new()
	_empty_import.name = "EmptyImport"
	_empty_import.custom_minimum_size = Vector2(0, 44)
	_empty_import.focus_mode = Control.FOCUS_ALL
	_empty_import.pressed.connect(_on_import)
	_empty_import.mouse_entered.connect(func():
		SfxManager.play_ui_hover()
		_apply_empty_import_visual(true)
	)
	_empty_import.mouse_exited.connect(func():
		if _empty_import and _empty_import.has_focus():
			return
		_apply_empty_import_visual(false)
	)
	_empty_import.focus_entered.connect(func(): _apply_empty_import_visual(true))
	_empty_import.focus_exited.connect(func():
		if _empty_import and _empty_import.is_hovered():
			return
		_apply_empty_import_visual(false)
	)
	_empty_import.add_theme_font_size_override("font_size", 14)
	inner.add_child(_empty_import)
	_apply_empty_import_visual(false)

	_empty_abort = Button.new()
	_empty_abort.name = "EmptyAbort"
	_empty_abort.flat = true
	_empty_abort.focus_mode = Control.FOCUS_ALL
	_empty_abort.pressed.connect(_on_back)
	_empty_abort.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_empty_abort.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5))
	_empty_abort.add_theme_color_override("font_hover_color", Color.WHITE)
	_empty_abort.add_theme_font_size_override("font_size", 12)
	_empty_abort.add_theme_constant_override("letter_spacing", 2)
	col.add_child(_empty_abort)
	_refresh_empty_labels()


func _refresh_empty_labels() -> void:
	if _empty_title:
		_empty_title.text = LanguageManager.t("music.no_audio")
	if _empty_body:
		_empty_body.text = LanguageManager.t("music.req_audio")
	if _empty_import:
		_empty_import.text = "⇪  %s" % LanguageManager.t("music.import_file")
		# Sync KickChrome caption after i18n refresh.
		if bool(_empty_import.get_meta("empty_import_hot", false)):
			_apply_empty_import_visual(true)
		else:
			_apply_empty_import_visual(false)
	if _empty_abort:
		_empty_abort.text = LanguageManager.t("music.abort_seq")


func _ensure_empty_import_chrome() -> PanelContainer:
	## KickChrome so hover:scale-105 survives Button.scale reset by containers.
	if _empty_import == null:
		return null
	var existing := _empty_import.get_node_or_null("KickChrome") as PanelContainer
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
	_empty_import.add_child(chrome)
	_empty_import.move_child(chrome, 0)
	return chrome


func _apply_empty_import_visual(hot: bool) -> void:
	## Phaser empty IMPORT: cyan-700 idle / hover:bg-cyan-600 hover:scale-105 + cyan glow.
	if _empty_import == null:
		return
	var chrome := _ensure_empty_import_chrome()
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(6)
	st.content_margin_left = 24
	st.content_margin_right = 24
	st.content_margin_top = 12
	st.content_margin_bottom = 12
	st.shadow_color = Color(0.024, 0.71, 0.83, 0.3)
	st.shadow_size = 16
	if hot:
		st.bg_color = Color(0.031, 0.647, 0.722) # cyan-600
	else:
		st.bg_color = Color(0.05, 0.45, 0.5) # cyan-700
	var empty := StyleBoxEmpty.new()
	for sk in ["normal", "hover", "pressed", "focus", "disabled"]:
		_empty_import.add_theme_stylebox_override(sk, empty)
	chrome.add_theme_stylebox_override("panel", st)
	_empty_import.scale = Vector2.ONE
	var pivot := (
		_empty_import.size * 0.5
		if _empty_import.size.x > 1.0
		else Vector2(120.0, 22.0)
	)
	chrome.pivot_offset = pivot
	chrome.scale = Vector2(1.05, 1.05) if hot else Vector2.ONE
	var lab := chrome.get_node_or_null("ActionLabel") as Label
	if lab:
		lab.text = _empty_import.text
		lab.add_theme_color_override("font_color", Color.WHITE)
		lab.add_theme_font_size_override("font_size", 14)
	_empty_import.add_theme_color_override("font_color", Color(1, 1, 1, 0))
	_empty_import.add_theme_color_override("font_hover_color", Color(1, 1, 1, 0))
	_empty_import.add_theme_color_override("font_pressed_color", Color(1, 1, 1, 0))
	_empty_import.add_theme_color_override("font_focus_color", Color(1, 1, 1, 0))
	_empty_import.set_meta("empty_import_hot", hot)


func get_empty_import_scale() -> float:
	if _empty_import == null:
		return 1.0
	var chrome := _empty_import.get_node_or_null("KickChrome") as PanelContainer
	return chrome.scale.x if chrome else _empty_import.scale.x


func get_empty_import_bg_color() -> Color:
	if _empty_import == null:
		return Color(0, 0, 0, 0)
	var chrome := _empty_import.get_node_or_null("KickChrome") as PanelContainer
	if chrome:
		var st := chrome.get_theme_stylebox("panel") as StyleBoxFlat
		return st.bg_color if st else Color(0, 0, 0, 0)
	var st2 := _empty_import.get_theme_stylebox("normal") as StyleBoxFlat
	return st2.bg_color if st2 else Color(0, 0, 0, 0)


func is_empty_import_hot() -> bool:
	return _empty_import != null and bool(_empty_import.get_meta("empty_import_hot", false))


func focus_empty_import_for_test() -> void:
	## Force hover/focus chrome (cyan-600 + scale-105) for smoke/capture.
	if _empty_import == null:
		return
	_empty_import.grab_focus()
	_apply_empty_import_visual(true)


func _is_empty_view() -> bool:
	return _force_empty or _tracks.is_empty()


func _set_empty_visible(on: bool) -> void:
	if _empty_host:
		_empty_host.visible = on
	# Phaser empty branch hides carousel + corner chips; keep header title/system.
	var center := get_node_or_null("Center") as Control
	var bottom := get_node_or_null("Bottom") as Control
	if center:
		center.visible = not on
	if bottom:
		bottom.visible = not on
	if back_btn:
		back_btn.visible = not on
	if import_btn:
		import_btn.visible = not on


func force_empty_for_test(on: bool = true) -> void:
	_force_empty = on
	_refresh_card()


func is_empty_state_visible() -> bool:
	return _empty_host != null and _empty_host.visible


func get_empty_title_text() -> String:
	return _empty_title.text if _empty_title else ""


func get_empty_body_text() -> String:
	return _empty_body.text if _empty_body else ""


func get_empty_import_text() -> String:
	return _empty_import.text if _empty_import else ""


func get_empty_abort_text() -> String:
	return _empty_abort.text if _empty_abort else ""


func get_empty_panel_border_color() -> Color:
	if _empty_panel == null:
		return Color(0, 0, 0, 0)
	return _empty_panel.get("border_color") as Color


func has_empty_dashed_border() -> bool:
	if _empty_panel == null or _empty_panel.get_script() == null:
		return false
	return str(_empty_panel.get_script().resource_path).ends_with("dashed_border_panel.gd")


func _setup_corner_chrome() -> void:
	## Phaser: absolute top-left BACK (red) + top-right IMPORT (green).
	var top := get_node_or_null("Top") as Control
	if top:
		if back_btn.get_parent() == top:
			top.remove_child(back_btn)
			add_child(back_btn)
		if import_btn.get_parent() == top:
			top.remove_child(import_btn)
			add_child(import_btn)
		top.visible = false
	_style_back_chip()
	_style_import_chip()
	_place_corner_btns()
	if not resized.is_connected(_place_corner_btns):
		resized.connect(_place_corner_btns)


func _place_corner_btns() -> void:
	if back_btn:
		back_btn.set_anchors_preset(Control.PRESET_TOP_LEFT)
		back_btn.position = Vector2(32, 32)
		back_btn.z_index = 50
		if back_btn.has_meta("cta_focused"):
			_apply_cta_visual(back_btn, bool(back_btn.get_meta("cta_focused")))
	if import_btn:
		import_btn.set_anchors_preset(Control.PRESET_TOP_RIGHT)
		var iw := maxf(import_btn.get_combined_minimum_size().x, 140.0)
		import_btn.position = Vector2(size.x - iw - 32.0, 32.0)
		import_btn.z_index = 50
		if import_btn.has_meta("cta_focused"):
			_apply_cta_visual(import_btn, bool(import_btn.get_meta("cta_focused")))


func _style_back_chip() -> void:
	## Phaser: border-red-500/50 text-red-500 font-mono [ ESC / BACK ].
	if back_btn == null:
		return
	back_btn.custom_minimum_size = Vector2(0, 36)
	back_btn.add_theme_font_size_override("font_size", 13)
	_wire_cta_focus(
		back_btn,
		Color(0.94, 0.27, 0.27, 0.55), # red-500/50
		Color(0, 0, 0, 0.35),
		Color(0.94, 0.27, 0.27),
		4,
		Vector4(10, 10, 6, 6),
		1
	)


func _style_import_chip() -> void:
	## Phaser: border-green-500/50 text-green-500 + Upload.
	if import_btn == null:
		return
	import_btn.custom_minimum_size = Vector2(0, 36)
	import_btn.add_theme_font_size_override("font_size", 13)
	_wire_cta_focus(
		import_btn,
		Color(0.13, 0.77, 0.37, 0.55), # green-500/50
		Color(0, 0, 0, 0.35),
		Color(0.13, 0.77, 0.37),
		4,
		Vector4(14, 14, 6, 6),
		1
	)


func _wire_cta_focus(
	btn: Button,
	border: Color,
	bg: Color,
	font: Color,
	radius: int,
	margins: Vector4,
	border_w: int
) -> void:
	## Phaser getHighlightClass: ring-2 ring-white scale-110 bg-cyan-800 when focused.
	btn.focus_mode = Control.FOCUS_ALL
	btn.set_meta("cta_border", border)
	btn.set_meta("cta_bg", bg)
	btn.set_meta("cta_font", font)
	btn.set_meta("cta_radius", radius)
	btn.set_meta("cta_margins", margins)
	btn.set_meta("cta_border_w", border_w)
	if not btn.has_meta("cta_focus_wired"):
		btn.focus_entered.connect(_on_cta_focus.bind(btn))
		btn.focus_exited.connect(_on_cta_blur.bind(btn))
		btn.mouse_entered.connect(_on_cta_focus.bind(btn))
		btn.mouse_exited.connect(_on_cta_mouse_exit.bind(btn))
		btn.set_meta("cta_focus_wired", true)
	_apply_cta_visual(btn, false)


func _ensure_cta_chrome(btn: Button) -> PanelContainer:
	## Inner panel so scale-110 survives container layout (Button.scale is reset next frame).
	var existing := btn.get_node_or_null("KickChrome") as PanelContainer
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
	btn.add_child(chrome)
	btn.move_child(chrome, 0)
	return chrome


func _apply_cta_visual(btn: Button, focused: bool) -> void:
	## Phaser MusicSelectMenu getHighlightClass: ring-white + scale-110 + cyan-800.
	if btn == null:
		return
	var border: Color = btn.get_meta("cta_border") if btn.has_meta("cta_border") else Color(1, 1, 1)
	var bg: Color = btn.get_meta("cta_bg") if btn.has_meta("cta_bg") else Color(0, 0, 0, 0.35)
	var font: Color = btn.get_meta("cta_font") if btn.has_meta("cta_font") else Color(1, 1, 1)
	var radius: int = int(btn.get_meta("cta_radius")) if btn.has_meta("cta_radius") else 4
	var margins: Vector4 = btn.get_meta("cta_margins") if btn.has_meta("cta_margins") else Vector4(10, 10, 6, 6)
	var border_w: int = int(btn.get_meta("cta_border_w")) if btn.has_meta("cta_border_w") else 1
	var chrome := _ensure_cta_chrome(btn)
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(radius)
	st.content_margin_left = margins.x
	st.content_margin_right = margins.y
	st.content_margin_top = margins.z
	st.content_margin_bottom = margins.w
	var lab_color := font
	if btn.disabled:
		focused = false
		st.bg_color = Color(0.15, 0.22, 0.28, 0.9)
		st.border_color = Color(0.3, 0.35, 0.4)
		st.set_border_width_all(1)
		st.shadow_size = 0
		lab_color = Color(0.55, 0.6, 0.65)
	elif focused:
		st.bg_color = Color(0.082, 0.369, 0.459) # cyan-800
		st.border_color = Color(1, 1, 1)
		st.set_border_width_all(2)
		st.shadow_color = Color(1, 1, 1, 0.28)
		st.shadow_size = 10
		lab_color = Color.WHITE
	else:
		st.bg_color = bg
		st.border_color = border
		st.set_border_width_all(border_w)
		st.shadow_size = 0
		# Keep play CTA soft cyan glow when idle.
		if btn == play_btn:
			st.shadow_color = Color(0.02, 0.71, 0.83, 0.35)
			st.shadow_size = 12
	var empty := StyleBoxEmpty.new()
	for sk in ["normal", "hover", "pressed", "focus", "disabled"]:
		btn.add_theme_stylebox_override(sk, empty)
	chrome.add_theme_stylebox_override("panel", st)
	btn.scale = Vector2.ONE
	var pivot := btn.size * 0.5 if btn.size.x > 1.0 else Vector2(maxf(btn.custom_minimum_size.x, 80.0) * 0.5, maxf(btn.custom_minimum_size.y, 36.0) * 0.5)
	chrome.pivot_offset = pivot
	chrome.scale = Vector2(1.1, 1.1) if focused else Vector2.ONE
	btn.modulate = Color(1, 1, 1, 1.0) if focused else Color(1, 1, 1, 0.8) # opacity-80 idle
	var lab := chrome.get_node_or_null("ActionLabel") as Label
	if lab:
		lab.text = btn.text
		lab.add_theme_color_override("font_color", lab_color)
		var fs := btn.get_theme_font_size("font_size")
		lab.add_theme_font_size_override("font_size", fs if fs > 0 else 13)
	btn.add_theme_color_override("font_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_hover_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_pressed_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_focus_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_disabled_color", Color(1, 1, 1, 0))
	btn.set_meta("cta_focused", focused)
	_sync_vinyl_rim_focus()


func _any_cta_focused() -> bool:
	for which in ["back", "import", "play", "delete"]:
		var b := _cta_btn(which)
		if b and bool(b.get_meta("cta_focused")) if b.has_meta("cta_focused") else false:
			return true
	return false


func _sync_vinyl_rim_focus() -> void:
	## Phaser: active disc border-white only while navIndex === track idx (not on CTAs).
	if _vinyl == null:
		return
	_vinyl.set_rim_focused(not _is_empty_view() and not _any_cta_focused() and _vinyl.visible)


func get_vinyl_rim_color() -> Color:
	return _vinyl.get_rim_color() if _vinyl else Color(0, 0, 0, 0)


func is_vinyl_rim_focused() -> bool:
	return _vinyl != null and _vinyl.is_rim_focused()


func focus_vinyl_for_test() -> void:
	## Clear CTA focus so active disc shows border-white.
	clear_cta_focus_for_test()
	_sync_vinyl_rim_focus()


func _on_cta_focus(btn: Button) -> void:
	_apply_cta_visual(btn, true)


func _on_cta_blur(btn: Button) -> void:
	var owner := get_viewport().gui_get_focus_owner() as Button
	if owner == btn:
		return
	_apply_cta_visual(btn, false)


func _on_cta_mouse_exit(btn: Button) -> void:
	if btn.has_focus():
		return
	_apply_cta_visual(btn, false)


func _cta_btn(which: String) -> Button:
	match which:
		"back":
			return back_btn
		"import":
			return import_btn
		"play":
			return play_btn
		"delete":
			return delete_btn
	return null


func _cta_panel_style(btn: Button) -> StyleBoxFlat:
	if btn == null:
		return null
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	if chrome:
		return chrome.get_theme_stylebox("panel") as StyleBoxFlat
	return btn.get_theme_stylebox("normal") as StyleBoxFlat


func get_cta_border_color(which: String) -> Color:
	var st := _cta_panel_style(_cta_btn(which))
	return st.border_color if st else Color(0, 0, 0, 0)


func get_cta_bg_color(which: String) -> Color:
	var st := _cta_panel_style(_cta_btn(which))
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_cta_scale(which: String) -> float:
	var btn := _cta_btn(which)
	if btn == null:
		return 1.0
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	return chrome.scale.x if chrome else btn.scale.x


func is_cta_focused(which: String) -> bool:
	var btn := _cta_btn(which)
	if btn == null:
		return false
	return bool(btn.get_meta("cta_focused")) if btn.has_meta("cta_focused") else false


func focus_cta_for_test(which: String) -> void:
	var btn := _cta_btn(which)
	if btn == null:
		return
	btn.grab_focus()
	_apply_cta_visual(btn, true)
	for other in ["back", "import", "play", "delete"]:
		if other == which:
			continue
		var ob := _cta_btn(other)
		if ob:
			_apply_cta_visual(ob, false)


func clear_cta_focus_for_test() -> void:
	for which in ["back", "import", "play", "delete"]:
		var btn := _cta_btn(which)
		if btn:
			_apply_cta_visual(btn, false)


func _setup_type_badge() -> void:
	## Phaser cyan type chip next to track meta.
	if card_meta == null:
		return
	var vbox := card_meta.get_parent() as VBoxContainer
	if vbox == null:
		return
	_meta_row = HBoxContainer.new()
	_meta_row.name = "MetaRow"
	_meta_row.alignment = BoxContainer.ALIGNMENT_CENTER
	_meta_row.add_theme_constant_override("separation", 12)
	var meta_idx := card_meta.get_index()
	vbox.add_child(_meta_row)
	vbox.move_child(_meta_row, meta_idx)
	vbox.remove_child(card_meta)
	_type_badge = PanelContainer.new()
	_type_badge.name = "TypeBadge"
	var bst := StyleBoxFlat.new()
	bst.bg_color = Color(0.06, 0.28, 0.35, 0.25) # cyan-900/20
	bst.border_color = Color(0.02, 0.71, 0.83, 0.55) # cyan-500/50
	bst.set_border_width_all(1)
	bst.set_corner_radius_all(4)
	bst.content_margin_left = 8
	bst.content_margin_right = 8
	bst.content_margin_top = 3
	bst.content_margin_bottom = 3
	_type_badge.add_theme_stylebox_override("panel", bst)
	_type_badge_lbl = Label.new()
	_type_badge_lbl.name = "TypeBadgeLabel"
	_type_badge_lbl.add_theme_font_size_override("font_size", 11)
	_type_badge_lbl.add_theme_color_override("font_color", Color(0.13, 0.83, 0.93))
	_type_badge.add_child(_type_badge_lbl)
	_meta_row.add_child(_type_badge)
	_meta_row.add_child(card_meta)
	card_meta.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	card_meta.add_theme_color_override("font_color", Color(0.13, 0.83, 0.93))


func get_back_border_color() -> Color:
	return get_cta_border_color("back")


func get_import_border_color() -> Color:
	return get_cta_border_color("import")


func get_back_text() -> String:
	return back_btn.text if back_btn else ""


func get_import_text() -> String:
	return import_btn.text if import_btn else ""


func get_type_badge_text() -> String:
	return _type_badge_lbl.text if _type_badge_lbl else ""


func get_type_badge_border_color() -> Color:
	if _type_badge == null:
		return Color(0, 0, 0, 0)
	var st: StyleBoxFlat = _type_badge.get_theme_stylebox("panel") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func is_type_badge_visible() -> bool:
	return _type_badge != null and _type_badge.visible


func _setup_stats_pill() -> void:
	## Phaser MusicSelectMenu: rounded-full cyan stats pill (HIGH SCORE | CLEAR!/FAILED).
	if card_score == null or card_status == null:
		return
	var vbox := card_score.get_parent() as VBoxContainer
	if vbox == null:
		return
	_stats_pill = PanelContainer.new()
	_stats_pill.name = "StatsPill"
	var pst := StyleBoxFlat.new()
	pst.bg_color = Color(0, 0, 0, 0.5) # black/50
	pst.border_color = Color(0.06, 0.28, 0.35, 0.55) # cyan-900/50
	pst.set_border_width_all(1)
	pst.set_corner_radius_all(999) # rounded-full
	pst.content_margin_left = 24
	pst.content_margin_right = 24
	pst.content_margin_top = 8
	pst.content_margin_bottom = 8
	_stats_pill.add_theme_stylebox_override("panel", pst)
	var row := HBoxContainer.new()
	row.name = "StatsRow"
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 28)
	_stats_pill.add_child(row)

	var score_col := VBoxContainer.new()
	score_col.name = "ScoreCol"
	score_col.alignment = BoxContainer.ALIGNMENT_CENTER
	score_col.add_theme_constant_override("separation", 2)
	_hs_caption = Label.new()
	_hs_caption.name = "HighScoreCaption"
	_hs_caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hs_caption.add_theme_font_size_override("font_size", 10)
	_hs_caption.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5)) # gray-500
	score_col.add_child(_hs_caption)

	var status_idx := card_status.get_index()
	vbox.remove_child(card_status)
	vbox.remove_child(card_score)
	vbox.add_child(_stats_pill)
	vbox.move_child(_stats_pill, status_idx)

	card_score.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	card_score.add_theme_font_size_override("font_size", 20)
	card_score.add_theme_color_override("font_color", Color(0.02, 0.71, 0.83)) # cyan-500
	score_col.add_child(card_score)
	row.add_child(score_col)

	_stats_divider = ColorRect.new()
	_stats_divider.name = "StatsDivider"
	_stats_divider.custom_minimum_size = Vector2(1, 36)
	_stats_divider.color = Color(0.06, 0.28, 0.35, 0.55) # cyan-900/50
	_stats_divider.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	row.add_child(_stats_divider)

	var status_col := VBoxContainer.new()
	status_col.name = "StatusCol"
	status_col.alignment = BoxContainer.ALIGNMENT_CENTER
	card_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	card_status.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	card_status.add_theme_font_size_override("font_size", 20)
	status_col.add_child(card_status)
	row.add_child(status_col)
	_refresh_stats_pill_labels()


func _refresh_stats_pill_labels() -> void:
	if _hs_caption:
		_hs_caption.text = LanguageManager.t("music.high_score")


func get_stats_pill_border_color() -> Color:
	if _stats_pill == null:
		return Color(0, 0, 0, 0)
	var st: StyleBoxFlat = _stats_pill.get_theme_stylebox("panel") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func get_stats_pill_corner_radius() -> int:
	if _stats_pill == null:
		return 0
	var st: StyleBoxFlat = _stats_pill.get_theme_stylebox("panel") as StyleBoxFlat
	return st.corner_radius_top_left if st else 0


func get_stats_pill_bg_color() -> Color:
	if _stats_pill == null:
		return Color(0, 0, 0, 0)
	var st: StyleBoxFlat = _stats_pill.get_theme_stylebox("panel") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func has_stats_pill() -> bool:
	return _stats_pill != null and is_instance_valid(_stats_pill)


func get_high_score_caption() -> String:
	return _hs_caption.text if _hs_caption else ""


func has_stats_divider() -> bool:
	return _stats_divider != null and is_instance_valid(_stats_divider)


func _setup_carousel_chrome() -> void:
	## Phaser MusicSelectMenu: 3-disc rack (active scale-105, neighbors scale-75/opacity-40 ±256px) + cyan 48px chevrons.
	var center := $Center as VBoxContainer
	if center:
		center.offset_left = -480.0
		center.offset_right = 480.0
		center.offset_top = -340.0
	vinyl_host.custom_minimum_size = Vector2(920, 340)
	vinyl_host.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	vinyl_host.clip_contents = false

	var mid := Vector2(460, 170)
	_place_carousel_disc(_vinyl, mid, 1.05, 1.0, true, 10)

	_vinyl_left = VinylDisc.new()
	_vinyl_left.name = "VinylLeft"
	vinyl_host.add_child(_vinyl_left)
	_place_carousel_disc(_vinyl_left, mid + Vector2(-256, 0), 0.75, 0.4, false, 0)

	_vinyl_right = VinylDisc.new()
	_vinyl_right.name = "VinylRight"
	vinyl_host.add_child(_vinyl_right)
	_place_carousel_disc(_vinyl_right, mid + Vector2(256, 0), 0.75, 0.4, false, 0)

	# Absolute side chevrons on the stage (Phaser left-4 / right-4).
	var row := prev_btn.get_parent() as Control
	if row:
		row.remove_child(prev_btn)
		row.remove_child(next_btn)
		row.visible = false
	vinyl_host.add_child(prev_btn)
	vinyl_host.add_child(next_btn)
	_style_carousel_chevron(prev_btn, true)
	_style_carousel_chevron(next_btn, false)
	_refresh_carousel_discs()


func _place_carousel_disc(disc: VinylDisc, center: Vector2, scl: float, alpha: float, spin: bool, z: int) -> void:
	disc.set_anchors_preset(Control.PRESET_TOP_LEFT)
	disc.anchor_right = 0.0
	disc.anchor_bottom = 0.0
	disc.custom_minimum_size = Vector2(280, 280)
	disc.size = Vector2(280, 280)
	disc.pivot_offset = Vector2(140, 140)
	disc.scale = Vector2(scl, scl)
	disc.modulate = Color(1, 1, 1, alpha)
	disc.position = center - disc.pivot_offset
	disc.z_index = z
	disc.set_spinning(spin)


func _style_carousel_chevron(btn: Button, is_prev: bool) -> void:
	## Phaser ChevronLeft/Right size={48} text-cyan-400 + hover:bg-white/10 rounded-full.
	btn.focus_mode = Control.FOCUS_NONE
	btn.custom_minimum_size = Vector2(64, 64)
	btn.text = "◀" if is_prev else "▶"
	btn.z_index = 20
	var idle := StyleBoxFlat.new()
	idle.bg_color = Color(0, 0, 0, 0)
	idle.set_corner_radius_all(32) # rounded-full
	idle.content_margin_left = 8
	idle.content_margin_right = 8
	idle.content_margin_top = 8
	idle.content_margin_bottom = 8
	btn.add_theme_stylebox_override("normal", idle)
	var hot := idle.duplicate() as StyleBoxFlat
	hot.bg_color = Color(1, 1, 1, 0.1) # hover:bg-white/10
	btn.add_theme_stylebox_override("hover", hot)
	btn.add_theme_stylebox_override("pressed", hot)
	btn.add_theme_stylebox_override("focus", hot)
	btn.add_theme_font_size_override("font_size", 48)
	btn.add_theme_color_override("font_color", Color(0.13, 0.83, 0.93)) # cyan-400
	btn.add_theme_color_override("font_hover_color", Color(0.6, 0.95, 1.0))
	btn.add_theme_color_override("font_pressed_color", Color(0.9, 1.0, 1.0))
	btn.set_anchors_preset(Control.PRESET_CENTER_LEFT if is_prev else Control.PRESET_CENTER_RIGHT)
	if is_prev:
		btn.offset_left = 8.0
		btn.offset_right = 72.0
	else:
		btn.offset_left = -72.0
		btn.offset_right = -8.0
	btn.offset_top = -32.0
	btn.offset_bottom = 32.0


func get_chevron_hover_bg_color() -> Color:
	if prev_btn == null:
		return Color(0, 0, 0, 0)
	var st := prev_btn.get_theme_stylebox("hover") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func hover_chevron_for_test(which: String = "prev") -> void:
	var btn := prev_btn if which == "prev" else next_btn
	if btn == null:
		return
	var hot := btn.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		btn.add_theme_stylebox_override("normal", hot.duplicate())
	btn.set_meta("chevron_hovered", true)


func is_chevron_hovered(which: String = "prev") -> bool:
	var btn := prev_btn if which == "prev" else next_btn
	return btn != null and bool(btn.get_meta("chevron_hovered", false))


func get_chevron_bg_color(which: String = "prev") -> Color:
	var btn := prev_btn if which == "prev" else next_btn
	if btn == null:
		return Color(0, 0, 0, 0)
	var st := btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func _refresh_carousel_discs() -> void:
	if _vinyl == null:
		return
	if _is_empty_view() or _tracks.is_empty():
		_vinyl.visible = false
		if _vinyl_left:
			_vinyl_left.visible = false
		if _vinyl_right:
			_vinyl_right.visible = false
		if prev_btn:
			prev_btn.visible = false
		if next_btn:
			next_btn.visible = false
		return
	_vinyl.visible = true
	_vinyl.set_spinning(true)
	_place_carousel_disc(_vinyl, Vector2(460, 170), 1.05, 1.0, true, 10)
	_vinyl.set_accent(_ACCENTS[_index % _ACCENTS.size()])
	_sync_vinyl_rim_focus()
	var n := _tracks.size()
	var show_nav := n > 1
	if prev_btn:
		prev_btn.visible = show_nav
	if next_btn:
		next_btn.visible = show_nav
	# Phaser only renders real neighbors (no wrap ghosts).
	if _vinyl_left:
		if _index > 0:
			_vinyl_left.visible = true
			_place_carousel_disc(_vinyl_left, Vector2(460 - 256, 170), 0.75, 0.4, false, 0)
			_vinyl_left.set_accent(_ACCENTS[(_index - 1) % _ACCENTS.size()])
			_vinyl_left.set_spinning(false)
			_vinyl_left.set_rim_focused(false)
		else:
			_vinyl_left.visible = false
	if _vinyl_right:
		if _index < n - 1:
			_vinyl_right.visible = true
			_place_carousel_disc(_vinyl_right, Vector2(460 + 256, 170), 0.75, 0.4, false, 0)
			_vinyl_right.set_accent(_ACCENTS[(_index + 1) % _ACCENTS.size()])
			_vinyl_right.set_spinning(false)
			_vinyl_right.set_rim_focused(false)
		else:
			_vinyl_right.visible = false


func _style_play_cta() -> void:
	## Phaser MusicSelectMenu: bg-cyan-600 rounded-full Play + START MISSION.
	if play_btn == null:
		return
	play_btn.custom_minimum_size = Vector2(240, 52)
	play_btn.add_theme_font_size_override("font_size", 18)
	_wire_cta_focus(
		play_btn,
		Color(0.09, 0.75, 0.82, 0.85),
		Color(0.031, 0.647, 0.722, 1.0), # cyan-600
		Color.WHITE,
		26, # rounded-full
		Vector4(28, 28, 12, 12),
		1
	)


func _style_delete_cta() -> void:
	## Phaser MusicSelectMenu: rounded-full red X delete chip.
	if delete_btn == null:
		return
	delete_btn.custom_minimum_size = Vector2(48, 48)
	delete_btn.add_theme_font_size_override("font_size", 18)
	_wire_cta_focus(
		delete_btn,
		Color(0.94, 0.27, 0.27), # red-500
		Color(0.94, 0.27, 0.27, 0.22), # red-500/20
		Color(0.94, 0.27, 0.27),
		24,
		Vector4(8, 8, 8, 8),
		2
	)


func get_play_bg_color() -> Color:
	return get_cta_bg_color("play")


func get_play_corner_radius() -> int:
	var st := _cta_panel_style(play_btn)
	return int(st.corner_radius_top_left) if st else -1


func get_delete_corner_radius() -> int:
	var st := _cta_panel_style(delete_btn)
	return int(st.corner_radius_top_left) if st else -1


func get_delete_border_color() -> Color:
	return get_cta_border_color("delete")


func _setup_title_chrome() -> void:
	## Phaser MusicSelectMenu: text-4xl italic cyan header + text-5xl italic white track title.
	if title:
		title.visible = false
	_title_rich = RichTextLabel.new()
	_title_rich.name = "TitleRich"
	_title_rich.bbcode_enabled = true
	_title_rich.fit_content = true
	_title_rich.scroll_active = false
	_title_rich.autowrap_mode = TextServer.AUTOWRAP_OFF
	_title_rich.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title_rich.add_theme_font_size_override("normal_font_size", 36)
	_title_rich.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_title_rich.set_anchors_preset(Control.PRESET_TOP_WIDE)
	_title_rich.offset_top = 18.0
	_title_rich.offset_bottom = 62.0
	_title_rich.offset_left = 160.0
	_title_rich.offset_right = -160.0
	add_child(_title_rich)

	if card_title:
		card_title.visible = false
	_track_title_rich = RichTextLabel.new()
	_track_title_rich.name = "TrackTitleRich"
	_track_title_rich.bbcode_enabled = true
	_track_title_rich.fit_content = true
	_track_title_rich.scroll_active = false
	_track_title_rich.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_track_title_rich.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_track_title_rich.add_theme_font_size_override("normal_font_size", 48)
	_track_title_rich.add_theme_constant_override("outline_size", 2)
	_track_title_rich.add_theme_color_override("font_outline_color", Color(1, 1, 1, 0.35))
	_track_title_rich.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var vbox := card_title.get_parent() as VBoxContainer
	if vbox:
		vbox.add_child(_track_title_rich)
		vbox.move_child(_track_title_rich, card_title.get_index())


func _header_title_bbcode(raw: String) -> String:
	## Phaser: text-4xl font-black italic text-cyan-500.
	var safe := raw.replace("[", "(").replace("]", ")")
	return "[center][font_size=36][b][i][color=#06b6d4]%s[/color][/i][/b][/font_size][/center]" % safe


func _track_title_bbcode(raw: String) -> String:
	## Phaser: text-5xl font-black italic white + soft glow.
	var safe := raw.replace("[", "(").replace("]", ")")
	return "[center][font_size=48][b][i][color=#ffffff]%s[/color][/i][/b][/font_size][/center]" % safe


func _apply_header_title(raw: String) -> void:
	title.text = raw
	if _title_rich:
		_title_rich.text = _header_title_bbcode(raw)


func _apply_track_title(raw: String) -> void:
	card_title.text = raw
	if _track_title_rich:
		_track_title_rich.text = _track_title_bbcode(raw)


func get_header_title_text() -> String:
	if _title_rich != null:
		return _title_rich.get_parsed_text().strip_edges()
	return title.text if title else ""


func get_header_title_font_size() -> int:
	return _title_rich.get_theme_font_size("normal_font_size") if _title_rich else 0


func get_track_title_text() -> String:
	if _track_title_rich != null:
		return _track_title_rich.get_parsed_text().strip_edges()
	return card_title.text if card_title else ""


func get_track_title_font_size() -> int:
	return _track_title_rich.get_theme_font_size("normal_font_size") if _track_title_rich else 0


func _refresh_hint() -> void:
	# Phaser shows import tip when only one track is available.
	if hint == null:
		return
	if _tracks.size() <= 1:
		hint.text = LanguageManager.t("music.tip")
	else:
		hint.text = LanguageManager.t("music.hint")


func has_vinyl() -> bool:
	return _vinyl != null and is_instance_valid(_vinyl)


func has_carousel_neighbors() -> bool:
	return _vinyl_left != null and _vinyl_right != null and is_instance_valid(_vinyl_left) and is_instance_valid(_vinyl_right)


func get_carousel_neighbor_count() -> int:
	var n := 0
	if _vinyl_left != null and _vinyl_left.visible:
		n += 1
	if _vinyl_right != null and _vinyl_right.visible:
		n += 1
	return n


func get_active_vinyl_scale() -> float:
	return _vinyl.scale.x if has_vinyl() else 0.0


func get_neighbor_vinyl_scale() -> float:
	if _vinyl_right != null and _vinyl_right.visible:
		return _vinyl_right.scale.x
	if _vinyl_left != null and _vinyl_left.visible:
		return _vinyl_left.scale.x
	return 0.0


func get_neighbor_vinyl_alpha() -> float:
	if _vinyl_right != null and _vinyl_right.visible:
		return _vinyl_right.modulate.a
	if _vinyl_left != null and _vinyl_left.visible:
		return _vinyl_left.modulate.a
	return 0.0


func get_chevron_font_size() -> int:
	return prev_btn.get_theme_font_size("font_size") if prev_btn else 0


func is_vinyl_spinning() -> bool:
	return has_vinyl() and bool(_vinyl.spinning) and _vinyl.visible


func get_play_text() -> String:
	return play_btn.text if play_btn else ""


func get_system_text() -> String:
	return system_lbl.text if system_lbl else ""


func get_hint_text() -> String:
	return hint.text if hint else ""


func get_score_text() -> String:
	return card_score.text if card_score else ""


func get_status_text() -> String:
	return card_status.text if card_status else ""


func is_track_cleared() -> bool:
	if _tracks.is_empty():
		return false
	var id := str(_tracks[_index].get("id", ""))
	return bool(SaveManager.get_track_score(id).get("cleared", false))


func get_carousel_index() -> int:
	return _index


func _process(delta: float) -> void:
	# Phaser empty Upload glyph bounce.
	if _empty_host != null and _empty_host.visible and _empty_glyph != null:
		_empty_bounce = fmod(_empty_bounce + delta * 4.0, TAU)
		_empty_glyph.position.y = -4.0 * absf(sin(_empty_bounce))
	# Phaser CLEAR! pulse glow.
	if card_status == null or not is_track_cleared():
		return
	_status_pulse = fmod(_status_pulse + delta * 2.5, TAU)
	var a := 0.7 + 0.3 * sin(_status_pulse)
	card_status.modulate = Color(_CLEAR_COLOR.r, _CLEAR_COLOR.g, _CLEAR_COLOR.b, a)


func get_track_count() -> int:
	return _tracks.size()


func select_index(i: int) -> void:
	if _tracks.is_empty():
		_index = 0
		_refresh_card()
		return
	_index = posmod(i, _tracks.size())
	_refresh_card()


func next_track() -> void:
	select_index(_index + 1)


func prev_track() -> void:
	select_index(_index - 1)


func _reload() -> void:
	_tracks = MusicController.get_tracks()
	if _index >= _tracks.size():
		_index = maxi(0, _tracks.size() - 1)
	_refresh_card()


func _refresh_card() -> void:
	_refresh_empty_labels()
	if _is_empty_view():
		_set_empty_visible(true)
		_apply_track_title("—")
		card_meta.text = ""
		if _type_badge:
			_type_badge.visible = false
		card_status.text = ""
		card_score.text = ""
		if _hs_caption:
			_hs_caption.text = ""
		if _stats_pill:
			_stats_pill.visible = false
		play_btn.disabled = true
		delete_btn.visible = false
		_apply_cta_visual(play_btn, false)
		_refresh_hint()
		if _vinyl:
			_vinyl.set_spinning(false)
			_vinyl.visible = false
		_refresh_carousel_discs()
		return
	_set_empty_visible(false)
	play_btn.disabled = false
	_apply_cta_visual(play_btn, bool(play_btn.get_meta("cta_focused")) if play_btn.has_meta("cta_focused") else false)
	if _vinyl:
		_vinyl.visible = true
		_vinyl.set_spinning(true)
		_vinyl.set_accent(_ACCENTS[_index % _ACCENTS.size()])
	_refresh_carousel_discs()
	var t: Dictionary = _tracks[_index]
	var id := str(t.get("id", ""))
	_apply_track_title(str(t.get("title", id)))
	var kind := str(t.get("type", "builtin"))
	## Phaser track.type chip: DEFAULT_TRACK / LOCAL_IMPORT.
	var type_chip := "LOCAL_IMPORT" if kind == "import" else "DEFAULT_TRACK"
	if _type_badge_lbl:
		_type_badge_lbl.text = type_chip
	if _type_badge:
		_type_badge.visible = true
	card_meta.text = "BPM %d  ·  %d / %d" % [int(t.get("bpm", 120)), _index + 1, _tracks.size()]
	var sc: Dictionary = SaveManager.get_track_score(id)
	var hs := int(sc.get("high_score", 0))
	var surv := float(sc.get("max_survival", 0.0))
	var cleared := bool(sc.get("cleared", false))
	# Phaser MusicSelectMenu: CLEAR! vs FAILED badge.
	_refresh_stats_pill_labels()
	if cleared:
		card_status.text = LanguageManager.t("music.clear")
		card_status.add_theme_color_override("font_color", _CLEAR_COLOR)
		card_status.modulate = Color(1, 1, 1, 1)
		_status_pulse = 0.0
	else:
		card_status.text = LanguageManager.t("music.failed")
		card_status.add_theme_color_override("font_color", _FAILED_COLOR)
		card_status.modulate = Color(1, 1, 1, 1)
	## Phaser pill: bold score number; keep MAX SURVIVAL for Godot chrome coverage.
	if hs > 0 or surv > 0.0:
		var hs_txt := _format_score_number(hs)
		if surv > 0.0:
			card_score.text = "%s\n%s %.0fs" % [hs_txt, LanguageManager.t("music.max_survival"), surv]
		else:
			card_score.text = hs_txt
	else:
		card_score.text = LanguageManager.t("music.no_score")
	if _stats_pill:
		_stats_pill.visible = true
	delete_btn.visible = (kind == "import")
	_refresh_hint()


func _format_score_number(n: int) -> String:
	## Phaser toLocaleString()-ish thousands separators.
	var s := str(n)
	var out := ""
	var count := 0
	for i in range(s.length() - 1, -1, -1):
		if count > 0 and count % 3 == 0:
			out = "," + out
		out = s[i] + out
		count += 1
	return out


func _on_prev() -> void:
	SfxManager.play_ui_click()
	prev_track()


func _on_next() -> void:
	SfxManager.play_ui_click()
	next_track()


func _on_play() -> void:
	if _tracks.is_empty():
		return
	SfxManager.play_ui_click()
	var id := str(_tracks[_index].get("id", ""))
	MusicController.play_track(id)
	get_tree().change_scene_to_file("res://scenes/game.tscn")


func _on_import() -> void:
	SfxManager.play_ui_click()
	file_dialog.popup_centered_ratio(0.7)


func _on_file_selected(path: String) -> void:
	var entry := MusicController.import_file(path)
	if entry.is_empty():
		hint.text = LanguageManager.t("music.import_failed")
		return
	_reload()
	for i in _tracks.size():
		if str(_tracks[i].get("id", "")) == str(entry.get("id", "")):
			select_index(i)
			break
	hint.text = LanguageManager.t("music.import_ok") % [str(entry.get("title", "")), int(entry.get("bpm", 120))]


func _on_delete() -> void:
	if _tracks.is_empty():
		return
	var t: Dictionary = _tracks[_index]
	if str(t.get("type", "")) != "import":
		return
	SfxManager.play_ui_click()
	_show_delete_confirm()


func _show_delete_confirm() -> void:
	## Phaser MusicSelectMenu ConfirmationModal before delete.
	if is_delete_confirm_open():
		return
	var dlg := ConfirmationModal.new()
	dlg.name = "DeleteConfirm"
	dlg.process_mode = Node.PROCESS_MODE_ALWAYS
	dlg.configure(
		LanguageManager.t("music.confirm_delete"),
		LanguageManager.t("music.confirm_delete_msg"),
		LanguageManager.t("music.delete"),
		LanguageManager.t("settings.cancel"),
		true
	)
	add_child(dlg)
	dlg.confirmed.connect(func():
		_confirm_delete_current()
	)
	dlg.popup_centered()


func _confirm_delete_current() -> void:
	if _tracks.is_empty():
		return
	var t: Dictionary = _tracks[_index]
	if str(t.get("type", "")) != "import":
		return
	MusicController.remove_imported(str(t.get("id", "")))
	_reload()
	hint.text = LanguageManager.t("music.deleted")


func is_delete_confirm_open() -> bool:
	var want := LanguageManager.t("music.confirm_delete")
	for c in get_children():
		if c is ConfirmationModal and is_instance_valid(c) and (c as CanvasItem).visible:
			if str((c as ConfirmationModal).title) == want:
				return true
	return false


func open_delete_confirm_for_test() -> void:
	## Smoke/capture helper: force-select an import if present, then open modal.
	for i in _tracks.size():
		if str(_tracks[i].get("type", "")) == "import":
			select_index(i)
			break
	_show_delete_confirm()


func confirm_delete_for_test() -> void:
	## Smoke helper: accept open delete dialog (or delete immediately).
	var want := LanguageManager.t("music.confirm_delete")
	for c in get_children():
		if c is ConfirmationModal and is_instance_valid(c) and (c as CanvasItem).visible:
			if str((c as ConfirmationModal).title) == want:
				(c as ConfirmationModal).select_confirm_for_test()
				(c as ConfirmationModal).activate_selection_for_test()
				return
	_confirm_delete_current()


func _on_back() -> void:
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_left"):
		_on_prev()
		get_viewport().set_input_as_handled()
	elif event.is_action_pressed("ui_right"):
		_on_next()
		get_viewport().set_input_as_handled()
	elif event.is_action_pressed("ui_accept"):
		_on_play()
		get_viewport().set_input_as_handled()
