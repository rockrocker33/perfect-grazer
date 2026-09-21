class_name ScreenShake
extends Node
## Lightweight view shake by offsetting the gameplay root (Phaser camera.shake).

var _host: Node2D
var _base := Vector2.ZERO
var _time_left := 0.0
var _duration := 0.0
var _mag := 0.0


func setup(host: Node2D) -> void:
	_host = host
	_base = host.position
	set_process(true)


func shake(duration: float = 0.35, magnitude: float = 10.0) -> void:
	if _host == null:
		return
	_base = _host.position if _time_left <= 0.0 else _base
	_duration = maxf(0.01, duration)
	_time_left = _duration
	_mag = magnitude


func _process(delta: float) -> void:
	if _host == null or not is_instance_valid(_host):
		return
	if _time_left <= 0.0:
		_host.position = _base
		return
	_time_left = maxf(0.0, _time_left - delta)
	var t := _time_left / _duration
	var m := _mag * t
	_host.position = _base + Vector2(randf_range(-m, m), randf_range(-m, m))
