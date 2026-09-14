extends Node2D
## Main gameplay loop: music spectrum -> patterns, graze/heat, skills.

@onready var player: Player = $Player
@onready var bullet_pool: BulletPool = $BulletPool
@onready var hud: CanvasLayer = $HUD
@onready var pause_layer: CanvasLayer = $PauseLayer
@onready var game_over_layer: CanvasLayer = $GameOverLayer

var heat: HeatManager
var director: DifficultyDirector
var starfield: Starfield

var _survival := 0.0
var _intensity := 0.25
var _game_over := false
var _safety := 2.0
var _survival_score_t := 0.0
var _plasma_cd := 0.0
var _flash_cd := 0.0
var _freeze_cd := 0.0
var _flash_left := 0.0
var _freeze_left := 0.0


func _ready() -> void:
	GameState.reset_run()
	heat = HeatManager.new()
	heat.reset()
	director = DifficultyDirector.new()
	starfield = Starfield.new()
	add_child(starfield)
	move_child(starfield, 0)

	var vp := get_viewport().get_visible_rect().size
	player.global_position = Vector2(vp.x * 0.5, vp.y * 0.78)
	bullet_pool.bind_player(player, player.hit_radius, player.graze_radius)
	bullet_pool.player_hit.connect(_on_hit)
	bullet_pool.bullet_grazed.connect(_on_graze)
	heat.level_clear_reached.connect(_on_clear)

	pause_layer.visible = false
	game_over_layer.visible = false
	bullet_pool.set_invulnerable(true)

	if not MusicController.audio_event.is_connected(_on_audio):
		MusicController.audio_event.connect(_on_audio)
	if MusicController.current_track_id == "":
		MusicController.play_track("neon_space")
	elif not MusicController.is_playing:
		MusicController.play_track(MusicController.current_track_id)

	_refresh_labels()
	LanguageManager.language_changed.connect(func(_l): _refresh_labels())
	GameState.score_changed.connect(_on_score_ui)
	GameState.heat_changed.connect(_on_heat_ui)
	GameState.multipliers_changed.connect(_on_mult_ui)


func _process(delta: float) -> void:
	if _game_over or GameState.is_paused:
		return
	_survival += delta
	heat.update(delta)
	player.set_overload_visuals(heat.is_overload())
	starfield.set_speed_boost(1.0 + heat.heat / 500.0)
	_intensity = clampf(0.25 + _survival / 90.0 + heat.heat / 2000.0, 0.25, 1.6)

	_plasma_cd = maxf(0.0, _plasma_cd - delta)
	_flash_cd = maxf(0.0, _flash_cd - delta)
	_freeze_cd = maxf(0.0, _freeze_cd - delta)

	if _flash_left > 0.0:
		_flash_left -= delta
		if _flash_left <= 0.0 and _safety <= 0.0:
			bullet_pool.set_invulnerable(false)
	if _freeze_left > 0.0:
		_freeze_left -= delta
		if _freeze_left <= 0.0:
			bullet_pool.freeze_all(false)

	if _safety > 0.0:
		_safety -= delta
		if _safety <= 0.0 and _flash_left <= 0.0:
			bullet_pool.set_invulnerable(false)

	_survival_score_t += delta
	if _survival_score_t >= 0.25:
		_survival_score_t = 0.0
		heat.add_score(1.0, &"SURVIVAL")

	_update_skill_hud()


func _on_audio(kind: StringName, intensity: float) -> void:
	if _game_over or GameState.is_paused:
		return
	var vp := get_viewport().get_visible_rect().size
	director.handle_event(kind, maxf(intensity, _intensity), _survival, bullet_pool, vp, get_tree())
	($HUD/Root/EventLabel as Label).text = "%s  %.2f" % [String(kind), intensity]


func _on_graze(pos: Vector2) -> void:
	heat.add_heat(StatsHelper.get_graze_heat())
	heat.add_score(StatsHelper.get_graze_score(), &"GRAZE")
	_spark(pos)


func _spark(pos: Vector2) -> void:
	var s := Polygon2D.new()
	s.color = Color(1, 1, 0.35, 0.9)
	s.polygon = PackedVector2Array([Vector2(0, -4), Vector2(3, 0), Vector2(0, 4), Vector2(-3, 0)])
	s.global_position = pos
	s.z_index = 30
	add_child(s)
	var tw := create_tween()
	tw.tween_property(s, "modulate:a", 0.0, 0.22)
	tw.parallel().tween_property(s, "scale", Vector2(2.4, 2.4), 0.22)
	tw.tween_callback(s.queue_free)


func _on_hit() -> void:
	if _game_over or _safety > 0.0 or _flash_left > 0.0:
		return
	_game_over = true
	player.kill()
	bullet_pool.clear_all()
	MusicController.pause_music(true)
	game_over_layer.visible = true
	($GameOverLayer/Panel/VBox/Title as Label).text = LanguageManager.t("game.over")
	SaveManager.currency["score"] = int(SaveManager.currency.get("score", 0)) + int(heat.score)
	SaveManager.currency["blue"] = int(SaveManager.currency.get("blue", 0)) + int(heat.score / 100.0)
	SaveManager.save()


func _on_clear() -> void:
	bullet_pool.clear_in_radius(player.global_position, 300.0)
	bullet_pool.set_invulnerable(true)
	_safety = 1.5


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("pause") and not _game_over:
		GameState.is_paused = not GameState.is_paused
		pause_layer.visible = GameState.is_paused
		MusicController.pause_music(GameState.is_paused)
		return
	if _game_over or GameState.is_paused:
		return
	if event.is_action_pressed("skill_plasma") and _plasma_cd <= 0.0:
		_cast_plasma()
	elif event.is_action_pressed("skill_flash") and _flash_cd <= 0.0:
		_cast_flash()
	elif event.is_action_pressed("skill_freeze") and _freeze_cd <= 0.0:
		_cast_freeze()


func _cast_plasma() -> void:
	_plasma_cd = 3.0
	var cleared := bullet_pool.clear_in_radius(player.global_position, 220.0)
	heat.add_score(float(cleared.size()) * 2.0, &"PLASMA")
	for p in cleared:
		_spark(p)


func _cast_flash() -> void:
	_flash_cd = 5.0
	_flash_left = 1.2
	bullet_pool.set_invulnerable(true)


func _cast_freeze() -> void:
	_freeze_cd = 8.0
	_freeze_left = 2.0
	bullet_pool.freeze_all(true)


func _update_skill_hud() -> void:
	($HUD/Root/Skills as Label).text = "J Plasma %.1f | K Flash %.1f | L Freeze %.1f | Bullets %d" % [
		_plasma_cd, _flash_cd, _freeze_cd, bullet_pool.get_active_count()
	]


func _on_score_ui(score: int, _s: int, graze: int) -> void:
	($HUD/Root/ScoreValue as Label).text = "%d   G %d" % [score, graze]


func _on_heat_ui(h: float) -> void:
	($HUD/Root/HeatBar as ProgressBar).value = h
	($HUD/Root/HeatValue as Label).text = str(int(h))
	($HUD/Root/HeatBar as ProgressBar).modulate = Color(1, 0.25, 0.15) if h >= 900.0 else Color(1, 1, 0.45)


func _on_mult_ui(total: float, _h: float, _o: float) -> void:
	($HUD/Root/MultValue as Label).text = "x%.1f" % total


func _refresh_labels() -> void:
	($HUD/Root/ScoreLabel as Label).text = LanguageManager.t("hud.score")
	($HUD/Root/HeatLabel as Label).text = LanguageManager.t("hud.heat")
	($PauseLayer/Panel/VBox/Title as Label).text = LanguageManager.t("game.paused")
	($PauseLayer/Panel/VBox/ResumeBtn as Button).text = LanguageManager.t("menu.back")
	($PauseLayer/Panel/VBox/MenuBtn as Button).text = LanguageManager.t("game.menu")
	($GameOverLayer/Panel/VBox/RetryBtn as Button).text = LanguageManager.t("game.retry")
	($GameOverLayer/Panel/VBox/MenuBtn as Button).text = LanguageManager.t("game.menu")


func _on_resume() -> void:
	GameState.is_paused = false
	pause_layer.visible = false
	MusicController.pause_music(false)


func _on_menu() -> void:
	GameState.is_paused = false
	MusicController.stop()
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")


func _on_retry() -> void:
	MusicController.pause_music(false)
	get_tree().reload_current_scene()
