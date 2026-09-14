extends SceneTree
## Headless smoke for game systems.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[smoke] failed to load game: ", err)
		quit(1)
		return
	await process_frame
	await process_frame
	await process_frame
	var root := current_scene
	if root == null:
		printerr("[smoke] no scene")
		quit(1)
		return
	var pool := root.get_node_or_null("BulletPool")
	var lasers := root.get_node_or_null("LaserPool")
	var player := root.get_node_or_null("Player")
	var boss := root.get_node_or_null("BossTarget")
	if pool == null or lasers == null or player == null or boss == null:
		printerr("[smoke] missing nodes pool=", pool, " lasers=", lasers, " player=", player, " boss=", boss)
		quit(1)
		return
	pool.call("fire", 100.0, 100.0, 45.0, 200.0, Color.CYAN)
	pool.call("fire", 200.0, 50.0, 90.0, 300.0, Color.MAGENTA, 4, {"bounce_count": 2})
	lasers.call("fire_lock_on", 40.0, 40.0, deg_to_rad(45.0), 800.0)
	lasers.call("fire_fan", 1200.0, 40.0, 200.0, 5, 40.0, 900.0)
	boss.call("apply_damage", 250.0, &"TEST")
	print("[smoke] bullets=", pool.call("get_active_count"), " lasers=", lasers.call("get_active_count"), " boss_hp=", boss.get("hp"), " player=", player.global_position)
	for _i in 60:
		await process_frame
	print("[smoke] after ticks bullets=", pool.call("get_active_count"), " lasers=", lasers.call("get_active_count"))
	print("[smoke] OK")
	quit(0)
