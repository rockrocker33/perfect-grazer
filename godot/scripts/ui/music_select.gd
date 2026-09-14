extends Control

@onready var list: VBoxContainer = $Center/Panel/VBox/List
@onready var title: Label = $Center/Panel/VBox/Title
@onready var back_btn: Button = $Center/Panel/VBox/BackBtn


func _ready() -> void:
	title.text = LanguageManager.t("music.select")
	back_btn.text = LanguageManager.t("menu.back")
	for t in MusicController.get_tracks():
		var btn := Button.new()
		btn.text = str(t.title)
		btn.custom_minimum_size = Vector2(420, 48)
		var id := str(t.id)
		btn.pressed.connect(func():
			MusicController.play_track(id)
			get_tree().change_scene_to_file("res://scenes/game.tscn")
		)
		list.add_child(btn)


func _on_back() -> void:
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")
