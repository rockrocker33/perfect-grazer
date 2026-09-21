extends SceneTree
## Capture ConfirmationModal idle hover: CANCEL gray-800 + CONFIRM danger red-500.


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
	menu.call("open_quit_confirm_for_test")
	for _j in 8:
		await process_frame
	var dlg = menu.call("_find_quit_confirm")
	if dlg == null:
		printerr("[capture] quit confirm missing")
		quit(1)
		return

	# CANCEL gray-800 hover while CONFIRM is selected.
	dlg.call("hover_cancel_for_test")
	for _c in 4:
		await process_frame
	var cancel_bg: Color = dlg.call("get_cancel_btn_bg_color", false)
	if absf(cancel_bg.r - 0.122) > 0.05 or absf(cancel_bg.g - 0.161) > 0.05:
		printerr("[capture] CANCEL gray-800 weak got=", cancel_bg)
		quit(1)
		return
	var img_cancel: Image = get_root().get_viewport().get_texture().get_image()
	img_cancel.save_png("/opt/cursor/artifacts/screenshots/confirm_modal_cancel_hover.png")
	img_cancel.save_png("/opt/cursor/artifacts/confirm_modal_cancel_hover.png")

	# Idle CONFIRM danger red-500 hover (CANCEL selected).
	dlg.call("hover_confirm_for_test")
	for _o in 4:
		await process_frame
	var ok_bg: Color = dlg.call("get_confirm_btn_bg_color", false)
	if absf(ok_bg.r - 0.937) > 0.05 or ok_bg.g > 0.4:
		printerr("[capture] CONFIRM red-500 weak got=", ok_bg)
		quit(1)
		return
	var img_ok: Image = get_root().get_viewport().get_texture().get_image()
	img_ok.save_png("/opt/cursor/artifacts/screenshots/confirm_modal_confirm_hover.png")
	img_ok.save_png("/opt/cursor/artifacts/confirm_modal_confirm_hover.png")

	print("[capture] confirm modal idle hover OK cancel=", cancel_bg, " ok=", ok_bg)
	quit(0)
