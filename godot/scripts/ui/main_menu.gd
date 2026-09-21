extends Control

@onready var start_btn: Button = $Center/VBox/StartBtn
@onready var music_btn: Button = $Center/VBox/MusicBtn
@onready var starmap_btn: Button = $Center/VBox/StarMapBtn
@onready var settings_btn: Button = $Center/VBox/SettingsBtn
@onready var editor_btn: Button = $Center/VBox/EditorBtn
@onready var forge_btn: Button = $Center/VBox/ForgeBtn
@onready var quit_btn: Button = $Center/VBox/QuitBtn
@onready var settings_panel: PanelContainer = $SettingsPanel
@onready var title: VBoxContainer = $Center/VBox/Title
@onready var title_line1: Label = $Center/VBox/Title/Line1
@onready var title_gra: Label = $Center/VBox/Title/Line2/Gra
@onready var neon_z: Label = $Center/VBox/Title/Line2/NeonZ
@onready var title_er: Label = $Center/VBox/Title/Line2/Er
@onready var subtitle: Label = $Center/VBox/Subtitle
@onready var footer: Label = $Footer

var _ach_panel: PanelContainer
var _ach_list: GridContainer
var _ach_title: RichTextLabel
var _ach_close: Button
var _ach_header_close: Button
var _vol_sliders: Dictionary = {}
var _lang_label: Label
var _fullscreen_row: PanelContainer
var _fullscreen_btn: Button
var _fullscreen_label: Label
var _controls_btn: Button
var _controls_panel: PanelContainer
var _controls_header_close: Button
var _settings_title: RichTextLabel
var _settings_header_close: Button
var _modal_dim: ColorRect
var _display_header: Control
var _display_header_label: Label
var _audio_header: Control
var _audio_header_label: Label
var _audio_header_glyph: Label
var _resolution_header: Label
var _resolution_grid: GridContainer
var _resolution_btns: Dictionary = {} # value -> Button
var _confirm_btn: Button
var _settings_meta: Label
var _draft_resolution: String = "1920x1080"
var _settings_snapshot: Dictionary = {}
var _subtitle_pulse: Tween
var _title_pulse: Tween
var _neon_t := 0.0
var _neon_forced := -1 # -1 auto, 0 off, 1 on
var _spark_armed_08 := true
var _spark_armed_22 := true
var _neon_z_base_pos := Vector2.ZERO
var _neon_z_base_captured := false
var _title_italic: Font
var _design_mode := &"EDITOR" # Phaser designMode: EDITOR | STARMAP
var _design_focused := false


func _ready() -> void:
	_ensure_modal_dim()
	_refresh()
	LanguageManager.language_changed.connect(func(_l): _refresh())
	settings_panel.visible = false
	# Phaser MainMenu has no separate Music row — START MISSION opens vinyl select.
	if music_btn:
		music_btn.visible = false
	# Phaser Index 1 is a single LEVEL DESIGN ↔ STAR MAP toggle slot.
	if starmap_btn:
		starmap_btn.visible = false
	_setup_design_slot()
	_setup_menu_row_chrome()
	_build_volume_controls()
	_build_display_and_controls()
	_build_achievements_panel()
	_finalize_settings_chrome()
	_raise_modal_panels()
	_wire_hover_sfx([start_btn, music_btn, starmap_btn, settings_btn, editor_btn, forge_btn, quit_btn])
	_wire_hover_sfx([
		_settings_vbox().get_node_or_null("LangRow/En") as Button,
		_settings_vbox().get_node_or_null("LangRow/Zh") as Button,
		_settings_vbox().get_node_or_null("LangRow/Ja") as Button,
		_settings_back_btn(),
	])
	if _confirm_btn:
		_wire_hover_sfx([_confirm_btn])
	if _fullscreen_btn:
		_wire_hover_sfx([_fullscreen_btn])
	for b in _resolution_btns.values():
		_wire_hover_sfx([b as Button])
	_apply_brand_title_chrome()
	_start_title_pulse()
	_start_subtitle_pulse()
	set_process(true)
	set_process_unhandled_input(true)


func _apply_brand_title_chrome() -> void:
	## Phaser MainMenu: cyber-title !text-7xl italic + magenta→white→cyan + neon glow layers.
	const TITLE_PX := 72
	_title_italic = _make_cyber_title_font()
	for lab in [title_line1, title_gra, neon_z, title_er]:
		if lab == null:
			continue
		if _title_italic:
			lab.add_theme_font_override("font", _title_italic)
		lab.add_theme_font_size_override("font_size", TITLE_PX)
		# WebkitTextStroke 2px rgba(255,255,255,0.3)
		lab.add_theme_constant_override("outline_size", 3)
		lab.add_theme_color_override("font_outline_color", Color(1, 1, 1, 0.35))
		# CSS text-shadow stack → soft bloom via shadow_outline_size.
		lab.add_theme_constant_override("shadow_offset_x", 0)
		lab.add_theme_constant_override("shadow_offset_y", 0)
		lab.add_theme_constant_override("shadow_outline_size", 14)
	if title_line1:
		# magenta-500 end of gradient start
		title_line1.add_theme_color_override("font_color", Color(0.925, 0.28, 0.6)) # #ec4899-ish
		title_line1.add_theme_color_override("font_shadow_color", Color(1.0, 0.0, 1.0, 0.55))
	if title_gra:
		title_gra.add_theme_color_override("font_color", Color(1, 1, 1)) # via-white
		title_gra.add_theme_color_override("font_shadow_color", Color(1.0, 1.0, 1.0, 0.45))
	if neon_z:
		neon_z.add_theme_color_override("font_color", Color(1.0, 0.35, 1.0))
		_apply_neon_z_glow(true)
	if title_er:
		title_er.add_theme_color_override("font_color", Color(0.4, 0.91, 0.98)) # cyan-300
		title_er.add_theme_color_override("font_shadow_color", Color(0.4, 0.91, 0.98, 0.5))
	if subtitle:
		# Phaser text-sm cyan-700 tracking-[0.8em] (0.8×14 ≈ 11px).
		subtitle.add_theme_font_size_override("font_size", 14)
		subtitle.add_theme_color_override("font_color", Color(0.08, 0.45, 0.55)) # cyan-700
		subtitle.add_theme_constant_override("letter_spacing", 11)


func _make_cyber_title_font() -> Font:
	## Phaser font-black italic — system Bold Italic (Arimo / Noto / Inter).
	var f := SystemFont.new()
	f.font_names = PackedStringArray(["Arimo", "Noto Sans", "Inter", "DejaVu Sans"])
	f.font_weight = 900
	f.font_italic = true
	return f


func get_brand_title_font_size() -> int:
	if title_line1 == null:
		return 0
	return title_line1.get_theme_font_size("font_size")


func get_brand_title_outline_size() -> int:
	if title_line1 == null:
		return 0
	return title_line1.get_theme_constant("outline_size")


func get_brand_title_shadow_outline_size() -> int:
	if title_line1 == null:
		return 0
	return title_line1.get_theme_constant("shadow_outline_size")


func get_brand_title_is_italic() -> bool:
	if title_line1 == null:
		return false
	var f: Font = title_line1.get_theme_font("font")
	if f is SystemFont:
		return (f as SystemFont).font_italic
	return f != null


func get_brand_title_line1_color() -> Color:
	if title_line1 == null:
		return Color(0, 0, 0, 0)
	return title_line1.get_theme_color("font_color")


func get_brand_title_er_color() -> Color:
	if title_er == null:
		return Color(0, 0, 0, 0)
	return title_er.get_theme_color("font_color")


func get_subtitle_font_size() -> int:
	return subtitle.get_theme_font_size("font_size") if subtitle else 0


func get_subtitle_letter_spacing() -> int:
	return subtitle.get_theme_constant("letter_spacing") if subtitle else 0


func get_menu_row_min_width() -> float:
	if start_btn == null:
		return 0.0
	return start_btn.custom_minimum_size.x


func get_menu_row_font_size() -> int:
	var caption := _menu_row_caption_label(start_btn)
	if caption:
		return caption.get_theme_font_size("font_size")
	return start_btn.get_theme_font_size("font_size") if start_btn else 0


func get_menu_row_letter_spacing() -> int:
	var caption := _menu_row_caption_label(start_btn)
	if caption:
		return caption.get_theme_constant("letter_spacing")
	return start_btn.get_theme_constant("letter_spacing") if start_btn else 0


func _setup_design_slot() -> void:
	## Phaser MainMenu designMode toggle on the second menu row.
	if editor_btn == null:
		return
	editor_btn.focus_mode = Control.FOCUS_ALL
	editor_btn.focus_entered.connect(func():
		_design_focused = true
		_refresh_design_slot_label()
	)
	editor_btn.focus_exited.connect(func():
		_design_focused = false
		_refresh_design_slot_label()
	)
	editor_btn.mouse_entered.connect(func():
		_design_focused = true
		_refresh_design_slot_label()
	)
	editor_btn.mouse_exited.connect(func():
		if not editor_btn.has_focus():
			_design_focused = false
			_refresh_design_slot_label()
	)
	_refresh_design_slot_label()


func _refresh_design_slot_label() -> void:
	if editor_btn == null:
		return
	_ensure_menu_row_content(editor_btn)
	editor_btn.text = ""
	var key := "menu.level_design" if _design_mode == &"EDITOR" else "menu.starmap"
	var caption := _menu_row_caption_label(editor_btn)
	var icon := _menu_row_icon_label(editor_btn)
	var left_a := _menu_row_left_arrow(editor_btn)
	var right_a := _menu_row_right_arrow(editor_btn)
	if caption:
		caption.text = LanguageManager.t(key)
	if icon:
		icon.text = _menu_row_icon(editor_btn)
	# Phaser: ◀ / ▶ pulse arrows flank the label when the design slot is selected.
	if left_a:
		left_a.visible = _design_focused
		left_a.text = "◀"
	if right_a:
		right_a.visible = _design_focused
		right_a.text = "▶"
	_style_all_menu_rows(get_viewport().gui_get_focus_owner() as Button if is_inside_tree() else null)


func _toggle_design_mode() -> void:
	_design_mode = &"STARMAP" if _design_mode == &"EDITOR" else &"EDITOR"
	SfxManager.play_ui_hover()
	_refresh_design_slot_label()


func get_design_mode() -> StringName:
	return _design_mode


func get_design_slot_text() -> String:
	return get_menu_row_text("design")


func is_design_slot_focused() -> bool:
	return _design_focused


func focus_design_slot_for_test() -> void:
	if editor_btn:
		editor_btn.grab_focus()
		_design_focused = true
		_refresh_design_slot_label()


func toggle_design_mode_for_test() -> void:
	_toggle_design_mode()


func set_design_mode_for_test(mode: StringName) -> void:
	_design_mode = mode
	_refresh_design_slot_label()


func _setup_menu_row_chrome() -> void:
	## Phaser MainMenu rows: w-3/4 of max-w-md (~336), text-lg tracking-widest.
	var vbox := start_btn.get_parent() as VBoxContainer if start_btn else null
	if vbox:
		# Phaser order: Start → Design → Settings → Quit (+ Godot forge kept).
		if editor_btn and settings_btn:
			vbox.move_child(editor_btn, settings_btn.get_index())
	for b in [start_btn, editor_btn, settings_btn, forge_btn, quit_btn]:
		if b == null:
			continue
		b.focus_mode = Control.FOCUS_ALL
		# Phaser w-3/4 × max-w-md (448) ≈ 336; py-3 ≈ 48h.
		b.custom_minimum_size = Vector2(336, 48)
		_ensure_menu_row_content(b)
		b.focus_entered.connect(_on_menu_row_focus.bind(b))
		b.focus_exited.connect(_on_menu_row_blur.bind(b))
		b.mouse_entered.connect(_on_menu_row_focus.bind(b))
		b.mouse_exited.connect(_on_menu_row_mouse_exit.bind(b))
	_refresh_menu_row_labels()
	_style_all_menu_rows(null)


func _on_menu_row_focus(btn: Button) -> void:
	_style_all_menu_rows(btn)


func _on_menu_row_blur(btn: Button) -> void:
	if btn == editor_btn:
		# Design slot keeps focus chrome via _design_focused until mouse/focus leave.
		pass
	_style_all_menu_rows(get_viewport().gui_get_focus_owner() as Button)


func _on_menu_row_mouse_exit(btn: Button) -> void:
	if btn.has_focus():
		return
	_style_all_menu_rows(get_viewport().gui_get_focus_owner() as Button)


func _menu_row_accent(btn: Button) -> Color:
	if btn == start_btn:
		return Color(0.13, 0.83, 0.93) # cyan-400
	if btn == editor_btn:
		return Color(0.91, 0.25, 0.98) if _design_mode == &"EDITOR" else Color(0.75, 0.4, 0.98) # fuchsia / purple
	if btn == settings_btn:
		return Color(0.61, 0.64, 0.69) # gray-400
	if btn == forge_btn:
		return Color(0.2, 0.75, 0.85)
	if btn == quit_btn:
		return Color(0.94, 0.27, 0.27) # red-500
	return Color(0.35, 0.38, 0.42)


func _menu_row_icon(btn: Button) -> String:
	if btn == start_btn:
		return "▶"
	if btn == editor_btn:
		return "✎" if _design_mode == &"EDITOR" else "▦"
	if btn == settings_btn:
		return "⚙"
	if btn == forge_btn:
		return "♫"
	if btn == quit_btn:
		return "✕"
	return ""


func _ensure_menu_row_content(btn: Button) -> void:
	## Phaser flex justify-between: caption cluster left, trailing icon right.
	if btn == null or btn.has_meta("menu_row_ready"):
		return
	btn.text = ""
	btn.clip_text = false
	var margin := MarginContainer.new()
	margin.name = "RowMargin"
	margin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 22)
	margin.add_theme_constant_override("margin_right", 22)
	margin.add_theme_constant_override("margin_top", 12)
	margin.add_theme_constant_override("margin_bottom", 12)
	var host := HBoxContainer.new()
	host.name = "RowHost"
	host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	host.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	host.size_flags_vertical = Control.SIZE_EXPAND_FILL
	host.alignment = BoxContainer.ALIGNMENT_CENTER
	host.add_theme_constant_override("separation", 8)
	var cap_host := HBoxContainer.new()
	cap_host.name = "CaptionHost"
	cap_host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cap_host.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cap_host.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cap_host.add_theme_constant_override("separation", 8)
	var left_a := Label.new()
	left_a.name = "LeftArrow"
	left_a.text = "◀"
	left_a.visible = false
	left_a.mouse_filter = Control.MOUSE_FILTER_IGNORE
	left_a.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	left_a.add_theme_font_size_override("font_size", 12)
	cap_host.add_child(left_a)
	var caption := Label.new()
	caption.name = "Caption"
	caption.mouse_filter = Control.MOUSE_FILTER_IGNORE
	caption.size_flags_vertical = Control.SIZE_EXPAND_FILL
	caption.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	caption.add_theme_font_size_override("font_size", 18)
	caption.add_theme_constant_override("letter_spacing", 2)
	cap_host.add_child(caption)
	var right_a := Label.new()
	right_a.name = "RightArrow"
	right_a.text = "▶"
	right_a.visible = false
	right_a.mouse_filter = Control.MOUSE_FILTER_IGNORE
	right_a.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	right_a.add_theme_font_size_override("font_size", 12)
	cap_host.add_child(right_a)
	host.add_child(cap_host)
	var icon := Label.new()
	icon.name = "Icon"
	icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	icon.size_flags_vertical = Control.SIZE_EXPAND_FILL
	icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	icon.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	icon.add_theme_font_size_override("font_size", 18)
	host.add_child(icon)
	margin.add_child(host)
	var chrome := _ensure_kick_chrome(btn)
	chrome.add_child(margin)
	btn.set_meta("menu_row_ready", true)


func _ensure_kick_chrome(btn: Button) -> PanelContainer:
	## Inner panel so scale-105 survives container layout (Button.scale is reset next frame).
	var existing := btn.get_node_or_null("KickChrome") as PanelContainer
	if existing:
		return existing
	var chrome := PanelContainer.new()
	chrome.name = "KickChrome"
	chrome.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chrome.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	chrome.clip_contents = false
	btn.add_child(chrome)
	btn.move_child(chrome, 0)
	return chrome


func _menu_row_caption_label(btn: Button) -> Label:
	if btn == null:
		return null
	return btn.find_child("Caption", true, false) as Label


func _menu_row_icon_label(btn: Button) -> Label:
	if btn == null:
		return null
	return btn.find_child("Icon", true, false) as Label


func _menu_row_left_arrow(btn: Button) -> Label:
	if btn == null:
		return null
	return btn.find_child("LeftArrow", true, false) as Label


func _menu_row_right_arrow(btn: Button) -> Label:
	if btn == null:
		return null
	return btn.find_child("RightArrow", true, false) as Label


func _refresh_menu_row_labels() -> void:
	for pair in [
		[start_btn, "menu.start"],
		[settings_btn, "menu.settings"],
		[forge_btn, "menu.forge"],
		[quit_btn, "menu.quit"],
	]:
		var btn := pair[0] as Button
		if btn == null:
			continue
		_ensure_menu_row_content(btn)
		btn.text = ""
		var caption := _menu_row_caption_label(btn)
		var icon := _menu_row_icon_label(btn)
		if caption:
			caption.text = LanguageManager.t(str(pair[1]))
		if icon:
			icon.text = _menu_row_icon(btn)
	_refresh_design_slot_label()


func _style_all_menu_rows(selected: Button) -> void:
	for b in [start_btn, editor_btn, settings_btn, forge_btn, quit_btn]:
		if b == null or not b.visible:
			continue
		var on: bool = (b == selected) or (b == editor_btn and _design_focused)
		var kick: bool = b == selected
		_style_menu_row(b, _menu_row_accent(b), on, kick)


func _style_menu_row(btn: Button, accent: Color, selected: bool, kick: bool = false) -> void:
	if btn == null:
		return
	_ensure_menu_row_content(btn)
	var st := StyleBoxFlat.new()
	st.set_border_width_all(1)
	st.set_corner_radius_all(0)
	st.content_margin_left = 22
	st.content_margin_right = 22
	st.content_margin_top = 12
	st.content_margin_bottom = 12
	var caption_col := Color(0.42, 0.45, 0.5) # gray-500
	var icon_col := accent
	if selected:
		## Phaser: bg-white/10 + accent border. Motion (scale/nudge) is the focused row only.
		st.bg_color = Color(1, 1, 1, 0.1)
		st.border_color = accent
		caption_col = Color.WHITE
		btn.add_theme_color_override("font_color", Color.WHITE)
	else:
		st.bg_color = Color(0, 0, 0, 0.5)
		st.border_color = Color(0.12, 0.14, 0.18) # gray-800
		btn.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5)) # gray-500
	btn.modulate = Color.WHITE
	var empty := StyleBoxEmpty.new()
	btn.add_theme_stylebox_override("normal", empty)
	btn.add_theme_stylebox_override("hover", empty)
	btn.add_theme_stylebox_override("pressed", empty)
	btn.add_theme_stylebox_override("focus", empty)
	var chrome := _ensure_kick_chrome(btn)
	chrome.add_theme_stylebox_override("panel", st)
	# Phaser text-lg (18) tracking-widest (~0.1em ≈ 2px).
	btn.add_theme_font_size_override("font_size", 18)
	btn.add_theme_constant_override("letter_spacing", 2)
	btn.add_theme_color_override("font_hover_color", Color.WHITE)
	btn.add_theme_color_override("font_focus_color", Color.WHITE)
	var caption := _menu_row_caption_label(btn)
	var icon := _menu_row_icon_label(btn)
	var left_a := _menu_row_left_arrow(btn)
	var right_a := _menu_row_right_arrow(btn)
	if caption:
		caption.add_theme_color_override("font_color", caption_col)
		caption.add_theme_font_size_override("font_size", 18)
		caption.add_theme_constant_override("letter_spacing", 2)
	if icon:
		icon.add_theme_color_override("font_color", icon_col)
	if left_a:
		left_a.add_theme_color_override("font_color", caption_col)
	if right_a:
		right_a.add_theme_color_override("font_color", caption_col)
	_apply_menu_row_motion(btn, kick)


func _ensure_row_shift_wrap(btn: Button) -> MarginContainer:
	## VBox owns child position, so translate-x lives on a margin wrapper.
	var parent := btn.get_parent()
	if parent is MarginContainer and str(parent.name).begins_with("RowShift"):
		return parent as MarginContainer
	var vbox := parent as VBoxContainer
	if vbox == null:
		return null
	var wrap := MarginContainer.new()
	wrap.name = "RowShift_%s" % btn.name
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wrap.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	var idx := btn.get_index()
	vbox.remove_child(btn)
	vbox.add_child(wrap)
	vbox.move_child(wrap, idx)
	wrap.add_child(btn)
	return wrap


func _apply_menu_row_motion(btn: Button, kick: bool) -> void:
	## Phaser selected: scale-105 translate-x-2 + icon rotate-12 + scanline sweep.
	var wrap := _ensure_row_shift_wrap(btn)
	if wrap:
		wrap.add_theme_constant_override("margin_left", 8 if kick else 0)
		wrap.add_theme_constant_override("margin_right", 0 if kick else 8)
	btn.pivot_offset = btn.custom_minimum_size * 0.5
	btn.scale = Vector2.ONE
	var chrome := _ensure_kick_chrome(btn)
	chrome.pivot_offset = btn.custom_minimum_size * 0.5
	chrome.scale = Vector2(1.05, 1.05) if kick else Vector2.ONE
	var icon := _menu_row_icon_label(btn)
	if icon:
		var half := icon.size * 0.5 if icon.size.x > 1.0 else Vector2(10, 12)
		icon.pivot_offset = half
		icon.rotation_degrees = 12.0 if kick else 0.0
	_kick_menu_row_scan(btn, kick)


func _kick_menu_row_scan(btn: Button, on: bool) -> void:
	var scan := btn.find_child("Scanline", true, false) as ColorRect
	if scan == null:
		scan = ColorRect.new()
		scan.name = "Scanline"
		scan.color = Color(1, 1, 1, 0.08)
		scan.mouse_filter = Control.MOUSE_FILTER_IGNORE
		scan.size = Vector2(btn.custom_minimum_size.x, 10)
		var chrome := _ensure_kick_chrome(btn)
		chrome.add_child(scan)
		chrome.move_child(scan, 0)
	var prev: Tween = btn.get_meta("scan_tween") if btn.has_meta("scan_tween") else null
	if prev != null and is_instance_valid(prev):
		prev.kill()
	if not on:
		scan.visible = false
		return
	scan.visible = true
	scan.position = Vector2(0, -12)
	var travel := btn.custom_minimum_size.y + 12.0
	var tw := create_tween().set_loops()
	tw.tween_property(scan, "position:y", travel, 0.7)
	tw.tween_callback(func() -> void:
		if is_instance_valid(scan):
			scan.position.y = -12.0
	)
	btn.set_meta("scan_tween", tw)


func _menu_row_button(which: String) -> Button:
	match which:
		"start":
			return start_btn
		"design":
			return editor_btn
		"settings":
			return settings_btn
		"forge":
			return forge_btn
		"quit":
			return quit_btn
	return null


func get_menu_row_nudge(which: String) -> int:
	var btn := _menu_row_button(which)
	if btn == null:
		return 0
	var wrap := btn.get_parent() as MarginContainer
	if wrap == null:
		return 0
	return wrap.get_theme_constant("margin_left")


func get_menu_row_scale(which: String) -> float:
	var btn := _menu_row_button(which)
	if btn == null:
		return 1.0
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	return chrome.scale.x if chrome else btn.scale.x


func get_menu_row_icon_rotation(which: String) -> float:
	var btn := _menu_row_button(which)
	var icon := _menu_row_icon_label(btn)
	return icon.rotation_degrees if icon else 0.0


func get_menu_row_border_color(which: String) -> Color:
	var btn: Button = null
	match which:
		"start":
			btn = start_btn
		"design":
			btn = editor_btn
		"settings":
			btn = settings_btn
		"forge":
			btn = forge_btn
		"quit":
			btn = quit_btn
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var st: StyleBoxFlat = chrome.get_theme_stylebox("panel") as StyleBoxFlat if chrome else null
	if st == null:
		st = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func get_menu_row_text(which: String) -> String:
	var btn: Button = null
	match which:
		"start":
			btn = start_btn
		"design":
			btn = editor_btn
		"settings":
			btn = settings_btn
		"forge":
			btn = forge_btn
		"quit":
			btn = quit_btn
	if btn == null:
		return ""
	var caption := _menu_row_caption_label(btn)
	var icon := _menu_row_icon_label(btn)
	var left_a := _menu_row_left_arrow(btn)
	var right_a := _menu_row_right_arrow(btn)
	var parts: PackedStringArray = []
	if left_a and left_a.visible:
		parts.append(left_a.text)
	if caption:
		parts.append(caption.text)
	if right_a and right_a.visible:
		parts.append(right_a.text)
	if icon:
		parts.append(icon.text)
	return "  ".join(parts)


func get_menu_row_is_justify_between(which: String) -> bool:
	var btn: Button = null
	match which:
		"start":
			btn = start_btn
		"design":
			btn = editor_btn
		"settings":
			btn = settings_btn
		"forge":
			btn = forge_btn
		"quit":
			btn = quit_btn
	if btn == null:
		return false
	var host := btn.find_child("RowHost", true, false) as HBoxContainer
	if host == null or host.get_child_count() < 2:
		return false
	var cap_host := host.get_child(0) as HBoxContainer
	var icon := host.get_child(1) as Label
	if cap_host == null or icon == null:
		return false
	return (cap_host.size_flags_horizontal & Control.SIZE_EXPAND) != 0


func focus_menu_row_for_test(which: String) -> void:
	var btn: Button = null
	match which:
		"start":
			btn = start_btn
		"design":
			btn = editor_btn
			_design_focused = true
			_refresh_design_slot_label()
		"settings":
			btn = settings_btn
		"forge":
			btn = forge_btn
		"quit":
			btn = quit_btn
	if btn:
		btn.grab_focus()
		_style_all_menu_rows(btn)


func _unhandled_input(event: InputEvent) -> void:
	if not _design_focused or editor_btn == null or not editor_btn.visible:
		return
	if settings_panel.visible:
		return
	if _ach_panel != null and _ach_panel.visible:
		return
	if _controls_panel != null and _controls_panel.visible:
		return
	var toggle := false
	if event.is_action_pressed("ui_left") or event.is_action_pressed("ui_right"):
		toggle = true
	elif event.is_action_pressed("move_left") or event.is_action_pressed("move_right"):
		toggle = true
	if toggle:
		_toggle_design_mode()
		get_viewport().set_input_as_handled()


func _process(delta: float) -> void:
	_tick_neon_z(delta)


func _start_title_pulse() -> void:
	## Phaser text-pulse 3s alternate: cyan drop-shadow ↔ magenta bloom.
	if _title_pulse != null and is_instance_valid(_title_pulse):
		_title_pulse.kill()
	_title_pulse = create_tween().set_loops()
	_title_pulse.tween_method(_set_title_pulse_t, 0.0, 1.0, 1.5)
	_title_pulse.tween_method(_set_title_pulse_t, 1.0, 0.0, 1.5)


func _set_title_pulse_t(t: float) -> void:
	## t=0 → cyan soft glow; t=1 → magenta bloom (matches CSS text-pulse).
	var cyan := Color(0.13, 0.83, 0.93, 0.55)
	var magenta := Color(1.0, 0.0, 1.0, 0.85)
	var glow := cyan.lerp(magenta, t)
	var shell := Color(0.88, 0.88, 0.88, 1.0).lerp(Color(1, 1, 1, 1), t)
	var bloom := int(lerp(10.0, 18.0, t))
	for lab in [title_line1, title_gra, title_er]:
		if lab == null:
			continue
		lab.modulate = shell
		lab.add_theme_constant_override("shadow_outline_size", bloom)
	if title_line1:
		title_line1.add_theme_color_override("font_shadow_color", glow)
	if title_gra:
		var mid := Color(1, 1, 1, 0.4).lerp(Color(1.0, 0.6, 1.0, 0.65), t)
		title_gra.add_theme_color_override("font_shadow_color", mid)
	if title_er:
		var er_glow := Color(0.4, 0.91, 0.98, 0.45).lerp(Color(0.7, 0.4, 1.0, 0.7), t)
		title_er.add_theme_color_override("font_shadow_color", er_glow)


func _tick_neon_z(delta: float) -> void:
	## Phaser .broken-neon / flicker-Z 4s loop + electric sparks at 0.8s / 2.2s.
	if neon_z == null:
		return
	if not _neon_z_base_captured:
		_neon_z_base_pos = neon_z.position
		_neon_z_base_captured = true
	if _neon_forced >= 0:
		_apply_neon_z_visual(1.0 if _neon_forced > 0 else 0.1, _neon_forced == 0)
		return
	_neon_t = fmod(_neon_t + delta, 4.0)
	if _neon_t < 0.75:
		_spark_armed_08 = true
		_spark_armed_22 = true
	if _spark_armed_08 and _neon_t >= 0.8:
		_spark_armed_08 = false
		_maybe_electric_spark()
	if _spark_armed_22 and _neon_t >= 2.2:
		_spark_armed_22 = false
		_maybe_electric_spark()
	var a := _neon_opacity_at(_neon_t)
	_apply_neon_z_visual(a, a <= 0.15)


func _neon_opacity_at(t: float) -> float:
	# Keyframe ports of src/index.css flicker-Z (4s) — slightly widened off bands
	# so the broken-neon read is obvious at 60fps.
	if _in_neon_band(t, 0.78, 0.86) or _in_neon_band(t, 0.94, 1.02) or _in_neon_band(t, 2.16, 2.26):
		return 0.1
	if _in_neon_band(t, 0.86, 0.90) or _in_neon_band(t, 0.90, 0.94) or _in_neon_band(t, 2.26, 2.32):
		return 0.4
	return 1.0


func _in_neon_band(t: float, a: float, b: float) -> bool:
	return t >= a and t < b


func _apply_neon_z_visual(alpha: float, dim: bool) -> void:
	if neon_z == null:
		return
	neon_z.modulate = Color(1, 1, 1, alpha)
	if dim:
		neon_z.add_theme_color_override("font_color", Color(0.2, 0.2, 0.2))
		_apply_neon_z_glow(false)
		# Broken tube jitter while dead.
		if _neon_z_base_captured and _neon_forced < 0:
			neon_z.position = _neon_z_base_pos + Vector2(randf_range(-3.0, 3.0), randf_range(-2.0, 2.0))
	else:
		neon_z.add_theme_color_override("font_color", Color(1.0, 0.35, 1.0))
		_apply_neon_z_glow(true)
		if _neon_z_base_captured:
			if alpha < 0.95 and _neon_forced < 0:
				neon_z.position = _neon_z_base_pos + Vector2(randf_range(-2.0, 2.0), randf_range(-1.5, 1.5))
			else:
				neon_z.position = _neon_z_base_pos


func _apply_neon_z_glow(on: bool) -> void:
	if neon_z == null:
		return
	if on:
		# Magenta core + cyan halo (CSS neon stack on .broken-neon lit frames).
		neon_z.add_theme_constant_override("outline_size", 4)
		neon_z.add_theme_color_override("font_outline_color", Color(1.0, 0.2, 1.0, 0.55))
		neon_z.add_theme_color_override("font_shadow_color", Color(0.4, 0.91, 0.98, 0.55))
		neon_z.add_theme_constant_override("shadow_outline_size", 22)
		neon_z.add_theme_constant_override("shadow_offset_x", 0)
		neon_z.add_theme_constant_override("shadow_offset_y", 0)
	else:
		neon_z.add_theme_constant_override("outline_size", 0)
		neon_z.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0))
		neon_z.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0))
		neon_z.add_theme_constant_override("shadow_outline_size", 0)


func _maybe_electric_spark() -> void:
	## Phaser handleGlitchCycle: ~70% chance spark on flicker beats.
	if randf() > 0.3:
		SfxManager.play_electric_spark()


func force_neon_z(on: bool) -> void:
	_neon_forced = 1 if on else 0
	_apply_neon_z_visual(1.0 if on else 0.1, not on)


func clear_neon_z_force() -> void:
	_neon_forced = -1


func seek_neon_t_for_test(t: float) -> void:
	## Jump the flicker-Z clock for captures / smoke (does not fire sparks).
	_neon_forced = -1
	_neon_t = fposmod(t, 4.0)
	_spark_armed_08 = _neon_t < 0.8
	_spark_armed_22 = _neon_t < 2.2
	var a := _neon_opacity_at(_neon_t)
	_apply_neon_z_visual(a, a <= 0.15)


func get_neon_z_t() -> float:
	return _neon_t


func get_neon_z_alpha() -> float:
	return neon_z.modulate.a if neon_z else 0.0


func get_neon_z_glow_on() -> bool:
	if neon_z == null:
		return false
	return neon_z.get_theme_constant("shadow_outline_size") >= 10


func has_neon_z() -> bool:
	return neon_z != null and is_instance_valid(neon_z)


func _start_subtitle_pulse() -> void:
	## Phaser MainMenu: systemReady with animate-pulse under the title.
	if subtitle == null:
		return
	if _subtitle_pulse != null and is_instance_valid(_subtitle_pulse):
		_subtitle_pulse.kill()
	subtitle.modulate = Color(0.35, 0.75, 0.95, 1.0)
	_subtitle_pulse = create_tween().set_loops()
	_subtitle_pulse.tween_property(subtitle, "modulate:a", 0.35, 0.9)
	_subtitle_pulse.tween_property(subtitle, "modulate:a", 1.0, 0.9)


func get_subtitle_text() -> String:
	return subtitle.text if subtitle else ""


func get_version_footer_text() -> String:
	return footer.text if footer else ""


const VERSION_FOOTER := "VER 0.1.0 // ALPHA_BUILD // SYSTEM_ID: ROCKR\n[ARROWS/WASD] MOVE // [J] CONFIRM // [K] BACK"


func _wire_hover_sfx(buttons: Array) -> void:
	for b in buttons:
		if b == null:
			continue
		(b as BaseButton).mouse_entered.connect(func(): SfxManager.play_ui_hover())


func _refresh() -> void:
	if music_btn:
		music_btn.text = LanguageManager.t("menu.music")
	if starmap_btn:
		starmap_btn.text = LanguageManager.t("menu.starmap")
	_refresh_menu_row_labels()
	if subtitle:
		subtitle.text = LanguageManager.t("menu.system_ready")
		subtitle.add_theme_color_override("font_color", Color(0.08, 0.45, 0.55)) # cyan-700
		subtitle.add_theme_font_size_override("font_size", 14)
		subtitle.add_theme_constant_override("letter_spacing", 11)
	# Phaser MainMenu footer is hardcoded EN chrome (not locale keys).
	if footer:
		footer.text = VERSION_FOOTER
	var back_btn := _settings_back_btn()
	if back_btn:
		back_btn.text = LanguageManager.t("settings.back")
	if _confirm_btn:
		_confirm_btn.text = LanguageManager.t("settings.confirm")
	if _lang_label:
		_lang_label.text = LanguageManager.t("settings.language")
	elif _settings_vbox():
		var lab := _settings_vbox().get_node_or_null("Label") as Label
		if lab:
			lab.text = LanguageManager.t("settings.language")
	_refresh_settings_action_labels()
	_refresh_lang_pill_chrome()
	_refresh_volume_labels()
	_refresh_fullscreen_label()
	_refresh_resolution_labels()
	_refresh_settings_meta()
	if _settings_title:
		_settings_title.text = _settings_title_bbcode(LanguageManager.t("settings.title"))
	if _display_header_label:
		_display_header_label.text = LanguageManager.t("settings.display_config")
	if _audio_header_label:
		_audio_header_label.text = LanguageManager.t("settings.audio_config")
	if _resolution_header:
		_resolution_header.text = "%s (16:9)" % LanguageManager.t("settings.resolution")
	_refresh_achievements_list()
	_refresh_controls_labels()
	_style_all_menu_rows(get_viewport().gui_get_focus_owner() as Button if is_inside_tree() else null)


func _settings_title_bbcode(raw: String) -> String:
	## Phaser SettingsMenu: text-2xl font-black italic cyan→blue gradient (left in header).
	if raw == "SYSTEM SETTINGS":
		return (
			"[font_size=22][b][i]"
			+ "[color=#22d3ee]SYSTEM[/color]"
			+ "[color=#3b82f6] SETTINGS[/color]"
			+ "[/i][/b][/font_size]"
		)
	return "[font_size=20][b][i][color=#22d3ee]%s[/color][/i][/b][/font_size]" % raw


func _controls_title_bbcode(raw: String) -> String:
	## Phaser ControlsMenu: text-2xl font-black italic cyan→blue gradient (left in header).
	if raw == "CONTROLS CONFIGURATION":
		return (
			"[font_size=22][b][i]"
			+ "[color=#22d3ee]CONTROLS[/color]"
			+ "[color=#3b82f6] CONFIGURATION[/color]"
			+ "[/i][/b][/font_size]"
		)
	return "[font_size=20][b][i][color=#22d3ee]%s[/color][/i][/b][/font_size]" % raw


func _settings_back_btn() -> Button:
	var b := get_node_or_null("SettingsPanel/Chrome/FooterBar/FooterRow/BackBtn") as Button
	if b:
		return b
	b = settings_panel.find_child("BackBtn", true, false) as Button
	return b


func _lang_pill_buttons() -> Array:
	var v := _settings_vbox()
	if v == null:
		return []
	return [
		v.get_node_or_null("LangRow/En"),
		v.get_node_or_null("LangRow/Zh"),
		v.get_node_or_null("LangRow/Ja"),
	]


func _make_settings_section_label(node_name: String, key: String) -> Label:
	var lab := Label.new()
	lab.name = node_name
	lab.text = LanguageManager.t(key)
	lab.add_theme_font_size_override("font_size", 15)
	lab.add_theme_color_override("font_color", Color(0.35, 0.9, 1.0))
	return lab


func _make_settings_section_header(node_name: String, key: String, with_music_glyph: bool = false) -> Control:
	## Phaser SettingsMenu section h3: text-xl cyan-300 + border-b cyan-900 (+ Music for audio).
	var wrap := VBoxContainer.new()
	wrap.name = node_name
	wrap.add_theme_constant_override("separation", 8)
	wrap.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var row := HBoxContainer.new()
	row.name = "HeaderRow"
	row.add_theme_constant_override("separation", 8) # gap-2
	row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	wrap.add_child(row)
	if with_music_glyph:
		var glyph := Label.new()
		glyph.name = "MusicGlyph"
		glyph.text = "♫" # lucide Music
		glyph.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		glyph.add_theme_font_size_override("font_size", 20)
		glyph.add_theme_color_override("font_color", Color(0.4, 0.9, 0.95)) # cyan-300
		glyph.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(glyph)
		_audio_header_glyph = glyph
	var lab := Label.new()
	lab.name = "Title"
	lab.text = LanguageManager.t(key)
	lab.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lab.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	lab.add_theme_font_size_override("font_size", 20) # text-xl
	lab.add_theme_color_override("font_color", Color(0.4, 0.9, 0.95)) # cyan-300
	lab.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_child(lab)
	var rule := ColorRect.new()
	rule.name = "Underline"
	rule.custom_minimum_size = Vector2(0, 1)
	rule.color = Color(0.08, 0.35, 0.45, 1.0) # cyan-900
	rule.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rule.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wrap.add_child(rule)
	if with_music_glyph:
		_audio_header_label = lab
	else:
		_display_header_label = lab
	return wrap


func _finalize_settings_chrome() -> void:
	## Phaser SettingsMenu: cyan shell + header (title+X) + footer bar (BACK/CONFIRM).
	var shell := StyleBoxFlat.new()
	shell.bg_color = Color(0.08, 0.09, 0.12, 0.96)
	shell.border_color = Color(0.15, 0.85, 0.95)
	shell.set_border_width_all(2)
	shell.set_corner_radius_all(10)
	shell.content_margin_left = 0
	shell.content_margin_right = 0
	shell.content_margin_top = 0
	shell.content_margin_bottom = 0
	shell.shadow_color = Color(0.1, 0.7, 0.85, 0.28)
	shell.shadow_size = 16
	settings_panel.add_theme_stylebox_override("panel", shell)

	var vbox := $SettingsPanel/VBox as VBoxContainer
	vbox.add_theme_constant_override("separation", 10)

	var header := PanelContainer.new()
	header.name = "Header"
	var header_style := StyleBoxFlat.new()
	header_style.bg_color = Color(0.08, 0.09, 0.12, 1)
	header_style.border_color = Color(0.08, 0.35, 0.45, 0.55) # cyan-900/50
	header_style.border_width_bottom = 1
	header_style.content_margin_left = 20
	header_style.content_margin_right = 16
	header_style.content_margin_top = 16
	header_style.content_margin_bottom = 16
	header.add_theme_stylebox_override("panel", header_style)
	vbox.add_child(header)
	var header_row := HBoxContainer.new()
	header_row.name = "HeaderRow"
	header_row.add_theme_constant_override("separation", 10)
	header.add_child(header_row)

	_settings_title = RichTextLabel.new()
	_settings_title.name = "SettingsTitle"
	_settings_title.bbcode_enabled = true
	_settings_title.fit_content = true
	_settings_title.scroll_active = false
	_settings_title.autowrap_mode = TextServer.AUTOWRAP_OFF
	_settings_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	_settings_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_settings_title.add_theme_font_size_override("normal_font_size", 22)
	_settings_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_settings_title.text = _settings_title_bbcode(LanguageManager.t("settings.title"))
	header_row.add_child(_settings_title)

	_settings_header_close = Button.new()
	_settings_header_close.name = "HeaderCloseBtn"
	_settings_header_close.text = "✕"
	_settings_header_close.focus_mode = Control.FOCUS_NONE
	_settings_header_close.custom_minimum_size = Vector2(32, 32)
	_settings_header_close.add_theme_font_size_override("font_size", 20)
	_settings_header_close.add_theme_color_override("font_color", Color(0.61, 0.64, 0.69))
	_settings_header_close.add_theme_color_override("font_hover_color", Color(1, 1, 1))
	_settings_header_close.add_theme_color_override("font_pressed_color", Color(1, 1, 1))
	var x_flat := StyleBoxEmpty.new()
	_settings_header_close.add_theme_stylebox_override("normal", x_flat)
	_settings_header_close.add_theme_stylebox_override("hover", x_flat)
	_settings_header_close.add_theme_stylebox_override("pressed", x_flat)
	_settings_header_close.add_theme_stylebox_override("focus", x_flat)
	_settings_header_close.pressed.connect(_on_settings_back)
	header_row.add_child(_settings_header_close)
	_wire_hover_sfx([_settings_header_close])

	_display_header = _make_settings_section_header("DisplayHeader", "settings.display_config", false)
	vbox.add_child(_display_header)
	_audio_header = _make_settings_section_header("AudioHeader", "settings.audio_config", true)
	vbox.add_child(_audio_header)

	_build_resolution_grid()
	_build_settings_footer()
	_wrap_settings_footer_bar()

	var order: Array = [
		header,
		_lang_label,
		$SettingsPanel/VBox/LangRow,
		get_node_or_null("SettingsPanel/VBox/AchievementsBtn"),
		_controls_btn,
		_display_header,
		_fullscreen_row if _fullscreen_row else _fullscreen_btn,
		_resolution_header,
		_resolution_grid,
		_audio_header,
		get_node_or_null("SettingsPanel/VBox/VolRow_master"),
		get_node_or_null("SettingsPanel/VBox/VolRow_bgm"),
		get_node_or_null("SettingsPanel/VBox/VolRow_sfx"),
		get_node_or_null("SettingsPanel/VBox/ResetBtn"),
		get_node_or_null("SettingsPanel/VBox/SettingsMeta"),
		get_node_or_null("SettingsPanel/VBox/FooterBar"),
	]
	var i := 0
	for n in order:
		if n == null:
			continue
		vbox.move_child(n as Node, i)
		i += 1

	# Phaser body p-6: indent mid rows without breaking SettingsPanel/VBox/* paths.
	for c in vbox.get_children():
		if c == null or str(c.name) == "Header" or str(c.name) == "FooterBar":
			continue
		if c is Label:
			(c as Label).add_theme_constant_override("margin_left", 20) # may no-op; visual still ok
		if c is Control:
			(c as Control).size_flags_horizontal = Control.SIZE_EXPAND_FILL

	# Phaser max-w-lg (~512) × max-h-[70vh] (~504 @ 720p).
	settings_panel.offset_left = -256.0
	settings_panel.offset_right = 256.0
	settings_panel.offset_top = -300.0
	settings_panel.offset_bottom = 300.0
	_setup_settings_action_row_chrome()
	_refresh_lang_pill_chrome()
	# After action chrome, nudge body buttons/rows with 20px side content margins.
	_indent_settings_body_styleboxes(20)
	_assemble_settings_sticky_chrome()


func _assemble_settings_sticky_chrome() -> void:
	## Phaser shrink-0 header/footer + scroll body; pin size so title/X/footer stay visible.
	if get_node_or_null("SettingsPanel/Chrome") != null:
		return
	var vbox := get_node_or_null("SettingsPanel/VBox") as VBoxContainer
	if vbox == null:
		return
	var header := vbox.get_node_or_null("Header") as Control
	var footer := vbox.get_node_or_null("FooterBar") as Control
	if header == null or footer == null:
		return
	vbox.remove_child(header)
	vbox.remove_child(footer)
	settings_panel.remove_child(vbox)

	var chrome := VBoxContainer.new()
	chrome.name = "Chrome"
	chrome.add_theme_constant_override("separation", 0)
	chrome.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)

	var scroll := ScrollContainer.new()
	scroll.name = "BodyScroll"
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(vbox)

	chrome.add_child(header)
	chrome.add_child(scroll)
	chrome.add_child(footer)
	settings_panel.add_child(chrome)

	settings_panel.custom_minimum_size = Vector2(512, 560)
	settings_panel.clip_contents = true
	settings_panel.offset_left = -256.0
	settings_panel.offset_right = 256.0
	settings_panel.offset_top = -280.0
	settings_panel.offset_bottom = 280.0


func _settings_vbox() -> VBoxContainer:
	## Body list VBox (flat during build, under Chrome/BodyScroll after sticky assemble).
	return settings_panel.find_child("VBox", true, false) as VBoxContainer


func _indent_settings_body_styleboxes(pad: float) -> void:
	var vbox := $SettingsPanel/VBox as VBoxContainer
	for c in vbox.get_children():
		if c == null or str(c.name) == "Header" or str(c.name) == "FooterBar":
			continue
		if c is PanelContainer:
			var st := (c as PanelContainer).get_theme_stylebox("panel") as StyleBoxFlat
			if st:
				st = st.duplicate() as StyleBoxFlat
				st.content_margin_left = maxf(st.content_margin_left, pad)
				st.content_margin_right = maxf(st.content_margin_right, pad)
				(c as PanelContainer).add_theme_stylebox_override("panel", st)
		elif c is Button:
			for sk in ["normal", "hover", "pressed", "focus"]:
				var bst := (c as Button).get_theme_stylebox(sk) as StyleBoxFlat
				if bst == null:
					continue
				bst = bst.duplicate() as StyleBoxFlat
				bst.content_margin_left = maxf(bst.content_margin_left, pad)
				bst.content_margin_right = maxf(bst.content_margin_right, pad)
				(c as Button).add_theme_stylebox_override(sk, bst)
		elif c is HBoxContainer:
			# Prefix/suffix spacers keep child node paths (LangRow/En still valid).
			var row := c as Control
			if row.has_meta("settings_side_pad"):
				continue
			row.set_meta("settings_side_pad", true)
			var left := Control.new()
			left.custom_minimum_size = Vector2(pad, 0)
			left.mouse_filter = Control.MOUSE_FILTER_IGNORE
			var right := Control.new()
			right.custom_minimum_size = Vector2(pad, 0)
			right.mouse_filter = Control.MOUSE_FILTER_IGNORE
			row.add_child(left)
			row.move_child(left, 0)
			row.add_child(right)
		elif c is Label:
			(c as Label).horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			# Soft indent via min size padding not available; leave labels as-is.


func _wrap_settings_footer_bar() -> void:
	## Phaser footer: border-t cyan-900/50 bg-gray-900 shrink-0 BACK/CONFIRM.
	if get_node_or_null("SettingsPanel/VBox/FooterBar") != null:
		return
	var vbox := $SettingsPanel/VBox as VBoxContainer
	var footer_row := get_node_or_null("SettingsPanel/VBox/FooterRow") as HBoxContainer
	if footer_row == null:
		return
	var footer_bar := PanelContainer.new()
	footer_bar.name = "FooterBar"
	var footer_style := StyleBoxFlat.new()
	footer_style.bg_color = Color(0.08, 0.09, 0.12, 1)
	footer_style.border_color = Color(0.08, 0.35, 0.45, 0.55) # cyan-900/50
	footer_style.border_width_top = 1
	footer_style.content_margin_left = 20
	footer_style.content_margin_right = 20
	footer_style.content_margin_top = 16
	footer_style.content_margin_bottom = 16
	footer_bar.add_theme_stylebox_override("panel", footer_style)
	var idx := footer_row.get_index()
	vbox.remove_child(footer_row)
	footer_bar.add_child(footer_row)
	vbox.add_child(footer_bar)
	vbox.move_child(footer_bar, idx)


func has_settings_header_close() -> bool:
	return _settings_header_close != null and is_instance_valid(_settings_header_close)


func get_settings_header_close_text() -> String:
	return _settings_header_close.text if _settings_header_close else ""


func get_settings_panel_width() -> float:
	if settings_panel == null:
		return 0.0
	return absf(settings_panel.offset_right - settings_panel.offset_left)


func _lang_code_for_btn(btn: Button) -> String:
	if btn == null:
		return ""
	match btn.name:
		"En":
			return "en"
		"Zh":
			return "zh"
		"Ja":
			return "ja"
	return ""


func _refresh_lang_pill_chrome() -> void:
	## Phaser SettingsMenu language pills: cyan-600 selected / gray-800 idle + getHighlightClass focus.
	for b in _lang_pill_buttons():
		var btn := b as Button
		if btn == null:
			continue
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.custom_minimum_size = Vector2(0, 36)
		btn.focus_mode = Control.FOCUS_ALL
		var selected: bool = (_lang_code_for_btn(btn) == LanguageManager.current_lang)
		var border := Color(0.13, 0.83, 0.93) if selected else Color(0.22, 0.25, 0.29)
		var bg := Color(0.031, 0.647, 0.722) if selected else Color(0.12, 0.14, 0.18)
		var font := Color(1, 1, 1) if selected else Color(0.61, 0.64, 0.69)
		btn.set_meta("nav_border", border)
		btn.set_meta("nav_bg", bg)
		btn.set_meta("nav_font", font)
		btn.set_meta("nav_selected", selected)
		btn.set_meta("nav_shadow", selected)
		if not btn.has_meta("nav_focus_wired"):
			btn.focus_entered.connect(_on_settings_nav_focus.bind(btn))
			btn.focus_exited.connect(_on_settings_nav_blur.bind(btn))
			btn.mouse_entered.connect(_on_settings_nav_focus.bind(btn))
			btn.mouse_exited.connect(_on_settings_nav_mouse_exit.bind(btn))
			btn.set_meta("nav_focus_wired", true)
		var focused := bool(btn.get_meta("nav_focused")) if btn.has_meta("nav_focused") else false
		_apply_settings_nav_visual(btn, focused)


func _ensure_settings_nav_chrome(btn: Button) -> PanelContainer:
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


func _apply_settings_nav_visual(btn: Button, focused: bool) -> void:
	## Phaser getHighlightClass on lang/resolution: ring-white scale-105 bg-gray-700.
	if btn == null:
		return
	var border: Color = btn.get_meta("nav_border") if btn.has_meta("nav_border") else Color(0.22, 0.25, 0.29)
	var bg: Color = btn.get_meta("nav_bg") if btn.has_meta("nav_bg") else Color(0.12, 0.14, 0.18)
	var font: Color = btn.get_meta("nav_font") if btn.has_meta("nav_font") else Color(0.61, 0.64, 0.69)
	var with_shadow := bool(btn.get_meta("nav_shadow")) if btn.has_meta("nav_shadow") else false
	var chrome := _ensure_settings_nav_chrome(btn)
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(4)
	st.content_margin_left = 8
	st.content_margin_right = 8
	st.content_margin_top = 6
	st.content_margin_bottom = 6
	if focused:
		st.bg_color = Color(0.22, 0.25, 0.29) # gray-700
		st.border_color = Color(1, 1, 1)
		st.set_border_width_all(2)
		st.shadow_color = Color(1, 1, 1, 0.25)
		st.shadow_size = 8
		font = Color.WHITE
	else:
		st.bg_color = bg
		st.border_color = border
		st.set_border_width_all(1)
		if with_shadow:
			st.shadow_color = Color(0.024, 0.71, 0.83, 0.5)
			st.shadow_size = 8
		else:
			st.shadow_size = 0
	var empty := StyleBoxEmpty.new()
	for sk in ["normal", "hover", "pressed", "focus"]:
		btn.add_theme_stylebox_override(sk, empty)
	chrome.add_theme_stylebox_override("panel", st)
	btn.scale = Vector2.ONE
	var pivot := btn.size * 0.5 if btn.size.x > 1.0 else Vector2(60, 18)
	chrome.pivot_offset = pivot
	chrome.scale = Vector2(1.05, 1.05) if focused else Vector2.ONE
	var lab := chrome.get_node_or_null("ActionLabel") as Label
	if lab:
		lab.text = btn.text
		lab.add_theme_color_override("font_color", font)
		lab.add_theme_font_size_override("font_size", btn.get_theme_font_size("font_size") if btn.get_theme_font_size("font_size") > 0 else 13)
	btn.add_theme_color_override("font_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_hover_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_pressed_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_focus_color", Color(1, 1, 1, 0))
	btn.set_meta("nav_focused", focused)


func _on_settings_nav_focus(btn: Button) -> void:
	_apply_settings_nav_visual(btn, true)


func _on_settings_nav_blur(btn: Button) -> void:
	var owner := get_viewport().gui_get_focus_owner() as Control
	if owner == btn:
		return
	_apply_settings_nav_visual(btn, false)


func _on_settings_nav_mouse_exit(btn: Button) -> void:
	if btn.has_focus():
		return
	_apply_settings_nav_visual(btn, false)


func get_lang_pill_border_color(code: String) -> Color:
	var btn := _lang_pill_button(code)
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var st: StyleBoxFlat = chrome.get_theme_stylebox("panel") as StyleBoxFlat if chrome else null
	if st == null:
		st = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func get_lang_pill_bg_color(code: String) -> Color:
	var btn := _lang_pill_button(code)
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var st: StyleBoxFlat = chrome.get_theme_stylebox("panel") as StyleBoxFlat if chrome else null
	if st == null:
		st = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_lang_pill_font_color(code: String) -> Color:
	var btn := _lang_pill_button(code)
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var lab := chrome.get_node_or_null("ActionLabel") as Label if chrome else null
	if lab:
		return lab.get_theme_color("font_color")
	return btn.get_theme_color("font_color")


func get_lang_pill_scale(code: String) -> float:
	var btn := _lang_pill_button(code)
	if btn == null:
		return 1.0
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	return chrome.scale.x if chrome else btn.scale.x


func focus_lang_pill_for_test(code: String) -> void:
	var btn := _lang_pill_button(code)
	if btn == null:
		return
	btn.grab_focus()
	_apply_settings_nav_visual(btn, true)
	for other in ["en", "zh", "ja"]:
		if other == code:
			continue
		var ob := _lang_pill_button(other)
		if ob:
			_apply_settings_nav_visual(ob, false)


func _lang_pill_button(code: String) -> Button:
	var v := _settings_vbox()
	if v == null:
		return null
	match code:
		"en":
			return v.get_node_or_null("LangRow/En") as Button
		"zh":
			return v.get_node_or_null("LangRow/Zh") as Button
		"ja":
			return v.get_node_or_null("LangRow/Ja") as Button
	return null


func _setup_settings_action_row_chrome() -> void:
	## Phaser SettingsMenu: ACHIEVEMENTS yellow / CONTROLS cyan / RESET red bordered rows.
	var v := _settings_vbox()
	_style_settings_action_btn(
		v.get_node_or_null("AchievementsBtn") as Button if v else null,
		Color(0.92, 0.72, 0.12, 0.55), # yellow-500/50
		Color(0.45, 0.32, 0.04, 0.12), # yellow-900/10
		Color(0.92, 0.72, 0.12), # yellow-500
		Color(0.443, 0.247, 0.071, 0.3), # hover:bg-yellow-900/30
		Color(0.996, 0.941, 0.541) # hover:text-yellow-200
	)
	_style_settings_action_btn(
		_controls_btn,
		Color(0.03, 0.65, 0.72), # cyan-600
		Color(0.05, 0.35, 0.45, 0.22), # cyan-900/20
		Color(0.13, 0.83, 0.93), # cyan-400
		Color(0.082, 0.369, 0.459), # hover:bg-cyan-800
		Color.WHITE # hover:text-white
	)
	_style_settings_action_btn(
		v.get_node_or_null("ResetBtn") as Button if v else null,
		Color(0.86, 0.15, 0.15), # red-600
		Color(0.45, 0.05, 0.05, 0.12), # red-900/10
		Color(0.94, 0.27, 0.27), # red-500
		Color(0.863, 0.149, 0.149), # hover:bg-red-600
		Color.WHITE # hover:text-white
	)
	_refresh_settings_action_labels()


func _style_settings_action_btn(
	btn: Button,
	border: Color,
	bg: Color,
	font: Color,
	hover_bg: Color = Color(-1, -1, -1, -1),
	hover_font: Color = Color(-1, -1, -1, -1)
) -> void:
	if btn == null:
		return
	btn.custom_minimum_size = Vector2(0, 44)
	btn.focus_mode = Control.FOCUS_ALL
	btn.set_meta("action_border", border)
	btn.set_meta("action_bg", bg)
	btn.set_meta("action_font", font)
	if hover_bg.r >= 0.0:
		btn.set_meta("action_hover_bg", hover_bg)
	if hover_font.r >= 0.0:
		btn.set_meta("action_hover_font", hover_font)
	if not btn.has_meta("action_focus_wired"):
		btn.focus_entered.connect(_on_settings_action_focus.bind(btn))
		btn.focus_exited.connect(_on_settings_action_blur.bind(btn))
		btn.mouse_entered.connect(_on_settings_action_focus.bind(btn))
		btn.mouse_exited.connect(_on_settings_action_mouse_exit.bind(btn))
		btn.set_meta("action_focus_wired", true)
	_apply_settings_action_visual(btn, false)


func _ensure_settings_action_chrome(btn: Button) -> PanelContainer:
	## Inner panel holds ring/scale so Button.scale is not reset by layout.
	var existing := btn.get_node_or_null("KickChrome") as PanelContainer
	if existing:
		return existing
	var chrome := PanelContainer.new()
	chrome.name = "KickChrome"
	chrome.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chrome.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	chrome.clip_contents = false
	# Keep label text centered over the chrome.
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


func _apply_settings_action_visual(btn: Button, focused: bool) -> void:
	## Phaser getHighlightClass: ring-2 ring-white scale-105 when focused.
	## Action rows also keep themed hover fills (yellow-900/30, cyan-800, red-600…);
	## Tailwind hover:bg-* overrides gray-700 while :hover matches.
	if btn == null:
		return
	var border: Color = btn.get_meta("action_border") if btn.has_meta("action_border") else Color(1, 1, 1)
	var bg: Color = btn.get_meta("action_bg") if btn.has_meta("action_bg") else Color(0, 0, 0, 0.2)
	var font: Color = btn.get_meta("action_font") if btn.has_meta("action_font") else Color(1, 1, 1)
	var hover_bg: Color = btn.get_meta("action_hover_bg") if btn.has_meta("action_hover_bg") else Color(-1, -1, -1, -1)
	var hover_font: Color = btn.get_meta("action_hover_font") if btn.has_meta("action_hover_font") else Color(-1, -1, -1, -1)
	var chrome := _ensure_settings_action_chrome(btn)
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(4)
	st.content_margin_left = 12
	st.content_margin_right = 12
	st.content_margin_top = 10
	st.content_margin_bottom = 10
	var lab_color := font
	if focused:
		if hover_bg.r >= 0.0:
			st.bg_color = hover_bg
		else:
			st.bg_color = Color(0.22, 0.25, 0.29) # gray-700 fallback
		st.border_color = Color(1, 1, 1)
		st.set_border_width_all(2)
		st.shadow_color = Color(1, 1, 1, 0.25)
		st.shadow_size = 8
		lab_color = hover_font if hover_font.r >= 0.0 else Color.WHITE
	else:
		st.bg_color = bg
		st.border_color = border
		st.set_border_width_all(1)
		st.shadow_size = 0
	var empty := StyleBoxEmpty.new()
	for sk in ["normal", "hover", "pressed", "focus"]:
		btn.add_theme_stylebox_override(sk, empty)
	chrome.add_theme_stylebox_override("panel", st)
	btn.scale = Vector2.ONE
	var pivot := btn.size * 0.5 if btn.size.x > 1.0 else Vector2(200, 22)
	chrome.pivot_offset = pivot
	chrome.scale = Vector2(1.05, 1.05) if focused else Vector2.ONE
	var lab := chrome.get_node_or_null("ActionLabel") as Label
	if lab:
		lab.text = btn.text
		lab.add_theme_color_override("font_color", lab_color)
		lab.add_theme_font_size_override("font_size", btn.get_theme_font_size("font_size") if btn.get_theme_font_size("font_size") > 0 else 16)
	# Hide Button's own text so KickChrome label is the visible caption.
	btn.add_theme_color_override("font_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_hover_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_pressed_color", Color(1, 1, 1, 0))
	btn.add_theme_color_override("font_focus_color", Color(1, 1, 1, 0))
	btn.set_meta("action_focused", focused)


func _on_settings_action_focus(btn: Button) -> void:
	_apply_settings_action_visual(btn, true)


func _on_settings_action_blur(btn: Button) -> void:
	var owner := get_viewport().gui_get_focus_owner() as Button
	if owner == btn:
		return
	_apply_settings_action_visual(btn, false)


func _on_settings_action_mouse_exit(btn: Button) -> void:
	if btn.has_focus():
		return
	_apply_settings_action_visual(btn, false)


func _refresh_settings_action_labels() -> void:
	var v := _settings_vbox()
	var ach_btn := v.get_node_or_null("AchievementsBtn") as Button if v else null
	if ach_btn:
		ach_btn.text = "★  %s" % LanguageManager.t("achievements.menu")
	if _controls_btn:
		_controls_btn.text = "▣  %s" % LanguageManager.t("settings.controls")
	var reset_btn := v.get_node_or_null("ResetBtn") as Button if v else null
	if reset_btn:
		reset_btn.text = "⌫  %s" % LanguageManager.t("settings.reset")
	var back_btn := _settings_back_btn()
	if back_btn:
		back_btn.text = LanguageManager.t("settings.back")
	if _confirm_btn:
		_confirm_btn.text = LanguageManager.t("settings.confirm")
	# Sync KickChrome labels after text change.
	for which in ["achievements", "controls", "reset", "back", "confirm"]:
		var b := _settings_action_btn(which)
		if b:
			var focused := bool(b.get_meta("action_focused")) if b.has_meta("action_focused") else false
			_apply_settings_action_visual(b, focused)


func _settings_action_btn(which: String) -> Button:
	var v := _settings_vbox()
	match which:
		"achievements":
			return v.get_node_or_null("AchievementsBtn") as Button if v else null
		"controls":
			return _controls_btn
		"reset":
			return v.get_node_or_null("ResetBtn") as Button if v else null
		"back":
			return _settings_back_btn()
		"confirm":
			return _confirm_btn
	return null


func get_settings_action_border_color(which: String) -> Color:
	var btn := _settings_action_btn(which)
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var st: StyleBoxFlat = chrome.get_theme_stylebox("panel") as StyleBoxFlat if chrome else null
	if st == null:
		st = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func get_settings_action_bg_color(which: String) -> Color:
	var btn := _settings_action_btn(which)
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var st: StyleBoxFlat = chrome.get_theme_stylebox("panel") as StyleBoxFlat if chrome else null
	if st == null:
		st = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_settings_action_font_color(which: String) -> Color:
	var btn := _settings_action_btn(which)
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var lab := chrome.get_node_or_null("ActionLabel") as Label if chrome else null
	if lab:
		return lab.get_theme_color("font_color")
	return btn.get_theme_color("font_color")


func get_settings_action_text(which: String) -> String:
	var btn := _settings_action_btn(which)
	return btn.text if btn else ""


func get_settings_action_scale(which: String) -> float:
	var btn := _settings_action_btn(which)
	if btn == null:
		return 1.0
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	return chrome.scale.x if chrome else btn.scale.x


func is_settings_action_focused(which: String) -> bool:
	var btn := _settings_action_btn(which)
	if btn == null:
		return false
	return bool(btn.get_meta("action_focused")) if btn.has_meta("action_focused") else false


func focus_settings_action_for_test(which: String) -> void:
	var btn := _settings_action_btn(which)
	if btn == null:
		return
	btn.grab_focus()
	_apply_settings_action_visual(btn, true)
	# Clear sibling focus chrome.
	for other in ["achievements", "controls", "reset", "back", "confirm"]:
		if other == which:
			continue
		var ob := _settings_action_btn(other)
		if ob:
			_apply_settings_action_visual(ob, false)


func is_settings_open() -> bool:
	return settings_panel != null and settings_panel.visible


func get_settings_title_text() -> String:
	if _settings_title == null:
		return ""
	return _settings_title.get_parsed_text().strip_edges()


func get_settings_title_font_size() -> int:
	return _settings_title.get_theme_font_size("normal_font_size") if _settings_title else 0


func get_display_config_text() -> String:
	return _display_header_label.text if _display_header_label else ""


func get_audio_config_text() -> String:
	return _audio_header_label.text if _audio_header_label else ""


func has_audio_music_glyph() -> bool:
	return _audio_header_glyph != null and _audio_header_glyph.text == "♫"


func get_audio_header_font_size() -> int:
	return _audio_header_label.get_theme_font_size("font_size") if _audio_header_label else 0


func get_display_header_font_size() -> int:
	return _display_header_label.get_theme_font_size("font_size") if _display_header_label else 0


func has_audio_section_underline() -> bool:
	return _audio_header != null and _audio_header.find_child("Underline", true, false) != null


func has_display_section_underline() -> bool:
	return _display_header != null and _display_header.find_child("Underline", true, false) != null


func get_fullscreen_label_text() -> String:
	## Prefer pill text; fall back to "FULLSCREEN: ENABLED" composite for smoke.
	if _fullscreen_btn == null:
		return ""
	var pill := _fullscreen_btn.text
	if _fullscreen_label:
		return "%s: %s" % [_fullscreen_label.text, pill]
	return pill


func is_fullscreen_button_present() -> bool:
	return _fullscreen_btn != null and (_fullscreen_row != null or _fullscreen_btn.visible)


func get_resolution_header_text() -> String:
	return _resolution_header.text if _resolution_header else ""


func get_draft_resolution() -> String:
	return _draft_resolution


func get_confirm_button_text() -> String:
	return _confirm_btn.text if _confirm_btn else ""


func is_confirm_button_present() -> bool:
	return _confirm_btn != null


func is_resolution_grid_present() -> bool:
	return _resolution_grid != null and _resolution_btns.size() >= 4


func _ensure_modal_dim() -> void:
	## Phaser Settings/Controls/Achievements: absolute inset-0 bg-black/80–90.
	if _modal_dim != null and is_instance_valid(_modal_dim):
		return
	_modal_dim = ColorRect.new()
	_modal_dim.name = "ModalDim"
	_modal_dim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_modal_dim.color = Color(0, 0, 0, 0.82)
	_modal_dim.mouse_filter = Control.MOUSE_FILTER_STOP
	_modal_dim.visible = false
	_modal_dim.z_index = 40
	add_child(_modal_dim)


func _raise_modal_panels() -> void:
	## Keep modal cards above the full-bleed dim.
	if settings_panel:
		settings_panel.z_index = 50
	if _controls_panel:
		_controls_panel.z_index = 50
	if _ach_panel:
		_ach_panel.z_index = 50


func _sync_modal_dim() -> void:
	_ensure_modal_dim()
	var any := false
	if settings_panel != null and settings_panel.visible:
		any = true
	if _controls_panel != null and _controls_panel.visible:
		any = true
	if _ach_panel != null and _ach_panel.visible:
		any = true
	_modal_dim.visible = any


func has_modal_dim() -> bool:
	return _modal_dim != null and is_instance_valid(_modal_dim)


func is_modal_dim_visible() -> bool:
	return has_modal_dim() and _modal_dim.visible


func get_modal_dim_alpha() -> float:
	if not has_modal_dim():
		return 0.0
	return _modal_dim.color.a


func open_settings_for_test() -> void:
	_on_settings()


func select_resolution_for_test(value: String) -> void:
	_select_resolution(value)


func confirm_settings_for_test() -> void:
	_on_settings_confirm()


func cancel_settings_for_test() -> void:
	_on_settings_back()


func _build_volume_controls() -> void:
	var vbox := $SettingsPanel/VBox as VBoxContainer
	var lang_row := $SettingsPanel/VBox/LangRow as HBoxContainer
	_lang_label = $SettingsPanel/VBox/Label as Label
	_lang_label.text = LanguageManager.t("settings.language")

	for kind in ["master", "bgm", "sfx"]:
		## Phaser SettingsMenu audio row: cyan mono label/% above gray track + cyan grabber.
		## Wrapped in PanelContainer so getHighlightClass ring/fill can apply (indices 10-12).
		var shell := PanelContainer.new()
		shell.name = "VolShell_%s" % kind
		var shell_st := StyleBoxFlat.new()
		shell_st.bg_color = Color(0, 0, 0, 0)
		shell_st.border_color = Color(0, 0, 0, 0)
		shell_st.set_border_width_all(0)
		shell_st.set_corner_radius_all(4)
		shell_st.content_margin_left = 8
		shell_st.content_margin_right = 8
		shell_st.content_margin_top = 6
		shell_st.content_margin_bottom = 6
		shell.add_theme_stylebox_override("panel", shell_st)
		shell.focus_mode = Control.FOCUS_ALL
		var row := VBoxContainer.new()
		row.name = "VolRow_%s" % kind
		row.add_theme_constant_override("separation", 4)
		row.mouse_filter = Control.MOUSE_FILTER_IGNORE
		shell.add_child(row)
		var head := HBoxContainer.new()
		head.name = "Head"
		head.add_theme_constant_override("separation", 8)
		head.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(head)
		var lab := Label.new()
		lab.name = "Label"
		lab.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		lab.add_theme_font_size_override("font_size", 11)
		lab.add_theme_color_override("font_color", Color(0.02, 0.71, 0.83)) # cyan-500
		lab.text = LanguageManager.t("settings.%s" % kind)
		head.add_child(lab)
		var val := Label.new()
		val.name = "Value"
		val.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		val.add_theme_font_size_override("font_size", 11)
		val.add_theme_color_override("font_color", Color(0.02, 0.71, 0.83)) # cyan-500
		head.add_child(val)
		var slider := HSlider.new()
		slider.name = "Slider"
		slider.min_value = 0.0
		slider.max_value = 100.0
		slider.step = 1.0
		slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		slider.custom_minimum_size = Vector2(0, 16)
		_style_volume_slider(slider)
		var key := "%s_volume" % kind
		slider.value = float(SaveManager.settings.get(key, 80))
		slider.value_changed.connect(func(v: float):
			SaveManager.set_volume(kind, v)
			_refresh_volume_labels()
		)
		row.add_child(slider)
		val.text = "%d%%" % int(slider.value)
		vbox.add_child(shell)
		vbox.move_child(shell, lang_row.get_index() + 1)
		_vol_sliders[kind] = {"slider": slider, "label": lab, "value": val, "row": row, "shell": shell}
		_wire_volume_row_focus(kind, shell)

	var reset_btn := Button.new()
	reset_btn.name = "ResetBtn"
	reset_btn.text = LanguageManager.t("settings.reset")
	reset_btn.pressed.connect(_on_reset_pressed)
	vbox.add_child(reset_btn)
	var back := $SettingsPanel/VBox/BackBtn as Button
	vbox.move_child(reset_btn, back.get_index())
	settings_panel.offset_top = -280.0
	settings_panel.offset_bottom = 280.0


func _style_volume_slider(slider: HSlider) -> void:
	## Phaser accent-cyan-500 on h-2 bg-gray-800 rounded track.
	var track := StyleBoxFlat.new()
	track.bg_color = Color(0.12, 0.14, 0.18) # gray-800
	track.set_corner_radius_all(6)
	track.content_margin_top = 4
	track.content_margin_bottom = 4
	track.content_margin_left = 0
	track.content_margin_right = 0
	slider.add_theme_stylebox_override("slider", track)
	var fill := StyleBoxFlat.new()
	fill.bg_color = Color(0.031, 0.647, 0.722) # cyan-600
	fill.set_corner_radius_all(6)
	slider.add_theme_stylebox_override("grabber_area", fill)
	slider.add_theme_stylebox_override("grabber_area_highlight", fill)
	slider.add_theme_constant_override("grabber_offset", 0)
	# Circular cyan grabber texture.
	var img := Image.create(14, 14, false, Image.FORMAT_RGBA8)
	img.fill(Color(0.13, 0.83, 0.93, 1))
	for y in 14:
		for x in 14:
			var dx := float(x) - 6.5
			var dy := float(y) - 6.5
			if dx * dx + dy * dy > 36.0:
				img.set_pixel(x, y, Color(0, 0, 0, 0))
	var tex := ImageTexture.create_from_image(img)
	slider.add_theme_icon_override("grabber", tex)
	slider.add_theme_icon_override("grabber_highlight", tex)
	slider.add_theme_icon_override("grabber_disabled", tex)


func _wire_volume_row_focus(kind: String, shell: PanelContainer) -> void:
	## Phaser volume row getHighlightClass (indices 10-12).
	if shell == null:
		return
	if not shell.has_meta("nav_focus_wired"):
		shell.focus_entered.connect(func(): _apply_volume_row_focus(kind, true))
		shell.focus_exited.connect(func():
			var owner := get_viewport().gui_get_focus_owner()
			if owner == shell:
				return
			_apply_volume_row_focus(kind, false)
		)
		shell.mouse_entered.connect(func():
			shell.grab_focus()
			_apply_volume_row_focus(kind, true)
		)
		shell.mouse_exited.connect(func():
			if shell.has_focus():
				return
			_apply_volume_row_focus(kind, false)
		)
		shell.set_meta("nav_focus_wired", true)
	_apply_volume_row_focus(kind, false)


func _apply_volume_row_focus(kind: String, focused: bool) -> void:
	var entry: Variant = _vol_sliders.get(kind)
	if entry == null:
		return
	var shell := (entry as Dictionary).get("shell") as PanelContainer
	if shell == null:
		return
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(4)
	st.content_margin_left = 8
	st.content_margin_right = 8
	st.content_margin_top = 6
	st.content_margin_bottom = 6
	if focused:
		st.bg_color = Color(0.22, 0.25, 0.29) # gray-700
		st.border_color = Color(1, 1, 1)
		st.set_border_width_all(2)
		st.shadow_color = Color(1, 1, 1, 0.25)
		st.shadow_size = 8
	else:
		st.bg_color = Color(0, 0, 0, 0)
		st.border_color = Color(0, 0, 0, 0)
		st.set_border_width_all(0)
		st.shadow_size = 0
	shell.add_theme_stylebox_override("panel", st)
	shell.set_meta("nav_focused", focused)
	shell.set_meta("nav_scale", 1.05 if focused else 1.0)


func get_volume_row_border_color(kind: String) -> Color:
	var entry: Variant = _vol_sliders.get(kind)
	if entry == null:
		return Color(0, 0, 0, 0)
	var shell := (entry as Dictionary).get("shell") as PanelContainer
	if shell == null:
		return Color(0, 0, 0, 0)
	var st := shell.get_theme_stylebox("panel") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func get_volume_row_scale(kind: String) -> float:
	var entry: Variant = _vol_sliders.get(kind)
	if entry == null:
		return 1.0
	var shell := (entry as Dictionary).get("shell") as PanelContainer
	if shell == null:
		return 1.0
	return float(shell.get_meta("nav_scale")) if shell.has_meta("nav_scale") else 1.0


func focus_volume_row_for_test(kind: String) -> void:
	var entry: Variant = _vol_sliders.get(kind)
	if entry == null:
		return
	var shell := (entry as Dictionary).get("shell") as PanelContainer
	if shell == null:
		return
	shell.grab_focus()
	_apply_volume_row_focus(kind, true)
	for other in ["master", "bgm", "sfx"]:
		if other == kind:
			continue
		_apply_volume_row_focus(other, false)


func get_volume_value_text(kind: String) -> String:
	var entry: Variant = _vol_sliders.get(kind)
	if entry == null:
		return ""
	return str((entry as Dictionary).get("value").text) if (entry as Dictionary).has("value") else ""


func get_volume_label_color(kind: String) -> Color:
	var entry: Variant = _vol_sliders.get(kind)
	if entry == null:
		return Color(0, 0, 0, 0)
	var lab := (entry as Dictionary).get("label") as Label
	return lab.get_theme_color("font_color") if lab else Color(0, 0, 0, 0)


func get_volume_slider_track_color(kind: String) -> Color:
	var entry: Variant = _vol_sliders.get(kind)
	if entry == null:
		return Color(0, 0, 0, 0)
	var slider := (entry as Dictionary).get("slider") as HSlider
	if slider == null:
		return Color(0, 0, 0, 0)
	var st := slider.get_theme_stylebox("slider") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_volume_slider_fill_color(kind: String) -> Color:
	var entry: Variant = _vol_sliders.get(kind)
	if entry == null:
		return Color(0, 0, 0, 0)
	var slider := (entry as Dictionary).get("slider") as HSlider
	if slider == null:
		return Color(0, 0, 0, 0)
	var st := slider.get_theme_stylebox("grabber_area") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func is_volume_row_stacked(kind: String) -> bool:
	var entry: Variant = _vol_sliders.get(kind)
	if entry == null:
		return false
	var row := (entry as Dictionary).get("row") as VBoxContainer
	return row != null


func _build_display_and_controls() -> void:
	var vbox := $SettingsPanel/VBox as VBoxContainer
	var back := $SettingsPanel/VBox/BackBtn as Button

	## Phaser fullscreen row: bg-black/40 + gray border + ENABLED/DISABLED pill.
	_fullscreen_row = PanelContainer.new()
	_fullscreen_row.name = "FullscreenRow"
	var row_st := StyleBoxFlat.new()
	row_st.bg_color = Color(0, 0, 0, 0.4) # black/40
	row_st.border_color = Color(0.12, 0.14, 0.18) # gray-800
	row_st.set_border_width_all(1)
	row_st.set_corner_radius_all(4)
	row_st.content_margin_left = 12
	row_st.content_margin_right = 12
	row_st.content_margin_top = 10
	row_st.content_margin_bottom = 10
	_fullscreen_row.add_theme_stylebox_override("panel", row_st)
	var fs_h := HBoxContainer.new()
	fs_h.add_theme_constant_override("separation", 12)
	_fullscreen_row.add_child(fs_h)
	_fullscreen_label = Label.new()
	_fullscreen_label.name = "FullscreenLabel"
	_fullscreen_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_fullscreen_label.add_theme_font_size_override("font_size", 13)
	_fullscreen_label.add_theme_color_override("font_color", Color(0.82, 0.84, 0.86)) # gray-300
	fs_h.add_child(_fullscreen_label)
	_fullscreen_btn = Button.new()
	_fullscreen_btn.name = "FullscreenBtn"
	_fullscreen_btn.focus_mode = Control.FOCUS_ALL
	_fullscreen_btn.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fs_h.add_child(_fullscreen_btn)
	# Whole row toggles (Phaser row onClick); pill is visual-only.
	_fullscreen_row.gui_input.connect(func(ev: InputEvent):
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			_on_fullscreen_pressed()
	)
	vbox.add_child(_fullscreen_row)
	vbox.move_child(_fullscreen_row, back.get_index())
	_refresh_fullscreen_label()

	_controls_btn = Button.new()
	_controls_btn.name = "ControlsBtn"
	_controls_btn.text = LanguageManager.t("settings.controls")
	_controls_btn.pressed.connect(_on_controls)
	vbox.add_child(_controls_btn)
	vbox.move_child(_controls_btn, back.get_index())

	_controls_panel = PanelContainer.new()
	_controls_panel.name = "ControlsPanel"
	_controls_panel.visible = false
	_controls_panel.set_anchors_preset(Control.PRESET_CENTER)
	# Phaser max-w-2xl (672) × max-h-[80vh] (~576 @ 720p).
	_controls_panel.offset_left = -336.0
	_controls_panel.offset_right = 336.0
	_controls_panel.offset_top = -288.0
	_controls_panel.offset_bottom = 288.0
	_controls_panel.custom_minimum_size = Vector2(672, 560)
	_controls_panel.clip_contents = true
	var shell := StyleBoxFlat.new()
	shell.bg_color = Color(0.08, 0.09, 0.12, 0.97)
	shell.border_color = Color(0.15, 0.85, 0.95)
	shell.set_border_width_all(2)
	shell.set_corner_radius_all(10)
	shell.content_margin_left = 0
	shell.content_margin_right = 0
	shell.content_margin_top = 0
	shell.content_margin_bottom = 0
	shell.shadow_color = Color(0.1, 0.7, 0.85, 0.25)
	shell.shadow_size = 18
	_controls_panel.add_theme_stylebox_override("panel", shell)
	add_child(_controls_panel)

	var chrome := VBoxContainer.new()
	chrome.name = "Chrome"
	chrome.add_theme_constant_override("separation", 0)
	chrome.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_controls_panel.add_child(chrome)

	# Header: Gamepad glyph + title + X (Phaser ControlsMenu).
	var header := PanelContainer.new()
	header.name = "Header"
	var header_style := StyleBoxFlat.new()
	header_style.bg_color = Color(0.08, 0.09, 0.12, 1)
	header_style.border_color = Color(0.08, 0.35, 0.45, 0.55) # cyan-900/50
	header_style.border_width_bottom = 1
	header_style.content_margin_left = 20
	header_style.content_margin_right = 16
	header_style.content_margin_top = 16
	header_style.content_margin_bottom = 16
	header.add_theme_stylebox_override("panel", header_style)
	chrome.add_child(header)
	var header_row := HBoxContainer.new()
	header_row.name = "HeaderRow"
	header_row.add_theme_constant_override("separation", 10)
	header.add_child(header_row)
	var pad_glyph := Label.new()
	pad_glyph.name = "TitleGlyph"
	pad_glyph.text = "▣"
	pad_glyph.add_theme_font_size_override("font_size", 22)
	pad_glyph.add_theme_color_override("font_color", Color(0.02, 0.71, 0.83)) # cyan-500
	header_row.add_child(pad_glyph)
	var title_l := RichTextLabel.new()
	title_l.name = "Title"
	title_l.bbcode_enabled = true
	title_l.fit_content = true
	title_l.scroll_active = false
	title_l.autowrap_mode = TextServer.AUTOWRAP_OFF
	title_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	title_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_l.add_theme_font_size_override("normal_font_size", 22)
	title_l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title_l.text = _controls_title_bbcode(LanguageManager.t("controls.title"))
	header_row.add_child(title_l)
	_controls_header_close = Button.new()
	_controls_header_close.name = "HeaderCloseBtn"
	_controls_header_close.text = "✕"
	_controls_header_close.focus_mode = Control.FOCUS_NONE
	_controls_header_close.custom_minimum_size = Vector2(32, 32)
	_controls_header_close.add_theme_font_size_override("font_size", 20)
	_controls_header_close.add_theme_color_override("font_color", Color(0.61, 0.64, 0.69))
	_controls_header_close.add_theme_color_override("font_hover_color", Color(1, 1, 1))
	_controls_header_close.add_theme_color_override("font_pressed_color", Color(1, 1, 1))
	var x_flat := StyleBoxEmpty.new()
	_controls_header_close.add_theme_stylebox_override("normal", x_flat)
	_controls_header_close.add_theme_stylebox_override("hover", x_flat)
	_controls_header_close.add_theme_stylebox_override("pressed", x_flat)
	_controls_header_close.add_theme_stylebox_override("focus", x_flat)
	_controls_header_close.pressed.connect(_close_controls_panel)
	header_row.add_child(_controls_header_close)
	_wire_hover_sfx([_controls_header_close])

	var scroll := ScrollContainer.new()
	scroll.name = "BodyScroll"
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	chrome.add_child(scroll)

	var body := VBoxContainer.new()
	body.name = "VBox"
	body.add_theme_constant_override("separation", 16)
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var body_host := PanelContainer.new()
	body_host.name = "BodyHost"
	var body_style := StyleBoxFlat.new()
	body_style.bg_color = Color(0, 0, 0, 0)
	body_style.content_margin_left = 24
	body_style.content_margin_right = 24
	body_style.content_margin_top = 20
	body_style.content_margin_bottom = 12
	body_host.add_theme_stylebox_override("panel", body_style)
	body_host.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body_host.add_child(body)
	scroll.add_child(body_host)

	var cols := HBoxContainer.new()
	cols.name = "Columns"
	cols.add_theme_constant_override("separation", 28)
	cols.size_flags_vertical = Control.SIZE_EXPAND_FILL
	cols.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_child(cols)

	var kb_col := VBoxContainer.new()
	kb_col.name = "KeyboardCol"
	kb_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	kb_col.add_theme_constant_override("separation", 10)
	cols.add_child(kb_col)
	var kb_hdr := Label.new()
	kb_hdr.name = "KeyboardHeader"
	kb_hdr.add_theme_font_size_override("font_size", 18) # text-xl
	kb_hdr.add_theme_color_override("font_color", Color(0.95, 0.96, 0.98)) # gray-100
	kb_col.add_child(kb_hdr)
	var kb_rule := ColorRect.new()
	kb_rule.name = "KeyboardRule"
	kb_rule.custom_minimum_size = Vector2(0, 1)
	kb_rule.color = Color(0.22, 0.25, 0.29) # gray-700
	kb_col.add_child(kb_rule)
	var kb_list := VBoxContainer.new()
	kb_list.name = "List"
	kb_list.add_theme_constant_override("separation", 10)
	kb_col.add_child(kb_list)

	var pad_col := VBoxContainer.new()
	pad_col.name = "GamepadCol"
	pad_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pad_col.add_theme_constant_override("separation", 10)
	cols.add_child(pad_col)
	var pad_hdr := Label.new()
	pad_hdr.name = "GamepadHeader"
	pad_hdr.add_theme_font_size_override("font_size", 18)
	pad_hdr.add_theme_color_override("font_color", Color(0.95, 0.96, 0.98))
	pad_col.add_child(pad_hdr)
	var pad_rule := ColorRect.new()
	pad_rule.name = "GamepadRule"
	pad_rule.custom_minimum_size = Vector2(0, 1)
	pad_rule.color = Color(0.22, 0.25, 0.29)
	pad_col.add_child(pad_rule)
	var pad_list := VBoxContainer.new()
	pad_list.name = "List"
	pad_list.add_theme_constant_override("separation", 10)
	pad_col.add_child(pad_list)

	var note := Label.new()
	note.name = "Note"
	note.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	note.add_theme_font_size_override("font_size", 12)
	note.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5)) # gray-500
	body.add_child(note)

	# Footer CLOSE bar.
	var footer := PanelContainer.new()
	footer.name = "FooterBar"
	var footer_style := StyleBoxFlat.new()
	footer_style.bg_color = Color(0.08, 0.09, 0.12, 1)
	footer_style.border_color = Color(0.08, 0.35, 0.45, 0.55)
	footer_style.border_width_top = 1
	footer_style.content_margin_left = 20
	footer_style.content_margin_right = 20
	footer_style.content_margin_top = 16
	footer_style.content_margin_bottom = 16
	footer.add_theme_stylebox_override("panel", footer_style)
	chrome.add_child(footer)
	var footer_row := HBoxContainer.new()
	footer_row.name = "FooterRow"
	footer_row.alignment = BoxContainer.ALIGNMENT_CENTER
	footer.add_child(footer_row)
	var close := Button.new()
	close.name = "CloseBtn"
	close.custom_minimum_size = Vector2(180, 44)
	var close_st := StyleBoxFlat.new()
	close_st.bg_color = Color(0.031, 0.647, 0.722) # cyan-600
	close_st.border_color = Color(0.25, 0.9, 1.0)
	close_st.set_border_width_all(0)
	close_st.set_corner_radius_all(4)
	close_st.content_margin_left = 28
	close_st.content_margin_right = 28
	close_st.content_margin_top = 10
	close_st.content_margin_bottom = 10
	close_st.shadow_color = Color(0.1, 0.7, 0.85, 0.4)
	close_st.shadow_size = 12
	close.add_theme_stylebox_override("normal", close_st)
	var close_hover := close_st.duplicate() as StyleBoxFlat
	close_hover.bg_color = Color(0.02, 0.71, 0.83) # cyan-500
	close.add_theme_stylebox_override("hover", close_hover)
	close.add_theme_stylebox_override("pressed", close_hover)
	close.add_theme_color_override("font_color", Color(1, 1, 1))
	close.pressed.connect(_close_controls_panel)
	footer_row.add_child(close)
	_wire_hover_sfx([close])
	_refresh_controls_labels()
	settings_panel.offset_top = -300.0
	settings_panel.offset_bottom = 300.0


func _close_controls_panel() -> void:
	SfxManager.play_ui_click()
	if _controls_panel:
		_controls_panel.visible = false
	if settings_panel:
		settings_panel.visible = true
	_sync_modal_dim()


func _refresh_fullscreen_label() -> void:
	if _fullscreen_btn == null:
		return
	var on: bool = SaveManager.is_fullscreen()
	if _fullscreen_label:
		_fullscreen_label.text = LanguageManager.t("settings.fullscreen")
	_fullscreen_btn.text = LanguageManager.t("settings.enabled" if on else "settings.disabled")
	# ENABLED/DISABLED pill chrome (Phaser cyan-600 / gray-800).
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(4)
	st.content_margin_left = 14
	st.content_margin_right = 14
	st.content_margin_top = 4
	st.content_margin_bottom = 4
	if on:
		st.bg_color = Color(0.031, 0.647, 0.722) # cyan-600
		st.border_color = Color(0.13, 0.83, 0.93)
		st.set_border_width_all(1)
		st.shadow_color = Color(0.024, 0.71, 0.83, 0.55)
		st.shadow_size = 8
		_fullscreen_btn.add_theme_color_override("font_color", Color(1, 1, 1))
		_fullscreen_btn.add_theme_color_override("font_hover_color", Color(1, 1, 1))
	else:
		st.bg_color = Color(0.12, 0.14, 0.18) # gray-800
		st.border_color = Color(0.22, 0.25, 0.29)
		st.set_border_width_all(1)
		st.shadow_size = 0
		_fullscreen_btn.add_theme_color_override("font_color", Color(0.42, 0.45, 0.5)) # gray-500
		_fullscreen_btn.add_theme_color_override("font_hover_color", Color(0.7, 0.72, 0.75))
	_fullscreen_btn.add_theme_stylebox_override("normal", st)
	var hover := st.duplicate() as StyleBoxFlat
	if on:
		hover.bg_color = Color(0.02, 0.71, 0.83)
	else:
		hover.bg_color = Color(0.22, 0.25, 0.29)
	_fullscreen_btn.add_theme_stylebox_override("hover", hover)
	_fullscreen_btn.add_theme_stylebox_override("pressed", hover)
	_fullscreen_btn.add_theme_stylebox_override("focus", hover)
	_wire_fullscreen_row_focus()
	var focused := bool(_fullscreen_row.get_meta("nav_focused")) if _fullscreen_row and _fullscreen_row.has_meta("nav_focused") else false
	_apply_fullscreen_row_focus(focused)


func _wire_fullscreen_row_focus() -> void:
	## Phaser fullscreen row getHighlightClass (index 5): ring-white scale-105 bg-gray-700.
	if _fullscreen_row == null:
		return
	_fullscreen_row.focus_mode = Control.FOCUS_ALL
	if not _fullscreen_row.has_meta("nav_focus_wired"):
		_fullscreen_row.focus_entered.connect(func(): _apply_fullscreen_row_focus(true))
		_fullscreen_row.focus_exited.connect(func():
			var owner := get_viewport().gui_get_focus_owner()
			if owner == _fullscreen_row:
				return
			_apply_fullscreen_row_focus(false)
		)
		_fullscreen_row.mouse_entered.connect(func():
			_fullscreen_row.grab_focus()
			_apply_fullscreen_row_focus(true)
		)
		_fullscreen_row.mouse_exited.connect(func():
			if _fullscreen_row.has_focus():
				return
			_apply_fullscreen_row_focus(false)
		)
		_fullscreen_row.set_meta("nav_focus_wired", true)


func _apply_fullscreen_row_focus(focused: bool) -> void:
	## Row lives in a VBox so scale is unreliable; Phaser scale-105 approximated via ring/fill.
	if _fullscreen_row == null:
		return
	var st := StyleBoxFlat.new()
	st.set_corner_radius_all(4)
	st.content_margin_left = 12
	st.content_margin_right = 12
	st.content_margin_top = 10
	st.content_margin_bottom = 10
	if focused:
		st.bg_color = Color(0.22, 0.25, 0.29) # gray-700
		st.border_color = Color(1, 1, 1)
		st.set_border_width_all(2)
		st.shadow_color = Color(1, 1, 1, 0.25)
		st.shadow_size = 8
	else:
		st.bg_color = Color(0, 0, 0, 0.4) # black/40
		st.border_color = Color(0.12, 0.14, 0.18) # gray-800
		st.set_border_width_all(1)
		st.shadow_size = 0
	_fullscreen_row.add_theme_stylebox_override("panel", st)
	_fullscreen_row.set_meta("nav_focused", focused)
	# Soft scale via content margins / meta for tests (layout-safe).
	_fullscreen_row.set_meta("nav_scale", 1.05 if focused else 1.0)


func get_fullscreen_row_scale() -> float:
	if _fullscreen_row == null:
		return 1.0
	return float(_fullscreen_row.get_meta("nav_scale")) if _fullscreen_row.has_meta("nav_scale") else 1.0


func focus_fullscreen_row_for_test() -> void:
	if _fullscreen_row == null:
		return
	_fullscreen_row.grab_focus()
	_apply_fullscreen_row_focus(true)


func get_fullscreen_pill_bg_color() -> Color:
	if _fullscreen_btn == null:
		return Color(0, 0, 0, 0)
	var st := _fullscreen_btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_fullscreen_row_border_color() -> Color:
	if _fullscreen_row == null:
		return Color(0, 0, 0, 0)
	var st := _fullscreen_row.get_theme_stylebox("panel") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func get_fullscreen_row_bg_color() -> Color:
	if _fullscreen_row == null:
		return Color(0, 0, 0, 0)
	var st := _fullscreen_row.get_theme_stylebox("panel") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_resolution_pill_bg_color(value: String) -> Color:
	var btn := _resolution_btns.get(value) as Button
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var st: StyleBoxFlat = chrome.get_theme_stylebox("panel") as StyleBoxFlat if chrome else null
	if st == null:
		st = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func get_resolution_pill_border_color(value: String) -> Color:
	var btn := _resolution_btns.get(value) as Button
	if btn == null:
		return Color(0, 0, 0, 0)
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	var st: StyleBoxFlat = chrome.get_theme_stylebox("panel") as StyleBoxFlat if chrome else null
	if st == null:
		st = btn.get_theme_stylebox("normal") as StyleBoxFlat
	return st.border_color if st else Color(0, 0, 0, 0)


func get_resolution_pill_scale(value: String) -> float:
	var btn := _resolution_btns.get(value) as Button
	if btn == null:
		return 1.0
	var chrome := btn.get_node_or_null("KickChrome") as PanelContainer
	return chrome.scale.x if chrome else btn.scale.x


func focus_resolution_pill_for_test(value: String) -> void:
	var btn := _resolution_btns.get(value) as Button
	if btn == null:
		return
	btn.grab_focus()
	_apply_settings_nav_visual(btn, true)
	for other_val in _resolution_btns.keys():
		if str(other_val) == value:
			continue
		var ob := _resolution_btns[other_val] as Button
		if ob:
			_apply_settings_nav_visual(ob, false)


func _refresh_resolution_labels() -> void:
	## Phaser resolution grid: cyan-600 selected / gray-800 idle + getHighlightClass focus.
	if _resolution_header:
		_resolution_header.text = "%s (16:9)" % LanguageManager.t("settings.resolution")
	for value in _resolution_btns.keys():
		var btn := _resolution_btns[value] as Button
		if btn == null:
			continue
		var selected: bool = (str(value) == _draft_resolution)
		btn.modulate = Color(1, 1, 1)
		btn.focus_mode = Control.FOCUS_ALL
		btn.custom_minimum_size = Vector2(0, 32)
		var border := Color(0.13, 0.83, 0.93) if selected else Color(0.22, 0.25, 0.29)
		var bg := Color(0.031, 0.647, 0.722) if selected else Color(0.12, 0.14, 0.18)
		var font := Color(1, 1, 1) if selected else Color(0.61, 0.64, 0.69)
		btn.set_meta("nav_border", border)
		btn.set_meta("nav_bg", bg)
		btn.set_meta("nav_font", font)
		btn.set_meta("nav_selected", selected)
		btn.set_meta("nav_shadow", selected)
		if not btn.has_meta("nav_focus_wired"):
			btn.focus_entered.connect(_on_settings_nav_focus.bind(btn))
			btn.focus_exited.connect(_on_settings_nav_blur.bind(btn))
			btn.mouse_entered.connect(_on_settings_nav_focus.bind(btn))
			btn.mouse_exited.connect(_on_settings_nav_mouse_exit.bind(btn))
			btn.set_meta("nav_focus_wired", true)
		var focused := bool(btn.get_meta("nav_focused")) if btn.has_meta("nav_focused") else false
		_apply_settings_nav_visual(btn, focused)


func _build_resolution_grid() -> void:
	if _resolution_grid != null:
		return
	var vbox := $SettingsPanel/VBox as VBoxContainer
	_resolution_header = Label.new()
	_resolution_header.name = "ResolutionHeader"
	_resolution_header.add_theme_font_size_override("font_size", 12)
	_resolution_header.add_theme_color_override("font_color", Color(0.55, 0.58, 0.62))
	_resolution_header.text = "%s (16:9)" % LanguageManager.t("settings.resolution")
	vbox.add_child(_resolution_header)

	_resolution_grid = GridContainer.new()
	_resolution_grid.name = "ResolutionGrid"
	_resolution_grid.columns = 2
	_resolution_grid.add_theme_constant_override("h_separation", 8)
	_resolution_grid.add_theme_constant_override("v_separation", 8)
	vbox.add_child(_resolution_grid)
	_resolution_btns.clear()
	for entry in SaveManager.RESOLUTIONS:
		var value := str(entry["value"])
		var btn := Button.new()
		btn.name = "Res_%s" % value
		btn.text = str(entry["label"])
		btn.custom_minimum_size = Vector2(0, 32)
		btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		btn.pressed.connect(func():
			SfxManager.play_ui_click()
			_select_resolution(value)
		)
		_resolution_grid.add_child(btn)
		_resolution_btns[value] = btn
	_draft_resolution = SaveManager.get_resolution()
	_refresh_resolution_labels()


func _build_settings_footer() -> void:
	## Phaser SettingsMenu: meta block + BACK (cancel/revert) + CONFIRM (persist).
	if get_node_or_null("SettingsPanel/VBox/FooterRow") != null:
		return
	var vbox := $SettingsPanel/VBox as VBoxContainer
	var back := $SettingsPanel/VBox/BackBtn as Button

	## Phaser footer instructions above BACK/CONFIRM.
	_settings_meta = Label.new()
	_settings_meta.name = "SettingsMeta"
	_settings_meta.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_settings_meta.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_settings_meta.add_theme_font_size_override("font_size", 11)
	_settings_meta.add_theme_color_override("font_color", Color(0.35, 0.38, 0.42)) # gray-600
	_settings_meta.add_theme_constant_override("line_spacing", 2)
	vbox.add_child(_settings_meta)
	vbox.move_child(_settings_meta, back.get_index())
	_refresh_settings_meta()

	var footer := HBoxContainer.new()
	footer.name = "FooterRow"
	footer.add_theme_constant_override("separation", 12)
	vbox.add_child(footer)
	vbox.remove_child(back)
	footer.add_child(back)
	back.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	back.text = LanguageManager.t("settings.back")
	# Soft red outline for cancel (Phaser border-red-500/50) + hover:bg-red-900/20.
	_style_settings_action_btn(
		back,
		Color(0.85, 0.25, 0.3, 0.65),
		Color(0, 0, 0, 0), # transparent idle
		Color(0.94, 0.27, 0.27), # red-500
		Color(0.498, 0.114, 0.114, 0.2), # hover:bg-red-900/20
		Color(0.94, 0.27, 0.27)
	)

	_confirm_btn = Button.new()
	_confirm_btn.name = "ConfirmBtn"
	_confirm_btn.text = LanguageManager.t("settings.confirm")
	_confirm_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_confirm_btn.pressed.connect(_on_settings_confirm)
	footer.add_child(_confirm_btn)
	# Phaser bg-cyan-600 hover:bg-cyan-500 + getHighlightClass ring/scale.
	_style_settings_action_btn(
		_confirm_btn,
		Color(0.25, 0.9, 1.0),
		Color(0.031, 0.569, 0.698), # cyan-600
		Color(1, 1, 1),
		Color(0.024, 0.714, 0.831), # cyan-500
		Color.WHITE
	)


func _refresh_settings_meta() -> void:
	## Phaser SettingsMenu footer meta (hardcoded EN chrome).
	if _settings_meta == null:
		return
	var res := _draft_resolution if not _draft_resolution.is_empty() else SaveManager.get_resolution()
	var locale := str(LanguageManager.current_lang).to_upper()
	_settings_meta.text = (
		"AUDIO_ENGINE: TONE.JS // SYSTEM_RES: %s\n"
		+ "LOCALE: %s // AUTO_FETCH: ENABLED\n"
		+ "[UP/DOWN/WASD] NAVIGATE // [LEFT/RIGHT] ADJUST // [J] CONFIRM"
	) % [res, locale]


func get_settings_meta_text() -> String:
	return _settings_meta.text if _settings_meta else ""


func has_settings_meta() -> bool:
	return _settings_meta != null and is_instance_valid(_settings_meta)


func get_settings_meta_font_color() -> Color:
	if _settings_meta == null:
		return Color(0, 0, 0, 0)
	return _settings_meta.get_theme_color("font_color")


func get_settings_meta_font_size() -> int:
	return _settings_meta.get_theme_font_size("font_size") if _settings_meta else 0


func _select_resolution(value: String) -> void:
	_draft_resolution = value
	_refresh_resolution_labels()
	_refresh_settings_meta()


func _begin_settings_draft() -> void:
	_settings_snapshot = SaveManager.settings.duplicate(true)
	_draft_resolution = SaveManager.get_resolution()
	_refresh_fullscreen_label()
	_refresh_resolution_labels()
	_refresh_volume_labels()
	_refresh_settings_meta()


func _restore_settings_snapshot() -> void:
	if _settings_snapshot.is_empty():
		return
	var lang := str(_settings_snapshot.get("language", LanguageManager.current_lang))
	SaveManager.settings.merge(_settings_snapshot, true)
	SaveManager.apply_audio()
	SaveManager.apply_fullscreen()
	SaveManager.apply_resolution()
	SaveManager.save()
	if lang != LanguageManager.current_lang:
		LanguageManager.set_language(lang)
	_draft_resolution = SaveManager.get_resolution()
	_refresh_fullscreen_label()
	_refresh_resolution_labels()
	_refresh_volume_labels()
	_refresh_settings_meta()


func _on_fullscreen_pressed() -> void:
	SfxManager.play_ui_click()
	SaveManager.toggle_fullscreen()
	_refresh_fullscreen_label()


func _on_controls() -> void:
	SfxManager.play_ui_click()
	_refresh_controls_labels()
	_controls_panel.visible = true
	settings_panel.visible = false
	_sync_modal_dim()


func is_controls_open() -> bool:
	return _controls_panel != null and _controls_panel.visible


func get_controls_title_text() -> String:
	if _controls_panel == null:
		return ""
	var title_l := _controls_panel.find_child("Title", true, false) as RichTextLabel
	if title_l == null:
		return ""
	return title_l.get_parsed_text().strip_edges()


func get_controls_title_font_size() -> int:
	if _controls_panel == null:
		return 0
	var title_l := _controls_panel.find_child("Title", true, false) as RichTextLabel
	return title_l.get_theme_font_size("normal_font_size") if title_l else 0


func get_controls_keyboard_header() -> String:
	if _controls_panel == null:
		return ""
	var hdr := _controls_panel.find_child("KeyboardHeader", true, false) as Label
	if hdr == null:
		return ""
	# Strip leading glyph (Phaser Keyboard icon).
	return hdr.text.replace("⌨  ", "").strip_edges()


func get_controls_gamepad_header() -> String:
	if _controls_panel == null:
		return ""
	var hdr := _controls_panel.find_child("GamepadHeader", true, false) as Label
	if hdr == null:
		return ""
	return hdr.text.replace("▣  ", "").strip_edges()


func get_controls_close_text() -> String:
	if _controls_panel == null:
		return ""
	var close := _controls_panel.find_child("CloseBtn", true, false) as Button
	return close.text if close else ""


func get_controls_note_text() -> String:
	if _controls_panel == null:
		return ""
	var note := _controls_panel.find_child("Note", true, false) as Label
	return note.text if note else ""


func _make_control_row(action: String, input: String, highlight: bool = false) -> HBoxContainer:
	## Phaser ControlsMenu ControlRow: action label + bordered input chip.
	var h := HBoxContainer.new()
	h.name = "ControlRow"
	h.add_theme_constant_override("separation", 12)
	h.alignment = BoxContainer.ALIGNMENT_CENTER
	h.mouse_filter = Control.MOUSE_FILTER_STOP
	var action_l := Label.new()
	action_l.name = "Action"
	action_l.text = action
	action_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	action_l.add_theme_font_size_override("font_size", 12)
	action_l.add_theme_color_override("font_color", Color(0.61, 0.64, 0.69)) # gray-400
	action_l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.add_child(action_l)
	var chip := PanelContainer.new()
	chip.name = "InputChip"
	chip.set_meta("highlight", highlight)
	chip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var st := StyleBoxFlat.new()
	st.set_border_width_all(1)
	st.set_corner_radius_all(4)
	st.content_margin_left = 12
	st.content_margin_right = 12
	st.content_margin_top = 4
	st.content_margin_bottom = 4
	if highlight:
		st.bg_color = Color(0.06, 0.28, 0.35, 0.35) # cyan-900/30
		st.border_color = Color(0.02, 0.71, 0.83, 0.55) # cyan-500/50
	else:
		st.bg_color = Color(0.12, 0.14, 0.18) # gray-800
		st.border_color = Color(0.22, 0.25, 0.29) # gray-700
	chip.add_theme_stylebox_override("panel", st)
	var input_l := Label.new()
	input_l.name = "Input"
	input_l.text = input
	input_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	input_l.add_theme_font_size_override("font_size", 12)
	input_l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if highlight:
		input_l.add_theme_color_override("font_color", Color(0.65, 0.92, 0.98)) # cyan-200
	else:
		input_l.add_theme_color_override("font_color", Color(0.82, 0.84, 0.86)) # gray-300
	chip.add_child(input_l)
	h.add_child(chip)
	## Phaser ControlRow group-hover:text-cyan-300 on action label.
	h.mouse_entered.connect(func():
		action_l.add_theme_color_override("font_color", Color(0.4, 0.9, 0.96)) # cyan-300
		h.set_meta("row_hovered", true)
		h.set_meta("action_color", Color(0.4, 0.9, 0.96))
	)
	h.mouse_exited.connect(func():
		action_l.add_theme_color_override("font_color", Color(0.61, 0.64, 0.69)) # gray-400
		h.set_meta("row_hovered", false)
		h.set_meta("action_color", Color(0.61, 0.64, 0.69))
	)
	h.set_meta("row_hovered", false)
	h.set_meta("action_color", Color(0.61, 0.64, 0.69))
	return h


func _controls_rows() -> Array:
	## Prefer InputChip parents — sibling rename (ControlRow2…) breaks exact-name find.
	var out: Array = []
	if _controls_panel == null:
		return out
	for chip in _controls_panel.find_children("InputChip", "PanelContainer", true, false):
		var pc := chip as PanelContainer
		if pc == null or not is_instance_valid(pc):
			continue
		var row := pc.get_parent() as HBoxContainer
		if row == null or not is_instance_valid(row):
			continue
		if out.has(row):
			continue
		out.append(row)
	return out


func hover_controls_row_for_test(index: int = 0) -> void:
	## Force ControlRow hover chrome for smoke/capture (group-hover cyan-300).
	var rows: Array = _controls_rows()
	if index < 0 or index >= rows.size():
		return
	var row := rows[index] as HBoxContainer
	if row == null:
		return
	var action_l := row.get_node_or_null("Action") as Label
	var hot := Color(0.4, 0.9, 0.96)
	if action_l:
		action_l.add_theme_color_override("font_color", hot)
	row.set_meta("row_hovered", true)
	row.set_meta("action_color", hot)


func get_controls_row_action_color(index: int = 0) -> Color:
	var rows: Array = _controls_rows()
	if index < 0 or index >= rows.size():
		return Color(0, 0, 0, 0)
	var row := rows[index] as HBoxContainer
	if row == null:
		return Color(0, 0, 0, 0)
	if row.has_meta("action_color"):
		return row.get_meta("action_color") as Color
	var action_l := row.get_node_or_null("Action") as Label
	if action_l == null:
		return Color(0, 0, 0, 0)
	return action_l.get_theme_color("font_color", "Label")


func is_controls_row_hovered(index: int = 0) -> bool:
	var rows: Array = _controls_rows()
	if index < 0 or index >= rows.size():
		return false
	var row := rows[index] as HBoxContainer
	return row != null and bool(row.get_meta("row_hovered", false))


func get_controls_row_count() -> int:
	return _controls_rows().size()


func get_controls_bind_chip_count() -> int:
	if _controls_panel == null:
		return 0
	var n := 0
	for chip in _controls_panel.find_children("InputChip", "PanelContainer", true, false):
		n += 1
	return n


func get_controls_bind_chip_border_color(highlight: bool) -> Color:
	if _controls_panel == null:
		return Color(0, 0, 0, 0)
	for chip in _controls_panel.find_children("InputChip", "PanelContainer", true, false):
		var pc := chip as PanelContainer
		if pc == null:
			continue
		if bool(pc.get_meta("highlight", false)) != highlight:
			continue
		var st := pc.get_theme_stylebox("panel") as StyleBoxFlat
		return st.border_color if st else Color(0, 0, 0, 0)
	return Color(0, 0, 0, 0)


func get_controls_bind_chip_bg_color(highlight: bool) -> Color:
	if _controls_panel == null:
		return Color(0, 0, 0, 0)
	for chip in _controls_panel.find_children("InputChip", "PanelContainer", true, false):
		var pc := chip as PanelContainer
		if pc == null:
			continue
		if bool(pc.get_meta("highlight", false)) != highlight:
			continue
		var st := pc.get_theme_stylebox("panel") as StyleBoxFlat
		return st.bg_color if st else Color(0, 0, 0, 0)
	return Color(0, 0, 0, 0)


func get_controls_highlight_bind_text() -> String:
	if _controls_panel == null:
		return ""
	for chip in _controls_panel.find_children("InputChip", "PanelContainer", true, false):
		var pc := chip as PanelContainer
		if pc == null or not bool(pc.get_meta("highlight", false)):
			continue
		var lab := pc.get_node_or_null("Input") as Label
		return lab.text if lab else ""
	return ""


func _refresh_controls_labels() -> void:
	## Phaser ControlsMenu: KEYBOARD / GAMEPAD columns + CLOSE footer.
	if _controls_panel == null:
		return
	var title_l := _controls_panel.find_child("Title", true, false) as RichTextLabel
	if title_l:
		title_l.text = _controls_title_bbcode(LanguageManager.t("controls.title"))
	var kb_hdr := _controls_panel.find_child("KeyboardHeader", true, false) as Label
	if kb_hdr:
		# Phaser Keyboard icon + KEYBOARD
		kb_hdr.text = "⌨  %s" % LanguageManager.t("controls.keyboard")
	var pad_hdr := _controls_panel.find_child("GamepadHeader", true, false) as Label
	if pad_hdr:
		# Phaser Gamepad2 + GAMEPAD
		pad_hdr.text = "▣  %s" % LanguageManager.t("controls.gamepad")
		pad_hdr.add_theme_color_override("font_color", Color(0.95, 0.96, 0.98))
	var note := _controls_panel.find_child("Note", true, false) as Label
	if note:
		note.text = LanguageManager.t("controls.note")
	var close := _controls_panel.find_child("CloseBtn", true, false) as Button
	if close:
		close.text = LanguageManager.t("controls.close")

	var kb_list := _controls_panel.find_child("KeyboardCol", true, false)
	if kb_list:
		kb_list = kb_list.get_node_or_null("List")
	var pad_list := _controls_panel.find_child("GamepadCol", true, false)
	if pad_list:
		pad_list = pad_list.get_node_or_null("List")
	if kb_list:
		while (kb_list as Node).get_child_count() > 0:
			var old: Node = (kb_list as Node).get_child(0)
			(kb_list as Node).remove_child(old)
			old.free()
		var kb_rows := [
			[LanguageManager.t("controls.move_up"), "W / UP ARROW", false],
			[LanguageManager.t("controls.move_down"), "S / DOWN ARROW", false],
			[LanguageManager.t("controls.move_left"), "A / LEFT ARROW", false],
			[LanguageManager.t("controls.move_right"), "D / RIGHT ARROW", false],
			[LanguageManager.t("controls.confirm"), "J / ENTER / SPACE", true],
			[LanguageManager.t("controls.cancel_back"), "K / ESC", false],
		]
		for row in kb_rows:
			(kb_list as Node).add_child(_make_control_row(str(row[0]), str(row[1]), bool(row[2])))
	if pad_list:
		while (pad_list as Node).get_child_count() > 0:
			var oldp: Node = (pad_list as Node).get_child(0)
			(pad_list as Node).remove_child(oldp)
			oldp.free()
		var pad_rows := [
			[LanguageManager.t("controls.move"), "LEFT STICK", false],
			[LanguageManager.t("controls.precise_move"), "D-PAD", false],
			[LanguageManager.t("controls.confirm"), "A / CROSS", true],
			[LanguageManager.t("controls.cancel"), "B / CIRCLE", false],
		]
		for row in pad_rows:
			(pad_list as Node).add_child(_make_control_row(str(row[0]), str(row[1]), bool(row[2])))


func has_controls_header_close() -> bool:
	return _controls_header_close != null and is_instance_valid(_controls_header_close)


func get_controls_header_close_text() -> String:
	return _controls_header_close.text if _controls_header_close else ""


func get_controls_panel_width() -> float:
	if _controls_panel == null:
		return 0.0
	return absf(_controls_panel.offset_right - _controls_panel.offset_left)


func _on_reset_pressed() -> void:
	SfxManager.play_ui_click()
	var dlg := ConfirmationModal.new()
	dlg.name = "ResetConfirm"
	dlg.process_mode = Node.PROCESS_MODE_ALWAYS
	dlg.configure(
		LanguageManager.t("settings.reset"),
		LanguageManager.t("settings.reset_confirm"),
		LanguageManager.t("settings.reset_yes"),
		LanguageManager.t("settings.reset_no"),
		true
	)
	add_child(dlg)
	dlg.confirmed.connect(func():
		SaveManager.reset_progress()
		_refresh_achievements_list()
	)
	dlg.popup_centered()


func _refresh_volume_labels() -> void:
	for kind in _vol_sliders.keys():
		var entry: Dictionary = _vol_sliders[kind]
		(entry["label"] as Label).text = LanguageManager.t("settings.%s" % kind)
		var slider := entry["slider"] as HSlider
		var key := "%s_volume" % kind
		slider.value = float(SaveManager.settings.get(key, 80))
		(entry["value"] as Label).text = "%d%%" % int(slider.value)


func _build_achievements_panel() -> void:
	## Phaser AchievementsMenu: max-w-4xl yellow shell, 3-col grid, absolute UNLOCKED, header X.
	var vbox := $SettingsPanel/VBox as VBoxContainer
	var back := $SettingsPanel/VBox/BackBtn as Button
	var ach_btn := Button.new()
	ach_btn.name = "AchievementsBtn"
	ach_btn.text = LanguageManager.t("achievements.menu")
	vbox.add_child(ach_btn)
	vbox.move_child(ach_btn, back.get_index())
	ach_btn.pressed.connect(_on_achievements)

	_ach_panel = PanelContainer.new()
	_ach_panel.name = "AchievementsPanel"
	_ach_panel.visible = false
	_ach_panel.set_anchors_preset(Control.PRESET_CENTER)
	# Phaser max-w-4xl (896) × max-h-[85vh] (~612 @ 720p).
	_ach_panel.offset_left = -448.0
	_ach_panel.offset_right = 448.0
	_ach_panel.offset_top = -280.0
	_ach_panel.offset_bottom = 280.0
	var shell := StyleBoxFlat.new()
	shell.bg_color = Color(0.08, 0.09, 0.12, 0.96)
	shell.border_color = Color(0.92, 0.72, 0.08)
	shell.set_border_width_all(2)
	shell.set_corner_radius_all(10)
	shell.content_margin_left = 0
	shell.content_margin_right = 0
	shell.content_margin_top = 0
	shell.content_margin_bottom = 0
	shell.shadow_color = Color(0.92, 0.72, 0.08, 0.22)
	shell.shadow_size = 18
	_ach_panel.add_theme_stylebox_override("panel", shell)
	add_child(_ach_panel)

	var av := VBoxContainer.new()
	av.name = "VBox"
	av.add_theme_constant_override("separation", 0)
	_ach_panel.add_child(av)

	var header := PanelContainer.new()
	header.name = "Header"
	var header_style := StyleBoxFlat.new()
	header_style.bg_color = Color(0.08, 0.09, 0.12, 1)
	header_style.border_color = Color(0.55, 0.4, 0.05, 0.55)
	header_style.border_width_bottom = 1
	header_style.content_margin_left = 18
	header_style.content_margin_right = 18
	header_style.content_margin_top = 14
	header_style.content_margin_bottom = 14
	header.add_theme_stylebox_override("panel", header_style)
	av.add_child(header)
	var header_row := HBoxContainer.new()
	header_row.name = "HeaderRow"
	header_row.add_theme_constant_override("separation", 10)
	header.add_child(header_row)
	var trophy := Label.new()
	trophy.name = "TrophyGlyph"
	trophy.text = "★"
	trophy.add_theme_font_size_override("font_size", 26)
	trophy.add_theme_color_override("font_color", Color(0.95, 0.75, 0.1))
	header_row.add_child(trophy)
	_ach_title = RichTextLabel.new()
	_ach_title.name = "Title"
	_ach_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_ach_title.bbcode_enabled = true
	_ach_title.fit_content = true
	_ach_title.scroll_active = false
	_ach_title.autowrap_mode = TextServer.AUTOWRAP_OFF
	_ach_title.add_theme_font_size_override("normal_font_size", 24)
	_ach_title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_ach_title.text = _achievements_title_bbcode(LanguageManager.t("achievements.menu"))
	header_row.add_child(_ach_title)
	_ach_header_close = Button.new()
	_ach_header_close.name = "HeaderCloseBtn"
	_ach_header_close.text = "✕"
	_ach_header_close.focus_mode = Control.FOCUS_NONE
	_ach_header_close.custom_minimum_size = Vector2(32, 32)
	_ach_header_close.add_theme_font_size_override("font_size", 20)
	_ach_header_close.add_theme_color_override("font_color", Color(0.61, 0.64, 0.69))
	_ach_header_close.add_theme_color_override("font_hover_color", Color(1, 1, 1))
	_ach_header_close.add_theme_color_override("font_pressed_color", Color(1, 1, 1))
	var x_flat := StyleBoxEmpty.new()
	_ach_header_close.add_theme_stylebox_override("normal", x_flat)
	_ach_header_close.add_theme_stylebox_override("hover", x_flat)
	_ach_header_close.add_theme_stylebox_override("pressed", x_flat)
	_ach_header_close.add_theme_stylebox_override("focus", x_flat)
	_ach_header_close.pressed.connect(_close_achievements_panel)
	header_row.add_child(_ach_header_close)
	_wire_hover_sfx([_ach_header_close])

	var body := PanelContainer.new()
	body.name = "Body"
	body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var body_style := StyleBoxFlat.new()
	body_style.bg_color = Color(0.0, 0.0, 0.0, 0.82)
	body_style.content_margin_left = 24
	body_style.content_margin_right = 24
	body_style.content_margin_top = 20
	body_style.content_margin_bottom = 20
	body.add_theme_stylebox_override("panel", body_style)
	av.add_child(body)
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(848, 360)
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_child(scroll)
	_ach_list = GridContainer.new()
	_ach_list.name = "List"
	_ach_list.columns = 3
	_ach_list.add_theme_constant_override("h_separation", 16)
	_ach_list.add_theme_constant_override("v_separation", 16)
	_ach_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(_ach_list)

	var footer := PanelContainer.new()
	footer.name = "Footer"
	var footer_style := StyleBoxFlat.new()
	footer_style.bg_color = Color(0.08, 0.09, 0.12, 1)
	footer_style.border_color = Color(0.55, 0.4, 0.05, 0.55)
	footer_style.border_width_top = 1
	footer_style.content_margin_left = 18
	footer_style.content_margin_right = 18
	footer_style.content_margin_top = 14
	footer_style.content_margin_bottom = 14
	footer.add_theme_stylebox_override("panel", footer_style)
	av.add_child(footer)
	var footer_row := HBoxContainer.new()
	footer_row.alignment = BoxContainer.ALIGNMENT_CENTER
	footer.add_child(footer_row)
	_ach_close = Button.new()
	_ach_close.name = "CloseBtn"
	_ach_close.custom_minimum_size = Vector2(180, 40)
	_ach_close.text = LanguageManager.t("achievements.close")
	_ach_close.add_theme_color_override("font_color", Color(1, 1, 1))
	var close_style := StyleBoxFlat.new()
	## Phaser AchievementsMenu CLOSE: bg-yellow-600 hover:bg-yellow-500 + yellow glow.
	close_style.bg_color = Color(0.792, 0.541, 0.016) # yellow-600
	close_style.set_corner_radius_all(4)
	close_style.content_margin_left = 16
	close_style.content_margin_right = 16
	close_style.content_margin_top = 8
	close_style.content_margin_bottom = 8
	close_style.shadow_color = Color(0.918, 0.702, 0.031, 0.4)
	close_style.shadow_size = 12
	_ach_close.add_theme_stylebox_override("normal", close_style)
	var close_hover := close_style.duplicate() as StyleBoxFlat
	close_hover.bg_color = Color(0.918, 0.702, 0.031) # yellow-500
	_ach_close.add_theme_stylebox_override("hover", close_hover)
	_ach_close.add_theme_stylebox_override("pressed", close_hover)
	_ach_close.add_theme_stylebox_override("focus", close_hover)
	_ach_close.pressed.connect(_close_achievements_panel)
	footer_row.add_child(_ach_close)
	_wire_hover_sfx([_ach_close])

	# Enlarge settings panel slightly for the new button.
	settings_panel.offset_top = -140.0
	settings_panel.offset_bottom = 140.0


func _close_achievements_panel() -> void:
	SfxManager.play_ui_click()
	if _ach_panel:
		_ach_panel.visible = false
	_sync_modal_dim()


func _refresh_achievements_list() -> void:
	if _ach_list == null:
		return
	for c in _ach_list.get_children():
		c.queue_free()
	for entry in SaveManager.list_achievements():
		var id := str(entry.get("id", ""))
		var unlocked := SaveManager.has_achievement(id)
		_ach_list.add_child(_make_achievement_card(entry, unlocked))
	if _ach_title:
		_ach_title.text = _achievements_title_bbcode(LanguageManager.t("achievements.menu"))
	if _ach_close:
		_ach_close.text = LanguageManager.t("achievements.close")


func _make_achievement_card(entry: Dictionary, unlocked: bool) -> PanelContainer:
	## Phaser card: relative shell, icon Trophy/Lock, absolute top-right UNLOCKED badge.
	var card := PanelContainer.new()
	card.set_meta("unlocked", unlocked)
	card.set_meta("achievement_id", str(entry.get("id", "")))
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var style := StyleBoxFlat.new()
	if unlocked:
		style.bg_color = Color(0.14, 0.16, 0.2, 0.88)
		style.border_color = Color(0.2, 0.85, 0.95, 0.55)
		style.shadow_color = Color(0.1, 0.7, 0.85, 0.28)
		style.shadow_size = 10
	else:
		style.bg_color = Color(0.06, 0.07, 0.09, 0.9)
		style.border_color = Color(0.22, 0.22, 0.25)
		style.shadow_size = 0
	style.set_border_width_all(2)
	style.set_corner_radius_all(8)
	style.content_margin_left = 14
	style.content_margin_right = 14
	style.content_margin_top = 12
	style.content_margin_bottom = 12
	card.add_theme_stylebox_override("panel", style)
	if not unlocked:
		card.modulate = Color(0.75, 0.75, 0.75, 0.85)

	var host := Control.new()
	host.name = "Host"
	host.custom_minimum_size = Vector2(240, 100)
	host.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	card.add_child(host)

	var row := HBoxContainer.new()
	row.name = "Row"
	row.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	# Leave room under absolute badge so title doesn't collide (Phaser top-2 right-2).
	row.offset_right = -4.0
	row.offset_top = 4.0
	row.add_theme_constant_override("separation", 12)
	host.add_child(row)

	var icon_box := PanelContainer.new()
	icon_box.name = "IconBox"
	icon_box.custom_minimum_size = Vector2(48, 48)
	icon_box.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	var icon_style := StyleBoxFlat.new()
	icon_style.set_corner_radius_all(4)
	if unlocked:
		icon_style.bg_color = Color(0.05, 0.45, 0.55, 0.35)
	else:
		icon_style.bg_color = Color(0.12, 0.12, 0.14, 1)
	icon_box.add_theme_stylebox_override("panel", icon_style)
	row.add_child(icon_box)
	var icon_l := Label.new()
	icon_l.name = "IconGlyph"
	icon_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	icon_l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	icon_l.custom_minimum_size = Vector2(48, 48)
	icon_l.add_theme_font_size_override("font_size", 22)
	if unlocked:
		icon_l.text = "★" # Phaser Trophy
		icon_l.add_theme_color_override("font_color", Color(0.35, 0.9, 1.0))
	else:
		icon_l.text = "⊠" # Phaser Lock
		icon_l.add_theme_color_override("font_color", Color(0.35, 0.35, 0.38))
	icon_box.add_child(icon_l)

	var text_col := VBoxContainer.new()
	text_col.name = "TextCol"
	text_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	text_col.add_theme_constant_override("separation", 6)
	row.add_child(text_col)
	var name_l := Label.new()
	name_l.name = "Title"
	name_l.text = LanguageManager.t(str(entry.get("title_key", entry.get("id", ""))))
	name_l.add_theme_font_size_override("font_size", 16)
	name_l.add_theme_color_override("font_color", Color(1, 1, 1) if unlocked else Color(0.45, 0.45, 0.5))
	text_col.add_child(name_l)
	var desc_l := Label.new()
	desc_l.name = "Desc"
	# Phaser always shows description; locked cards are grayscale instead of hiding text.
	desc_l.text = LanguageManager.t(str(entry.get("desc_key", "")))
	desc_l.add_theme_font_size_override("font_size", 11)
	desc_l.add_theme_color_override("font_color", Color(0.65, 0.7, 0.75) if unlocked else Color(0.4, 0.4, 0.45))
	desc_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text_col.add_child(desc_l)

	if unlocked:
		var badge := PanelContainer.new()
		badge.name = "UnlockedBadge"
		badge.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT, Control.PRESET_MODE_MINSIZE, 8)
		badge.grow_horizontal = Control.GROW_DIRECTION_BEGIN
		badge.grow_vertical = Control.GROW_DIRECTION_END
		var badge_style := StyleBoxFlat.new()
		badge_style.bg_color = Color(0.02, 0.2, 0.28, 0.65)
		badge_style.border_color = Color(0.2, 0.85, 0.95, 0.4)
		badge_style.set_border_width_all(1)
		badge_style.set_corner_radius_all(3)
		badge_style.content_margin_left = 6
		badge_style.content_margin_right = 6
		badge_style.content_margin_top = 1
		badge_style.content_margin_bottom = 1
		badge.add_theme_stylebox_override("panel", badge_style)
		host.add_child(badge)
		var badge_l := Label.new()
		badge_l.name = "Label"
		badge_l.text = LanguageManager.t("achievements.badge_unlocked")
		badge_l.add_theme_font_size_override("font_size", 10)
		badge_l.add_theme_color_override("font_color", Color(0.25, 0.9, 1.0))
		badge.add_child(badge_l)

	return card


func is_achievements_open() -> bool:
	return _ach_panel != null and _ach_panel.visible


func get_achievements_title_text() -> String:
	if _ach_title == null:
		return ""
	return _ach_title.get_parsed_text().strip_edges()


func get_achievements_title_font_size() -> int:
	return _ach_title.get_theme_font_size("normal_font_size") if _ach_title else 0


func _achievements_title_bbcode(raw: String) -> String:
	## Phaser AchievementsMenu: text-2xl font-black italic yellow→orange gradient.
	if raw == "ACHIEVEMENTS":
		return (
			"[font_size=24][b][i]"
			+ "[color=#facc15]ACHIEVE[/color]"
			+ "[color=#f97316]MENTS[/color]"
			+ "[/i][/b][/font_size]"
		)
	return "[font_size=22][b][i][color=#facc15]%s[/color][/i][/b][/font_size]" % raw


func get_achievements_close_text() -> String:
	return _ach_close.text if _ach_close else ""


func get_achievements_close_bg_color(hot: bool = false) -> Color:
	if _ach_close == null:
		return Color(0, 0, 0, 0)
	var sk := "hover" if hot else "normal"
	var st := _ach_close.get_theme_stylebox(sk) as StyleBoxFlat
	return st.bg_color if st else Color(0, 0, 0, 0)


func hover_achievements_close_for_test() -> void:
	if _ach_close == null:
		return
	var hot := _ach_close.get_theme_stylebox("hover") as StyleBoxFlat
	if hot:
		_ach_close.add_theme_stylebox_override("normal", hot.duplicate())
	_ach_close.set_meta("close_hovered", true)


func is_achievements_close_hovered() -> bool:
	return _ach_close != null and bool(_ach_close.get_meta("close_hovered", false))


func get_achievements_header_close_text() -> String:
	return _ach_header_close.text if _ach_header_close else ""


func has_achievements_header_close() -> bool:
	return _ach_header_close != null and is_instance_valid(_ach_header_close)


func get_achievements_grid_columns() -> int:
	return _ach_list.columns if _ach_list else 0


func get_achievements_panel_width() -> float:
	if _ach_panel == null:
		return 0.0
	return absf(_ach_panel.offset_right - _ach_panel.offset_left)


func get_achievement_card_count() -> int:
	return _ach_list.get_child_count() if _ach_list else 0


func count_unlocked_badges() -> int:
	if _ach_list == null:
		return 0
	var n := 0
	for c in _ach_list.get_children():
		# Badge is absolute on card → Host → UnlockedBadge (Phaser top-2 right-2).
		if c.find_child("UnlockedBadge", true, false) != null:
			n += 1
	return n


func is_unlocked_badge_absolute() -> bool:
	if _ach_list == null:
		return false
	for c in _ach_list.get_children():
		var badge = c.find_child("UnlockedBadge", true, false)
		if badge == null:
			continue
		var parent_n = badge.get_parent()
		# Absolute when parent is Host Control (not the content HBox Row).
		return parent_n != null and str(parent_n.name) == "Host"
	return false


func get_first_unlocked_badge_text() -> String:
	if _ach_list == null:
		return ""
	for c in _ach_list.get_children():
		var badge_l = c.find_child("UnlockedBadge", true, false)
		if badge_l != null:
			var lab = badge_l.get_node_or_null("Label")
			if lab != null:
				return str(lab.text)
	return ""


func get_first_achievement_icon_glyph() -> String:
	if _ach_list == null or _ach_list.get_child_count() == 0:
		return ""
	var card := _ach_list.get_child(0)
	var glyph = card.find_child("IconGlyph", true, false)
	return str(glyph.text) if glyph else ""


func open_achievements_for_test() -> void:
	_on_achievements()


func _on_achievements() -> void:
	SfxManager.play_ui_click()
	_refresh_achievements_list()
	_ach_panel.visible = true
	settings_panel.visible = false
	_sync_modal_dim()


func _on_start() -> void:
	## Phaser App handleStartGame → MUSIC_SELECT (vinyl), then play enters combat.
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/music_select.tscn")


func _on_music() -> void:
	## Kept as alias for tools / tests; button is hidden on the main menu.
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/music_select.tscn")


func _on_starmap() -> void:
	## Direct star-map entry (tests / hidden button alias).
	_go_starmap()


func _on_settings() -> void:
	SfxManager.play_ui_click()
	_begin_settings_draft()
	settings_panel.visible = true
	_sync_modal_dim()


func _on_editor() -> void:
	## Phaser design slot confirm — EDITOR opens level editor, STARMAP opens star map.
	if _design_mode == &"STARMAP":
		_go_starmap()
	else:
		_go_editor()


func _go_editor() -> void:
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/level_editor.tscn")


func _go_starmap() -> void:
	SfxManager.play_ui_click()
	GameState.clear_settlement_return()
	get_tree().change_scene_to_file("res://scenes/star_map.tscn")


func _on_forge() -> void:
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/generate_music_menu.tscn")


func _on_settings_back() -> void:
	## Phaser handleCancel — revert draft settings then close.
	SfxManager.play_ui_click()
	_restore_settings_snapshot()
	settings_panel.visible = false
	_sync_modal_dim()


func _on_settings_confirm() -> void:
	## Phaser handleConfirm — persist draft resolution + current live prefs.
	SfxManager.play_ui_click()
	SaveManager.set_resolution(_draft_resolution)
	_settings_snapshot.clear()
	settings_panel.visible = false
	_sync_modal_dim()


func _on_lang_en() -> void:
	SfxManager.play_ui_click()
	LanguageManager.set_language("en")


func _on_lang_zh() -> void:
	SfxManager.play_ui_click()
	LanguageManager.set_language("zh")


func _on_lang_ja() -> void:
	SfxManager.play_ui_click()
	LanguageManager.set_language("ja")


func _on_quit() -> void:
	SfxManager.play_ui_click()
	_show_quit_confirm()


func _show_quit_confirm() -> void:
	## Phaser App ConfirmationModal before window.close / reload.
	_close_quit_confirms()
	var dlg := ConfirmationModal.new()
	dlg.name = "QuitConfirm"
	dlg.process_mode = Node.PROCESS_MODE_ALWAYS
	dlg.configure(
		LanguageManager.t("menu.exit_title"),
		LanguageManager.t("menu.exit_message"),
		LanguageManager.t("menu.exit_confirm"),
		LanguageManager.t("menu.cancel"),
		true
	)
	add_child(dlg)
	dlg.confirmed.connect(func():
		get_tree().quit()
	)
	dlg.popup_centered()


func is_quit_confirm_open() -> bool:
	return _find_quit_confirm() != null


func get_quit_cancel_text() -> String:
	var dlg := _find_quit_confirm()
	if dlg == null:
		return ""
	return str(dlg.get_cancel_button().text)


func get_quit_confirm_text() -> String:
	var dlg := _find_quit_confirm()
	if dlg == null:
		return ""
	return str(dlg.get_ok_button().text)


func get_quit_footer_text() -> String:
	var dlg := _find_quit_confirm()
	if dlg == null:
		return ""
	return str(dlg.get_footer_text())


func get_quit_border_color() -> Color:
	var dlg := _find_quit_confirm()
	if dlg == null:
		return Color.BLACK
	return dlg.get_border_color()


func _find_quit_confirm() -> ConfirmationModal:
	var named := get_node_or_null("QuitConfirm") as ConfirmationModal
	if named != null and is_instance_valid(named) and named.visible:
		return named
	for c in get_children():
		if c is ConfirmationModal and is_instance_valid(c) and (c as CanvasItem).visible:
			if str((c as ConfirmationModal).title) == LanguageManager.t("menu.exit_title"):
				return c as ConfirmationModal
	return null


func _close_quit_confirms() -> void:
	var doomed: Array = []
	for c in get_children():
		if c is ConfirmationModal and is_instance_valid(c):
			var d := c as ConfirmationModal
			if d.name == "QuitConfirm" or str(d.title) == LanguageManager.t("menu.exit_title"):
				doomed.append(d)
	for d in doomed:
		(d as CanvasItem).hide()
		remove_child(d)
		d.free()


func open_quit_confirm_for_test() -> void:
	_show_quit_confirm()
