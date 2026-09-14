class_name AchievementToast
extends CanvasLayer
## Brief toast when an achievement unlocks (Phaser AchievementToast).

var _panel: PanelContainer
var _title: Label
var _desc: Label
var _queue: PackedStringArray = []
var _busy := false


func _ready() -> void:
	layer = 30
	_panel = PanelContainer.new()
	_panel.visible = false
	_panel.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_panel.offset_left = -180.0
	_panel.offset_right = 180.0
	_panel.offset_top = 48.0
	_panel.offset_bottom = 120.0
	add_child(_panel)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 4)
	_panel.add_child(v)
	var badge := Label.new()
	badge.text = LanguageManager.t("achievements.unlocked")
	badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	badge.add_theme_font_size_override("font_size", 12)
	badge.add_theme_color_override("font_color", Color(1.0, 0.85, 0.3))
	v.add_child(badge)
	_title = Label.new()
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("font_size", 18)
	_title.add_theme_color_override("font_color", Color(1, 1, 1))
	v.add_child(_title)
	_desc = Label.new()
	_desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_desc.add_theme_font_size_override("font_size", 12)
	_desc.add_theme_color_override("font_color", Color(0.75, 0.8, 0.85))
	_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	v.add_child(_desc)


func enqueue(id: String) -> void:
	_queue.append(id)
	if not _busy:
		_show_next()


func _show_next() -> void:
	if _queue.is_empty():
		_busy = false
		_panel.visible = false
		return
	_busy = true
	var id := _queue[0]
	_queue.remove_at(0)
	_title.text = LanguageManager.t("achievement.%s.title" % id)
	_desc.text = LanguageManager.t("achievement.%s.desc" % id)
	_panel.visible = true
	_panel.modulate.a = 0.0
	_panel.position.y = -20.0
	var tw := create_tween()
	tw.tween_property(_panel, "modulate:a", 1.0, 0.2)
	tw.parallel().tween_property(_panel, "position:y", 0.0, 0.25).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_interval(2.2)
	tw.tween_property(_panel, "modulate:a", 0.0, 0.3)
	tw.tween_callback(_show_next)
