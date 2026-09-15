class_name PatternLibrary
extends RefCounted
## All bullet patterns used by DifficultyDirector.


static func color(hex: int) -> Color:
	return Color(((hex >> 16) & 255) / 255.0, ((hex >> 8) & 255) / 255.0, (hex & 255) / 255.0)


static func basic_spread(pool: BulletPool, intensity: float, vp: Vector2) -> void:
	var speed := 150.0 + intensity * 80.0
	var col := color(0xADFF2F)
	for _i in 8:
		var edge := randi() % 3
		var x := 0.0
		var y := 0.0
		match edge:
			0:
				x = randf() * vp.x; y = -20.0
			1:
				x = -20.0; y = randf() * vp.y * 0.7
			_:
				x = vp.x + 20.0; y = randf() * vp.y * 0.7
		var to_c := rad_to_deg(atan2(vp.y * 0.5 - y, vp.x * 0.5 - x))
		pool.fire(x, y, to_c + randf_range(-60, 60), speed, col, BulletPool.Behavior.NORMAL, {"scale": 0.5, "radius": 4.0})


static func rain(pool: BulletPool, intensity: float, vp: Vector2, chaotic := false) -> void:
	if chaotic:
		var col := color(0x00FF00)
		for _i in 20 + int(intensity * 10):
			pool.fire(randf() * vp.x, -20.0, 90.0 + randf_range(-20, 20), randf_range(300, 600), col)
	else:
		var col := color(0x00BFFF)
		var n := (4 if randf() > 0.8 else 1) + int(ceili(intensity * 2))
		for _i in n:
			pool.fire(randf() * vp.x, -20.0, 90.0 + randf_range(-5, 5), randf_range(300, 500), col)


static func spiral(pool: BulletPool, intensity: float, vp: Vector2, tree: SceneTree) -> void:
	var ways := 3 + int(intensity * 2)
	var speed := 200.0 + intensity * 100.0
	var col := color(0x00BFFF)
	var cx := vp.x * 0.5
	var cy := vp.y / 3.0
	var angle := randf() * 360.0
	for tick in 20:
		var captured_angle := angle + tick * 12.0
		var t := tick
		tree.create_timer(0.05 * t).timeout.connect(func():
			if not is_instance_valid(pool):
				return
			for w in ways:
				pool.fire(cx, cy, captured_angle + w * (360.0 / float(ways)), speed, col, BulletPool.Behavior.NORMAL, {"scale": 0.8})
		)


static func ring(pool: BulletPool, intensity: float, vp: Vector2) -> void:
	var cx := vp.x * 0.5
	var cy := vp.y / 3.0
	if randf() < 0.3:
		cx = randf_range(100, vp.x - 100)
		cy = randf_range(50, vp.y * 0.5)
	var count := 24 + int(intensity * 12)
	var col := color(0xFF00FF)
	for idx in 2:
		var spd := (180.0 + intensity * 60.0) if idx == 0 else (120.0 + intensity * 40.0)
		var off := (idx * (360.0 / float(count))) * 0.5
		for i in count:
			pool.fire(cx, cy, off + i * (360.0 / float(count)), spd, col, BulletPool.Behavior.NORMAL, {"scale": 0.7, "radius": 5.0})


static func homing(pool: BulletPool, intensity: float, vp: Vector2) -> void:
	var col := color(0xFF4500)
	var count := 4 + int(intensity * 2)
	var speed := 160.0 + intensity * 40.0
	for i in count:
		var x := vp.x * (0.2 + 0.6 * (float(i) / maxf(1.0, float(count - 1))))
		pool.fire(x, -30.0, 90.0, speed, col, BulletPool.Behavior.HOMING, {"scale": 0.9, "turn_rate": 0.04, "homing_duration": 2.5})


static func bounce(pool: BulletPool, intensity: float, vp: Vector2) -> void:
	var col := color(0xFFD700)
	for _i in 5 + int(intensity * 2):
		pool.fire(randf_range(40, vp.x - 40), -20.0, randf_range(60, 120), 220.0 + intensity * 80.0, col, BulletPool.Behavior.BOUNCE, {"bounce_count": 3 + int(intensity * 2), "scale": 0.85})


static func wave(pool: BulletPool, intensity: float, vp: Vector2) -> void:
	var count := 5 + int(intensity * 2)
	var spacing := vp.x / float(count + 1)
	var col := color(0x00FFFF)
	for w in 3:
		for i in count:
			var x := (i + 1) * spacing + randf_range(-10, 10)
			pool.fire(x, -20.0 - w * 50.0, 90.0, 150.0 + intensity * 50.0, col, BulletPool.Behavior.WAVE, {
				"scale": 0.8, "wave_freq": 3.0 if i % 2 == 0 else 5.0, "wave_amp": 30.0 + intensity * 5.0, "radius": 6.0
			})


static func lotus(pool: BulletPool, intensity: float, vp: Vector2, tree: SceneTree) -> void:
	var petals := randi_range(3, 6)
	var base_speed := 150.0 + intensity * 50.0
	var cx := vp.x * 0.5
	var cy := vp.y / 3.0
	var start := randf() * 360.0
	var col := color(0xFF66FF)
	for tick in 40:
		var a := start + tick * (45.0 * 0.05)
		var t := tick
		tree.create_timer(0.05 * t).timeout.connect(func():
			if not is_instance_valid(pool):
				return
			var rad := deg_to_rad(a + t * 2.25)
			var mod := cos(petals * rad)
			var speed := base_speed * (1.0 + 0.5 * mod)
			pool.fire(cx, cy, rad_to_deg(rad), speed, col)
		)


static func sweep(pool: BulletPool, intensity: float, vp: Vector2, tree: SceneTree) -> int:
	## Phaser SweepPattern SINGLE: one random corner sweeps 90° along adjacent sides.
	return _corner_sweep(pool, intensity, vp, tree, false)


static func cross_sweep(pool: BulletPool, intensity: float, vp: Vector2, tree: SceneTree) -> int:
	## Phaser SweepPattern CROSS: two adjacent corners sweep toward each other.
	return _corner_sweep(pool, intensity, vp, tree, true)


static func _corner_sweep(pool: BulletPool, intensity: float, vp: Vector2, tree: SceneTree, cross: bool) -> int:
	const INTERVAL := 0.05
	const ANGLE_STEP := 1.0
	const TOTAL := 90.0
	var count := int(TOTAL / ANGLE_STEP) # 90 shots per origin
	var corners := [
		Vector2(0.0, 0.0),
		Vector2(vp.x, 0.0),
		Vector2(vp.x, vp.y),
		Vector2(0.0, vp.y),
	]
	var speed := 300.0 + intensity * 50.0
	var col := color(0xFF00FF if cross else 0xFFA500)
	var spawned := 0

	var fire_one := func(origin_i: int, target_i: int, start_i: int) -> void:
		var origin: Vector2 = corners[origin_i]
		var start_ang := rad_to_deg((corners[start_i] - origin).angle())
		var end_ang := rad_to_deg((corners[target_i] - origin).angle())
		var diff := end_ang - start_ang
		while diff > 180.0:
			diff -= 360.0
		while diff < -180.0:
			diff += 360.0
		var step_dir := (1.0 if diff > 0.0 else -1.0) * ANGLE_STEP
		for i in (count + 1):
			var tick := i
			tree.create_timer(INTERVAL * tick).timeout.connect(func():
				if not is_instance_valid(pool):
					return
				var ang := start_ang + float(tick) * step_dir
				pool.fire(origin.x, origin.y, ang, speed, col, BulletPool.Behavior.NORMAL, {"scale": 1.2, "radius": 6.0})
			)

	if not cross:
		var origin_i := randi() % 4
		var n1 := (origin_i + 1) % 4
		var n2 := (origin_i + 3) % 4
		if randf() > 0.5:
			fire_one.call(origin_i, n1, n2)
		else:
			fire_one.call(origin_i, n2, n1)
		spawned = count + 1
	else:
		var idx1 := randi() % 4
		var idx2 := (idx1 + 1) % 4
		var idx1_sel := idx2
		var idx1_unsel := (idx1 + 3) % 4
		var idx2_sel := idx1
		var idx2_unsel := (idx2 + 1) % 4
		fire_one.call(idx1, idx1_sel, idx1_unsel)
		fire_one.call(idx2, idx2_sel, idx2_unsel)
		spawned = (count + 1) * 2
	return spawned


static func crossfire(pool: BulletPool, intensity: float, vp: Vector2) -> void:
	var col := color(0xFF6347)
	var n := 6 + int(intensity * 4)
	for i in n:
		var y := vp.y * (0.1 + 0.7 * float(i) / float(maxi(1, n - 1)))
		pool.fire(-20.0, y, randf_range(-15, 15), 220.0 + intensity * 50.0, col)
		pool.fire(vp.x + 20.0, y, 180.0 + randf_range(-15, 15), 220.0 + intensity * 50.0, col)


static func galaxy(pool: BulletPool, intensity: float, vp: Vector2) -> void:
	var col := color(0x7B68EE)
	var arms := 4
	var cx := vp.x * 0.5
	var cy := vp.y * 0.35
	for a in arms:
		for r in 8 + int(intensity * 4):
			var ang := a * (360.0 / arms) + r * 12.0
			var rad := 20.0 + r * 18.0
			var x := cx + cos(deg_to_rad(ang)) * rad
			var y := cy + sin(deg_to_rad(ang)) * rad
			pool.fire(x, y, ang + 90.0, 120.0 + intensity * 40.0 + r * 8.0, col, BulletPool.Behavior.CURVE, {"curve_rate": 0.6, "scale": 0.65})


static func dna(pool: BulletPool, intensity: float, vp: Vector2) -> void:
	var col_a := color(0x00FA9A)
	var col_b := color(0x1E90FF)
	var mid := vp.x * 0.5
	for i in 16 + int(intensity * 6):
		var y := -30.0 - i * 18.0
		var phase := i * 0.4
		pool.fire(mid + sin(phase) * 80.0, y, 90.0, 180.0 + intensity * 40.0, col_a, BulletPool.Behavior.WAVE, {"wave_freq": 4.0, "wave_amp": 25.0})
		pool.fire(mid + sin(phase + PI) * 80.0, y, 90.0, 180.0 + intensity * 40.0, col_b, BulletPool.Behavior.WAVE, {"wave_freq": 4.0, "wave_amp": 25.0, "wave_phase": PI})


static func prism(pool: BulletPool, intensity: float, vp: Vector2) -> void:
	var hues := [0xFF0044, 0xFFAA00, 0xFFFF00, 0x00FF88, 0x00AAFF, 0xAA00FF]
	var cx := vp.x * 0.5
	var cy := vp.y * 0.25
	var rays := 6 + int(intensity * 3)
	for i in rays:
		var ang := i * (360.0 / rays)
		var col := color(hues[i % hues.size()])
		pool.fire(cx, cy, ang, 160.0 + intensity * 50.0, col, BulletPool.Behavior.NORMAL, {"scale": 0.9})
		pool.fire(cx, cy, ang + 8.0, 140.0 + intensity * 40.0, col, BulletPool.Behavior.NORMAL, {"scale": 0.6})


static func mandala(pool: BulletPool, intensity: float, vp: Vector2) -> void:
	var col := color(0xFF69B4)
	var cx := vp.x * 0.5
	var cy := vp.y * 0.3
	var rings := 3 + int(intensity)
	for r in rings:
		var n := 12 + r * 6
		for i in n:
			var ang := i * (360.0 / n) + r * 8.0
			pool.fire(cx, cy, ang, 100.0 + r * 40.0 + intensity * 30.0, col, BulletPool.Behavior.NORMAL, {"scale": 0.55 + r * 0.1})
