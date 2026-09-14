class_name LevelStars
extends RefCounted
## Survival-time star thresholds (Phaser LevelConfigStore defaults, ms → sec).

const BRONZE_SEC := 30.0
const SILVER_SEC := 60.0
const GOLD_SEC := 90.0


static func count_for_survival(survival_sec: float) -> int:
	if survival_sec >= GOLD_SEC:
		return 3
	if survival_sec >= SILVER_SEC:
		return 2
	if survival_sec >= BRONZE_SEC:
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
