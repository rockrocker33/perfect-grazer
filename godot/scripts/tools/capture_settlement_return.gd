extends SceneTree
## Capture settlement → star-map → back restore for walkthrough.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var out_dir := "/opt/cursor/artifacts"
	DirAccess.make_dir_recursive_absolute(out_dir)

	var gs: Node = get_root().get_node("GameState")
	gs.call("clear_settlement_return")
	var payload := {
		"score": 8888,
		"survival": 88.0,
		"splits": {"survival": 2000, "graze": 800},
		"cleared": true,
		"stars": 3,
		"blue": 12,
		"yellow": 4,
		"red": 1,
		"new_record": true,
		"new_time": false,
	}
	gs.call("stash_settlement", payload)
	gs.call("begin_settlement_upgrade")

	var err := change_scene_to_file("res://scenes/star_map.tscn")
	if err != OK:
		printerr("[capture] star map failed")
		quit(1)
		return
	for _i in 12:
		await process_frame
	await _shot(out_dir + "/settlement_return_starmap.png")

	current_scene.call("_on_back")
	for _j in 14:
		await process_frame
	await _shot(out_dir + "/settlement_return_restored.png")

	print("[capture] settlement return OK")
	quit(0)


func _shot(path: String) -> void:
	await process_frame
	await process_frame
	var img := get_root().get_viewport().get_texture().get_image()
	if img == null:
		printerr("[capture] no image for ", path)
		return
	img.save_png(path)
	print("[capture] wrote ", path)
