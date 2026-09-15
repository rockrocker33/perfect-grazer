class_name StarMapCatalog
extends RefCounted
## Compact star-map node catalog for the Godot port.
## Multi-level Phaser chains are collapsed into max>1 nodes (StatsHelper IDs).


static func branch_of(id: String) -> String:
	if id == "Grazer" or id.begins_with("graze") or id.begins_with("size_") \
			or id.begins_with("score_") or id.begins_with("time_") or id.begins_with("thunder"):
		return "utility"
	if id.begins_with("heat") or id.begins_with("freeze") or id.begins_with("ice_") \
			or id == "unlock_ice_fire":
		return "defense"
	if id.begins_with("plasma") or id.begins_with("flash") or id.begins_with("meteor") \
			or id == "unlock_beat_flash" or id.begins_with("burst"):
		return "offense"
	if id.begins_with("overload") or id.begins_with("energy") or id.begins_with("unlock_gear"):
		return "special"
	return "core"


static func branch_color(branch: String) -> Color:
	match branch:
		"offense":
			return Color(1.0, 0.30, 0.30)
		"defense":
			return Color(0.30, 0.95, 0.40)
		"utility":
			return Color(1.0, 0.92, 0.25)
		"special":
			return Color(1.0, 0.35, 0.95)
		_:
			return Color(0.25, 0.95, 1.0)


static func icon_glyph(id: String) -> String:
	## Geometric markers (no emoji) for branch/system identity.
	if id == "data_extractor" or id.begins_with("data_") or id.begins_with("extraction"):
		return "⬡"
	if id == "Grazer" or id.begins_with("graze"):
		return "◇"
	if id.begins_with("heat"):
		return "△"
	if id.begins_with("plasma"):
		return "◎"
	if id.begins_with("flash") or id.begins_with("meteor") or id == "unlock_beat_flash":
		return "»"
	if id.begins_with("freeze") or id.begins_with("ice_") or id == "unlock_ice_fire":
		return "+"
	if id.begins_with("overload") or id.begins_with("energy"):
		return "!"
	if id.begins_with("unlock_gear"):
		return "▣"
	if id.begins_with("thunder") or id.begins_with("time_"):
		return "^"
	if id.begins_with("score_") or id.begins_with("size_"):
		return "*"
	return "●"


static func edges() -> Array[Dictionary]:
	## Derived from node `req` lists (from -> to).
	var out: Array[Dictionary] = []
	for n in nodes():
		var to_id := str(n.get("id", ""))
		for r in n.get("req", []):
			out.append({"from": str(r), "to": to_id})
	return out


static func nodes() -> Array[Dictionary]:
	return [
		{"id": "data_extractor", "label": "Data Extractor", "cost": 0, "currency": "blue", "x": 0.50, "y": 0.52, "max": 1, "req": [], "desc": "Enable blue data from score"},
		{"id": "data_extractor_yellow", "label": "Yellow Data", "cost": 200, "currency": "blue", "x": 0.58, "y": 0.58, "max": 1, "req": ["data_extractor"], "desc": "Enable yellow data conversion"},
		{"id": "data_extractor_red", "label": "Red Data", "cost": 200, "currency": "yellow", "x": 0.42, "y": 0.58, "max": 1, "req": ["data_extractor_yellow"], "desc": "Enable red data conversion"},
		{"id": "extraction_efficiency", "label": "Blue Efficiency", "cost": 60, "currency": "blue", "x": 0.50, "y": 0.66, "max": 5, "req": ["data_extractor"], "desc": "-10% blue rate / level"},
		{"id": "extraction_efficiency_yellow", "label": "Yellow Efficiency", "cost": 90, "currency": "yellow", "x": 0.62, "y": 0.68, "max": 5, "req": ["data_extractor_yellow"], "desc": "-10% yellow rate / level"},
		{"id": "extraction_efficiency_red", "label": "Red Efficiency", "cost": 110, "currency": "red", "x": 0.38, "y": 0.68, "max": 5, "req": ["data_extractor_red"], "desc": "-10% red rate / level"},

		{"id": "Grazer", "label": "GRAZER", "cost": 0, "currency": "blue", "x": 0.38, "y": 0.44, "max": 1, "req": ["data_extractor"], "desc": "Unlock graze system"},
		{"id": "graze_1", "label": "Sensors I", "cost": 40, "currency": "blue", "x": 0.32, "y": 0.38, "max": 1, "req": ["Grazer"], "desc": "+5 graze radius"},
		{"id": "graze_range", "label": "Sensors II", "cost": 80, "currency": "blue", "x": 0.20, "y": 0.28, "max": 5, "req": ["graze_1"], "desc": "+5 radius / level"},
		{"id": "graze_heat", "label": "Graze Heat", "cost": 70, "currency": "blue", "x": 0.28, "y": 0.48, "max": 5, "req": ["graze_1"], "desc": "+5 heat / graze / level"},
		{"id": "graze_score", "label": "Graze Score", "cost": 70, "currency": "blue", "x": 0.28, "y": 0.60, "max": 5, "req": ["graze_1"], "desc": "+50 score / graze / level"},
		{"id": "score_rate", "label": "Survival Score", "cost": 80, "currency": "blue", "x": 0.18, "y": 0.42, "max": 5, "req": ["graze_1"], "desc": "+50 survival score / sec / level"},
		{"id": "time_thunder", "label": "Time Thunder", "cost": 160, "currency": "yellow", "x": 0.10, "y": 0.36, "max": 1, "req": ["score_rate"], "desc": "Chance survival ticks become lightning"},
		{"id": "time_thunder_chance", "label": "Thunder Chance", "cost": 100, "currency": "yellow", "x": 0.04, "y": 0.30, "max": 5, "req": ["time_thunder"], "desc": "+5% thunder chance / level"},
		{"id": "time_thunder_multiplier", "label": "Thunder Power", "cost": 120, "currency": "red", "x": 0.04, "y": 0.40, "max": 5, "req": ["time_thunder"], "desc": "+0.5x thunder score / level"},
		{"id": "thunderstorm_unlock", "label": "Thunderstorm", "cost": 200, "currency": "red", "x": 0.12, "y": 0.24, "max": 1, "req": ["time_thunder"], "desc": "Chance for a multi-bolt storm with survival ticks"},
		{"id": "thunder_chance_1", "label": "Storm Chance", "cost": 120, "currency": "red", "x": 0.06, "y": 0.18, "max": 4, "req": ["thunderstorm_unlock"], "desc": "+5% storm chance / level"},
		{"id": "thunder_count_1", "label": "Storm Bolts", "cost": 130, "currency": "red", "x": 0.16, "y": 0.16, "max": 5, "req": ["thunderstorm_unlock"], "desc": "+1 storm bolt / level"},
		{"id": "size_reduction", "label": "Hitbox Cut", "cost": 120, "currency": "yellow", "x": 0.18, "y": 0.55, "max": 3, "req": ["graze_1"], "desc": "-1 hitbox / level"},

		{"id": "heat_unlock", "label": "HEAT", "cost": 300, "currency": "blue", "x": 0.62, "y": 0.42, "max": 1, "req": ["Grazer"], "desc": "Unlock Heat System"},
		{"id": "heat_1", "label": "Heat Decay I", "cost": 40, "currency": "blue", "x": 0.68, "y": 0.38, "max": 1, "req": ["heat_unlock"], "desc": "-1 heat decay"},
		{"id": "heat_decay", "label": "Heat Decay II", "cost": 80, "currency": "blue", "x": 0.80, "y": 0.28, "max": 5, "req": ["heat_1"], "desc": "-1 decay / level"},
		{"id": "heat_capacity", "label": "Heat Capacity", "cost": 100, "currency": "yellow", "x": 0.82, "y": 0.42, "max": 8, "req": ["heat_1"], "desc": "+100 max heat / level"},
		{"id": "heat_multiplier", "label": "Heat Mult", "cost": 120, "currency": "yellow", "x": 0.82, "y": 0.54, "max": 5, "req": ["heat_1"], "desc": "+0.1 mult gain / level"},
		{"id": "heat_maintain", "label": "Heat Hold", "cost": 90, "currency": "yellow", "x": 0.74, "y": 0.48, "max": 5, "req": ["heat_1"], "desc": "+0.5s maintain / level"},

		{"id": "plasma_unlock", "label": "Plasma Unlock", "cost": 150, "currency": "blue", "x": 0.50, "y": 0.30, "max": 1, "req": ["data_extractor"], "desc": "Enable J Plasma"},
		{"id": "plasma_radius", "label": "Plasma Radius", "cost": 90, "currency": "yellow", "x": 0.42, "y": 0.18, "max": 3, "req": ["plasma_unlock"], "desc": "+25 radius / level"},
		{"id": "plasma_cooldown", "label": "Plasma CD", "cost": 90, "currency": "yellow", "x": 0.58, "y": 0.18, "max": 2, "req": ["plasma_unlock"], "desc": "-1s cooldown / level"},
		{"id": "plasma_cost", "label": "Plasma Cost", "cost": 100, "currency": "yellow", "x": 0.50, "y": 0.20, "max": 3, "req": ["plasma_unlock"], "desc": "-10 heat cost / level"},
		{"id": "plasma_duration", "label": "Lingering Field", "cost": 50, "currency": "blue", "x": 0.44, "y": 0.26, "max": 3, "req": ["plasma_unlock"], "desc": "+0.25s plasma VFX / level"},
		{"id": "plasma_transfer", "label": "Energy Convert", "cost": 160, "currency": "yellow", "x": 0.50, "y": 0.24, "max": 1, "req": ["plasma_unlock"], "desc": "Plasma clears spawn orbs that strike the boss"},
		{"id": "plasma_score", "label": "Orb Score I", "cost": 100, "currency": "yellow", "x": 0.38, "y": 0.12, "max": 5, "req": ["plasma_transfer"], "desc": "+500 orb score / level"},
		{"id": "plasma_score_2", "label": "Orb Score II", "cost": 140, "currency": "red", "x": 0.50, "y": 0.12, "max": 5, "req": ["plasma_score"], "desc": "+2500 orb score / level"},
		{"id": "plasma_score_3", "label": "Orb Score III", "cost": 180, "currency": "red", "x": 0.62, "y": 0.12, "max": 5, "req": ["plasma_score_2"], "desc": "+5000 orb score / level"},
		{"id": "plasma_duplicate", "label": "Orb Duplicate", "cost": 120, "currency": "yellow", "x": 0.34, "y": 0.22, "max": 5, "req": ["plasma_transfer"], "desc": "+20% chance for a 2nd orb / level"},
		{"id": "plasma_duplicate_2", "label": "Orb Triple", "cost": 150, "currency": "red", "x": 0.66, "y": 0.22, "max": 5, "req": ["plasma_duplicate"], "desc": "+20% chance for a 3rd orb / level"},
		{"id": "plasma_gem", "label": "Gem Convert", "cost": 160, "currency": "red", "x": 0.50, "y": 0.16, "max": 5, "req": ["plasma_transfer"], "desc": "+5% chance orbs become gems / level"},

		{"id": "flash_unlock", "label": "Flash Unlock", "cost": 180, "currency": "yellow", "x": 0.36, "y": 0.78, "max": 1, "req": ["plasma_unlock"], "desc": "Enable K Flash"},
		{"id": "flash_duration", "label": "Flash Duration", "cost": 100, "currency": "yellow", "x": 0.26, "y": 0.88, "max": 3, "req": ["flash_unlock"], "desc": "+0.1s invuln / level"},
		{"id": "flash_cooldown", "label": "Flash CD", "cost": 100, "currency": "yellow", "x": 0.40, "y": 0.90, "max": 3, "req": ["flash_unlock"], "desc": "-0.5s cooldown / level"},
		{"id": "flash_cost", "label": "Flash Cost", "cost": 110, "currency": "yellow", "x": 0.32, "y": 0.86, "max": 3, "req": ["flash_unlock"], "desc": "-5 heat cost / level"},
		{"id": "flash_meteor", "label": "Counter Meteor", "cost": 160, "currency": "yellow", "x": 0.22, "y": 0.78, "max": 1, "req": ["flash_unlock"], "desc": "Flash blast spawns meteors to the boss"},
		{"id": "flash_meteor_multiplier", "label": "Meteor Amplify", "cost": 120, "currency": "yellow", "x": 0.14, "y": 0.84, "max": 5, "req": ["flash_meteor"], "desc": "+0.5 meteor score mult / level"},
		{"id": "unlock_beat_flash", "label": "Beat Flash", "cost": 220, "currency": "red", "x": 0.22, "y": 0.70, "max": 1, "req": ["flash_meteor"], "desc": "Flash combo window + convert bullets while flashing"},
		{"id": "flash_window", "label": "Combo Window I", "cost": 100, "currency": "yellow", "x": 0.12, "y": 0.72, "max": 3, "req": ["unlock_beat_flash"], "desc": "+0.1s combo window / level"},
		{"id": "flash_window_2", "label": "Combo Window II", "cost": 140, "currency": "red", "x": 0.08, "y": 0.66, "max": 3, "req": ["flash_window"], "desc": "+0.2s combo window / level"},
		{"id": "flash_discount_1", "label": "Combo Discount I", "cost": 110, "currency": "yellow", "x": 0.18, "y": 0.64, "max": 5, "req": ["unlock_beat_flash"], "desc": "+0.5% cost cut / combo / level"},
		{"id": "flash_discount_2", "label": "Combo Discount II", "cost": 150, "currency": "red", "x": 0.12, "y": 0.58, "max": 5, "req": ["flash_discount_1"], "desc": "+0.5% cost cut / combo / level"},
		{"id": "flash_safety", "label": "Flash Safety", "cost": 130, "currency": "red", "x": 0.16, "y": 0.54, "max": 5, "req": ["unlock_beat_flash"], "desc": "Open combo window +0.1s early / level"},
		{"id": "flash_score", "label": "Flash Score I", "cost": 50, "currency": "blue", "x": 0.28, "y": 0.68, "max": 5, "req": ["unlock_beat_flash"], "desc": "+2% flash combo meteor score / level"},
		{"id": "flash_score_2", "label": "Flash Score II", "cost": 250, "currency": "blue", "x": 0.24, "y": 0.62, "max": 4, "req": ["flash_score"], "desc": "+2% flash combo meteor score / level"},
		{"id": "meteor_shower_1", "label": "Meteor Shower I", "cost": 130, "currency": "red", "x": 0.08, "y": 0.80, "max": 5, "req": ["flash_meteor"], "desc": "Chance for 3 meteors per clear"},
		{"id": "meteor_shower_2", "label": "Meteor Shower II", "cost": 170, "currency": "red", "x": 0.04, "y": 0.86, "max": 5, "req": ["meteor_shower_1"], "desc": "Chance for 4 meteors per clear"},

		{"id": "freeze_unlock", "label": "Freeze Unlock", "cost": 200, "currency": "yellow", "x": 0.64, "y": 0.78, "max": 1, "req": ["plasma_unlock"], "desc": "Enable L Freeze"},
		{"id": "freeze_duration", "label": "Freeze Duration", "cost": 110, "currency": "red", "x": 0.74, "y": 0.88, "max": 3, "req": ["freeze_unlock"], "desc": "+1s freeze / level"},
		{"id": "freeze_cooldown", "label": "Freeze CD", "cost": 110, "currency": "red", "x": 0.60, "y": 0.90, "max": 3, "req": ["freeze_unlock"], "desc": "-1s cooldown / level"},
		{"id": "freeze_slow", "label": "Deep Freeze", "cost": 130, "currency": "red", "x": 0.70, "y": 0.72, "max": 3, "req": ["freeze_unlock"], "desc": "Stronger bullet slow"},
		{"id": "freeze_heat", "label": "Freeze Cost", "cost": 120, "currency": "red", "x": 0.66, "y": 0.84, "max": 3, "req": ["freeze_unlock"], "desc": "-10 heat cost / level"},
		{"id": "unlock_ice_fire", "label": "Ice & Fire", "cost": 220, "currency": "red", "x": 0.78, "y": 0.78, "max": 1, "req": ["freeze_unlock"], "desc": "Frozen graze becomes fire arcs; +50% graze heat"},
		{"id": "ice_fire_heat_1", "label": "Heater I", "cost": 110, "currency": "red", "x": 0.86, "y": 0.72, "max": 5, "req": ["unlock_ice_fire"], "desc": "+10% ice-fire graze heat / level"},
		{"id": "ice_fire_heat_2", "label": "Heater II", "cost": 150, "currency": "red", "x": 0.90, "y": 0.66, "max": 5, "req": ["ice_fire_heat_1"], "desc": "+10% ice-fire graze heat / level"},
		{"id": "ice_fire_score_1", "label": "Frost Bytes I", "cost": 120, "currency": "red", "x": 0.86, "y": 0.84, "max": 5, "req": ["unlock_ice_fire"], "desc": "+0.2x ice-fire graze score / level"},
		{"id": "ice_fire_score_2", "label": "Frost Bytes II", "cost": 160, "currency": "red", "x": 0.90, "y": 0.90, "max": 5, "req": ["ice_fire_score_1"], "desc": "+0.4x ice-fire graze score / level"},

		{"id": "overload_unlock", "label": "Overload", "cost": 250, "currency": "red", "x": 0.50, "y": 0.08, "max": 1, "req": ["heat_capacity"], "desc": "+100 max heat, overload bonus"},
		{"id": "overload_multiplier", "label": "Overload Mult", "cost": 150, "currency": "red", "x": 0.50, "y": 0.0, "max": 5, "req": ["overload_unlock"], "desc": "+0.5 overload score / level"},
		{"id": "overload_dampener", "label": "Overload Dampener", "cost": 140, "currency": "red", "x": 0.58, "y": 0.06, "max": 3, "req": ["overload_unlock"], "desc": "-10% overload heat gain / level"},
		{"id": "overload_buster", "label": "Overload Buster", "cost": 300, "currency": "red", "x": 0.42, "y": 0.04, "max": 1, "req": ["overload_unlock"], "desc": "Press I at 1000+ heat to fire the mega laser"},
		{"id": "energy_recovery", "label": "Energy Recovery", "cost": 300, "currency": "yellow", "x": 0.34, "y": 0.04, "max": 5, "req": ["overload_buster"], "desc": "+50 heat after buster / level (max 250)"},

		{"id": "unlock_gear", "label": "Manual Gear", "cost": 300, "currency": "blue", "x": 0.72, "y": 0.62, "max": 1, "req": ["heat_unlock"], "desc": "Unlock gear shifting (2-3) with [ ] / mouse wheel"},
		{"id": "unlock_gear_1", "label": "Low Gear", "cost": 300, "currency": "blue", "x": 0.80, "y": 0.62, "max": 1, "req": ["unlock_gear"], "desc": "Unlock gear 1 (precision)"},
		{"id": "unlock_gear_4", "label": "High Gear I", "cost": 300, "currency": "yellow", "x": 0.72, "y": 0.72, "max": 1, "req": ["unlock_gear"], "desc": "Unlock gear 4 (speed)"},
		{"id": "unlock_gear_5", "label": "High Gear II", "cost": 300, "currency": "red", "x": 0.80, "y": 0.72, "max": 1, "req": ["unlock_gear_4"], "desc": "Unlock gear 5 (overdrive)"},
	]


static func by_id(id: String) -> Dictionary:
	for n in nodes():
		if str(n.get("id", "")) == id:
			return n
	return {}
