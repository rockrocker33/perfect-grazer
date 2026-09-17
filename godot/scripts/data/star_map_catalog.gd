class_name StarMapCatalog
extends RefCounted
## Phaser star-map catalog loaded from `res://data/star-map-config.json` (123 nodes).


const CONFIG_PATH := "res://data/star-map-config.json"

static var _loaded := false
static var _nodes: Array[Dictionary] = []
static var _edges: Array[Dictionary] = []
static var _by_id: Dictionary = {}
static var _xmin := 0.0
static var _ymin := 0.0
static var _xspan := 1.0
static var _yspan := 1.0


static func _ensure_loaded() -> void:
	if _loaded:
		return
	_loaded = true
	_nodes.clear()
	_edges.clear()
	_by_id.clear()
	if not FileAccess.file_exists(CONFIG_PATH):
		push_error("StarMapCatalog: missing %s" % CONFIG_PATH)
		return
	var raw := FileAccess.get_file_as_string(CONFIG_PATH)
	var parsed: Variant = JSON.parse_string(raw)
	if typeof(parsed) != TYPE_DICTIONARY:
		push_error("StarMapCatalog: invalid JSON")
		return
	var data: Dictionary = parsed
	var src_nodes: Array = data.get("nodes", [])
	var src_edges: Array = data.get("edges", [])
	var xs: Array = []
	var ys: Array = []
	for n in src_nodes:
		xs.append(float(n.get("x", 0)))
		ys.append(float(n.get("y", 0)))
	if xs.is_empty():
		return
	var xmin := float(xs.min())
	var xmax := float(xs.max())
	var ymin := float(ys.min())
	var ymax := float(ys.max())
	var pad_x := (xmax - xmin) * 0.06
	var pad_y := (ymax - ymin) * 0.06
	xmin -= pad_x
	xmax += pad_x
	ymin -= pad_y
	ymax += pad_y
	_xmin = xmin
	_ymin = ymin
	_xspan = maxf(1.0, xmax - xmin)
	_yspan = maxf(1.0, ymax - ymin)
	var req_map: Dictionary = {}
	for n in src_nodes:
		req_map[str(n.get("id", ""))] = []
	for e in src_edges:
		var to_id := str(e.get("to", ""))
		var from_id := str(e.get("from", ""))
		if req_map.has(to_id):
			(req_map[to_id] as Array).append(from_id)
		_edges.append({"from": from_id, "to": to_id})
	for n in src_nodes:
		var id := str(n.get("id", ""))
		var rx := float(n.get("x", 0))
		var ry := float(n.get("y", 0))
		var xn := (rx - _xmin) / _xspan
		var yn := (ry - _ymin) / _yspan
		var entry := {
			"id": id,
			"label": str(n.get("label", id)),
			"desc": str(n.get("description", "")),
			"cost": int(n.get("cost", 0)),
			"currency": str(n.get("currencyType", "blue")),
			"x": xn,
			"y": yn,
			"raw_x": rx,
			"raw_y": ry,
			"max": int(n.get("maxLevel", 1)),
			"type": str(n.get("type", "")),
			"req": req_map.get(id, []),
		}
		_nodes.append(entry)
		_by_id[id] = entry


static func raw_to_norm(raw: Vector2) -> Vector2:
	_ensure_loaded()
	return Vector2((raw.x - _xmin) / _xspan, (raw.y - _ymin) / _yspan)


static func norm_to_raw(norm: Vector2) -> Vector2:
	_ensure_loaded()
	return Vector2(_xmin + norm.x * _xspan, _ymin + norm.y * _yspan)


static func snap_raw(raw: Vector2, step: float = 50.0) -> Vector2:
	return Vector2(roundf(raw.x / step) * step, roundf(raw.y / step) * step)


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


static func icon_glyph(id: String, typ: String = "") -> String:
	## Phaser getNodeIcon id/type map → compact geometric glyphs (no emoji).
	## Order mirrors StarMap.tsx: specific IDs first, then type substrings.
	_ensure_loaded()
	var t := typ.to_lower()
	if t == "" and _by_id.has(id):
		t = str((_by_id[id] as Dictionary).get("type", "")).to_lower()

	# Specific IDs (Phaser getNodeIcon).
	if id.find("gear") >= 0:
		return "▣" # Gauge
	if id.find("freeze") >= 0 or id == "unlock_ice_fire":
		return "❄" # Snowflake
	if id == "time_thunder":
		return "^" # Zap
	if id in ["thunderstorm_unlock", "thunder_chance_1", "thunder_count_1"]:
		return "^^^" # stacked Zaps
	if id.find("overload") >= 0:
		return "⚠" # AlertTriangle
	if id == "Grazer":
		return "✦" # Sparkles
	if id == "burst_unlock":
		return "◎" # Bomb
	if id == "flash_unlock" or id == "flash_meteor" or id == "unlock_beat_flash":
		return "»" # ChevronsRight
	if id == "heat_unlock":
		return "△" # Flame

	# Type substring fallbacks.
	if t.find("heat") >= 0:
		return "△"
	if t.find("graze") >= 0 or id.begins_with("graze"):
		return "✦"
	if t.find("plasma") >= 0 or id.begins_with("plasma") or id.begins_with("burst"):
		return "◎"
	if t.find("flash") >= 0 or id.begins_with("flash") or id.begins_with("meteor"):
		return "»"
	if t.find("speed") >= 0:
		return "▣"
	if t.find("size") >= 0:
		return "⬡" # Hexagon
	if t.find("efficiency") >= 0:
		return "≡" # Activity
	if t.find("score") >= 0:
		return "≡"
	if t == "start" or id == "data_extractor" or id.begins_with("data_") or id.begins_with("extraction"):
		return "⬡"
	if t == "passive_mechanic":
		return "▤" # Cpu

	# Legacy prefix fallbacks.
	if id.begins_with("heat"):
		return "△"
	if id.begins_with("freeze") or id.begins_with("ice_"):
		return "❄"
	if id.begins_with("overload") or id.begins_with("energy"):
		return "⚠"
	if id.begins_with("thunder") or id.begins_with("time_"):
		return "^"
	if id.begins_with("score_") or id.begins_with("size_"):
		return "*"
	return "●"


static func icon_glyph_for_node(n: Dictionary) -> String:
	return icon_glyph(str(n.get("id", "")), str(n.get("type", "")))


static func edges() -> Array[Dictionary]:
	_ensure_loaded()
	return _edges


static func nodes() -> Array[Dictionary]:
	_ensure_loaded()
	return _nodes


static func node_count() -> int:
	_ensure_loaded()
	return _nodes.size()


static func by_id(id: String) -> Dictionary:
	_ensure_loaded()
	if _by_id.has(id):
		return _by_id[id]
	return {}
