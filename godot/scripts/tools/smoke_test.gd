extends SceneTree
## Headless smoke: bullets, lasers, plasma orbs, graze sparks -> boss.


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
	var orbs := root.get_node_or_null("OrbPool")
	var sparks := root.get_node_or_null("GrazeSparkPool")
	var meteors := root.get_node_or_null("FlashMeteorPool")
	var bolts := root.get_node_or_null("SurvivalBoltPool")
	var player := root.get_node_or_null("Player")
	var boss := root.get_node_or_null("BossTarget")
	if pool == null or lasers == null or orbs == null or sparks == null or meteors == null or bolts == null or player == null or boss == null:
		printerr("[smoke] missing nodes")
		quit(1)
		return
	pool.call("fire", 100.0, 100.0, 45.0, 200.0, Color.CYAN)
	pool.call("fire", 200.0, 50.0, 90.0, 300.0, Color.MAGENTA, 4, {"bounce_count": 2})
	lasers.call("fire_lock_on", 40.0, 40.0, deg_to_rad(45.0), 800.0)
	lasers.call("fire_fan", 1200.0, 40.0, 200.0, 5, 40.0, 900.0)
	# Spawn orbs near player that home to boss.
	orbs.call("bind_boss", boss)
	orbs.call("spawn_gold", 640.0, 400.0, 500.0)
	orbs.call("spawn_gem", 700.0, 420.0, 50000.0)
	sparks.call("bind_boss", boss)
	sparks.call("spawn", 640.0, 500.0, 100.0, 0)
	sparks.call("spawn", 700.0, 520.0, 200.0, 1)
	sparks.call("spawn", 580.0, 540.0, 300.0, 2)
	meteors.call("bind_boss", boss)
	meteors.call("spawn", 600.0, 480.0, 150.0)
	meteors.call("spawn", 680.0, 500.0, 250.0, 1.2)
	bolts.call("bind_boss", boss)
	bolts.call("spawn_orb", 170.0, 75.0, 100.0)
	bolts.call("spawn_thunder", 200.0, 80.0, 300.0)
	var hp0: float = float(boss.get("hp"))
	print("[smoke] bullets=", pool.call("get_active_count"), " lasers=", lasers.call("get_active_count"),
		" orbs=", orbs.call("get_active_count"), " sparks=", sparks.call("get_active_count"), " meteors=", meteors.call("get_active_count"), " bolts=", bolts.call("get_active_count"), " boss_hp=", hp0)
	for _i in 180:
		await process_frame
	var hp1: float = float(boss.get("hp"))
	print("[smoke] after ticks bullets=", pool.call("get_active_count"), " lasers=", lasers.call("get_active_count"),
		" orbs=", orbs.call("get_active_count"), " sparks=", sparks.call("get_active_count"), " meteors=", meteors.call("get_active_count"), " bolts=", bolts.call("get_active_count"), " boss_hp=", hp1)
	if hp1 >= hp0:
		printerr("[smoke] boss did not take orb/spark damage")
		quit(1)
		return
	if int(sparks.call("get_active_count")) != 0:
		printerr("[smoke] graze sparks still active")
		quit(1)
		return
	if int(meteors.call("get_active_count")) != 0:
		printerr("[smoke] flash meteors still active")
		quit(1)
		return
	if int(bolts.call("get_active_count")) != 0:
		printerr("[smoke] survival bolts still active")
		quit(1)
		return

	# Overload Buster: unlock via autoload node ( -s scripts cannot use autoload globals).
	var sm: Node = get_root().get_node("SaveManager")
	sm.unlock_node("heat_capacity")
	sm.unlock_node("overload_unlock")
	sm.unlock_node("overload_buster")
	var heat: Object = root.get("heat")
	if heat == null:
		printerr("[smoke] missing heat manager")
		quit(1)
		return
	heat.reset()
	heat.set_heat(1000.0)
	if float(heat.get("heat")) < 1000.0:
		printerr("[smoke] could not fill heat to 1000 (max=", heat.call("get_max_heat"), ")")
		quit(1)
		return
	for i in 8:
		pool.call("fire", 300.0 + i * 40.0, 200.0 + i * 20.0, 90.0, 50.0, Color.RED)
	var hp_b0: float = float(boss.get("hp"))
	root.call("_cast_buster")
	for _j in 180:
		await process_frame
	var hp_b1: float = float(boss.get("hp"))
	print("[smoke] buster boss_hp ", hp_b0, " -> ", hp_b1, " heat=", heat.get("heat"))
	if hp_b1 >= hp_b0:
		printerr("[smoke] overload buster did not damage boss")
		quit(1)
		return

	# Sniper salvo: warning then cyan aim shots.
	pool.call("clear_all")
	var before_snip: int = int(pool.call("get_active_count"))
	root.call("_fire_sniper_salvo", 3)
	for _k in 120:
		await process_frame
	var after_snip: int = int(pool.call("get_active_count"))
	print("[smoke] sniper bullets ", before_snip, " -> ", after_snip)
	if after_snip <= before_snip:
		printerr("[smoke] sniper salvo did not fire bullets")
		quit(1)
		return

	# Silence punishment: weak red homing burst.
	pool.call("clear_all")
	var before_sil: int = int(pool.call("get_active_count"))
	root.call("_fire_silence_burst")
	await process_frame
	var after_sil: int = int(pool.call("get_active_count"))
	print("[smoke] silence bullets ", before_sil, " -> ", after_sil)
	if after_sil < before_sil + 5:
		printerr("[smoke] silence punishment did not fire 5 bullets")
		quit(1)
		return

	# Manual Gear: unlock full range and verify speed multipliers.
	sm.unlock_node("heat_1")
	sm.unlock_node("unlock_gear")
	sm.unlock_node("unlock_gear_1")
	sm.unlock_node("unlock_gear_4")
	sm.unlock_node("unlock_gear_5")
	root.call("_set_gear", 1, false)
	var mult1: float = float(player.get("speed_mult"))
	root.call("_set_gear", 5, false)
	var mult5: float = float(player.get("speed_mult"))
	var gear_now: int = int(root.get("_gear"))
	print("[smoke] gear mult1=", mult1, " mult5=", mult5, " gear=", gear_now)
	if absf(mult1 - 0.6) > 0.01 or absf(mult5 - 1.5) > 0.01 or gear_now != 5:
		printerr("[smoke] gear speed multipliers incorrect")
		quit(1)
		return
	# Locked range without unlock_gear_5 should clamp.
	# (Already unlocked — just confirm clamp to max.)
	root.call("_set_gear", 99, false)
	if int(root.get("_gear")) != 5:
		printerr("[smoke] gear did not clamp to max")
		quit(1)
		return

	# Spawn rate cap: early survival allows only 8 bullets/sec.
	pool.call("clear_all")
	root.set("_survival", 0.5)
	root.set("_spawn_sec_bucket", -1)
	root.set("_spawns_this_sec", 0)
	var cap0: int = int(root.get("director").call("get_rate_cap", 0.5))
	var cap10: int = int(root.get("director").call("get_rate_cap", 10.0))
	var cap45: int = int(root.get("director").call("get_rate_cap", 45.0))
	print("[smoke] rate caps ", cap0, "/", cap10, "/", cap45)
	if cap0 != 8 or cap10 != 20 or cap45 != 85:
		printerr("[smoke] unexpected rate caps")
		quit(1)
		return
	root.call("_on_audio", &"BEAT", 1.0)
	var after1: int = int(pool.call("get_active_count"))
	root.call("_on_audio", &"BEAT", 1.0)
	var after2: int = int(pool.call("get_active_count"))
	print("[smoke] rate-capped spawns ", after1, " -> ", after2)
	if after1 <= 0:
		printerr("[smoke] first beat spawned nothing")
		quit(1)
		return
	if after2 != after1:
		printerr("[smoke] rate cap failed to block second beat spawn")
		quit(1)
		return

	# Level clear cinematic: freeze/clear and restore.
	pool.call("fire", 100.0, 100.0, 90.0, 200.0, Color.WHITE)
	root.call("_on_clear")
	if not bool(root.get("_level_clearing")):
		printerr("[smoke] level clear did not start")
		quit(1)
		return
	for _c in 240:
		await process_frame
	if bool(root.get("_level_clearing")):
		printerr("[smoke] level clear did not finish")
		quit(1)
		return
	if int(pool.call("get_active_count")) != 0:
		printerr("[smoke] bullets remained after level clear")
		quit(1)
		return
	print("[smoke] level clear OK")

	# Freeze stacking: two casts deepen slow (time_scale = base^stack).
	sm.unlock_node("freeze_unlock")
	var heat2: Object = root.get("heat")
	if heat2:
		heat2.set_heat(200.0)
	root.set("_freeze_cd", 0.0)
	root.call("_cast_freeze")
	var stack1: int = int(root.get("_freeze_stack"))
	var scale1: float = float(pool.get("time_scale"))
	root.set("_freeze_cd", 0.0)
	root.call("_cast_freeze")
	var stack2: int = int(root.get("_freeze_stack"))
	var scale2: float = float(pool.get("time_scale"))
	print("[smoke] freeze stack ", stack1, "->", stack2, " scale ", scale1, "->", scale2)
	if stack1 != 1 or stack2 != 2:
		printerr("[smoke] freeze stack incorrect")
		quit(1)
		return
	if scale2 >= scale1 - 0.001:
		printerr("[smoke] freeze stack did not deepen slow")
		quit(1)
		return

	# Per-track high score persistence.
	sm.call("save_run_score", "neon_space", 12345, 42.5, true)
	var saved: Dictionary = sm.call("get_track_score", "neon_space")
	print("[smoke] track score ", saved)
	if int(saved.get("high_score", 0)) < 12345 or float(saved.get("max_survival", 0.0)) < 42.0 or not bool(saved.get("cleared", false)):
		printerr("[smoke] track score save failed")
		quit(1)
		return

	# EQ + hit sparks
	var eq = root.get("_eq_hud")
	var hit_fx = root.get("hit_sparks")
	if eq == null or hit_fx == null:
		printerr("[smoke] missing eq/hit sparks")
		quit(1)
		return
	eq.call("pulse", 1.0)
	root.call("_on_boss_damaged", 50.0, &"GRAZE")
	await process_frame
	var sc: int = int(hit_fx.call("get_active_count"))
	print("[smoke] eq pulsed; hit sparks=", sc)
	if sc <= 0:
		printerr("[smoke] hit sparks did not spawn")
		quit(1)
		return
	var mc = get_root().get_node_or_null("MusicController")
	if mc:
		print("[smoke] bands=", mc.call("get_bands"))

	# Skill VFX + Flash Combo banner / dash.
	sm.unlock_node("plasma_unlock")
	sm.unlock_node("flash_unlock")
	sm.unlock_node("unlock_beat_flash")
	heat.set_heat(500.0)
	root.set("_plasma_cd", 0.0)
	root.set("_flash_cd", 0.0)
	root.set("_flash_combo", 0)
	root.set("_combo_window_left", 0.0)
	var pos0: Vector2 = player.global_position
	root.call("_cast_plasma")
	var vfx = root.get("skill_vfx")
	if vfx == null:
		printerr("[smoke] missing skill_vfx")
		quit(1)
		return
	await process_frame
	if not bool(vfx.call("is_plasma_playing")):
		printerr("[smoke] plasma VFX did not play")
		quit(1)
		return
	root.call("_cast_flash")
	await process_frame
	if not bool(vfx.call("is_flash_playing")):
		printerr("[smoke] flash dash VFX did not play")
		quit(1)
		return
	var pos1: Vector2 = player.global_position
	if pos0.distance_to(pos1) < 1.0:
		printerr("[smoke] flash did not dash player")
		quit(1)
		return
	# Force combo window then chain cast.
	root.set("_flash_cd", 0.0)
	root.set("_combo_window_left", 1.0)
	root.set("_flash_combo", 0)
	heat.set_heat(500.0)
	root.call("_cast_flash")
	await process_frame
	var combo: int = int(root.get("_flash_combo"))
	print("[smoke] flash combo=", combo, " banner=", vfx.call("is_combo_visible"), " moved=", pos0.distance_to(pos1))
	if combo != 1:
		printerr("[smoke] flash combo did not increment")
		quit(1)
		return
	if not bool(vfx.call("is_combo_visible")):
		printerr("[smoke] flash combo banner not visible")
		quit(1)
		return

	print("[smoke] OK")
	quit(0)
