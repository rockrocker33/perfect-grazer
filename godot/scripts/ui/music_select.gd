extends Control

@onready var list: VBoxContainer = $Center/Panel/VBox/List
@onready var title: Label = $Center/Panel/VBox/Title
@onready var back_btn: Button = $Center/Panel/VBox/BackBtn


func _ready() -> void:
	title.text = LanguageManager.t("music.select")
	back_btn.text = LanguageManager.t("menu.back")
	for t in MusicController.get_tracks():
		var id := str(t.id)
		var sc: Dictionary = SaveManager.get_track_score(id)
		var hs := int(sc.get("high_score", 0))
		var surv := float(sc.get("max_survival", 0.0))
		var cleared := bool(sc.get("cleared", false))
		var btn := Button.new()
		var mark := " ★" if cleared else ""
		if hs > 0 or surv > 0.0:
			btn.text = "%s%s\nHi %d · Best %.0fs" % [str(t.title), mark, hs, surv]
		else:
			btn.text = str(t.title)
		btn.custom_minimum_size = Vector2(420, 64)
		btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		btn.pressed.connect(func():
			MusicController.play_track(id)
			get_tree().change_scene_to_file("res://scenes/game.tscn")
		)
		list.add_child(btn)


func _on_back() -> void:
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")
