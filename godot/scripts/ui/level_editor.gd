extends Control
## Per-track LevelConfig editor (clear score / schedule / stages / endless ramp).

@onready var _title: Label = $Panel/VBox/Title
@onready var _track_option: OptionButton = $Panel/VBox/TrackRow/TrackOption
@onready var _clear_spin: SpinBox = $Panel/VBox/ClearRow/ClearSpin
@onready var _bronze: SpinBox = $Panel/VBox/StarsRow/Bronze
@onready var _silver: SpinBox = $Panel/VBox/StarsRow/Silver
@onready var _gold: SpinBox = $Panel/VBox/StarsRow/Gold
@onready var _schedule: ItemList = $Panel/VBox/ScheduleList
@onready var _rate_spin: SpinBox = $Panel/VBox/ScheduleEdit/RateSpin
@onready var _rate_apply: Button = $Panel/VBox/ScheduleEdit/RateApply
@onready var _stages: ItemList = $Panel/VBox/StagesList
@onready var _stage_time: SpinBox = $Panel/VBox/StageEdit/StageTime
@onready var _stage_cap: SpinBox = $Panel/VBox/StageEdit/StageCap
@onready var _stage_apply: Button = $Panel/VBox/StageEdit/StageApply
@onready var _ramp_start: SpinBox = $Panel/VBox/RampRow/RampStart
@onready var _ramp_rate: SpinBox = $Panel/VBox/RampRow/RampRate
@onready var _status: Label = $Panel/VBox/Status
@onready var _btn_save: Button = $Panel/VBox/Buttons/SaveBtn
@onready var _btn_reset: Button = $Panel/VBox/Buttons/ResetBtn
@onready var _btn_back: Button = $Panel/VBox/Buttons/BackBtn

var _tracks: Array = []
var _current_id: String = ""
var _cfg: Dictionary = {}
var _sched_keys: Array = []


func _ready() -> void:
	_localize()
	_btn_save.pressed.connect(_on_save)
	_btn_reset.pressed.connect(_on_reset)
	_btn_back.pressed.connect(_on_back)
	_rate_apply.pressed.connect(_on_rate_apply)
	_stage_apply.pressed.connect(_on_stage_apply)
	_track_option.item_selected.connect(_on_track_selected)
	_schedule.item_selected.connect(_on_schedule_selected)
	_stages.item_selected.connect(_on_stage_selected)
	for b in [_btn_save, _btn_reset, _btn_back, _rate_apply, _stage_apply]:
		b.mouse_entered.connect(func(): SfxManager.play_ui_hover())
	_reload_tracks()


func _localize() -> void:
	_title.text = str(LanguageManager.t("editor.title"))
	$Panel/VBox/TrackRow/TrackLabel.text = str(LanguageManager.t("editor.track"))
	$Panel/VBox/ClearRow/ClearLabel.text = str(LanguageManager.t("editor.clear_score"))
	$Panel/VBox/StarsRow/StarsLabel.text = str(LanguageManager.t("editor.stars"))
	$Panel/VBox/ScheduleLabel.text = str(LanguageManager.t("editor.schedule"))
	$Panel/VBox/ScheduleEdit/RateLabel.text = str(LanguageManager.t("editor.rate"))
	_rate_apply.text = str(LanguageManager.t("editor.apply"))
	$Panel/VBox/StagesLabel.text = str(LanguageManager.t("editor.stages"))
	$Panel/VBox/StageEdit/StageTimeLabel.text = str(LanguageManager.t("editor.stage_time"))
	$Panel/VBox/StageEdit/StageCapLabel.text = str(LanguageManager.t("editor.stage_cap"))
	_stage_apply.text = str(LanguageManager.t("editor.apply"))
	$Panel/VBox/RampRow/RampLabel.text = str(LanguageManager.t("editor.endless"))
	_btn_save.text = str(LanguageManager.t("editor.save"))
	_btn_reset.text = str(LanguageManager.t("editor.reset"))
	_btn_back.text = str(LanguageManager.t("menu.back"))


func _reload_tracks() -> void:
	_tracks.clear()
	_track_option.clear()
	var music := get_node_or_null("/root/MusicController")
	if music == null:
		_status.text = "MusicController missing"
		return
	var list: Array = music.call("get_tracks")
	for t in list:
		if typeof(t) != TYPE_DICTIONARY:
			continue
		_tracks.append(t)
		_track_option.add_item("%s [%s]" % [str(t.get("title", "?")), str(t.get("id", ""))])
	if _tracks.is_empty():
		_status.text = str(LanguageManager.t("editor.no_tracks"))
		return
	_track_option.select(0)
	_on_track_selected(0)


func _on_track_selected(idx: int) -> void:
	if idx < 0 or idx >= _tracks.size():
		return
	var t: Dictionary = _tracks[idx]
	_current_id = str(t.get("id", ""))
	var save := get_node_or_null("/root/SaveManager")
	if save:
		_cfg = save.call("get_merged_level_config", _current_id)
	else:
		_cfg = LevelConfig.defaults()
	_populate_fields()
	_status.text = ""


func _populate_fields() -> void:
	_clear_spin.value = float(_cfg.get("clear_score", 3000))
	var stars: Dictionary = _cfg.get("star_thresholds", {})
	_bronze.value = float(stars.get("bronze", 30.0))
	_silver.value = float(stars.get("silver", 60.0))
	_gold.value = float(stars.get("gold", 90.0))
	_ramp_start.value = float(_cfg.get("endless_ramp_start", 40.0))
	_ramp_rate.value = float(_cfg.get("endless_ramp_rate", 1.0))
	_refresh_schedule_list()
	_refresh_stages_list()


func _refresh_schedule_list() -> void:
	_schedule.clear()
	_sched_keys.clear()
	var sched: Dictionary = _cfg.get("pattern_schedule", {})
	var keys: Array = sched.keys()
	keys.sort()
	for k in keys:
		_sched_keys.append(str(k))
		_schedule.add_item("%s  →  %s" % [str(k), str(sched[k])])


func _refresh_stages_list() -> void:
	_stages.clear()
	var stages: Array = _cfg.get("difficulty_stages", [])
	for s in stages:
		if typeof(s) != TYPE_DICTIONARY:
			continue
		_stages.add_item("t=%s  cap=%s" % [str(s.get("time", 0)), str(s.get("rate_cap", 1))])


func _on_schedule_selected(idx: int) -> void:
	if idx < 0 or idx >= _sched_keys.size():
		return
	var key := str(_sched_keys[idx])
	var sched: Dictionary = _cfg.get("pattern_schedule", {})
	_rate_spin.value = float(sched.get(key, 0.0))


func _on_rate_apply() -> void:
	var idx := _schedule.get_selected_items()
	if idx.is_empty():
		return
	var i: int = idx[0]
	if i < 0 or i >= _sched_keys.size():
		return
	var key := str(_sched_keys[i])
	var sched: Dictionary = _cfg.get("pattern_schedule", {}).duplicate(true)
	sched[key] = float(_rate_spin.value)
	_cfg["pattern_schedule"] = sched
	_refresh_schedule_list()
	_schedule.select(i)
	SfxManager.play_ui_click()


func _on_stage_selected(idx: int) -> void:
	var stages: Array = _cfg.get("difficulty_stages", [])
	if idx < 0 or idx >= stages.size():
		return
	var s: Dictionary = stages[idx]
	_stage_time.value = float(s.get("time", 0))
	_stage_cap.value = float(s.get("rate_cap", 1))


func _on_stage_apply() -> void:
	var idx := _stages.get_selected_items()
	if idx.is_empty():
		return
	var i: int = idx[0]
	var stages: Array = _cfg.get("difficulty_stages", []).duplicate(true)
	if i < 0 or i >= stages.size():
		return
	stages[i] = {"time": float(_stage_time.value), "rate_cap": int(_stage_cap.value)}
	_cfg["difficulty_stages"] = stages
	_refresh_stages_list()
	_stages.select(i)
	SfxManager.play_ui_click()


func _collect_cfg() -> Dictionary:
	var out := _cfg.duplicate(true)
	out["clear_score"] = int(_clear_spin.value)
	out["star_thresholds"] = {
		"bronze": float(_bronze.value),
		"silver": float(_silver.value),
		"gold": float(_gold.value),
	}
	out["endless_ramp_start"] = float(_ramp_start.value)
	out["endless_ramp_rate"] = float(_ramp_rate.value)
	return out


func _on_save() -> void:
	if _current_id == "":
		return
	var save := get_node_or_null("/root/SaveManager")
	if save == null:
		return
	save.call("set_level_config", _current_id, _collect_cfg())
	_status.text = str(LanguageManager.t("editor.saved"))
	SfxManager.play_power_up()


func _on_reset() -> void:
	if _current_id == "":
		return
	var save := get_node_or_null("/root/SaveManager")
	if save and save.has_method("clear_level_config"):
		save.call("clear_level_config", _current_id)
	_cfg = LevelConfig.defaults()
	_populate_fields()
	_status.text = str(LanguageManager.t("editor.reset_done"))
	SfxManager.play_ui_click()


func _on_back() -> void:
	SfxManager.play_ui_click()
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")


func apply_clear_score_for_test(score: int) -> void:
	_clear_spin.step = 1.0
	_clear_spin.value = float(score)
	_cfg["clear_score"] = int(score)


func save_for_test() -> void:
	_on_save()


func current_track_id() -> String:
	return _current_id
