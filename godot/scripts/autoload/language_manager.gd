extends Node
signal language_changed(lang: String)

var current_lang: String = "zh"
var _strings := {
	"en": {
		"menu.start": "START",
		"menu.music": "MUSIC",
		"menu.starmap": "STAR MAP",
		"menu.settings": "SETTINGS",
		"menu.quit": "QUIT",
		"menu.back": "BACK",
		"hud.score": "SCORE",
		"hud.heat": "HEAT",
		"hud.graze": "GRAZE",
		"game.paused": "PAUSED",
		"game.over": "SYSTEM FAILURE",
		"game.retry": "RETRY",
		"game.menu": "MENU",
		"music.select": "SELECT TRACK",
		"starmap.title": "STAR MAP",
	},
	"zh": {
		"menu.start": "開始",
		"menu.music": "音樂",
		"menu.starmap": "星圖",
		"menu.settings": "設定",
		"menu.quit": "離開",
		"menu.back": "返回",
		"hud.score": "分數",
		"hud.heat": "熱度",
		"hud.graze": "擦彈",
		"game.paused": "暫停",
		"game.over": "系統故障",
		"game.retry": "重試",
		"game.menu": "選單",
		"music.select": "選擇曲目",
		"starmap.title": "星圖",
	},
	"ja": {
		"menu.start": "スタート",
		"menu.music": "ミュージック",
		"menu.starmap": "スターマップ",
		"menu.settings": "設定",
		"menu.quit": "終了",
		"menu.back": "戻る",
		"hud.score": "スコア",
		"hud.heat": "ヒート",
		"hud.graze": "グレイズ",
		"game.paused": "ポーズ",
		"game.over": "システム障害",
		"game.retry": "リトライ",
		"game.menu": "メニュー",
		"music.select": "トラック選択",
		"starmap.title": "スターマップ",
	},
}


func _ready() -> void:
	current_lang = str(SaveManager.settings.get("language", "zh"))


func t(key: String) -> String:
	var table: Dictionary = _strings.get(current_lang, _strings["en"])
	return str(table.get(key, _strings["en"].get(key, key)))


func set_language(lang: String) -> void:
	if not _strings.has(lang):
		return
	current_lang = lang
	SaveManager.settings["language"] = lang
	SaveManager.save()
	language_changed.emit(lang)
