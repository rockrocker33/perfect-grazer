class_name SurvivalBoltPool
extends Node2D
## Survival score bolts: cyan orb (bezier), time-thunder, or storm chain.

signal boss_hit(score: float, damage: float, kind: StringName)

enum Kind { ORB, THUNDER, STORM }

const MAX_BOLTS := 48
const HIT_DIST := 22.0

var pos_x := PackedFloat32Array()
var pos_y := PackedFloat32Array()
var start_x := PackedFloat32Array()
var start_y := PackedFloat32Array()
var ctrl_x := PackedFloat32Array()
var ctrl_y := PackedFloat32Array()
var t_v := PackedFloat32Array()
var speed_t := PackedFloat32Array()
var score_v := PackedFloat32Array()
var kind_v := PackedInt32Array()
var life := PackedFloat32Array() # thunder/storm fade
var alive := PackedByteArray()

var _free := PackedInt32Array()
var _active := 0
var _orbs: Array[Polygon2D] = []
var _halos: Array[Polygon2D] = []
var _bolts: Array[Line2D] = []
var _glows: Array[Line2D] = []
var _boss: Node2D
var _pending_storm: Array[Dictionary] = []


func _ready() -> void:
	_alloc()


func _alloc() -> void:
	pos_x.resize(MAX_BOLTS)
	pos_y.resize(MAX_BOLTS)
	start_x.resize(MAX_BOLTS)
	start_y.resize(MAX_BOLTS)
	ctrl_x.resize(MAX_BOLTS)
	ctrl_y.resize(MAX_BOLTS)
	t_v.resize(MAX_BOLTS)
	speed_t.resize(MAX_BOLTS)
	score_v.resize(MAX_BOLTS)
	kind_v.resize(MAX_BOLTS)
	life.resize(MAX_BOLTS)
	alive.resize(MAX_BOLTS)
	_free.resize(MAX_BOLTS)
	_orbs.clear()
	_halos.clear()
	_bolts.clear()
	_glows.clear()
	for i in MAX_BOLTS:
		alive[i] = 0
		_free[i] = MAX_BOLTS - 1 - i
		var halo := Polygon2D.new()
		halo.polygon = PackedVector2Array([
			Vector2(0, -6), Vector2(6, 0), Vector2(0, 6), Vector2(-6, 0)
		])
		halo.color = Color(0.2, 1.0, 1.0, 0.35)
		halo.visible = false
		halo.z_index = 24
		add_child(halo)
		_halos.append(halo)
		var orb := Polygon2D.new()
		orb.polygon = PackedVector2Array([
			Vector2(0, -3), Vector2(3, 0), Vector2(0, 3), Vector2(-3, 0)
		])
		orb.color = Color(0.35, 1.0, 1.0, 0.95)
		orb.visible = false
		orb.z_index = 25
		add_child(orb)
		_orbs.append(orb)
		var glow := Line2D.new()
		glow.width = 8.0
		glow.default_color = Color(0.1, 1.0, 1.0, 0.55)
		glow.visible = false
		glow.z_index = 26
		add_child(glow)
		_glows.append(glow)
		var bolt := Line2D.new()
		bolt.width = 2.5
		bolt.default_color = Color(1, 1, 1, 0.95)
		bolt.visible = false
		bolt.z_index = 27
		add_child(bolt)
		_bolts.append(bolt)
	_active = 0


func bind_boss(b: Node2D) -> void:
	_boss = b


func clear_all() -> void:
	_pending_storm.clear()
	for i in MAX_BOLTS:
		if alive[i]:
			_kill(i)


func get_active_count() -> int:
	return _active + _pending_storm.size()


## HUD-origin survival tick: may become thunder / storm / orb.
func spawn_from_hud(score: float) -> void:
	var origin := Vector2(170.0, 75.0)
	# Thunderstorm can fire in parallel (Phaser).
	if StatsHelper.is_thunderstorm_unlocked() and randf() <= StatsHelper.get_thunderstorm_chance():
		var n := StatsHelper.get_thunderstorm_count()
		var bolt_score := score * 0.5 * StatsHelper.get_time_thunder_multiplier()
		_queue_storm(origin, bolt_score, n)
	# Time thunder replaces the orb.
	if StatsHelper.is_time_thunder_unlocked() and randf() <= StatsHelper.get_time_thunder_chance():
		spawn_thunder(origin.x, origin.y, score * StatsHelper.get_time_thunder_multiplier())
		return
	spawn_orb(origin.x, origin.y, score)


func spawn_orb(x: float, y: float, score: float) -> int:
	return _spawn(x, y, score, Kind.ORB, false)


func spawn_thunder(x: float, y: float, score: float, storm_style: bool = false) -> int:
	return _spawn(x, y, score, Kind.STORM if storm_style else Kind.THUNDER, true)


func _queue_storm(origin: Vector2, score: float, count: int) -> void:
	if count <= 0:
		return
	var interval := 1.0 / float(count)
	for i in count:
		_pending_storm.append({
			"t": interval * float(i),
			"x": origin.x,
			"y": origin.y,
			"score": score,
		})


func _spawn(x: float, y: float, score: float, kind: int, immediate_hit: bool) -> int:
	if _free.is_empty() or not is_instance_valid(_boss):
		return -1
	var i: int = _free[_free.size() - 1]
	_free.resize(_free.size() - 1)
	var bp: Vector2 = _boss.global_position
	# Prefer left-edge strike like Phaser record hit.
	var target := bp + Vector2(-45.0, -8.0)
	start_x[i] = x
	start_y[i] = y
	pos_x[i] = x
	pos_y[i] = y
	score_v[i] = score
	kind_v[i] = kind
	t_v[i] = 0.0
	alive[i] = 1
	_active += 1

	if kind == Kind.ORB:
		var dist := Vector2(x, y).distance_to(target)
		var dur := maxf(0.25, dist * 0.0015) # Phaser: dist * 1.5 ms
		speed_t[i] = 1.0 / dur
		var ang := Vector2(x, y).angle_to_point(target)
		var side := 1.0 if randf() > 0.5 else -1.0
		var offset := dist * randf_range(0.08, 0.15)
		var spread := ang + side * randf_range(0.2, 0.4)
		ctrl_x[i] = x + cos(spread) * offset
		ctrl_y[i] = y + sin(spread) * offset
		life[i] = 0.0
		_sync_orb(i)
	else:
		# Build jagged lightning path and hit immediately.
		var tx := target.x + randf_range(-12.0, 8.0)
		var ty := target.y + randf_range(-20.0, 20.0)
		var pts := _jagged_path(Vector2(x, y), Vector2(tx, ty), 12)
		var bolt: Line2D = _bolts[i]
		var glow: Line2D = _glows[i]
		bolt.clear_points()
		glow.clear_points()
		for p in pts:
			bolt.add_point(p)
			glow.add_point(p)
		if kind == Kind.STORM:
			glow.default_color = Color(1.0, 0.15, 0.1, 0.75)
			glow.width = 12.0
		else:
			glow.default_color = Color(0.1, 1.0, 1.0, 0.55)
			glow.width = 8.0
		bolt.visible = true
		glow.visible = true
		_orbs[i].visible = false
		_halos[i].visible = false
		life[i] = 0.18
		# Score/damage now; visual fades after.
		var sc := score_v[i]
		var dmg := sc * 0.05
		var kname: StringName = &"THUNDER_STORM" if kind == Kind.STORM else &"TIME_THUNDER"
		boss_hit.emit(sc, dmg, kname)
	return i


func _jagged_path(from: Vector2, to: Vector2, segments: int) -> PackedVector2Array:
	var pts := PackedVector2Array()
	pts.append(from)
	var dx := (to.x - from.x) / float(segments)
	var dy := (to.y - from.y) / float(segments)
	var cx := from.x
	var cy := from.y
	for _i in range(1, segments):
		cx += dx
		cy += dy
		var len_v := sqrt(dx * dx + dy * dy)
		var ox := 0.0
		var oy := 0.0
		if len_v > 0.001:
			ox = (-dy / len_v) * randf_range(-40.0, 40.0)
			oy = (dx / len_v) * randf_range(-40.0, 40.0)
		pts.append(Vector2(cx + ox, cy + oy))
	pts.append(to)
	return pts


func _kill(i: int) -> void:
	if not alive[i]:
		return
	alive[i] = 0
	_active = maxi(0, _active - 1)
	_free.append(i)
	_orbs[i].visible = false
	_halos[i].visible = false
	_bolts[i].visible = false
	_glows[i].visible = false
	_bolts[i].clear_points()
	_glows[i].clear_points()


func _bezier(i: int, t: float) -> Vector2:
	var u := 1.0 - t
	var bp: Vector2 = _boss.global_position + Vector2(-45.0, -8.0)
	return Vector2(
		u * u * start_x[i] + 2.0 * u * t * ctrl_x[i] + t * t * bp.x,
		u * u * start_y[i] + 2.0 * u * t * ctrl_y[i] + t * t * bp.y
	)


func _sync_orb(i: int) -> void:
	var p := Vector2(pos_x[i], pos_y[i])
	_orbs[i].position = p
	_orbs[i].visible = true
	_halos[i].position = p
	_halos[i].rotation += 0.25
	_halos[i].visible = true
	_bolts[i].visible = false
	_glows[i].visible = false


func _process(delta: float) -> void:
	if GameState.is_paused:
		return
	# Drain pending storm schedule.
	if not _pending_storm.is_empty():
		var remain: Array[Dictionary] = []
		for item in _pending_storm:
			item["t"] = float(item["t"]) - delta
			if float(item["t"]) <= 0.0:
				spawn_thunder(float(item["x"]), float(item["y"]), float(item["score"]), true)
			else:
				remain.append(item)
		_pending_storm = remain

	if _active == 0:
		return
	if not is_instance_valid(_boss):
		clear_all()
		return
	var bp: Vector2 = _boss.global_position + Vector2(-45.0, -8.0)
	for i in MAX_BOLTS:
		if not alive[i]:
			continue
		if kind_v[i] != Kind.ORB:
			life[i] -= delta
			var a := clampf(life[i] / 0.18, 0.0, 1.0)
			_bolts[i].default_color.a = a
			_glows[i].default_color.a = a * 0.7
			if life[i] <= 0.0:
				_kill(i)
			continue
		t_v[i] = minf(1.0, t_v[i] + speed_t[i] * delta)
		var p := _bezier(i, t_v[i])
		pos_x[i] = p.x
		pos_y[i] = p.y
		var dx := bp.x - pos_x[i]
		var dy := bp.y - pos_y[i]
		if t_v[i] >= 0.999 or dx * dx + dy * dy <= HIT_DIST * HIT_DIST:
			var sc := score_v[i]
			var dmg := sc * 0.04
			_kill(i)
			boss_hit.emit(sc, dmg, &"SURVIVAL")
		else:
			_sync_orb(i)
