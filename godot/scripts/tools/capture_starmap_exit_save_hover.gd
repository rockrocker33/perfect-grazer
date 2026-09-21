extends SceneTree
## Capture EXIT DESIGN red-500 + SAVE CONFIG green-500 hover (Phaser StarMap edit CTAs).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm_mgr: Node = get_root().get_node("SaveManager")
	var tuts: Dictionary = sm_mgr.get("tutorials")
	tuts["dataIntroSeen"] = true
	tuts["starMapGuideSeen"] = true
	tuts["settlementGuideSeen"] = true
	sm_mgr.set("tutorials", tuts)
	var unlocked: Dictionary = sm_mgr.get("starmap_unlocked")
	unlocked["data_extractor"] = 1
	unlocked["Grazer"] = 1
	sm_mgr.set("starmap_unlocked", unlocked)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var smap := current_scene
	if smap == null:
		printerr("[capture] no star map")
		quit(1)
		return
	var tut = smap.get("_tutorial")
	if tut != null and bool(tut.call("is_active")):
		tut.call("hide_overlay")
	smap.call("set_editing_for_test", true)
	for _j in 12:
		await process_frame
	if not bool(smap.call("is_exit_design_visible")) or not bool(smap.call("is_save_config_visible")):
		printerr("[capture] EXIT/SAVE not visible")
		quit(1)
		return

	smap.call("hover_exit_design_for_test")
	for _k in 4:
		await process_frame
	var exit_bg: Color = smap.call("get_exit_design_bg_color", false)
	if absf(exit_bg.r - 0.937) > 0.05:
		printerr("[capture] EXIT DESIGN red-500 weak got=", exit_bg)
		quit(1)
		return
	var img_exit: Image = get_root().get_viewport().get_texture().get_image()
	img_exit.save_png("/opt/cursor/artifacts/screenshots/starmap_exit_design_hover.png")
	img_exit.save_png("/opt/cursor/artifacts/starmap_exit_design_hover.png")

	# Restore EXIT idle so SAVE hover shot isolates green-500.
	var exit_idle_st: StyleBoxFlat = smap.call("get_exit_design_bg_color", true) # theme still has hover
	# Re-read idle from theme "hover" sibling: apply red-600 StyleBoxFlat.
	var exit_btn: Button = smap.get("_exit_design_btn")
	if exit_btn:
		var idle := StyleBoxFlat.new()
		idle.bg_color = Color(0.863, 0.149, 0.149)
		idle.border_color = Color(0.973, 0.443, 0.443)
		idle.set_border_width_all(2)
		idle.set_corner_radius_all(6)
		idle.content_margin_left = 10
		idle.content_margin_right = 10
		idle.content_margin_top = 6
		idle.content_margin_bottom = 6
		idle.shadow_color = Color(0.86, 0.15, 0.15, 0.35)
		idle.shadow_size = 8
		exit_btn.add_theme_stylebox_override("normal", idle)

	smap.call("hover_save_config_for_test")
	for _c in 4:
		await process_frame
	var save_bg: Color = smap.call("get_save_config_bg_color", false)
	if absf(save_bg.g - 0.773) > 0.05:
		printerr("[capture] SAVE CONFIG green-500 weak got=", save_bg)
		quit(1)
		return
	var save_txt := str(smap.call("get_save_config_text"))
	if save_txt.find("⚡") < 0:
		printerr("[capture] SAVE CONFIG Zap missing got=", save_txt)
		quit(1)
		return
	var img_save: Image = get_root().get_viewport().get_texture().get_image()
	img_save.save_png("/opt/cursor/artifacts/screenshots/starmap_save_config_hover.png")
	img_save.save_png("/opt/cursor/artifacts/starmap_save_config_hover.png")

	print("[capture] EXIT/SAVE hover OK exit=", exit_bg, " save=", save_bg, " text=", save_txt, " (idle_st unused=", exit_idle_st, ")")
	quit(0)
