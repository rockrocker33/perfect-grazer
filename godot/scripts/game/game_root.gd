extends Node2D
## Main gameplay loop — graze, heat, patterned bullet hell.

const StarfieldScript := preload("res://scripts/entities/starfield.gd")

@onready var player: Player = $Player
@onready var bullet_pool: BulletPool = $BulletPool
@onready var hud: CanvasLayer = $HUD
@onready var pause_layer: CanvasLayer = $PauseLayer
@onready var game_over_layer: CanvasLayer = $GameOverLayer

var heat: HeatManager
var difficulty: DifficultyManager
var starfield: Node2D

var _survival_time: float = 0.0
var _spawn_timer: float = 0.0
var _survival_score_timer: float = 0.0
var _intensity: float = 0.2
var _game_over: bool = false
var _safety_timer: float = 2.0
var _event_cycle: int = 0


func _ready() -> void:
	GameState.reset_run()
	heat = HeatManager.new()
	difficulty = DifficultyManager.new()

	starfield = StarfieldScript.new()
	add_child(starfield)
	move_child(starfield, 0)

	var vp := get_viewport().get_visible_rect().size
	player.global_position = Vector2(vp.x * 0.5, vp.y * 0.75)
	bullet_pool.bind_player(player, player.hit_radius, player.graze_radius)
	bullet_pool.player_hit.connect(_on_player_hit)
	bullet_pool.bullet_grazed.connect(_on_graze)
	heat.level_clear_reached.connect(_on_level_clear)

	pause_layer.visible = false
	game_over_layer.visible = false
	bullet_pool.set_invulnerable(true)

	_refresh_hud_labels()
	LanguageManager.language_changed.connect(func(_l): _refresh_hud_labels())


func _process(delta: float) -> void:
	if _game_over:
		return
	if GameState.is_paused:
		return

	_survival_time += delta
	heat.update(delta)
	player.set_overload_visuals(heat.is_overload())
	if starfield and starfield.has_method("set_speed_boost"):
		starfield.call("set_speed_boost", 1.0 + heat.heat / 500.0)
	_intensity = clampf(0.2 + _survival_time / 90.0 + heat.heat / 2000.0, 0.2, 1.5)

	if _safety_timer > 0.0:
		_safety_timer -= delta
		if _safety_timer <= 0.0:
			bullet_pool.set_invulnerable(false)

	_survival_score_timer += delta
	if _survival_score_timer >= 0.25:
		_survival_score_timer = 0.0
		heat.add_score(1.0, &"SURVIVAL")

	# Procedural "audio event" scheduler (music analysis comes later)
	_spawn_timer += delta
	var interval := maxf(0.35, 1.1 - _intensity * 0.5)
	if _spawn_timer >= interval:
		_spawn_timer = 0.0
		_fire_event()


func _fire_event() -> void:
	var types := ["KICK", "HAT", "PAD", "SNARE", "HAT", "KICK"]
	var t: String = types[_event_cycle % types.size()]
	_event_cycle += 1
	var vp := get_viewport().get_visible_rect().size
	difficulty.handle_event(t, _intensity, _survival_time, bullet_pool, vp, player)


func _on_graze(pos: Vector2) -> void:
	heat.add_heat(8.0)
	heat.add_score(10.0, &"GRAZE")
	_spawn_graze_spark(pos)


func _spawn_graze_spark(pos: Vector2) -> void:
	var spark := Polygon2D.new()
	spark.color = Color(1, 1, 0.4, 0.9)
	spark.polygon = PackedVector2Array([
		Vector2(0, -4), Vector2(3, 0), Vector2(0, 4), Vector2(-3, 0)
	])
	spark.global_position = pos
	spark.z_index = 20
	add_child(spark)
	var tw := create_tween()
	tw.tween_property(spark, "modulate:a", 0.0, 0.25)
	tw.parallel().tween_property(spark, "scale", Vector2(2.5, 2.5), 0.25)
	tw.tween_callback(spark.queue_free)


func _on_player_hit() -> void:
	if _game_over or _safety_timer > 0.0:
		return
	_game_over = true
	player.kill()
	bullet_pool.clear_all()
	game_over_layer.visible = true
	($GameOverLayer/Panel/VBox/Title as Label).text = LanguageManager.t("game.over")


func _on_level_clear() -> void:
	# Soft clear: wipe nearby bullets and grant brief invuln
	bullet_pool.clear_in_radius(player.global_position, 280.0)
	bullet_pool.set_invulnerable(true)
	_safety_timer = 1.5


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("pause") and not _game_over:
		GameState.is_paused = not GameState.is_paused
		pause_layer.visible = GameState.is_paused


func _refresh_hud_labels() -> void:
	($HUD/Root/ScoreLabel as Label).text = LanguageManager.t("hud.score")
	($HUD/Root/HeatLabel as Label).text = LanguageManager.t("hud.heat")
	($PauseLayer/Panel/VBox/Title as Label).text = LanguageManager.t("game.paused")
	($PauseLayer/Panel/VBox/ResumeBtn as Button).text = LanguageManager.t("menu.back")
	($PauseLayer/Panel/VBox/MenuBtn as Button).text = LanguageManager.t("game.menu")
	($GameOverLayer/Panel/VBox/RetryBtn as Button).text = LanguageManager.t("game.retry")
	($GameOverLayer/Panel/VBox/MenuBtn as Button).text = LanguageManager.t("game.menu")


func _on_resume_pressed() -> void:
	GameState.is_paused = false
	pause_layer.visible = false


func _on_menu_pressed() -> void:
	GameState.is_paused = false
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")


func _on_retry_pressed() -> void:
	get_tree().reload_current_scene()
