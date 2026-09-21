extends SceneTree
## Focused smoke for Music Select CTA focus highlight.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var err := change_scene_to_file("res://scenes/music_select.tscn")
	if err != OK:
		printerr("[smoke-cta] load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var menu := current_scene
	if menu == null:
		printerr("[smoke-cta] no scene")
		quit(1)
		return
	# Idle play: cyan-600 + scale 1.0
	if absf(float(menu.call("get_cta_scale", "play")) - 1.0) > 0.02:
		printerr("[smoke-cta] idle play scale bad=", menu.call("get_cta_scale", "play"))
		quit(1)
		return
	var idle_bg: Color = menu.call("get_cta_bg_color", "play")
	if idle_bg.g < 0.5 or idle_bg.b < 0.6 or idle_bg.r > 0.2:
		printerr("[smoke-cta] idle play expect cyan-600 got=", idle_bg)
		quit(1)
		return
	menu.call("focus_cta_for_test", "play")
	await process_frame
	if absf(float(menu.call("get_cta_scale", "play")) - 1.1) > 0.02:
		printerr("[smoke-cta] play focus scale bad=", menu.call("get_cta_scale", "play"))
		quit(1)
		return
	var ring: Color = menu.call("get_cta_border_color", "play")
	if ring.r < 0.9:
		printerr("[smoke-cta] play white ring bad=", ring)
		quit(1)
		return
	var bg: Color = menu.call("get_cta_bg_color", "play")
	if bg.r > 0.2 or bg.g < 0.25:
		printerr("[smoke-cta] play cyan-800 bad=", bg)
		quit(1)
		return
	if absf(float(menu.call("get_cta_scale", "import")) - 1.0) > 0.02:
		printerr("[smoke-cta] import idle scale bad")
		quit(1)
		return
	menu.call("focus_cta_for_test", "import")
	await process_frame
	if absf(float(menu.call("get_cta_scale", "import")) - 1.1) > 0.02:
		printerr("[smoke-cta] import focus scale bad=", menu.call("get_cta_scale", "import"))
		quit(1)
		return
	var imp_ring: Color = menu.call("get_cta_border_color", "import")
	if imp_ring.r < 0.9:
		printerr("[smoke-cta] import white ring bad=", imp_ring)
		quit(1)
		return
	menu.call("focus_cta_for_test", "back")
	await process_frame
	if absf(float(menu.call("get_cta_scale", "back")) - 1.1) > 0.02:
		printerr("[smoke-cta] back focus scale bad")
		quit(1)
		return
	menu.call("clear_cta_focus_for_test")
	await process_frame
	var back_b: Color = menu.call("get_back_border_color")
	if back_b.r < 0.7 or back_b.g > 0.4:
		printerr("[smoke-cta] back idle red border lost got=", back_b)
		quit(1)
		return
	print(
		"[smoke-cta] OK play_focus_scale=", menu.call("get_cta_scale", "play"),
		" idle_back=", back_b, " text=", menu.call("get_play_text")
	)
	quit(0)
