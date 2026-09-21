extends SceneTree
## Capture settlement Phaser 2-col layout (left stats | right conversion+CTAs).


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
	var hud = game.get("_combat_hud")
	if hud and hud is CanvasItem:
		(hud as CanvasItem).visible = false
	var eq = game.get("_eq_hud")
	if eq and eq is CanvasItem:
		(eq as CanvasItem).visible = false
	var legacy_hud := game.get_node_or_null("HUD")
	if legacy_hud and legacy_hud is CanvasItem:
		(legacy_hud as CanvasItem).visible = false
	var sett = game.get("_settlement")
	if sett == null:
		printerr("[capture] no settlement")
		quit(1)
		return
	sett.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 65.0,
		"score": 8888,
		"new_record": true,
		"new_time": true,
		"splits": {
			"survival": 1200,
			"time_thunder": 400,
			"graze": 2200,
			"freeze_graze": 300,
			"flash_graze": 180,
			"plasma": 900,
			"overload_buster": 708,
		},
		"blue": 25,
		"yellow": 5,
		"red": 1,
		"yellow_unlocked": true,
		"red_unlocked": true,
		"data_unlocked": true,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	sett.call("skip_animation")
	for _j in 12:
		await process_frame
	if not bool(sett.call("is_two_column_layout")):
		printerr("[capture] not 2-col")
		quit(1)
		return
	var img: Image = get_root().get_viewport().get_texture().get_image()
	img.save_png("/opt/cursor/artifacts/screenshots/settlement_two_col_chrome.png")
	img.save_png("/opt/cursor/artifacts/settlement_two_col_chrome.png")
	print(
		"[capture] settlement 2-col OK cols=", sett.call("get_layout_column_count"),
		" left_bd=", sett.call("is_breakdown_on_left"),
		" right_cv=", sett.call("is_conversion_on_right"),
		" caption=", sett.call("get_total_caption_text"),
		" title_px=", sett.call("get_result_title_font_size"),
		" total_px=", sett.call("get_total_font_size")
	)
	quit(0)
