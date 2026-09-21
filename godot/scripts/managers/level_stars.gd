class_name LevelStars
extends RefCounted
## Survival-time star thresholds (Phaser LevelConfigStore defaults, ms → sec).

const BRONZE_SEC := 30.0
const SILVER_SEC := 60.0
const GOLD_SEC := 90.0


static func count_for_survival(survival_sec: float, thresholds: Dictionary = {}) -> int:
	var bronze := float(thresholds.get("bronze", BRONZE_SEC))
	var silver := float(thresholds.get("silver", SILVER_SEC))
	var gold := float(thresholds.get("gold", GOLD_SEC))
	if survival_sec >= gold:
		return 3
	if survival_sec >= silver:
		return 2
	if survival_sec >= bronze:
		return 1
	return 0


static func glyphs(n: int) -> String:
	n = clampi(n, 0, 3)
	var s := ""
	for _i in n:
		s += "★"
	for _j in (3 - n):
		s += "☆"
	return s
