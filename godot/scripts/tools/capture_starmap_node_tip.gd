extends SceneTree
## Capture Phaser StarMap play-mode node hover tip (MAXED/Cost/Lv).


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var save: Node = get_root().get_node("SaveManager")
	# Dismiss tutorials that cover the map.
	if save.has_method("mark_tutorial_seen"):
		for k in ["starMapGuide", "dataIntro", "settlementGuide"]:
			save.call("mark_tutorial_seen", k)
	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null or not smap.has_method("has_node_tip"):
		printerr("[capture] no node tip helpers")
		quit(1)
		return
	# Ensure play mode + focus a visible node with tip.
	if bool(smap.call("is_editing")):
		smap.call("_set_editing", false)
		for _w in 12:
			await process_frame
	smap.call("select_node_for_test", "Grazer")
	for _j in 4:
		await process_frame
	if not bool(smap.call("show_node_tip_for_test", "Grazer")):
		printerr("[capture] could not show Grazer tip")
		quit(1)
		return
	for _k in 6:
		await process_frame
	if not bool(smap.call("is_node_tip_visible")):
		printerr("[capture] tip not visible")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_node_tip.png")
	img.save_png("/opt/cursor/artifacts/starmap_node_tip.png")
	print(
		"[capture] node tip OK id=", smap.call("get_node_tip_node_id"),
		" title=", smap.call("get_node_tip_title"),
		" cost=", smap.call("get_node_tip_cost_text"),
		" lv=", smap.call("get_node_tip_level_text")
	)
	quit(0)
