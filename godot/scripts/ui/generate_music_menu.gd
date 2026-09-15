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
const _ProcMusic = preload("res://scripts/audio/procedural_music.gd")


func _ready() -> void:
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


func _refresh_labels() -> void:
	title.text = LanguageManager.t("forge.title")
	body.text = LanguageManager.t("forge.body")
	gen_btn.text = LanguageManager.t("forge.generate")
	back_btn.text = LanguageManager.t("menu.back")
	($Panel/VBox/DurRow/DurLabel as Label).text = LanguageManager.t("forge.duration")
	($Panel/VBox/BpmRow/BpmLabel as Label).text = LanguageManager.t("forge.bpm")
	if not _busy:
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
	status.text = LanguageManager.t("forge.working")
	await get_tree().process_frame
	var dur := float(dur_spin.value)
	var bpm := float(bpm_spin.value)
	var bytes: PackedByteArray = _ProcMusic.generate_wav_bytes(dur, bpm, 22050)
	if bytes.is_empty():
		status.text = LanguageManager.t("forge.fail")
		_busy = false
		gen_btn.disabled = false
		return
	var title_s := "FORGE %dbpm %ds" % [int(bpm), int(dur)]
	var entry: Dictionary = MusicController.import_wav_bytes(bytes, title_s, bpm)
	_busy = false
	gen_btn.disabled = false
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
