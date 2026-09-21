extends SceneTree
## Capture CLOSE LINK red-500 hover.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 30:
		await process_frame
	var sm := current_scene
	if sm == null:
		printerr("[capture] no star map")
		quit(1)
		return
	# Dismiss any tutorial overlay that may cover CLOSE LINK.
	var tut = sm.get_node_or_null("TutorialOverlay")
	if tut == null and sm.has_method("get"):
		tut = sm.get("_tutorial")
	if tut != null and tut.has_method("hide_overlay"):
		tut.call("hide_overlay")
	for c in sm.get_children():
		if str(c.name).find("Tutorial") >= 0 and c.has_method("hide_overlay"):
			c.call("hide_overlay")
	for _j in 4:
		await process_frame
	if str(sm.call("get_close_link_text")) != "CLOSE LINK":
		printerr("[capture] CLOSE LINK text bad")
		quit(1)
		return
	sm.call("hover_close_link_for_test")
	for _k in 4:
		await process_frame
	var bg: Color = sm.call("get_close_link_bg_color", false)
	if absf(bg.r - 0.937) > 0.05:
		printerr("[capture] red-500 weak got=", bg)
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_close_link_hover.png")
	img.save_png("/opt/cursor/artifacts/starmap_close_link_hover.png")
	print("[capture] CLOSE LINK hover OK bg=", bg)
	quit(0)
