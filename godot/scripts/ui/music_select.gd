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
var _status_pulse := 0.0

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
	title.text = LanguageManager.t("music.select")
	if system_lbl:
		system_lbl.text = LanguageManager.t("music.system")
	back_btn.text = LanguageManager.t("menu.back")
	import_btn.text = LanguageManager.t("music.import")
	play_btn.text = LanguageManager.t("music.play")
	delete_btn.text = LanguageManager.t("music.delete")
	prev_btn.text = "<"
	next_btn.text = ">"
	_refresh_hint()
	file_dialog.file_mode = FileDialog.FILE_MODE_OPEN_FILE
	file_dialog.access = FileDialog.ACCESS_FILESYSTEM
	file_dialog.filters = PackedStringArray(["*.wav ; WAV", "*.mp3 ; MP3", "*.ogg ; OGG"])
	file_dialog.title = LanguageManager.t("music.import")
	for b in [back_btn, import_btn, prev_btn, next_btn, play_btn, delete_btn]:
		b.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_vinyl = VinylDisc.new()
	_vinyl.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	vinyl_host.add_child(_vinyl)
	_reload()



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
	if _tracks.is_empty():
		card_title.text = "—"
		card_meta.text = ""
		card_status.text = ""
		card_score.text = ""
		play_btn.disabled = true
		delete_btn.visible = false
		_refresh_hint()
		if _vinyl:
			_vinyl.set_spinning(false)
			_vinyl.visible = false
		return
	play_btn.disabled = false
	if _vinyl:
		_vinyl.visible = true
		_vinyl.set_spinning(true)
		_vinyl.set_accent(_ACCENTS[_index % _ACCENTS.size()])
	var t: Dictionary = _tracks[_index]
	var id := str(t.get("id", ""))
	card_title.text = str(t.get("title", id))
	var kind := str(t.get("type", "builtin"))
	var kind_label := LanguageManager.t("music.imported") if kind == "import" else LanguageManager.t("music.builtin")
	card_meta.text = "%s  ·  BPM %d  ·  %d / %d" % [kind_label, int(t.get("bpm", 120)), _index + 1, _tracks.size()]
	var sc: Dictionary = SaveManager.get_track_score(id)
	var hs := int(sc.get("high_score", 0))
	var surv := float(sc.get("max_survival", 0.0))
	var stars := int(sc.get("stars", 0))
	var cleared := bool(sc.get("cleared", false))
	# Phaser MusicSelectMenu: CLEAR! vs FAILED badge.
	if cleared:
		card_status.text = LanguageManager.t("music.clear")
		card_status.add_theme_color_override("font_color", _CLEAR_COLOR)
		card_status.modulate = Color(1, 1, 1, 1)
		_status_pulse = 0.0
	else:
		card_status.text = LanguageManager.t("music.failed")
		card_status.add_theme_color_override("font_color", _FAILED_COLOR)
		card_status.modulate = Color(1, 1, 1, 1)
	if stars <= 0 and surv > 0.0:
		var cfg := SaveManager.get_merged_level_config(id)
		stars = LevelStars.count_for_survival(surv, cfg.get("star_thresholds", {}))
	var star_txt := LevelStars.glyphs(stars) if stars > 0 or hs > 0 else ""
	if hs > 0 or surv > 0.0:
		card_score.text = "%s  %s %d · %s %.0fs" % [star_txt, LanguageManager.t("music.high_score"), hs, LanguageManager.t("music.max_survival"), surv]
	else:
		card_score.text = LanguageManager.t("music.no_score")
	delete_btn.visible = (kind == "import")
	_refresh_hint()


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
	var dlg := ConfirmationDialog.new()
	dlg.title = LanguageManager.t("music.confirm_delete")
	dlg.dialog_text = LanguageManager.t("music.confirm_delete_msg")
	dlg.ok_button_text = LanguageManager.t("music.delete")
	dlg.cancel_button_text = LanguageManager.t("settings.cancel")
	add_child(dlg)
	dlg.confirmed.connect(func():
		SfxManager.play_ui_click()
		dlg.queue_free()
		_confirm_delete_current()
	)
	dlg.canceled.connect(dlg.queue_free)
	dlg.close_requested.connect(dlg.queue_free)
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
		if c is ConfirmationDialog and is_instance_valid(c) and (c as Window).visible:
			if str((c as ConfirmationDialog).title) == want:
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
		if c is ConfirmationDialog and is_instance_valid(c) and (c as Window).visible:
			if str((c as ConfirmationDialog).title) == want:
				(c as ConfirmationDialog).hide()
				c.queue_free()
				_confirm_delete_current()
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
