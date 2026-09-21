extends SceneTree
## Capture main-menu brand title: cyber-title text-7xl magenta→white→cyan + neon Z.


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
	if menu == null:
		printerr("[capture] no menu")
		quit(1)
		return
	# Force neon Z on so the broken letter reads clearly in the still.
	menu.call("force_neon_z", true)
	for _j in 8:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/main_menu_brand_title.png")
	img.save_png("/opt/cursor/artifacts/main_menu_brand_title.png")
	print(
		"[capture] main menu brand title OK px=", menu.call("get_brand_title_font_size"),
		" mag=", menu.call("get_brand_title_line1_color"),
		" cyan=", menu.call("get_brand_title_er_color"),
		" neon_a=", menu.call("get_neon_z_alpha"),
		" italic=", menu.call("get_brand_title_is_italic"),
		" bloom=", menu.call("get_brand_title_shadow_outline_size"),
		" glow=", menu.call("get_neon_z_glow_on"),
		" sub=", menu.call("get_subtitle_text")
	)
	quit(0)
