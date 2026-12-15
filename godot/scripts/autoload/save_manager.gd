extends Node
## Persistent save data (settings + starmap unlocks).

const SAVE_PATH := "user://perfect_grazer_save.json"

var settings := {
	"master_volume": 80,
	"bgm_volume": 70,
	"sfx_volume": 80,
	"language": "zh",
}

var starmap_nodes: Array = []
var currency := {"blue": 0, "yellow": 0, "red": 0}


func _ready() -> void:
	load_save()


func load_save() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		return
	var data = JSON.parse_string(file.get_as_text())
	if typeof(data) != TYPE_DICTIONARY:
		return
	if data.has("settings"):
		settings.merge(data.settings, true)
	if data.has("starmap_nodes"):
		starmap_nodes = data.starmap_nodes
	if data.has("currency"):
		currency.merge(data.currency, true)


func save() -> void:
	var payload := {
		"settings": settings,
		"starmap_nodes": starmap_nodes,
		"currency": currency,
	}
	var file := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify(payload, "\t"))
