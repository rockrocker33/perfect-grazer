class_name OverloadBuster
extends Node2D
## Overload Buster (Phaser Discharge): suck-in absorb → mega laser to boss.

signal finished
signal tick(score: float, damage: float)

const ABSORB_DELAY := 0.6
const DURATION := 2.5
const BASE_SCORE := 50000.0
const MAX_ABSORB_VIS := 96
const MAX_BEAM_PARTICLES := 48

var _active := false
var _phase := &"idle" # absorb | laser
var _t := 0.0
var _score_left := 0.0
var _dmg_left := 0.0
var _absorbed := 0
var _player: Node2D
var _boss: Node2D

var _laser: Line2D
var _glow: Line2D
var _outer: Line2D
var _ring: Line2D
var _core: Polygon2D
var _impact: Line2D
var _impact2: Line2D

## Absorb-phase particles (local to this node).
var _suck_from: Array[Vector2] = []
var _suck_dur: Array[float] = []
var _suck_age: Array[float] = []
var _suck_col: Array[Color] = []
var _suck_size: Array[float] = []

## Beam-phase sparks flying player → boss.
var _beam_pos: Array[Vector2] = []
var _beam_vel: Array[Vector2] = []
var _beam_life: Array[float] = []
var _beam_col: Array[Color] = []

## Impact sparks at boss hit point.
var _hit_pos: Array[Vector2] = []
var _hit_vel: Array[Vector2] = []
var _hit_life: Array[float] = []
var _hit_col: Array[Color] = []

var _impact_t := 0.0
var _power_mult := 1.0
var _pierce_clear := false
var _pierce_end := Vector2.ZERO
var _pierce_progress := 0.5 # Phaser megaLaserPierceProgress (0.5 = max width)


func _ready() -> void:
	_laser = Line2D.new()
	_laser.width = 18.0
	_laser.default_color = Color(1.0, 1.0, 1.0, 1.0)
	_laser.visible = false
	_laser.z_index = 40
	add_child(_laser)
	_glow = Line2D.new()
	_glow.width = 42.0
	_glow.default_color = Color(1.0, 0.2, 0.0, 0.7)
	_glow.visible = false
	_glow.z_index = 39
	add_child(_glow)
	_outer = Line2D.new()
	_outer.width = 80.0
	_outer.default_color = Color(0.55, 0.0, 0.0, 0.3)
	_outer.visible = false
	_outer.z_index = 38
	add_child(_outer)
	_ring = Line2D.new()
	_ring.width = 10.0
	_ring.default_color = Color(0.0, 0.0, 0.0, 0.9)
	_ring.visible = false
	_ring.z_index = 37
	add_child(_ring)
	_core = Polygon2D.new()
	_core.color = Color(1, 1, 1, 0.9)
	_core.polygon = PackedVector2Array([
		Vector2(0, -10), Vector2(10, 0), Vector2(0, 10), Vector2(-10, 0)
	])
	_core.visible = false
	_core.z_index = 42
	add_child(_core)
	_impact = Line2D.new()
	_impact.width = 16.0
	_impact.default_color = Color(1, 1, 1, 1)
	_impact.visible = false
	_impact.z_index = 41
	add_child(_impact)
	_impact2 = Line2D.new()
	_impact2.width = 28.0
	_impact2.default_color = Color(1.0, 0.15, 0.0, 0.5)
	_impact2.visible = false
	_impact2.z_index = 40
	add_child(_impact2)
	z_index = 36


func is_active() -> bool:
	return _active


func is_laser_phase() -> bool:
	return _active and _phase == &"laser"


func is_pierce_clear() -> bool:
	return _pierce_clear


func get_beam_end() -> Vector2:
	if _pierce_clear:
		return _pierce_end
	if is_instance_valid(_boss):
		return _boss.global_position
	return Vector2.ZERO


func get_pierce_progress() -> float:
	return _pierce_progress


func begin_pierce_clear() -> void:
	## Phaser discharge clear: keep mega laser alive past normal DURATION and aim past boss.
	if not _active:
		return
	_pierce_clear = true
	_pierce_progress = 0.5
	if _phase == &"absorb":
		_begin_laser()
	if is_instance_valid(_boss):
		_pierce_end = _boss.global_position
	_update_beam(1.0)
	queue_redraw()


func set_pierce_end(pos: Vector2) -> void:
	_pierce_end = pos
	if _pierce_clear:
		_update_beam(1.0)
		queue_redraw()


func set_pierce_progress(p: float) -> void:
	## 0.5 → full width (sin(PI/2)=1); 0 → collapsed.
	_pierce_progress = clampf(p, 0.0, 0.5)
	if _pierce_clear:
		_update_beam(1.0)
		queue_redraw()


func end_pierce_clear() -> void:
	if not _pierce_clear and not _active:
		return
	_pierce_clear = false
	_active = false
	_phase = &"idle"
	_clear_particles()
	_hide_beams()
	finished.emit()


func get_absorb_particle_count() -> int:
	return _suck_from.size()


func get_beam_particle_count() -> int:
	return _beam_pos.size()


func stop() -> void:
	## Hard-cancel without emitting finished (tests / scene teardown).
	if not _active and not _pierce_clear:
		return
	_active = false
	_pierce_clear = false
	_phase = &"idle"
	_t = 0.0
	_score_left = 0.0
	_dmg_left = 0.0
	_clear_particles()
	_hide_beams()


func get_progress() -> float:
	if not _active or _phase != &"laser":
		return 0.0
	return clampf(_t / DURATION, 0.0, 1.0)


func start(player: Node2D, boss: Node2D, absorbed: int, graze_score: float, absorb_positions: Array = []) -> void:
	if _active or player == null or boss == null:
		return
	_player = player
	_boss = boss
	_active = true
	_phase = &"absorb"
	_t = 0.0
	_absorbed = maxi(0, absorbed)
	_score_left = BASE_SCORE + float(_absorbed) * graze_score
	_dmg_left = 800.0 + float(_absorbed) * 15.0
	_power_mult = 1.0 + minf(1.5, float(_absorbed) / 40.0)
	_impact_t = 0.0
	_clear_particles()
	_hide_beams()
	_ring.visible = true
	_spawn_suck_particles(absorb_positions)
	queue_redraw()


func _spawn_suck_particles(positions: Array) -> void:
	_suck_from.clear()
	_suck_dur.clear()
	_suck_age.clear()
	_suck_col.clear()
	_suck_size.clear()
	var n := mini(positions.size(), MAX_ABSORB_VIS)
	# If count exceeds cap, subsample evenly.
	var step := 1
	if positions.size() > MAX_ABSORB_VIS:
		step = int(ceil(float(positions.size()) / float(MAX_ABSORB_VIS)))
		n = mini(MAX_ABSORB_VIS, int(ceil(float(positions.size()) / float(step))))
	var added := 0
	var i := 0
	while i < positions.size() and added < MAX_ABSORB_VIS:
		var p: Vector2 = positions[i]
		_suck_from.append(p)
		_suck_dur.append(randf_range(0.4, 0.8))
		_suck_age.append(0.0)
		var roll := randf()
		if roll < 0.4:
			_suck_col.append(Color(1, 1, 1, 1))
		elif roll < 0.75:
			_suck_col.append(Color(1.0, 0.35, 0.15, 1))
		else:
			_suck_col.append(Color(1.0, 0.1, 0.1, 1))
		_suck_size.append(randf_range(3.0, 7.0))
		added += 1
		i += step
	# Ensure at least a few visual orbs when absorbed > 0 but positions empty (edge case).
	if added == 0 and _absorbed > 0 and is_instance_valid(_player):
		for _k in mini(8, _absorbed):
			var ang := randf() * TAU
			var r := randf_range(80.0, 280.0)
			_suck_from.append(_player.global_position + Vector2(cos(ang), sin(ang)) * r)
			_suck_dur.append(randf_range(0.4, 0.8))
			_suck_age.append(0.0)
			_suck_col.append(Color(1.0, 0.3, 0.1, 1))
			_suck_size.append(5.0)


func _begin_laser() -> void:
	_phase = &"laser"
	_t = 0.0
	_impact_t = 0.0
	_ring.visible = false
	_laser.visible = true
	_glow.visible = true
	_outer.visible = true
	_core.visible = true
	_impact.visible = true
	_impact2.visible = true
	_beam_pos.clear()
	_beam_vel.clear()
	_beam_life.clear()
	_beam_col.clear()
	_hit_pos.clear()
	_hit_vel.clear()
	_hit_life.clear()
	_hit_col.clear()
	_update_beam(0.0)
	queue_redraw()


func _hide_beams() -> void:
	_laser.visible = false
	_glow.visible = false
	_outer.visible = false
	_ring.visible = false
	_core.visible = false
	_impact.visible = false
	_impact2.visible = false
	queue_redraw()


func _clear_particles() -> void:
	_suck_from.clear()
	_suck_dur.clear()
	_suck_age.clear()
	_suck_col.clear()
	_suck_size.clear()
	_beam_pos.clear()
	_beam_vel.clear()
	_beam_life.clear()
	_beam_col.clear()
	_hit_pos.clear()
	_hit_vel.clear()
	_hit_life.clear()
	_hit_col.clear()


func _ease_back_in(t: float) -> float:
	## CSS/Phaser Back.in
	const C1 := 1.70158
	const C3 := C1 + 1.0
	var u := clampf(t, 0.0, 1.0)
	return C3 * u * u * u - C1 * u * u


func _update_absorb_ring() -> void:
	if not is_instance_valid(_player):
		return
	var a: Vector2 = _player.global_position
	var rr := 40.0 + minf(1.0, _t / 0.35) * 520.0
	var pts := PackedVector2Array()
	for i in 24:
		var ang := TAU * float(i) / 24.0
		pts.append(a + Vector2(cos(ang), sin(ang)) * rr)
	pts.append(pts[0])
	_ring.points = pts
	_ring.default_color.a = maxf(0.0, 1.0 - _t / 0.55)


func _update_beam(pulse: float) -> void:
	if not is_instance_valid(_player):
		return
	if not _pierce_clear and not is_instance_valid(_boss):
		return
	var a: Vector2 = _player.global_position
	var b: Vector2 = _pierce_end if _pierce_clear else _boss.global_position
	var power: float
	var progress: float
	if _pierce_clear:
		# Phaser megaLaserPierceProgress: 0.5 → sin(PI/2)=1 max width.
		progress = _pierce_progress
		power = sin(progress * PI)
	else:
		progress = clampf(_t / DURATION, 0.0, 1.0)
		power = sin(progress * PI)
	var core_w := (18.0 * power + 6.0 * progress) * _power_mult
	var mid_w := (42.0 * power + 12.0 * progress) * _power_mult
	var outer_w := (90.0 * power) * _power_mult
	_laser.points = PackedVector2Array([a, b])
	_glow.points = PackedVector2Array([a, b])
	_outer.points = PackedVector2Array([a, b])
	_laser.width = maxf(2.0, core_w + pulse * 4.0)
	_glow.width = maxf(6.0, mid_w + pulse * 8.0)
	_outer.width = maxf(12.0, outer_w)
	_laser.default_color = Color(1, 1, 1, 0.85 + 0.15 * pulse)
	_glow.default_color = Color(1.0, 0.2, 0.05, 0.55 + 0.2 * power)
	_outer.default_color = Color(0.55, 0.0, 0.0, 0.18 + 0.2 * power)
	_laser.visible = power > 0.02
	_glow.visible = power > 0.02
	_outer.visible = power > 0.02
	_core.global_position = b
	_core.scale = Vector2.ONE * (1.0 + power * 1.4 + pulse * 0.3) * _power_mult
	_core.visible = power > 0.05
	_update_impact_ellipses(b, progress)


func _update_impact_ellipses(center: Vector2, progress: float) -> void:
	# Phaser initial shock ellipse (first ~0.5s) + breathing rings later.
	var shock_u := clampf(_impact_t / 0.5, 0.0, 1.0)
	var shock_a := 1.0 - shock_u
	_ellipse_points(_impact, center, shock_u * 400.0 * _power_mult, shock_u * 100.0 * _power_mult)
	_impact.width = maxf(2.0, 18.0 * shock_a)
	_impact.default_color = Color(1, 1, 1, shock_a)
	_impact.visible = shock_a > 0.02
	_ellipse_points(_impact2, center, shock_u * 600.0 * _power_mult, shock_u * 150.0 * _power_mult)
	_impact2.width = maxf(2.0, 32.0 * shock_a)
	_impact2.default_color = Color(1.0, 0.1, 0.0, shock_a * 0.5)
	_impact2.visible = shock_a > 0.02
	# After shock, keep a soft breathing ring at the tip.
	if shock_a <= 0.02:
		var breathe := 1.0 + 0.15 * sin(_t * 18.0)
		var power := sin(progress * PI)
		var rx := (60.0 + 40.0 * power) * breathe * _power_mult
		var ry := (18.0 + 12.0 * power) * breathe * _power_mult
		_ellipse_points(_impact, center, rx, ry)
		_impact.width = 6.0
		_impact.default_color = Color(1, 1, 1, 0.55 + 0.25 * power)
		_impact.visible = true
		_ellipse_points(_impact2, center, rx * 1.55, ry * 1.55)
		_impact2.width = 10.0
		_impact2.default_color = Color(1.0, 0.25, 0.0, 0.35)
		_impact2.visible = true


func _ellipse_points(line: Line2D, center: Vector2, rx: float, ry: float) -> void:
	var pts := PackedVector2Array()
	for i in 28:
		var ang := TAU * float(i) / 28.0
		pts.append(center + Vector2(cos(ang) * rx, sin(ang) * ry))
	pts.append(pts[0])
	line.points = pts


func _spawn_beam_bursts(delta: float) -> void:
	if not is_instance_valid(_player):
		return
	var tip: Vector2 = get_beam_end()
	if tip == Vector2.ZERO:
		return
	var a: Vector2 = _player.global_position
	var b: Vector2 = tip
	var dir := (b - a).normalized()
	if dir.length_squared() < 0.001:
		return
	# Tighter spawn rate with more absorbed bullets (Phaser frequency curve).
	var freq := maxf(0.012, 0.05 - float(_absorbed) / 1000.0)
	if _pierce_clear:
		freq = 0.035
	var budget := int(ceil(delta / freq))
	budget = clampi(budget, 1, 6)
	for _i in budget:
		if _beam_pos.size() >= MAX_BEAM_PARTICLES:
			break
		if _pierce_clear and randf() < 0.45:
			# Residual sparks along the piercing path (Phaser clear fade).
			var line_t := randf_range(0.1, 0.9)
			_beam_pos.append(a.lerp(b, line_t))
			_beam_vel.append(Vector2(randf_range(-40.0, 40.0), randf_range(-40.0, 40.0)))
			_beam_life.append(randf_range(0.4, 0.9))
			_beam_col.append(Color(1, 1, 1, 1) if randf() < 0.5 else Color(0.7, 1.0, 1.0, 1))
			continue
		var spread := deg_to_rad(randf_range(-12.0, 12.0))
		var vdir := dir.rotated(spread)
		var spd := randf_range(900.0, 2200.0)
		_beam_pos.append(a + vdir * randf_range(0.0, 24.0))
		_beam_vel.append(vdir * spd)
		_beam_life.append(randf_range(0.25, 0.55))
		var roll := randf()
		if roll < 0.34:
			_beam_col.append(Color(1, 1, 1, 1))
		elif roll < 0.67:
			_beam_col.append(Color(1.0, 0.35, 0.2, 1))
		else:
			_beam_col.append(Color(1.0, 0.1, 0.1, 1))
	# Impact sparks at tip (boss or pierce end).
	for _j in mini(3, budget):
		if _hit_pos.size() >= 36:
			break
		var hang := randf_range(0.0, PI) # downward-ish arc
		var hsp := randf_range(200.0, 900.0)
		_hit_pos.append(b)
		_hit_vel.append(Vector2(cos(hang), sin(hang)) * hsp)
		_hit_life.append(randf_range(0.2, 0.55))
		var hr := randf()
		if hr < 0.4:
			_hit_col.append(Color(1, 1, 1, 1))
		elif hr < 0.75:
			_hit_col.append(Color(1, 1, 0, 1))
		else:
			_hit_col.append(Color(1.0, 0.67, 0.0, 1))


func _tick_beam_particles(delta: float) -> void:
	for i in range(_beam_pos.size() - 1, -1, -1):
		_beam_life[i] -= delta
		if _beam_life[i] <= 0.0:
			_beam_pos.remove_at(i)
			_beam_vel.remove_at(i)
			_beam_life.remove_at(i)
			_beam_col.remove_at(i)
			continue
		_beam_pos[i] += _beam_vel[i] * delta
	for i in range(_hit_pos.size() - 1, -1, -1):
		_hit_life[i] -= delta
		if _hit_life[i] <= 0.0:
			_hit_pos.remove_at(i)
			_hit_vel.remove_at(i)
			_hit_life.remove_at(i)
			_hit_col.remove_at(i)
			continue
		_hit_vel[i].y += 1000.0 * delta
		_hit_pos[i] += _hit_vel[i] * delta


func _process(delta: float) -> void:
	if (not _active and not _pierce_clear) or GameState.is_paused:
		return
	if _phase == &"absorb":
		_t += delta
		_update_absorb_ring()
		for i in _suck_age.size():
			_suck_age[i] += delta
		queue_redraw()
		if _t >= ABSORB_DELAY:
			_begin_laser()
		return

	# Laser phase (normal or pierce-clear hold).
	if _pierce_clear:
		_impact_t += delta
		var pulse_p := 0.5 + 0.5 * sin(Time.get_ticks_msec() * 0.018)
		_update_beam(pulse_p)
		_spawn_beam_bursts(delta)
		_tick_beam_particles(delta)
		queue_redraw()
		return

	_t += delta
	_impact_t += delta
	var pulse := 0.5 + 0.5 * sin(_t * 18.0)
	_update_beam(pulse)
	_spawn_beam_bursts(delta)
	_tick_beam_particles(delta)
	queue_redraw()

	var u := clampf(delta / DURATION, 0.0, 1.0)
	var sc := _score_left * u
	var dg := _dmg_left * u
	_score_left = maxf(0.0, _score_left - sc)
	_dmg_left = maxf(0.0, _dmg_left - dg)
	if sc > 0.0 or dg > 0.0:
		tick.emit(sc, dg)
	if _t >= DURATION:
		_active = false
		_phase = &"idle"
		_clear_particles()
		_hide_beams()
		if _score_left > 0.0 or _dmg_left > 0.0:
			tick.emit(_score_left, _dmg_left)
			_score_left = 0.0
			_dmg_left = 0.0
		finished.emit()


func _draw() -> void:
	if not _active and not _pierce_clear:
		return
	if _phase == &"absorb" and is_instance_valid(_player):
		var target: Vector2 = _player.global_position
		for i in _suck_from.size():
			var dur: float = maxf(0.05, _suck_dur[i])
			var uu := clampf(_suck_age[i] / dur, 0.0, 1.0)
			var e := _ease_back_in(uu)
			var pos := _suck_from[i].lerp(target, e)
			# Draw in local space of this node (identity at world origin assumed).
			var lp := to_local(pos)
			var c: Color = _suck_col[i]
			c.a = 1.0 - uu * 0.35
			var sz: float = _suck_size[i] * (1.0 - uu * 0.5)
			draw_circle(lp, sz, c)
			draw_circle(lp, sz * 0.45, Color(1, 1, 1, c.a))
		return

	if _phase != &"laser":
		return
	for i in _beam_pos.size():
		var life_a := clampf(_beam_life[i] / 0.45, 0.0, 1.0)
		var c2: Color = _beam_col[i]
		c2.a = life_a
		var lp2 := to_local(_beam_pos[i])
		draw_circle(lp2, 3.5 * life_a + 1.0, c2)
		draw_circle(lp2, 1.5, Color(1, 1, 1, life_a))
	for i in _hit_pos.size():
		var life_b := clampf(_hit_life[i] / 0.45, 0.0, 1.0)
		var c3: Color = _hit_col[i]
		c3.a = life_b
		var lp3 := to_local(_hit_pos[i])
		draw_circle(lp3, 2.5 * life_b + 0.8, c3)
