class_name OverloadBuster
extends Node2D
## Overload Buster (Phaser Discharge): shockwave absorb → mega laser to boss.

signal finished
signal tick(score: float, damage: float)

const DURATION := 2.5
const BASE_SCORE := 50000.0

var _active := false
var _t := 0.0
var _score_left := 0.0
var _dmg_left := 0.0
var _player: Node2D
var _boss: Node2D
var _laser: Line2D
var _glow: Line2D
var _ring: Line2D
var _core: Polygon2D


func _ready() -> void:
	_laser = Line2D.new()
	_laser.width = 18.0
	_laser.default_color = Color(1.0, 0.15, 0.1, 0.95)
	_laser.visible = false
	_laser.z_index = 40
	add_child(_laser)
	_glow = Line2D.new()
	_glow.width = 42.0
	_glow.default_color = Color(1.0, 0.4, 0.1, 0.35)
	_glow.visible = false
	_glow.z_index = 39
	add_child(_glow)
	_ring = Line2D.new()
	_ring.width = 10.0
	_ring.default_color = Color(0.0, 0.0, 0.0, 0.9)
	_ring.visible = false
	_ring.z_index = 38
	add_child(_ring)
	_core = Polygon2D.new()
	_core.color = Color(1, 1, 1, 0.9)
	_core.polygon = PackedVector2Array([
		Vector2(0, -10), Vector2(10, 0), Vector2(0, 10), Vector2(-10, 0)
	])
	_core.visible = false
	_core.z_index = 41
	add_child(_core)


func is_active() -> bool:
	return _active


func stop() -> void:
	## Hard-cancel without emitting finished (tests / scene teardown).
	if not _active:
		return
	_active = false
	_t = 0.0
	_score_left = 0.0
	_dmg_left = 0.0
	_laser.visible = false
	_glow.visible = false
	_ring.visible = false
	_core.visible = false


func get_progress() -> float:
	if not _active:
		return 0.0
	return clampf(_t / DURATION, 0.0, 1.0)


func start(player: Node2D, boss: Node2D, absorbed: int, graze_score: float) -> void:
	if _active or player == null or boss == null:
		return
	_player = player
	_boss = boss
	_active = true
	_t = 0.0
	_score_left = BASE_SCORE + float(absorbed) * graze_score
	_dmg_left = 800.0 + float(absorbed) * 15.0
	_ring.visible = true
	_laser.visible = true
	_glow.visible = true
	_core.visible = true
	_update_beam(0.0)


func _update_beam(pulse: float) -> void:
	if not is_instance_valid(_player) or not is_instance_valid(_boss):
		return
	var a: Vector2 = _player.global_position
	var b: Vector2 = _boss.global_position
	_laser.points = PackedVector2Array([a, b])
	_glow.points = PackedVector2Array([a, b])
	_laser.width = 14.0 + pulse * 10.0
	_glow.width = 36.0 + pulse * 16.0
	_core.global_position = b
	_core.scale = Vector2.ONE * (1.2 + pulse * 0.8)
	# Expanding black shock ring at player during first 0.35s.
	var rr := 40.0 + minf(1.0, _t / 0.35) * 520.0
	var pts := PackedVector2Array()
	for i in 24:
		var ang := TAU * float(i) / 24.0
		pts.append(a + Vector2(cos(ang), sin(ang)) * rr)
	pts.append(pts[0])
	_ring.points = pts
	_ring.default_color.a = maxf(0.0, 1.0 - _t / 0.45)


func _process(delta: float) -> void:
	if not _active or GameState.is_paused:
		return
	_t += delta
	var pulse := 0.5 + 0.5 * sin(_t * 18.0)
	_update_beam(pulse)
	var u := clampf(delta / DURATION, 0.0, 1.0)
	var sc := _score_left * u
	var dg := _dmg_left * u
	_score_left = maxf(0.0, _score_left - sc)
	_dmg_left = maxf(0.0, _dmg_left - dg)
	if sc > 0.0 or dg > 0.0:
		tick.emit(sc, dg)
	if _t >= DURATION:
		_active = false
		_laser.visible = false
		_glow.visible = false
		_ring.visible = false
		_core.visible = false
		# Flush leftovers.
		if _score_left > 0.0 or _dmg_left > 0.0:
			tick.emit(_score_left, _dmg_left)
			_score_left = 0.0
			_dmg_left = 0.0
		finished.emit()
