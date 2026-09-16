extends Control
## Procedural audio forge (Phaser GenerateMusicMenu).


@onready var title: Label = $Panel/VBox/Title
@onready var body: Label = $Panel/VBox/Body
@onready var status: Label = $Panel/VBox/Status
@onready var gen_btn: Button = $Panel/VBox/GenBtn
@onready var back_btn: Button = $Panel/VBox/BackBtn
@onready var dur_spin: SpinBox = $Panel/VBox/DurRow/DurSpin
@onready var bpm_spin: SpinBox = $Panel/VBox/BpmRow/BpmSpin

var _busy := false
var _nav_label: Label
const _ProcMusic = preload("res://scripts/audio/procedural_music.gd")


func _ready() -> void:
	_relocate_return_btn()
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
	back_btn.offset_right = 160.0
	back_btn.offset_bottom = 48.0
	back_btn.focus_mode = Control.FOCUS_ALL


func _ensure_nav_label() -> void:
	if _nav_label != null:
		return
	_nav_label = Label.new()
	_nav_label.name = "NavHint"
	_nav_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_nav_label.add_theme_font_size_override("font_size", 11)
	_nav_label.add_theme_color_override("font_color", Color(0.15, 0.55, 0.6))
	var vbox := $Panel/VBox as VBoxContainer
	vbox.add_child(_nav_label)
	# Keep under status (OUTPUT FORMAT).
	var status_i := status.get_index()
	vbox.move_child(_nav_label, status_i + 1)


func _refresh_labels() -> void:
	title.text = LanguageManager.t("forge.title")
	body.text = LanguageManager.t("forge.body")
	back_btn.text = LanguageManager.t("forge.return")
	($Panel/VBox/DurRow/DurLabel as Label).text = LanguageManager.t("forge.duration")
	($Panel/VBox/BpmRow/BpmLabel as Label).text = LanguageManager.t("forge.bpm")
	if _busy:
		gen_btn.text = LanguageManager.t("forge.working")
	else:
		gen_btn.text = LanguageManager.t("forge.generate")
	if not _busy:
		status.text = LanguageManager.t("forge.hint")
	if _nav_label:
		_nav_label.text = LanguageManager.t("forge.nav")


func get_return_text() -> String:
	return back_btn.text if back_btn else ""


func get_generate_text() -> String:
	return gen_btn.text if gen_btn else ""


func get_hint_text() -> String:
	return status.text if status else ""


func get_nav_text() -> String:
	return _nav_label.text if _nav_label else ""


func get_body_text() -> String:
	return body.text if body else ""


func set_busy_chrome_for_test(busy: bool) -> void:
	_busy = busy
	gen_btn.disabled = busy
	if busy:
		gen_btn.text = LanguageManager.t("forge.working")
		status.text = LanguageManager.t("forge.working")
	else:
		gen_btn.text = LanguageManager.t("forge.generate")
		status.text = LanguageManager.t("forge.hint")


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
	gen_btn.text = LanguageManager.t("forge.working")
	status.text = LanguageManager.t("forge.working")
	await get_tree().process_frame
	var dur := float(dur_spin.value)
	var bpm := float(bpm_spin.value)
	var bytes: PackedByteArray = _ProcMusic.generate_wav_bytes(dur, bpm, 22050)
	if bytes.is_empty():
		status.text = LanguageManager.t("forge.fail")
		_busy = false
		gen_btn.disabled = false
		gen_btn.text = LanguageManager.t("forge.generate")
		return
	var title_s := "FORGE %dbpm %ds" % [int(bpm), int(dur)]
	var entry: Dictionary = MusicController.import_wav_bytes(bytes, title_s, bpm)
	_busy = false
	gen_btn.disabled = false
	gen_btn.text = LanguageManager.t("forge.generate")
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
