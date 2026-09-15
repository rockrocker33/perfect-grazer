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
		var stars := int(sc.get("stars", 0))
		if stars <= 0 and surv > 0.0:
			var cfg := SaveManager.get_merged_level_config(id)
			stars = LevelStars.count_for_survival(surv, cfg.get("star_thresholds", {}))
		var star_txt := LevelStars.glyphs(stars) if stars > 0 or hs > 0 else ""
		if hs > 0 or surv > 0.0:
			btn.text = "%s%s\n%s  Hi %d · Best %.0fs" % [str(t.title), mark, star_txt, hs, surv]
		else:
			btn.text = str(t.title)
		btn.custom_minimum_size = Vector2(420, 64)
		btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		btn.pressed.connect(func():
			SfxManager.play_ui_click()
			MusicController.play_track(id)
			get_tree().change_scene_to_file("res://scenes/game.tscn")
		)
		list.add_child(btn)


func _on_back() -> void:
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")
