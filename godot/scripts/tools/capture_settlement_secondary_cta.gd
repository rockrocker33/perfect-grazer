extends SceneTree
## Capture settlement secondary RETRY / ABORT CTA chrome.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	var tuts: Dictionary = sm.get("tutorials")
	tuts["settlementGuideSeen"] = true
	tuts["introSeen"] = true
	tuts["grazeSeen"] = true
	tuts["dataIntroSeen"] = true
	tuts["starMapGuideSeen"] = true
	sm.set("tutorials", tuts)

	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	var game := current_scene
	if game == null:
		printerr("[capture] no game")
		quit(1)
		return
	game.call("_on_run_started")
	get_root().get_node("GameState").set("is_paused", false)
	var start = game.get("_start_overlay")
	if start:
		start.call("hide_overlay")
	var tut = game.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var sett = game.get("_settlement")
	if sett == null:
		printerr("[capture] no settlement")
		quit(1)
		return
	# Failed run: no NEXT TRACK — focuses UPGRADE + RETRY/ABORT secondary chrome.
	sett.call("show_result", {
		"cleared": false,
		"stars": 0,
		"survival": 22.0,
		"score": 1200,
		"splits": {"graze": 400, "plasma": 100},
		"blue": 8,
		"yellow": 0,
		"red": 0,
		"data_unlocked": true,
	})
	sett.call("skip_animation")
	for _j in 10:
		await process_frame
	if not bool(sett.call("has_cta_divider")):
		printerr("[capture] divider missing")
		quit(1)
		return
	var retry_b: Color = sett.call("get_retry_border_color")
	var abort_fc: Color = sett.call("get_abort_font_color")
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_secondary_cta.png")
	img.save_png("/opt/cursor/artifacts/settlement_secondary_cta.png")
	print(
		"[capture] secondary CTA OK retry_border=", retry_b,
		" abort_font=", abort_fc,
		" retry=", sett.call("get_retry_text"),
		" abort=", sett.call("get_abort_text")
	)
	quit(0)
