extends Control
## Main menu shell.

@onready var title: Label = $Center/VBox/Title
@onready var start_btn: Button = $Center/VBox/StartBtn
@onready var settings_btn: Button = $Center/VBox/SettingsBtn
@onready var quit_btn: Button = $Center/VBox/QuitBtn
@onready var settings_panel: PanelContainer = $SettingsPanel


func _ready() -> void:
	_refresh()
	LanguageManager.language_changed.connect(func(_l): _refresh())
	settings_panel.visible = false
	# Subtle title pulse
	var tw := create_tween().set_loops()
	tw.tween_property(title, "modulate", Color(0.6, 1, 1, 1), 1.2)
	tw.tween_property(title, "modulate", Color(1, 1, 1, 1), 1.2)


func _refresh() -> void:
	start_btn.text = LanguageManager.t("menu.start")
	settings_btn.text = LanguageManager.t("menu.settings")
	quit_btn.text = LanguageManager.t("menu.quit")
	($SettingsPanel/VBox/BackBtn as Button).text = LanguageManager.t("menu.back")


func _on_start_pressed() -> void:
	get_tree().change_scene_to_file("res://scenes/game.tscn")


func _on_settings_pressed() -> void:
	settings_panel.visible = true


func _on_settings_back() -> void:
	settings_panel.visible = false


func _on_lang_en() -> void:
	LanguageManager.set_language("en")


func _on_lang_zh() -> void:
	LanguageManager.set_language("zh")


func _on_lang_ja() -> void:
	LanguageManager.set_language("ja")


func _on_quit_pressed() -> void:
	get_tree().quit()
