extends SceneTree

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
	await process_frame
	var root := current_scene
	if root == null:
		push_error("No current scene")
		quit(1)
		return
	var pool: BulletPool = root.get_node("BulletPool")
	var player: Player = root.get_node("Player")
	pool.fire(100.0, 100.0, 45.0, 200.0, Color.CYAN)
	pool.fire(200.0, 50.0, 90.0, 300.0, Color.MAGENTA, BulletPool.Behavior.BOUNCE, {"bounce_count": 2})
	pool.fire(300.0, 40.0, 100.0, 180.0, Color.ORANGE, BulletPool.Behavior.HOMING, {"homing_duration": 1.5})
	print("[smoke] active=", pool.get_active_count(), " player=", player.global_position)
	PatternLibrary.ring(pool, 0.5, Vector2(1280, 720))
	print("[smoke] after ring active=", pool.get_active_count())
	for _i in 60:
		await process_frame
	print("[smoke] after ticks active=", pool.get_active_count())
	print("[smoke] OK")
	quit(0)
