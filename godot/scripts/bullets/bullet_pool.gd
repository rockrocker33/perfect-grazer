class_name BulletPool
extends Node2D
## High-performance bullet system.
##
## Design goals vs Phaser Arcade pool:
## - Zero Node/Area2D per bullet (SoA packed arrays)
## - Single MultiMeshInstance2D draw call for all bullets
## - Manual circle collision for hit + graze
## - Free-list recycling, no allocate/free per shot

enum Behavior { NORMAL, HOMING, WAVE, CURVE, BOUNCE }

const MAX_BULLETS := 4000
const MARGIN := 120.0

signal player_hit
signal bullet_grazed(world_pos: Vector2)

## Structure-of-arrays storage
var pos_x: PackedFloat32Array
var pos_y: PackedFloat32Array
var vel_x: PackedFloat32Array
var vel_y: PackedFloat32Array
var angle: PackedFloat32Array
var speed: PackedFloat32Array
var radius: PackedFloat32Array
var scale_v: PackedFloat32Array
var color_r: PackedFloat32Array
var color_g: PackedFloat32Array
var color_b: PackedFloat32Array
var behavior: PackedInt32Array
var grazed: PackedByteArray
var alive: PackedByteArray
var fire_time: PackedFloat32Array
var curve_rate: PackedFloat32Array
var turn_rate: PackedFloat32Array
var homing_duration: PackedFloat32Array
var base_rotation: PackedFloat32Array
var wave_freq: PackedFloat32Array
var wave_amp: PackedFloat32Array
var wave_phase: PackedFloat32Array
var bounce_count: PackedInt32Array

var _free: PackedInt32Array
var _active_count: int = 0
var _multimesh: MultiMesh
var _mesh_instance: MultiMeshInstance2D
var global_speed_multiplier: float = 1.0

var _viewport_size: Vector2 = Vector2(1280, 720)
var _player: Node2D
var _hit_radius: float = 4.0
var _graze_radius: float = 30.0
var _invulnerable: bool = false


func _ready() -> void:
	_allocate()
	_build_multimesh()
	get_viewport().size_changed.connect(_on_viewport_resized)
	_on_viewport_resized()


func _allocate() -> void:
	pos_x.resize(MAX_BULLETS)
	pos_y.resize(MAX_BULLETS)
	vel_x.resize(MAX_BULLETS)
	vel_y.resize(MAX_BULLETS)
	angle.resize(MAX_BULLETS)
	speed.resize(MAX_BULLETS)
	radius.resize(MAX_BULLETS)
	scale_v.resize(MAX_BULLETS)
	color_r.resize(MAX_BULLETS)
	color_g.resize(MAX_BULLETS)
	color_b.resize(MAX_BULLETS)
	behavior.resize(MAX_BULLETS)
	grazed.resize(MAX_BULLETS)
	alive.resize(MAX_BULLETS)
	fire_time.resize(MAX_BULLETS)
	curve_rate.resize(MAX_BULLETS)
	turn_rate.resize(MAX_BULLETS)
	homing_duration.resize(MAX_BULLETS)
	base_rotation.resize(MAX_BULLETS)
	wave_freq.resize(MAX_BULLETS)
	wave_amp.resize(MAX_BULLETS)
	wave_phase.resize(MAX_BULLETS)
	bounce_count.resize(MAX_BULLETS)
	_free.resize(MAX_BULLETS)
	for i in MAX_BULLETS:
		alive[i] = 0
		_free[i] = MAX_BULLETS - 1 - i
	_active_count = 0


func _build_multimesh() -> void:
	# Soft circle via ArrayMesh (2D-friendly, single material)
	var mesh := _make_circle_mesh(8.0, 12)

	_multimesh = MultiMesh.new()
	_multimesh.transform_format = MultiMesh.TRANSFORM_2D
	_multimesh.use_colors = true
	_multimesh.mesh = mesh
	_multimesh.instance_count = MAX_BULLETS
	_multimesh.visible_instance_count = MAX_BULLETS

	_mesh_instance = MultiMeshInstance2D.new()
	_mesh_instance.multimesh = _multimesh
	_mesh_instance.z_index = 10
	add_child(_mesh_instance)

	for i in MAX_BULLETS:
		_multimesh.set_instance_transform_2d(i, Transform2D(0.0, Vector2(-9999, -9999)))
		_multimesh.set_instance_color(i, Color(1, 1, 1, 0))


func _make_circle_mesh(radius: float, segments: int) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in segments:
		var a0 := TAU * float(i) / float(segments)
		var a1 := TAU * float(i + 1) / float(segments)
		st.set_color(Color.WHITE)
		st.add_vertex(Vector3.ZERO)
		st.add_vertex(Vector3(cos(a0) * radius, sin(a0) * radius, 0.0))
		st.add_vertex(Vector3(cos(a1) * radius, sin(a1) * radius, 0.0))
	return st.commit()


func bind_player(player: Node2D, hit_r: float, graze_r: float) -> void:
	_player = player
	_hit_radius = hit_r
	_graze_radius = graze_r


func set_invulnerable(value: bool) -> void:
	_invulnerable = value


func get_active_count() -> int:
	return _active_count


func clear_all() -> void:
	for i in MAX_BULLETS:
		if alive[i]:
			_kill(i)


func clear_in_radius(center: Vector2, clear_radius: float) -> Array[Vector2]:
	var cleared: Array[Vector2] = []
	var r2 := (clear_radius + 15.0) * (clear_radius + 15.0)
	for i in MAX_BULLETS:
		if not alive[i]:
			continue
		var dx := pos_x[i] - center.x
		var dy := pos_y[i] - center.y
		if dx * dx + dy * dy <= r2:
			cleared.append(Vector2(pos_x[i], pos_y[i]))
			_kill(i)
	return cleared


## Fire a bullet. angle_deg is degrees (matches Phaser API).
## color is Color; radius_px is collision radius.
func fire(
	x: float,
	y: float,
	angle_deg: float,
	spd: float,
	col: Color = Color(1, 1, 1),
	beh: Behavior = Behavior.NORMAL,
	opts: Dictionary = {}
) -> int:
	if _free.is_empty():
		return -1
	var i: int = _free[_free.size() - 1]
	_free.resize(_free.size() - 1)

	var rad := deg_to_rad(angle_deg)
	var s: float = float(opts.get("scale", 1.0))
	var hit_r: float = float(opts.get("radius", 6.0)) * s

	pos_x[i] = x
	pos_y[i] = y
	angle[i] = rad
	base_rotation[i] = rad
	speed[i] = spd
	radius[i] = hit_r
	scale_v[i] = s
	color_r[i] = col.r
	color_g[i] = col.g
	color_b[i] = col.b
	behavior[i] = beh
	grazed[i] = 0
	alive[i] = 1
	fire_time[i] = Time.get_ticks_msec() / 1000.0
	curve_rate[i] = float(opts.get("curve_rate", 0.0))
	turn_rate[i] = float(opts.get("turn_rate", 0.05))
	homing_duration[i] = float(opts.get("homing_duration", 2.0))
	wave_freq[i] = float(opts.get("wave_freq", 5.0))
	wave_amp[i] = float(opts.get("wave_amp", 45.0))
	wave_phase[i] = float(opts.get("wave_phase", 0.0))
	bounce_count[i] = int(opts.get("bounce_count", 0))

	var ms := spd * global_speed_multiplier
	vel_x[i] = cos(rad) * ms
	vel_y[i] = sin(rad) * ms

	_active_count += 1
	_sync_instance(i)
	return i


func _kill(i: int) -> void:
	if not alive[i]:
		return
	alive[i] = 0
	_active_count = maxi(0, _active_count - 1)
	_free.append(i)
	_multimesh.set_instance_transform_2d(i, Transform2D(0.0, Vector2(-9999, -9999)))


func _sync_instance(i: int) -> void:
	var s := scale_v[i]
	var c := cos(angle[i]) * s
	var sn := sin(angle[i]) * s
	var xf := Transform2D(Vector2(c, sn), Vector2(-sn, c), Vector2(pos_x[i], pos_y[i]))
	_multimesh.set_instance_transform_2d(i, xf)
	_multimesh.set_instance_color(i, Color(color_r[i], color_g[i], color_b[i]))


func _physics_process(delta: float) -> void:
	if GameState.is_paused or _active_count == 0:
		return

	var now := Time.get_ticks_msec() / 1000.0
	var px := 0.0
	var py := 0.0
	var has_player := is_instance_valid(_player)
	if has_player:
		var pp: Vector2 = _player.global_position
		px = pp.x
		py = pp.y

	var w := _viewport_size.x
	var h := _viewport_size.y
	var hit_this_frame := false

	for i in MAX_BULLETS:
		if not alive[i]:
			continue

		# --- Behavior update ---
		match behavior[i]:
			Behavior.HOMING:
				if has_player and (now - fire_time[i]) < homing_duration[i]:
					var target_a := atan2(py - pos_y[i], px - pos_x[i])
					var turn := turn_rate[i] * (delta / (1.0 / 60.0))
					angle[i] = lerp_angle(angle[i], target_a, clampf(turn, 0.0, 1.0))
					var ms := speed[i] * global_speed_multiplier
					vel_x[i] = cos(angle[i]) * ms
					vel_y[i] = sin(angle[i]) * ms
			Behavior.CURVE:
				angle[i] += curve_rate[i] * delta
				var ms2 := speed[i] * global_speed_multiplier
				vel_x[i] = cos(angle[i]) * ms2
				vel_y[i] = sin(angle[i]) * ms2
			Behavior.WAVE:
				var elapsed := now - fire_time[i]
				var offset := sin(elapsed * wave_freq[i] + wave_phase[i]) * deg_to_rad(wave_amp[i])
				angle[i] = base_rotation[i] + offset
				var ms3 := speed[i] * global_speed_multiplier
				vel_x[i] = cos(angle[i]) * ms3
				vel_y[i] = sin(angle[i]) * ms3
			Behavior.BOUNCE:
				if bounce_count[i] > 0:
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
						bounce_count[i] -= 1
						angle[i] = atan2(vel_y[i], vel_x[i])
						base_rotation[i] = angle[i]

		pos_x[i] += vel_x[i] * delta
		pos_y[i] += vel_y[i] * delta

		# Bounds
		if pos_y[i] < -MARGIN or pos_y[i] > h + MARGIN \
				or pos_x[i] < -MARGIN or pos_x[i] > w + MARGIN:
			_kill(i)
			continue

		_sync_instance(i)

		# Collision (manual, cheap)
		if not has_player:
			continue
		var dx := pos_x[i] - px
		var dy := pos_y[i] - py
		var d2 := dx * dx + dy * dy
		var br := radius[i]
		var sum_hit := _hit_radius + br
		if d2 <= sum_hit * sum_hit:
			if not _invulnerable and not hit_this_frame:
				hit_this_frame = true
				player_hit.emit()
			_kill(i)
			continue

		var sum_graze := _graze_radius + br
		if not grazed[i] and d2 <= sum_graze * sum_graze:
			grazed[i] = 1
			bullet_grazed.emit(Vector2(pos_x[i], pos_y[i]))


func _on_viewport_resized() -> void:
	_viewport_size = get_viewport().get_visible_rect().size
