class_name BossTarget
extends Node2D
## Screen-top boss hit target. Plasma clears feed damage here.

signal damaged(amount: float, source: StringName)
signal defeated

@export var max_hp: float = 10000.0
var hp: float = 10000.0
var _core: Polygon2D
var _ring: Line2D
var _flash_t := 0.0


func _ready() -> void:
	hp = max_hp
	_build()
	_place()
	get_viewport().size_changed.connect(_place)


func _build() -> void:
	_ring = Line2D.new()
	_ring.width = 3.0
	_ring.default_color = Color(1, 0.35, 0.55, 0.85)
	_ring.closed = true
	var pts := PackedVector2Array()
	for i in 16:
		var a := TAU * float(i) / 16.0
		pts.append(Vector2(cos(a), sin(a)) * 28.0)
	_ring.points = pts
	add_child(_ring)
	_core = Polygon2D.new()
	_core.color = Color(1, 0.15, 0.35, 0.95)
	_core.polygon = PackedVector2Array([
		Vector2(0, -14), Vector2(14, 0), Vector2(0, 14), Vector2(-14, 0)
	])
	add_child(_core)
	z_index = 5


func _place() -> void:
	var vp := get_viewport().get_visible_rect().size
	global_position = Vector2(vp.x * 0.5, 72.0)


func reset_hp(amount: float = -1.0) -> void:
	if amount > 0.0:
		max_hp = amount
	hp = max_hp
	modulate = Color.WHITE


func apply_damage(amount: float, source: StringName = &"PLASMA") -> void:
	if hp <= 0.0:
		return
	hp = maxf(0.0, hp - amount)
	_flash_t = 0.18
	damaged.emit(amount, source)
	if hp <= 0.0:
		defeated.emit()


func get_hp_ratio() -> float:
	return 0.0 if max_hp <= 0.0 else hp / max_hp


func _process(delta: float) -> void:
	if _flash_t > 0.0:
		_flash_t -= delta
		modulate = Color(1.5, 1.5, 1.5) if fmod(_flash_t * 30.0, 2.0) < 1.0 else Color.WHITE
	else:
		modulate = Color.WHITE
	_ring.rotation += delta * 0.8
