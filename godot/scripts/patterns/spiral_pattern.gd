class_name SpiralPattern
extends PatternBase

var current_angle: float = 0.0
var _pool: BulletPool
var _viewport: Vector2
var _intensity: float
var _tick: int = 0
var _tree: SceneTree


func _init() -> void:
	id = "SPIRAL"
	tier = "ADVANCED"


func spawn(pool: BulletPool, intensity: float, viewport: Vector2, _player: Node2D = null) -> void:
	_pool = pool
	_viewport = viewport
	_intensity = intensity
	_tick = 0
	_tree = Engine.get_main_loop() as SceneTree
	if _tree:
		_fire_burst()


func _fire_burst() -> void:
	if _pool == null or not is_instance_valid(_pool):
		return
	var ways := 3 + int(_intensity * 2.0)
	var speed := 200.0 + _intensity * 100.0
	var col := PatternBase.color_from_hex(0x00BFFF)
	var cx := _viewport.x * 0.5
	var cy := _viewport.y / 3.0
	current_angle += 12.0
	for w in ways:
		var a := current_angle + w * (360.0 / float(ways))
		_pool.fire(cx, cy, a, speed, col, BulletPool.Behavior.NORMAL, {"scale": 0.8})
	_tick += 1
	if _tick < 20 and _tree:
		_tree.create_timer(0.05).timeout.connect(_fire_burst, CONNECT_ONE_SHOT)
