extends SceneTree
## Capture Phaser SkillIcon conic cooldown clocks on combat HUD.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	DirAccess.make_dir_recursive_absolute("/opt/cursor/artifacts/screenshots")
	var sm: Node = get_root().get_node("SaveManager")
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	sm.call("unlock_node", "plasma_unlock")
	sm.call("unlock_node", "freeze_unlock")
	sm.call("unlock_node", "flash_unlock")

	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[capture] game load failed")
		quit(1)
		return
	for _i in 16:
		await process_frame
	var root := current_scene
	if root == null:
		printerr("[capture] no game")
		quit(1)
		return
	root.call("_on_run_started")
	var gs: Node = get_root().get_node("GameState")
	gs.set("is_paused", false)
	var tut = root.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var start_ov = root.get("_start_overlay")
	if start_ov:
		start_ov.call("hide_overlay")
	root.set("_waiting_for_start", false)
	root.set_process(false)

	var ch = root.get("_combat_hud")
	if ch == null:
		printerr("[capture] combat hud missing")
		quit(1)
		return
	ch.call("set_survival", 12.5)
	ch.call("set_score", 4200, 33)
	ch.call("set_heat", 350.0, 1000.0)
	ch.call("set_skill", &"plasma", true, 1.8, 3.0, "J")
	ch.call("set_skill", &"freeze", true, 0.0, 3.0, "L")
	ch.call("set_skill", &"flash", true, 0.9, 2.0, "K")
	for _j in 10:
		await process_frame
	_save("skill_cd_conic")
	print(
		"[capture] skill conic plasma=", ch.call("get_skill_cd_text", &"plasma"),
		" prog=", ch.call("get_skill_progress", &"plasma"),
		" freeze_ready=", ch.call("is_skill_ready", &"freeze"),
		" flash=", ch.call("get_skill_cd_text", &"flash"),
		" border=", ch.call("get_skill_outer_border_color", &"plasma"),
		" freeze_icon=", ch.call("get_skill_icon_glyph", &"freeze")
	)
	quit(0)


func _save(name: String) -> void:
	var tex := get_root().get_viewport().get_texture()
	if tex == null:
		printerr("[capture] null tex")
		return
	var img: Image = tex.get_image()
	if img == null:
		return
	img.save_png("/opt/cursor/artifacts/screenshots/%s.png" % name)
	img.save_png("/opt/cursor/artifacts/%s.png" % name)
	print("[capture] saved ", name)
