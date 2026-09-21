extends Control
## Procedural audio forge (Phaser GenerateMusicMenu).


@onready var panel: PanelContainer = $Panel
@onready var title: Label = $Panel/VBox/Title
@onready var body: Label = $Panel/VBox/Body
@onready var status: Label = $Panel/VBox/Status
@onready var gen_btn: Button = $Panel/VBox/GenBtn
@onready var back_btn: Button = $Panel/VBox/BackBtn
@onready var dur_spin: SpinBox = $Panel/VBox/DurRow/DurSpin
@onready var bpm_spin: SpinBox = $Panel/VBox/BpmRow/BpmSpin

var _busy := false
var _nav_label: Label
var _title_rich: RichTextLabel
var _icon: Label
var _pulse := 0.0
var _gen_glyph: Label
var _gen_caption: Label
var _gen_spin := 0.0
const _ProcMusic = preload("res://scripts/audio/procedural_music.gd")


func _ready() -> void:
	_relocate_return_btn()
	_setup_visual_chrome()
	_ensure_gen_cta_content()
	_ensure_nav_label()
	_refresh_labels()
	LanguageManager.language_changed.connect(func(_l): _refresh_labels())
	dur_spin.min_value = 8.0
	dur_spin.max_value = 60.0
	dur_spin.value = 30.0
	dur_spin.step = 1.0
	bpm_spin.min_value = 90.0
	bpm_spin.max_value = 160.0
	bpm_spin.value = 120.0
	bpm_spin.step = 1.0
	gen_btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	back_btn.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	set_process(true)


func _setup_visual_chrome() -> void:
	## Phaser: cyan glow panel, gradient title, music icon, divider, cyan CTA.
	panel.offset_left = -380.0
	panel.offset_right = 380.0
	panel.offset_top = -260.0
	panel.offset_bottom = 260.0

	var shell := StyleBoxFlat.new()
	shell.bg_color = Color(0.06, 0.08, 0.11, 0.98)
	shell.border_color = Color(0.15, 0.85, 0.95)
	shell.set_border_width_all(2)
	shell.set_corner_radius_all(12)
	shell.content_margin_left = 28
	shell.content_margin_right = 28
	shell.content_margin_top = 20
	shell.content_margin_bottom = 24
	shell.shadow_color = Color(0.05, 0.72, 0.85, 0.42)
	shell.shadow_size = 28
	panel.add_theme_stylebox_override("panel", shell)

	var vbox := $Panel/VBox as VBoxContainer
	vbox.add_theme_constant_override("separation", 14)

	_icon = Label.new()
	_icon.name = "ForgeIcon"
	_icon.text = "♫"
	_icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_icon.add_theme_font_size_override("font_size", 52)
	_icon.add_theme_color_override("font_color", Color(0.35, 0.92, 0.98))
	vbox.add_child(_icon)
	vbox.move_child(_icon, 0)

	title.visible = false
	_title_rich = RichTextLabel.new()
	_title_rich.name = "TitleRich"
	_title_rich.bbcode_enabled = true
	_title_rich.fit_content = true
	_title_rich.scroll_active = false
	_title_rich.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_title_rich.add_theme_font_size_override("normal_font_size", 36)
	_title_rich.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var title_i := title.get_index()
	vbox.add_child(_title_rich)
	vbox.move_child(_title_rich, title_i)

	var divider := ColorRect.new()
	divider.name = "Divider"
	divider.custom_minimum_size = Vector2(0, 2)
	divider.color = Color(0.12, 0.45, 0.52, 0.55)
	divider.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var body_i := body.get_index()
	vbox.add_child(divider)
	vbox.move_child(divider, body_i)

	body.add_theme_color_override("font_color", Color(0.55, 0.62, 0.72))

	var back_style := StyleBoxFlat.new()
	back_style.bg_color = Color(0.02, 0.04, 0.06, 0.65)
	back_style.border_color = Color(0.15, 0.85, 0.95, 0.35)
	back_style.set_border_width_all(1)
	back_style.set_corner_radius_all(6)
	back_style.content_margin_left = 10
	back_style.content_margin_right = 12
	back_style.content_margin_top = 6
	back_style.content_margin_bottom = 6
	back_btn.add_theme_stylebox_override("normal", back_style)
	back_btn.add_theme_stylebox_override("hover", back_style)
	back_btn.add_theme_stylebox_override("focus", back_style)
	back_btn.add_theme_color_override("font_color", Color(0.2, 0.88, 0.95))
	back_btn.add_theme_color_override("font_hover_color", Color(1.0, 1.0, 1.0))

	_style_gen_button(false)

	status.add_theme_color_override("font_color", Color(0.12, 0.42, 0.48))


func _style_gen_button(disabled: bool) -> void:
	_ensure_gen_cta_content()
	var base := StyleBoxFlat.new()
	base.bg_color = Color(0.04, 0.48, 0.58) if not disabled else Color(0.08, 0.18, 0.22)
	base.border_color = Color(0.25, 0.92, 1.0, 0.55)
	base.set_border_width_all(1)
	base.set_corner_radius_all(8)
	base.content_margin_top = 14
	base.content_margin_bottom = 14
	base.content_margin_left = 16
	base.content_margin_right = 16
	base.shadow_color = Color(0.08, 0.72, 0.85, 0.38 if not disabled else 0.1)
	base.shadow_size = 16
	var hover := base.duplicate() as StyleBoxFlat
	hover.bg_color = Color(0.08, 0.58, 0.68)
	gen_btn.add_theme_stylebox_override("normal", base)
	gen_btn.add_theme_stylebox_override("hover", hover)
	gen_btn.add_theme_stylebox_override("disabled", base)
	gen_btn.add_theme_stylebox_override("focus", hover)
	gen_btn.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0))
	gen_btn.add_theme_font_size_override("font_size", 14)
	_refresh_gen_cta_labels()


func _ensure_gen_cta_content() -> void:
	## Phaser GenerateMusicMenu CTA: Download idle / Loader2 busy + caption (gap-3).
	if gen_btn == null or gen_btn.has_meta("gen_cta_ready"):
		return
	gen_btn.text = ""
	gen_btn.clip_text = false
	var margin := MarginContainer.new()
	margin.name = "GenMargin"
	margin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 8)
	margin.add_theme_constant_override("margin_right", 8)
	var host := HBoxContainer.new()
	host.name = "GenHost"
	host.mouse_filter = Control.MOUSE_FILTER_IGNORE
	host.alignment = BoxContainer.ALIGNMENT_CENTER
	host.add_theme_constant_override("separation", 12) # gap-3
	host.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	host.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_gen_glyph = Label.new()
	_gen_glyph.name = "GenGlyph"
	_gen_glyph.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_gen_glyph.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_gen_glyph.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_gen_glyph.add_theme_font_size_override("font_size", 22)
	_gen_glyph.add_theme_color_override("font_color", Color.WHITE)
	_gen_glyph.pivot_offset = Vector2(11, 11)
	host.add_child(_gen_glyph)
	_gen_caption = Label.new()
	_gen_caption.name = "GenCaption"
	_gen_caption.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_gen_caption.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_gen_caption.add_theme_font_size_override("font_size", 14)
	_gen_caption.add_theme_color_override("font_color", Color.WHITE)
	host.add_child(_gen_caption)
	margin.add_child(host)
	gen_btn.add_child(margin)
	gen_btn.set_meta("gen_cta_ready", true)


func _refresh_gen_cta_labels() -> void:
	_ensure_gen_cta_content()
	gen_btn.text = ""
	if _gen_caption:
		_gen_caption.text = LanguageManager.t("forge.working" if _busy else "forge.generate")
	if _gen_glyph:
		if _busy:
			_gen_glyph.text = "↻" # lucide Loader2
		else:
			_gen_glyph.text = "⬇" # lucide Download
			_gen_glyph.rotation = 0.0


func _title_bbcode(raw: String) -> String:
	## Phaser GenerateMusicMenu: text-4xl font-black italic cyan-400 → magenta-500.
	if raw == "PROCEDURAL AUDIO FORGE":
		return (
			"[center][font_size=36][b][i]"
			+ "[color=#22d3ee]PROCEDURAL[/color]"
			+ "[color=#d946ef] AUDIO FORGE[/color]"
			+ "[/i][/b][/font_size][/center]"
		)
	return "[center][font_size=32][b][i][color=#22d3ee]%s[/color][/i][/b][/font_size][/center]" % raw


func _relocate_return_btn() -> void:
	## Phaser GenerateMusicMenu: [ RETURN ] sits top-left on the overlay.
	if back_btn == null:
		return
	var parent := back_btn.get_parent()
	if parent:
		parent.remove_child(back_btn)
	add_child(back_btn)
	back_btn.set_anchors_preset(Control.PRESET_TOP_LEFT)
	back_btn.offset_left = 18.0
	back_btn.offset_top = 16.0
	back_btn.offset_right = 200.0
	back_btn.offset_bottom = 48.0
	back_btn.focus_mode = Control.FOCUS_ALL


func _ensure_nav_label() -> void:
	if _nav_label != null:
		return
	_nav_label = Label.new()
	_nav_label.name = "NavHint"
	_nav_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_nav_label.add_theme_font_size_override("font_size", 11)
	_nav_label.add_theme_color_override("font_color", Color(0.12, 0.42, 0.48))
	var vbox := $Panel/VBox as VBoxContainer
	vbox.add_child(_nav_label)
	var status_i := status.get_index()
	vbox.move_child(_nav_label, status_i + 1)


func _refresh_labels() -> void:
	var title_txt := LanguageManager.t("forge.title")
	if _title_rich:
		_title_rich.text = _title_bbcode(title_txt)
	else:
		title.text = title_txt
	body.text = LanguageManager.t("forge.body")
	# Phaser ArrowLeft + [ RETURN ].
	back_btn.text = "←  %s" % LanguageManager.t("forge.return")
	($Panel/VBox/DurRow/DurLabel as Label).text = LanguageManager.t("forge.duration")
	($Panel/VBox/BpmRow/BpmLabel as Label).text = LanguageManager.t("forge.bpm")
	_refresh_gen_cta_labels()
	if not _busy:
		status.text = LanguageManager.t("forge.hint")
	if _nav_label:
		_nav_label.text = LanguageManager.t("forge.nav")
	_style_gen_button(_busy)


func get_return_text() -> String:
	return back_btn.text if back_btn else ""


func get_generate_text() -> String:
	if _gen_caption and _gen_glyph:
		return "%s  %s" % [_gen_glyph.text, _gen_caption.text]
	if _gen_caption:
		return _gen_caption.text
	return gen_btn.text if gen_btn else ""


func get_generate_glyph() -> String:
	return _gen_glyph.text if _gen_glyph else ""


func has_generate_download_glyph() -> bool:
	return get_generate_glyph() == "⬇"


func has_generate_loader_glyph() -> bool:
	return get_generate_glyph() == "↻"


func has_return_arrow_glyph() -> bool:
	return back_btn != null and back_btn.text.find("←") >= 0


func get_hint_text() -> String:
	return status.text if status else ""


func get_nav_text() -> String:
	return _nav_label.text if _nav_label else ""


func get_body_text() -> String:
	return body.text if body else ""


func get_title_display() -> String:
	if _title_rich:
		return _title_rich.get_parsed_text()
	return title.text if title else ""


func get_title_font_size() -> int:
	return _title_rich.get_theme_font_size("normal_font_size") if _title_rich else 0


func get_panel_border_color() -> Color:
	var st := panel.get_theme_stylebox("panel") if panel else null
	if st is StyleBoxFlat:
		return (st as StyleBoxFlat).border_color
	return Color.BLACK


func set_busy_chrome_for_test(busy: bool) -> void:
	_busy = busy
	gen_btn.disabled = busy
	_refresh_gen_cta_labels()
	if busy:
		status.text = LanguageManager.t("forge.working")
	else:
		status.text = LanguageManager.t("forge.hint")
	_style_gen_button(busy)


func _process(delta: float) -> void:
	if _icon != null:
		_pulse += delta * 3.2
		var a := 0.72 + 0.28 * sin(_pulse)
		_icon.modulate = Color(0.35, 0.92, 0.98, a)
	# Phaser Loader2 animate-spin while synthesizing.
	if _busy and _gen_glyph != null:
		_gen_spin = fmod(_gen_spin + delta * 6.0, TAU)
		_gen_glyph.pivot_offset = _gen_glyph.size * 0.5
		_gen_glyph.rotation = _gen_spin
	elif _gen_glyph != null:
		_gen_glyph.rotation = 0.0


func _on_back() -> void:
	if _busy:
		return
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")


func _on_generate() -> void:
	if _busy:
		return
	SfxManager.play_ui_click()
	_busy = true
	gen_btn.disabled = true
	_refresh_gen_cta_labels()
	status.text = LanguageManager.t("forge.working")
	_style_gen_button(true)
	await get_tree().process_frame
	var dur := float(dur_spin.value)
	var bpm := float(bpm_spin.value)
	var bytes: PackedByteArray = _ProcMusic.generate_wav_bytes(dur, bpm, 22050)
	if bytes.is_empty():
		status.text = LanguageManager.t("forge.fail")
		_busy = false
		gen_btn.disabled = false
		_refresh_gen_cta_labels()
		_style_gen_button(false)
		return
	var title_s := "FORGE %dbpm %ds" % [int(bpm), int(dur)]
	var entry: Dictionary = MusicController.import_wav_bytes(bytes, title_s, bpm)
	_busy = false
	gen_btn.disabled = false
	_refresh_gen_cta_labels()
	_style_gen_button(false)
	if entry.is_empty():
		status.text = LanguageManager.t("forge.fail")
		return
	SfxManager.play_power_up()
	status.text = LanguageManager.t("forge.done") % [str(entry.get("title", "")), str(entry.get("id", ""))]


func is_busy() -> bool:
	return _busy


func generate_for_test(duration_sec: float = 8.0, bpm: float = 120.0) -> Dictionary:
	## Smoke / tooling hook — skips UI busy lock visuals.
	var bytes: PackedByteArray = _ProcMusic.generate_wav_bytes(duration_sec, bpm, 22050)
	if bytes.is_empty():
		return {}
	return MusicController.import_wav_bytes(bytes, "FORGE_TEST", bpm)
