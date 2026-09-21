extends SceneTree
## Capture StarMap DATA panel + CLOSE LINK + NEURAL NETWORK chrome.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var lang: Node = get_root().get_node("LanguageManager")
	var sm: Node = get_root().get_node("SaveManager")
	lang.call("set_language", "en")
	sm.call("mark_tutorial_seen", "dataIntroSeen")
	sm.call("mark_tutorial_seen", "starMapGuideSeen")
	var cur: Dictionary = sm.get("currency")
	cur["blue"] = 120
	cur["yellow"] = 8
	cur["red"] = 3
	sm.set("currency", cur)

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map load failed")
		quit(1)
		return
	for _i in 20:
		await process_frame
	var smap := current_scene
	if smap == null:
		printerr("[capture] no star map")
		quit(1)
		return
	smap.call("_refresh_currency")
	for _j in 8:
		await process_frame
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/starmap_data_panel.png")
	img.save_png("/opt/cursor/artifacts/starmap_data_panel.png")
	print(
		"[capture] starmap DATA OK title=", smap.call("get_title_text"),
		" title_px=", smap.call("get_title_font_size"),
		" data=", smap.call("get_data_label_text"),
		" data_px=", smap.call("get_data_label_font_size"),
		" count_px=", smap.call("get_data_count_font_size"),
		" blue=", smap.call("get_data_blue"),
		" yel=", smap.call("get_data_yellow_visible"),
		" red=", smap.call("get_data_red_visible"),
		" close=", smap.call("get_close_link_text")
	)
	quit(0)
