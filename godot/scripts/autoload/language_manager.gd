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
		"settlement.clear": "LEVEL CLEAR",
		"settlement.survival": "SURVIVAL",
		"settlement.total": "TOTAL SCORE",
		"settlement.new_record": "NEW RECORD",
		"settlement.new_time": "BEST TIME",
		"settlement.survival_score": "SURVIVAL",
		"settlement.graze_score": "GRAZE",
		"settlement.flash_score": "FLASH",
		"settlement.freeze_graze": "FREEZE GRAZE",
		"settlement.plasma_score": "PLASMA",
		"settlement.thunder": "TIME THUNDER",
		"settlement.storm": "THUNDERSTORM",
		"settlement.buster": "OVERLOAD BUSTER",
		"settlement.gains": "DATA GAINED",
		"achievements.unlocked": "ACHIEVEMENT UNLOCKED",
		"achievement.ACH_FIRST_DEATH.title": "Bon voyage!",
		"achievement.ACH_FIRST_DEATH.desc": "Experience your first Game Over.",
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
		"settlement.clear": "關卡清除",
		"settlement.survival": "存活時間",
		"settlement.total": "總分",
		"settlement.new_record": "新紀錄",
		"settlement.new_time": "最佳時間",
		"settlement.survival_score": "存活分數",
		"settlement.graze_score": "擦彈分數",
		"settlement.flash_score": "閃現分數",
		"settlement.freeze_graze": "凍結擦彈",
		"settlement.plasma_score": "電漿分數",
		"settlement.thunder": "時間雷擊",
		"settlement.storm": "雷暴",
		"settlement.buster": "過載破壞",
		"settlement.gains": "獲得數據",
		"achievements.unlocked": "解鎖成就",
		"achievement.ACH_FIRST_DEATH.title": "一路順風！",
		"achievement.ACH_FIRST_DEATH.desc": "經歷第一次遊戲結束。",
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
		"settlement.clear": "レベルクリア",
		"settlement.survival": "生存時間",
		"settlement.total": "合計スコア",
		"settlement.new_record": "新記録",
		"settlement.new_time": "ベストタイム",
		"settlement.survival_score": "生存スコア",
		"settlement.graze_score": "グレイズ",
		"settlement.flash_score": "フラッシュ",
		"settlement.freeze_graze": "フリーズグレイズ",
		"settlement.plasma_score": "プラズマ",
		"settlement.thunder": "タイムサンダー",
		"settlement.storm": "サンダーストーム",
		"settlement.buster": "オーバーロード",
		"settlement.gains": "データ獲得",
		"achievements.unlocked": "実績解除",
		"achievement.ACH_FIRST_DEATH.title": "よい旅を！",
		"achievement.ACH_FIRST_DEATH.desc": "初めてゲームオーバーになる。",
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
