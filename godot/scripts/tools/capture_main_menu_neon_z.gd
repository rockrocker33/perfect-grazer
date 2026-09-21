extends SceneTree
## Capture main-menu broken-neon Z on/off frames (Phaser .broken-neon).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/main_menu.tscn")
	if err != OK:
		printerr("[capture] main menu load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var menu := current_scene
	if menu == null or not bool(menu.call("has_neon_z")):
		printerr("[capture] neon Z missing")
		quit(1)
		return

	menu.call("force_neon_z", true)
	for _j in 4:
		await process_frame
	var a_on: float = float(menu.call("get_neon_z_alpha"))
	var img_on: Image = get_root().get_viewport().get_texture().get_image()
	img_on.save_png("/opt/cursor/artifacts/screenshots/main_menu_neon_z_on.png")
	img_on.save_png("/opt/cursor/artifacts/main_menu_neon_z_on.png")

	menu.call("force_neon_z", false)
	for _k in 4:
		await process_frame
	var a_off: float = float(menu.call("get_neon_z_alpha"))
	var img_off: Image = get_root().get_viewport().get_texture().get_image()
	img_off.save_png("/opt/cursor/artifacts/screenshots/main_menu_neon_z_off.png")
	img_off.save_png("/opt/cursor/artifacts/main_menu_neon_z_off.png")

	print("[capture] neon Z OK on_a=", a_on, " off_a=", a_off,
		" glow_on=", menu.call("get_neon_z_glow_on"),
		" italic=", menu.call("get_brand_title_is_italic"),
		" bloom=", menu.call("get_brand_title_shadow_outline_size"),
		" sub=", menu.call("get_subtitle_text"))
	quit(0)
