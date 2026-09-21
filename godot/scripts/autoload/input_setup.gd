extends Node
## Registers gamepad bindings (Phaser automatic pad support) and applies display prefs.


func _ready() -> void:
	_ensure_actions()
	_bind_gamepad()
	SaveManager.apply_fullscreen()


func _ensure_actions() -> void:
	for action in [
		"move_up", "move_down", "move_left", "move_right",
		"pause", "confirm", "ui_cancel",
		"skill_plasma", "skill_flash", "skill_freeze", "skill_buster",
		"gear_up", "gear_down",
	]:
		if not InputMap.has_action(action):
			InputMap.add_action(action, 0.2)


func _bind_gamepad() -> void:
	## Stick + D-pad movement.
	_add_axis("move_left", JOY_AXIS_LEFT_X, -1.0)
	_add_axis("move_right", JOY_AXIS_LEFT_X, 1.0)
	_add_axis("move_up", JOY_AXIS_LEFT_Y, -1.0)
	_add_axis("move_down", JOY_AXIS_LEFT_Y, 1.0)
	_add_button("move_up", JOY_BUTTON_DPAD_UP)
	_add_button("move_down", JOY_BUTTON_DPAD_DOWN)
	_add_button("move_left", JOY_BUTTON_DPAD_LEFT)
	_add_button("move_right", JOY_BUTTON_DPAD_RIGHT)
	## Face / shoulder (skills + gear) — Phaser L1/R1 gear; map skills to face buttons.
	_add_button("confirm", JOY_BUTTON_A)
	_add_button("ui_cancel", JOY_BUTTON_B)
	_add_button("pause", JOY_BUTTON_START)
	_add_button("pause", JOY_BUTTON_B)
	_add_button("skill_plasma", JOY_BUTTON_X)
	_add_button("skill_flash", JOY_BUTTON_Y)
	_add_button("skill_freeze", JOY_BUTTON_BACK)
	_add_button("skill_buster", JOY_BUTTON_RIGHT_STICK)
	_add_button("gear_down", JOY_BUTTON_LEFT_SHOULDER)
	_add_button("gear_up", JOY_BUTTON_RIGHT_SHOULDER)


func _add_button(action: String, button: int) -> void:
	var ev := InputEventJoypadButton.new()
	ev.button_index = button as JoyButton
	ev.pressed = true
	if not _has_equivalent(action, ev):
		InputMap.action_add_event(action, ev)


func _add_axis(action: String, axis: int, axis_value: float) -> void:
	var ev := InputEventJoypadMotion.new()
	ev.axis = axis as JoyAxis
	ev.axis_value = axis_value
	if not _has_equivalent(action, ev):
		InputMap.action_add_event(action, ev)


func _has_equivalent(action: String, candidate: InputEvent) -> bool:
	for existing in InputMap.action_get_events(action):
		if existing is InputEventJoypadButton and candidate is InputEventJoypadButton:
			if (existing as InputEventJoypadButton).button_index == (candidate as InputEventJoypadButton).button_index:
				return true
		elif existing is InputEventJoypadMotion and candidate is InputEventJoypadMotion:
			var a := existing as InputEventJoypadMotion
			var b := candidate as InputEventJoypadMotion
			if a.axis == b.axis and signf(a.axis_value) == signf(b.axis_value):
				return true
	return false


func action_has_joypad(action: String) -> bool:
	if not InputMap.has_action(action):
		return false
	for ev in InputMap.action_get_events(action):
		if ev is InputEventJoypadButton or ev is InputEventJoypadMotion:
			return true
	return false
