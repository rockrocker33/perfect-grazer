class_name BulletPool
extends Node2D
## High-performance SoA Multimesh bullet pool (no Node/Area2D per bullet).

enum Behavior { NORMAL, HOMING, WAVE, CURVE, BOUNCE }

const MAX_BULLETS := 4000
const MARGIN := 140.0

signal player_hit
signal bullet_grazed(world_pos: Vector2)

var pos_x := PackedFloat32Array()
var pos_y := PackedFloat32Array()
var vel_x := PackedFloat32Array()
var vel_y := PackedFloat32Array()
var ang := PackedFloat32Array()
var spd := PackedFloat32Array()
var radius := PackedFloat32Array()
var scale_v := PackedFloat32Array()
var color_r := PackedFloat32Array()
var color_g := PackedFloat32Array()
var color_b := PackedFloat32Array()
var behavior := PackedInt32Array()
var grazed := PackedByteArray()
var alive := PackedByteArray()
var life := PackedFloat32Array()
var curve_rate := PackedFloat32Array()
var turn_rate := PackedFloat32Array()
var home_time := PackedFloat32Array()
var base_rot := PackedFloat32Array()
var wave_freq := PackedFloat32Array()
var wave_amp := PackedFloat32Array()
var wave_phase := PackedFloat32Array()
var bounce_left := PackedInt32Array()

var _free := PackedInt32Array()
var _active := 0
var _mm: MultiMesh
var _mmi: MultiMeshInstance2D
var global_speed_mult: float = 1.0
var time_scale: float = 1.0

var _vp := Vector2(1280, 720)
var _player: Node2D
var _hit_r := 4.0
var _graze_r := 30.0
var _invuln := false


func _ready() -> void:
	_alloc()
	_build_mesh()
	get_viewport().size_changed.connect(_on_resize)
	_on_resize()


func _alloc() -> void:
	pos_x.resize(MAX_BULLETS)
	pos_y.resize(MAX_BULLETS)
	vel_x.resize(MAX_BULLETS)
	vel_y.resize(MAX_BULLETS)
	ang.resize(MAX_BULLETS)
	spd.resize(MAX_BULLETS)
	radius.resize(MAX_BULLETS)
	scale_v.resize(MAX_BULLETS)
	color_r.resize(MAX_BULLETS)
	color_g.resize(MAX_BULLETS)
	color_b.resize(MAX_BULLETS)
	life.resize(MAX_BULLETS)
	curve_rate.resize(MAX_BULLETS)
	turn_rate.resize(MAX_BULLETS)
	home_time.resize(MAX_BULLETS)
	base_rot.resize(MAX_BULLETS)
	wave_freq.resize(MAX_BULLETS)
	wave_amp.resize(MAX_BULLETS)
	wave_phase.resize(MAX_BULLETS)
	behavior.resize(MAX_BULLETS)
	grazed.resize(MAX_BULLETS)
	alive.resize(MAX_BULLETS)
	bounce_left.resize(MAX_BULLETS)
	_free.resize(MAX_BULLETS)
	for i in MAX_BULLETS:
		alive[i] = 0
		_free[i] = MAX_BULLETS - 1 - i
	_active = 0


func _build_mesh() -> void:
	_mm = MultiMesh.new()
	_mm.transform_format = MultiMesh.TRANSFORM_2D
	_mm.use_colors = true
	_mm.mesh = _circle_mesh(8.0, 12)
	_mm.instance_count = MAX_BULLETS
	_mm.visible_instance_count = MAX_BULLETS
	_mmi = MultiMeshInstance2D.new()
	_mmi.multimesh = _mm
	_mmi.z_index = 10
	add_child(_mmi)
	for i in MAX_BULLETS:
		_mm.set_instance_transform_2d(i, Transform2D(0.0, Vector2(-9999, -9999)))
		_mm.set_instance_color(i, Color(1, 1, 1, 0))


func _circle_mesh(r: float, segs: int) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in segs:
		var a0 := TAU * float(i) / float(segs)
		var a1 := TAU * float(i + 1) / float(segs)
		st.set_color(Color.WHITE)
		st.add_vertex(Vector3.ZERO)
		st.add_vertex(Vector3(cos(a0) * r, sin(a0) * r, 0.0))
		st.add_vertex(Vector3(cos(a1) * r, sin(a1) * r, 0.0))
	return st.commit()


func bind_player(p: Node2D, hit_r: float, graze_r: float) -> void:
	_player = p
	_hit_r = hit_r
	_graze_r = graze_r


func set_invulnerable(v: bool) -> void:
	_invuln = v


func get_active_count() -> int:
	return _active


func snapshot_active_positions() -> Array[Vector2]:
	## World positions of live bullets (for Overload suck-in VFX).
	var out: Array[Vector2] = []
	out.resize(_active)
	var n := 0
	for i in MAX_BULLETS:
		if not alive[i]:
			continue
		out[n] = Vector2(pos_x[i], pos_y[i])
		n += 1
		if n >= _active:
			break
	if n < out.size():
		out.resize(n)
	return out


func clear_all() -> void:
	for i in MAX_BULLETS:
		if alive[i]:
			_kill(i)


func clear_in_radius(center: Vector2, r: float) -> Array[Vector2]:
	var out: Array[Vector2] = []
	var r2 := (r + 15.0) * (r + 15.0)
	for i in MAX_BULLETS:
		if not alive[i]:
			continue
		var dx := pos_x[i] - center.x
		var dy := pos_y[i] - center.y
		if dx * dx + dy * dy <= r2:
			out.append(Vector2(pos_x[i], pos_y[i]))
			_kill(i)
	return out


func freeze_all(frozen: bool, slow_factor: float = 0.0) -> void:
	## When frozen, apply slow_factor as time_scale (0 = full stop, 0.8 = Phaser default).
	time_scale = clampf(slow_factor, 0.0, 1.0) if frozen else 1.0


func set_hit_radii(hit_r: float, graze_r: float) -> void:
	_hit_r = hit_r
	_graze_r = graze_r


func fire(
	x: float,
	y: float,
	angle_deg: float,
	speed: float,
	col: Color = Color.WHITE,
	beh: Behavior = Behavior.NORMAL,
	opts: Dictionary = {}
) -> int:
	if _free.is_empty():
		return -1
	var i: int = _free[_free.size() - 1]
	_free.resize(_free.size() - 1)
	var rad := deg_to_rad(angle_deg)
	var s := float(opts.get("scale", 1.0))
	pos_x[i] = x
	pos_y[i] = y
	ang[i] = rad
	base_rot[i] = rad
	spd[i] = speed
	radius[i] = float(opts.get("radius", 6.0)) * s
	scale_v[i] = s
	color_r[i] = col.r
	color_g[i] = col.g
	color_b[i] = col.b
	behavior[i] = beh
	grazed[i] = 0
	alive[i] = 1
	life[i] = 0.0
	curve_rate[i] = float(opts.get("curve_rate", 0.0))
	turn_rate[i] = float(opts.get("turn_rate", 0.05))
	home_time[i] = float(opts.get("homing_duration", 2.5))
	wave_freq[i] = float(opts.get("wave_freq", 5.0))
	wave_amp[i] = float(opts.get("wave_amp", 45.0))
	wave_phase[i] = float(opts.get("wave_phase", 0.0))
	bounce_left[i] = int(opts.get("bounce_count", 0))
	var ms := speed * global_speed_mult
	vel_x[i] = cos(rad) * ms
	vel_y[i] = sin(rad) * ms
	_active += 1
	_sync(i)
	return i


func _kill(i: int) -> void:
	if not alive[i]:
		return
	alive[i] = 0
	_active = maxi(0, _active - 1)
	_free.append(i)
	_mm.set_instance_transform_2d(i, Transform2D(0.0, Vector2(-9999, -9999)))


func _sync(i: int) -> void:
	var s := scale_v[i]
	var c := cos(ang[i]) * s
	var sn := sin(ang[i]) * s
	_mm.set_instance_transform_2d(
		i,
		Transform2D(Vector2(c, sn), Vector2(-sn, c), Vector2(pos_x[i], pos_y[i]))
	)
	_mm.set_instance_color(i, Color(color_r[i], color_g[i], color_b[i]))


func _physics_process(delta: float) -> void:
	if GameState.is_paused or _active == 0:
		return
	var d := delta * time_scale
	if d <= 0.0:
		return
	var has_player := is_instance_valid(_player)
	var px := 0.0
	var py := 0.0
	if has_player:
		var pp: Vector2 = _player.global_position
		px = pp.x
		py = pp.y
	var w := _vp.x
	var h := _vp.y
	var hit_once := false
	for i in MAX_BULLETS:
		if not alive[i]:
			continue
		life[i] += d
		match behavior[i]:
			Behavior.HOMING:
				if has_player and life[i] < home_time[i]:
					var ta := atan2(py - pos_y[i], px - pos_x[i])
					ang[i] = lerp_angle(
						ang[i], ta, clampf(turn_rate[i] * (d / (1.0 / 60.0)), 0.0, 1.0)
					)
					var ms := spd[i] * global_speed_mult
					vel_x[i] = cos(ang[i]) * ms
					vel_y[i] = sin(ang[i]) * ms
			Behavior.CURVE:
				ang[i] += curve_rate[i] * d
				var ms2 := spd[i] * global_speed_mult
				vel_x[i] = cos(ang[i]) * ms2
				vel_y[i] = sin(ang[i]) * ms2
			Behavior.WAVE:
				var off := sin(life[i] * wave_freq[i] + wave_phase[i]) * deg_to_rad(wave_amp[i])
				ang[i] = base_rot[i] + off
				var ms3 := spd[i] * global_speed_mult
				vel_x[i] = cos(ang[i]) * ms3
				vel_y[i] = sin(ang[i]) * ms3
			Behavior.BOUNCE:
				if bounce_left[i] > 0:
					var bounced := false
					if pos_x[i] < 10.0 and vel_x[i] < 0.0:
						vel_x[i] = -vel_x[i]
						bounced = true
					elif pos_x[i] > w - 10.0 and vel_x[i] > 0.0:
						vel_x[i] = -vel_x[i]
						bounced = true
					if pos_y[i] < 10.0 and vel_y[i] < 0.0:
						vel_y[i] = -vel_y[i]
						bounced = true
					elif pos_y[i] > h - 10.0 and vel_y[i] > 0.0:
						vel_y[i] = -vel_y[i]
						bounced = true
					if bounced:
						bounce_left[i] -= 1
						ang[i] = atan2(vel_y[i], vel_x[i])
		pos_x[i] += vel_x[i] * d
		pos_y[i] += vel_y[i] * d
		if (
			pos_y[i] < -MARGIN
			or pos_y[i] > h + MARGIN
			or pos_x[i] < -MARGIN
			or pos_x[i] > w + MARGIN
		):
			_kill(i)
			continue
		_sync(i)
		if not has_player:
			continue
		var dx := pos_x[i] - px
		var dy := pos_y[i] - py
		var d2 := dx * dx + dy * dy
		var br := radius[i]
		var sum_hit := _hit_r + br
		if d2 <= sum_hit * sum_hit:
			if not _invuln and not hit_once:
				hit_once = true
				player_hit.emit()
			_kill(i)
			continue
		var sum_g := _graze_r + br
		if not grazed[i] and d2 <= sum_g * sum_g:
			grazed[i] = 1
			bullet_grazed.emit(Vector2(pos_x[i], pos_y[i]))


func _on_resize() -> void:
	_vp = get_viewport().get_visible_rect().size
