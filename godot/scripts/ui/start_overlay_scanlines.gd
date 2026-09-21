extends Control
## Cyan scanline fill inside start overlay frame (Phaser GameCanvas).


func _draw() -> void:
	var stripe := 4.0
	var y := 0.0
	var col := Color(0.024, 0.71, 0.85, 0.1)
	while y < size.y:
		draw_rect(Rect2(0.0, y + stripe * 0.5, size.x, stripe * 0.5), col)
		y += stripe
