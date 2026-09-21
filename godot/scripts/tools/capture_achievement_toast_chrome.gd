extends SceneTree
## Capture Phaser AchievementToast yellow left-border chrome.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	# Dark backdrop so the toast pops like in-game.
	var bg := ColorRect.new()
	bg.color = Color(0.02, 0.05, 0.06, 1)
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	get_root().add_child(bg)
	var toast := AchievementToast.new()
	get_root().add_child(toast)
	for _i in 4:
		await process_frame
	toast.call("show_for_test", "ACH_FIRST_DEATH")
	for _j in 16:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/achievement_toast_chrome.png")
	img.save_png("/opt/cursor/artifacts/achievement_toast_chrome.png")
	print(
		"[capture] achievement toast chrome OK badge=", toast.call("get_badge_text"),
		" title=", toast.call("get_title_text"),
		" border=", toast.call("get_border_color")
	)
	quit(0)
