extends SceneTree
## Capture music-select START MISSION cyan pill CTA (Phaser rounded-full).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var sm: Node = get_root().get_node("SaveManager")
	sm.call("save_run_score", "neon_space", 12345, 42.0, true, 3)

	var err := change_scene_to_file("res://scenes/music_select.tscn")
	if err != OK:
		printerr("[capture] music select load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var scene := current_scene
	if scene == null:
		printerr("[capture] no scene")
		quit(1)
		return
	if scene.has_method("select_index"):
		scene.call("select_index", 0)
	for _j in 16:
		await process_frame
	var bg: Color = scene.call("get_play_bg_color")
	var radius: int = int(scene.call("get_play_corner_radius"))
	var txt := str(scene.call("get_play_text"))
	if bg.b < 0.6 or radius < 20 or txt.find("▶") < 0:
		printerr("[capture] play pill chrome bad bg=", bg, " r=", radius, " txt=", txt)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/music_start_mission_pill.png")
	img.save_png("/opt/cursor/artifacts/music_start_mission_pill.png")
	print("[capture] START MISSION pill OK bg=", bg, " r=", radius, " text=", txt)
	quit(0)
