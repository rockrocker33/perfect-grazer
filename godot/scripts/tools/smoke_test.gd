extends SceneTree
## Headless smoke test: load game scene, tick a few frames, exit.

func _initialize() -> void:
	call_deferred("_run")


func _run() -> void:
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		push_error("Failed to load game scene: %s" % err)
		quit(1)
		return
	await process_frame
	await process_frame
	var root := current_scene
	if root == null:
		push_error("No current scene")
		quit(1)
		return
	var pool: BulletPool = root.get_node("BulletPool")
	var player: Player = root.get_node("Player")
	pool.fire(100, 100, 45, 200, Color.CYAN)
	pool.fire(200, 50, 90, 300, Color.MAGENTA, BulletPool.Behavior.BOUNCE, {"bounce_count": 2})
	print("[smoke] active bullets=", pool.get_active_count(), " player=", player.global_position)
	for _i in 30:
		await process_frame
	print("[smoke] after ticks active=", pool.get_active_count())
	print("[smoke] OK")
	quit(0)
