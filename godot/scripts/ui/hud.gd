extends CanvasLayer
## Binds HUD labels to GameState signals.

@onready var score_value: Label = $Root/ScoreValue
@onready var heat_bar: ProgressBar = $Root/HeatBar
@onready var heat_value: Label = $Root/HeatValue
@onready var mult_value: Label = $Root/MultValue
@onready var bullet_count: Label = $Root/BulletCount

var _pool: BulletPool


func _ready() -> void:
	GameState.score_changed.connect(_on_score)
	GameState.heat_changed.connect(_on_heat)
	GameState.multipliers_changed.connect(_on_mult)
	var game := get_parent()
	if game and game.has_node("BulletPool"):
		_pool = game.get_node("BulletPool")


func _process(_delta: float) -> void:
	if _pool:
		bullet_count.text = "BULLETS %d" % _pool.get_active_count()


func _on_score(score: int, _survival: int, graze: int) -> void:
	score_value.text = "%d  |  G %d" % [score, graze]


func _on_heat(heat: float) -> void:
	heat_bar.value = heat
	heat_value.text = str(int(heat))
	if heat >= 900.0:
		heat_bar.modulate = Color(1.0, 0.2, 0.1)
	else:
		heat_bar.modulate = Color(1, 1, 0.4)


func _on_mult(total: float, _h: float, _o: float, _i: float) -> void:
	mult_value.text = "x%.1f" % total
