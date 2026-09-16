class_name AchievementToast
extends CanvasLayer
## Brief toast when an achievement unlocks (Phaser AchievementToast).

var _panel: PanelContainer
var _shell: StyleBoxFlat
var _badge: Label
var _title: Label
var _queue: PackedStringArray = []
var _busy := false


func _lm() -> Node:
	## Resolve via path so -s tool scripts can compile this class_name without autoload idents.
	return get_tree().root.get_node("LanguageManager")


func _ready() -> void:
	layer = 30
	_panel = PanelContainer.new()
	_panel.name = "ToastPanel"
	_panel.visible = false
	_panel.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	_panel.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	_panel.offset_left = -360.0
	_panel.offset_right = -16.0
	_panel.offset_top = 16.0
	_panel.offset_bottom = 96.0
	_shell = StyleBoxFlat.new()
	_shell.bg_color = Color(0.07, 0.08, 0.11, 0.95)
	_shell.border_color = Color(0.92, 0.75, 0.08)
	_shell.border_width_left = 4
	_shell.border_width_top = 0
	_shell.border_width_right = 0
	_shell.border_width_bottom = 0
	_shell.set_corner_radius_all(6)
	_shell.content_margin_left = 14
	_shell.content_margin_right = 16
	_shell.content_margin_top = 12
	_shell.content_margin_bottom = 12
	_shell.shadow_color = Color(0.92, 0.7, 0.05, 0.3)
	_shell.shadow_size = 16
	_panel.add_theme_stylebox_override("panel", _shell)
	add_child(_panel)

	var row := HBoxContainer.new()
	row.name = "Row"
	row.add_theme_constant_override("separation", 14)
	_panel.add_child(row)

	var icon_wrap := PanelContainer.new()
	icon_wrap.name = "Icon"
	icon_wrap.custom_minimum_size = Vector2(40, 40)
	var icon_style := StyleBoxFlat.new()
	icon_style.bg_color = Color(0.92, 0.75, 0.08, 0.2)
	icon_style.set_corner_radius_all(20)
	icon_wrap.add_theme_stylebox_override("panel", icon_style)
	row.add_child(icon_wrap)
	var trophy := Label.new()
	trophy.name = "Trophy"
	trophy.text = "★"
	trophy.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	trophy.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	trophy.add_theme_font_size_override("font_size", 20)
	trophy.add_theme_color_override("font_color", Color(0.95, 0.78, 0.12))
	icon_wrap.add_child(trophy)

	var text_col := VBoxContainer.new()
	text_col.name = "Text"
	text_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	text_col.add_theme_constant_override("separation", 2)
	row.add_child(text_col)

	_badge = Label.new()
	_badge.name = "Badge"
	_badge.add_theme_font_size_override("font_size", 11)
	_badge.add_theme_color_override("font_color", Color(0.95, 0.78, 0.12))
	text_col.add_child(_badge)

	_title = Label.new()
	_title.name = "Title"
	_title.add_theme_font_size_override("font_size", 15)
	_title.add_theme_color_override("font_color", Color(1, 1, 1))
	_title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text_col.add_child(_title)

	_refresh_badge()


func _refresh_badge() -> void:
	if _badge:
		# Phaser AchievementToast uses achievementsMenu.unlocked → "UNLOCKED".
		_badge.text = str(_lm().call("t", "achievements.badge_unlocked"))


func enqueue(id: String) -> void:
	_queue.append(id)
	if not _busy:
		_show_next()


func show_for_test(id: String) -> void:
	## Tooling: force-show one toast without queue delay / tween.
	_queue.clear()
	_busy = true
	_refresh_badge()
	_title.text = str(_lm().call("t", "achievement.%s.title" % id))
	_panel.visible = true
	_panel.modulate.a = 1.0
	_panel.offset_left = -360.0
	_panel.offset_right = -16.0


func is_toast_visible() -> bool:
	return _panel != null and _panel.visible and _panel.modulate.a > 0.5


func get_badge_text() -> String:
	return _badge.text if _badge else ""


func get_title_text() -> String:
	return _title.text if _title else ""


func get_border_color() -> Color:
	return _shell.border_color if _shell else Color.WHITE


func get_left_border_width() -> int:
	return _shell.border_width_left if _shell else 0


func has_trophy_icon() -> bool:
	return _panel != null and _panel.find_child("Trophy", true, false) != null


func _show_next() -> void:
	if _queue.is_empty():
		_busy = false
		_panel.visible = false
		return
	_busy = true
	var id := _queue[0]
	_queue.remove_at(0)
	_refresh_badge()
	_title.text = str(_lm().call("t", "achievement.%s.title" % id))
	_panel.visible = true
	_panel.modulate.a = 0.0
	# Slide in from the right (Phaser translate-x).
	var shown_l := -360.0
	var shown_r := -16.0
	_panel.offset_left = shown_l + 90.0
	_panel.offset_right = shown_r + 90.0
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(_panel, "modulate:a", 1.0, 0.25)
	tw.parallel().tween_property(_panel, "offset_left", shown_l, 0.35).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(_panel, "offset_right", shown_r, 0.35).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tw.tween_interval(2.8)
	tw.tween_property(_panel, "modulate:a", 0.0, 0.35)
	tw.parallel().tween_property(_panel, "offset_left", shown_l + 70.0, 0.35)
	tw.parallel().tween_property(_panel, "offset_right", shown_r + 70.0, 0.35)
	tw.tween_callback(_show_next)
