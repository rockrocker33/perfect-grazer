class_name PatternBase
extends RefCounted
## Base interface for bullet patterns.

var id: String = "BASE"
var tier: String = "BASIC"


func spawn(_pool: BulletPool, _intensity: float, _viewport: Vector2, _player: Node2D = null) -> void:
	pass


static func color_from_hex(hex: int) -> Color:
	var r := ((hex >> 16) & 0xFF) / 255.0
	var g := ((hex >> 8) & 0xFF) / 255.0
	var b := (hex & 0xFF) / 255.0
	return Color(r, g, b)
