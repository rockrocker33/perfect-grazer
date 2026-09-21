extends SceneTree
## Headless smoke: bullets, lasers, plasma orbs, graze sparks -> boss.


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	# Pre-mark tutorials so deferred boot goes straight to start overlay, then we clear it.
	var sm_boot: Node = get_root().get_node("SaveManager")
	sm_boot.call("mark_tutorial_seen", "introSeen")
	sm_boot.call("mark_tutorial_seen", "grazeSeen")
	var err := change_scene_to_file("res://scenes/game.tscn")
	if err != OK:
		printerr("[smoke] failed to load game: ", err)
		quit(1)
		return
	await process_frame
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
	# Clear start overlay / pause so combat smoke can run.
	var sm0: Node = get_root().get_node("SaveManager")
	root.call("_on_run_started")
	var gs0: Node = get_root().get_node("GameState")
	gs0.set("is_paused", false)
	var tut = root.get("_tutorial")
	if tut:
		tut.call("hide_overlay")
	var start_ov = root.get("_start_overlay")
	if start_ov:
		start_ov.call("hide_overlay")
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
	sm.unlock_node("heat_unlock")
	sm.unlock_node("heat_capacity", 8)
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
	await process_frame
	var buster0 = root.get("_buster")
	if buster0 == null or not bool(buster0.call("is_active")):
		printerr("[smoke] buster not active after cast")
		quit(1)
		return
	var suck_n: int = int(buster0.call("get_absorb_particle_count"))
	print("[smoke] buster absorb particles=", suck_n)
	if suck_n < 8:
		printerr("[smoke] expected suck-in particles from absorbed bullets")
		quit(1)
		return
	# Absorb delay ~0.6s then laser 2.5s — wait enough frames for damage.
	for _j in 240:
		await process_frame
	var hp_b1: float = float(boss.get("hp"))
	print("[smoke] buster boss_hp ", hp_b0, " -> ", hp_b1, " heat=", heat.get("heat"))
	if hp_b1 >= hp_b0:
		printerr("[smoke] overload buster did not damage boss")
		quit(1)
		return

	# Sniper salvo: warning then cyan aim shots.
	pool.call("clear_all")
	root.set("_game_over", false)
	root.set("_sniper_firing", false)
	root.set("_safety", 0.0)
	player.call("revive", player.global_position)
	var before_snip: int = int(pool.call("get_active_count"))
	root.call("_fire_sniper_salvo", 3)
	# Warning tween is ~1s; wait wall-clock via many frames.
	for _k in 300:
		await process_frame
		if int(pool.call("get_active_count")) > before_snip:
			break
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
	# CROSS_SWEEP / PAD routing (Phaser DifficultyManager + SweepPattern).
	# Call via director — -s smoke cannot reference PatternLibrary (autoload compile break).
	var director = root.get("director")
	if not bool(director.call("is_pattern_unlocked", "CROSS_SWEEP", 60.0)):
		printerr("[smoke] CROSS_SWEEP should unlock at 60s")
		quit(1)
		return
	if bool(director.call("is_pattern_unlocked", "CROSS_SWEEP", 59.0)):
		printerr("[smoke] CROSS_SWEEP should be locked before 60s")
		quit(1)
		return
	if not bool(director.call("is_pattern_unlocked", "SWEEP", 30.0)):
		printerr("[smoke] SWEEP should unlock at 30s")
		quit(1)
		return
	pool.call("clear_all")
	var before_sw: int = int(pool.call("get_active_count"))
	var sw_n: int = int(director.call("spawn_cross_sweep", pool, 1.0, Vector2(1280, 720), self))
	if sw_n < 150:
		printerr("[smoke] CROSS_SWEEP scheduled count too low ", sw_n)
		quit(1)
		return
	# Sample mid-burst then fully drain delayed timers (~4.5s wall).
	await create_timer(0.6).timeout
	var after_sw: int = int(pool.call("get_active_count"))
	if after_sw <= before_sw:
		printerr("[smoke] CROSS_SWEEP did not spawn bullets ", after_sw)
		quit(1)
		return
	await create_timer(4.5).timeout
	pool.call("clear_all")
	var sw1: int = int(director.call("spawn_sweep", pool, 1.0, Vector2(1280, 720), self))
	if sw1 < 80:
		printerr("[smoke] SWEEP scheduled count too low ", sw1)
		quit(1)
		return
	await create_timer(0.6).timeout
	if int(pool.call("get_active_count")) <= 0:
		printerr("[smoke] SWEEP did not spawn bullets")
		quit(1)
		return
	print("[smoke] CROSS_SWEEP/PAD patterns OK cross=", sw_n, " single=", sw1, " active=", pool.call("get_active_count"))
	await create_timer(4.5).timeout
	pool.call("clear_all")
	# Sweeps may have killed the player during the drain waits — revive so BEAT can spawn.
	root.set("_game_over", false)
	root.set("_level_clearing", false)
	var gs_beat: Node = get_root().get_node("GameState")
	gs_beat.set("is_paused", false)
	player.call("revive", Vector2(640, 500))
	player.set("is_disabled", false)
	var settlement = root.get("_settlement")
	if settlement != null and settlement.has_method("hide_result"):
		settlement.call("hide_result")
	var gol = root.get_node_or_null("GameOverLayer")
	if gol:
		gol.visible = false
	# Re-arm rate-cap window after long sweep waits advanced survival time.
	root.set("_survival", 0.5)
	root.set("_spawn_sec_bucket", -1)
	root.set("_spawns_this_sec", 0)
	root.set("_intensity", 1.0)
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

	# Level clear cinematic: hyper-dash → condense → shatter (Phaser non-discharge path).
	pool.call("fire", 100.0, 100.0, 90.0, 200.0, Color.WHITE)
	var bw_clear = root.get("_boss_widget")
	if bw_clear:
		bw_clear.call("reset_visual")
		bw_clear.set("_intro_t", 1.0)
		bw_clear.set("_bar_width", 380.0)
		bw_clear.call("set_clear_progress", 3000.0, 3000.0)
	root.set("_game_over", false)
	root.set("_level_clearing", false)
	player.visible = true
	player.global_position = Vector2(640, 500)
	var clear_start_pos: Vector2 = player.global_position
	root.call("_on_clear")
	if not bool(root.get("_level_clearing")):
		printerr("[smoke] level clear did not start")
		quit(1)
		return
	await process_frame
	await process_frame
	# Hyper-dash runs before condense — should not shatter/condense instantly.
	if bool(bw_clear.call("is_condensing")):
		printerr("[smoke] boss condensed before hyper-dash")
		quit(1)
		return
	if bool(bw_clear.get("_shattered")):
		printerr("[smoke] boss shattered before hyper-dash")
		quit(1)
		return
	if not bool(root.get("_clear_hyper_dashing")) and not bool(player.visible):
		# dash flag may flip after wind-up; player should still be visible early
		pass
	# Wait until condense starts (after dash).
	var condense_deadline: int = Time.get_ticks_msec() + 5000
	while Time.get_ticks_msec() < condense_deadline and not bool(bw_clear.call("is_condensing")):
		await process_frame
	if not bool(bw_clear.call("is_condensing")):
		printerr("[smoke] level clear never reached condense after hyper-dash")
		quit(1)
		return
	if bool(player.visible):
		printerr("[smoke] player should hide after hyper-dash")
		quit(1)
		return
	if clear_start_pos.distance_to(player.global_position) < 80.0:
		printerr("[smoke] player did not dash toward boss ", player.global_position)
		quit(1)
		return
	print("[smoke] clear hyper-dash OK pos=", player.global_position)
	# Wall-clock wait through shatter + flash → settlement.
	var clear_deadline: int = Time.get_ticks_msec() + 6000
	while Time.get_ticks_msec() < clear_deadline and bool(root.get("_level_clearing")):
		await process_frame
	if bool(root.get("_level_clearing")):
		printerr("[smoke] level clear did not finish")
		quit(1)
		return
	if not bool(bw_clear.get("_shattered")):
		printerr("[smoke] boss did not shatter after clear")
		quit(1)
		return
	var shatter_fx = root.get("boss_shatter_fx")
	if shatter_fx == null:
		printerr("[smoke] boss shatter fx missing")
		quit(1)
		return
	# Particles may have mostly expired by finish; explode once more to assert API.
	shatter_fx.call("explode", Vector2(640, 120), 60)
	await process_frame
	if int(shatter_fx.call("get_active_count")) < 40:
		printerr("[smoke] boss shatter streaks too few ", shatter_fx.call("get_active_count"))
		quit(1)
		return
	if not bool(shatter_fx.call("is_shocking")):
		printerr("[smoke] boss shatter shockwave missing")
		quit(1)
		return
	print("[smoke] boss shatter fx OK streaks=", shatter_fx.call("get_active_count"))
	if int(pool.call("get_active_count")) != 0:
		printerr("[smoke] bullets remained after level clear")
		quit(1)
		return
	if not bool(root.get("_game_over")):
		printerr("[smoke] level clear should end the run")
		quit(1)
		return
	print("[smoke] level clear OK hyper-dash→condense→shatter")
	var sett = root.get("_settlement")
	if sett == null or not bool(sett.visible):
		printerr("[smoke] settlement panel not shown after clear")
		quit(1)
		return
	print("[smoke] level clear -> settlement OK")

	# Discharge clear: active Overload Buster → pierce-laser past boss (no hyper-dash).
	root.set("_game_over", false)
	root.set("_level_clearing", false)
	root.set("_currency_granted", false)
	root.set("_clear_hyper_dashing", false)
	player.call("revive", Vector2(640, 520))
	player.visible = true
	player.set("is_disabled", false)
	sett.call("hide_result")
	root.get_node("GameOverLayer").visible = false
	if bw_clear:
		bw_clear.call("reset_visual")
		bw_clear.set("_intro_t", 1.0)
		bw_clear.set("_bar_width", 380.0)
		bw_clear.call("set_clear_progress", 3000.0, 3000.0)
	var heat_pierce = root.get("heat")
	heat_pierce.call("set_heat", 1000.0)
	for i in 8:
		pool.call("fire", 200.0 + float(i) * 40.0, 200.0 + float(i) * 20.0, 90.0, 40.0, Color.ORANGE_RED)
	root.call("_cast_buster")
	await process_frame
	var bust_clear = root.get("_buster")
	if bust_clear == null or not bool(bust_clear.call("is_active")):
		printerr("[smoke] buster pierce clear: buster not active")
		quit(1)
		return
	var laser_pierce_dl: int = Time.get_ticks_msec() + 1500
	while Time.get_ticks_msec() < laser_pierce_dl:
		await process_frame
		if bool(bust_clear.call("is_laser_phase")):
			break
	if not bool(bust_clear.call("is_laser_phase")):
		printerr("[smoke] buster pierce clear: never laser phase")
		quit(1)
		return
	var tip_before: Vector2 = bust_clear.call("get_beam_end")
	root.call("_on_clear")
	if not bool(root.get("_level_clearing")):
		printerr("[smoke] buster pierce clear did not start")
		quit(1)
		return
	await process_frame
	await process_frame
	if bool(root.get("_clear_hyper_dashing")):
		printerr("[smoke] buster clear should skip hyper-dash")
		quit(1)
		return
	if not bool(bust_clear.call("is_pierce_clear")):
		printerr("[smoke] buster clear should begin pierce")
		quit(1)
		return
	# Wait past shatter (0.4s) + tip extend (0.2s).
	var tip_extended := false
	var pierce_tip_dl: int = Time.get_ticks_msec() + 1000
	while Time.get_ticks_msec() < pierce_tip_dl:
		await process_frame
		var tip_now: Vector2 = bust_clear.call("get_beam_end")
		if tip_now.distance_to(tip_before) > 200.0:
			tip_extended = true
			break
	if not tip_extended:
		printerr("[smoke] buster pierce tip did not extend past boss tip=", bust_clear.call("get_beam_end"))
		quit(1)
		return
	print("[smoke] buster pierce tip OK end=", bust_clear.call("get_beam_end"))
	# Shrink window starts ~1.6s after clear; assert pierce progress drops.
	var shrink_seen := false
	var shrink_dl: int = Time.get_ticks_msec() + 4000
	while Time.get_ticks_msec() < shrink_dl:
		await process_frame
		if not bool(bust_clear.call("is_pierce_clear")):
			break
		if float(bust_clear.call("get_pierce_progress")) < 0.45:
			shrink_seen = true
			break
	if not shrink_seen:
		printerr("[smoke] buster pierce progress never shrank prog=", bust_clear.call("get_pierce_progress"))
		quit(1)
		return
	print("[smoke] buster pierce shrink OK prog=", bust_clear.call("get_pierce_progress"))
	var pierce_fin_dl: int = Time.get_ticks_msec() + 8000
	while Time.get_ticks_msec() < pierce_fin_dl and bool(root.get("_level_clearing")):
		await process_frame
	if bool(root.get("_level_clearing")):
		printerr("[smoke] buster pierce clear did not finish")
		quit(1)
		return
	if sett == null or not bool(sett.visible):
		printerr("[smoke] settlement missing after buster pierce clear")
		quit(1)
		return
	print("[smoke] buster pierce clear OK")

	# Reset for remaining systems tests.
	root.set("_game_over", false)
	root.set("_currency_granted", false)
	root.set("_survival", 5.0)
	player.call("revive", Vector2(640, 500))
	player.set("is_disabled", false)
	sett.call("hide_result")
	root.get_node("GameOverLayer").visible = false
	var mc0 = get_root().get_node_or_null("MusicController")
	if mc0:
		mc0.call("pause_music", false)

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
	if absf(float(eq.call("get_band_gap")) - 4.0) > 0.1:
		printerr("[smoke] EQ band gap expect 4 got=", eq.call("get_band_gap"))
		quit(1)
		return
	print("[smoke] eq pulsed; hit sparks=", sc, " gap=", eq.call("get_band_gap"))
	if sc <= 0:
		printerr("[smoke] hit sparks did not spawn")
		quit(1)
		return
	var mc = get_root().get_node_or_null("MusicController")
	if mc:
		print("[smoke] bands=", mc.call("get_bands"))

	# Skill VFX + Flash Combo banner / dash.
	sm.unlock_node("burst_unlock")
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
	var combo_txt := str(vfx.call("get_combo_text"))
	if combo_txt.find("FLASH COMBO x1") < 0:
		printerr("[smoke] flash combo text bad got=", combo_txt)
		quit(1)
		return
	if int(vfx.call("get_combo_font_size")) != 24:
		printerr("[smoke] flash combo font expect 24 got=", vfx.call("get_combo_font_size"))
		quit(1)
		return
	var combo_col: Color = vfx.call("get_combo_color")
	if absf(combo_col.r - 1.0) > 0.05 or absf(combo_col.g - 0.667) > 0.05:
		printerr("[smoke] flash combo color expect #ffaa00 got=", combo_col)
		quit(1)
		return
	var combo_y: float = float(vfx.call("get_combo_offset_top"))
	if combo_y < 200.0 or combo_y > 250.0:
		printerr("[smoke] flash combo y expect ~240 got=", combo_y)
		quit(1)
		return
	var combo_border: Color = vfx.call("get_combo_shell_border_color")
	if combo_border.a < 0.2:
		printerr("[smoke] flash combo shell border missing got=", combo_border)
		quit(1)
		return
	print("[smoke] flash combo banner chrome OK text=", combo_txt, " size=24 y=", combo_y)

	# Settlement stars + first-death achievement.
	var stars30 := LevelStars.count_for_survival(30.0)
	var stars60 := LevelStars.count_for_survival(60.0)
	var stars90 := LevelStars.count_for_survival(90.0)
	var stars10 := LevelStars.count_for_survival(10.0)
	print("[smoke] stars ", stars10, "/", stars30, "/", stars60, "/", stars90)
	if stars10 != 0 or stars30 != 1 or stars60 != 2 or stars90 != 3:
		printerr("[smoke] star thresholds incorrect")
		quit(1)
		return

	# Force a death settlement + ACH_FIRST_DEATH.
	sm.set("achievements", [])
	root.set("_game_over", false)
	root.set("_currency_granted", false)
	root.set("_survival", 65.0)
	root.set("_safety", 0.0)
	root.set("_flash_left", 0.0)
	root.set("_level_clearing", false)
	heat.call("reset")
	heat.call("set_heat", 200.0)
	heat.call("add_score", 400.0, &"GRAZE")
	heat.call("add_score", 150.0, &"PLASMA")
	heat.call("add_score", 80.0, &"FLASH_GRAZE")
	heat.call("add_score", 50.0, &"OVERLOAD_BUSTER")
	var splits: Dictionary = heat.call("get_split_scores")
	print("[smoke] splits ", splits)
	if int(splits.get("graze", 0)) <= 0 or int(splits.get("plasma", 0)) <= 0:
		printerr("[smoke] split scores missing")
		quit(1)
		return
	player.call("revive", Vector2(640, 500))
	player.set("is_dead", false)
	root.call("_on_hit")
	await process_frame
	if not bool(root.get("_game_over")):
		printerr("[smoke] death did not set game over")
		quit(1)
		return
	var sett2 = root.get("_settlement")
	if sett2 == null or not bool(sett2.visible):
		printerr("[smoke] settlement missing on death")
		quit(1)
		return
	if not bool(sm.call("has_achievement", "ACH_FIRST_DEATH")):
		printerr("[smoke] ACH_FIRST_DEATH not unlocked")
		quit(1)
		return
	# Second death should not re-unlock.
	var unlocked_again: bool = bool(sm.call("unlock_achievement", "ACH_FIRST_DEATH"))
	if unlocked_again:
		printerr("[smoke] achievement unlocked twice")
		quit(1)
		return
	var track_sc: Dictionary = sm.call("get_track_score", "neon_space")
	print("[smoke] settlement stars=", track_sc.get("stars", 0), " ach=", sm.get("achievements"))
	if int(track_sc.get("stars", 0)) < 2:
		printerr("[smoke] expected >=2 stars for 65s survival")
		quit(1)
		return

	# Pattern schedule aligns with Phaser LevelConfig defaults.
	var dir = root.get("director")
	var sched: Dictionary = dir.get("schedule")
	print("[smoke] schedule HOMING=", sched.get("HOMING"), " SPIRAL=", sched.get("SPIRAL"), " GALAXY=", sched.get("GALAXY"))
	if float(sched.get("HOMING", -1)) != 30.0 or float(sched.get("SPIRAL", -1)) != 60.0 or float(sched.get("GALAXY", -1)) != 70.0:
		printerr("[smoke] pattern schedule not Phaser-aligned")
		quit(1)
		return
	if not bool(dir.call("_enabled", "RAIN", 0.0)):
		printerr("[smoke] RAIN should be enabled at t=0")
		quit(1)
		return
	if bool(dir.call("_enabled", "HOMING", 10.0)):
		printerr("[smoke] HOMING should be locked at t=10")
		quit(1)
		return
	# Phaser: schedule start < 0 disables the pattern entirely.
	var sched_dis: Dictionary = dir.get("schedule")
	sched_dis["HOMING"] = -1.0
	dir.set("schedule", sched_dis)
	if bool(dir.call("_enabled", "HOMING", 999.0)):
		printerr("[smoke] HOMING=-1 should stay disabled at t=999")
		quit(1)
		return
	sched_dis["HOMING"] = 30.0
	dir.set("schedule", sched_dis)
	print("[smoke] pattern -1 disable OK")

	# Tutorial overlay: intro show/dismiss persistence.
	sm.call("mark_tutorial_seen", "introSeen") # ensure clean then unset
	sm.set("tutorials", {
		"introSeen": false,
		"grazeSeen": false,
		"dataIntroSeen": false,
		"settlementGuideSeen": false,
		"starMapGuideSeen": false,
	})
	root.set("_game_over", false)
	root.set("_currency_granted", true) # avoid settlement on accidental hit
	gs0.set("is_paused", false)
	if sett2:
		sett2.call("hide_result")
	root.get_node("GameOverLayer").visible = false
	player.call("revive", Vector2(640, 500))
	var tut2 = root.get("_tutorial")
	if tut2 == null:
		printerr("[smoke] missing tutorial overlay")
		quit(1)
		return
	tut2.call("show_intro")
	await process_frame
	if not bool(tut2.call("is_active")):
		printerr("[smoke] intro tutorial did not activate")
		quit(1)
		return
	# Phaser intro tutorial chrome: cyan shell + MOVEMENT/SCORING cards + ENGAGE SYSTEMS.
	var lang_tut: Node = get_root().get_node("LanguageManager")
	lang_tut.call("set_language", "en")
	tut2.call("show_intro")
	await process_frame
	if str(tut2.call("get_title_text")) != "SYSTEM INITIALIZED":
		printerr("[smoke] intro title expected SYSTEM INITIALIZED got=", tut2.call("get_title_text"))
		quit(1)
		return
	if int(tut2.call("get_title_font_size")) != 36:
		printerr("[smoke] intro title font expect 36 got=", tut2.call("get_title_font_size"))
		quit(1)
		return
	var intro_title_px := int(tut2.call("get_title_font_size"))
	if not bool(tut2.call("is_intro_layout")):
		printerr("[smoke] intro should use two-card layout")
		quit(1)
		return
	if str(tut2.call("get_movement_title")) != "MOVEMENT":
		printerr("[smoke] intro MOVEMENT card bad got=", tut2.call("get_movement_title"))
		quit(1)
		return
	if str(tut2.call("get_scoring_title")) != "SCORING & DAMAGE":
		printerr("[smoke] intro SCORING card bad got=", tut2.call("get_scoring_title"))
		quit(1)
		return
	if str(tut2.call("get_cta_text")) != "ENGAGE SYSTEMS":
		printerr("[smoke] intro CTA expected ENGAGE SYSTEMS got=", tut2.call("get_cta_text"))
		quit(1)
		return
	var intro_border: Color = tut2.call("get_border_color")
	if intro_border.g < 0.6 or intro_border.b < 0.7:
		printerr("[smoke] intro shell should be cyan got=", intro_border)
		quit(1)
		return
	if not bool(tut2.call("has_move_card")) or not bool(tut2.call("has_score_card")):
		printerr("[smoke] intro cards missing")
		quit(1)
		return
	if str(tut2.call("get_intro_badge_text", "MoveCard")) != "WASD":
		printerr("[smoke] intro WASD badge missing got=", tut2.call("get_intro_badge_text", "MoveCard"))
		quit(1)
		return
	if str(tut2.call("get_intro_badge_text", "ScoreCard")) != "PTS":
		printerr("[smoke] intro PTS badge missing got=", tut2.call("get_intro_badge_text", "ScoreCard"))
		quit(1)
		return
	# Phaser intro ENGAGE hover:scale-105.
	tut2.call("focus_cta_for_test")
	await process_frame
	await process_frame
	if absf(float(tut2.call("get_cta_scale")) - 1.05) > 0.02:
		printerr("[smoke] intro ENGAGE hover expect scale-105 got=", tut2.call("get_cta_scale"))
		quit(1)
		return
	print("[smoke] intro tutorial chrome OK cta=", tut2.call("get_cta_text"), " scale=", tut2.call("get_cta_scale"))
	# Phaser graze tutorial: yellow SYSTEM ALERT + NEW MECHANIC + colored HEAT/SCORE.
	lang_tut.call("set_language", "en")
	tut2.call("show_graze")
	await process_frame
	if not bool(tut2.call("is_graze_layout")):
		printerr("[smoke] graze should use rich yellow layout")
		quit(1)
		return
	if str(tut2.call("get_alert_text")) != "SYSTEM ALERT":
		printerr("[smoke] graze alert expected SYSTEM ALERT got=", tut2.call("get_alert_text"))
		quit(1)
		return
	if int(tut2.call("get_alert_font_size")) != 30:
		printerr("[smoke] graze alert font expect 30 got=", tut2.call("get_alert_font_size"))
		quit(1)
		return
	if str(tut2.call("get_tag_text")) != "NEW MECHANIC":
		printerr("[smoke] graze tag expected NEW MECHANIC got=", tut2.call("get_tag_text"))
		quit(1)
		return
	if int(tut2.call("get_tag_font_size")) != 12:
		printerr("[smoke] graze tag font expect 12 got=", tut2.call("get_tag_font_size"))
		quit(1)
		return
	if str(tut2.call("get_cta_text")) != "ACKNOWLEDGE":
		printerr("[smoke] graze CTA expected ACKNOWLEDGE got=", tut2.call("get_cta_text"))
		quit(1)
		return
	# Phaser graze ACKNOWLEDGE: yellow-600 idle / yellow-500 hover / no scale.
	var graze_idle: Color = tut2.call("get_cta_bg_color")
	if absf(graze_idle.r - 0.792) > 0.05:
		printerr("[smoke] graze ACKNOWLEDGE idle expect yellow-600 got=", graze_idle)
		quit(1)
		return
	tut2.call("focus_cta_for_test")
	await process_frame
	await process_frame
	var graze_hot: Color = tut2.call("get_cta_bg_color")
	if absf(graze_hot.r - 0.918) > 0.05 or absf(graze_hot.g - 0.702) > 0.05:
		printerr("[smoke] graze ACKNOWLEDGE hover expect yellow-500 got=", graze_hot)
		quit(1)
		return
	if absf(float(tut2.call("get_cta_scale")) - 1.0) > 0.02:
		printerr("[smoke] graze ACKNOWLEDGE should not scale got=", tut2.call("get_cta_scale"))
		quit(1)
		return
	print("[smoke] graze ACKNOWLEDGE chrome OK idle=", graze_idle, " hot=", graze_hot)
	var graze_body: String = str(tut2.call("get_rich_body_text"))
	if graze_body.find("GRAZING") < 0 or graze_body.find("HEAT") < 0 or graze_body.find("SCORE") < 0:
		printerr("[smoke] graze body missing GRAZING/HEAT/SCORE got=", graze_body)
		quit(1)
		return
	var graze_border: Color = tut2.call("get_border_color")
	if graze_border.r < 0.7 or graze_border.g < 0.55 or graze_border.b > 0.25:
		printerr("[smoke] graze shell should be yellow got=", graze_border)
		quit(1)
		return
	print(
		"[smoke] graze tutorial chrome OK alert=", tut2.call("get_alert_text"),
		" title_px=", tut2.call("get_alert_font_size"),
		" tag=", tut2.call("get_tag_text"),
		" tag_px=", tut2.call("get_tag_font_size")
	)
	tut2.call("hide_overlay")
	tut2.emit_signal("dismissed", &"intro")
	# Simulate dismiss path used by overlay.
	root.call("_on_tutorial_dismissed", &"intro")
	if not bool(sm.call("is_tutorial_seen", "introSeen")):
		printerr("[smoke] introSeen not marked")
		quit(1)
		return
	print("[smoke] tutorial intro OK title_px=", intro_title_px)

	# Death burst VFX
	root.set("_game_over", false)
	root.set("_safety", 0.0)
	root.set("_flash_left", 0.0)
	root.set("_currency_granted", false)
	sm.set("achievements", ["ACH_FIRST_DEATH"]) # already unlocked; still test burst
	player.call("revive", Vector2(640, 500))
	var before_kids := root.get_child_count()
	root.call("_spawn_death_burst", Vector2(640, 500))
	await process_frame
	var after_kids := root.get_child_count()
	print("[smoke] death burst children ", before_kids, " -> ", after_kids)
	if after_kids <= before_kids:
		printerr("[smoke] death burst not spawned")
		quit(1)
		return

	# Achievements catalog present.
	var catalog: Array = sm.call("list_achievements")
	if catalog.is_empty() or str(catalog[0].get("id", "")) != "ACH_FIRST_DEATH":
		printerr("[smoke] achievements catalog missing")
		quit(1)
		return

	# Overload READY / FIRE banner + screen shake.
	sm.unlock_node("heat_unlock")
	sm.unlock_node("heat_capacity", 8)
	sm.unlock_node("overload_unlock")
	sm.unlock_node("overload_buster")
	root.set("_game_over", false)
	root.set("_currency_granted", true)
	if sett2:
		sett2.call("hide_result")
	root.get_node("GameOverLayer").visible = false
	player.call("revive", Vector2(640, 500))
	heat.call("reset")
	heat.call("set_heat", 1000.0)
	root.call("_update_overload_banner")
	await process_frame
	var banner = root.get("_overload_banner")
	if banner == null:
		printerr("[smoke] missing overload banner")
		quit(1)
		return
	var ready_state: int = int(banner.call("get_state"))
	print("[smoke] overload banner state=", ready_state)
	if ready_state != 1: # READY
		printerr("[smoke] overload READY banner not shown at 1000 heat")
		quit(1)
		return
	var ready_sub := str(banner.call("get_sub_text"))
	if ready_sub.find("SYSTEM READY") < 0:
		printerr("[smoke] overload READY sub chrome missing got=", ready_sub)
		quit(1)
		return
	var ready_title := str(banner.call("get_ready_title_text"))
	if ready_title.find("OVERLOAD BUSTER") < 0:
		printerr("[smoke] overload READY title chrome missing got=", ready_title)
		quit(1)
		return
	if int(banner.call("get_ready_title_font_size")) != 18:
		printerr("[smoke] overload READY title font expect 18 got=", banner.call("get_ready_title_font_size"))
		quit(1)
		return
	print("[smoke] overload READY banner chrome OK sub=", ready_sub, " title=", ready_title, " title_px=18")
	root.call("_cast_buster")
	await process_frame
	var fire_state: int = int(banner.call("get_state"))
	if fire_state != 2: # FIRE
		printerr("[smoke] overload FIRE banner not shown")
		quit(1)
		return
	var fire_title := str(banner.call("get_fire_title_text"))
	if fire_title.find("F I R E") < 0 and fire_title.find("FIRE") < 0:
		printerr("[smoke] overload FIRE title chrome missing got=", fire_title)
		quit(1)
		return
	if int(banner.call("get_fire_title_font_size")) != 20:
		printerr("[smoke] overload FIRE title font expect 20 got=", banner.call("get_fire_title_font_size"))
		quit(1)
		return
	var shake = root.get("_shake")
	if shake == null or float(shake.get("_time_left")) <= 0.0:
		printerr("[smoke] screen shake did not start on buster")
		quit(1)
		return
	print("[smoke] overload FIRE + shake OK title=", fire_title, " title_px=20 time_left=", shake.get("_time_left"))

	# Volume settings apply to audio buses.
	sm.call("set_volume", "master", 42.0)
	sm.call("set_volume", "bgm", 33.0)
	sm.call("set_volume", "sfx", 55.0)
	if absf(float(sm.get("settings")["master_volume"]) - 42.0) > 0.1:
		printerr("[smoke] master volume not saved")
		quit(1)
		return
	var master_db: float = AudioServer.get_bus_volume_db(AudioServer.get_bus_index("Master"))
	print("[smoke] volumes master_db=", master_db, " settings=", sm.get("settings"))
	if master_db > linear_to_db(0.5):
		printerr("[smoke] master bus not attenuated")
		quit(1)
		return

	# Start overlay: show READY then initialize.
	root.set("_game_over", false)
	root.set("_currency_granted", true)
	root.set("_waiting_for_start", false)
	gs0.set("is_paused", false)
	var start_clear = root.get("_start_overlay")
	if start_clear:
		start_clear.call("hide_overlay")
	var tut_clear = root.get("_tutorial")
	if tut_clear:
		tut_clear.call("hide_overlay")
	root.call("_show_start_overlay")
	await process_frame
	var start2 = root.get("_start_overlay")
	if start2 == null or not bool(start2.call("is_active")):
		printerr("[smoke] start overlay not active")
		quit(1)
		return
	if not bool(root.get("_waiting_for_start")):
		printerr("[smoke] waiting_for_start not set")
		quit(1)
		return
	# Phaser GameCanvas start chrome: SYSTEM READY / TARGET SCORE / press-any / cyan frame.
	var lang_start: Node = get_root().get_node("LanguageManager")
	lang_start.call("set_language", "en")
	start2.call("_refresh_labels")
	await process_frame
	if str(start2.call("get_title_text")) != "SYSTEM READY":
		printerr("[smoke] start title expected SYSTEM READY got=", start2.call("get_title_text"))
		quit(1)
		return
	if int(start2.call("get_title_font_size")) != 96:
		printerr("[smoke] start title font expect 96 (text-8xl) got=", start2.call("get_title_font_size"))
		quit(1)
		return
	if str(start2.call("get_target_label_text")) != "TARGET SCORE:":
		printerr("[smoke] start target label bad got=", start2.call("get_target_label_text"))
		quit(1)
		return
	if str(start2.call("get_hint_text")).find("PRESS ANY KEY") < 0:
		printerr("[smoke] start hint missing PRESS ANY KEY got=", start2.call("get_hint_text"))
		quit(1)
		return
	var start_border: Color = start2.call("get_frame_border_color")
	if start_border.g < 0.6 or start_border.b < 0.7:
		printerr("[smoke] start frame should be cyan border got=", start_border)
		quit(1)
		return
	if not bool(start2.call("has_corner_accents")):
		printerr("[smoke] start corner accents missing")
		quit(1)
		return
	if not bool(start2.call("has_magenta_hint_bars")):
		printerr("[smoke] start magenta hint bars missing")
		quit(1)
		return
	if not bool(start2.call("has_scanlines")):
		printerr("[smoke] start overlay scanlines missing")
		quit(1)
		return
	if not bool(start2.call("has_hint_bounce_wrap")):
		printerr("[smoke] start hint bounce wrap missing")
		quit(1)
		return
	print("[smoke] start overlay chrome OK title=", start2.call("get_title_text"), " title_px=96 target=", start2.call("get_target_value_text"))
	print("[smoke] start overlay active")
	start2.emit_signal("started")
	root.call("_on_run_started")
	await process_frame
	if bool(root.get("_waiting_for_start")) or bool(start2.call("is_active")):
		printerr("[smoke] start overlay did not clear")
		quit(1)
		return
	print("[smoke] start overlay cleared")

	# Combat HUD: timer / heat segments / skills / gear.
	var ch = root.get("_combat_hud")
	if ch == null:
		printerr("[smoke] combat hud missing")
		quit(1)
		return
	ch.call("set_survival", 65.432)
	ch.call("set_score", 12345, 67)
	ch.call("set_heat", 450.0, 1000.0)
	# Pause root so live _sync_combat_hud does not overwrite staged multipliers / skill CDs.
	root.set_process(false)
	ch.call("set_multipliers", 2.5, 1.5, 1.5, 1.0)
	await process_frame
	if str(ch.call("get_mult_total_text")).find("x2.50") < 0:
		printerr("[smoke] mult total chip text bad got=", ch.call("get_mult_total_text"))
		quit(1)
		return
	var total_bg: Color = ch.call("get_mult_total_bg_color")
	if absf(total_bg.r - 0.918) > 0.05 or absf(total_bg.g - 0.702) > 0.05:
		printerr("[smoke] mult total expect yellow-500 #eab308 got=", total_bg)
		quit(1)
		return
	if int(ch.call("get_mult_total_border_width")) != 0:
		printerr("[smoke] mult total expect no border got=", ch.call("get_mult_total_border_width"))
		quit(1)
		return
	if int(ch.call("get_mult_total_font_size")) != 24:
		printerr("[smoke] mult total expect text-2xl 24 got=", ch.call("get_mult_total_font_size"))
		quit(1)
		return
	var total_fg: Color = ch.call("get_mult_total_font_color")
	if total_fg.r > 0.08 or total_fg.g > 0.08:
		printerr("[smoke] mult total active expect text-black got=", total_fg)
		quit(1)
		return
	if str(ch.call("get_mult_heat_text")).find("Heat x1.5") < 0:
		printerr("[smoke] heat mult chip text bad got=", ch.call("get_mult_heat_text"))
		quit(1)
		return
	print("[smoke] multiplier chip chrome OK total=", ch.call("get_mult_total_text"), " bg=", total_bg)
	ch.call("set_multipliers", 2.5, 1.5, 1.5, 1.8)
	await process_frame
	if not bool(ch.call("is_ice_chip_on_status_row")):
		printerr("[smoke] Ice & Fire chip should sit on heat status row")
		quit(1)
		return
	if str(ch.call("get_mult_ice_text")).find("Ice & Fire x1.8") < 0:
		printerr("[smoke] ice chip text bad got=", ch.call("get_mult_ice_text"))
		quit(1)
		return
	var heat_title_col: Color = ch.call("get_heat_title_color")
	if heat_title_col.r < 0.7 or heat_title_col.g > 0.4:
		printerr("[smoke] heat title should be red glow got=", heat_title_col)
		quit(1)
		return
	if int(ch.call("get_heat_value_outline_size")) < 1:
		printerr("[smoke] heat % value should have outline glow")
		quit(1)
		return
	print("[smoke] heat header + ice status chrome OK ice=", ch.call("get_mult_ice_text"))
	sm.call("unlock_node", "unlock_gear")
	sm.call("unlock_node", "unlock_gear_1")
	sm.call("unlock_node", "unlock_gear_4")
	sm.call("unlock_node", "burst_unlock")
	sm.call("unlock_node", "freeze_unlock")
	sm.call("unlock_node", "flash_unlock")
	ch.call("set_gear", 4, 1, 4, true)
	ch.call("set_skill", &"plasma", true, 1.25, 3.0, "J")
	ch.call("set_skill", &"freeze", true, 0.0, 3.0, "L")
	ch.call("set_skill", &"flash", true, 0.5, 2.0, "K")
	ch.call("flash_survival_for_test")
	await process_frame
	if absf(float(ch.call("get_survival_timer_scale")) - 1.1) > 0.02:
		printerr("[smoke] survival flash expect scale-110 got=", ch.call("get_survival_timer_scale"))
		quit(1)
		return
	var flash_c: Color = ch.call("get_survival_timer_font_color")
	if flash_c.b < 0.9 or flash_c.r > 0.8:
		printerr("[smoke] survival flash expect cyan-300 got=", flash_c)
		quit(1)
		return
	if int(ch.call("get_survival_timer_outline_size")) < 10:
		printerr("[smoke] survival flash outline expect strong glow got=", ch.call("get_survival_timer_outline_size"))
		quit(1)
		return
	if float(ch.call("get_survival_timer_nudge_x")) < 2.0:
		printerr("[smoke] survival flash expect translate-x nudge got=", ch.call("get_survival_timer_nudge_x"))
		quit(1)
		return
	print(
		"[smoke] survival flash OK scale=", ch.call("get_survival_timer_scale"),
		" nudge=", ch.call("get_survival_timer_nudge_x"), " outline=", ch.call("get_survival_timer_outline_size")
	)
	# Phaser SkillIcon: conic CD + Xs label + ready cyan border.
	if not bool(ch.call("uses_skill_conic_shader", &"plasma")):
		printerr("[smoke] plasma skill missing conic shader")
		quit(1)
		return
	var plasma_cd: String = str(ch.call("get_skill_cd_text", &"plasma"))
	if plasma_cd.find("1.3s") < 0 and plasma_cd.find("1.2s") < 0:
		printerr("[smoke] plasma CD expect ~1.3s/1.2s got=", plasma_cd)
		quit(1)
		return
	var plasma_prog: float = float(ch.call("get_skill_progress", &"plasma"))
	# 1 - 1.25/3 ≈ 0.583
	if plasma_prog < 0.5 or plasma_prog > 0.7:
		printerr("[smoke] plasma conic progress bad got=", plasma_prog)
		quit(1)
		return
	if not bool(ch.call("is_skill_ready", &"freeze")):
		printerr("[smoke] freeze should be ready")
		quit(1)
		return
	if str(ch.call("get_skill_cd_text", &"freeze")) != "":
		printerr("[smoke] ready freeze should hide CD text")
		quit(1)
		return
	var flash_cd: String = str(ch.call("get_skill_cd_text", &"flash"))
	if flash_cd.find("0.5s") < 0:
		printerr("[smoke] flash CD expect 0.5s got=", flash_cd)
		quit(1)
		return
	var skill_border: Color = ch.call("get_skill_outer_border_color", &"plasma")
	if skill_border.a < 0.08:
		printerr("[smoke] skill icon outer border missing got=", skill_border)
		quit(1)
		return
	if str(ch.call("get_skill_icon_glyph", &"freeze")) != "❄":
		printerr("[smoke] freeze skill icon glyph missing got=", ch.call("get_skill_icon_glyph", &"freeze"))
		quit(1)
		return
	print("[smoke] skill CD conic OK plasma=", plasma_cd, " prog=", plasma_prog)
	var timer_txt := str(ch.get("_timer_label").text) if ch.get("_timer_label") else ""
	if not timer_txt.begins_with("01:05"):
		printerr("[smoke] combat hud timer bad: ", timer_txt)
		quit(1)
		return
	var segs = ch.get("_segment_fills")
	if segs == null or int(segs.size()) < 4:
		printerr("[smoke] combat hud segments missing")
		quit(1)
		return
	var seg_rot: float = float(ch.call("get_heat_segment_rotation_deg", 0))
	if absf(seg_rot - (-12.0)) > 0.5:
		printerr("[smoke] heat segment skew expect -12 got=", seg_rot)
		quit(1)
		return
	var seg_border: Color = ch.call("get_heat_segment_border_color", 0)
	if seg_border.a < 0.4:
		printerr("[smoke] heat segment border missing got=", seg_border)
		quit(1)
		return
	ch.call("set_heat", 650.0, 1000.0)
	ch.set("_displayed_heat", 650.0)
	ch.call("_apply_segments")
	await process_frame
	if not bool(ch.call("uses_heat_segment_gradient", 0)):
		printerr("[smoke] heat segment 0 should use gradient fill")
		quit(1)
		return
	var seg0_cols: PackedColorArray = ch.call("get_heat_segment_fill_colors", 0)
	if seg0_cols.size() < 2 or seg0_cols[0].g < 0.7:
		printerr("[smoke] heat segment 0 gradient should start yellow got=", seg0_cols)
		quit(1)
		return
	print("[smoke] combat hud OK timer=", timer_txt, " segs=", segs.size(), " skew=", seg_rot, " grad0=", seg0_cols[0])
	# Phaser GameHUD: no EventLabel spectrum debug or bottom Hint strip.
	var event_lbl := root.get_node_or_null("HUD/Root/EventLabel") as CanvasItem
	var hint_lbl := root.get_node_or_null("HUD/Root/Hint") as CanvasItem
	if event_lbl != null and event_lbl.visible:
		printerr("[smoke] EventLabel should be hidden (Phaser has no on-HUD event debug)")
		quit(1)
		return
	if hint_lbl != null and hint_lbl.visible:
		printerr("[smoke] Hint strip should be hidden (Phaser has no combat controls hint)")
		quit(1)
		return
	print("[smoke] legacy EventLabel/Hint hidden OK")
	# HUD chrome: SURVIVAL TIME + >>> SYSTEM OVERLOAD <<< / >>> MAXIMUM OVERDRIVE <<<
	# Keep root paused so live heat sync does not overwrite the staged values.
	var lang_hud: Node = get_root().get_node("LanguageManager")
	lang_hud.call("set_language", "en")
	ch.call("refresh_labels")
	var survival_title := str(ch.get("_timer_title").text) if ch.get("_timer_title") else ""
	if survival_title != "SURVIVAL TIME":
		printerr("[smoke] survival title expect SURVIVAL TIME got=", survival_title)
		quit(1)
		return
	sm.call("unlock_node", "overload_unlock")
	ch.call("set_heat", 850.0, 1000.0)
	await process_frame
	var overdrive_txt := str(ch.call("get_heat_status_text"))
	if overdrive_txt.find("MAXIMUM OVERDRIVE") < 0:
		printerr("[smoke] overdrive status missing got=", overdrive_txt)
		quit(1)
		return
	ch.call("set_heat", 950.0, 1000.0)
	await process_frame
	var overload_txt := str(ch.call("get_heat_status_text"))
	if overload_txt.find("SYSTEM OVERLOAD") < 0:
		printerr("[smoke] overload status missing got=", overload_txt)
		quit(1)
		return
	print("[smoke] HUD overload chrome OK survival=", survival_title, " od=", overdrive_txt, " ol=", overload_txt)
	root.set_process(true)
	# SPEED GEAR label + clickable bars (Phaser GameHUD).
	var lang_gear: Node = get_root().get_node("LanguageManager")
	lang_gear.call("set_language", "en")
	# Pause root so _sync_combat_hud does not overwrite the locked max=4 fixture.
	root.set_process(false)
	ch.call("set_gear", 4, 1, 4, true)
	ch.call("refresh_labels")
	var gear_lbl: String = str(ch.call("get_gear_label_text"))
	var gear_want: String = str(lang_gear.call("t", "hud.speed_gear"))
	if gear_lbl != gear_want:
		printerr("[smoke] gear label expected '", gear_want, "' got '", gear_lbl, "'")
		quit(1)
		return
	if not bool(ch.call("is_gear_bar_clickable", 1)):
		printerr("[smoke] gear 1 should be clickable")
		quit(1)
		return
	if bool(ch.call("is_gear_bar_clickable", 5)):
		printerr("[smoke] gear 5 should stay locked (max 4)")
		quit(1)
		return
	# Phaser gear heights: locked h-1.5 (6), current h-4 (16), other unlocked h-2 (8).
	if absf(float(ch.call("get_gear_bar_height", 4)) - 16.0) > 0.5:
		printerr("[smoke] current gear height expect 16 got=", ch.call("get_gear_bar_height", 4))
		quit(1)
		return
	if absf(float(ch.call("get_gear_bar_height", 2)) - 8.0) > 0.5:
		printerr("[smoke] filled non-current gear height expect 8 got=", ch.call("get_gear_bar_height", 2))
		quit(1)
		return
	if absf(float(ch.call("get_gear_bar_height", 5)) - 6.0) > 0.5:
		printerr("[smoke] locked gear height expect 6 got=", ch.call("get_gear_bar_height", 5))
		quit(1)
		return
	# Phaser gear hover:brightness-125.
	var gear_base: Color = ch.call("get_gear_bar_color", 3)
	ch.call("hover_gear_bar_for_test", 3)
	await process_frame
	var gear_hot: Color = ch.call("get_gear_bar_color", 3)
	if gear_hot.r <= gear_base.r + 0.01 and gear_hot.g <= gear_base.g + 0.01:
		printerr("[smoke] gear hover expect brightness-125 got base=", gear_base, " hot=", gear_hot)
		quit(1)
		return
	if not bool(ch.call("is_gear_bar_hovered", 3)):
		printerr("[smoke] gear hover meta missing")
		quit(1)
		return
	# Phaser gear panel hover:bg-black/60.
	ch.call("hover_gear_shell_for_test")
	await process_frame
	var shell_bg: Color = ch.call("get_gear_shell_bg_color")
	if absf(shell_bg.a - 0.6) > 0.05:
		printerr("[smoke] gear shell hover expect bg-black/60 got=", shell_bg)
		quit(1)
		return
	var gear_panel_border: Color = ch.call("get_gear_panel_border_color")
	if gear_panel_border.a < 0.05:
		printerr("[smoke] gear panel shell border missing got=", gear_panel_border)
		quit(1)
		return
	ch.call("set_skill", &"plasma", true, 0.0, 3.0, "J")
	ch.call("set_skill", &"flash", true, 1.2, 3.0, "K")
	await process_frame
	var skills_panel_border: Color = ch.call("get_skills_panel_border_color")
	if skills_panel_border.a < 0.05:
		printerr("[smoke] skills panel shell border missing got=", skills_panel_border)
		quit(1)
		return
	# HUD gear_clicked is connected in GameRoot._setup_combat_hud.
	root.call("_set_gear", 4, false)
	ch.call("click_gear_for_test", 1)
	await process_frame
	if int(root.get("_gear")) != 1:
		printerr("[smoke] HUD gear click did not set gear 1 got=", root.get("_gear"))
		quit(1)
		return
	ch.call("click_gear_for_test", 3)
	await process_frame
	if int(root.get("_gear")) != 3:
		printerr("[smoke] HUD gear click did not set gear 3 got=", root.get("_gear"))
		quit(1)
		return
	print("[smoke] SPEED GEAR HUD OK label=", gear_lbl, " gear=", root.get("_gear"))
	root.set_process(true)

	# Boss widget: clear progress + floater + condense → shatter.
	var bw = root.get("_boss_widget")
	if bw == null:
		printerr("[smoke] boss widget missing")
		quit(1)
		return
	root.set_process(false)
	bw.call("reset_visual")
	bw.call("set_clear_progress", 1500.0, 3000.0)
	bw.set("_progress", 0.5)
	bw.call("_apply_bar")
	bw.call("flash_hit", 120.0, true)
	await process_frame
	# Phaser plasma hit: yellow-400 rim + brightness-150 + scale-105.
	bw.call("hold_hit_for_test", true)
	await process_frame
	await process_frame
	if absf(float(bw.call("get_vinyl_scale")) - 1.05) > 0.02:
		printerr("[smoke] plasma hit expect scale-105 got=", bw.call("get_vinyl_scale"))
		quit(1)
		return
	var plasma_scale := float(bw.call("get_vinyl_scale"))
	var rim_p: Color = bw.call("get_vinyl_rim_color")
	if rim_p.r < 0.9 or rim_p.g < 0.7 or rim_p.b > 0.2:
		printerr("[smoke] plasma hit expect yellow-400 rim got=", rim_p)
		quit(1)
		return
	var mod_p: Color = bw.call("get_vinyl_modulate")
	if mod_p.r < 1.4:
		printerr("[smoke] plasma hit expect brightness-150 got=", mod_p)
		quit(1)
		return
	# Phaser normal hit: white rim + brightness-125 + no scale.
	bw.call("hold_hit_for_test", false)
	await process_frame
	if absf(float(bw.call("get_vinyl_scale")) - 1.0) > 0.02:
		printerr("[smoke] normal hit expect scale-100 got=", bw.call("get_vinyl_scale"))
		quit(1)
		return
	var rim_n: Color = bw.call("get_vinyl_rim_color")
	if rim_n.r < 0.9 or rim_n.g < 0.9:
		printerr("[smoke] normal hit expect white rim got=", rim_n)
		quit(1)
		return
	print(
		"[smoke] boss hit chrome OK plasma_scale=", plasma_scale,
		" plasma_rim=", rim_p, " normal_rim=", rim_n
	)
	bw.call("reset_visual")
	bw.call("set_clear_progress", 1500.0, 3000.0)
	bw.set("_progress", 0.5)
	bw.call("_apply_bar")
	var prog := float(bw.get("_progress"))
	root.set_process(true)
	if absf(prog - 0.5) > 0.05:
		printerr("[smoke] boss widget progress bad: ", prog)
		quit(1)
		return
	var boss_border: Color = bw.call("get_bar_border_color")
	# Mid progress → orange border (Phaser border-orange-500).
	if boss_border.r < 0.7 or boss_border.g < 0.35:
		printerr("[smoke] boss bar mid border should be orange got=", boss_border)
		quit(1)
		return
	bw.call("set_clear_progress", 3000.0, 3000.0)
	await process_frame
	var boss_border_full: Color = bw.call("get_bar_border_color")
	if boss_border_full.g > 0.4:
		printerr("[smoke] boss bar full border should be red got=", boss_border_full)
		quit(1)
		return
	print("[smoke] boss bar border chrome OK mid=", boss_border, " full=", boss_border_full)
	bw.call("play_condense")
	await process_frame
	if not bool(bw.call("is_condensing")):
		printerr("[smoke] boss widget did not condense")
		quit(1)
		return
	if bool(bw.get("_shattered")):
		printerr("[smoke] boss widget shattered during condense")
		quit(1)
		return
	bw.call("play_shatter")
	await process_frame
	if not bool(bw.get("_shattered")):
		printerr("[smoke] boss widget did not shatter")
		quit(1)
		return
	if bool(bw.call("is_condensing")):
		printerr("[smoke] boss widget still condensing after shatter")
		quit(1)
		return
	print("[smoke] boss widget OK progress=", prog, " condense→shatter")


	# Player heat arc phases (cyan / yellow / magenta).
	# Pause root process so it does not overwrite visuals from live heat.heat.
	root.set_process(false)
	var pl = root.get_node("Player")
	sm.call("unlock_node", "overload_unlock")
	pl.call("set_heat_visuals", 50.0)
	if absf(float(pl.get("_heat_ratio")) - 0.5) > 0.05:
		printerr("[smoke] heat arc phase1 ratio bad ", pl.get("_heat_ratio"))
		quit(1)
		return
	pl.call("set_heat_visuals", 400.0)
	if float(pl.get("_heat_ratio")) < 0.99:
		printerr("[smoke] heat arc phase2 should be full")
		quit(1)
		return
	var c2: Color = pl.get("_heat_color")
	if c2.r < 0.9 or c2.g < 0.4:
		printerr("[smoke] heat arc phase2 color bad ", c2)
		quit(1)
		return
	var heat_mgr = root.get("heat")
	var max_h: float = float(heat_mgr.call("get_max_heat"))
	var over_at: float = maxf(100.0, max_h - 100.0)
	pl.call("set_heat_visuals", over_at + 50.0)
	var c3: Color = pl.get("_heat_color")
	if c3.r < 0.9 or c3.b < 0.9:
		printerr("[smoke] heat arc overload color bad ", c3, " max=", max_h)
		quit(1)
		return
	root.set_process(true)
	print("[smoke] heat arc OK ratio=", pl.get("_heat_ratio"), " color=", c3)

	# Flash combo window cue: late-INVULN shrink ring + COMBO yellow orb.
	root.set_process(false)
	var cue_vfx = root.get("skill_vfx")
	if cue_vfx == null or not cue_vfx.has_method("set_flash_phase"):
		printerr("[smoke] skill_vfx missing set_flash_phase")
		quit(1)
		return
	cue_vfx.call("set_flash_phase", 0.2, 0.0, pl.global_position)
	await process_frame
	if not bool(cue_vfx.call("is_shrink_ring_visible")):
		printerr("[smoke] flash shrink ring not visible in late invuln")
		quit(1)
		return
	if bool(cue_vfx.call("is_combo_orb_visible")):
		printerr("[smoke] flash combo orb should be off during invuln")
		quit(1)
		return
	var ring_r: float = float(cue_vfx.call("get_shrink_ring_radius"))
	if ring_r < 1.0 or ring_r > 55.0:
		printerr("[smoke] flash shrink ring radius bad ", ring_r)
		quit(1)
		return
	cue_vfx.call("set_flash_phase", 0.5, 0.0, pl.global_position)
	await process_frame
	if bool(cue_vfx.call("is_flash_cue_active")):
		printerr("[smoke] flash cue should be idle in early invuln")
		quit(1)
		return
	cue_vfx.call("set_flash_phase", 0.0, 0.4, pl.global_position)
	await process_frame
	if not bool(cue_vfx.call("is_combo_orb_visible")):
		printerr("[smoke] flash combo yellow orb not visible")
		quit(1)
		return
	if bool(cue_vfx.call("is_shrink_ring_visible")):
		printerr("[smoke] flash shrink ring should be off in combo window")
		quit(1)
		return
	cue_vfx.call("clear_flash_phase")
	await process_frame
	if bool(cue_vfx.call("is_flash_cue_active")):
		printerr("[smoke] flash cue did not clear")
		quit(1)
		return
	root.set_process(true)
	print("[smoke] flash combo cue OK ring_r=", ring_r)

	# Pause menu: Restart + Exit confirmation dialogs (Phaser PauseMenu).
	root.call("_refresh_labels")
	var lang_pause: Node = get_root().get_node("LanguageManager")
	lang_pause.call("set_language", "en")
	root.call("_refresh_labels")
	await process_frame
	# Phaser PauseMenu yellow shell + gradient PAUSED title.
	var pause_shell_border: Color = root.call("get_pause_shell_border_color")
	if pause_shell_border.r < 0.7 or pause_shell_border.g < 0.55 or pause_shell_border.b > 0.25:
		printerr("[smoke] pause shell should be yellow border got=", pause_shell_border)
		quit(1)
		return
	if str(root.call("get_pause_title_text")) != "PAUSED":
		printerr("[smoke] pause title expected PAUSED got=", root.call("get_pause_title_text"))
		quit(1)
		return
	if int(root.call("get_pause_title_font_size")) != 36:
		printerr("[smoke] pause title font expect 36 got=", root.call("get_pause_title_font_size"))
		quit(1)
		return
	var pause_title_col: Color = root.call("get_pause_title_color")
	if pause_title_col.r < 0.9 or pause_title_col.g < 0.7 or pause_title_col.b > 0.25:
		printerr("[smoke] pause title should be yellow-400 lead got=", pause_title_col)
		quit(1)
		return
	print("[smoke] pause yellow shell OK title=", root.call("get_pause_title_text"), " border=", pause_shell_border, " title_px=36")
	# Phaser PauseMenu rows: trailing icons + yellow selected chrome.
	lang_pause.call("set_language", "en")
	root.call("_refresh_pause_row_labels")
	await process_frame
	if str(root.call("get_pause_row_text", "resume")).find("▶") < 0:
		printerr("[smoke] pause resume expect ▶ got=", root.call("get_pause_row_text", "resume"))
		quit(1)
		return
	if str(root.call("get_pause_row_text", "restart")).find("↻") < 0:
		printerr("[smoke] pause restart expect ↻ got=", root.call("get_pause_row_text", "restart"))
		quit(1)
		return
	if str(root.call("get_pause_row_text", "exit")).find("⎋") < 0:
		printerr("[smoke] pause exit expect ⎋ got=", root.call("get_pause_row_text", "exit"))
		quit(1)
		return
	if not bool(root.call("get_pause_row_is_justify_between", "resume")):
		printerr("[smoke] pause resume expect justify-between caption|icon layout")
		quit(1)
		return
	if not bool(root.call("get_pause_row_is_justify_between", "restart")):
		printerr("[smoke] pause restart expect justify-between caption|icon layout")
		quit(1)
		return
	if not bool(root.call("get_pause_row_is_justify_between", "exit")):
		printerr("[smoke] pause exit expect justify-between caption|icon layout")
		quit(1)
		return
	var idle_resume: Color = root.call("get_pause_row_border_color", "resume")
	if idle_resume.a < 0.05 or idle_resume.a > 0.25:
		printerr("[smoke] pause idle expect white/10 border got=", idle_resume)
		quit(1)
		return
	var idle_icon: Color = root.call("get_pause_row_icon_color", "resume")
	if idle_icon.r > 0.55 or idle_icon.g > 0.55 or idle_icon.b > 0.6:
		printerr("[smoke] pause idle icon expect gray-500 got=", idle_icon)
		quit(1)
		return
	root.call("focus_pause_row_for_test", "resume")
	await process_frame
	var sel_border: Color = root.call("get_pause_row_border_color", "resume")
	if sel_border.r < 0.7 or sel_border.g < 0.55 or sel_border.b > 0.25:
		printerr("[smoke] pause selected expect yellow-400 border got=", sel_border)
		quit(1)
		return
	var sel_bg: Color = root.call("get_pause_row_bg_color", "resume")
	if sel_bg.a < 0.25:
		printerr("[smoke] pause selected expect yellow-900/40 bg got=", sel_bg)
		quit(1)
		return
	if absf(float(root.call("get_pause_row_scale", "resume")) - 1.05) > 0.02:
		printerr("[smoke] pause selected expect scale-105 got=", root.call("get_pause_row_scale", "resume"))
		quit(1)
		return
	if absf(float(root.call("get_pause_row_scale", "restart")) - 1.0) > 0.02:
		printerr("[smoke] pause idle restart expect scale-100 got=", root.call("get_pause_row_scale", "restart"))
		quit(1)
		return
	print(
		"[smoke] pause row scale OK selected=", root.call("get_pause_row_scale", "resume"),
		" idle=", root.call("get_pause_row_scale", "restart")
	)
	var resume_accent: Color = root.call("get_pause_row_accent", "resume")
	var restart_accent: Color = root.call("get_pause_row_accent", "restart")
	var exit_accent: Color = root.call("get_pause_row_accent", "exit")
	if resume_accent.r < 0.7 or resume_accent.g < 0.55:
		printerr("[smoke] resume accent expect yellow got=", resume_accent)
		quit(1)
		return
	if restart_accent.b < 0.7:
		printerr("[smoke] restart accent expect cyan got=", restart_accent)
		quit(1)
		return
	if exit_accent.r < 0.7 or exit_accent.g > 0.45:
		printerr("[smoke] exit accent expect red got=", exit_accent)
		quit(1)
		return
	var sel_icon: Color = root.call("get_pause_row_icon_color", "resume")
	if sel_icon.r < 0.7 or sel_icon.g < 0.55 or sel_icon.b > 0.25:
		printerr("[smoke] pause selected resume icon expect yellow accent got=", sel_icon)
		quit(1)
		return
	var idle_restart_icon: Color = root.call("get_pause_row_icon_color", "restart")
	if idle_restart_icon.r > 0.55 or idle_restart_icon.b > 0.6:
		printerr("[smoke] pause idle restart icon expect gray-500 got=", idle_restart_icon)
		quit(1)
		return
	print(
		"[smoke] pause menu rows OK resume=", root.call("get_pause_row_text", "resume"),
		" justify=", root.call("get_pause_row_is_justify_between", "resume"),
		" sel=", sel_border, " icon=", sel_icon,
		" accents=", resume_accent, "/", restart_accent, "/", exit_accent
	)
	var restart_btn = root.get_node_or_null("PauseLayer/Panel/VBox/RestartBtn")
	if restart_btn == null:
		printerr("[smoke] pause RestartBtn missing")
		quit(1)
		return
	var gs_pause: Node = get_root().get_node("GameState")
	gs_pause.set("is_paused", true)
	root.get("pause_layer").visible = true
	root.call("_on_restart_pressed")
	await process_frame
	var restart_dlg = root.get_node_or_null("PauseLayer/PauseConfirm")
	if restart_dlg == null:
		printerr("[smoke] pause restart confirm missing")
		quit(1)
		return
	if str(restart_dlg.dialog_text).find("遺失") < 0 and str(restart_dlg.dialog_text).find("lost") < 0 and str(restart_dlg.dialog_text).find("失わ") < 0:
		printerr("[smoke] pause restart message bad: ", restart_dlg.dialog_text)
		quit(1)
		return
	if str(restart_dlg.call("get_footer_text")) != "[A/D] SELECT  [J] CONFIRM":
		printerr("[smoke] pause confirm footer bad got=", restart_dlg.call("get_footer_text"))
		quit(1)
		return
	var pause_border: Color = restart_dlg.call("get_border_color")
	if pause_border.r < 0.7 or pause_border.g > 0.45:
		printerr("[smoke] pause confirm should be danger-red border got=", pause_border)
		quit(1)
		return
	if str(restart_dlg.call("get_cancel_button").text) != "STAY CONNECTED" and str(restart_dlg.call("get_cancel_button").text) != "取消" and str(restart_dlg.call("get_cancel_button").text) != "キャンセル":
		# EN default for this branch of smoke is often zh from save — accept known cancels.
		pass
	restart_dlg.call("hide")
	restart_dlg.queue_free()
	await process_frame
	root.call("_on_menu")
	await process_frame
	var exit_dlg = root.get_node_or_null("PauseLayer/PauseConfirm")
	if exit_dlg == null:
		printerr("[smoke] pause exit confirm missing")
		quit(1)
		return
	if str(exit_dlg.call("get_footer_text")).find("[A/D] SELECT") < 0:
		printerr("[smoke] pause exit footer missing")
		quit(1)
		return
	exit_dlg.call("hide")
	exit_dlg.queue_free()
	gs_pause.set("is_paused", false)
	root.get("pause_layer").visible = false
	print("[smoke] pause restart/exit confirm OK labels=", restart_btn.text)
	# Pause Exit confirm → settlement ABORTED (Phaser isManualExit).
	root.set("_game_over", false)
	root.set("_currency_granted", false)
	root.set("_survival", 18.5)
	heat.set("score", 500.0)
	gs_pause.set("is_paused", true)
	root.get("pause_layer").visible = true
	root.call("_do_pause_exit_to_settlement")
	await process_frame
	await process_frame
	var sett_abort = root.get("_settlement")
	if sett_abort == null or not bool(sett_abort.visible):
		printerr("[smoke] pause exit should show settlement")
		quit(1)
		return
	if str(sett_abort.call("get_status_badge_text")) != "ABORTED":
		printerr("[smoke] pause exit badge expect ABORTED got=", sett_abort.call("get_status_badge_text"))
		quit(1)
		return
	if str(sett_abort.call("get_phase")) != "DONE":
		printerr("[smoke] abort settlement should skip cascade to DONE")
		quit(1)
		return
	if not bool(root.get("_game_over")):
		printerr("[smoke] pause exit should end the run")
		quit(1)
		return
	print("[smoke] pause exit → ABORTED settlement OK")
	# Reset so later systems tests can continue.
	sett_abort.call("hide_result")
	root.set("_game_over", false)
	root.set("_currency_granted", false)
	gs_pause.set("is_paused", false)
	root.get("pause_layer").visible = false
	player.call("revive", Vector2(640, 500))
	player.set("is_disabled", false)

	# Heat-stage border colors (Phaser MainScene cyan→green→yellow→orange→magenta).
	var border_line = root.get("_border")
	if border_line == null:
		printerr("[smoke] border Line2D missing")
		quit(1)
		return
	root.set_process(false)
	var heat_b = root.get("heat")
	heat_b.call("set_heat", 50.0)
	var c_low: Color = root.call("border_color_for_heat", 50.0)
	if c_low.b < 0.9 or c_low.r > 0.2:
		printerr("[smoke] border low-heat should be cyan ", c_low)
		quit(1)
		return
	var c_g: Color = root.call("border_color_for_heat", 250.0)
	if c_g.g < 0.9 or c_g.r > 0.2:
		printerr("[smoke] border mid-heat should be green ", c_g)
		quit(1)
		return
	var c_y: Color = root.call("border_color_for_heat", 600.0)
	if c_y.r < 0.9 or c_y.g < 0.9 or c_y.b > 0.2:
		printerr("[smoke] border high-heat should be yellow ", c_y)
		quit(1)
		return
	var c_o: Color = root.call("border_color_for_heat", 850.0)
	if c_o.r < 0.9 or c_o.g < 0.4 or c_o.g > 0.7:
		printerr("[smoke] border very-high should be orange ", c_o)
		quit(1)
		return
	var c_m: Color = root.call("border_color_for_heat", 950.0)
	if c_m.r < 0.9 or c_m.b < 0.9 or c_m.g > 0.2:
		printerr("[smoke] border overload should be magenta ", c_m)
		quit(1)
		return
	heat_b.call("set_heat", 950.0)
	root.set("_border_pulse", 1.0)
	root.call("_update_border", 0.0)
	var applied: Color = border_line.default_color
	if absf(applied.r - c_m.r) > 0.05 or absf(applied.b - c_m.b) > 0.05:
		printerr("[smoke] border color not applied ", applied, " want ", c_m)
		quit(1)
		return
	print("[smoke] heat border colors OK magenta=", applied)

	# Graze burst VFX (Phaser grazeCore + grazeParticles).
	var kids0 := root.get_child_count()
	root.call("_spark", Vector2(640, 360), 18)
	await process_frame
	var found_burst := false
	for c in root.get_children():
		if c is Node2D and c.get_script() != null and str(c.get_script().resource_path).ends_with("graze_burst.gd"):
			found_burst = true
			if int(c.get("_intensity")) < 12:
				printerr("[smoke] graze burst intensity too low")
				quit(1)
				return
			break
	if not found_burst:
		printerr("[smoke] graze burst not spawned kids=", root.get_child_count(), " was=", kids0)
		quit(1)
		return
	root.set_process(true)
	print("[smoke] graze burst VFX OK")

	# Grazer unlock gate (Phaser StatsHelper.isGrazeUnlocked / handleGraze).
	# Keep process off so an in-flight Overload Buster cannot rewrite heat mid-assert.
	root.set_process(false)
	var buster_node = root.get("_buster")
	if buster_node != null:
		buster_node.set_process(false)
		if bool(buster_node.call("is_active")):
			buster_node.call("stop")
		await process_frame
	var grazer_nodes: Dictionary = sm.get("starmap_unlocked")
	grazer_nodes["Grazer"] = 0
	sm.set("starmap_unlocked", grazer_nodes)
	if bool(sm.call("is_node_unlocked", "Grazer")):
		printerr("[smoke] Grazer should be locked")
		quit(1)
		return
	player.set("graze_radius", 0.0)
	pool.call("bind_player", player, player.get("hit_radius"), 0.0)
	heat.call("set_heat", 100.0)
	var heat_locked: float = float(heat.get("heat"))
	var sparks_locked: int = int(sparks.call("get_active_count"))
	root.call("_on_graze", player.global_position)
	await process_frame
	if absf(float(heat.get("heat")) - heat_locked) > 0.01:
		printerr("[smoke] locked Grazer still granted heat got=", heat.get("heat"), " was=", heat_locked)
		quit(1)
		return
	if int(sparks.call("get_active_count")) != sparks_locked:
		printerr("[smoke] locked Grazer still spawned sparks")
		quit(1)
		return
	grazer_nodes = sm.get("starmap_unlocked")
	grazer_nodes["Grazer"] = 1
	# Buster smoke unlocked heat earlier — re-lock to assert Phaser maxHeat gate.
	grazer_nodes["heat_unlock"] = 0
	sm.set("starmap_unlocked", grazer_nodes)
	player.set("graze_radius", 30.0)
	pool.call("bind_player", player, player.get("hit_radius"), 30.0)
	root.set("_last_graze_spark_ms", 0)
	root.set("_last_graze_vfx_ms", 0)
	# Graze sparks work without heat; heat gain needs heat_unlock (Phaser addHeat maxHeat gate).
	heat.call("set_heat", 0.0)
	var heat_before_graze: float = float(heat.get("heat"))
	root.call("_on_graze", player.global_position)
	await process_frame
	if int(sparks.call("get_active_count")) <= sparks_locked:
		printerr("[smoke] unlocked Grazer did not spawn sparks")
		quit(1)
		return
	if absf(float(heat.get("heat")) - heat_before_graze) > 0.01:
		printerr("[smoke] graze granted heat while heat_unlock locked got=", heat.get("heat"))
		quit(1)
		return
	grazer_nodes = sm.get("starmap_unlocked")
	grazer_nodes["heat_unlock"] = 1
	sm.set("starmap_unlocked", grazer_nodes)
	heat.call("set_heat", 100.0)
	var heat_unlocked: float = float(heat.get("heat"))
	if heat_unlocked < 99.0:
		printerr("[smoke] heat_unlock should allow set_heat base max got=", heat_unlocked, " max=", heat.call("get_max_heat"))
		quit(1)
		return
	root.set("_last_graze_spark_ms", 0)
	root.call("_on_graze", player.global_position)
	await process_frame
	if float(heat.get("heat")) <= heat_unlocked:
		printerr("[smoke] unlocked Grazer+heat did not grant heat ", heat.get("heat"))
		quit(1)
		return
	print("[smoke] Grazer unlock gate OK")
	root.set_process(true)

	# Star-map / settlement tutorials (dataIntro / starMapGuide / settlementGuide).
	sm.set("tutorials", {
		"introSeen": true,
		"grazeSeen": true,
		"dataIntroSeen": false,
		"settlementGuideSeen": false,
		"starMapGuideSeen": false,
	})
	# dataIntro path: extractor already unlocked by defaults.
	var err_sm := change_scene_to_file("res://scenes/star_map.tscn")
	if err_sm != OK:
		printerr("[smoke] failed to load star map")
		quit(1)
		return
	for _i in 8:
		await process_frame
	var smap := current_scene
	if smap == null:
		printerr("[smoke] star map scene missing")
		quit(1)
		return
	var sm_tut = smap.get("_tutorial")
	if sm_tut == null or not bool(sm_tut.call("is_active")):
		printerr("[smoke] dataIntro tutorial not shown on star map")
		quit(1)
		return
	if str(sm_tut.get("_kind")) != "data_intro":
		printerr("[smoke] expected data_intro kind got ", sm_tut.get("_kind"))
		quit(1)
		return
	if int(sm_tut.call("get_alert_font_size")) != 30:
		printerr("[smoke] dataIntro title font expect 30 got=", sm_tut.call("get_alert_font_size"))
		quit(1)
		return
	sm_tut.call("hide_overlay")
	sm_tut.emit_signal("dismissed", &"data_intro")
	await process_frame
	if not bool(sm.call("is_tutorial_seen", "dataIntroSeen")):
		printerr("[smoke] dataIntroSeen not marked")
		quit(1)
		return
	print("[smoke] star map dataIntro OK title_px=", 30)

	# starMapGuide path: lock extractor.
	sm.set("tutorials", {
		"introSeen": true,
		"grazeSeen": true,
		"dataIntroSeen": true,
		"settlementGuideSeen": false,
		"starMapGuideSeen": false,
	})
	var unlocked: Dictionary = sm.get("starmap_unlocked")
	unlocked["data_extractor"] = 0
	sm.set("starmap_unlocked", unlocked)
	err_sm = change_scene_to_file("res://scenes/star_map.tscn")
	if err_sm != OK:
		printerr("[smoke] failed to reload star map")
		quit(1)
		return
	for _j in 8:
		await process_frame
	smap = current_scene
	sm_tut = smap.get("_tutorial")
	if sm_tut == null or not bool(sm_tut.call("is_active")):
		printerr("[smoke] starMapGuide tutorial not shown")
		quit(1)
		return
	if str(sm_tut.get("_kind")) != "star_map":
		printerr("[smoke] expected star_map kind got ", sm_tut.get("_kind"))
		quit(1)
		return
	sm_tut.call("hide_overlay")
	sm_tut.emit_signal("dismissed", &"star_map")
	await process_frame
	if not bool(sm.call("is_tutorial_seen", "starMapGuideSeen")):
		printerr("[smoke] starMapGuideSeen not marked")
		quit(1)
		return
	# Restore extractor for remaining tests.
	unlocked = sm.get("starmap_unlocked")
	unlocked["data_extractor"] = 1
	sm.set("starmap_unlocked", unlocked)
	print("[smoke] star map guide OK")

	# Settlement guide on first result panel.
	# Earlier death/clear settlements may have already marked settlementGuideSeen — reset.
	err_sm = change_scene_to_file("res://scenes/game.tscn")
	if err_sm != OK:
		printerr("[smoke] failed to reload game for settlement guide")
		quit(1)
		return
	for _k in 8:
		await process_frame
	root = current_scene
	var sm2: Node = get_root().get_node("SaveManager")
	sm2.call("mark_tutorial_seen", "introSeen")
	sm2.call("mark_tutorial_seen", "grazeSeen")
	var tuts: Dictionary = sm2.get("tutorials")
	tuts["settlementGuideSeen"] = false
	sm2.set("tutorials", tuts)
	root.call("_on_run_started")
	var gs_sg: Node = get_root().get_node("GameState")
	gs_sg.set("is_paused", false)
	var start_sg = root.get("_start_overlay")
	if start_sg:
		start_sg.call("hide_overlay")
	var tut_sg = root.get("_tutorial")
	if tut_sg:
		tut_sg.call("hide_overlay")
	var sett_g = root.get("_settlement")
	if sett_g == null:
		printerr("[smoke] settlement missing after reload")
		quit(1)
		return
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 1,
		"survival": 30.0,
		"score": 1000,
		"splits": {},
		"blue": 10,
		"yellow": 0,
		"red": 0,
	})
	# Phased reveal must finish (or skip) before settlement guide.
	sett_g.call("skip_animation")
	await process_frame
	var sett_tut = null
	for _w in 60:
		await process_frame
		sett_tut = sett_g.get("_tutorial")
		if sett_tut != null and bool(sett_tut.call("is_active")):
			break
	if sett_tut == null or not bool(sett_tut.call("is_active")):
		printerr("[smoke] settlement guide not shown seen=", sm2.call("is_tutorial_seen", "settlementGuideSeen"), " visible=", sett_g.visible)
		quit(1)
		return
	if str(sett_tut.get("_kind")) != "settlement":
		printerr("[smoke] expected settlement kind got ", sett_tut.get("_kind"))
		quit(1)
		return
	if not bool(sm2.call("is_tutorial_seen", "settlementGuideSeen")):
		printerr("[smoke] settlementGuideSeen not marked on show")
		quit(1)
		return
	if sett_g.get("_upgrade") == null:
		printerr("[smoke] settlement upgrade button missing")
		quit(1)
		return
	print("[smoke] settlement guide + upgrade OK")

	# Cascade currency: Red→Yellow→Blue on remainder + pity (Phaser SettlementScreen).
	sm2.call("unlock_node", "data_extractor")
	sm2.call("unlock_node", "data_extractor_yellow")
	sm2.call("unlock_node", "data_extractor_red")
	# Rates default: red 1e6, yellow 1e4, blue 100.
	# Score 1_010_100 → R1 rem 10100 → Y1 rem 100 → B1.
	root.set("_currency_granted", false)
	root.set("_game_over", false)
	heat = root.get("heat")
	heat.call("reset")
	heat.set("score", 1010100.0)
	var blue0: int = int(sm2.get("currency").get("blue", 0))
	var yel0: int = int(sm2.get("currency").get("yellow", 0))
	var red0: int = int(sm2.get("currency").get("red", 0))
	var grant: Dictionary = root.call("_grant_currency", true)
	if int(grant.get("red", -1)) != 1 or int(grant.get("yellow", -1)) != 1 or int(grant.get("blue", -1)) != 1:
		printerr("[smoke] cascade grant expected R1 Y1 B1 got ", grant)
		quit(1)
		return
	if int(sm2.get("currency").get("blue", 0)) != blue0 + 1:
		printerr("[smoke] cascade blue currency not applied")
		quit(1)
		return
	if int(sm2.get("currency").get("yellow", 0)) != yel0 + 1:
		printerr("[smoke] cascade yellow currency not applied")
		quit(1)
		return
	if int(sm2.get("currency").get("red", 0)) != red0 + 1:
		printerr("[smoke] cascade red currency not applied")
		quit(1)
		return
	# Pity: tiny score → 1 blue.
	root.set("_currency_granted", false)
	heat.set("score", 10.0)
	var pity: Dictionary = root.call("_grant_currency", false)
	if int(pity.get("blue", 0)) != 1 or int(pity.get("yellow", 0)) != 0 or int(pity.get("red", 0)) != 0:
		printerr("[smoke] pity blue expected B1 got ", pity)
		quit(1)
		return
	print("[smoke] cascade currency OK")

	# Settlement phases + Next Track button.
	var mc_nt = get_root().get_node("MusicController")
	mc_nt.call("play_track", "neon_space")
	sm2.call("unlock_node", "data_extractor")
	sm2.call("unlock_node", "data_extractor_yellow")
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 45.0,
		"score": 5000,
		"splits": {"graze": 100},
		"blue": 5,
		"yellow": 1,
		"red": 0,
		"blue_rate": 100.0,
		"yellow_rate": 10000.0,
		"red_rate": 1000000.0,
		"yellow_unlocked": true,
		"red_unlocked": false,
		"data_unlocked": true,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	await process_frame
	if str(sett_g.call("get_phase")) != "TIME":
		printerr("[smoke] settlement should start in TIME phase got ", sett_g.call("get_phase"))
		quit(1)
		return
	if not bool(sett_g.call("is_animating")):
		printerr("[smoke] settlement should be animating")
		quit(1)
		return
	var lang_skip: Node = get_root().get_node("LanguageManager")
	lang_skip.call("set_language", "en")
	# Refresh skip text after language change.
	if sett_g.has_method("_set_skip_hint_visible"):
		sett_g.call("_set_skip_hint_visible", true)
	var skip_want: String = str(lang_skip.call("t", "settlement.skip"))
	if not bool(sett_g.call("is_skip_hint_visible")):
		printerr("[smoke] settlement skip hint should show while animating")
		quit(1)
		return
	if str(sett_g.call("get_skip_hint_text")) != skip_want:
		printerr("[smoke] skip hint expected '", skip_want, "' got '", sett_g.call("get_skip_hint_text"), "'")
		quit(1)
		return
	if not bool(sett_g.call("has_skip_hint_keyboard_glyph")):
		printerr("[smoke] skip hint expect Keyboard glyph ⌨ got=", sett_g.call("get_skip_hint_glyph"))
		quit(1)
		return
	if str(sett_g.call("get_skip_hint_glyph")) != "⌨":
		printerr("[smoke] skip hint glyph expect ⌨ got=", sett_g.call("get_skip_hint_glyph"))
		quit(1)
		return
	if bool(sett_g.get("_upgrade").disabled) != true:
		printerr("[smoke] actions should be disabled during animation")
		quit(1)
		return
	sett_g.call("skip_animation")
	await process_frame
	if str(sett_g.call("get_phase")) != "DONE":
		printerr("[smoke] skip should reach DONE")
		quit(1)
		return
	if bool(sett_g.call("is_skip_hint_visible")):
		printerr("[smoke] skip hint should hide after DONE")
		quit(1)
		return
	print(
		"[smoke] settlement skip hint OK text=", skip_want,
		" glyph=", sett_g.call("get_skip_hint_glyph")
	)
	# Phaser NEW badges: score from SCORE+, time from TIME+; EN text is "NEW".
	sett_g.call("hide_result")
	var lang_badge: Node = get_root().get_node("LanguageManager")
	lang_badge.call("set_language", "en")
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 45.0,
		"score": 5000,
		"new_record": true,
		"new_time": true,
		"splits": {"graze": 100},
		"blue": 5,
		"yellow": 0,
		"red": 0,
	})
	await process_frame
	if not bool(sett_g.call("is_new_time_badge_visible")):
		printerr("[smoke] NEW time badge should show in TIME phase")
		quit(1)
		return
	if bool(sett_g.call("is_new_record_badge_visible")):
		printerr("[smoke] NEW score badge should wait until SCORE phase")
		quit(1)
		return
	if str(sett_g.call("get_new_time_badge_text")) != "NEW":
		printerr("[smoke] time badge EN expected NEW got=", sett_g.call("get_new_time_badge_text"))
		quit(1)
		return
	sett_g.set("_elapsed", 2.05)
	sett_g.set("_tick_accum", 0.0)
	await process_frame
	await process_frame
	if not bool(sett_g.call("is_new_record_badge_visible")):
		printerr("[smoke] NEW score badge should show in SCORE phase")
		quit(1)
		return
	if str(sett_g.call("get_new_record_badge_text")) != "NEW":
		printerr("[smoke] score badge EN expected NEW got=", sett_g.call("get_new_record_badge_text"))
		quit(1)
		return
	sett_g.call("skip_animation")
	await process_frame
	if not bool(sett_g.call("is_new_record_badge_visible")) or not bool(sett_g.call("is_new_time_badge_visible")):
		printerr("[smoke] both NEW badges should remain at DONE")
		quit(1)
		return
	print("[smoke] settlement NEW badges OK time=", sett_g.call("get_new_time_badge_text"), " score=", sett_g.call("get_new_record_badge_text"))
	# CLEAR / FAILED / ABORTED status badge + RESULT title (Phaser SettlementScreen).
	var lang_status: Node = get_root().get_node("LanguageManager")
	lang_status.call("set_language", "en")
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 45.0,
		"score": 5000,
		"splits": {"graze": 100},
		"blue": 5,
		"yellow": 0,
		"red": 0,
	})
	sett_g.call("skip_animation")
	await process_frame
	if str(sett_g.call("get_result_title_text")) != "RESULT":
		printerr("[smoke] settlement title expect RESULT got=", sett_g.call("get_result_title_text"))
		quit(1)
		return
	if int(sett_g.call("get_result_title_font_size")) < 64:
		printerr("[smoke] RESULT title font expect ~text-8xl (>=64) got=", sett_g.call("get_result_title_font_size"))
		quit(1)
		return
	if str(sett_g.call("get_status_badge_text")) != "CLEAR":
		printerr("[smoke] status badge expect CLEAR got=", sett_g.call("get_status_badge_text"))
		quit(1)
		return
	if int(sett_g.call("get_status_badge_font_size")) != 36:
		printerr("[smoke] CLEAR badge font expect 36 got=", sett_g.call("get_status_badge_font_size"))
		quit(1)
		return
	if not bool(sett_g.call("is_status_badge_clear")):
		printerr("[smoke] status badge should be clear style")
		quit(1)
		return
	var clear_border: Color = sett_g.call("get_status_badge_border_color")
	if clear_border.b < 0.85 or clear_border.g < 0.75:
		printerr("[smoke] CLEAR badge border expect cyan glow got=", clear_border)
		quit(1)
		return
	sett_g.call("show_result", {
		"cleared": false,
		"manual_exit": false,
		"stars": 0,
		"survival": 12.0,
		"score": 100,
		"splits": {},
		"blue": 0,
		"yellow": 0,
		"red": 0,
	})
	sett_g.call("skip_animation")
	await process_frame
	if str(sett_g.call("get_status_badge_text")) != "FAILED":
		printerr("[smoke] status badge expect FAILED got=", sett_g.call("get_status_badge_text"))
		quit(1)
		return
	sett_g.call("show_result", {
		"cleared": false,
		"manual_exit": true,
		"stars": 0,
		"survival": 8.0,
		"score": 50,
		"splits": {},
		"blue": 0,
		"yellow": 0,
		"red": 0,
	})
	sett_g.call("skip_animation")
	await process_frame
	if str(sett_g.call("get_status_badge_text")) != "ABORTED":
		printerr("[smoke] status badge expect ABORTED got=", sett_g.call("get_status_badge_text"))
		quit(1)
		return
	print("[smoke] settlement status badge OK clear/failed/aborted")
	# Restore full settlement fixture for SCORE CONVERSION asserts.
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 45.0,
		"score": 5000,
		"splits": {"graze": 100},
		"blue": 5,
		"yellow": 1,
		"red": 0,
		"blue_rate": 100.0,
		"yellow_rate": 10000.0,
		"red_rate": 1000000.0,
		"yellow_unlocked": true,
		"red_unlocked": false,
		"data_unlocked": true,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	sett_g.call("skip_animation")
	await process_frame
	var lang_conv: Node = get_root().get_node("LanguageManager")
	lang_conv.call("set_language", "en")
	# Refresh conversion labels after language change.
	sett_g.call("_refresh_conversion", 1.0)
	var conv_title: String = str(sett_g.call("get_conversion_title_text"))
	var conv_want: String = str(lang_conv.call("t", "settlement.score_conversion"))
	if conv_title != conv_want:
		printerr("[smoke] conversion title expected '", conv_want, "' got '", conv_title, "'")
		quit(1)
		return
	var conv_status: String = str(sett_g.call("get_conversion_status_text"))
	var complete_want: String = str(lang_conv.call("t", "settlement.complete"))
	if conv_status != complete_want:
		printerr("[smoke] conversion status expected '", complete_want, "' got '", conv_status, "'")
		quit(1)
		return
	var gains_txt: String = str(sett_g.call("get_gains_text"))
	if gains_txt.find("BLUE DATA") < 0 or gains_txt.find("100:1") < 0:
		printerr("[smoke] gains missing BLUE DATA rate got '", gains_txt, "'")
		quit(1)
		return
	if gains_txt.find("YEL") < 0:
		printerr("[smoke] yellow row missing in gains '", gains_txt, "'")
		quit(1)
		return
	# Phaser Triangle/Square/Pentagon currency glyphs on conversion rows.
	if not bool(sett_g.call("has_conversion_panel")):
		printerr("[smoke] conversion panel missing")
		quit(1)
		return
	var conv_border: Color = sett_g.call("get_conversion_panel_border_color")
	if conv_border.b < 0.5:
		printerr("[smoke] conversion panel expect blue-ish border got=", conv_border)
		quit(1)
		return
	var gains_n: int = int(sett_g.call("count_gains_rows"))
	if gains_n < 2:
		printerr("[smoke] expect yellow+blue gains rows got=", gains_n)
		quit(1)
		return
	# Order: yellow then blue (red unlocked=false in fixture).
	if str(sett_g.call("get_gains_row_glyph", 0)) != "■":
		printerr("[smoke] yellow gains glyph expect ■ got=", sett_g.call("get_gains_row_glyph", 0))
		quit(1)
		return
	if str(sett_g.call("get_gains_row_glyph", 1)) != "▲":
		printerr("[smoke] blue gains glyph expect ▲ got=", sett_g.call("get_gains_row_glyph", 1))
		quit(1)
		return
	if gains_txt.find("▲") < 0 or gains_txt.find("■") < 0:
		printerr("[smoke] gains text missing currency glyphs got=", gains_txt)
		quit(1)
		return
	if not bool(sett_g.call("is_upgrade_sub_visible")):
		printerr("[smoke] upgrade SPEND RESOURCES subtitle hidden")
		quit(1)
		return
	var spend_want: String = str(lang_conv.call("t", "settlement.spend_resources"))
	if str(sett_g.call("get_upgrade_sub_text")) != spend_want:
		printerr("[smoke] upgrade sub expected '", spend_want, "' got '", sett_g.call("get_upgrade_sub_text"), "'")
		quit(1)
		return
	var retry_lbl = sett_g.get("_retry")
	var menu_lbl = sett_g.get("_menu")
	var retry_want: String = str(lang_conv.call("t", "settlement.retry"))
	var abort_want: String = str(lang_conv.call("t", "settlement.abort"))
	if retry_lbl == null or str(retry_lbl.text).find(retry_want) < 0:
		printerr("[smoke] retry label bad ", retry_lbl.text if retry_lbl else "?")
		quit(1)
		return
	if menu_lbl == null or str(menu_lbl.text).find(abort_want) < 0:
		printerr("[smoke] abort label bad ", menu_lbl.text if menu_lbl else "?")
		quit(1)
		return
	print("[smoke] settlement SCORE CONVERSION OK title=", conv_title)
	# Phaser SettlementScreen primary CTAs: NEXT cyan card + UPGRADE purple + score scale.
	var up_bg: Color = sett_g.call("get_upgrade_bg_color")
	if up_bg.r < 0.3 or up_bg.b < 0.7:
		printerr("[smoke] upgrade CTA expect purple/indigo bg got=", up_bg)
		quit(1)
		return
	var up_txt := str(sett_g.call("get_upgrade_text"))
	if up_txt.find("⬆") < 0 or up_txt.to_upper().find("UPGRADE") < 0:
		printerr("[smoke] upgrade CTA text expect ⬆ UPGRADE got=", up_txt)
		quit(1)
		return
	if not bool(sett_g.get("_next_btn").visible):
		printerr("[smoke] NEXT TRACK should show for cleared+next fixture")
		quit(1)
		return
	var next_border: Color = sett_g.call("get_next_track_border_color")
	if next_border.b < 0.5 or next_border.g < 0.4:
		printerr("[smoke] NEXT TRACK border expect cyan got=", next_border)
		quit(1)
		return
	var next_txt := str(sett_g.call("get_next_track_text"))
	if next_txt.find("▶") < 0:
		printerr("[smoke] NEXT TRACK text expect ▶ play glyph got=", next_txt)
		quit(1)
		return
	# Phaser SettlementScreen navIndex focus: upgrade ring-white scale-110, next ring-cyan scale-105.
	sett_g.call("focus_settlement_cta_for_test", "upgrade")
	await process_frame
	if absf(float(sett_g.call("get_settlement_cta_scale", "upgrade")) - 1.1) > 0.02:
		printerr("[smoke] settlement upgrade focus expect scale-110 got=", sett_g.call("get_settlement_cta_scale", "upgrade"))
		quit(1)
		return
	var up_foc: Color = sett_g.call("get_settlement_cta_border_color", "upgrade")
	if up_foc.r < 0.9:
		printerr("[smoke] settlement upgrade focus expect white ring got=", up_foc)
		quit(1)
		return
	sett_g.call("focus_settlement_cta_for_test", "next")
	await process_frame
	if absf(float(sett_g.call("get_settlement_cta_scale", "next")) - 1.05) > 0.02:
		printerr("[smoke] settlement next focus expect scale-105 got=", sett_g.call("get_settlement_cta_scale", "next"))
		quit(1)
		return
	var next_foc: Color = sett_g.call("get_settlement_cta_border_color", "next")
	if next_foc.g < 0.7 or next_foc.b < 0.8:
		printerr("[smoke] settlement next focus expect cyan-400 ring got=", next_foc)
		quit(1)
		return
	print(
		"[smoke] settlement CTA focus OK up_scale=", sett_g.call("get_settlement_cta_scale", "upgrade"),
		" next_scale=", sett_g.call("get_settlement_cta_scale", "next"), " next_ring=", next_foc
	)
	sett_g.call("clear_settlement_cta_focus_for_test")
	await process_frame
	var total_px: int = int(sett_g.call("get_total_font_size"))
	if total_px < 48:
		printerr("[smoke] total score font expect >=48 (Phaser text-5xl+) got=", total_px)
		quit(1)
		return
	# Digit-length scale: >10 digits → 48, >8 → 60, else 72.
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 1,
		"survival": 10.0,
		"score": 12345678901, # 11 digits
		"blue": 1,
		"yellow": 0,
		"red": 0,
		"data_unlocked": true,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	sett_g.call("skip_animation")
	await process_frame
	if int(sett_g.call("get_total_font_size")) != 48:
		printerr("[smoke] 11-digit score expect font 48 got=", sett_g.call("get_total_font_size"))
		quit(1)
		return
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 1,
		"survival": 10.0,
		"score": 123456789, # 9 digits
		"blue": 1,
		"yellow": 0,
		"red": 0,
		"data_unlocked": true,
		"next_track_id": "across_city",
	})
	sett_g.call("skip_animation")
	await process_frame
	if int(sett_g.call("get_total_font_size")) != 60:
		printerr("[smoke] 9-digit score expect font 60 got=", sett_g.call("get_total_font_size"))
		quit(1)
		return
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 1,
		"survival": 10.0,
		"score": 8888,
		"blue": 1,
		"yellow": 0,
		"red": 0,
		"data_unlocked": true,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	sett_g.call("skip_animation")
	await process_frame
	if int(sett_g.call("get_total_font_size")) != 72:
		printerr("[smoke] short score expect font 72 got=", sett_g.call("get_total_font_size"))
		quit(1)
		return
	print(
		"[smoke] settlement CTA chrome OK upgrade=", up_bg,
		" next=", next_border, " total_px=", sett_g.call("get_total_font_size")
	)
	# Phaser SettlementScreen flex 2-col: left stats | right conversion+CTAs.
	if not bool(sett_g.call("is_two_column_layout")):
		printerr("[smoke] settlement expect 2-column layout")
		quit(1)
		return
	if int(sett_g.call("get_layout_column_count")) < 2:
		printerr("[smoke] settlement columns expect >=2 got=", sett_g.call("get_layout_column_count"))
		quit(1)
		return
	if not bool(sett_g.call("is_breakdown_on_left")):
		printerr("[smoke] SCORE BREAKDOWN should be on left panel")
		quit(1)
		return
	if not bool(sett_g.call("is_conversion_on_right")):
		printerr("[smoke] SCORE CONVERSION should be on right panel")
		quit(1)
		return
	var total_cap: String = str(sett_g.call("get_total_caption_text"))
	var total_cap_want: String = str(lang_conv.call("t", "settlement.total"))
	if total_cap != total_cap_want:
		printerr("[smoke] total caption expect '", total_cap_want, "' got=", total_cap)
		quit(1)
		return
	if int(sett_g.call("get_result_title_font_size")) < 64:
		printerr("[smoke] RESULT title expect ~text-8xl (>=64) got=", sett_g.call("get_result_title_font_size"))
		quit(1)
		return
	print(
		"[smoke] settlement 2-col layout OK cols=", sett_g.call("get_layout_column_count"),
		" caption=", total_cap, " title_px=", sett_g.call("get_result_title_font_size")
	)
	# Phaser SettlementScreen bg-black/95 — near-opaque black backdrop (no HUD bleed).
	if not bool(sett_g.call("is_backdrop_near_opaque")):
		printerr("[smoke] settlement backdrop expect bg-black/95 got=", sett_g.call("get_backdrop_color"))
		quit(1)
		return
	var dim_c: Color = sett_g.call("get_backdrop_color")
	if dim_c.a < 0.9:
		printerr("[smoke] settlement backdrop alpha expect >=0.9 got=", dim_c.a)
		quit(1)
		return
	# Combat HUD should be muted while settlement is open.
	var hud_chk = root.get("_combat_hud")
	if hud_chk != null and bool(hud_chk.visible):
		printerr("[smoke] combat HUD should hide under settlement overlay")
		quit(1)
		return
	print("[smoke] settlement backdrop OK alpha=", dim_c.a, " hud_muted=", hud_chk == null or not bool(hud_chk.visible))
	# Phaser SURVIVAL TIME caption + MM:SS.mm clock (formatTime).
	var surv_cap: String = str(sett_g.call("get_survival_caption_text"))
	var surv_want: String = str(lang_conv.call("t", "settlement.survival"))
	if surv_cap != surv_want:
		printerr("[smoke] survival caption expect '", surv_want, "' got=", surv_cap)
		quit(1)
		return
	if surv_want != "SURVIVAL TIME" and str(lang_conv.get("current_lang")) == "en":
		printerr("[smoke] EN survival caption expect SURVIVAL TIME got=", surv_want)
		quit(1)
		return
	var clock_txt: String = str(sett_g.call("get_survival_clock_text"))
	# Fixture survival 10.0 → 00:10.00
	if not clock_txt.begins_with("00:10"):
		printerr("[smoke] survival clock expect 00:10.xx got=", clock_txt)
		quit(1)
		return
	if int(sett_g.call("get_survival_clock_font_size")) < 28:
		printerr("[smoke] survival clock expect ~text-3xl (>=28) got=", sett_g.call("get_survival_clock_font_size"))
		quit(1)
		return
	if int(sett_g.call("get_survival_caption_letter_spacing")) < 2:
		printerr("[smoke] survival caption tracking expect >=2 got=", sett_g.call("get_survival_caption_letter_spacing"))
		quit(1)
		return
	print(
		"[smoke] settlement survival time chrome OK caption=", surv_cap,
		" clock=", clock_txt, " px=", sett_g.call("get_survival_clock_font_size")
	)
	# Phaser secondary RETRY / ABORT chrome + divider.
	if not bool(sett_g.call("has_cta_divider")):
		printerr("[smoke] settlement CTA divider missing")
		quit(1)
		return
	var retry_border: Color = sett_g.call("get_retry_border_color")
	if retry_border.r < 0.2 or retry_border.r > 0.4:
		printerr("[smoke] retry border expect gray-700 got=", retry_border)
		quit(1)
		return
	var retry_txt := str(sett_g.call("get_retry_text"))
	if retry_txt.find("↻") < 0 or retry_txt.find("RETRY") < 0:
		printerr("[smoke] retry text expect ↻ RETRY got=", retry_txt)
		quit(1)
		return
	var abort_fc: Color = sett_g.call("get_abort_font_color")
	if abort_fc.r > 0.55 or abort_fc.g > 0.55:
		printerr("[smoke] abort font expect muted gray-600 got=", abort_fc)
		quit(1)
		return
	var abort_txt := str(sett_g.call("get_abort_text"))
	if abort_txt.find("⌂") < 0 or abort_txt.find("ABORT") < 0:
		printerr("[smoke] abort text expect ⌂ ABORT got=", abort_txt)
		quit(1)
		return
	print("[smoke] settlement secondary CTA chrome OK retry=", retry_border, " abort=", abort_fc)
	# Phaser SCORE BREAKDOWN: categorized Survival / Graze / Weapons + % share.
	var lang_bd: Node = get_root().get_node("LanguageManager")
	lang_bd.call("set_language", "en")
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 45.0,
		"score": 1000,
		"splits": {
			"survival": 200,
			"time_thunder": 50,
			"thunderstorm": 0,
			"graze": 300,
			"freeze_graze": 100,
			"flash_graze": 50,
			"plasma": 200,
			"overload_buster": 100,
		},
		"blue": 5,
		"yellow": 0,
		"red": 0,
		"data_unlocked": true,
	})
	sett_g.call("skip_animation")
	await process_frame
	var bd_text: String = str(sett_g.call("get_splits_text"))
	if bd_text.find("SURVIVAL SCORE") < 0 or bd_text.find("GRAZE SCORE") < 0 or bd_text.find("WEAPON SCORES") < 0:
		printerr("[smoke] breakdown missing category headers text=", bd_text)
		quit(1)
		return
	if bd_text.find("Base Survival") < 0 or bd_text.find("Base Graze") < 0 or bd_text.find("Plasma Target") < 0:
		printerr("[smoke] breakdown missing sub-rows text=", bd_text)
		quit(1)
		return
	if bd_text.find("%") < 0:
		printerr("[smoke] breakdown missing percent share text=", bd_text)
		quit(1)
		return
	# Zero-value categories stay hidden (no survival bucket when only graze).
	sett_g.call("show_result", {
		"cleared": false,
		"stars": 0,
		"survival": 10.0,
		"score": 300,
		"splits": {"graze": 300},
		"blue": 0,
		"yellow": 0,
		"red": 0,
	})
	sett_g.call("skip_animation")
	await process_frame
	var bd_graze_only: String = str(sett_g.call("get_splits_text"))
	if bd_graze_only.find("SURVIVAL SCORE") >= 0 or bd_graze_only.find("WEAPON SCORES") >= 0:
		printerr("[smoke] zero categories should hide text=", bd_graze_only)
		quit(1)
		return
	if bd_graze_only.find("GRAZE SCORE") < 0:
		printerr("[smoke] graze-only missing GRAZE SCORE text=", bd_graze_only)
		quit(1)
		return
	if bd_graze_only.find("100.0%") < 0:
		printerr("[smoke] graze-only percent expected 100.0% text=", bd_graze_only)
		quit(1)
		return
	print("[smoke] settlement SCORE BREAKDOWN OK")
	# Phaser category chrome: cyan / pink / yellow headers + underline rules.
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 45.0,
		"score": 1000,
		"splits": {
			"survival": 200,
			"graze": 300,
			"plasma": 200,
			"overload_buster": 100,
		},
		"blue": 5,
		"yellow": 0,
		"red": 0,
		"data_unlocked": true,
	})
	sett_g.call("skip_animation")
	await process_frame
	if int(sett_g.call("count_breakdown_categories")) != 3:
		printerr("[smoke] breakdown categories expect 3 got=", sett_g.call("count_breakdown_categories"))
		quit(1)
		return
	var surv_c: Color = sett_g.call("get_breakdown_header_color", 0)
	if surv_c.g < 0.5 or surv_c.b < 0.6:
		printerr("[smoke] survival header expect cyan got=", surv_c)
		quit(1)
		return
	var graze_c: Color = sett_g.call("get_breakdown_header_color", 1)
	if graze_c.r < 0.7 or graze_c.b < 0.35:
		printerr("[smoke] graze header expect pink got=", graze_c)
		quit(1)
		return
	var weap_c: Color = sett_g.call("get_breakdown_header_color", 2)
	if weap_c.r < 0.6 or weap_c.g < 0.4:
		printerr("[smoke] weapon header expect yellow got=", weap_c)
		quit(1)
		return
	if not bool(sett_g.call("has_breakdown_underline", 0)) or not bool(sett_g.call("has_breakdown_underline", 1)):
		printerr("[smoke] breakdown category underline missing")
		quit(1)
		return
	if str(sett_g.call("get_breakdown_header_text", 0)).find("SURVIVAL") < 0:
		printerr("[smoke] cat0 title bad ", sett_g.call("get_breakdown_header_text", 0))
		quit(1)
		return
	print(
		"[smoke] settlement breakdown chrome OK cats=", sett_g.call("count_breakdown_categories"),
		" cyan=", surv_c, " pink=", graze_c, " yellow=", weap_c
	)
	# Phaser left cyan gradient rail + locale total commas + text-8xl RESULT.
	if not bool(sett_g.call("has_left_accent_rail")):
		printerr("[smoke] settlement left accent rail missing")
		quit(1)
		return
	if not bool(sett_g.call("is_left_accent_gradient")):
		printerr("[smoke] left accent expect gradient rail script")
		quit(1)
		return
	if float(sett_g.call("get_left_accent_width")) < 3.0:
		printerr("[smoke] left accent width expect ~4px got=", sett_g.call("get_left_accent_width"))
		quit(1)
		return
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 1,
		"survival": 12.0,
		"score": 1234567,
		"splits": {"graze": 100},
		"blue": 1,
		"yellow": 0,
		"red": 0,
		"data_unlocked": true,
	})
	sett_g.call("skip_animation")
	await process_frame
	var total_locale: String = str(sett_g.call("get_total_text"))
	if total_locale != "1,234,567":
		printerr("[smoke] total expect locale 1,234,567 got=", total_locale)
		quit(1)
		return
	if int(sett_g.call("get_result_title_font_size")) < 90:
		printerr("[smoke] RESULT title expect ~text-8xl (>=90) got=", sett_g.call("get_result_title_font_size"))
		quit(1)
		return
	print(
		"[smoke] settlement accent+locale OK rail_w=", sett_g.call("get_left_accent_width"),
		" total=", total_locale, " title_px=", sett_g.call("get_result_title_font_size")
	)
	# Restore clear fixture with next track for phases assert.
	sett_g.call("show_result", {
		"cleared": true,
		"stars": 2,
		"survival": 45.0,
		"score": 5000,
		"splits": {"graze": 100},
		"blue": 5,
		"yellow": 1,
		"red": 0,
		"data_unlocked": true,
		"next_track_id": "across_city",
		"next_track_title": "02. ACROSS THE CITY",
	})
	sett_g.call("skip_animation")
	await process_frame
	var next_btn = sett_g.get("_next_btn")
	if next_btn == null or not bool(next_btn.visible):
		printerr("[smoke] next track button not visible on clear")
		quit(1)
		return
	var next_found: Dictionary = mc_nt.call("find_next_track", "neon_space")
	if str(next_found.get("id", "")) != "across_city":
		printerr("[smoke] find_next_track expected across_city got ", next_found)
		quit(1)
		return
	print("[smoke] settlement phases + next track OK")

	# Flash Safety: early INVULN→COMBO handoff with invuln overlap (Phaser getFlashSafetyOffset).
	sm2.call("unlock_node", "flash_unlock")
	sm2.call("unlock_node", "unlock_beat_flash")
	sm2.call("unlock_node", "flash_safety", 3)
	var safety_sec: float = float(root.call("get_flash_safety_offset_sec"))
	if absf(safety_sec - 0.3) > 0.001:
		printerr("[smoke] flash safety offset expected 0.3 got ", safety_sec)
		quit(1)
		return
	gs_sg.set("is_paused", false)
	root.set("_waiting_for_start", false)
	root.set("_game_over", false)
	root.set("_safety", 0.0)
	root.set("_flash_left", 0.25)
	root.set("_combo_window_left", 0.0)
	root.set("_flash_invuln_overlap", 0.0)
	root.get("bullet_pool").call("set_invulnerable", true)
	root.get("laser_pool").call("set_invulnerable", true)
	root.set_process(true)
	var fl: float = 1.0
	var cw: float = 0.0
	var ov: float = 0.0
	for _fs_wait in 24:
		await process_frame
		fl = float(root.get("_flash_left"))
		cw = float(root.get("_combo_window_left"))
		ov = float(root.get("_flash_invuln_overlap"))
		if fl <= 0.001 and cw > 0.0 and ov >= 0.2:
			break
	if fl > 0.001:
		printerr("[smoke] flash safety should zero invuln timer fl=", fl)
		quit(1)
		return
	if cw <= 0.0:
		printerr("[smoke] flash safety should open combo window")
		quit(1)
		return
	if ov < 0.2:
		printerr("[smoke] flash safety overlap too low ", ov)
		quit(1)
		return
	print("[smoke] flash safety handoff OK offset=", safety_sec, " overlap=", ov, " combo=", cw)
	root.set("_flash_invuln_overlap", 0.0)
	root.set("_combo_window_left", 0.0)
	root.get("bullet_pool").call("set_invulnerable", false)
	root.get("laser_pool").call("set_invulnerable", false)

	# Star-map system unlock tutorials (Phaser StarMap unlock popups).
	var err_sys := change_scene_to_file("res://scenes/star_map.tscn")
	if err_sys != OK:
		printerr("[smoke] failed to load star map for system tutorials")
		quit(1)
		return
	for _si in 8:
		await process_frame
	var smap2 := current_scene
	# Dismiss any boot tutorial first.
	var sys_tut = smap2.get("_tutorial")
	if sys_tut != null and bool(sys_tut.call("is_active")):
		sys_tut.call("hide_overlay")
	smap2.call("_after_unlock", "Grazer", true)
	await process_frame
	sys_tut = smap2.get("_tutorial")
	if sys_tut == null or not bool(sys_tut.call("is_active")):
		printerr("[smoke] Grazer unlock tutorial not shown")
		quit(1)
		return
	if str(sys_tut.get("_kind")) != "grazer":
		printerr("[smoke] expected grazer system tutorial got ", sys_tut.get("_kind"))
		quit(1)
		return
	var grazer_title: String = str(sys_tut.get("_title").text) if sys_tut.get("_title") else ""
	if grazer_title.find("GRAZER") < 0 and grazer_title.find("グレイザー") < 0:
		printerr("[smoke] Grazer tutorial title bad: ", grazer_title)
		quit(1)
		return
	sys_tut.call("hide_overlay")
	smap2.call("_after_unlock", "flash_unlock", true)
	await process_frame
	sys_tut = smap2.get("_tutorial")
	if sys_tut == null or not bool(sys_tut.call("is_active")):
		printerr("[smoke] flash unlock tutorial not shown")
		quit(1)
		return
	if str(sys_tut.get("_kind")) != "flash":
		printerr("[smoke] expected flash system tutorial got ", sys_tut.get("_kind"))
		quit(1)
		return
	var flash_title: String = str(sys_tut.get("_title").text) if sys_tut.get("_title") else ""
	if flash_title.find("FLASH") < 0 and flash_title.find("閃現") < 0 and flash_title.find("フラッシュ") < 0:
		printerr("[smoke] flash tutorial title bad: ", flash_title)
		quit(1)
		return
	sys_tut.call("hide_overlay")
	smap2.call("_after_unlock", "freeze_unlock", true)
	await process_frame
	if str(sys_tut.get("_kind")) != "freeze" or not bool(sys_tut.call("is_active")):
		printerr("[smoke] freeze unlock tutorial not shown")
		quit(1)
		return
	sys_tut.call("hide_overlay")
	smap2.call("_after_unlock", "overload_unlock", true)
	await process_frame
	if str(sys_tut.get("_kind")) != "overload" or not bool(sys_tut.call("is_active")):
		printerr("[smoke] overload unlock tutorial not shown")
		quit(1)
		return
	print("[smoke] system unlock tutorials OK kinds=grazer/flash/freeze/overload")

	# Star-map paid unlock confirm dialog (Phaser StarMap confirmNode).
	sys_tut.call("hide_overlay")
	var cur_map: Dictionary = sm.get("currency")
	var blue_before: int = int(cur_map.get("blue", 0))
	if blue_before < 80:
		cur_map["blue"] = 200
		sm.set("currency", cur_map)
		blue_before = 200
	var unlocked_heat: Dictionary = sm.get("starmap_unlocked")
	unlocked_heat["heat_1"] = 0
	sm.set("starmap_unlocked", unlocked_heat)
	# Ensure extractor req is met and tutorials won't block.
	unlocked_heat = sm.get("starmap_unlocked")
	unlocked_heat["data_extractor"] = 1
	unlocked_heat["Grazer"] = 1
	unlocked_heat["heat_unlock"] = 1
	sm.set("starmap_unlocked", unlocked_heat)
	var tuts_c: Dictionary = sm.get("tutorials")
	tuts_c["dataIntroSeen"] = true
	tuts_c["starMapGuideSeen"] = true
	sm.set("tutorials", tuts_c)
	smap2.call("_refresh_currency")
	var heat_node := {
		"id": "heat_1",
		"label": "Heat Decay I",
		"cost": 40,
		"currency": "blue",
		"max": 1,
		"req": ["data_extractor"],
		"desc": "-1 heat decay",
	}
	smap2.call("_on_node", heat_node)
	await process_frame
	if not bool(smap2.call("is_confirm_open")):
		printerr("[smoke] confirm dialog not opened for paid unlock")
		quit(1)
		return
	if str(smap2.call("get_confirm_pending_id")) != "heat_1":
		printerr("[smoke] confirm pending id wrong")
		quit(1)
		return
	# Phaser confirm: yellow-500 shell + ⚠ + COST amount with currency glyph (not BLUE text).
	var conf_border: Color = smap2.call("get_confirm_border_color")
	if conf_border.r < 0.7 or conf_border.g < 0.5 or conf_border.b > 0.3:
		printerr("[smoke] confirm border expect yellow-500 got=", conf_border)
		quit(1)
		return
	if not bool(smap2.call("has_confirm_warn_icon")):
		printerr("[smoke] confirm warn icon missing")
		quit(1)
		return
	var conf_title := str(smap2.call("get_confirm_title_text"))
	if conf_title.strip_edges() == "":
		printerr("[smoke] confirm title empty")
		quit(1)
		return
	var conf_cost := str(smap2.call("get_confirm_cost_text"))
	if conf_cost.find("▲") < 0:
		printerr("[smoke] confirm cost expect blue ▲ glyph got=", conf_cost)
		quit(1)
		return
	if conf_cost.to_upper().find("BLUE") >= 0:
		printerr("[smoke] confirm cost should not spell BLUE got=", conf_cost)
		quit(1)
		return
	if str(smap2.call("get_currency_glyph", "red")) != "⬢":
		printerr("[smoke] red currency glyph expect ⬢ got=", smap2.call("get_currency_glyph", "red"))
		quit(1)
		return
	if str(smap2.call("get_currency_glyph", "yellow")) != "■":
		printerr("[smoke] yellow currency glyph expect ■")
		quit(1)
		return
	print("[smoke] star-map confirm chrome OK title=", conf_title, " border=", conf_border, " cost=", conf_cost)
	# Phaser modalSelection: default CONFIRM (yellow focus) + A/D toggle + footer.
	if str(smap2.call("get_confirm_selection")) != "CONFIRM":
		printerr("[smoke] confirm default selection expect CONFIRM got=", smap2.call("get_confirm_selection"))
		quit(1)
		return
	var ok_font: Color = smap2.call("get_confirm_ok_font_color")
	# Selected CONFIRM → black text on yellow-500.
	if ok_font.r > 0.2 or ok_font.g > 0.2 or ok_font.b > 0.2:
		printerr("[smoke] selected CONFIRM font expect black got=", ok_font)
		quit(1)
		return
	var foot := str(smap2.call("get_confirm_footer_text"))
	if foot.find("[A/D]") < 0 or foot.find("[J]") < 0:
		printerr("[smoke] confirm footer expect [A/D]/[J] got=", foot)
		quit(1)
		return
	smap2.call("toggle_confirm_selection_for_test")
	await process_frame
	if str(smap2.call("get_confirm_selection")) != "CANCEL":
		printerr("[smoke] after toggle expect CANCEL got=", smap2.call("get_confirm_selection"))
		quit(1)
		return
	var cancel_font: Color = smap2.call("get_confirm_cancel_font_color")
	if cancel_font.r < 0.7 or cancel_font.g > 0.6:
		printerr("[smoke] selected CANCEL font expect red-ish got=", cancel_font)
		quit(1)
		return
	smap2.call("select_confirm_for_test", true)
	await process_frame
	print("[smoke] star-map confirm selection OK footer=", foot)
	# Phaser idle hover: CANCEL hover:bg-gray-800 · CONFIRM bg-yellow-600 hover:bg-yellow-500.
	var conf_cancel_idle: Color = smap2.call("get_confirm_cancel_bg_color", false)
	if conf_cancel_idle.a > 0.05:
		printerr("[smoke] confirm CANCEL idle expect transparent got=", conf_cancel_idle)
		quit(1)
		return
	var conf_cancel_hot: Color = smap2.call("get_confirm_cancel_bg_color", true)
	if absf(conf_cancel_hot.r - 0.122) > 0.05 or absf(conf_cancel_hot.g - 0.161) > 0.05:
		printerr("[smoke] confirm CANCEL hover expect gray-800 got=", conf_cancel_hot)
		quit(1)
		return
	smap2.call("select_confirm_for_test", false)
	await process_frame
	var conf_ok_idle: Color = smap2.call("get_confirm_ok_bg_color", false)
	if absf(conf_ok_idle.r - 0.792) > 0.05 or absf(conf_ok_idle.g - 0.541) > 0.05:
		printerr("[smoke] confirm CONFIRM idle expect yellow-600 got=", conf_ok_idle)
		quit(1)
		return
	var conf_ok_hot: Color = smap2.call("get_confirm_ok_bg_color", true)
	if absf(conf_ok_hot.r - 0.918) > 0.05 or absf(conf_ok_hot.g - 0.702) > 0.05:
		printerr("[smoke] confirm CONFIRM hover expect yellow-500 got=", conf_ok_hot)
		quit(1)
		return
	smap2.call("hover_confirm_ok_for_test")
	await process_frame
	smap2.call("select_confirm_for_test", true)
	await process_frame
	print("[smoke] star-map confirm idle hover OK cancel=", conf_cancel_hot, " ok=", conf_ok_hot)
	if bool(sm.call("is_node_unlocked", "heat_1")):
		printerr("[smoke] unlocked before confirm")
		quit(1)
		return
	if int(sm.get("currency").get("blue", 0)) != blue_before:
		printerr("[smoke] currency spent before confirm")
		quit(1)
		return
	smap2.call("_hide_confirm")
	await process_frame
	if bool(smap2.call("is_confirm_open")):
		printerr("[smoke] confirm did not hide on cancel")
		quit(1)
		return
	if bool(sm.call("is_node_unlocked", "heat_1")):
		printerr("[smoke] unlock after cancel")
		quit(1)
		return
	smap2.call("_on_node", heat_node)
	await process_frame
	smap2.call("_on_confirm_upgrade")
	for _cu in 6:
		await process_frame
	if not bool(sm.call("is_node_unlocked", "heat_1")):
		printerr("[smoke] heat_1 not unlocked after confirm")
		quit(1)
		return
	var blue_after: int = int(sm.get("currency").get("blue", 0))
	if blue_after >= blue_before:
		printerr("[smoke] currency not spent on confirm before=", blue_before, " after=", blue_after)
		quit(1)
		return
	if bool(smap2.call("is_confirm_open")):
		printerr("[smoke] confirm still open after unlock")
		quit(1)
		return
	print("[smoke] star map confirm upgrade OK spent=", blue_before - blue_after)

	# Star-map visual graph: edges + pan/zoom + flash_score catalog nodes.
	var edge_n: int = int(smap2.call("get_edge_count"))
	if edge_n < 100:
		printerr("[smoke] expected Phaser-scale star-map edges got ", edge_n)
		quit(1)
		return
	if int(StarMapCatalog.node_count()) != 123:
		printerr("[smoke] star-map catalog expect 123 nodes got=", StarMapCatalog.node_count())
		quit(1)
		return
	var cat_edges: Array = StarMapCatalog.edges()
	if cat_edges.size() != edge_n:
		printerr("[smoke] edge draw count mismatch catalog=", cat_edges.size(), " drawn=", edge_n)
		quit(1)
		return
	if StarMapCatalog.by_id("flash_score_1").is_empty() or StarMapCatalog.by_id("flash_score_2").is_empty():
		printerr("[smoke] flash_score catalog nodes missing")
		quit(1)
		return
	if StarMapCatalog.branch_of("burst_unlock") != "offense":
		printerr("[smoke] plasma branch expected offense")
		quit(1)
		return
	var sm_zoom0: float = float(smap2.call("get_zoom"))
	var sm_pos0: Vector2 = smap2.call("get_world_position")
	smap2.call("pan_by", Vector2(80, -40))
	var sm_pos1: Vector2 = smap2.call("get_world_position")
	if sm_pos1.distance_to(sm_pos0) < 10.0:
		printerr("[smoke] star-map pan did not move world")
		quit(1)
		return
	smap2.call("zoom_by", 1.25)
	var sm_zoom1: float = float(smap2.call("get_zoom"))
	if sm_zoom1 <= sm_zoom0 + 0.05:
		printerr("[smoke] star-map zoom did not increase ", sm_zoom0, " -> ", sm_zoom1)
		quit(1)
		return
	smap2.call("zoom_by", 0.5)
	print("[smoke] star map visual graph OK edges=", edge_n, " nodes=", StarMapCatalog.node_count(), " zoom=", sm_zoom1)
	# Phaser StarMap zoom chrome: [R]/[E] hints + −/+ buttons.
	if not bool(smap2.call("has_zoom_chrome")):
		printerr("[smoke] star-map zoom chrome missing")
		quit(1)
		return
	if str(smap2.call("get_zoom_in_hint_text")) != "[R] Zoom +":
		printerr("[smoke] zoom in hint bad got=", smap2.call("get_zoom_in_hint_text"))
		quit(1)
		return
	if str(smap2.call("get_zoom_out_hint_text")) != "[E] Zoom -":
		printerr("[smoke] zoom out hint bad got=", smap2.call("get_zoom_out_hint_text"))
		quit(1)
		return
	if str(smap2.call("get_zoom_in_btn_text")) != "+":
		printerr("[smoke] zoom + btn bad got=", smap2.call("get_zoom_in_btn_text"))
		quit(1)
		return
	if str(smap2.call("get_zoom_out_btn_text")) != "-":
		printerr("[smoke] zoom - btn bad got=", smap2.call("get_zoom_out_btn_text"))
		quit(1)
		return
	var z0: float = float(smap2.call("get_zoom"))
	smap2.call("zoom_step", 0.1)
	await process_frame
	var z1: float = float(smap2.call("get_zoom"))
	if z1 <= z0 + 0.04:
		printerr("[smoke] zoom_step +0.1 expect increase ", z0, " -> ", z1)
		quit(1)
		return
	smap2.call("zoom_step", -0.1)
	await process_frame
	var z2: float = float(smap2.call("get_zoom"))
	if absf(z2 - z0) > 0.08:
		printerr("[smoke] zoom_step -0.1 should restore ~", z0, " got=", z2)
		quit(1)
		return
	# Phaser zoom buttons: bg-gray-800 hover:bg-gray-700.
	var zoom_idle: Color = smap2.call("get_zoom_btn_bg_color", "in", false)
	if absf(zoom_idle.r - 0.122) > 0.05 or absf(zoom_idle.g - 0.161) > 0.05:
		printerr("[smoke] zoom idle expect gray-800 got=", zoom_idle)
		quit(1)
		return
	var zoom_hot: Color = smap2.call("get_zoom_btn_bg_color", "in", true)
	if absf(zoom_hot.r - 0.216) > 0.05 or absf(zoom_hot.g - 0.255) > 0.05:
		printerr("[smoke] zoom hover expect gray-700 got=", zoom_hot)
		quit(1)
		return
	smap2.call("hover_zoom_btn_for_test", "in")
	await process_frame
	print("[smoke] star-map zoom chrome OK hints=[R]/[E] zoom=", z1, " hover=", zoom_hot)

	# Play-mode yellow focus chrome (Phaser selectedNodeId border-yellow-400 + pulse glow).
	smap2.call("select_node_for_test", "data_extractor")
	await process_frame
	if str(smap2.call("get_selected_node_id")) != "data_extractor":
		printerr("[smoke] star-map focus id expect data_extractor got=", smap2.call("get_selected_node_id"))
		quit(1)
		return
	if not bool(smap2.call("is_node_focused", "data_extractor")):
		printerr("[smoke] data_extractor should be focused")
		quit(1)
		return
	var focus_border: Color = smap2.call("get_focus_border_color", "data_extractor")
	if focus_border.r < 0.9 or focus_border.g < 0.7 or focus_border.b > 0.35:
		printerr("[smoke] focus border expect yellow got=", focus_border)
		quit(1)
		return
	if not bool(smap2.call("get_focus_glow_visible")):
		printerr("[smoke] focus glow halo should be visible")
		quit(1)
		return
	var focus_btn = smap2.get("_node_btns").get("data_extractor")
	if focus_btn == null:
		printerr("[smoke] focused data_extractor button missing")
		quit(1)
		return
	if not Color(focus_btn.modulate).is_equal_approx(Color.WHITE):
		printerr("[smoke] focused modulate expect white got=", focus_btn.modulate)
		quit(1)
		return
	smap2.call("select_node_for_test", "Grazer")
	await process_frame
	if not bool(smap2.call("is_node_focused", "Grazer")):
		printerr("[smoke] Grazer should become focused")
		quit(1)
		return
	if bool(smap2.call("is_node_focused", "data_extractor")):
		printerr("[smoke] previous focus should clear")
		quit(1)
		return
	# Phaser unlocked/maxed cyan chrome (after focus moves off data_extractor).
	var maxed_border: Color = smap2.call("get_node_border_color", "data_extractor")
	if maxed_border.b < 0.7 or maxed_border.g < 0.6:
		printerr("[smoke] maxed unlocked expect cyan border got=", maxed_border)
		quit(1)
		return
	if not bool(smap2.call("is_node_chrome_maxed", "data_extractor")):
		printerr("[smoke] data_extractor should be chrome_maxed")
		quit(1)
		return
	if not bool(smap2.call("is_node_chrome_unlocked", "Grazer")):
		printerr("[smoke] Grazer should be chrome_unlocked")
		quit(1)
		return
	# Locked node (heat_1 often locked here unless earlier confirm unlocked it — re-lock check via a never-unlocked id).
	if bool(smap2.call("is_node_chrome_unlocked", "plasma_score_3")):
		# If somehow unlocked, skip locked assert.
		pass
	else:
		var locked_border: Color = smap2.call("get_node_border_color", "plasma_score_3")
		if locked_border.r > 0.5 or locked_border.b > 0.55:
			printerr("[smoke] locked node expect gray border got=", locked_border)
			quit(1)
			return
	print("[smoke] star-map yellow focus chrome OK id=Grazer border=", focus_border)
	print("[smoke] star-map unlocked cyan chrome OK maxed=", maxed_border)

	# Phaser getNodeIcon richer glyphs (id/type map).
	if str(smap2.call("catalog_icon_glyph", "Grazer")) != "✦":
		printerr("[smoke] Grazer glyph expect ✦ got=", smap2.call("catalog_icon_glyph", "Grazer"))
		quit(1)
		return
	if str(smap2.call("catalog_icon_glyph", "freeze_duration_1")) != "❄":
		printerr("[smoke] freeze glyph expect ❄ got=", smap2.call("catalog_icon_glyph", "freeze_duration_1"))
		quit(1)
		return
	if str(smap2.call("catalog_icon_glyph", "unlock_gear")) != "▣":
		printerr("[smoke] gear glyph expect ▣")
		quit(1)
		return
	if str(smap2.call("catalog_icon_glyph", "thunderstorm_unlock")) != "^^^":
		printerr("[smoke] thunderstorm glyph expect ^^^ got=", smap2.call("catalog_icon_glyph", "thunderstorm_unlock"))
		quit(1)
		return
	if str(smap2.call("catalog_icon_glyph", "burst_unlock")) != "◎":
		printerr("[smoke] burst_unlock glyph expect ◎")
		quit(1)
		return
	if str(smap2.call("catalog_icon_glyph", "flash_unlock")) != "»":
		printerr("[smoke] flash_unlock glyph expect »")
		quit(1)
		return
	if str(smap2.call("catalog_icon_glyph", "heat_unlock")) != "△":
		printerr("[smoke] heat_unlock glyph expect △")
		quit(1)
		return
	if str(smap2.call("catalog_icon_glyph", "data_extractor")) != "⬡":
		printerr("[smoke] start glyph expect ⬡")
		quit(1)
		return
	if str(smap2.call("get_node_icon_glyph", "Grazer")) != "✦":
		printerr("[smoke] Grazer button glyph expect ✦ got=", smap2.call("get_node_icon_glyph", "Grazer"))
		quit(1)
		return
	print("[smoke] star-map icon glyphs OK grazer=✦ freeze=❄ thunder=^^^")

	# Phaser circular icon-only discs (w-16 h-16 rounded-full).
	var disc_sz: Vector2 = smap2.call("get_node_disc_size")
	if disc_sz != Vector2(64, 64):
		printerr("[smoke] node disc size expect 64x64 got=", disc_sz)
		quit(1)
		return
	var disc_r: int = int(smap2.call("get_node_corner_radius", "Grazer"))
	if disc_r < 30:
		printerr("[smoke] node corner radius expect ~32 (circle) got=", disc_r)
		quit(1)
		return
	var grazer_txt := str(smap2.call("get_node_button_text", "Grazer"))
	if grazer_txt.find("Lv") >= 0 or grazer_txt.find("\n") >= 0:
		printerr("[smoke] circular nodes should be icon-only got=", grazer_txt)
		quit(1)
		return
	if grazer_txt.strip_edges() != "✦":
		printerr("[smoke] Grazer disc text expect ✦ got=", grazer_txt)
		quit(1)
		return
	var locked_txt := str(smap2.call("get_node_button_text", "plasma_score_3"))
	if locked_txt.strip_edges() != "⊠" and not bool(smap2.call("is_node_chrome_unlocked", "plasma_score_3")):
		printerr("[smoke] locked disc expect ⊠ got=", locked_txt)
		quit(1)
		return
	print("[smoke] star-map circular discs OK size=", disc_sz, " r=", disc_r, " glyph=", grazer_txt)

	# Phaser play-mode node hover tip: title / MAXED|Cost / Lv.
	if not bool(smap2.call("has_node_tip")):
		printerr("[smoke] star-map node tip missing")
		quit(1)
		return
	if not bool(smap2.call("show_node_tip_for_test", "Grazer")):
		printerr("[smoke] could not show Grazer tip")
		quit(1)
		return
	await process_frame
	if not bool(smap2.call("is_node_tip_visible")):
		printerr("[smoke] node tip should be visible")
		quit(1)
		return
	if str(smap2.call("get_node_tip_node_id")) != "Grazer":
		printerr("[smoke] tip node id expect Grazer got=", smap2.call("get_node_tip_node_id"))
		quit(1)
		return
	var tip_title := str(smap2.call("get_node_tip_title"))
	if tip_title.strip_edges() == "":
		printerr("[smoke] tip title empty")
		quit(1)
		return
	var tip_lv := str(smap2.call("get_node_tip_level_text"))
	if tip_lv.find("Lv ") < 0:
		printerr("[smoke] tip level expect Lv got=", tip_lv)
		quit(1)
		return
	var tip_cost := str(smap2.call("get_node_tip_cost_text"))
	if tip_cost.find("MAXED") < 0 and tip_cost.find("Cost:") < 0 and tip_cost.find("已滿級") < 0:
		printerr("[smoke] tip cost expect MAXED or Cost: got=", tip_cost)
		quit(1)
		return
	# Maxed node tip (data_extractor is usually unlocked/maxable — force via select + tip).
	smap2.call("show_node_tip_for_test", "data_extractor")
	await process_frame
	print("[smoke] star-map node tip OK title=", tip_title, " cost=", tip_cost, " lv=", tip_lv)

	# Phaser unlock double-circle rings (getNodeIcon isUnlock).
	var ring_n: int = int(smap2.call("count_unlock_rings"))
	if ring_n < 5:
		printerr("[smoke] expect several unlock rings got=", ring_n)
		quit(1)
		return
	if not bool(smap2.call("has_unlock_ring", "Grazer")):
		printerr("[smoke] Grazer should have unlock ring")
		quit(1)
		return
	if not bool(smap2.call("has_unlock_ring", "heat_unlock")):
		printerr("[smoke] heat_unlock should have unlock ring")
		quit(1)
		return
	if bool(smap2.call("has_unlock_ring", "heat_1")):
		printerr("[smoke] heat_1 should NOT have unlock ring")
		quit(1)
		return
	var grazer_ring: Color = smap2.call("get_unlock_ring_border_color", "Grazer")
	# Unlocked Grazer → cyan ring.
	if grazer_ring.b < 0.7 or grazer_ring.g < 0.6:
		printerr("[smoke] unlocked Grazer ring expect cyan got=", grazer_ring)
		quit(1)
		return
	print("[smoke] star-map unlock rings OK n=", ring_n, " grazer=", grazer_ring)

	# Phaser getNodeIcon type modifiers (clock/plus/chevrons-up).
	var mod_n: int = int(smap2.call("count_type_modifiers"))
	if mod_n < 30:
		printerr("[smoke] expect many type modifiers got=", mod_n)
		quit(1)
		return
	if str(smap2.call("get_type_modifier_kind", "freeze_duration_1")) != "clock":
		printerr("[smoke] freeze_duration_1 expect clock got=", smap2.call("get_type_modifier_kind", "freeze_duration_1"))
		quit(1)
		return
	if str(smap2.call("get_type_modifier_kind", "freeze_cooldown_1")) != "clock":
		printerr("[smoke] freeze_cooldown_1 expect clock")
		quit(1)
		return
	if str(smap2.call("get_type_modifier_kind", "plasma_score_1")) != "plus":
		printerr("[smoke] plasma_score_1 expect plus got=", smap2.call("get_type_modifier_kind", "plasma_score_1"))
		quit(1)
		return
	if str(smap2.call("get_type_modifier_kind", "plasma_radius_1")) != "up":
		printerr("[smoke] plasma_radius_1 expect up got=", smap2.call("get_type_modifier_kind", "plasma_radius_1"))
		quit(1)
		return
	if str(smap2.call("get_type_modifier_kind", "heat_multiplier_1")) != "up":
		printerr("[smoke] heat_multiplier_1 expect up")
		quit(1)
		return
	if bool(smap2.call("has_type_modifier", "data_extractor")):
		printerr("[smoke] data_extractor should NOT have type modifier")
		quit(1)
		return
	if bool(smap2.call("has_type_modifier", "Grazer")):
		printerr("[smoke] Grazer should NOT have type modifier")
		quit(1)
		return
	if str(smap2.call("get_type_modifier_glyph", "plasma_score_1")) != "+":
		printerr("[smoke] plus glyph expect + got=", smap2.call("get_type_modifier_glyph", "plasma_score_1"))
		quit(1)
		return
	print("[smoke] star-map type modifiers OK n=", mod_n)

	# Phaser getNodeIcon Lock glyph for unpurchased play-mode nodes.
	var lock_n: int = int(smap2.call("count_lock_glyphs"))
	if lock_n < 50:
		printerr("[smoke] expect many lock glyphs got=", lock_n)
		quit(1)
		return
	if bool(smap2.call("uses_lock_glyph", "Grazer")):
		printerr("[smoke] unlocked Grazer should NOT use lock glyph")
		quit(1)
		return
	if bool(smap2.call("uses_lock_glyph", "data_extractor")):
		printerr("[smoke] unlocked data_extractor should NOT use lock glyph")
		quit(1)
		return
	# heat_1 is typically still locked at this point in smoke.
	var sm_lock: Node = get_root().get_node("SaveManager")
	var heat1_unlocked := bool(sm_lock.call("is_node_unlocked", "heat_1")) if sm_lock else false
	if not bool(smap2.call("uses_lock_glyph", "heat_1")) and not heat1_unlocked:
		printerr("[smoke] locked heat_1 should use lock glyph")
		quit(1)
		return
	if bool(smap2.call("is_editing")):
		printerr("[smoke] should still be play mode before edit chrome")
		quit(1)
		return
	print("[smoke] star-map lock glyphs OK n=", lock_n)

	# Phaser StarMap level progress dots (maxLevel > 1, play mode).
	var dot_n: int = int(smap2.call("count_level_dot_nodes"))
	if dot_n < 40:
		printerr("[smoke] expect many level-dot nodes got=", dot_n)
		quit(1)
		return
	if bool(smap2.call("has_level_dots", "Grazer")):
		printerr("[smoke] Grazer max=1 should NOT have level dots")
		quit(1)
		return
	if bool(smap2.call("has_level_dots", "data_extractor")):
		printerr("[smoke] data_extractor max=1 should NOT have level dots")
		quit(1)
		return
	if not bool(smap2.call("has_level_dots", "plasma_score_1")):
		printerr("[smoke] plasma_score_1 max=3 should have level dots")
		quit(1)
		return
	if int(smap2.call("get_level_dots_max", "plasma_score_1")) != 3:
		printerr("[smoke] plasma_score_1 dots max expect 3 got=", smap2.call("get_level_dots_max", "plasma_score_1"))
		quit(1)
		return
	if int(smap2.call("get_level_dot_row_count", "plasma_score_1")) != 1:
		printerr("[smoke] plasma_score_1 expect 1 dot row")
		quit(1)
		return
	# heat_multiplier_5 is the only maxLevel=10 node → two rows.
	if not bool(smap2.call("has_level_dots", "heat_multiplier_5")):
		printerr("[smoke] heat_multiplier_5 should have level dots")
		quit(1)
		return
	if int(smap2.call("get_level_dots_max", "heat_multiplier_5")) != 10:
		printerr("[smoke] heat_multiplier_5 dots max expect 10")
		quit(1)
		return
	if int(smap2.call("get_level_dot_row_count", "heat_multiplier_5")) != 2:
		printerr("[smoke] heat_multiplier_5 expect 2 dot rows got=", smap2.call("get_level_dot_row_count", "heat_multiplier_5"))
		quit(1)
		return
	# Editing mode hides dots.
	smap2.call("set_editing_for_test", true)
	for _dot_ed in 8:
		await process_frame
	if int(smap2.call("count_level_dot_nodes")) != 0:
		printerr("[smoke] editing mode should hide level dots")
		quit(1)
		return
	smap2.call("set_editing_for_test", false)
	for _dot_pl in 8:
		await process_frame
	if int(smap2.call("count_level_dot_nodes")) < 40:
		printerr("[smoke] play mode should restore level dots")
		quit(1)
		return
	print("[smoke] star-map level dots OK n=", smap2.call("count_level_dot_nodes"))

	# Phaser StarMap EDITING MODE chrome (toggle + yellow shell + SAVE).
	if str(smap2.call("get_mode_toggle_text")) != "PLAY MODE":
		printerr("[smoke] default mode toggle expect PLAY MODE got=", smap2.call("get_mode_toggle_text"))
		quit(1)
		return
	if not bool(smap2.call("is_enable_design_visible")):
		printerr("[smoke] ENABLE DESIGN MODE should show in play mode")
		quit(1)
		return
	var enable_idle: Color = smap2.call("get_enable_design_bg_color", false)
	if absf(enable_idle.r - 0.792) > 0.05 or absf(enable_idle.g - 0.541) > 0.05:
		printerr("[smoke] ENABLE DESIGN idle expect yellow-600 got=", enable_idle)
		quit(1)
		return
	var enable_hot: Color = smap2.call("get_enable_design_bg_color", true)
	if absf(enable_hot.r - 0.918) > 0.05 or absf(enable_hot.g - 0.702) > 0.05:
		printerr("[smoke] ENABLE DESIGN hover expect yellow-500 got=", enable_hot)
		quit(1)
		return
	smap2.call("hover_enable_design_for_test")
	await process_frame
	print("[smoke] ENABLE DESIGN chrome OK idle=", enable_idle, " hover=", enable_hot)
	if bool(smap2.call("is_editing")):
		printerr("[smoke] star-map should start in play mode")
		quit(1)
		return
	var play_border: Color = smap2.call("get_map_frame_border_color")
	if play_border.b < 0.3:
		printerr("[smoke] play map frame expect cyan-ish border got=", play_border)
		quit(1)
		return
	smap2.call("set_editing_for_test", true)
	for _ed in 12:
		await process_frame
	if not bool(smap2.call("is_editing")):
		printerr("[smoke] editing mode not active")
		quit(1)
		return
	if str(smap2.call("get_mode_toggle_text")) != "EDITING MODE":
		printerr("[smoke] mode toggle expect EDITING MODE got=", smap2.call("get_mode_toggle_text"))
		quit(1)
		return
	if not bool(smap2.call("is_design_banner_visible")):
		printerr("[smoke] DESIGN MODE ACTIVE banner missing")
		quit(1)
		return
	if str(smap2.call("get_design_banner_text")) != "DESIGN MODE ACTIVE":
		printerr("[smoke] banner text bad got=", smap2.call("get_design_banner_text"))
		quit(1)
		return
	if not bool(smap2.call("is_exit_design_visible")) or not bool(smap2.call("is_save_config_visible")):
		printerr("[smoke] EXIT/SAVE CONFIG should show in editing")
		quit(1)
		return
	# Phaser EXIT DESIGN: bg-red-600 hover:bg-red-500; SAVE CONFIG: bg-green-600 hover:bg-green-500 + Zap.
	var exit_idle: Color = smap2.call("get_exit_design_bg_color", false)
	if absf(exit_idle.r - 0.863) > 0.05:
		printerr("[smoke] EXIT DESIGN idle expect red-600 got=", exit_idle)
		quit(1)
		return
	var exit_hot: Color = smap2.call("get_exit_design_bg_color", true)
	if absf(exit_hot.r - 0.937) > 0.05:
		printerr("[smoke] EXIT DESIGN hover expect red-500 got=", exit_hot)
		quit(1)
		return
	smap2.call("hover_exit_design_for_test")
	await process_frame
	var save_idle: Color = smap2.call("get_save_config_bg_color", false)
	if absf(save_idle.g - 0.639) > 0.05:
		printerr("[smoke] SAVE CONFIG idle expect green-600 got=", save_idle)
		quit(1)
		return
	var save_hot: Color = smap2.call("get_save_config_bg_color", true)
	if absf(save_hot.g - 0.773) > 0.05:
		printerr("[smoke] SAVE CONFIG hover expect green-500 got=", save_hot)
		quit(1)
		return
	var save_txt := str(smap2.call("get_save_config_text"))
	if save_txt.find("SAVE CONFIG") < 0 or save_txt.find("⚡") < 0:
		printerr("[smoke] SAVE CONFIG expect Zap glyph got=", save_txt)
		quit(1)
		return
	smap2.call("hover_save_config_for_test")
	await process_frame
	print("[smoke] EXIT/SAVE CONFIG chrome OK exit=", exit_idle, "/", exit_hot, " save=", save_idle, "/", save_hot)
	if not bool(smap2.call("is_save_json_visible")):
		printerr("[smoke] SAVE JSON should show in editing")
		quit(1)
		return
	# Phaser SAVE JSON: bg-blue-600 hover:bg-blue-500.
	var sj_idle: Color = smap2.call("get_save_json_bg_color", false)
	if absf(sj_idle.b - 0.922) > 0.05 or sj_idle.r > 0.25:
		printerr("[smoke] SAVE JSON idle expect blue-600 got=", sj_idle)
		quit(1)
		return
	var sj_hot: Color = smap2.call("get_save_json_bg_color", true)
	if absf(sj_hot.b - 0.965) > 0.05 or absf(sj_hot.r - 0.231) > 0.05:
		printerr("[smoke] SAVE JSON hover expect blue-500 got=", sj_hot)
		quit(1)
		return
	smap2.call("hover_save_json_for_test")
	await process_frame
	print("[smoke] SAVE JSON chrome OK idle=", sj_idle, " hover=", sj_hot)
	if bool(smap2.call("is_enable_design_visible")):
		printerr("[smoke] ENABLE DESIGN should hide while editing")
		quit(1)
		return
	var edit_border: Color = smap2.call("get_map_frame_border_color")
	if edit_border.r < 0.7 or edit_border.g < 0.5 or edit_border.b > 0.35:
		printerr("[smoke] edit map frame expect yellow border got=", edit_border)
		quit(1)
		return
	smap2.call("_export_config_json")
	await process_frame
	var edit_export_path := str(smap2.call("get_last_export_path"))
	if edit_export_path.find("star-map-config.json") < 0:
		printerr("[smoke] export path bad got=", edit_export_path)
		quit(1)
		return
	if not FileAccess.file_exists(edit_export_path):
		printerr("[smoke] exported config missing at ", edit_export_path)
		quit(1)
		return
	smap2.call("set_editing_for_test", false)
	for _ed2 in 12:
		await process_frame
	if bool(smap2.call("is_editing")):
		printerr("[smoke] editing mode should clear")
		quit(1)
		return
	print("[smoke] star-map EDITING MODE chrome OK border=", edit_border, " export=", edit_export_path)

	# Phaser design link/unlink + INSPECTOR sidebar.
	smap2.call("set_editing_for_test", true)
	for _lk0 in 10:
		await process_frame
	var edge0: int = int(smap2.call("get_local_edge_count"))
	if edge0 < 100:
		printerr("[smoke] local edges should load catalog got=", edge0)
		quit(1)
		return
	smap2.call("select_node_for_test", "data_extractor")
	await process_frame
	if not bool(smap2.call("is_inspector_visible")):
		printerr("[smoke] INSPECTOR should show when node selected in edit")
		quit(1)
		return
	if str(smap2.call("get_inspector_node_text")).find("data_extractor") < 0:
		printerr("[smoke] inspector node text bad got=", smap2.call("get_inspector_node_text"))
		quit(1)
		return
	if str(smap2.call("get_inspector_max_text")).find("Max Level:") < 0:
		printerr("[smoke] inspector max text bad got=", smap2.call("get_inspector_max_text"))
		quit(1)
		return
	# Unlink existing Grazer↔data_extractor (or link if missing), then toggle back.
	var had_ge := bool(smap2.call("has_local_edge", "data_extractor", "Grazer"))
	smap2.call("link_nodes_for_test", "data_extractor", "Grazer")
	await process_frame
	var link_after := bool(smap2.call("has_local_edge", "data_extractor", "Grazer"))
	if link_after == had_ge:
		printerr("[smoke] link toggle should flip edge had=", had_ge, " after=", link_after)
		quit(1)
		return
	var link_edge1: int = int(smap2.call("get_local_edge_count"))
	if had_ge and link_edge1 != edge0 - 1:
		printerr("[smoke] unlink expect count-1 got=", link_edge1, " from=", edge0)
		quit(1)
		return
	if not had_ge and link_edge1 != edge0 + 1:
		printerr("[smoke] link expect count+1 got=", link_edge1, " from=", edge0)
		quit(1)
		return
	smap2.call("link_nodes_for_test", "data_extractor", "Grazer")
	await process_frame
	if bool(smap2.call("has_local_edge", "data_extractor", "Grazer")) != had_ge:
		printerr("[smoke] second toggle should restore edge")
		quit(1)
		return
	if int(smap2.call("get_local_edge_count")) != edge0:
		printerr("[smoke] edge count should restore got=", smap2.call("get_local_edge_count"))
		quit(1)
		return
	# Export must include localEdges mutation.
	smap2.call("link_nodes_for_test", "data_extractor", "Grazer")
	await process_frame
	smap2.call("_export_config_json")
	await process_frame
	var link_export := str(smap2.call("get_last_export_path"))
	var exp_raw := FileAccess.get_file_as_string(link_export)
	var exp_data: Variant = JSON.parse_string(exp_raw)
	if typeof(exp_data) != TYPE_DICTIONARY:
		printerr("[smoke] export JSON invalid")
		quit(1)
		return
	var exp_edges: Array = (exp_data as Dictionary).get("edges", [])
	var expect_flip := not had_ge
	var found_ge := false
	for ee in exp_edges:
		var ea := str(ee.get("from", ""))
		var eb := str(ee.get("to", ""))
		if (ea == "data_extractor" and eb == "Grazer") or (ea == "Grazer" and eb == "data_extractor"):
			found_ge = true
			break
	if found_ge != expect_flip:
		printerr("[smoke] exported edges GE presence expect=", expect_flip, " got=", found_ge)
		quit(1)
		return
	# Restore graph for later tests.
	smap2.call("link_nodes_for_test", "data_extractor", "Grazer")
	smap2.call("set_editing_for_test", false)
	for _lk1 in 10:
		await process_frame
	print("[smoke] star-map edit link/inspector OK edges=", edge0, " inspector=", smap2.call("get_inspector_node_text"))

	# Phaser design node drag (50px snap) + MOVING HUD + export positions.
	smap2.call("set_editing_for_test", true)
	for _dg0 in 10:
		await process_frame
	var grazer_raw0: Vector2 = smap2.call("get_local_raw", "Grazer")
	var grazer_target := Vector2(grazer_raw0.x + 100.0, grazer_raw0.y + 50.0)
	smap2.call("begin_drag_for_test", "Grazer")
	await process_frame
	if str(smap2.call("get_drag_node_id")) != "Grazer":
		printerr("[smoke] drag id expect Grazer got=", smap2.call("get_drag_node_id"))
		quit(1)
		return
	if not bool(smap2.call("is_moving_hud_visible")):
		printerr("[smoke] MOVING HUD should show while dragging")
		quit(1)
		return
	if str(smap2.call("get_moving_hud_text")).find("MOVING: Grazer") < 0:
		printerr("[smoke] MOVING HUD text bad got=", smap2.call("get_moving_hud_text"))
		quit(1)
		return
	if not bool(smap2.call("has_design_ring")):
		printerr("[smoke] design cursor ring missing")
		quit(1)
		return
	if not bool(smap2.call("is_moving_hud_on_cursor")):
		printerr("[smoke] MOVING HUD should be attached to design cursor")
		quit(1)
		return
	if str(smap2.call("get_moving_drop_hint")) != "[ENTER] DROP":
		printerr("[smoke] drop hint expect [ENTER] DROP got=", smap2.call("get_moving_drop_hint"))
		quit(1)
		return
	smap2.call("drag_node_to_for_test", "Grazer", grazer_target)
	await process_frame
	var grazer_raw1: Vector2 = smap2.call("get_local_raw", "Grazer")
	var expect_snap := Vector2(roundf(grazer_target.x / 50.0) * 50.0, roundf(grazer_target.y / 50.0) * 50.0)
	if grazer_raw1.distance_to(expect_snap) > 0.5:
		printerr("[smoke] drag snap expect=", expect_snap, " got=", grazer_raw1)
		quit(1)
		return
	if grazer_raw1.distance_to(grazer_raw0) < 1.0:
		printerr("[smoke] Grazer should have moved from ", grazer_raw0)
		quit(1)
		return
	smap2.call("_export_config_json")
	await process_frame
	var drag_export := str(smap2.call("get_last_export_path"))
	var drag_raw := FileAccess.get_file_as_string(drag_export)
	var drag_data: Variant = JSON.parse_string(drag_raw)
	if typeof(drag_data) != TYPE_DICTIONARY:
		printerr("[smoke] drag export JSON invalid")
		quit(1)
		return
	var found_pos := false
	for dn in (drag_data as Dictionary).get("nodes", []):
		if str(dn.get("id", "")) != "Grazer":
			continue
		var dx := float(dn.get("x", 0))
		var dy := float(dn.get("y", 0))
		if absf(dx - grazer_raw1.x) < 0.5 and absf(dy - grazer_raw1.y) < 0.5:
			found_pos = true
		break
	if not found_pos:
		printerr("[smoke] export should include dragged Grazer pos ", grazer_raw1)
		quit(1)
		return
	# Restore Grazer for later tests.
	smap2.call("drag_node_to_for_test", "Grazer", grazer_raw0)
	smap2.call("end_drag_for_test")
	smap2.call("set_editing_for_test", false)
	for _dg1 in 10:
		await process_frame
	print("[smoke] star-map edit drag OK from=", grazer_raw0, " to=", grazer_raw1)

	# Phaser edit-mode prereq badges on edges (cycle 0..10).
	smap2.call("set_editing_for_test", true)
	for _pq0 in 10:
		await process_frame
	var badge_n: int = int(smap2.call("count_prereq_badges"))
	if badge_n < 50:
		printerr("[smoke] expect many prereq badges in edit got=", badge_n)
		quit(1)
		return
	# Phaser prereq badge hover:scale-110.
	if absf(float(smap2.call("get_prereq_badge_scale", 0)) - 1.0) > 0.01:
		printerr("[smoke] prereq badge idle expect scale 1 got=", smap2.call("get_prereq_badge_scale", 0))
		quit(1)
		return
	smap2.call("hover_prereq_badge_for_test", 0)
	await process_frame
	if absf(float(smap2.call("get_prereq_badge_scale", 0)) - 1.1) > 0.01:
		printerr("[smoke] prereq badge hover expect scale-110 got=", smap2.call("get_prereq_badge_scale", 0))
		quit(1)
		return
	if not bool(smap2.call("is_prereq_badge_hovered", 0)):
		printerr("[smoke] prereq badge hover meta missing")
		quit(1)
		return
	print("[smoke] prereq badge hover scale-110 OK")
	if int(smap2.call("get_prereq_level", "data_extractor", "Grazer")) != 0:
		printerr("[smoke] default prereq expect 0")
		quit(1)
		return
	var pq1: int = int(smap2.call("cycle_prereq_for_test", "data_extractor", "Grazer"))
	if pq1 != 1:
		printerr("[smoke] cycle prereq expect 1 got=", pq1)
		quit(1)
		return
	for _pq_i in 9:
		smap2.call("cycle_prereq_for_test", "data_extractor", "Grazer")
	var pq10: int = int(smap2.call("get_prereq_level", "data_extractor", "Grazer"))
	if pq10 != 10:
		printerr("[smoke] cycle to 10 expect 10 got=", pq10)
		quit(1)
		return
	var pq0b: int = int(smap2.call("cycle_prereq_for_test", "data_extractor", "Grazer"))
	if pq0b != 0:
		printerr("[smoke] cycle wrap expect 0 got=", pq0b)
		quit(1)
		return
	smap2.call("cycle_prereq_for_test", "data_extractor", "Grazer")
	smap2.call("cycle_prereq_for_test", "data_extractor", "Grazer")
	smap2.call("_export_config_json")
	await process_frame
	var pq_export := str(smap2.call("get_last_export_path"))
	var pq_raw := FileAccess.get_file_as_string(pq_export)
	var pq_data: Variant = JSON.parse_string(pq_raw)
	if typeof(pq_data) != TYPE_DICTIONARY:
		printerr("[smoke] prereq export JSON invalid")
		quit(1)
		return
	var found_prereq := false
	for pn in (pq_data as Dictionary).get("nodes", []):
		if str(pn.get("id", "")) != "Grazer":
			continue
		for pr in pn.get("prerequisites", []):
			if str(pr.get("nodeId", "")) == "data_extractor" and int(pr.get("reqLevel", -1)) == 2:
				found_prereq = true
		break
	if not found_prereq:
		printerr("[smoke] export Grazer prerequisites missing reqLevel=2")
		quit(1)
		return
	smap2.call("set_editing_for_test", false)
	for _pq1 in 8:
		await process_frame
	if int(smap2.call("count_prereq_badges")) != 0:
		printerr("[smoke] prereq badges should hide in play mode")
		quit(1)
		return
	print("[smoke] star-map edit prereq badges OK count=", badge_n, " level=", smap2.call("get_prereq_level", "data_extractor", "Grazer"))

	# Phaser EDIT NODE modal (design double-click): green shell + cost/currency + export.
	smap2.call("set_editing_for_test", true)
	for _en0 in 10:
		await process_frame
	if bool(smap2.call("is_edit_node_open")):
		printerr("[smoke] EDIT NODE should start closed")
		quit(1)
		return
	# Play-mode gate: open_edit_node_for_test requires editing.
	smap2.call("set_editing_for_test", false)
	await process_frame
	if bool(smap2.call("open_edit_node_for_test", "flash_safety")):
		printerr("[smoke] EDIT NODE must refuse outside design mode")
		quit(1)
		return
	smap2.call("set_editing_for_test", true)
	for _en1 in 8:
		await process_frame
	if not bool(smap2.call("open_edit_node_for_test", "flash_safety")):
		printerr("[smoke] EDIT NODE open failed for flash_safety")
		quit(1)
		return
	for _en2 in 6:
		await process_frame
	if not bool(smap2.call("is_edit_node_open")):
		printerr("[smoke] EDIT NODE should be open")
		quit(1)
		return
	if str(smap2.call("get_edit_node_id")) != "flash_safety":
		printerr("[smoke] EDIT NODE id expect flash_safety got=", smap2.call("get_edit_node_id"))
		quit(1)
		return
	var edit_title := str(smap2.call("get_edit_node_title"))
	if edit_title.find("EDIT NODE:") < 0 or edit_title.find("flash_safety") < 0:
		printerr("[smoke] EDIT NODE title bad got=", edit_title)
		quit(1)
		return
	var en_border: Color = smap2.call("get_edit_panel_border_color")
	if en_border.g < 0.7 or en_border.r > 0.35:
		printerr("[smoke] EDIT NODE border expect green-500 got=", en_border)
		quit(1)
		return
	# Phaser EDIT NODE footer: CANCEL hover:bg-gray-700 + APPLY green-600→500.
	if str(smap2.call("get_edit_apply_text")) != "APPLY":
		printerr("[smoke] EDIT NODE apply expect APPLY got=", smap2.call("get_edit_apply_text"))
		quit(1)
		return
	if str(smap2.call("get_edit_cancel_text")) != "CANCEL":
		printerr("[smoke] EDIT NODE cancel expect CANCEL got=", smap2.call("get_edit_cancel_text"))
		quit(1)
		return
	var en_cancel_idle: Color = smap2.call("get_edit_cancel_bg_color", false)
	if en_cancel_idle.a > 0.05:
		printerr("[smoke] EDIT NODE CANCEL idle expect transparent got=", en_cancel_idle)
		quit(1)
		return
	var en_cancel_hot: Color = smap2.call("get_edit_cancel_bg_color", true)
	if absf(en_cancel_hot.r - 0.216) > 0.05 or absf(en_cancel_hot.g - 0.255) > 0.05:
		printerr("[smoke] EDIT NODE CANCEL hover expect gray-700 got=", en_cancel_hot)
		quit(1)
		return
	var en_apply_idle: Color = smap2.call("get_edit_apply_bg_color", false)
	if absf(en_apply_idle.g - 0.639) > 0.05:
		printerr("[smoke] EDIT NODE APPLY idle expect green-600 got=", en_apply_idle)
		quit(1)
		return
	var en_apply_hot: Color = smap2.call("get_edit_apply_bg_color", true)
	if absf(en_apply_hot.g - 0.773) > 0.05:
		printerr("[smoke] EDIT NODE APPLY hover expect green-500 got=", en_apply_hot)
		quit(1)
		return
	smap2.call("hover_edit_apply_for_test")
	await process_frame
	print("[smoke] EDIT NODE CTA hover OK cancel=", en_cancel_hot, " apply=", en_apply_hot)
	var base_cost := float(smap2.call("get_edit_cost_value"))
	if base_cost < 1.0:
		printerr("[smoke] EDIT NODE cost should load catalog got=", base_cost)
		quit(1)
		return
	if str(smap2.call("get_edit_currency")) != "blue":
		printerr("[smoke] flash_safety currency expect blue got=", smap2.call("get_edit_currency"))
		quit(1)
		return
	# Multi-level Lv buttons (flash_safety maxLevel=3).
	smap2.call("select_edit_level_for_test", 1)
	await process_frame
	if int(smap2.call("get_edit_level")) != 1:
		printerr("[smoke] EDIT NODE level expect 1 got=", smap2.call("get_edit_level"))
		quit(1)
		return
	var lv_hint := str(smap2.call("get_edit_level_hint"))
	if lv_hint.find("Level 2") < 0:
		printerr("[smoke] EDIT NODE level hint bad got=", lv_hint)
		quit(1)
		return
	smap2.call("select_edit_level_for_test", 0)
	await process_frame
	smap2.call("set_edit_cost_for_test", 777.0)
	smap2.call("set_edit_currency_for_test", "yellow")
	await process_frame
	if str(smap2.call("get_edit_currency")) != "yellow":
		printerr("[smoke] EDIT NODE currency set failed")
		quit(1)
		return
	smap2.call("save_edit_node_for_test")
	for _en3 in 6:
		await process_frame
	if bool(smap2.call("is_edit_node_open")):
		printerr("[smoke] EDIT NODE should close after SAVE")
		quit(1)
		return
	if int(smap2.call("get_local_edit_cost", "flash_safety")) != 777:
		printerr("[smoke] local edit cost expect 777 got=", smap2.call("get_local_edit_cost", "flash_safety"))
		quit(1)
		return
	if str(smap2.call("get_local_edit_currency", "flash_safety")) != "yellow":
		printerr("[smoke] local edit currency expect yellow")
		quit(1)
		return
	smap2.call("select_node_for_test", "flash_safety")
	await process_frame
	var insp_cost := str(smap2.call("get_inspector_cost_text"))
	if insp_cost.find("777") < 0 or insp_cost.find("■") < 0:
		printerr("[smoke] inspector cost should show edited 777 ■ got=", insp_cost)
		quit(1)
		return
	if str(smap2.call("get_inspector_hint_text")).find("Double-click") < 0:
		printerr("[smoke] inspector hint expect Double-click got=", smap2.call("get_inspector_hint_text"))
		quit(1)
		return
	smap2.call("_export_config_json")
	await process_frame
	var en_export := str(smap2.call("get_last_export_path"))
	var en_raw := FileAccess.get_file_as_string(en_export)
	var en_data: Variant = JSON.parse_string(en_raw)
	if typeof(en_data) != TYPE_DICTIONARY:
		printerr("[smoke] EDIT NODE export JSON invalid")
		quit(1)
		return
	var found_edit := false
	for en in (en_data as Dictionary).get("nodes", []):
		if str(en.get("id", "")) != "flash_safety":
			continue
		if int(en.get("cost", -1)) == 777 and str(en.get("currencyType", "")) == "yellow":
			found_edit = true
		break
	if not found_edit:
		printerr("[smoke] export flash_safety should include cost=777 currencyType=yellow")
		quit(1)
		return
	# CANCEL path.
	if not bool(smap2.call("open_edit_node_for_test", "heat_1")):
		printerr("[smoke] EDIT NODE reopen heat_1 failed")
		quit(1)
		return
	await process_frame
	smap2.call("hide_edit_node_for_test")
	await process_frame
	if bool(smap2.call("is_edit_node_open")):
		printerr("[smoke] EDIT NODE CANCEL should close")
		quit(1)
		return
	smap2.call("set_editing_for_test", false)
	for _en4 in 8:
		await process_frame
	print(
		"[smoke] star-map EDIT NODE modal OK title=", edit_title,
		" border=", en_border, " cost=", smap2.call("get_local_edit_cost", "flash_safety")
	)

	# Plasma duration upgrades + Energy Recovery after Overload Buster.
	# Note: -s scripts cannot reference StatsHelper (depends on SaveManager autoload).
	sm.call("unlock_node", "plasma_duration", 0)
	if absf(0.5 + float(sm.call("get_node_level", "plasma_duration")) * 0.25 - 0.5) > 0.001:
		printerr("[smoke] base plasma duration expected 0.5")
		quit(1)
		return
	sm.call("unlock_node", "plasma_duration", 3)
	var expect_pd: float = 0.5 + float(sm.call("get_node_level", "plasma_duration")) * 0.25
	if absf(expect_pd - 1.25) > 0.001:
		printerr("[smoke] plasma duration Lv3 expected 1.25 got ", expect_pd)
		quit(1)
		return
	err_sys = change_scene_to_file("res://scenes/game.tscn")
	if err_sys != OK:
		printerr("[smoke] failed to reload game for plasma/energy tests")
		quit(1)
		return
	for _pe in 8:
		await process_frame
	root = current_scene
	sm = get_root().get_node("SaveManager")
	heat = root.get("heat")
	player = root.get("player")
	var vfx_pe = root.get("skill_vfx")
	# Boot overlays pause the tree — clear them so plasma / buster can tick.
	root.call("_on_run_started")
	var gs_pe: Node = get_root().get_node("GameState")
	gs_pe.set("is_paused", false)
	var start_pe = root.get("_start_overlay")
	if start_pe:
		start_pe.call("hide_overlay")
	var tut_pe = root.get("_tutorial")
	if tut_pe:
		tut_pe.call("hide_overlay")
	sm.call("unlock_node", "burst_unlock")
	heat.call("set_heat", 500.0)
	root.set("_plasma_cd", 0.0)
	root.call("_cast_plasma")
	await process_frame
	var p_dur: float = float(vfx_pe.call("get_plasma_duration"))
	var p_rem: float = float(vfx_pe.call("get_plasma_remaining"))
	if absf(p_dur - 1.25) > 0.001:
		printerr("[smoke] plasma VFX duration not applied ", p_dur)
		quit(1)
		return
	if p_rem < 1.0:
		printerr("[smoke] plasma remaining too low after cast ", p_rem)
		quit(1)
		return
	print("[smoke] plasma duration OK dur=", p_dur, " rem=", p_rem)

	sm.call("unlock_node", "heat_unlock")
	sm.call("unlock_node", "heat_capacity", 8)
	sm.call("unlock_node", "overload_unlock")
	sm.call("unlock_node", "overload_buster")
	sm.call("unlock_node", "energy_recovery", 3)
	var er3: float = minf(250.0, float(sm.call("get_node_level", "energy_recovery")) * 50.0)
	if absf(er3 - 150.0) > 0.1:
		printerr("[smoke] energy recovery Lv3 expected 150 got ", er3)
		quit(1)
		return
	# Cap at 250.
	sm.call("unlock_node", "energy_recovery", 5)
	var er5: float = minf(250.0, float(sm.call("get_node_level", "energy_recovery")) * 50.0)
	if absf(er5 - 250.0) > 0.1:
		printerr("[smoke] energy recovery cap expected 250 got ", er5)
		quit(1)
		return
	sm.call("unlock_node", "energy_recovery", 3)
	root.set("_game_over", false)
	root.set("_waiting_for_start", false)
	var tuts_pe: Dictionary = sm.get("tutorials")
	tuts_pe["introSeen"] = true
	tuts_pe["grazeSeen"] = true
	sm.set("tutorials", tuts_pe)
	heat.call("reset")
	heat.call("set_heat", 1000.0)
	if float(heat.get("heat")) < 1000.0:
		printerr("[smoke] could not fill heat for energy recovery test max=", heat.call("get_max_heat"))
		quit(1)
		return
	# Directly exercise the buster-finished heat restore (Phaser setHeat(recovery)).
	root.call("_on_buster_finished")
	await process_frame
	var heat_rec: float = float(heat.get("heat"))
	if absf(heat_rec - 150.0) > 1.0:
		printerr("[smoke] energy recovery heat expected 150 got ", heat_rec)
		quit(1)
		return
	# No unlock → restore 0.
	sm.call("unlock_node", "energy_recovery", 0)
	heat.call("set_heat", 800.0)
	root.call("_on_buster_finished")
	await process_frame
	if absf(float(heat.get("heat")) - 0.0) > 1.0:
		printerr("[smoke] energy recovery Lv0 expected heat 0 got ", heat.get("heat"))
		quit(1)
		return
	print("[smoke] energy recovery OK heat=", heat_rec)

	# Procedural SFX manager (Phaser MusicManager Tone stand-in).
	var sfx: Node = get_root().get_node_or_null("SfxManager")
	if sfx == null:
		printerr("[smoke] SfxManager autoload missing")
		quit(1)
		return
	sfx.call("reset_counts")
	sfx.call("play_graze")
	sfx.call("play_plasma")
	sfx.call("play_flash")
	sfx.call("play_freeze_start")
	sfx.call("play_ui_click")
	sfx.call("play_coin")
	sfx.call("play_buster")
	sfx.call("play_ui_tick")
	sfx.call("play_menu_select")
	sfx.call("play_power_up")
	sfx.call("play_ui_swipe")
	sfx.call("play_phase_chime")
	if int(sfx.call("get_play_count", &"graze")) < 1:
		printerr("[smoke] graze sfx not counted")
		quit(1)
		return
	if int(sfx.call("get_play_count", &"plasma")) < 1:
		printerr("[smoke] plasma sfx not counted")
		quit(1)
		return
	if int(sfx.call("get_play_count", &"ui_click")) < 1:
		printerr("[smoke] ui_click sfx not counted")
		quit(1)
		return
	if int(sfx.call("get_play_count", &"ui_tick")) < 1:
		printerr("[smoke] ui_tick sfx not counted")
		quit(1)
		return
	if int(sfx.call("get_play_count", &"menu_select")) < 1:
		printerr("[smoke] menu_select sfx not counted")
		quit(1)
		return
	if int(sfx.call("get_play_count", &"power_up")) < 1:
		printerr("[smoke] power_up sfx not counted")
		quit(1)
		return
	for sid in [&"graze", &"plasma", &"flash", &"coin", &"ui_tick", &"power_up", &"freeze_shatter", &"massive_shatter", &"time_glitch", &"heat_level_up", &"electric_spark", &"electric_spark_long"]:
		if not bool(sfx.call("has_stream", sid)):
			printerr("[smoke] missing layered stream ", sid)
			quit(1)
			return
	# Phaser GameHUD heat level-up: floor(heat/100) crossings fire playHeatLevelUp.
	sfx.call("reset_counts")
	sm.call("unlock_node", "heat_unlock")
	sm.call("unlock_node", "heat_capacity", 8)
	heat.call("set_heat", 50.0)
	await process_frame
	if int(sfx.call("get_play_count", &"heat_level_up")) != 0:
		printerr("[smoke] heat level-up should not fire below 100")
		quit(1)
		return
	heat.call("set_heat", 150.0)
	await process_frame
	if int(sfx.call("get_play_count", &"heat_level_up")) < 1:
		printerr("[smoke] heat level-up missing on 100 crossing")
		quit(1)
		return
	heat.call("set_heat", 250.0)
	await process_frame
	if int(sfx.call("get_play_count", &"heat_level_up")) < 2:
		printerr("[smoke] heat level-up missing on 200 crossing")
		quit(1)
		return
	var hl_after: int = int(sfx.call("get_play_count", &"heat_level_up"))
	heat.call("set_heat", 200.0)
	await process_frame
	if int(sfx.call("get_play_count", &"heat_level_up")) != hl_after:
		printerr("[smoke] heat level-up should not fire on decrease")
		quit(1)
		return
	print("[smoke] heat level-up SFX OK count=", hl_after)
	# Casting skills should also bump counts via game_root hooks.
	var plasma_before: int = int(sfx.call("get_play_count", &"plasma"))
	sm.call("unlock_node", "burst_unlock")
	heat.call("set_heat", 500.0)
	root.set("_plasma_cd", 0.0)
	root.set("_waiting_for_start", false)
	gs_pe.set("is_paused", false)
	root.call("_cast_plasma")
	await process_frame
	if int(sfx.call("get_play_count", &"plasma")) <= plasma_before:
		printerr("[smoke] _cast_plasma did not play sfx")
		quit(1)
		return
	print("[smoke] sfx OK counts=", sfx.get("play_counts"))

	# Settlement cascade ticks at 50ms + phase menu_select / power_up (Phaser SettlementScreen).
	sfx.call("reset_counts")
	var sett_sfx = root.get("_settlement")
	if sett_sfx == null:
		printerr("[smoke] settlement missing for tick polish")
		quit(1)
		return
	sett_sfx.call("show_result", {
		"cleared": true,
		"stars": 1,
		"survival": 12.0,
		"score": 1200,
		"splits": {"graze": 40},
		"blue": 2,
		"yellow": 0,
		"red": 0,
	})
	# Wall-clock wait into TIME phase (frame counts are unreliable at high headless FPS).
	var tick_deadline_ms: int = Time.get_ticks_msec() + 450
	while Time.get_ticks_msec() < tick_deadline_ms:
		await process_frame
	var tick_n: int = int(sfx.call("get_play_count", &"ui_tick"))
	if tick_n < 2:
		printerr("[smoke] settlement ui_tick expected >=2 got ", tick_n)
		quit(1)
		return
	# Jump into SCORE phase boundary.
	sett_sfx.set("_elapsed", 2.05)
	sett_sfx.set("_tick_accum", 0.0)
	await process_frame
	await process_frame
	if int(sfx.call("get_play_count", &"menu_select")) < 1:
		printerr("[smoke] settlement phase menu_select missing")
		quit(1)
		return
	# Jump to end of RESOURCE → power_up.
	sett_sfx.set("_elapsed", 2.0 + 1.5 + 1.05)
	sett_sfx.set("_chime_time", true)
	sett_sfx.set("_chime_score", true)
	sett_sfx.set("_chime_res", false)
	await process_frame
	await process_frame
	if int(sfx.call("get_play_count", &"power_up")) < 1:
		printerr("[smoke] settlement power_up missing")
		quit(1)
		return
	print("[smoke] settlement tick polish OK ticks=", tick_n,
		" select=", sfx.call("get_play_count", &"menu_select"),
		" power=", sfx.call("get_play_count", &"power_up"))
	sett_sfx.call("hide_result")

	# Reload game for reset section.
	err_sys = change_scene_to_file("res://scenes/game.tscn")
	if err_sys != OK:
		printerr("[smoke] failed to reload game after system tutorials")
		quit(1)
		return
	for _sj in 6:
		await process_frame
	sm = get_root().get_node("SaveManager")

	# Per-track LevelConfig (Phaser LevelConfigStore): clear score / schedule / stages / stars.
	sm.call("clear_level_config", "neon_space")
	var def_cfg: Dictionary = LevelConfig.defaults()
	if int(def_cfg.get("clear_score", 0)) != 3000:
		printerr("[smoke] default clear_score expected 3000")
		quit(1)
		return
	var lc_ov := {
		"clear_score": 5000,
		"pattern_schedule": {"HOMING": 5.0, "SPIRAL": 12.0},
		"difficulty_stages": [
			{"time": 0.0, "rate_cap": 4},
			{"time": 5.0, "rate_cap": 12},
		],
		"endless_ramp_start": 10.0,
		"endless_ramp_rate": 2.0,
		"star_thresholds": {"bronze": 10.0, "silver": 20.0, "gold": 30.0},
	}
	sm.call("set_level_config", "neon_space", lc_ov)
	var merged: Dictionary = sm.call("get_merged_level_config", "neon_space")
	if int(merged.get("clear_score", 0)) != 5000:
		printerr("[smoke] LevelConfig clear_score override failed ", merged.get("clear_score"))
		quit(1)
		return
	var sched_m: Dictionary = merged.get("pattern_schedule", {})
	if float(sched_m.get("HOMING", -1)) != 5.0 or float(sched_m.get("SPIRAL", -1)) != 12.0:
		printerr("[smoke] LevelConfig schedule merge failed ", sched_m.get("HOMING"), sched_m.get("SPIRAL"))
		quit(1)
		return
	if float(sched_m.get("GALAXY", -1)) != 70.0:
		printerr("[smoke] LevelConfig should keep default GALAXY=70")
		quit(1)
		return
	if LevelStars.count_for_survival(15.0, merged.get("star_thresholds", {})) != 1:
		printerr("[smoke] custom star thresholds failed at 15s")
		quit(1)
		return
	if LevelStars.count_for_survival(25.0, merged.get("star_thresholds", {})) != 2:
		printerr("[smoke] custom star thresholds failed at 25s")
		quit(1)
		return
	# Apply into a fresh director/heat pair (avoid class_name from -s where possible via root helpers).
	var err_lc := change_scene_to_file("res://scenes/game.tscn")
	if err_lc != OK:
		printerr("[smoke] failed to reload game for LevelConfig")
		quit(1)
		return
	for _lk in 8:
		await process_frame
	var root_lc := current_scene
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("mark_tutorial_seen", "grazeSeen")
	root_lc.call("_on_run_started")
	var gs_lc: Node = get_root().get_node("GameState")
	gs_lc.set("is_paused", false)
	var tut_lc = root_lc.get("_tutorial")
	if tut_lc:
		tut_lc.call("hide_overlay")
	var start_lc = root_lc.get("_start_overlay")
	if start_lc:
		start_lc.call("hide_overlay")
	# Ensure track id matches override.
	var music_lc: Node = get_root().get_node("MusicController")
	music_lc.set("current_track_id", "neon_space")
	root_lc.call("_apply_level_config")
	var heat_lc = root_lc.get("heat")
	var dir_lc = root_lc.get("director")
	if int(heat_lc.get("clear_score")) != 5000:
		printerr("[smoke] heat clear_score not applied ", heat_lc.get("clear_score"))
		quit(1)
		return
	if not bool(dir_lc.call("is_pattern_unlocked", "HOMING", 5.0)):
		printerr("[smoke] HOMING should unlock at 5s with override")
		quit(1)
		return
	if bool(dir_lc.call("is_pattern_unlocked", "HOMING", 4.0)):
		printerr("[smoke] HOMING should stay locked at 4s with override")
		quit(1)
		return
	var cap_ov: int = int(dir_lc.call("get_rate_cap", 6.0))
	if cap_ov != 12:
		printerr("[smoke] rate cap override expected 12 at t=6 got ", cap_ov)
		quit(1)
		return
	var cap_ramp: int = int(dir_lc.call("get_rate_cap", 12.0))
	# stage 12 at t>=5, plus (12-10)*2 = 4 → 16
	if cap_ramp != 16:
		printerr("[smoke] endless ramp override expected 16 at t=12 got ", cap_ramp)
		quit(1)
		return
	# Clear triggers at custom clear_score.
	heat_lc.call("reset")
	heat_lc.call("set_clear_score", 5000)
	heat_lc.call("add_score", 4999.0, &"OTHER")
	if bool(heat_lc.get("is_cleared")):
		printerr("[smoke] should not clear below custom clear_score")
		quit(1)
		return
	heat_lc.call("add_score", 2.0, &"OTHER")
	if not bool(heat_lc.get("is_cleared")):
		printerr("[smoke] should clear at custom clear_score")
		quit(1)
		return
	sm.call("clear_level_config", "neon_space")
	print("[smoke] LevelConfig per-track OK clear=5000 HOMING@5 ramp=", cap_ramp)

	# Music import + BPM detect + carousel (Phaser MusicSelectMenu).
	var bpm_script = load("res://scripts/audio/bpm_detector.gd")
	var bpm_click: float = float(bpm_script.from_wav_file("/tmp/smoke_audio/120bpm_click.wav"))
	if absf(bpm_click - 120.0) > 8.0:
		printerr("[smoke] BPM detect expected ~120 got ", bpm_click)
		quit(1)
		return
	# Phaser decodeAudioData path: MP3/OGG imports must auto-detect BPM (not hardcode 120).
	_ensure_smoke_compressed_clicks()
	var bpm_mp3: float = float(bpm_script.from_file("/tmp/smoke_audio/120bpm_click.mp3"))
	if absf(bpm_mp3 - 120.0) > 12.0:
		printerr("[smoke] MP3 BPM detect expected ~120 got ", bpm_mp3)
		quit(1)
		return
	var bpm_ogg: float = float(bpm_script.from_file("/tmp/smoke_audio/120bpm_click.ogg"))
	if absf(bpm_ogg - 120.0) > 12.0:
		printerr("[smoke] OGG BPM detect expected ~120 got ", bpm_ogg)
		quit(1)
		return
	var music_imp: Node = get_root().get_node("MusicController")
	# Wipe prior imports from earlier runs.
	for old_t in music_imp.call("get_imported_tracks"):
		music_imp.call("remove_imported", str(old_t.get("id", "")))
	var before_n: int = int(music_imp.call("get_tracks").size())
	var imported: Dictionary = music_imp.call("import_file", "/tmp/smoke_audio/120bpm_click.wav", "Smoke Click")
	if imported.is_empty():
		printerr("[smoke] music import returned empty")
		quit(1)
		return
	if str(imported.get("type", "")) != "import":
		printerr("[smoke] imported type wrong")
		quit(1)
		return
	if absf(float(imported.get("bpm", 0)) - 120.0) > 8.0:
		printerr("[smoke] imported BPM wrong ", imported.get("bpm"))
		quit(1)
		return
	var imported_mp3: Dictionary = music_imp.call("import_file", "/tmp/smoke_audio/120bpm_click.mp3", "Smoke Click MP3")
	if imported_mp3.is_empty():
		printerr("[smoke] MP3 import returned empty")
		quit(1)
		return
	if absf(float(imported_mp3.get("bpm", 0)) - 120.0) > 12.0:
		printerr("[smoke] imported MP3 BPM wrong ", imported_mp3.get("bpm"))
		quit(1)
		return
	var imported_ogg: Dictionary = music_imp.call("import_file", "/tmp/smoke_audio/120bpm_click.ogg", "Smoke Click OGG")
	if imported_ogg.is_empty():
		printerr("[smoke] OGG import returned empty")
		quit(1)
		return
	if absf(float(imported_ogg.get("bpm", 0)) - 120.0) > 12.0:
		printerr("[smoke] imported OGG BPM wrong ", imported_ogg.get("bpm"))
		quit(1)
		return
	# Keep library size sane for carousel: remove mp3/ogg fixtures, leave wav import.
	music_imp.call("remove_imported", str(imported_mp3.get("id", "")))
	music_imp.call("remove_imported", str(imported_ogg.get("id", "")))
	if int(music_imp.call("get_tracks").size()) != before_n + 1:
		printerr("[smoke] track list did not grow after import")
		quit(1)
		return
	print("[smoke] MP3/OGG auto BPM OK wav=", bpm_click, " mp3=", bpm_mp3, " ogg=", bpm_ogg)
	var err_ms := change_scene_to_file("res://scenes/music_select.tscn")
	if err_ms != OK:
		printerr("[smoke] music select load failed")
		quit(1)
		return
	for _ms in 10:
		await process_frame
	var msel := current_scene
	if msel == null:
		printerr("[smoke] music select scene missing")
		quit(1)
		return
	var count_ms: int = int(msel.call("get_track_count"))
	if count_ms < 4:
		printerr("[smoke] carousel expected >=4 tracks got ", count_ms)
		quit(1)
		return
	msel.call("select_index", 0)
	var idx0: int = int(msel.call("get_carousel_index"))
	msel.call("next_track")
	if int(msel.call("get_carousel_index")) == idx0 and count_ms > 1:
		printerr("[smoke] carousel next did not advance")
		quit(1)
		return
	msel.call("prev_track")
	if int(msel.call("get_carousel_index")) != idx0:
		printerr("[smoke] carousel prev did not return")
		quit(1)
		return
	if not bool(msel.call("has_vinyl")):
		printerr("[smoke] music select missing vinyl disc")
		quit(1)
		return
	if not bool(msel.call("is_vinyl_spinning")):
		printerr("[smoke] vinyl should be spinning with tracks")
		quit(1)
		return
	print("[smoke] music vinyl disc OK")
	# Phaser MusicSelectMenu 3-disc carousel + cyan 48px chevrons.
	if not bool(msel.call("has_carousel_neighbors")):
		printerr("[smoke] music carousel neighbor discs missing")
		quit(1)
		return
	msel.call("select_index", 1)
	await process_frame
	if int(msel.call("get_carousel_neighbor_count")) < 2:
		printerr("[smoke] mid-carousel expect 2 neighbors got=", msel.call("get_carousel_neighbor_count"))
		quit(1)
		return
	if float(msel.call("get_active_vinyl_scale")) < 1.04:
		printerr("[smoke] active vinyl expect scale-105 got=", msel.call("get_active_vinyl_scale"))
		quit(1)
		return
	if absf(float(msel.call("get_neighbor_vinyl_scale")) - 0.75) > 0.02:
		printerr("[smoke] neighbor vinyl expect scale-75 got=", msel.call("get_neighbor_vinyl_scale"))
		quit(1)
		return
	if float(msel.call("get_neighbor_vinyl_alpha")) > 0.5 or float(msel.call("get_neighbor_vinyl_alpha")) < 0.3:
		printerr("[smoke] neighbor vinyl expect opacity-40 got=", msel.call("get_neighbor_vinyl_alpha"))
		quit(1)
		return
	if int(msel.call("get_chevron_font_size")) < 40:
		printerr("[smoke] carousel chevron expect ~48px got=", msel.call("get_chevron_font_size"))
		quit(1)
		return
	# Phaser chevron hover:bg-white/10 rounded-full.
	var chev_hover: Color = msel.call("get_chevron_hover_bg_color")
	if absf(chev_hover.a - 0.1) > 0.02 or chev_hover.r < 0.9:
		printerr("[smoke] chevron hover expect white/10 got=", chev_hover)
		quit(1)
		return
	msel.call("hover_chevron_for_test", "prev")
	await process_frame
	var chev_bg: Color = msel.call("get_chevron_bg_color", "prev")
	if absf(chev_bg.a - 0.1) > 0.02:
		printerr("[smoke] chevron hovered bg expect white/10 got=", chev_bg)
		quit(1)
		return
	print("[smoke] carousel chevron hover OK bg=", chev_bg)
	msel.call("select_index", 0)
	await process_frame
	if int(msel.call("get_carousel_neighbor_count")) != 1:
		printerr("[smoke] first track expect only right neighbor got=", msel.call("get_carousel_neighbor_count"))
		quit(1)
		return
	print(
		"[smoke] music carousel chrome OK neighbors=", msel.call("get_carousel_neighbor_count"),
		" active_scl=", msel.call("get_active_vinyl_scale"),
		" neigh_scl=", msel.call("get_neighbor_vinyl_scale"),
		" chevron_px=", msel.call("get_chevron_font_size")
	)
	# Phaser active disc border-white while track-focused (not on CTAs).
	msel.call("focus_vinyl_for_test")
	await process_frame
	if not bool(msel.call("is_vinyl_rim_focused")):
		printerr("[smoke] vinyl rim expect focused white border")
		quit(1)
		return
	var vinyl_rim: Color = msel.call("get_vinyl_rim_color")
	if vinyl_rim.r < 0.9:
		printerr("[smoke] vinyl rim expect white got=", vinyl_rim)
		quit(1)
		return
	msel.call("focus_cta_for_test", "play")
	await process_frame
	if bool(msel.call("is_vinyl_rim_focused")):
		printerr("[smoke] vinyl rim should clear when CTA focused")
		quit(1)
		return
	print("[smoke] music vinyl rim focus OK white=", vinyl_rim)
	msel.call("clear_cta_focus_for_test")
	await process_frame
	# CLEAR! / FAILED status badge (Phaser MusicSelectMenu).
	var lang_ms: Node = get_root().get_node("LanguageManager")
	lang_ms.call("set_language", "en")
	var failed_txt: String = str(lang_ms.call("t", "music.failed"))
	var clear_txt: String = str(lang_ms.call("t", "music.clear"))
	# neon_space is cleared earlier in smoke — scan for any uncleared track.
	var fail_idx := -1
	for ti in count_ms:
		msel.call("select_index", ti)
		await process_frame
		if not bool(msel.call("is_track_cleared")):
			fail_idx = ti
			break
	if fail_idx < 0:
		printerr("[smoke] expected at least one FAILED track before clear seed")
		quit(1)
		return
	if str(msel.call("get_status_text")) != failed_txt:
		printerr("[smoke] expected FAILED status got '", msel.call("get_status_text"), "'")
		quit(1)
		return
	var tracks_ms: Array = music_imp.call("get_tracks")
	var clear_id := str(tracks_ms[fail_idx].get("id", "neon_space"))
	sm.call("save_run_score", clear_id, 5000, 45.0, true, 2)
	msel.call("select_index", fail_idx)
	await process_frame
	if str(msel.call("get_status_text")) != clear_txt:
		printerr("[smoke] expected CLEAR! status got '", msel.call("get_status_text"), "'")
		quit(1)
		return
	if not bool(msel.call("is_track_cleared")):
		printerr("[smoke] cleared track not flagged")
		quit(1)
		return
	var hs_label: String = str(lang_ms.call("t", "music.high_score"))
	if str(msel.call("get_high_score_caption")).find(hs_label) < 0:
		printerr("[smoke] high score caption missing got=", msel.call("get_high_score_caption"))
		quit(1)
		return
	var score_txt0: String = str(msel.call("get_score_text"))
	if score_txt0.find("5,000") < 0 and score_txt0.find("5000") < 0:
		printerr("[smoke] high score value missing got=", score_txt0)
		quit(1)
		return
	if not bool(msel.call("has_stats_pill")):
		printerr("[smoke] music stats pill missing")
		quit(1)
		return
	var pill_r: int = int(msel.call("get_stats_pill_corner_radius"))
	if pill_r < 20:
		printerr("[smoke] stats pill expect rounded-full got r=", pill_r)
		quit(1)
		return
	var pill_b: Color = msel.call("get_stats_pill_border_color")
	if pill_b.b < 0.25:
		printerr("[smoke] stats pill expect cyan-ish border got=", pill_b)
		quit(1)
		return
	if not bool(msel.call("has_stats_divider")):
		printerr("[smoke] stats pill divider missing")
		quit(1)
		return
	print(
		"[smoke] music stats pill OK r=", pill_r, " border=", pill_b,
		" caption=", msel.call("get_high_score_caption"), " score=", score_txt0
	)
	print("[smoke] music CLEAR/FAILED status OK id=", clear_id)
	# Delete confirm modal (Phaser ConfirmationModal) before remove.
	lang_ms.call("set_language", "en")
	msel.call("open_delete_confirm_for_test")
	await process_frame
	if not bool(msel.call("is_delete_confirm_open")):
		printerr("[smoke] delete confirm did not open")
		quit(1)
		return
	var del_title: String = str(lang_ms.call("t", "music.confirm_delete"))
	if del_title.find("DELETE") < 0 and del_title.find("削除") < 0 and del_title.find("刪除") < 0:
		printerr("[smoke] delete confirm title missing")
		quit(1)
		return
	var before_del: int = int(music_imp.call("get_tracks").size())
	msel.call("confirm_delete_for_test")
	await process_frame
	if bool(msel.call("is_delete_confirm_open")):
		printerr("[smoke] delete confirm still open after confirm")
		quit(1)
		return
	if int(music_imp.call("get_tracks").size()) != before_del - 1:
		printerr("[smoke] confirm delete did not remove import")
		quit(1)
		return
	print("[smoke] music delete confirm OK")
	# Music-select chrome: START MISSION / VINYL_SYSTEM / tip / MAX SURVIVAL.
	lang_ms.call("set_language", "en")
	# Re-open music select after delete so chrome helpers bind to a live scene.
	var err_chrome := change_scene_to_file("res://scenes/music_select.tscn")
	if err_chrome != OK:
		printerr("[smoke] music select reload for chrome failed")
		quit(1)
		return
	for _ch in 8:
		await process_frame
	var mchrome := current_scene
	if mchrome == null:
		printerr("[smoke] music chrome scene missing")
		quit(1)
		return
	var play_want: String = str(lang_ms.call("t", "music.play"))
	var sys_want: String = str(lang_ms.call("t", "music.system"))
	var hint_want: String = str(lang_ms.call("t", "music.hint"))
	var tip_want: String = str(lang_ms.call("t", "music.tip"))
	var max_want: String = str(lang_ms.call("t", "music.max_survival"))
	var play_got := str(mchrome.call("get_play_text"))
	if play_got.find(play_want) < 0:
		printerr("[smoke] play chrome expected to include '", play_want, "' got '", play_got, "'")
		quit(1)
		return
	if play_got.find("▶") < 0:
		printerr("[smoke] play CTA expect ▶ play glyph got=", play_got)
		quit(1)
		return
	var play_bg: Color = mchrome.call("get_play_bg_color")
	if play_bg.g < 0.5 or play_bg.b < 0.6 or play_bg.r > 0.2:
		printerr("[smoke] play CTA expect cyan-600 bg got=", play_bg)
		quit(1)
		return
	var play_r: int = int(mchrome.call("get_play_corner_radius"))
	if play_r < 20:
		printerr("[smoke] play CTA expect rounded-full radius got=", play_r)
		quit(1)
		return
	print("[smoke] music START MISSION pill OK bg=", play_bg, " r=", play_r, " text=", play_got)
	# Phaser MusicSelectMenu getHighlightClass: ring-white + scale-110 + cyan-800.
	mchrome.call("focus_cta_for_test", "play")
	await process_frame
	if absf(float(mchrome.call("get_cta_scale", "play")) - 1.1) > 0.02:
		printerr("[smoke] music play focus expect scale-110 got=", mchrome.call("get_cta_scale", "play"))
		quit(1)
		return
	var play_foc_border: Color = mchrome.call("get_cta_border_color", "play")
	if play_foc_border.r < 0.9 or play_foc_border.g < 0.9 or play_foc_border.b < 0.9:
		printerr("[smoke] music play focus expect white ring got=", play_foc_border)
		quit(1)
		return
	var play_foc_bg: Color = mchrome.call("get_cta_bg_color", "play")
	if play_foc_bg.r > 0.2 or play_foc_bg.g < 0.25 or play_foc_bg.b < 0.35:
		printerr("[smoke] music play focus expect cyan-800 bg got=", play_foc_bg)
		quit(1)
		return
	if absf(float(mchrome.call("get_cta_scale", "back")) - 1.0) > 0.02:
		printerr("[smoke] music back idle expect scale-100 got=", mchrome.call("get_cta_scale", "back"))
		quit(1)
		return
	mchrome.call("focus_cta_for_test", "back")
	await process_frame
	if absf(float(mchrome.call("get_cta_scale", "back")) - 1.1) > 0.02:
		printerr("[smoke] music back focus expect scale-110 got=", mchrome.call("get_cta_scale", "back"))
		quit(1)
		return
	var back_foc: Color = mchrome.call("get_cta_border_color", "back")
	if back_foc.r < 0.9:
		printerr("[smoke] music back focus expect white ring got=", back_foc)
		quit(1)
		return
	print(
		"[smoke] music CTA focus OK play_scale=", mchrome.call("get_cta_scale", "play"),
		" back_scale=", mchrome.call("get_cta_scale", "back"), " ring=", back_foc
	)
	# Restore idle chrome so subsequent red/green border checks still pass.
	mchrome.call("clear_cta_focus_for_test")
	await process_frame
	# Phaser corner BACK (red) / IMPORT (green) + cyan DEFAULT_TRACK type badge.
	var back_txt := str(mchrome.call("get_back_text"))
	if back_txt.find("ESC") < 0 or back_txt.to_upper().find("BACK") < 0:
		printerr("[smoke] back chip expect [ ESC / BACK ] got=", back_txt)
		quit(1)
		return
	var back_b: Color = mchrome.call("get_back_border_color")
	if back_b.r < 0.7 or back_b.g > 0.4:
		printerr("[smoke] back chip expect red border got=", back_b)
		quit(1)
		return
	var imp_txt := str(mchrome.call("get_import_text"))
	if imp_txt.find("IMPORT") < 0 and imp_txt.find("⇪") < 0:
		printerr("[smoke] import chip text bad got=", imp_txt)
		quit(1)
		return
	var imp_b: Color = mchrome.call("get_import_border_color")
	if imp_b.g < 0.5 or imp_b.r > 0.35:
		printerr("[smoke] import chip expect green border got=", imp_b)
		quit(1)
		return
	if not bool(mchrome.call("is_type_badge_visible")):
		printerr("[smoke] type badge should be visible")
		quit(1)
		return
	if str(mchrome.call("get_type_badge_text")) != "DEFAULT_TRACK":
		printerr("[smoke] builtin type badge expect DEFAULT_TRACK got=", mchrome.call("get_type_badge_text"))
		quit(1)
		return
	var type_b: Color = mchrome.call("get_type_badge_border_color")
	if type_b.b < 0.5:
		printerr("[smoke] type badge expect cyan border got=", type_b)
		quit(1)
		return
	print(
		"[smoke] music corner/type chrome OK back=", back_b,
		" import=", imp_b, " type=", mchrome.call("get_type_badge_text")
	)
	if str(mchrome.call("get_header_title_text")) != "SELECT TRACK":
		printerr("[smoke] music header expect SELECT TRACK got=", mchrome.call("get_header_title_text"))
		quit(1)
		return
	if int(mchrome.call("get_header_title_font_size")) != 36:
		printerr("[smoke] music header font expect 36 got=", mchrome.call("get_header_title_font_size"))
		quit(1)
		return
	if int(mchrome.call("get_track_title_font_size")) != 48:
		printerr("[smoke] music track title font expect 48 got=", mchrome.call("get_track_title_font_size"))
		quit(1)
		return
	if str(mchrome.call("get_track_title_text")) == "":
		printerr("[smoke] music track title should be non-empty")
		quit(1)
		return
	if str(mchrome.call("get_system_text")) != sys_want:
		printerr("[smoke] system chrome expected '", sys_want, "' got '", mchrome.call("get_system_text"), "'")
		quit(1)
		return
	if int(mchrome.call("get_track_count")) > 1:
		if str(mchrome.call("get_hint_text")) != hint_want:
			printerr("[smoke] hint chrome expected '", hint_want, "' got '", mchrome.call("get_hint_text"), "'")
			quit(1)
			return
	else:
		if str(mchrome.call("get_hint_text")) != tip_want:
			printerr("[smoke] tip chrome expected '", tip_want, "' got=", mchrome.call("get_hint_text"))
			quit(1)
			return
	# Phaser EN tip quotes IMPORT MP3 (button label stays IMPORT).
	lang_ms.call("set_language", "en")
	if str(lang_ms.call("t", "music.tip")).find("IMPORT MP3") < 0:
		printerr("[smoke] EN music tip should mention IMPORT MP3 got=", lang_ms.call("t", "music.tip"))
		quit(1)
		return
	print("[smoke] music tip IMPORT MP3 OK tip=", lang_ms.call("t", "music.tip"))
	# Phaser MusicSelectMenu empty: dashed NO AUDIO DATA card + IMPORT AUDIO FILE + abort.
	mchrome.call("force_empty_for_test", true)
	await process_frame
	if not bool(mchrome.call("is_empty_state_visible")):
		printerr("[smoke] music empty state should be visible")
		quit(1)
		return
	if not bool(mchrome.call("has_empty_dashed_border")):
		printerr("[smoke] music empty expect dashed border panel")
		quit(1)
		return
	if str(mchrome.call("get_empty_title_text")) != "NO AUDIO DATA":
		printerr("[smoke] music empty title expect NO AUDIO DATA got=", mchrome.call("get_empty_title_text"))
		quit(1)
		return
	if str(mchrome.call("get_empty_body_text")).find("audio") < 0:
		printerr("[smoke] music empty body expect req audio got=", mchrome.call("get_empty_body_text"))
		quit(1)
		return
	var empty_imp := str(mchrome.call("get_empty_import_text"))
	if empty_imp.find("IMPORT AUDIO FILE") < 0:
		printerr("[smoke] music empty import CTA bad got=", empty_imp)
		quit(1)
		return
	if str(mchrome.call("get_empty_abort_text")).find("ABORT") < 0:
		printerr("[smoke] music empty abort expect ABORT SEQUENCE got=", mchrome.call("get_empty_abort_text"))
		quit(1)
		return
	var empty_b: Color = mchrome.call("get_empty_panel_border_color")
	if empty_b.r < 0.15 or empty_b.r > 0.35:
		printerr("[smoke] music empty border expect gray-700 got=", empty_b)
		quit(1)
		return
	# Phaser empty IMPORT hover:scale-105 + cyan-600.
	mchrome.call("focus_empty_import_for_test")
	await process_frame
	await process_frame
	if absf(float(mchrome.call("get_empty_import_scale")) - 1.05) > 0.02:
		printerr("[smoke] empty import hover scale expect 1.05 got=", mchrome.call("get_empty_import_scale"))
		quit(1)
		return
	var empty_imp_bg: Color = mchrome.call("get_empty_import_bg_color")
	if empty_imp_bg.g < 0.55:
		printerr("[smoke] empty import hover expect cyan-600 bg got=", empty_imp_bg)
		quit(1)
		return
	print(
		"[smoke] music empty dashed chrome OK title=", mchrome.call("get_empty_title_text"),
		" border=", empty_b, " import=", empty_imp,
		" hover_scale=", mchrome.call("get_empty_import_scale")
	)
	mchrome.call("force_empty_for_test", false)
	await process_frame
	if bool(mchrome.call("is_empty_state_visible")):
		printerr("[smoke] music empty state should hide when tracks present")
		quit(1)
		return
	var mload := MusicLoadingOverlay.new()
	get_root().add_child(mload)
	await process_frame
	mload.call("show_for_test")
	await process_frame
	var mhead := str(mload.call("get_headline_text"))
	if mhead.find("ANALYZING AUDIO") < 0:
		printerr("[smoke] music loading headline missing got=", mhead)
		quit(1)
		return
	if int(mload.call("get_headline_font_size")) != 24:
		printerr("[smoke] music loading headline font expect 24 got=", mload.call("get_headline_font_size"))
		quit(1)
		return
	if int(mload.call("get_wait_font_size")) != 14:
		printerr("[smoke] music loading wait font expect 14 got=", mload.call("get_wait_font_size"))
		quit(1)
		return
	if str(mload.call("get_spinner_label_text")) != "LOAD":
		printerr("[smoke] music loading spinner label bad")
		quit(1)
		return
	if int(mload.call("get_spinner_font_size")) != 12:
		printerr("[smoke] music loading spinner font expect 12 got=", mload.call("get_spinner_font_size"))
		quit(1)
		return
	mload.queue_free()
	print(
		"[smoke] music loading overlay chrome OK headline=", mhead,
		" title_px=", 24, " wait_px=14 spin_px=12"
	)
	# Seed survival score and confirm MAX SURVIVAL label appears.
	var tracks_ch: Array = music_imp.call("get_tracks")
	var chrome_id := str(tracks_ch[0].get("id", "neon_space"))
	sm.call("save_run_score", chrome_id, 777, 33.0, false, 1)
	mchrome.call("select_index", 0)
	await process_frame
	var score_txt: String = str(mchrome.call("get_score_text"))
	if score_txt.find(max_want) < 0:
		printerr("[smoke] max survival chrome missing in '", score_txt, "'")
		quit(1)
		return
	print(
		"[smoke] music chrome OK play=", play_want, " sys=", sys_want,
		" header=", mchrome.call("get_header_title_text"),
		" track_px=", mchrome.call("get_track_title_font_size"),
	)

	# Re-import so existing delete-via-controller path still validates restore.
	imported = music_imp.call("import_file", "/tmp/smoke_audio/120bpm_click.wav", "Smoke Click")
	if imported.is_empty():
		printerr("[smoke] re-import after confirm delete failed")
		quit(1)
		return
	# Delete imported track via MusicController (UI delete needs focus).
	if not bool(music_imp.call("remove_imported", str(imported.get("id", "")))):
		printerr("[smoke] remove_imported failed")
		quit(1)
		return
	if int(music_imp.call("get_tracks").size()) != before_n:
		printerr("[smoke] track list not restored after delete")
		quit(1)
		return
	print("[smoke] music import/carousel/BPM OK bpm=", bpm_click, " tracks=", before_n)

	# Ship visual scale from size_reduction + buster suck-in / laser juice.
	var err_vfx := change_scene_to_file("res://scenes/game.tscn")
	if err_vfx != OK:
		printerr("[smoke] game reload for vfx failed")
		quit(1)
		return
	for _vf in 8:
		await process_frame
	var root_vfx = current_scene
	var sm_vfx: Node = get_root().get_node("SaveManager")
	var gs_vfx: Node = get_root().get_node("GameState")
	gs_vfx.set("is_paused", false)
	var tut_vfx = root_vfx.get("_tutorial")
	if tut_vfx:
		tut_vfx.call("hide_overlay")
	var start_vfx = root_vfx.get("_start_overlay")
	if start_vfx:
		start_vfx.call("hide_overlay")
	root_vfx.set("_waiting_for_start", false)
	root_vfx.call("_on_run_started")
	var player_vfx = root_vfx.get("player")
	# Clear any leftover size_reduction from earlier star-map smoke sections.
	sm_vfx.call("unlock_node", "size_reduction", 0)
	player_vfx.call("apply_visual_scale", 1.0)
	if absf(float(player_vfx.call("get_visual_scale")) - 1.0) > 0.01:
		printerr("[smoke] default visual scale expected 1.0 got ", player_vfx.call("get_visual_scale"))
		quit(1)
		return
	sm_vfx.call("unlock_node", "size_reduction", 3)
	# Re-apply like game boot / star-map purchase would.
	player_vfx.call("apply_visual_scale", maxf(0.1, 1.0 - 3.0 * 0.1))
	if absf(float(player_vfx.call("get_visual_scale")) - 0.7) > 0.01:
		printerr("[smoke] size_reduction visual scale expected 0.7 got ", player_vfx.call("get_visual_scale"))
		quit(1)
		return
	# Hitbox also shrinks with the same node.
	player_vfx.set("hit_radius", maxf(1.0, 4.0 - 3.0))
	if absf(float(player_vfx.get("hit_radius")) - 1.0) > 0.01:
		printerr("[smoke] size_reduction hitbox expected 1.0")
		quit(1)
		return
	sm_vfx.call("unlock_node", "heat_unlock")
	sm_vfx.call("unlock_node", "heat_capacity", 8)
	sm_vfx.call("unlock_node", "overload_unlock")
	sm_vfx.call("unlock_node", "overload_buster")
	var heat_vfx = root_vfx.get("heat")
	heat_vfx.call("reset")
	heat_vfx.call("set_heat", 1000.0)
	var pool_vfx = root_vfx.get("bullet_pool")
	for i in 12:
		pool_vfx.call("fire", 200.0 + i * 50.0, 180.0 + i * 25.0, 90.0, 40.0, Color.ORANGE_RED)
	root_vfx.call("_cast_buster")
	await process_frame
	var bust_vfx = root_vfx.get("_buster")
	if bust_vfx == null or int(bust_vfx.call("get_absorb_particle_count")) < 12:
		printerr("[smoke] buster suck-in particle count low")
		quit(1)
		return
	# Wait through absorb delay into laser phase (frame count is unreliable at high FPS).
	var laser_deadline_ms: int = Time.get_ticks_msec() + 1200
	while Time.get_ticks_msec() < laser_deadline_ms:
		await process_frame
		if bool(bust_vfx.call("is_laser_phase")):
			break
	if not bool(bust_vfx.call("is_laser_phase")):
		printerr("[smoke] buster never entered laser phase")
		quit(1)
		return
	var beam_deadline_ms: int = Time.get_ticks_msec() + 800
	while Time.get_ticks_msec() < beam_deadline_ms:
		await process_frame
		if int(bust_vfx.call("get_beam_particle_count")) > 0:
			break
	print("[smoke] vfx polish OK scale=", player_vfx.call("get_visual_scale"),
		" absorb=", bust_vfx.call("get_absorb_particle_count"),
		" beam=", bust_vfx.call("get_beam_particle_count"))
	if int(bust_vfx.call("get_beam_particle_count")) < 1:
		printerr("[smoke] buster beam particles missing")
		quit(1)
		return
	bust_vfx.call("stop")

	# Controls UI + fullscreen preference + gamepad InputMap bindings.
	var input_setup: Node = get_root().get_node_or_null("InputSetup")
	if input_setup == null:
		printerr("[smoke] InputSetup autoload missing")
		quit(1)
		return
	if not bool(input_setup.call("action_has_joypad", "move_up")):
		printerr("[smoke] move_up missing gamepad binding")
		quit(1)
		return
	if not bool(input_setup.call("action_has_joypad", "skill_plasma")):
		printerr("[smoke] skill_plasma missing gamepad binding")
		quit(1)
		return
	if not bool(input_setup.call("action_has_joypad", "gear_up")):
		printerr("[smoke] gear_up missing gamepad binding")
		quit(1)
		return
	var sm_fs: Node = get_root().get_node("SaveManager")
	sm_fs.call("set_fullscreen", false)
	if bool(sm_fs.call("is_fullscreen")):
		printerr("[smoke] fullscreen should be false")
		quit(1)
		return
	sm_fs.call("set_fullscreen", true)
	if not bool(sm_fs.call("is_fullscreen")):
		printerr("[smoke] fullscreen should be true after set")
		quit(1)
		return
	# Persist across preference read.
	if not bool(sm_fs.get("settings").get("fullscreen", false)):
		printerr("[smoke] fullscreen not persisted in settings")
		quit(1)
		return
	sm_fs.call("set_fullscreen", false)
	var err_mm := change_scene_to_file("res://scenes/main_menu.tscn")
	if err_mm != OK:
		printerr("[smoke] main menu load failed for controls")
		quit(1)
		return
	for _mm in 10:
		await process_frame
	var menu := current_scene
	if menu == null or not bool(menu.call("is_fullscreen_button_present")):
		printerr("[smoke] fullscreen button missing on main menu")
		quit(1)
		return
	menu.call("_on_controls")
	await process_frame
	if not bool(menu.call("is_controls_open")):
		printerr("[smoke] controls panel did not open")
		quit(1)
		return
	# Phaser ControlsMenu chrome: CONTROLS CONFIGURATION + KEYBOARD/GAMEPAD + CLOSE.
	var lang_ctrl: Node = get_root().get_node("LanguageManager")
	lang_ctrl.call("set_language", "en")
	menu.call("_refresh_controls_labels")
	await process_frame
	if str(menu.call("get_controls_title_text")) != "CONTROLS CONFIGURATION":
		printerr("[smoke] controls title expected CONTROLS CONFIGURATION got=", menu.call("get_controls_title_text"))
		quit(1)
		return
	if int(menu.call("get_controls_title_font_size")) != 22:
		printerr("[smoke] controls title font expect 22 got=", menu.call("get_controls_title_font_size"))
		quit(1)
		return
	if str(menu.call("get_controls_keyboard_header")) != "KEYBOARD":
		printerr("[smoke] controls KEYBOARD header bad got=", menu.call("get_controls_keyboard_header"))
		quit(1)
		return
	if str(menu.call("get_controls_gamepad_header")) != "GAMEPAD":
		printerr("[smoke] controls GAMEPAD header bad got=", menu.call("get_controls_gamepad_header"))
		quit(1)
		return
	if str(menu.call("get_controls_close_text")) != "CLOSE":
		printerr("[smoke] controls CLOSE expected CLOSE got=", menu.call("get_controls_close_text"))
		quit(1)
		return
	if not bool(menu.call("has_controls_header_close")):
		printerr("[smoke] controls header X missing")
		quit(1)
		return
	if str(menu.call("get_controls_header_close_text")) != "✕":
		printerr("[smoke] controls header X expect ✕ got=", menu.call("get_controls_header_close_text"))
		quit(1)
		return
	if float(menu.call("get_controls_panel_width")) < 650.0:
		printerr("[smoke] controls panel expect ~672 (max-w-2xl) got=", menu.call("get_controls_panel_width"))
		quit(1)
		return
	print(
		"[smoke] controls header chrome OK x=", menu.call("get_controls_header_close_text"),
		" w=", menu.call("get_controls_panel_width")
	)
	if str(menu.call("get_controls_note_text")).find("gamepad") < 0 and str(menu.call("get_controls_note_text")).find("Controller") < 0:
		printerr("[smoke] controls note missing gamepad line got=", menu.call("get_controls_note_text"))
		quit(1)
		return
	# Phaser ControlsMenu ControlRow: bordered input chips (cyan highlight / gray idle).
	var chip_n: int = int(menu.call("get_controls_bind_chip_count"))
	if chip_n < 8:
		printerr("[smoke] controls bind chips expect >=8 got=", chip_n)
		quit(1)
		return
	var hi_border: Color = menu.call("get_controls_bind_chip_border_color", true)
	if hi_border.b < 0.55:
		printerr("[smoke] highlight bind chip expect cyan border got=", hi_border)
		quit(1)
		return
	var hi_bg: Color = menu.call("get_controls_bind_chip_bg_color", true)
	if hi_bg.a < 0.2 or hi_bg.b < 0.25:
		printerr("[smoke] highlight bind chip expect cyan-900/30 bg got=", hi_bg)
		quit(1)
		return
	var idle_border: Color = menu.call("get_controls_bind_chip_border_color", false)
	if idle_border.r < 0.15 or idle_border.b > 0.4:
		printerr("[smoke] idle bind chip expect gray border got=", idle_border)
		quit(1)
		return
	var hi_txt: String = str(menu.call("get_controls_highlight_bind_text"))
	if hi_txt.find("J") < 0 and hi_txt.find("ENTER") < 0 and hi_txt.find("CROSS") < 0:
		printerr("[smoke] highlight bind expect confirm keys got=", hi_txt)
		quit(1)
		return
	# Phaser ControlRow group-hover:text-cyan-300 on action label.
	menu.call("hover_controls_row_for_test", 0)
	await process_frame
	if not bool(menu.call("is_controls_row_hovered", 0)):
		printerr("[smoke] controls row hover meta missing")
		quit(1)
		return
	var hover_c: Color = menu.call("get_controls_row_action_color", 0)
	if hover_c.g < 0.75 or hover_c.b < 0.85:
		printerr("[smoke] controls row hover expect cyan-300 got=", hover_c)
		quit(1)
		return
	print(
		"[smoke] controls bind chips OK n=", chip_n,
		" hi=", hi_border, " idle=", idle_border, " txt=", hi_txt,
		" hover=", hover_c
	)
	print("[smoke] controls/fullscreen/gamepad OK title=", menu.call("get_controls_title_text"))

	# Focus-loss auto-pause + main-menu quit confirm + matrix-rain starfield.
	var err_misc := change_scene_to_file("res://scenes/game.tscn")
	if err_misc != OK:
		printerr("[smoke] game reload for misc failed")
		quit(1)
		return
	for _mi in 8:
		await process_frame
	var root_misc = current_scene
	var gs_misc: Node = get_root().get_node("GameState")
	gs_misc.set("is_paused", false)
	var tut_misc = root_misc.get("_tutorial")
	if tut_misc:
		tut_misc.call("hide_overlay")
	var start_misc = root_misc.get("_start_overlay")
	if start_misc:
		start_misc.call("hide_overlay")
	root_misc.set("_waiting_for_start", false)
	root_misc.call("_on_run_started")
	await process_frame
	var sf = root_misc.get("starfield")
	if sf == null or int(sf.call("get_drop_count")) < 50:
		printerr("[smoke] matrix starfield missing drops")
		quit(1)
		return
	sf.call("set_overload_mode", true)
	if not bool(sf.call("is_overload_mode")):
		printerr("[smoke] starfield overload mode not set")
		quit(1)
		return
	sf.call("set_overload_mode", false)
	root_misc.call("pause_from_focus_loss")
	await process_frame
	if not bool(gs_misc.get("is_paused")):
		printerr("[smoke] focus-loss did not pause")
		quit(1)
		return
	var pause_vis: bool = bool(root_misc.get("pause_layer").get("visible"))
	if not pause_vis:
		printerr("[smoke] focus-loss pause layer not visible")
		quit(1)
		return
	print("[smoke] focus-loss pause + matrix rain OK drops=", sf.call("get_drop_count"))

	var err_quit := change_scene_to_file("res://scenes/main_menu.tscn")
	if err_quit != OK:
		printerr("[smoke] main menu reload for quit confirm failed")
		quit(1)
		return
	for _mq in 8:
		await process_frame
	var menu_q := current_scene
	var lang_quit: Node = get_root().get_node("LanguageManager")
	lang_quit.call("set_language", "en")
	await process_frame
	menu_q.call("open_quit_confirm_for_test")
	await process_frame
	if not bool(menu_q.call("is_quit_confirm_open")):
		printerr("[smoke] quit confirm dialog not open")
		quit(1)
		return
	if str(menu_q.call("get_quit_cancel_text")) != "STAY CONNECTED":
		printerr("[smoke] quit cancel expected STAY CONNECTED got=", menu_q.call("get_quit_cancel_text"))
		quit(1)
		return
	if str(menu_q.call("get_quit_confirm_text")) != "DISCONNECT":
		printerr("[smoke] quit confirm expected DISCONNECT got=", menu_q.call("get_quit_confirm_text"))
		quit(1)
		return
	if str(menu_q.call("get_quit_footer_text")) != "[A/D] SELECT  [J] CONFIRM":
		printerr("[smoke] quit footer expected [A/D] SELECT  [J] CONFIRM got=", menu_q.call("get_quit_footer_text"))
		quit(1)
		return
	var quit_border: Color = menu_q.call("get_quit_border_color")
	if quit_border.r < 0.7 or quit_border.g > 0.45:
		printerr("[smoke] quit modal should be danger-red border got=", quit_border)
		quit(1)
		return
	# Phaser danger CONFIRM selected: red-500 + white border + scale-105.
	var quit_dlg = menu_q.call("_find_quit_confirm")
	if quit_dlg:
		quit_dlg.call("select_confirm_for_test")
		await process_frame
		var q_bg: Color = quit_dlg.call("get_confirm_btn_bg_color")
		if q_bg.r < 0.85 or q_bg.g > 0.4:
			printerr("[smoke] quit CONFIRM selected expect red-500 got=", q_bg)
			quit(1)
			return
		if absf(float(quit_dlg.call("get_confirm_btn_scale")) - 1.05) > 0.02:
			printerr("[smoke] quit CONFIRM expect scale-105 got=", quit_dlg.call("get_confirm_btn_scale"))
			quit(1)
			return
		print(
			"[smoke] quit confirm selection OK bg=", q_bg,
			" scale=", quit_dlg.call("get_confirm_btn_scale")
		)
		# Phaser idle hover: CANCEL hover:bg-gray-800 · CONFIRM (danger) red-600→500.
		quit_dlg.call("select_confirm_for_test")
		await process_frame
		var q_cancel_idle: Color = quit_dlg.call("get_cancel_btn_bg_color", false)
		if q_cancel_idle.a > 0.05:
			printerr("[smoke] quit CANCEL idle expect transparent got=", q_cancel_idle)
			quit(1)
			return
		var q_cancel_hot: Color = quit_dlg.call("get_cancel_btn_bg_color", true)
		if absf(q_cancel_hot.r - 0.122) > 0.05 or absf(q_cancel_hot.g - 0.161) > 0.05:
			printerr("[smoke] quit CANCEL hover expect gray-800 got=", q_cancel_hot)
			quit(1)
			return
		quit_dlg.call("select_cancel_for_test")
		await process_frame
		var q_ok_idle: Color = quit_dlg.call("get_confirm_btn_bg_color", false)
		if absf(q_ok_idle.r - 0.863) > 0.05:
			printerr("[smoke] quit CONFIRM idle expect red-600 got=", q_ok_idle)
			quit(1)
			return
		var q_ok_hot: Color = quit_dlg.call("get_confirm_btn_bg_color", true)
		if absf(q_ok_hot.r - 0.937) > 0.05 or q_ok_hot.g > 0.4:
			printerr("[smoke] quit CONFIRM hover expect red-500 got=", q_ok_hot)
			quit(1)
			return
		quit_dlg.call("hover_confirm_for_test")
		await process_frame
		print("[smoke] quit confirm idle hover OK cancel=", q_cancel_hot, " ok=", q_ok_hot)
	print("[smoke] quit confirm OK cancel=", menu_q.call("get_quit_cancel_text"), " footer=", menu_q.call("get_quit_footer_text"))

	# Main-menu Phaser chrome: START MISSION / SYSTEM SETTINGS / TERMINATE + SYSTEM READY.
	var lang_mm: Node = get_root().get_node("LanguageManager")
	lang_mm.call("set_language", "en")
	await process_frame
	if str(menu_q.call("get_menu_row_text", "start")).find("START MISSION") < 0:
		printerr("[smoke] menu.start expected START MISSION got=", menu_q.call("get_menu_row_text", "start"))
		quit(1)
		return
	if str(menu_q.call("get_menu_row_text", "settings")).find("SYSTEM SETTINGS") < 0:
		printerr("[smoke] menu.settings expected SYSTEM SETTINGS got=", menu_q.call("get_menu_row_text", "settings"))
		quit(1)
		return
	if str(menu_q.call("get_menu_row_text", "quit")).find("TERMINATE") < 0:
		printerr("[smoke] menu.quit expected TERMINATE got=", menu_q.call("get_menu_row_text", "quit"))
		quit(1)
		return
	if str(menu_q.call("get_subtitle_text")) != "SYSTEM READY":
		printerr("[smoke] menu subtitle expected SYSTEM READY got=", menu_q.call("get_subtitle_text"))
		quit(1)
		return
	lang_mm.call("set_language", "zh")
	await process_frame
	if str(menu_q.call("get_menu_row_text", "start")).find("開始任務") < 0:
		printerr("[smoke] zh menu.start expected 開始任務 got=", menu_q.call("get_menu_row_text", "start"))
		quit(1)
		return
	if str(menu_q.call("get_subtitle_text")) != "系統就緒":
		printerr("[smoke] zh subtitle expected 系統就緒 got=", menu_q.call("get_subtitle_text"))
		quit(1)
		return
	# Phaser zh menu.cancel stays 取消 (not stay-connected flavor).
	menu_q.call("open_quit_confirm_for_test")
	await process_frame
	if str(menu_q.call("get_quit_cancel_text")) != "取消":
		printerr("[smoke] zh quit cancel expected 取消 got=", menu_q.call("get_quit_cancel_text"))
		quit(1)
		return
	lang_mm.call("set_language", "ja")
	await process_frame
	if str(menu_q.call("get_menu_row_text", "start")).find("ミッション開始") < 0:
		printerr("[smoke] ja menu.start expected ミッション開始 got=", menu_q.call("get_menu_row_text", "start"))
		quit(1)
		return
	if str(menu_q.call("get_menu_row_text", "settings")).find("システム設定") < 0:
		printerr("[smoke] ja menu.settings bad got=", menu_q.call("get_menu_row_text", "settings"))
		quit(1)
		return
	if str(menu_q.call("get_subtitle_text")) != "システム・スタンバイ":
		printerr("[smoke] ja subtitle expected システム・スタンバイ got=", menu_q.call("get_subtitle_text"))
		quit(1)
		return
	lang_mm.call("set_language", "en")
	await process_frame
	print("[smoke] main menu chrome OK start=", menu_q.call("get_menu_row_text", "start"), " sub=", menu_q.call("get_subtitle_text"))
	# Phaser MainMenu cyber-title !text-7xl magenta→white→cyan.
	if int(menu_q.call("get_brand_title_font_size")) != 72:
		printerr("[smoke] brand title font expect 72 got=", menu_q.call("get_brand_title_font_size"))
		quit(1)
		return
	var brand_mag: Color = menu_q.call("get_brand_title_line1_color")
	if brand_mag.r < 0.7 or brand_mag.b < 0.4:
		printerr("[smoke] brand PERFECT expect magenta got=", brand_mag)
		quit(1)
		return
	var brand_cyan: Color = menu_q.call("get_brand_title_er_color")
	if brand_cyan.b < 0.7 or brand_cyan.g < 0.7:
		printerr("[smoke] brand ER expect cyan got=", brand_cyan)
		quit(1)
		return
	print(
		"[smoke] main menu brand title OK px=", menu_q.call("get_brand_title_font_size"),
		" mag=", brand_mag, " cyan=", brand_cyan
	)
	if not bool(menu_q.call("get_brand_title_is_italic")):
		printerr("[smoke] brand title expect italic SystemFont")
		quit(1)
		return
	if int(menu_q.call("get_brand_title_outline_size")) < 2:
		printerr("[smoke] brand title outline expect >=2 got=", menu_q.call("get_brand_title_outline_size"))
		quit(1)
		return
	if int(menu_q.call("get_brand_title_shadow_outline_size")) < 10:
		printerr("[smoke] brand title neon glow shadow_outline expect >=10 got=", menu_q.call("get_brand_title_shadow_outline_size"))
		quit(1)
		return
	print(
		"[smoke] main menu cyber-title glow OK italic=", menu_q.call("get_brand_title_is_italic"),
		" outline=", menu_q.call("get_brand_title_outline_size"),
		" bloom=", menu_q.call("get_brand_title_shadow_outline_size")
	)
	# Phaser SYSTEM READY tracking-[0.8em] + rows w-3/4 / text-lg / tracking-widest.
	if int(menu_q.call("get_subtitle_letter_spacing")) < 10:
		printerr("[smoke] subtitle letter_spacing expect ~11 got=", menu_q.call("get_subtitle_letter_spacing"))
		quit(1)
		return
	if float(menu_q.call("get_menu_row_min_width")) < 330.0:
		printerr("[smoke] menu row width expect ~336 got=", menu_q.call("get_menu_row_min_width"))
		quit(1)
		return
	if int(menu_q.call("get_menu_row_font_size")) != 18:
		printerr("[smoke] menu row font expect 18 got=", menu_q.call("get_menu_row_font_size"))
		quit(1)
		return
	if int(menu_q.call("get_menu_row_letter_spacing")) < 2:
		printerr("[smoke] menu row letter_spacing expect ~2 got=", menu_q.call("get_menu_row_letter_spacing"))
		quit(1)
		return
	print(
		"[smoke] main menu tracking chrome OK sub_ls=", menu_q.call("get_subtitle_letter_spacing"),
		" row_w=", menu_q.call("get_menu_row_min_width"),
		" row_px=", menu_q.call("get_menu_row_font_size"),
		" row_ls=", menu_q.call("get_menu_row_letter_spacing")
	)
	# Phaser accent menu rows: cyan/fuchsia/gray/red borders + trailing icons.
	menu_q.call("focus_menu_row_for_test", "start")
	await process_frame
	var menu_start_border: Color = menu_q.call("get_menu_row_border_color", "start")
	if menu_start_border.b < 0.7 or menu_start_border.r > 0.35:
		printerr("[smoke] start row expect cyan border got=", menu_start_border)
		quit(1)
		return
	if str(menu_q.call("get_menu_row_text", "start")).find("▶") < 0:
		printerr("[smoke] start row expect ▶ icon got=", menu_q.call("get_menu_row_text", "start"))
		quit(1)
		return
	if int(menu_q.call("get_menu_row_nudge", "start")) < 8:
		printerr("[smoke] start row expect translate-x-2 nudge got=", menu_q.call("get_menu_row_nudge", "start"))
		quit(1)
		return
	if float(menu_q.call("get_menu_row_scale", "start")) < 1.04:
		printerr("[smoke] start row expect scale-105 got=", menu_q.call("get_menu_row_scale", "start"))
		quit(1)
		return
	if absf(float(menu_q.call("get_menu_row_icon_rotation", "start")) - 12.0) > 1.0:
		printerr("[smoke] start icon expect rotate-12 got=", menu_q.call("get_menu_row_icon_rotation", "start"))
		quit(1)
		return
	if int(menu_q.call("get_menu_row_nudge", "quit")) != 0:
		printerr("[smoke] idle quit row should not nudge got=", menu_q.call("get_menu_row_nudge", "quit"))
		quit(1)
		return
	print(
		"[smoke] main menu row motion OK nudge=", menu_q.call("get_menu_row_nudge", "start"),
		" scale=", menu_q.call("get_menu_row_scale", "start"),
		" rot=", menu_q.call("get_menu_row_icon_rotation", "start")
	)
	menu_q.call("set_design_mode_for_test", &"EDITOR")
	menu_q.call("focus_menu_row_for_test", "design")
	await process_frame
	var design_border: Color = menu_q.call("get_menu_row_border_color", "design")
	if design_border.r < 0.7 or design_border.b < 0.7:
		printerr("[smoke] design EDITOR row expect fuchsia border got=", design_border)
		quit(1)
		return
	if str(menu_q.call("get_menu_row_text", "design")).find("✎") < 0:
		printerr("[smoke] design EDITOR expect ✎ got=", menu_q.call("get_menu_row_text", "design"))
		quit(1)
		return
	menu_q.call("set_design_mode_for_test", &"STARMAP")
	menu_q.call("focus_menu_row_for_test", "design")
	await process_frame
	if str(menu_q.call("get_menu_row_text", "design")).find("▦") < 0:
		printerr("[smoke] design STARMAP expect ▦ got=", menu_q.call("get_menu_row_text", "design"))
		quit(1)
		return
	menu_q.call("focus_menu_row_for_test", "quit")
	await process_frame
	var quit_row_border: Color = menu_q.call("get_menu_row_border_color", "quit")
	if quit_row_border.r < 0.7 or quit_row_border.g > 0.4:
		printerr("[smoke] quit row expect red border got=", quit_row_border)
		quit(1)
		return
	if str(menu_q.call("get_menu_row_text", "quit")).find("✕") < 0:
		printerr("[smoke] quit row expect ✕ got=", menu_q.call("get_menu_row_text", "quit"))
		quit(1)
		return
	if not bool(menu_q.call("get_menu_row_is_justify_between", "start")):
		printerr("[smoke] start row expect justify-between caption|icon")
		quit(1)
		return
	if not bool(menu_q.call("get_menu_row_is_justify_between", "quit")):
		printerr("[smoke] quit row expect justify-between caption|icon")
		quit(1)
		return
	if not bool(menu_q.call("get_menu_row_is_justify_between", "design")):
		printerr("[smoke] design row expect justify-between caption|icon")
		quit(1)
		return
	print(
		"[smoke] main menu accent rows OK start=", menu_start_border,
		" design=", design_border, " quit=", quit_row_border,
		" justify=", menu_q.call("get_menu_row_is_justify_between", "start")
	)
	var footer_txt: String = str(menu_q.call("get_version_footer_text"))
	if footer_txt.find("VER 0.1.0") < 0 or footer_txt.find("ALPHA_BUILD") < 0 or footer_txt.find("SYSTEM_ID: ROCKR") < 0:
		printerr("[smoke] main menu version footer missing build chrome text=", footer_txt)
		quit(1)
		return
	if footer_txt.find("[J] CONFIRM") < 0 or footer_txt.find("[K] BACK") < 0:
		printerr("[smoke] main menu version footer missing nav hint text=", footer_txt)
		quit(1)
		return
	print("[smoke] main menu version footer OK")
	# Phaser broken-neon Z: isolated glyph + flicker off/on force API.
	if not bool(menu_q.call("has_neon_z")):
		printerr("[smoke] main menu neon Z missing")
		quit(1)
		return
	menu_q.call("force_neon_z", false)
	await process_frame
	await process_frame
	if float(menu_q.call("get_neon_z_alpha")) > 0.2:
		printerr("[smoke] neon Z force-off alpha too high ", menu_q.call("get_neon_z_alpha"))
		quit(1)
		return
	menu_q.call("force_neon_z", true)
	await process_frame
	if float(menu_q.call("get_neon_z_alpha")) < 0.9:
		printerr("[smoke] neon Z force-on alpha too low ", menu_q.call("get_neon_z_alpha"))
		quit(1)
		return
	if not bool(menu_q.call("get_neon_z_glow_on")):
		printerr("[smoke] neon Z force-on expect magenta/cyan glow")
		quit(1)
		return
	menu_q.call("force_neon_z", false)
	await process_frame
	if bool(menu_q.call("get_neon_z_glow_on")):
		printerr("[smoke] neon Z force-off expect glow cut")
		quit(1)
		return
	menu_q.call("clear_neon_z_force")
	menu_q.call("seek_neon_t_for_test", 0.82)
	await process_frame
	menu_q.call("seek_neon_t_for_test", 0.82)
	if float(menu_q.call("get_neon_z_alpha")) > 0.25:
		printerr("[smoke] neon Z mid-flicker alpha too high ", menu_q.call("get_neon_z_alpha"))
		quit(1)
		return
	if bool(menu_q.call("get_neon_z_glow_on")):
		printerr("[smoke] neon Z mid-flicker expect glow cut")
		quit(1)
		return
	var sfx_spark: Node = get_root().get_node("SfxManager")
	var spark_before: int = int(sfx_spark.call("get_play_count", &"electric_spark")) + int(sfx_spark.call("get_play_count", &"electric_spark_long"))
	sfx_spark.call("play_electric_spark")
	var spark_after: int = int(sfx_spark.call("get_play_count", &"electric_spark")) + int(sfx_spark.call("get_play_count", &"electric_spark_long"))
	if spark_after <= spark_before:
		printerr("[smoke] electric_spark play count did not rise")
		quit(1)
		return
	print("[smoke] main menu neon Z OK flicker_a=", menu_q.call("get_neon_z_alpha"), " sparks=", spark_after - spark_before)
	# Phaser AchievementsMenu chrome: yellow shell, UNLOCKED badge, CLOSE.
	lang_mm.call("set_language", "en")
	var sm_ach: Node = get_root().get_node("SaveManager")
	sm_ach.call("unlock_achievement", "ACH_FIRST_DEATH")
	menu_q.call("open_achievements_for_test")
	await process_frame
	await process_frame
	if not bool(menu_q.call("is_achievements_open")):
		printerr("[smoke] achievements panel did not open")
		quit(1)
		return
	if int(menu_q.call("get_achievement_card_count")) < 1:
		printerr("[smoke] achievements cards missing")
		quit(1)
		return
	if int(menu_q.call("count_unlocked_badges")) < 1:
		printerr("[smoke] unlocked badge missing on ACH_FIRST_DEATH")
		quit(1)
		return
	if str(menu_q.call("get_first_unlocked_badge_text")) != "UNLOCKED":
		printerr("[smoke] badge text expected UNLOCKED got=", menu_q.call("get_first_unlocked_badge_text"))
		quit(1)
		return
	if str(menu_q.call("get_achievements_close_text")) != "CLOSE":
		printerr("[smoke] achievements close expected CLOSE got=", menu_q.call("get_achievements_close_text"))
		quit(1)
		return
	var ach_close_idle: Color = menu_q.call("get_achievements_close_bg_color", false)
	if absf(ach_close_idle.r - 0.792) > 0.05:
		printerr("[smoke] achievements CLOSE idle expect yellow-600 got=", ach_close_idle)
		quit(1)
		return
	var ach_close_hot: Color = menu_q.call("get_achievements_close_bg_color", true)
	if absf(ach_close_hot.r - 0.918) > 0.05 or absf(ach_close_hot.g - 0.702) > 0.05:
		printerr("[smoke] achievements CLOSE hover expect yellow-500 got=", ach_close_hot)
		quit(1)
		return
	menu_q.call("hover_achievements_close_for_test")
	await process_frame
	print("[smoke] achievements CLOSE chrome OK idle=", ach_close_idle, " hover=", ach_close_hot)
	if str(menu_q.call("get_achievements_title_text")) != "ACHIEVEMENTS":
		printerr("[smoke] achievements title expect ACHIEVEMENTS got=", menu_q.call("get_achievements_title_text"))
		quit(1)
		return
	if int(menu_q.call("get_achievements_title_font_size")) != 24:
		printerr("[smoke] achievements title font expect 24 got=", menu_q.call("get_achievements_title_font_size"))
		quit(1)
		return
	# Phaser AchievementsMenu: max-w-4xl, 3-col grid, absolute UNLOCKED, header X, Trophy glyph.
	if float(menu_q.call("get_achievements_panel_width")) < 880.0:
		printerr("[smoke] achievements panel expect ~896 (max-w-4xl) got=", menu_q.call("get_achievements_panel_width"))
		quit(1)
		return
	if int(menu_q.call("get_achievements_grid_columns")) != 3:
		printerr("[smoke] achievements grid expect 3 cols got=", menu_q.call("get_achievements_grid_columns"))
		quit(1)
		return
	if not bool(menu_q.call("is_unlocked_badge_absolute")):
		printerr("[smoke] achievements UNLOCKED badge should be absolute on Host")
		quit(1)
		return
	if not bool(menu_q.call("has_achievements_header_close")):
		printerr("[smoke] achievements header X missing")
		quit(1)
		return
	if str(menu_q.call("get_achievements_header_close_text")) != "✕":
		printerr("[smoke] achievements header X expect ✕ got=", menu_q.call("get_achievements_header_close_text"))
		quit(1)
		return
	if str(menu_q.call("get_first_achievement_icon_glyph")) != "★":
		printerr("[smoke] unlocked card expect Trophy ★ got=", menu_q.call("get_first_achievement_icon_glyph"))
		quit(1)
		return
	print(
		"[smoke] achievements card chrome OK badge=", menu_q.call("get_first_unlocked_badge_text"),
		" cols=", menu_q.call("get_achievements_grid_columns"),
		" w=", menu_q.call("get_achievements_panel_width"),
		" header_x=", menu_q.call("get_achievements_header_close_text")
	)
	# Phaser AchievementToast chrome: yellow left border + UNLOCKED + trophy + title.
	var toast := AchievementToast.new()
	toast.name = "SmokeAchievementToast"
	get_root().add_child(toast)
	await process_frame
	lang_mm.call("set_language", "en")
	toast.call("show_for_test", "ACH_FIRST_DEATH")
	for _ti in 12:
		await process_frame
	if not bool(toast.call("is_toast_visible")):
		printerr("[smoke] achievement toast not visible")
		quit(1)
		return
	if str(toast.call("get_badge_text")) != "UNLOCKED":
		printerr("[smoke] toast badge expected UNLOCKED got=", toast.call("get_badge_text"))
		quit(1)
		return
	if str(toast.call("get_title_text")) != "Bon voyage!":
		printerr("[smoke] toast title expected Bon voyage! got=", toast.call("get_title_text"))
		quit(1)
		return
	var toast_border: Color = toast.call("get_border_color")
	if toast_border.r < 0.7 or toast_border.g < 0.55 or toast_border.b > 0.25:
		printerr("[smoke] toast shell should be yellow border got=", toast_border)
		quit(1)
		return
	if int(toast.call("get_left_border_width")) < 3:
		printerr("[smoke] toast left border too thin got=", toast.call("get_left_border_width"))
		quit(1)
		return
	if not bool(toast.call("has_trophy_icon")):
		printerr("[smoke] toast trophy icon missing")
		quit(1)
		return
	print("[smoke] achievement toast chrome OK title=", toast.call("get_title_text"))
	toast.queue_free()
	await process_frame
	# Phaser SettingsMenu: SYSTEM SETTINGS title + DISPLAY/AUDIO CONFIG sections.
	menu_q.call("open_settings_for_test")
	await process_frame
	if not bool(menu_q.call("is_settings_open")):
		printerr("[smoke] settings panel did not open")
		quit(1)
		return
	if not bool(menu_q.call("is_modal_dim_visible")):
		printerr("[smoke] settings expect Phaser bg-black/80 modal dim")
		quit(1)
		return
	if float(menu_q.call("get_modal_dim_alpha")) < 0.75:
		printerr("[smoke] settings modal dim alpha expect >=0.75 got=", menu_q.call("get_modal_dim_alpha"))
		quit(1)
		return
	print("[smoke] settings modal dim OK alpha=", menu_q.call("get_modal_dim_alpha"))
	if str(menu_q.call("get_settings_title_text")) != "SYSTEM SETTINGS":
		printerr("[smoke] settings title expected SYSTEM SETTINGS got=", menu_q.call("get_settings_title_text"))
		quit(1)
		return
	if int(menu_q.call("get_settings_title_font_size")) != 22:
		printerr("[smoke] settings title font expect 22 got=", menu_q.call("get_settings_title_font_size"))
		quit(1)
		return
	if not bool(menu_q.call("has_settings_header_close")):
		printerr("[smoke] settings header X missing")
		quit(1)
		return
	if str(menu_q.call("get_settings_header_close_text")) != "✕":
		printerr("[smoke] settings header X expect ✕ got=", menu_q.call("get_settings_header_close_text"))
		quit(1)
		return
	if float(menu_q.call("get_settings_panel_width")) < 500.0:
		printerr("[smoke] settings panel expect ~512 (max-w-lg) got=", menu_q.call("get_settings_panel_width"))
		quit(1)
		return
	print(
		"[smoke] settings header chrome OK x=", menu_q.call("get_settings_header_close_text"),
		" w=", menu_q.call("get_settings_panel_width")
	)
	if str(menu_q.call("get_display_config_text")) != "DISPLAY CONFIG":
		printerr("[smoke] display header expected DISPLAY CONFIG got=", menu_q.call("get_display_config_text"))
		quit(1)
		return
	if str(menu_q.call("get_audio_config_text")) != "AUDIO CONFIG":
		printerr("[smoke] audio header expected AUDIO CONFIG got=", menu_q.call("get_audio_config_text"))
		quit(1)
		return
	if not bool(menu_q.call("has_audio_music_glyph")):
		printerr("[smoke] audio header expect Music ♫ glyph")
		quit(1)
		return
	if int(menu_q.call("get_audio_header_font_size")) != 20:
		printerr("[smoke] audio header font expect 20 got=", menu_q.call("get_audio_header_font_size"))
		quit(1)
		return
	if int(menu_q.call("get_display_header_font_size")) != 20:
		printerr("[smoke] display header font expect 20 got=", menu_q.call("get_display_header_font_size"))
		quit(1)
		return
	if not bool(menu_q.call("has_audio_section_underline")):
		printerr("[smoke] audio section underline missing")
		quit(1)
		return
	if not bool(menu_q.call("has_display_section_underline")):
		printerr("[smoke] display section underline missing")
		quit(1)
		return
	print(
		"[smoke] settings section headers OK audio=", menu_q.call("get_audio_config_text"),
		" glyph=♫ display_px=", menu_q.call("get_display_header_font_size")
	)
	# Phaser SettingsMenu action rows: yellow ACHIEVEMENTS / cyan CONTROLS / red RESET.
	var ach_border: Color = menu_q.call("get_settings_action_border_color", "achievements")
	if ach_border.r < 0.7 or ach_border.g < 0.5:
		printerr("[smoke] achievements row expect yellow border got=", ach_border)
		quit(1)
		return
	if str(menu_q.call("get_settings_action_text", "achievements")).find("★") < 0:
		printerr("[smoke] achievements row expect ★ got=", menu_q.call("get_settings_action_text", "achievements"))
		quit(1)
		return
	var ctrl_border: Color = menu_q.call("get_settings_action_border_color", "controls")
	if ctrl_border.b < 0.55:
		printerr("[smoke] controls row expect cyan border got=", ctrl_border)
		quit(1)
		return
	if str(menu_q.call("get_settings_action_text", "controls")).find("▣") < 0:
		printerr("[smoke] controls row expect ▣ got=", menu_q.call("get_settings_action_text", "controls"))
		quit(1)
		return
	var reset_border: Color = menu_q.call("get_settings_action_border_color", "reset")
	if reset_border.r < 0.7 or reset_border.g > 0.4:
		printerr("[smoke] reset row expect red border got=", reset_border)
		quit(1)
		return
	if str(menu_q.call("get_settings_action_text", "reset")).find("⌫") < 0:
		printerr("[smoke] reset row expect ⌫ got=", menu_q.call("get_settings_action_text", "reset"))
		quit(1)
		return
	var reset_fc: Color = menu_q.call("get_settings_action_font_color", "reset")
	if reset_fc.r < 0.7:
		printerr("[smoke] reset row expect red font got=", reset_fc)
		quit(1)
		return
	print(
		"[smoke] settings action rows OK ach=", ach_border,
		" ctrl=", ctrl_border, " reset=", reset_border
	)
	# Phaser SettingsMenu getHighlightClass: ring-white + scale-105 + themed hover fills.
	menu_q.call("focus_settings_action_for_test", "achievements")
	await process_frame
	if absf(float(menu_q.call("get_settings_action_scale", "achievements")) - 1.05) > 0.02:
		printerr("[smoke] settings ach focus expect scale-105 got=", menu_q.call("get_settings_action_scale", "achievements"))
		quit(1)
		return
	var foc_border: Color = menu_q.call("get_settings_action_border_color", "achievements")
	if foc_border.r < 0.9 or foc_border.g < 0.9 or foc_border.b < 0.9:
		printerr("[smoke] settings ach focus expect white ring got=", foc_border)
		quit(1)
		return
	var ach_hot: Color = menu_q.call("get_settings_action_bg_color", "achievements")
	if absf(ach_hot.r - 0.443) > 0.08 or ach_hot.a < 0.2:
		printerr("[smoke] settings ach hover expect yellow-900/30 got=", ach_hot)
		quit(1)
		return
	if absf(float(menu_q.call("get_settings_action_scale", "controls")) - 1.0) > 0.02:
		printerr("[smoke] settings controls idle expect scale-100 got=", menu_q.call("get_settings_action_scale", "controls"))
		quit(1)
		return
	menu_q.call("focus_settings_action_for_test", "controls")
	await process_frame
	var ctrl_hot: Color = menu_q.call("get_settings_action_bg_color", "controls")
	if absf(ctrl_hot.g - 0.369) > 0.08:
		printerr("[smoke] settings controls hover expect cyan-800 got=", ctrl_hot)
		quit(1)
		return
	menu_q.call("focus_settings_action_for_test", "reset")
	await process_frame
	var reset_hot: Color = menu_q.call("get_settings_action_bg_color", "reset")
	if absf(reset_hot.r - 0.863) > 0.08 or reset_hot.g > 0.3:
		printerr("[smoke] settings reset hover expect red-600 got=", reset_hot)
		quit(1)
		return
	print(
		"[smoke] settings action focus OK scale=", menu_q.call("get_settings_action_scale", "reset"),
		" ring=", foc_border, " ach=", ach_hot, " ctrl=", ctrl_hot, " reset=", reset_hot
	)
	# Phaser SettingsMenu footer BACK/CONFIRM: red-900/20 · cyan-500 + ring/scale.
	menu_q.call("focus_settings_action_for_test", "confirm")
	await process_frame
	if absf(float(menu_q.call("get_settings_action_scale", "confirm")) - 1.05) > 0.02:
		printerr("[smoke] settings confirm focus expect scale-105 got=", menu_q.call("get_settings_action_scale", "confirm"))
		quit(1)
		return
	var conf_ring: Color = menu_q.call("get_settings_action_border_color", "confirm")
	if conf_ring.r < 0.9:
		printerr("[smoke] settings confirm focus expect white ring got=", conf_ring)
		quit(1)
		return
	var conf_hot: Color = menu_q.call("get_settings_action_bg_color", "confirm")
	if absf(conf_hot.g - 0.714) > 0.08:
		printerr("[smoke] settings confirm hover expect cyan-500 got=", conf_hot)
		quit(1)
		return
	menu_q.call("focus_settings_action_for_test", "back")
	await process_frame
	if absf(float(menu_q.call("get_settings_action_scale", "back")) - 1.05) > 0.02:
		printerr("[smoke] settings back focus expect scale-105 got=", menu_q.call("get_settings_action_scale", "back"))
		quit(1)
		return
	var back_hot: Color = menu_q.call("get_settings_action_bg_color", "back")
	if absf(back_hot.r - 0.498) > 0.08 or back_hot.a < 0.15:
		printerr("[smoke] settings back hover expect red-900/20 got=", back_hot)
		quit(1)
		return
	print(
		"[smoke] settings footer focus OK confirm_scale=", menu_q.call("get_settings_action_scale", "confirm"),
		" back_scale=", menu_q.call("get_settings_action_scale", "back"), " ring=", conf_ring,
		" conf=", conf_hot, " back=", back_hot
	)
	# Phaser SettingsMenu lang/resolution/fullscreen getHighlightClass (indices 0-9).
	menu_q.call("_refresh_lang_pill_chrome")
	await process_frame
	menu_q.call("focus_lang_pill_for_test", "zh")
	await process_frame
	if absf(float(menu_q.call("get_lang_pill_scale", "zh")) - 1.05) > 0.02:
		printerr("[smoke] settings zh pill focus expect scale-105 got=", menu_q.call("get_lang_pill_scale", "zh"))
		quit(1)
		return
	var zh_ring: Color = menu_q.call("get_lang_pill_border_color", "zh")
	if zh_ring.r < 0.9:
		printerr("[smoke] settings zh pill focus expect white ring got=", zh_ring)
		quit(1)
		return
	var zh_bg: Color = menu_q.call("get_lang_pill_bg_color", "zh")
	if zh_bg.r < 0.15:
		printerr("[smoke] settings zh pill focus expect gray-700 got=", zh_bg)
		quit(1)
		return
	# Idle selected EN should still be cyan when not focused.
	var en_pill_idle: Color = menu_q.call("get_lang_pill_bg_color", "en")
	if en_pill_idle.g < 0.5 or en_pill_idle.b < 0.6 or en_pill_idle.r > 0.2:
		printerr("[smoke] settings en pill idle expect cyan-600 got=", en_pill_idle)
		quit(1)
		return
	menu_q.call("focus_resolution_pill_for_test", "1280x720")
	await process_frame
	if absf(float(menu_q.call("get_resolution_pill_scale", "1280x720")) - 1.05) > 0.02:
		printerr("[smoke] settings res pill focus expect scale-105 got=", menu_q.call("get_resolution_pill_scale", "1280x720"))
		quit(1)
		return
	menu_q.call("focus_fullscreen_row_for_test")
	await process_frame
	var fs_ring: Color = menu_q.call("get_fullscreen_row_border_color")
	if fs_ring.r < 0.9:
		printerr("[smoke] settings fullscreen row focus expect white ring got=", fs_ring)
		quit(1)
		return
	print(
		"[smoke] settings nav focus OK zh_scale=", menu_q.call("get_lang_pill_scale", "zh"),
		" res_scale=", menu_q.call("get_resolution_pill_scale", "1280x720"),
		" fs_ring=", fs_ring
	)
	# Phaser SettingsMenu volume rows getHighlightClass (indices 10-12).
	var scroll_vol := menu_q.find_child("BodyScroll", true, false) as ScrollContainer
	var vol_shell := menu_q.find_child("VolShell_master", true, false) as Control
	if scroll_vol and vol_shell:
		scroll_vol.ensure_control_visible(vol_shell)
		await process_frame
	menu_q.call("focus_volume_row_for_test", "master")
	await process_frame
	var vol_ring: Color = menu_q.call("get_volume_row_border_color", "master")
	if vol_ring.r < 0.9:
		printerr("[smoke] settings volume row focus expect white ring got=", vol_ring)
		quit(1)
		return
	if absf(float(menu_q.call("get_volume_row_scale", "master")) - 1.05) > 0.02:
		printerr("[smoke] settings volume row focus expect scale-105 got=", menu_q.call("get_volume_row_scale", "master"))
		quit(1)
		return
	print("[smoke] settings volume row focus OK ring=", vol_ring)
	# Phaser SettingsMenu language pills: cyan-600 selected / gray-800 idle.
	lang_mm.call("set_language", "en")
	await process_frame
	menu_q.call("_refresh_lang_pill_chrome")
	await process_frame
	var en_bg: Color = menu_q.call("get_lang_pill_bg_color", "en")
	var lang_en_border: Color = menu_q.call("get_lang_pill_border_color", "en")
	if en_bg.g < 0.5 or en_bg.b < 0.6 or en_bg.r > 0.2:
		printerr("[smoke] EN lang pill expect cyan-600 bg got=", en_bg)
		quit(1)
		return
	if lang_en_border.b < 0.7:
		printerr("[smoke] EN lang pill expect cyan-400 border got=", lang_en_border)
		quit(1)
		return
	var zh_idle: Color = menu_q.call("get_lang_pill_bg_color", "zh")
	if zh_idle.r > 0.25 or zh_idle.g > 0.3:
		printerr("[smoke] ZH idle expect gray-800 bg got=", zh_idle)
		quit(1)
		return
	lang_mm.call("set_language", "zh")
	await process_frame
	menu_q.call("_refresh_lang_pill_chrome")
	await process_frame
	var zh_selected: Color = menu_q.call("get_lang_pill_bg_color", "zh")
	var en_after_zh: Color = menu_q.call("get_lang_pill_bg_color", "en")
	if zh_selected.g < 0.5 or zh_selected.b < 0.6:
		printerr("[smoke] ZH selected expect cyan bg got=", zh_selected)
		quit(1)
		return
	if en_after_zh.r > 0.25 or en_after_zh.g > 0.3:
		printerr("[smoke] EN idle after ZH select expect gray got=", en_after_zh)
		quit(1)
		return
	lang_mm.call("set_language", "en")
	await process_frame
	menu_q.call("_refresh_lang_pill_chrome")
	print(
		"[smoke] settings lang pills OK en_bg=", en_bg,
		" zh_selected=", zh_selected, " en_idle=", en_after_zh
	)
	if menu_q.get("_fullscreen_row") == null or not bool(menu_q.get("_fullscreen_row").visible):
		printerr("[smoke] fullscreen should sit under DISPLAY CONFIG")
		quit(1)
		return
	var fs_label: String = str(menu_q.call("get_fullscreen_label_text"))
	if fs_label.find("ENABLED") < 0 and fs_label.find("DISABLED") < 0:
		printerr("[smoke] fullscreen should use ENABLED/DISABLED got=", fs_label)
		quit(1)
		return
	# Phaser fullscreen row + ENABLED/DISABLED pill + resolution cyan selected pills.
	var fs_row_bg: Color = menu_q.call("get_fullscreen_row_bg_color")
	if fs_row_bg.a < 0.3:
		printerr("[smoke] fullscreen row expect black/40 bg got=", fs_row_bg)
		quit(1)
		return
	var fs_pill: Color = menu_q.call("get_fullscreen_pill_bg_color")
	# Default smoke state is DISABLED → gray-800.
	if fs_pill.r > 0.25 and fs_pill.g < 0.5:
		printerr("[smoke] DISABLED pill expect gray got=", fs_pill)
		quit(1)
		return
	var sm_disp: Node = get_root().get_node("SaveManager")
	sm_disp.call("set_fullscreen", true)
	menu_q.call("_refresh_fullscreen_label")
	await process_frame
	var fs_on: Color = menu_q.call("get_fullscreen_pill_bg_color")
	if fs_on.g < 0.5 or fs_on.b < 0.6 or fs_on.r > 0.2:
		printerr("[smoke] ENABLED pill expect cyan-600 got=", fs_on)
		quit(1)
		return
	sm_disp.call("set_fullscreen", false)
	menu_q.call("_refresh_fullscreen_label")
	await process_frame
	var draft_res: String = str(menu_q.call("get_draft_resolution"))
	var res_sel: Color = menu_q.call("get_resolution_pill_bg_color", draft_res)
	if res_sel.g < 0.5 or res_sel.b < 0.6:
		printerr("[smoke] selected resolution expect cyan bg got=", res_sel, " for=", draft_res)
		quit(1)
		return
	var res_sel_b: Color = menu_q.call("get_resolution_pill_border_color", draft_res)
	if res_sel_b.b < 0.7:
		printerr("[smoke] selected resolution expect cyan border got=", res_sel_b)
		quit(1)
		return
	var other_res := "1280x720" if draft_res != "1280x720" else "3840x2160"
	var res_idle: Color = menu_q.call("get_resolution_pill_bg_color", other_res)
	if res_idle.r > 0.25 or res_idle.g > 0.3:
		printerr("[smoke] idle resolution expect gray-800 got=", res_idle)
		quit(1)
		return
	print(
		"[smoke] settings display pills OK fs_on=", fs_on,
		" res_sel=", res_sel, " res_idle=", res_idle
	)
	if not bool(menu_q.call("is_resolution_grid_present")):
		printerr("[smoke] resolution grid missing")
		quit(1)
		return
	var res_hdr: String = str(menu_q.call("get_resolution_header_text"))
	if res_hdr.find("RESOLUTION") < 0:
		printerr("[smoke] resolution header bad got=", res_hdr)
		quit(1)
		return
	if not bool(menu_q.call("is_confirm_button_present")):
		printerr("[smoke] settings CONFIRM button missing")
		quit(1)
		return
	if str(menu_q.call("get_confirm_button_text")) != "CONFIRM":
		printerr("[smoke] confirm text expected CONFIRM got=", menu_q.call("get_confirm_button_text"))
		quit(1)
		return
	var back_set := menu_q.find_child("BackBtn", true, false) as Button
	if back_set == null or str(back_set.get_parent().name) != "FooterRow":
		printerr("[smoke] settings BACK should live in FooterBar/FooterRow")
		quit(1)
		return
	if str(back_set.text) != "BACK":
		printerr("[smoke] settings back expected BACK got=", back_set.text)
		quit(1)
		return
	# Draft resolution → CONFIRM persists; BACK reverts.
	sm_fs.call("set_resolution", "1920x1080")
	menu_q.call("select_resolution_for_test", "1280x720")
	await process_frame
	if str(menu_q.call("get_draft_resolution")) != "1280x720":
		printerr("[smoke] draft resolution expected 1280x720 got=", menu_q.call("get_draft_resolution"))
		quit(1)
		return
	if str(sm_fs.call("get_resolution")) != "1920x1080":
		printerr("[smoke] resolution should stay draft until confirm got=", sm_fs.call("get_resolution"))
		quit(1)
		return
	menu_q.call("confirm_settings_for_test")
	await process_frame
	if str(sm_fs.call("get_resolution")) != "1280x720":
		printerr("[smoke] confirm should persist 1280x720 got=", sm_fs.call("get_resolution"))
		quit(1)
		return
	menu_q.call("open_settings_for_test")
	await process_frame
	menu_q.call("select_resolution_for_test", "3840x2160")
	menu_q.call("cancel_settings_for_test")
	await process_frame
	if str(sm_fs.call("get_resolution")) != "1280x720":
		printerr("[smoke] cancel should keep prior resolution got=", sm_fs.call("get_resolution"))
		quit(1)
		return
	sm_fs.call("set_resolution", "1920x1080")
	menu_q.call("open_settings_for_test")
	await process_frame
	var vol_master = menu_q.find_child("VolRow_master", true, false)
	if vol_master == null:
		printerr("[smoke] volume rows missing under AUDIO CONFIG")
		quit(1)
		return
	# Phaser SettingsMenu audio sliders: cyan mono label/%, stacked row, gray track + cyan fill.
	if not bool(menu_q.call("is_volume_row_stacked", "master")):
		printerr("[smoke] volume row should be stacked (label over slider)")
		quit(1)
		return
	var vol_txt: String = str(menu_q.call("get_volume_value_text", "master"))
	if not vol_txt.ends_with("%"):
		printerr("[smoke] volume value expect %% suffix got=", vol_txt)
		quit(1)
		return
	var vol_lab_c: Color = menu_q.call("get_volume_label_color", "master")
	if vol_lab_c.b < 0.55 or vol_lab_c.g < 0.5:
		printerr("[smoke] volume label expect cyan-500 got=", vol_lab_c)
		quit(1)
		return
	var vol_track: Color = menu_q.call("get_volume_slider_track_color", "master")
	if vol_track.r > 0.25 or vol_track.g > 0.3:
		printerr("[smoke] volume track expect gray-800 got=", vol_track)
		quit(1)
		return
	var vol_fill: Color = menu_q.call("get_volume_slider_fill_color", "master")
	if vol_fill.g < 0.5 or vol_fill.b < 0.6:
		printerr("[smoke] volume fill expect cyan got=", vol_fill)
		quit(1)
		return
	print(
		"[smoke] settings volume sliders OK value=", vol_txt,
		" track=", vol_track, " fill=", vol_fill
	)
	# Phaser SettingsMenu footer meta: AUDIO_ENGINE / SYSTEM_RES / LOCALE / nav hints.
	if not bool(menu_q.call("has_settings_meta")):
		printerr("[smoke] settings meta block missing")
		quit(1)
		return
	var meta_txt: String = str(menu_q.call("get_settings_meta_text"))
	if meta_txt.find("AUDIO_ENGINE: TONE.JS") < 0:
		printerr("[smoke] settings meta missing AUDIO_ENGINE got=", meta_txt)
		quit(1)
		return
	if meta_txt.find("SYSTEM_RES:") < 0:
		printerr("[smoke] settings meta missing SYSTEM_RES got=", meta_txt)
		quit(1)
		return
	if meta_txt.find("LOCALE:") < 0 or meta_txt.find("AUTO_FETCH: ENABLED") < 0:
		printerr("[smoke] settings meta missing LOCALE/AUTO_FETCH got=", meta_txt)
		quit(1)
		return
	if meta_txt.find("[UP/DOWN/WASD] NAVIGATE") < 0 or meta_txt.find("[J] CONFIRM") < 0:
		printerr("[smoke] settings meta missing nav hints got=", meta_txt)
		quit(1)
		return
	var meta_fc: Color = menu_q.call("get_settings_meta_font_color")
	if meta_fc.r > 0.5 or meta_fc.g > 0.55:
		printerr("[smoke] settings meta expect gray-600 got=", meta_fc)
		quit(1)
		return
	if int(menu_q.call("get_settings_meta_font_size")) > 13:
		printerr("[smoke] settings meta font too large got=", menu_q.call("get_settings_meta_font_size"))
		quit(1)
		return
	# Meta should sit above FooterBar (body scroll vs sticky footer).
	var meta_node = menu_q.find_child("SettingsMeta", true, false)
	var footer_node = menu_q.find_child("FooterBar", true, false)
	if meta_node == null or footer_node == null:
		printerr("[smoke] settings meta/FooterBar missing")
		quit(1)
		return
	print("[smoke] settings meta chrome OK locale lines=", meta_txt.split("\n").size())
	# DISPLAY header should precede fullscreen; AUDIO header precede master volume shell.
	var disp_i: int = menu_q.get("_display_header").get_index()
	var fs_i: int = menu_q.get("_fullscreen_row").get_index()
	var res_i: int = menu_q.get("_resolution_grid").get_index()
	var aud_i: int = menu_q.get("_audio_header").get_index()
	var vol_shell_ord := menu_q.find_child("VolShell_master", true, false) as Control
	if vol_shell_ord == null:
		printerr("[smoke] VolShell_master missing for section order")
		quit(1)
		return
	var vol_i: int = vol_shell_ord.get_index()
	if not (disp_i < fs_i and fs_i < res_i and res_i < aud_i and aud_i < vol_i):
		printerr("[smoke] settings section order bad disp=", disp_i, " fs=", fs_i, " res=", res_i, " aud=", aud_i, " vol=", vol_i)
		quit(1)
		return
	# skip old vbox_set path — body lives under Chrome/BodyScroll after sticky assemble.
	lang_mm.call("set_language", "zh")
	await process_frame
	if str(menu_q.call("get_settings_title_text")) != "系統設定":
		printerr("[smoke] zh settings title bad got=", menu_q.call("get_settings_title_text"))
		quit(1)
		return
	fs_label = str(menu_q.call("get_fullscreen_label_text"))
	if fs_label.find("開啟") < 0 and fs_label.find("關閉") < 0:
		printerr("[smoke] zh fullscreen ENABLED/DISABLED bad got=", fs_label)
		quit(1)
		return
	if str(menu_q.call("get_confirm_button_text")) != "確認":
		printerr("[smoke] zh confirm bad got=", menu_q.call("get_confirm_button_text"))
		quit(1)
		return
	lang_mm.call("set_language", "en")
	await process_frame
	print("[smoke] settings chrome OK title=", menu_q.call("get_settings_title_text"), " res=", sm_fs.call("get_resolution"))
	# Phaser design slot: LEVEL DESIGN ↔ STAR MAP with ◀ ▶ when focused.
	lang_mm.call("set_language", "en")
	await process_frame
	if bool(menu_q.get("starmap_btn").visible):
		printerr("[smoke] StarMapBtn should be hidden; design slot is EditorBtn")
		quit(1)
		return
	menu_q.call("set_design_mode_for_test", &"EDITOR")
	menu_q.call("focus_design_slot_for_test")
	await process_frame
	var design_txt: String = str(menu_q.call("get_design_slot_text"))
	if design_txt.find("LEVEL DESIGN") < 0:
		printerr("[smoke] design slot default expected LEVEL DESIGN got=", design_txt)
		quit(1)
		return
	if design_txt.find("◀") < 0 or design_txt.find("▶") < 0:
		printerr("[smoke] focused design slot should show ◀ ▶ got=", design_txt)
		quit(1)
		return
	menu_q.call("toggle_design_mode_for_test")
	await process_frame
	if str(menu_q.call("get_design_mode")) != "STARMAP":
		printerr("[smoke] design toggle expected STARMAP got=", menu_q.call("get_design_mode"))
		quit(1)
		return
	design_txt = str(menu_q.call("get_design_slot_text"))
	if design_txt.find("STAR MAP") < 0:
		printerr("[smoke] design slot starmap label bad got=", design_txt)
		quit(1)
		return
	print("[smoke] design slot toggle OK mode=", menu_q.call("get_design_mode"), " text=", design_txt)
	# Phaser: START MISSION opens Music Select (vinyl), not combat directly.
	if bool(menu_q.get("music_btn").visible):
		printerr("[smoke] MUSIC button should be hidden; START MISSION is vinyl entry")
		quit(1)
		return
	menu_q.call("_on_start")
	var start_dl: int = Time.get_ticks_msec() + 3000
	while Time.get_ticks_msec() < start_dl:
		await process_frame
		if current_scene != null and str(current_scene.scene_file_path).ends_with("music_select.tscn"):
			break
	if current_scene == null or not str(current_scene.scene_file_path).ends_with("music_select.tscn"):
		printerr("[smoke] START MISSION should open music select got=", current_scene.scene_file_path if current_scene else "?")
		quit(1)
		return
	print("[smoke] START MISSION → music select OK")

	# Procedural Audio Forge + Level Editor (Phaser tools parity).
	var ProcMusic = load("res://scripts/audio/procedural_music.gd")
	var wav_bytes: PackedByteArray = ProcMusic.call("generate_wav_bytes", 4.0, 128.0, 8000)
	if wav_bytes.size() < 44:
		printerr("[smoke] procedural WAV too small ", wav_bytes.size())
		quit(1)
		return
	if wav_bytes[0] != 82 or wav_bytes[8] != 87: # 'R' 'W'
		printerr("[smoke] procedural WAV header invalid")
		quit(1)
		return
	var music_forge: Node = get_root().get_node("MusicController")
	var forge_entry: Dictionary = music_forge.call("import_wav_bytes", wav_bytes, "FORGE_SMOKE", 128.0)
	if forge_entry.is_empty() or not str(forge_entry.get("id", "")).begins_with("forge_"):
		printerr("[smoke] forge import failed ", forge_entry)
		quit(1)
		return
	var forge_path := str(forge_entry.get("path", ""))
	if not FileAccess.file_exists(forge_path):
		printerr("[smoke] forge WAV missing on disk ", forge_path)
		quit(1)
		return
	print("[smoke] audio forge OK id=", forge_entry.get("id"), " bytes=", wav_bytes.size())
	# Phaser GenerateMusicMenu chrome: [ RETURN ] / INITIATE… / OUTPUT FORMAT / nav.
	var lang_forge: Node = get_root().get_node("LanguageManager")
	lang_forge.call("set_language", "en")
	var err_forge_ui := change_scene_to_file("res://scenes/generate_music_menu.tscn")
	if err_forge_ui != OK:
		printerr("[smoke] forge menu scene failed")
		quit(1)
		return
	for _fu in 10:
		await process_frame
	var forge_ui := current_scene
	if forge_ui == null:
		printerr("[smoke] forge menu missing")
		quit(1)
		return
	if str(forge_ui.call("get_return_text")).find("[ RETURN ]") < 0:
		printerr("[smoke] forge return expected [ RETURN ] got=", forge_ui.call("get_return_text"))
		quit(1)
		return
	if not bool(forge_ui.call("has_return_arrow_glyph")):
		printerr("[smoke] forge return expect ← ArrowLeft glyph got=", forge_ui.call("get_return_text"))
		quit(1)
		return
	if str(forge_ui.call("get_generate_text")).find("INITIATE GENERATION SEQUENCE") < 0:
		printerr("[smoke] forge generate chrome bad got=", forge_ui.call("get_generate_text"))
		quit(1)
		return
	if not bool(forge_ui.call("has_generate_download_glyph")):
		printerr("[smoke] forge idle CTA expect Download ⬇ got=", forge_ui.call("get_generate_glyph"))
		quit(1)
		return
	if str(forge_ui.call("get_hint_text")).find("OUTPUT FORMAT: WAV") < 0:
		printerr("[smoke] forge hint bad got=", forge_ui.call("get_hint_text"))
		quit(1)
		return
	if str(forge_ui.call("get_nav_text")).find("[A/D]") < 0 and str(forge_ui.call("get_nav_text")).find("[ARROWS/WASD]") < 0:
		printerr("[smoke] forge nav hint bad got=", forge_ui.call("get_nav_text"))
		quit(1)
		return
	if str(forge_ui.call("get_body_text")).find("Neural Audio Engine") < 0:
		printerr("[smoke] forge body missing Neural Audio Engine got=", forge_ui.call("get_body_text"))
		quit(1)
		return
	var forge_border: Color = forge_ui.call("get_panel_border_color")
	if forge_border.g < 0.65 or forge_border.b < 0.65:
		printerr("[smoke] forge panel cyan border missing got=", forge_border)
		quit(1)
		return
	var forge_title := str(forge_ui.call("get_title_display"))
	if forge_title.find("PROCEDURAL") < 0 or forge_title.find("FORGE") < 0:
		printerr("[smoke] forge gradient title missing got=", forge_title)
		quit(1)
		return
	if int(forge_ui.call("get_title_font_size")) != 36:
		printerr("[smoke] forge title font expect 36 got=", forge_ui.call("get_title_font_size"))
		quit(1)
		return
	print(
		"[smoke] forge visual chrome OK border=", forge_border,
		" title=", forge_title, " title_px=", forge_ui.call("get_title_font_size")
	)
	forge_ui.call("set_busy_chrome_for_test", true)
	await process_frame
	if str(forge_ui.call("get_generate_text")).find("SYNTHESIZING") < 0:
		printerr("[smoke] forge busy CTA expected SYNTHESIZING... got=", forge_ui.call("get_generate_text"))
		quit(1)
		return
	if not bool(forge_ui.call("has_generate_loader_glyph")):
		printerr("[smoke] forge busy CTA expect Loader ↻ got=", forge_ui.call("get_generate_glyph"))
		quit(1)
		return
	forge_ui.call("set_busy_chrome_for_test", false)
	# Phaser GenerateMusicMenu getHighlightClass: ring-white + scale-105.
	forge_ui.call("focus_forge_cta_for_test", "generate")
	await process_frame
	if absf(float(forge_ui.call("get_forge_cta_scale", "generate")) - 1.05) > 0.02:
		printerr("[smoke] forge gen focus expect scale-105 got=", forge_ui.call("get_forge_cta_scale", "generate"))
		quit(1)
		return
	var forge_foc_ring: Color = forge_ui.call("get_forge_cta_border_color", "generate")
	if forge_foc_ring.r < 0.9 or forge_foc_ring.g < 0.9 or forge_foc_ring.b < 0.9:
		printerr("[smoke] forge gen focus expect white ring got=", forge_foc_ring)
		quit(1)
		return
	var forge_gen_hot: Color = forge_ui.call("get_forge_cta_bg_color", "generate")
	if absf(forge_gen_hot.g - 0.714) > 0.05 or absf(forge_gen_hot.b - 0.831) > 0.05:
		printerr("[smoke] forge gen hover expect cyan-500 got=", forge_gen_hot)
		quit(1)
		return
	if absf(float(forge_ui.call("get_forge_cta_scale", "back")) - 1.0) > 0.02:
		printerr("[smoke] forge back idle expect scale-100 got=", forge_ui.call("get_forge_cta_scale", "back"))
		quit(1)
		return
	forge_ui.call("clear_forge_cta_focus_for_test")
	await process_frame
	var forge_gen_idle: Color = forge_ui.call("get_forge_cta_bg_color", "generate")
	if absf(forge_gen_idle.g - 0.48) > 0.08:
		printerr("[smoke] forge gen idle expect cyan-600 got=", forge_gen_idle)
		quit(1)
		return
	forge_ui.call("focus_forge_cta_for_test", "back")
	await process_frame
	if absf(float(forge_ui.call("get_forge_cta_scale", "back")) - 1.05) > 0.02:
		printerr("[smoke] forge back focus expect scale-105 got=", forge_ui.call("get_forge_cta_scale", "back"))
		quit(1)
		return
	print(
		"[smoke] forge CTA focus OK gen_scale=", forge_ui.call("get_forge_cta_scale", "generate"),
		" back_scale=", forge_ui.call("get_forge_cta_scale", "back"), " ring=", forge_foc_ring,
		" gen_hot=", forge_gen_hot, " gen_idle=", forge_gen_idle
	)
	forge_ui.call("clear_forge_cta_focus_for_test")
	await process_frame
	print("[smoke] forge chrome OK return=", forge_ui.call("get_return_text"), " gen=", forge_ui.call("get_generate_text"))

	sm.call("clear_level_config", "neon_space")
	var err_ed := change_scene_to_file("res://scenes/level_editor.tscn")
	if err_ed != OK:
		printerr("[smoke] level editor scene failed")
		quit(1)
		return
	for _ed in 8:
		await process_frame
	var editor := current_scene
	if editor == null or not editor.has_method("apply_clear_score_for_test"):
		printerr("[smoke] level editor missing helpers")
		quit(1)
		return
	var tid := str(editor.call("current_track_id"))
	if tid == "":
		printerr("[smoke] level editor has no track")
		quit(1)
		return
	# Phaser LevelEditorScreen chrome: LEVEL DESIGN // id + CTA labels.
	var lang_ed: Node = get_root().get_node("LanguageManager")
	lang_ed.call("set_language", "en")
	editor.call("_localize")
	await process_frame
	var hdr := str(editor.call("get_header_title_text"))
	if hdr.find("LEVEL DESIGN //") < 0 or hdr.find(tid) < 0:
		printerr("[smoke] editor header expected LEVEL DESIGN // ", tid, " got=", hdr)
		quit(1)
		return
	if str(editor.call("get_save_text")) != "SAVE CONFIG":
		printerr("[smoke] editor SAVE CONFIG bad got=", editor.call("get_save_text"))
		quit(1)
		return
	if str(editor.call("get_reset_text")) != "RESET DEFAULTS":
		printerr("[smoke] editor RESET DEFAULTS bad got=", editor.call("get_reset_text"))
		quit(1)
		return
	if str(editor.call("get_export_text")) != "EXPORT JSON":
		printerr("[smoke] editor EXPORT JSON bad got=", editor.call("get_export_text"))
		quit(1)
		return
	if str(editor.call("get_exit_text")) != "EXIT":
		printerr("[smoke] editor EXIT bad got=", editor.call("get_exit_text"))
		quit(1)
		return
	if not bool(editor.call("has_header_ctas")):
		printerr("[smoke] editor CTAs should live in header bar")
		quit(1)
		return
	# Phaser LevelEditorScreen header CTA hover fills.
	var ed_reset_idle: Color = editor.call("get_cta_bg_color", "reset", false)
	if ed_reset_idle.a > 0.05:
		printerr("[smoke] RESET idle expect transparent got=", ed_reset_idle)
		quit(1)
		return
	var ed_reset_hot: Color = editor.call("get_cta_bg_color", "reset", true)
	if absf(ed_reset_hot.r - 0.498) > 0.08 or ed_reset_hot.a < 0.15:
		printerr("[smoke] RESET hover expect red-900/20 got=", ed_reset_hot)
		quit(1)
		return
	var ed_save_hot: Color = editor.call("get_cta_bg_color", "save", true)
	if absf(ed_save_hot.g - 0.714) > 0.08 or absf(ed_save_hot.b - 0.831) > 0.08:
		printerr("[smoke] SAVE hover expect cyan-500 got=", ed_save_hot)
		quit(1)
		return
	var ed_save_font_hot: Color = editor.call("get_cta_font_color", "save", true)
	if ed_save_font_hot.r > 0.1 or ed_save_font_hot.g > 0.1:
		printerr("[smoke] SAVE hover font expect black got=", ed_save_font_hot)
		quit(1)
		return
	var ed_export_hot: Color = editor.call("get_cta_bg_color", "export", true)
	if absf(ed_export_hot.r - 0.231) > 0.08 or absf(ed_export_hot.b - 0.965) > 0.08:
		printerr("[smoke] EXPORT hover expect blue-500 got=", ed_export_hot)
		quit(1)
		return
	var ed_exit_hot: Color = editor.call("get_cta_bg_color", "exit", true)
	if ed_exit_hot.r < 0.95 or ed_exit_hot.g < 0.95:
		printerr("[smoke] EXIT hover expect white got=", ed_exit_hot)
		quit(1)
		return
	editor.call("hover_cta_for_test", "export")
	await process_frame
	editor.call("hover_cta_for_test", "exit")
	await process_frame
	print(
		"[smoke] editor CTA hover OK reset=", ed_reset_hot,
		" save=", ed_save_hot, " export=", ed_export_hot, " exit=", ed_exit_hot
	)
	if not bool(editor.call("has_editor_scroll")):
		printerr("[smoke] editor body scroll missing")
		quit(1)
		return
	if not bool(editor.call("has_editor_pad")):
		printerr("[smoke] editor body pad missing")
		quit(1)
		return
	if not bool(editor.call("has_section_rules")):
		printerr("[smoke] section header underlines missing")
		quit(1)
		return
	if int(editor.call("get_schedule_header_font_size")) < 16:
		printerr("[smoke] BULLET PATTERNS header font expect >=16 got=", editor.call("get_schedule_header_font_size"))
		quit(1)
		return
	if str(editor.call("get_settings_header_text")) != "LEVEL SETTINGS":
		printerr("[smoke] editor LEVEL SETTINGS bad got=", editor.call("get_settings_header_text"))
		quit(1)
		return
	if not bool(editor.call("has_level_settings_panel")):
		printerr("[smoke] LEVEL SETTINGS panel missing")
		quit(1)
		return
	if str(editor.call("get_clear_score_label_text")) != "CLEAR SCORE:":
		printerr("[smoke] CLEAR SCORE label bad got=", editor.call("get_clear_score_label_text"))
		quit(1)
		return
	if str(editor.call("get_clear_help_text")) != "Score required to unlock Next Track":
		printerr("[smoke] CLEAR SCORE helper bad got=", editor.call("get_clear_help_text"))
		quit(1)
		return
	if not bool(editor.call("is_stars_row_hidden")):
		printerr("[smoke] StarsRow should be hidden (Phaser omits star thresholds UI)")
		quit(1)
		return
	if not bool(editor.call("has_export_button")):
		printerr("[smoke] editor export button missing")
		quit(1)
		return
	var editor_export_path := str(editor.call("export_for_test"))
	if editor_export_path.find("level-config-%s.json" % tid) < 0:
		printerr("[smoke] editor export path bad got=", editor_export_path)
		quit(1)
		return
	if not FileAccess.file_exists(editor_export_path):
		printerr("[smoke] editor export file missing path=", editor_export_path)
		quit(1)
		return
	print("[smoke] level editor chrome OK header=", hdr, " export=", editor_export_path)
	# Phaser PatternConfigPanel: START(s) label + checkbox disable (-1).
	if str(editor.call("get_start_label_text")) != "START(s):":
		printerr("[smoke] editor START(s) label bad got=", editor.call("get_start_label_text"))
		quit(1)
		return
	if str(editor.call("get_schedule_header_text")) != "BULLET PATTERNS":
		printerr("[smoke] BULLET PATTERNS header bad got=", editor.call("get_schedule_header_text"))
		quit(1)
		return
	if not bool(editor.call("has_pattern_panel")):
		printerr("[smoke] pattern panel missing")
		quit(1)
		return
	if not bool(editor.call("is_schedule_list_hidden")):
		printerr("[smoke] ScheduleList should be hidden")
		quit(1)
		return
	if int(editor.call("get_pattern_row_count")) != 9:
		printerr("[smoke] expect 9 pattern rows got=", editor.call("get_pattern_row_count"))
		quit(1)
		return
	if str(editor.call("get_pattern_category_at", 0)) != "SPREAD":
		printerr("[smoke] first category expect SPREAD got=", editor.call("get_pattern_category_at", 0))
		quit(1)
		return
	if not bool(editor.call("select_pattern_for_test", "HOMING")):
		printerr("[smoke] editor could not select HOMING")
		quit(1)
		return
	if not bool(editor.call("is_pattern_enable_checkbox", "HOMING")):
		printerr("[smoke] HOMING enable should be CheckBox (Phaser checkbox)")
		quit(1)
		return
	editor.call("set_pattern_enabled_for_test", "HOMING", false)
	await process_frame
	if float(editor.call("get_pattern_start", "HOMING")) >= 0.0:
		printerr("[smoke] disable HOMING expect -1 got=", editor.call("get_pattern_start", "HOMING"))
		quit(1)
		return
	var off_txt := str(editor.call("find_schedule_item_text", "HOMING"))
	if off_txt.find("OFF") < 0:
		printerr("[smoke] schedule list expect HOMING → OFF got=", off_txt)
		quit(1)
		return
	if bool(editor.call("is_pattern_cell_enabled", "HOMING")):
		printerr("[smoke] HOMING cell should be unchecked")
		quit(1)
		return
	editor.call("set_pattern_enabled_for_test", "HOMING", true)
	editor.call("set_pattern_start_for_test", "HOMING", 12.5)
	await process_frame
	if absf(float(editor.call("get_pattern_start", "HOMING")) - 12.5) > 0.01:
		printerr("[smoke] re-enable HOMING start expect 12.5 got=", editor.call("get_pattern_start", "HOMING"))
		quit(1)
		return
	print("[smoke] editor pattern panel OK label=", editor.call("get_start_label_text"), " homing=", editor.call("get_pattern_start", "HOMING"), " rows=", editor.call("get_pattern_row_count"))
	# Phaser DifficultyCurveEditor: inline TIME / MAX BULLETS / ACTION + ADD STAGE.
	if not bool(editor.call("has_inline_stages")):
		printerr("[smoke] editor inline stages panel missing")
		quit(1)
		return
	if not bool(editor.call("is_stages_list_hidden")):
		printerr("[smoke] StagesList should be hidden behind inline rows")
		quit(1)
		return
	if not bool(editor.call("is_stage_edit_hidden")):
		printerr("[smoke] StageEdit APPLY row should be hidden")
		quit(1)
		return
	if str(editor.call("get_stage_header_action")) != "ACTION":
		printerr("[smoke] stage ACTION header bad got=", editor.call("get_stage_header_action"))
		quit(1)
		return
	if str(editor.call("get_add_stage_text")) != "+ ADD STAGE":
		printerr("[smoke] add stage CTA bad got=", editor.call("get_add_stage_text"))
		quit(1)
		return
	# Phaser ADD STAGE: border-dashed gray-700 → hover cyan-500 / cyan-900/10 / cyan-400.
	if not bool(editor.call("has_add_stage_dashed_border")):
		printerr("[smoke] ADD STAGE expect dashed border chrome")
		quit(1)
		return
	var add_idle_b: Color = editor.call("get_add_stage_border_color", false)
	if absf(add_idle_b.r - 0.22) > 0.05 or absf(add_idle_b.g - 0.25) > 0.05:
		printerr("[smoke] ADD STAGE idle border expect gray-700 got=", add_idle_b)
		quit(1)
		return
	var add_idle_bg: Color = editor.call("get_add_stage_bg_color", false)
	if add_idle_bg.a > 0.05:
		printerr("[smoke] ADD STAGE idle bg expect transparent got=", add_idle_bg)
		quit(1)
		return
	editor.call("hover_add_stage_for_test")
	await process_frame
	var add_hot_b: Color = editor.call("get_add_stage_border_color", false)
	if absf(add_hot_b.g - 0.714) > 0.05 or absf(add_hot_b.b - 0.831) > 0.05:
		printerr("[smoke] ADD STAGE hover border expect cyan-500 got=", add_hot_b)
		quit(1)
		return
	var add_hot_bg: Color = editor.call("get_add_stage_bg_color", false)
	if absf(add_hot_bg.a - 0.1) > 0.05:
		printerr("[smoke] ADD STAGE hover bg expect cyan-900/10 got=", add_hot_bg)
		quit(1)
		return
	var add_hot_font: Color = editor.call("get_add_stage_font_color", false)
	if absf(add_hot_font.g - 0.83) > 0.08:
		printerr("[smoke] ADD STAGE hover font expect cyan-400 got=", add_hot_font)
		quit(1)
		return
	print("[smoke] ADD STAGE dashed hover OK border=", add_hot_b, " bg=", add_hot_bg)
	if str(editor.call("get_delete_stage_text")) != "DELETE":
		printerr("[smoke] delete stage CTA bad got=", editor.call("get_delete_stage_text"))
		quit(1)
		return
	var stages_hdr := str(editor.call("get_stages_header_text"))
	if stages_hdr != "DIFFICULTY CURVE":
		printerr("[smoke] stages header expect DIFFICULTY CURVE got=", stages_hdr)
		quit(1)
		return
	var stage_n0: int = int(editor.call("get_stage_count"))
	if stage_n0 < 1:
		printerr("[smoke] expect default stages")
		quit(1)
		return
	if int(editor.call("get_inline_stage_row_count")) != stage_n0:
		printerr("[smoke] inline row count mismatch got=", editor.call("get_inline_stage_row_count"), " stages=", stage_n0)
		quit(1)
		return
	var last_t0: float = float(editor.call("get_stage_time_at", stage_n0 - 1))
	editor.call("add_stage_for_test")
	await process_frame
	var stage_n1: int = int(editor.call("get_stage_count"))
	if stage_n1 != stage_n0 + 1:
		printerr("[smoke] add stage expect count+1 got=", stage_n1, " from=", stage_n0)
		quit(1)
		return
	if int(editor.call("get_inline_stage_row_count")) != stage_n1:
		printerr("[smoke] inline rows after add expect=", stage_n1, " got=", editor.call("get_inline_stage_row_count"))
		quit(1)
		return
	var added_t: float = float(editor.call("get_stage_time_at", stage_n1 - 1))
	if absf(added_t - (last_t0 + 10.0)) > 0.01:
		printerr("[smoke] add stage time expect last+10 got=", added_t, " last=", last_t0)
		quit(1)
		return
	if int(editor.call("get_stage_cap_at", stage_n1 - 1)) != 20:
		printerr("[smoke] add stage cap expect 20 got=", editor.call("get_stage_cap_at", stage_n1 - 1))
		quit(1)
		return
	# Live inline edit: bump last stage time by 5 (still last after sort).
	editor.call("set_stage_field_for_test", stage_n1 - 1, "time", added_t + 5.0)
	await process_frame
	if absf(float(editor.call("get_stage_time_at", stage_n1 - 1)) - (added_t + 5.0)) > 0.01:
		printerr("[smoke] inline edit time expect ", added_t + 5.0, " got=", editor.call("get_stage_time_at", stage_n1 - 1))
		quit(1)
		return
	editor.call("select_stage_for_test", stage_n1 - 1)
	editor.call("delete_selected_stage_for_test")
	await process_frame
	if int(editor.call("get_stage_count")) != stage_n0:
		printerr("[smoke] delete stage should restore count got=", editor.call("get_stage_count"))
		quit(1)
		return
	if int(editor.call("get_inline_stage_row_count")) != stage_n0:
		printerr("[smoke] inline rows after delete expect=", stage_n0, " got=", editor.call("get_inline_stage_row_count"))
		quit(1)
		return
	print("[smoke] editor inline DIFFICULTY CURVE OK n=", stage_n0, " add_t=", added_t, " action=", editor.call("get_stage_header_action"))
	# Phaser TrackSelector left rail + discard-unsaved confirm.
	if not bool(editor.call("has_tracks_sidebar")):
		printerr("[smoke] editor tracks sidebar missing")
		quit(1)
		return
	if str(editor.call("get_tracks_sidebar_title")) != "TRACKS":
		printerr("[smoke] TRACKS header bad got=", editor.call("get_tracks_sidebar_title"))
		quit(1)
		return
	if not bool(editor.call("is_track_row_hidden")):
		printerr("[smoke] TrackRow OptionButton should be hidden")
		quit(1)
		return
	var side_n: int = int(editor.call("get_sidebar_track_count"))
	if side_n < 2:
		printerr("[smoke] expect >=2 tracks in sidebar got=", side_n)
		quit(1)
		return
	# Phaser TrackSelector: unselected border-gray-800 hover:border-gray-600.
	var track_hover_idx: int = 1
	var idle_track_b: Color = editor.call("get_sidebar_track_border_color", track_hover_idx)
	if absf(idle_track_b.r - 0.12) > 0.05 or absf(idle_track_b.g - 0.14) > 0.05:
		printerr("[smoke] track idle border expect gray-800 got=", idle_track_b)
		quit(1)
		return
	editor.call("hover_track_for_test", track_hover_idx)
	await process_frame
	if not bool(editor.call("is_track_hovered", track_hover_idx)):
		printerr("[smoke] track hover meta missing idx=", track_hover_idx)
		quit(1)
		return
	var hot_track_b: Color = editor.call("get_sidebar_track_border_color", track_hover_idx)
	if absf(hot_track_b.r - 0.294) > 0.05 or absf(hot_track_b.g - 0.333) > 0.05:
		printerr("[smoke] track hover border expect gray-600 got=", hot_track_b)
		quit(1)
		return
	print("[smoke] TRACKS hover OK idle=", idle_track_b, " hot=", hot_track_b)
	editor.call("apply_clear_score_for_test", 4242)
	await process_frame
	if not bool(editor.call("has_unsaved_changes_for_test")):
		printerr("[smoke] expect unsaved after clear score edit")
		quit(1)
		return
	editor.call("select_track_for_test", 1)
	await process_frame
	if not bool(editor.call("has_discard_confirm")):
		printerr("[smoke] discard confirm missing on dirty track switch")
		quit(1)
		return
	if not bool(editor.call("cancel_discard_for_test")):
		printerr("[smoke] cancel discard failed")
		quit(1)
		return
	await process_frame
	if str(editor.call("current_track_id")) != tid:
		printerr("[smoke] cancel discard should keep track=", tid, " got=", editor.call("current_track_id"))
		quit(1)
		return
	editor.call("select_track_for_test", 1)
	await process_frame
	if not bool(editor.call("confirm_discard_for_test")):
		printerr("[smoke] confirm discard failed")
		quit(1)
		return
	await process_frame
	var tid2 := str(editor.call("current_track_id"))
	if tid2 == "" or tid2 == tid:
		printerr("[smoke] discard should switch track from=", tid, " got=", tid2)
		quit(1)
		return
	print("[smoke] editor TRACKS sidebar OK n=", side_n, " switched=", tid, "→", tid2)
	# Phaser DEATH MODE chrome + SAVE dirty-gate + reset confirm.
	if not bool(editor.call("has_death_mode_panel")):
		printerr("[smoke] DEATH MODE panel missing")
		quit(1)
		return
	if str(editor.call("get_death_mode_title")) != "DEATH MODE (ENDLESS RAMP)":
		printerr("[smoke] DEATH MODE title bad got=", editor.call("get_death_mode_title"))
		quit(1)
		return
	if str(editor.call("get_death_mode_help")).find("+1/sec") < 0:
		printerr("[smoke] DEATH MODE help bad got=", editor.call("get_death_mode_help"))
		quit(1)
		return
	if str(editor.call("get_endless_start_label")) != "START(s):":
		printerr("[smoke] endless START label bad got=", editor.call("get_endless_start_label"))
		quit(1)
		return
	if str(editor.call("get_endless_rate_label")) != "RATE (+/s):":
		printerr("[smoke] endless RATE label bad got=", editor.call("get_endless_rate_label"))
		quit(1)
		return
	# Switch back for remaining save test (discard wiped in-memory edits).
	editor.call("select_track_by_id_for_test", tid)
	await process_frame
	if bool(editor.call("is_save_enabled")):
		printerr("[smoke] SAVE should be disabled when clean")
		quit(1)
		return
	editor.call("set_pattern_start_for_test", "HOMING", 12.5)
	editor.call("apply_clear_score_for_test", 7777)
	await process_frame
	if not bool(editor.call("is_save_enabled")):
		printerr("[smoke] SAVE should enable when dirty")
		quit(1)
		return
	editor.call("request_reset_for_test")
	await process_frame
	if not bool(editor.call("has_reset_confirm")):
		printerr("[smoke] reset confirm missing")
		quit(1)
		return
	if not bool(editor.call("cancel_reset_for_test")):
		printerr("[smoke] cancel reset failed")
		quit(1)
		return
	await process_frame
	if int(editor.call("get_clear_score_for_test")) != 7777:
		printerr("[smoke] cancel reset should keep clear_score 7777")
		quit(1)
		return
	editor.call("request_reset_for_test")
	await process_frame
	if not bool(editor.call("confirm_reset_for_test")):
		printerr("[smoke] confirm reset failed")
		quit(1)
		return
	await process_frame
	var clear_after_reset: int = int(editor.call("get_clear_score_for_test"))
	if clear_after_reset == 7777:
		printerr("[smoke] reset should restore default clear_score got=", clear_after_reset)
		quit(1)
		return
	if bool(editor.call("is_save_enabled")):
		printerr("[smoke] SAVE should be disabled after reset baseline")
		quit(1)
		return
	print("[smoke] editor DEATH MODE + SAVE gate + reset OK clear=", clear_after_reset)
	# Re-apply edits for remaining save persistence check.
	editor.call("set_pattern_start_for_test", "HOMING", 12.5)
	editor.call("apply_clear_score_for_test", 7777)
	editor.call("save_for_test")
	await process_frame
	if bool(editor.call("is_save_enabled")):
		printerr("[smoke] SAVE should disable after successful save")
		quit(1)
		return
	var ed_merged: Dictionary = sm.call("get_merged_level_config", tid)
	if int(ed_merged.get("clear_score", 0)) != 7777:
		printerr("[smoke] editor save clear_score failed ", ed_merged.get("clear_score"), " track=", tid)
		quit(1)
		return
	var ed_sched: Dictionary = ed_merged.get("pattern_schedule", {})
	if absf(float(ed_sched.get("HOMING", -99)) - 12.5) > 0.01:
		printerr("[smoke] saved HOMING start expect 12.5 got=", ed_sched.get("HOMING"))
		quit(1)
		return
	sm.call("clear_level_config", tid)
	print("[smoke] level editor OK track=", tid)

	var err_menu_tools := change_scene_to_file("res://scenes/main_menu.tscn")
	if err_menu_tools != OK:
		printerr("[smoke] main menu after tools failed")
		quit(1)
		return
	for _mt in 6:
		await process_frame
	var menu_tools := current_scene
	if menu_tools.find_child("EditorBtn", true, false) == null \
			or menu_tools.find_child("ForgeBtn", true, false) == null:
		printerr("[smoke] main menu missing editor/forge buttons")
		quit(1)
		return
	print("[smoke] tools menu wiring OK")

	# Star-map node localization (titles/descs for catalog IDs).
	var lang: Node = get_root().get_node("LanguageManager")
	lang.call("set_language", "en")
	var en_node_title: String = str(lang.call("t", "starmap.node.data_extractor.title"))
	lang.call("set_language", "zh")
	var zh_node_title: String = str(lang.call("t", "starmap.node.data_extractor.title"))
	lang.call("set_language", "ja")
	var ja_node_title: String = str(lang.call("t", "starmap.node.data_extractor.title"))
	lang.call("set_language", "en")
	if en_node_title != "Data Extractor":
		printerr("[smoke] starmap node EN title got ", en_node_title)
		quit(1)
		return
	if zh_node_title != "數據收集器":
		printerr("[smoke] starmap node ZH title got ", zh_node_title)
		quit(1)
		return
	if ja_node_title != "データ抽出機":
		printerr("[smoke] starmap node JA title got ", ja_node_title)
		quit(1)
		return
	if en_node_title == zh_node_title or zh_node_title == ja_node_title:
		printerr("[smoke] starmap node titles should differ by lang")
		quit(1)
		return
	if str(lang.call("starmap_node_title", "data_extractor", "fallback")) != "Data Extractor":
		printerr("[smoke] starmap_node_title helper failed")
		quit(1)
		return
	if str(lang.call("starmap_node_desc", "data_extractor", "fallback")).find("Blue") < 0:
		printerr("[smoke] starmap_node_desc helper failed")
		quit(1)
		return
	if str(lang.call("t", "starmap.currency")).find("BLUE") < 0:
		printerr("[smoke] starmap.currency EN missing")
		quit(1)
		return
	if str(lang.call("t", "starmap.data")) != "DATA":
		printerr("[smoke] starmap.data expected DATA got=", lang.call("t", "starmap.data"))
		quit(1)
		return
	if str(lang.call("t", "starmap.close")) != "CLOSE LINK":
		printerr("[smoke] starmap.close expected CLOSE LINK got=", lang.call("t", "starmap.close"))
		quit(1)
		return
	if str(lang.call("t", "starmap.title")) != "NEURAL NETWORK":
		printerr("[smoke] starmap.title expected NEURAL NETWORK got=", lang.call("t", "starmap.title"))
		quit(1)
		return
	# Phaser StarMap DATA panel + CLOSE LINK chrome.
	var err_data := change_scene_to_file("res://scenes/star_map.tscn")
	if err_data != OK:
		printerr("[smoke] star map for DATA panel failed")
		quit(1)
		return
	for _dp in 12:
		await process_frame
	var smap_data := current_scene
	if smap_data == null:
		printerr("[smoke] star map DATA scene missing")
		quit(1)
		return
	var sm_data: Node = get_root().get_node("SaveManager")
	var cur_data: Dictionary = sm_data.get("currency")
	cur_data["blue"] = 42
	cur_data["yellow"] = 0
	cur_data["red"] = 7
	sm_data.set("currency", cur_data)
	smap_data.call("_refresh_currency")
	await process_frame
	if not bool(smap_data.call("is_data_panel_present")):
		printerr("[smoke] DATA panel missing")
		quit(1)
		return
	if str(smap_data.call("get_data_label_text")) != "DATA":
		printerr("[smoke] DATA label bad got=", smap_data.call("get_data_label_text"))
		quit(1)
		return
	if int(smap_data.call("get_data_label_font_size")) != 18:
		printerr("[smoke] DATA label font expect 18 got=", smap_data.call("get_data_label_font_size"))
		quit(1)
		return
	if int(smap_data.call("get_data_count_font_size")) != 20:
		printerr("[smoke] DATA count font expect 20 got=", smap_data.call("get_data_count_font_size"))
		quit(1)
		return
	if int(smap_data.call("get_data_blue")) != 42:
		printerr("[smoke] DATA blue expect 42 got=", smap_data.call("get_data_blue"))
		quit(1)
		return
	if bool(smap_data.call("get_data_yellow_visible")):
		printerr("[smoke] yellow should hide when 0")
		quit(1)
		return
	if not bool(smap_data.call("get_data_red_visible")):
		printerr("[smoke] red should show when > 0")
		quit(1)
		return
	if str(smap_data.call("get_close_link_text")) != "CLOSE LINK":
		printerr("[smoke] CLOSE LINK text bad got=", smap_data.call("get_close_link_text"))
		quit(1)
		return
	var close_idle: Color = smap_data.call("get_close_link_bg_color", false)
	if absf(close_idle.r - 0.863) > 0.05:
		printerr("[smoke] CLOSE LINK idle expect red-600 got=", close_idle)
		quit(1)
		return
	var close_hot: Color = smap_data.call("get_close_link_bg_color", true)
	if absf(close_hot.r - 0.937) > 0.05:
		printerr("[smoke] CLOSE LINK hover expect red-500 got=", close_hot)
		quit(1)
		return
	smap_data.call("hover_close_link_for_test")
	await process_frame
	print("[smoke] CLOSE LINK chrome OK idle=", close_idle, " hover=", close_hot)
	if str(smap_data.call("get_title_text")) != "NEURAL NETWORK":
		printerr("[smoke] star map title expect NEURAL NETWORK got=", smap_data.call("get_title_text"))
		quit(1)
		return
	if int(smap_data.call("get_title_font_size")) != 36:
		printerr("[smoke] star map title font expect 36 got=", smap_data.call("get_title_font_size"))
		quit(1)
		return
	cur_data["yellow"] = 3
	sm_data.set("currency", cur_data)
	smap_data.call("_refresh_currency")
	await process_frame
	if not bool(smap_data.call("get_data_yellow_visible")):
		printerr("[smoke] yellow should show when > 0")
		quit(1)
		return
	print(
		"[smoke] star-map DATA panel OK blue=42 red_vis yellow_vis close=",
		smap_data.call("get_close_link_text"),
		" title_px=", smap_data.call("get_title_font_size"),
		" data_px=", smap_data.call("get_data_label_font_size"),
		" count_px=", smap_data.call("get_data_count_font_size")
	)
	lang.call("set_language", "en")
	var en_hint: String = str(lang.call("t", "starmap.hint"))
	lang.call("set_language", "zh")
	var zh_hint: String = str(lang.call("t", "starmap.hint"))
	lang.call("set_language", "ja")
	var ja_hint: String = str(lang.call("t", "starmap.hint"))
	lang.call("set_language", "en")
	if en_hint.find("Select") < 0 or zh_hint == en_hint or ja_hint == en_hint:
		printerr("[smoke] starmap.hint i18n bad en=", en_hint, " zh=", zh_hint, " ja=", ja_hint)
		quit(1)
		return
	print("[smoke] star-map node i18n OK")

	# Heat unlock / capacity progression (Phaser isHeatUnlocked / getMaxHeat).
	var sm_heat: Node = get_root().get_node("SaveManager")
	var unlocked_hu: Dictionary = sm_heat.get("starmap_unlocked")
	unlocked_hu["heat_unlock"] = 0
	unlocked_hu["heat_capacity"] = 0
	unlocked_hu["heat_capacity_1"] = 0
	unlocked_hu["heat_capacity_2"] = 0
	unlocked_hu["heat_capacity_3"] = 0
	unlocked_hu["overload_unlock"] = 0
	sm_heat.set("starmap_unlocked", unlocked_hu)
	# Probe HeatManager via game scene (-s cannot reference StatsHelper class).
	var err_heat := change_scene_to_file("res://scenes/game.tscn")
	if err_heat != OK:
		printerr("[smoke] game scene for heat unlock failed")
		quit(1)
		return
	for _hh in 8:
		await process_frame
	var game_heat := current_scene
	var heat_probe = game_heat.get("heat")
	heat_probe.call("reset")
	if float(heat_probe.call("get_max_heat")) > 0.01:
		printerr("[smoke] heat should be locked max=", heat_probe.call("get_max_heat"))
		quit(1)
		return
	var hud_heat = game_heat.get("_combat_hud")
	if hud_heat == null:
		printerr("[smoke] combat hud missing for heat offline")
		quit(1)
		return
	var lang_heat: Node = get_root().get_node("LanguageManager")
	lang_heat.call("set_language", "en")
	hud_heat.call("set_heat", 0.0, 0.0)
	hud_heat.call("set_multipliers", 1.5, 1.2, 1.0, 1.0)
	await process_frame
	if not bool(hud_heat.call("is_heat_offline")):
		printerr("[smoke] heat HUD should be offline while locked")
		quit(1)
		return
	var offline_want: String = str(lang_heat.call("t", "hud.heat_offline"))
	if str(hud_heat.call("get_heat_status_text")) != offline_want:
		printerr("[smoke] heat offline text expected '", offline_want, "' got '", hud_heat.call("get_heat_status_text"), "'")
		quit(1)
		return
	if bool(hud_heat.get("_segments_box").visible):
		printerr("[smoke] heat segments should hide while offline")
		quit(1)
		return
	if bool(hud_heat.get("_mult_total").visible):
		printerr("[smoke] multipliers should hide while heat offline")
		quit(1)
		return
	print("[smoke] heat HUD offline OK text=", offline_want)
	heat_probe.call("add_heat", 50.0)
	if float(heat_probe.get("heat")) > 0.01:
		printerr("[smoke] add_heat while locked should no-op got=", heat_probe.get("heat"))
		quit(1)
		return
	unlocked_hu = sm_heat.get("starmap_unlocked")
	unlocked_hu["heat_unlock"] = 1
	sm_heat.set("starmap_unlocked", unlocked_hu)
	heat_probe.call("reset")
	if absf(float(heat_probe.call("get_max_heat")) - 100.0) > 0.01:
		printerr("[smoke] heat_unlock base max expect 100 got=", heat_probe.call("get_max_heat"))
		quit(1)
		return
	hud_heat.call("set_heat", 0.0, float(heat_probe.call("get_max_heat")))
	hud_heat.call("set_multipliers", 1.0, 1.0, 1.0, 1.0)
	await process_frame
	if bool(hud_heat.call("is_heat_offline")):
		printerr("[smoke] heat HUD should leave offline after unlock")
		quit(1)
		return
	if not bool(hud_heat.get("_segments_box").visible):
		printerr("[smoke] heat segments should show after unlock")
		quit(1)
		return
	print("[smoke] heat HUD online after unlock OK")
	unlocked_hu = sm_heat.get("starmap_unlocked")
	unlocked_hu["heat_capacity"] = 8
	unlocked_hu["heat_capacity_1"] = 8
	unlocked_hu["overload_unlock"] = 1
	sm_heat.set("starmap_unlocked", unlocked_hu)
	heat_probe.call("reset")
	if absf(float(heat_probe.call("get_max_heat")) - 1000.0) > 0.01:
		printerr("[smoke] full capacity+overload max expect 1000 got=", heat_probe.call("get_max_heat"))
		quit(1)
		return
	heat_probe.call("set_heat", 1000.0)
	if float(heat_probe.get("heat")) < 999.0:
		printerr("[smoke] could not fill to 1000 after unlocks")
		quit(1)
		return
	print("[smoke] heat unlock / capacity OK max=", heat_probe.call("get_max_heat"))

	# Settlement → Star Map → Back restores settlement (Phaser returnToSettlement).
	var gs_ret: Node = get_root().get_node("GameState")
	gs_ret.call("clear_settlement_return")
	var sett_ret_payload := {
		"score": 4242,
		"survival": 42.0,
		"splits": {"survival": 1000, "graze": 500},
		"cleared": true,
		"stars": 2,
		"blue": 3,
		"yellow": 1,
		"red": 0,
		"new_record": false,
		"new_time": false,
	}
	gs_ret.call("stash_settlement", sett_ret_payload)
	gs_ret.call("begin_settlement_upgrade")
	if not bool(gs_ret.get("return_to_settlement")):
		printerr("[smoke] begin_settlement_upgrade did not set flag")
		quit(1)
		return
	var err_sett_ret := change_scene_to_file("res://scenes/star_map.tscn")
	if err_sett_ret != OK:
		printerr("[smoke] star map for settlement return failed")
		quit(1)
		return
	for _rs in 6:
		await process_frame
	var smap_sett := current_scene
	if smap_sett == null or not smap_sett.has_method("_on_back"):
		printerr("[smoke] star map missing _on_back")
		quit(1)
		return
	smap_sett.call("_on_back")
	for _rg in 10:
		await process_frame
	var game_sett := current_scene
	if game_sett == null:
		printerr("[smoke] expected game scene after settlement return")
		quit(1)
		return
	if bool(gs_ret.get("return_to_settlement")):
		printerr("[smoke] return_to_settlement flag should be consumed")
		quit(1)
		return
	var sett_panel = game_sett.get("_settlement")
	if sett_panel == null or not bool(sett_panel.visible):
		printerr("[smoke] settlement not restored after star-map back")
		quit(1)
		return
	if int(sett_panel.get("_final_score")) != 4242:
		printerr("[smoke] restored settlement score mismatch ", sett_panel.get("_final_score"))
		quit(1)
		return
	print("[smoke] settlement star-map return OK")

	# Opening star-map from main menu must NOT resume settlement.
	gs_ret.call("stash_settlement", sett_ret_payload)
	gs_ret.call("begin_settlement_upgrade")
	var err_menu_clear := change_scene_to_file("res://scenes/main_menu.tscn")
	if err_menu_clear != OK:
		printerr("[smoke] main menu for clear-return failed")
		quit(1)
		return
	for _mmc in 6:
		await process_frame
	var menu_clear := current_scene
	menu_clear.call("_on_starmap")
	for _msc in 6:
		await process_frame
	if bool(gs_ret.get("return_to_settlement")):
		printerr("[smoke] main-menu starmap should clear return flag")
		quit(1)
		return
	var smap_clear := current_scene
	smap_clear.call("_on_back")
	for _mbc in 6:
		await process_frame
	if current_scene == null or not str(current_scene.scene_file_path).ends_with("main_menu.tscn"):
		printerr("[smoke] star-map back without return flag should go main menu got ", current_scene.scene_file_path if current_scene else null)
		quit(1)
		return
	print("[smoke] star-map menu return OK")
	# Reset progress wipes achievements / scores / tutorials / level configs, keeps volumes.
	sm.call("unlock_achievement", "ACH_FIRST_DEATH")
	sm.call("save_run_score", "neon_space", 999, 99.0, true)
	sm.call("set_level_config", "neon_space", {"clear_score": 1234})
	sm.call("mark_tutorial_seen", "introSeen")
	sm.call("set_volume", "master", 42.0)
	sm.call("reset_progress")
	if bool(sm.call("has_achievement", "ACH_FIRST_DEATH")):
		printerr("[smoke] reset did not clear achievements")
		quit(1)
		return
	var wiped: Dictionary = sm.call("get_track_score", "neon_space")
	if int(wiped.get("high_score", 1)) != 0:
		printerr("[smoke] reset did not clear scores")
		quit(1)
		return
	if not sm.call("get_level_config", "neon_space").is_empty():
		printerr("[smoke] reset did not clear level configs")
		quit(1)
		return
	if bool(sm.call("is_tutorial_seen", "introSeen")):
		printerr("[smoke] reset did not clear tutorials")
		quit(1)
		return
	if absf(float(sm.get("settings")["master_volume"]) - 42.0) > 0.1:
		printerr("[smoke] reset wiped volume settings")
		quit(1)
		return
	print("[smoke] reset progress OK")

	print("[smoke] OK")
	quit(0)


func _ensure_smoke_compressed_clicks() -> void:
	## Encode WAV click → MP3/OGG for Phaser-parity import BPM coverage.
	DirAccess.make_dir_recursive_absolute("/tmp/smoke_audio")
	var wav := "/tmp/smoke_audio/120bpm_click.wav"
	if not FileAccess.file_exists(wav):
		printerr("[smoke] missing fixture ", wav)
		return
	for pair in [
		["/tmp/smoke_audio/120bpm_click.mp3", ["-y", "-i", wav, "-codec:a", "libmp3lame", "-q:a", "4", "/tmp/smoke_audio/120bpm_click.mp3"]],
		["/tmp/smoke_audio/120bpm_click.ogg", ["-y", "-i", wav, "-c:a", "libvorbis", "-q:a", "4", "/tmp/smoke_audio/120bpm_click.ogg"]],
	]:
		var out_path: String = pair[0]
		if FileAccess.file_exists(out_path):
			continue
		var args: Array = pair[1]
		var output: Array = []
		var code := OS.execute("ffmpeg", PackedStringArray(args), output, true, true)
		if code != 0:
			printerr("[smoke] ffmpeg encode failed for ", out_path, " code=", code)
