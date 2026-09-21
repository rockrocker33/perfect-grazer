extends SceneTree
## Focused smoke for forge RETURN/GENERATE focus highlight.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/generate_music_menu.tscn")
	if err != OK:
		printerr("[smoke-forge] load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[smoke-forge] no scene")
		quit(1)
		return
	if absf(float(menu.call("get_forge_cta_scale", "generate")) - 1.0) > 0.02:
		printerr("[smoke-forge] idle gen scale bad=", menu.call("get_forge_cta_scale", "generate"))
		quit(1)
		return
	menu.call("focus_forge_cta_for_test", "generate")
	await process_frame
	if absf(float(menu.call("get_forge_cta_scale", "generate")) - 1.05) > 0.02:
		printerr("[smoke-forge] gen focus scale bad=", menu.call("get_forge_cta_scale", "generate"))
		quit(1)
		return
	var ring: Color = menu.call("get_forge_cta_border_color", "generate")
	if ring.r < 0.9:
		printerr("[smoke-forge] gen white ring bad=", ring)
		quit(1)
		return
	menu.call("focus_forge_cta_for_test", "back")
	await process_frame
	if absf(float(menu.call("get_forge_cta_scale", "back")) - 1.05) > 0.02:
		printerr("[smoke-forge] back focus scale bad=", menu.call("get_forge_cta_scale", "back"))
		quit(1)
		return
	var back_ring: Color = menu.call("get_forge_cta_border_color", "back")
	if back_ring.r < 0.9:
		printerr("[smoke-forge] back white ring bad=", back_ring)
		quit(1)
		return
	if absf(float(menu.call("get_forge_cta_scale", "generate")) - 1.0) > 0.02:
		printerr("[smoke-forge] gen idle after back focus bad=", menu.call("get_forge_cta_scale", "generate"))
		quit(1)
		return
	print(
		"[smoke-forge] OK back_scale=", menu.call("get_forge_cta_scale", "back"),
		" gen_idle=", menu.call("get_forge_cta_scale", "generate"),
		" return=", menu.call("get_return_text")
	)
	quit(0)
