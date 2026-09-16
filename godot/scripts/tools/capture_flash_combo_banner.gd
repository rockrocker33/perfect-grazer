extends SceneTree
## Capture Phaser FLASH COMBO xN italic banner chrome.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	sm.call("unlock_node", "plasma_unlock")
	sm.call("unlock_node", "flash_unlock")
	sm.call("unlock_node", "unlock_beat_flash")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no scene")
		quit(1)
		return
	game.call("_on_run_started")
	get_root().get_node("GameState").set("is_paused", false)
	for n in ["_start_overlay", "_tutorial"]:
		var o = game.get(n)
		if o and o.has_method("hide_overlay"):
			o.call("hide_overlay")
	game.set("_waiting_for_start", false)
	game.set_process(false)
	var vfx = game.get("skill_vfx")
	if vfx == null:
		printerr("[capture] skill_vfx missing")
		quit(1)
		return
	vfx.call("show_flash_combo", 3)
	for _j in 8:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/flash_combo_banner_chrome.png")
	img.save_png("/opt/cursor/artifacts/flash_combo_banner_chrome.png")
	print(
		"[capture] flash combo chrome OK text=", vfx.call("get_combo_text"),
		" size=", vfx.call("get_combo_font_size"),
		" y=", vfx.call("get_combo_offset_top"),
		" col=", vfx.call("get_combo_color")
	)
	quit(0)
