extends Control

@onready var start_btn: Button = $Center/VBox/StartBtn
@onready var music_btn: Button = $Center/VBox/MusicBtn
@onready var starmap_btn: Button = $Center/VBox/StarMapBtn
@onready var settings_btn: Button = $Center/VBox/SettingsBtn
@onready var quit_btn: Button = $Center/VBox/QuitBtn
@onready var settings_panel: PanelContainer = $SettingsPanel
@onready var title: Label = $Center/VBox/Title

var _ach_panel: PanelContainer
var _ach_list: VBoxContainer
var _ach_title: Label
var _vol_sliders: Dictionary = {}
var _lang_label: Label


func _ready() -> void:
	_refresh()
	LanguageManager.language_changed.connect(func(_l): _refresh())
	settings_panel.visible = false
	_build_volume_controls()
	_build_achievements_panel()
	var tw := create_tween().set_loops()
	tw.tween_property(title, "modulate", Color(0.55, 1, 1), 1.1)
	tw.tween_property(title, "modulate", Color(1, 1, 1), 1.1)


func _refresh() -> void:
	start_btn.text = LanguageManager.t("menu.start")
	music_btn.text = LanguageManager.t("menu.music")
	starmap_btn.text = LanguageManager.t("menu.starmap")
	settings_btn.text = LanguageManager.t("menu.settings")
	quit_btn.text = LanguageManager.t("menu.quit")
	($SettingsPanel/VBox/BackBtn as Button).text = LanguageManager.t("menu.back")
	if _lang_label:
		_lang_label.text = LanguageManager.t("settings.language")
	else:
		($SettingsPanel/VBox/Label as Label).text = LanguageManager.t("settings.language")
	var ach_btn := get_node_or_null("SettingsPanel/VBox/AchievementsBtn") as Button
	if ach_btn:
		ach_btn.text = LanguageManager.t("achievements.menu")
	var reset_btn := get_node_or_null("SettingsPanel/VBox/ResetBtn") as Button
	if reset_btn:
		reset_btn.text = LanguageManager.t("settings.reset")
	_refresh_volume_labels()
	_refresh_achievements_list()


func _build_volume_controls() -> void:
	var vbox := $SettingsPanel/VBox as VBoxContainer
	var lang_row := $SettingsPanel/VBox/LangRow as HBoxContainer
	_lang_label = $SettingsPanel/VBox/Label as Label
	_lang_label.text = LanguageManager.t("settings.language")

	for kind in ["master", "bgm", "sfx"]:
		var row := HBoxContainer.new()
		row.name = "VolRow_%s" % kind
		row.add_theme_constant_override("separation", 8)
		var lab := Label.new()
		lab.name = "Label"
		lab.custom_minimum_size = Vector2(72, 0)
		lab.text = LanguageManager.t("settings.%s" % kind)
		row.add_child(lab)
		var slider := HSlider.new()
		slider.name = "Slider"
		slider.min_value = 0.0
		slider.max_value = 100.0
		slider.step = 1.0
		slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		slider.custom_minimum_size = Vector2(160, 0)
		var key := "%s_volume" % kind
		slider.value = float(SaveManager.settings.get(key, 80))
		slider.value_changed.connect(func(v: float):
			SaveManager.set_volume(kind, v)
			_refresh_volume_labels()
		)
		row.add_child(slider)
		var val := Label.new()
		val.name = "Value"
		val.custom_minimum_size = Vector2(36, 0)
		val.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		val.text = str(int(slider.value))
		row.add_child(val)
		vbox.add_child(row)
		vbox.move_child(row, lang_row.get_index() + 1)
		_vol_sliders[kind] = {"slider": slider, "label": lab, "value": val}

	var reset_btn := Button.new()
	reset_btn.name = "ResetBtn"
	reset_btn.text = LanguageManager.t("settings.reset")
	reset_btn.pressed.connect(_on_reset_pressed)
	vbox.add_child(reset_btn)
	var back := $SettingsPanel/VBox/BackBtn as Button
	vbox.move_child(reset_btn, back.get_index())
	settings_panel.offset_top = -230.0
	settings_panel.offset_bottom = 230.0


func _on_reset_pressed() -> void:
	SfxManager.play_ui_click()
	var dlg := ConfirmationDialog.new()
	dlg.title = LanguageManager.t("settings.reset")
	dlg.dialog_text = LanguageManager.t("settings.reset_confirm")
	dlg.ok_button_text = LanguageManager.t("settings.reset_yes")
	dlg.cancel_button_text = LanguageManager.t("settings.reset_no")
	add_child(dlg)
	dlg.confirmed.connect(func():
		SaveManager.reset_progress()
		_refresh_achievements_list()
		dlg.queue_free()
	)
	dlg.canceled.connect(dlg.queue_free)
	dlg.close_requested.connect(dlg.queue_free)
	dlg.popup_centered()


func _refresh_volume_labels() -> void:
	for kind in _vol_sliders.keys():
		var entry: Dictionary = _vol_sliders[kind]
		(entry["label"] as Label).text = LanguageManager.t("settings.%s" % kind)
		var slider := entry["slider"] as HSlider
		var key := "%s_volume" % kind
		slider.value = float(SaveManager.settings.get(key, 80))
		(entry["value"] as Label).text = str(int(slider.value))


func _build_achievements_panel() -> void:
	# Inject Achievements button into existing settings VBox (before Back).
	var vbox := $SettingsPanel/VBox as VBoxContainer
	var back := $SettingsPanel/VBox/BackBtn as Button
	var ach_btn := Button.new()
	ach_btn.name = "AchievementsBtn"
	ach_btn.text = LanguageManager.t("achievements.menu")
	vbox.add_child(ach_btn)
	vbox.move_child(ach_btn, back.get_index())
	ach_btn.pressed.connect(_on_achievements)

	_ach_panel = PanelContainer.new()
	_ach_panel.visible = false
	_ach_panel.set_anchors_preset(Control.PRESET_CENTER)
	_ach_panel.offset_left = -220.0
	_ach_panel.offset_right = 220.0
	_ach_panel.offset_top = -160.0
	_ach_panel.offset_bottom = 160.0
	add_child(_ach_panel)
	var av := VBoxContainer.new()
	av.add_theme_constant_override("separation", 10)
	_ach_panel.add_child(av)
	var title_l := Label.new()
	title_l.name = "Title"
	title_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_l.add_theme_font_size_override("font_size", 20)
	title_l.text = LanguageManager.t("achievements.menu")
	av.add_child(title_l)
	_ach_title = title_l
	_ach_list = VBoxContainer.new()
	_ach_list.add_theme_constant_override("separation", 8)
	av.add_child(_ach_list)
	var close := Button.new()
	close.text = LanguageManager.t("menu.back")
	close.pressed.connect(func():
		_ach_panel.visible = false
	)
	av.add_child(close)
	# Enlarge settings panel slightly for the new button.
	settings_panel.offset_top = -140.0
	settings_panel.offset_bottom = 140.0


func _refresh_achievements_list() -> void:
	if _ach_list == null:
		return
	for c in _ach_list.get_children():
		c.queue_free()
	for entry in SaveManager.list_achievements():
		var id := str(entry.get("id", ""))
		var unlocked := SaveManager.has_achievement(id)
		var row := VBoxContainer.new()
		var name_l := Label.new()
		name_l.text = LanguageManager.t(str(entry.get("title_key", id)))
		name_l.add_theme_color_override("font_color", Color(1, 1, 1) if unlocked else Color(0.45, 0.45, 0.5))
		name_l.add_theme_font_size_override("font_size", 16)
		row.add_child(name_l)
		var desc_l := Label.new()
		desc_l.text = LanguageManager.t(str(entry.get("desc_key", ""))) if unlocked else LanguageManager.t("achievements.locked")
		desc_l.add_theme_color_override("font_color", Color(0.7, 0.8, 0.85) if unlocked else Color(0.4, 0.4, 0.45))
		desc_l.add_theme_font_size_override("font_size", 12)
		desc_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		row.add_child(desc_l)
		_ach_list.add_child(row)
	if _ach_title:
		_ach_title.text = LanguageManager.t("achievements.menu")


func _on_achievements() -> void:
	_refresh_achievements_list()
	_ach_panel.visible = true
	settings_panel.visible = false


func _on_start() -> void:
	SfxManager.play_ui_click()
	if MusicController.current_track_id == "":
		MusicController.play_track("neon_space")
	get_tree().change_scene_to_file("res://scenes/game.tscn")


func _on_music() -> void:
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/music_select.tscn")


func _on_starmap() -> void:
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/star_map.tscn")


func _on_settings() -> void:
	SfxManager.play_ui_click()
	settings_panel.visible = true


func _on_settings_back() -> void:
	SfxManager.play_ui_click()
	settings_panel.visible = false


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
	get_tree().quit()
