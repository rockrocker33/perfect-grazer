extends SceneTree
## Capture main-menu broken-neon Z mid-flicker + lit frames (Phaser flicker-Z).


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

	var sfx: Node = get_root().get_node("SfxManager")
	sfx.call("reset_counts")

	# Lit cyber-title with neon glow.
	menu.call("force_neon_z", true)
	for _j in 6:
		await process_frame
	var img_lit: Image = get_root().get_viewport().get_texture().get_image()
	img_lit.save_png("/opt/cursor/artifacts/screenshots/main_menu_cyber_title_lit.png")
	img_lit.save_png("/opt/cursor/artifacts/main_menu_cyber_title_lit.png")

	# Release force and wait into the first flicker-Z off band (~0.8s).
	menu.call("clear_neon_z_force")
	var waited := 0.0
	while waited < 0.82:
		await process_frame
		waited += 1.0 / 60.0
	var a_flicker: float = float(menu.call("get_neon_z_alpha"))
	var img_flicker: Image = get_root().get_viewport().get_texture().get_image()
	img_flicker.save_png("/opt/cursor/artifacts/screenshots/main_menu_neon_z_flicker.png")
	img_flicker.save_png("/opt/cursor/artifacts/main_menu_neon_z_flicker.png")

	# Finish the 4s cycle so electric sparks have a chance to fire.
	while waited < 2.4:
		await process_frame
		waited += 1.0 / 60.0
	var sparks: int = int(sfx.call("get_play_count", &"electric_spark")) + int(sfx.call("get_play_count", &"electric_spark_long"))

	print(
		"[capture] cyber-title flicker OK a=", a_flicker,
		" glow_on=", menu.call("get_neon_z_glow_on"),
		" italic=", menu.call("get_brand_title_is_italic"),
		" bloom=", menu.call("get_brand_title_shadow_outline_size"),
		" sparks=", sparks
	)
	quit(0)
