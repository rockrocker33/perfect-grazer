extends Control

@onready var start_btn: Button = $Center/VBox/StartBtn
@onready var music_btn: Button = $Center/VBox/MusicBtn
@onready var starmap_btn: Button = $Center/VBox/StarMapBtn
@onready var settings_btn: Button = $Center/VBox/SettingsBtn
@onready var quit_btn: Button = $Center/VBox/QuitBtn
@onready var settings_panel: PanelContainer = $SettingsPanel
@onready var title: Label = $Center/VBox/Title


func _ready() -> void:
	_refresh()
	LanguageManager.language_changed.connect(func(_l): _refresh())
	settings_panel.visible = false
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


func _on_start() -> void:
	if MusicController.current_track_id == "":
		MusicController.play_track("neon_space")
	get_tree().change_scene_to_file("res://scenes/game.tscn")


func _on_music() -> void:
	get_tree().change_scene_to_file("res://scenes/music_select.tscn")


func _on_starmap() -> void:
	get_tree().change_scene_to_file("res://scenes/star_map.tscn")


func _on_settings() -> void:
	settings_panel.visible = true


func _on_settings_back() -> void:
	settings_panel.visible = false


func _on_lang_en() -> void:
	LanguageManager.set_language("en")


func _on_lang_zh() -> void:
	LanguageManager.set_language("zh")


func _on_lang_ja() -> void:
	LanguageManager.set_language("ja")


func _on_quit() -> void:
	get_tree().quit()
