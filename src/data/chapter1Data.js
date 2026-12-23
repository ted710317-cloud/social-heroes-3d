// Auto-extracted from social6a-u3-arpg Zone 1 (3-1 能源動力谷)
export function fnv1a32(str, seed) {
  let h = (seed === undefined ? 0x811c9dc5 : seed) >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function u3HashAnswer(id, optionText) {
  const payload = String(id) + '::' + String(optionText);
  const h1 = fnv1a32(payload, 0x811c9dc5);
  const h2 = fnv1a32(payload + '#' + h1.toString(16), 0x811c9dc5 ^ h1);
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

export const MAP_W = 24;
export const MAP_H = 16;
export const TILE_SIZE = 3.0; // 3D meters per grid tile

export const ZONE_1_GRID = [
  '########################',
  '#TT....pppppppp....~~TT#',
  '#T.....p......p....~~.T#',
  '#..S...p..TT..p....==..#',
  '#ppppppp......ppppp~~.P#',
  '#p.....p..........p~~..#',
  '#p..,,.p...,,.....ppppp#',
  '#p..,,.pppppppppp.....p#',
  '#p..............p..,,.p#',
  '#p....TT........p..,,.p#',
  '#p..............ppppppp#',
  '#ppppppp..~~..........p#',
  '#T.....p..~~..TT..p...p#',
  '#T.....pppppppppppp...T#',
  '#TT...............T...T#',
  '########################'
];

export const WALKABLE_CHARS = new Set(['.', 'p', ',', '=', 'P', 'S']);

export const ZONE_1_META = {
  "id": "zone_1_energy",
  "order": 1,
  "name": "3-1 能源動力谷",
  "subtitle": "電力發展、再生能源與環境代價",
  "softCapLv": 3,
  "requiredLandmarks": 2,
  "bossId": "boss_energy_golem",
  "nextZoneId": "zone_2_biotech",
  "themeColor": "#0284C7",
  "portalDesc": "前往「生技實驗園區」，探索基因科技與物種複製的奧秘！"
};

export const ZONE_1_PLACEMENTS = {
  spawn: { x: 2, y: 4 },
  shopSpot: { x: 3, y: 3, label: '能源補給攤' },
  portal: { x: 22, y: 4, label: '3-2 生技實驗園區傳送陣' },
  landmarks: [
    { id: 'lm_hydro', tileX: 16, tileY: 2, wTiles: 2, hTiles: 2 },
    { id: 'lm_thermal', tileX: 4, tileY: 8, wTiles: 2, hTiles: 2 },
    { id: 'lm_nuclear', tileX: 11, tileY: 4, wTiles: 2, hTiles: 2 },
    { id: 'lm_green_energy', tileX: 14, tileY: 11, wTiles: 2, hTiles: 2 }
  ],
  npcs: [
    { id: 'npc_supplier', x: 4, y: 3 },
    { id: 'npc_farmer', x: 15, y: 3 },
    { id: 'npc_guard', x: 18, y: 7 }
  ],
  bushes: [
    { id: 'z1_b1', x: 3, y: 6 },
    { id: 'z1_b2', x: 3, y: 7 },
    { id: 'z1_b3', x: 8, y: 2 },
    { id: 'z1_b4', x: 13, y: 9 },
    { id: 'z1_b5', x: 14, y: 9 },
    { id: 'z1_b6', x: 20, y: 8 },
    { id: 'z1_b7', x: 4, y: 13 }
  ],
  chests: [
    { id: 'chest_zone_1', x: 21, y: 13, coins: 35 }
  ],
  monsterSpawns: [
    { x: 4, y: 6, monsterId: 'mon_power_slime' },
    { x: 11, y: 6, monsterId: 'mon_carbon_smog' },
    { x: 19, y: 8, monsterId: 'mon_power_slime' },
    { x: 9, y: 13, monsterId: 'mon_carbon_smog' },
    { x: 21, y: 6, monsterId: 'boss_energy_golem', isBoss: true }
  ],
  basicMobSpawns: [
    { x: 7, y: 4, monsterId: 'mon_basic_slime' },
    { x: 8, y: 8, monsterId: 'mon_basic_slime' },
    { x: 18, y: 11, monsterId: 'mon_goblin_archer' }
  ]
};

export const HEROES = [
  {
    "id": "zhen",
    "name": "朕老師",
    "fullName": "朕老師",
    "title": "均衡領航導師",
    "archetype": "⚖️ 均衡領隊型",
    "color": "#0F766E",
    "accentColor": "#EAB308",
    "baseStats": {
      "pAtk": 4,
      "pHp": 4,
      "pFocus": 5,
      "pLuck": 3
    },
    "baseArray": [
      4,
      4,
      5,
      3
    ],
    "desc": "熟悉課本脈絡的領航者，基礎 4.5 顆心、專注力穩定、攻守均衡，延續《田園詩勇者傳》經典手感。"
  },
  {
    "id": "boy",
    "name": "阿凱",
    "fullName": "男學生・阿凱",
    "title": "疾風先鋒少年",
    "archetype": "⚡ 疾風先鋒型",
    "color": "#2563EB",
    "accentColor": "#F97316",
    "baseStats": {
      "pAtk": 5,
      "pHp": 3,
      "pFocus": 5,
      "pLuck": 3
    },
    "baseArray": [
      5,
      3,
      5,
      3
    ],
    "desc": "衝勁十足的陽光行動派，攻擊力強、快答判定寬裕（基礎 4 顆心起），適合喜歡一擊必殺破關的玩家。"
  },
  {
    "id": "girl",
    "name": "小蓮",
    "fullName": "女學生・小蓮",
    "title": "韌性探索少女",
    "archetype": "🛡️ 韌性探索型",
    "color": "#F43F5E",
    "accentColor": "#14B8A6",
    "baseStats": {
      "pAtk": 3,
      "pHp": 5,
      "pFocus": 3,
      "pLuck": 5
    },
    "baseArray": [
      3,
      5,
      3,
      5
    ],
    "desc": "細心謹慎的探索少女，基礎 5 顆心起最耐打、答對金幣掉落率高，最適合穩健紮實複習。"
  }
];

export const LANDMARKS = [
  {
    "id": "lm_hydro",
    "zoneId": "zone_1_energy",
    "title": "水力發電廠",
    "category": "電力與能源",
    "wTiles": 2,
    "hTiles": 2,
    "hitboxPadPx": 0,
    "spriteKey": "lm_hydro",
    "summary": "利用水庫或河川高低落差的水流推動渦輪發電，如臺灣大甲溪、濁水溪流域。",
    "pros": "屬於潔淨的再生能源，發電過程幾乎零碳排、水資源可循環運用。",
    "cons": "發電量受季節降雨與枯水期限制，興建水壩也可能改變河川生態。",
    "examTip": "考題常問水力發電「低碳環保但看天吃飯（受雨量影響）」的特性！"
  },
  {
    "id": "lm_thermal",
    "zoneId": "zone_1_energy",
    "title": "火力發電廠",
    "category": "電力與能源",
    "wTiles": 2,
    "hTiles": 2,
    "hitboxPadPx": 0,
    "spriteKey": "lm_thermal",
    "summary": "燃燒煤炭、天然氣或石油產生熱能與水蒸氣推動發電機，是目前供電主力。",
    "pros": "發電量穩定且調度彈性高，不受天氣晴雨或日夜變化影響。",
    "cons": "燃燒化石燃料會排放大量二氧化碳與空氣汙染物，加劇全球暖化。",
    "examTip": "看見「燃煤／二氧化碳／溫室效應／能源轉型」幾乎都在考火力發電的挑戰！"
  },
  {
    "id": "lm_nuclear",
    "zoneId": "zone_1_energy",
    "title": "核能發電廠",
    "category": "電力與能源",
    "wTiles": 2,
    "hTiles": 2,
    "hitboxPadPx": 0,
    "spriteKey": "lm_nuclear",
    "summary": "利用核分裂產生的龐大熱能加熱水蒸氣推動渦輪機，產生大量電力。",
    "pros": "少量燃料即可發出極大電力，且發電過程幾乎不排放二氧化碳。",
    "cons": "會產生具放射性且難處理的核廢料，並須嚴格防範核安事故風險。",
    "examTip": "常與火力發電比較：核能「排碳低」，但最大難題是「核廢料處置與安全疑慮」。"
  },
  {
    "id": "lm_green_energy",
    "zoneId": "zone_1_energy",
    "title": "太陽能與風力示範站",
    "category": "再生能源",
    "wTiles": 2,
    "hTiles": 2,
    "hitboxPadPx": 0,
    "spriteKey": "lm_green_energy",
    "summary": "結合中南部日照太陽光電與臺灣海峽冬季離岸風力，是臺灣綠能轉型主力。",
    "pros": "取自大自然源源不絕、低汙染、低碳排，有助邁向 2050 淨零排放。",
    "cons": "屬「間歇性發電」，受日夜天候與風力強弱影響，需搭配儲能電池與智慧電網。",
    "examTip": "記住臺灣優勢：南部日照推太陽能、臺灣海峽推離岸風電，還要配「儲能系統」！"
  }
];

export const NPCS = [
  {
    "id": "npc_supplier",
    "name": "補給商阿福",
    "roleTitle": "全區科技裝備補給站",
    "zoneId": "zone_1_energy",
    "spriteKey": "npc_supplier",
    "portraitKey": "npc_supplier",
    "tipTag": "裝備與補血",
    "lines": [
      "歡迎來到科技補給攤！打怪和讀完課本知識地標都能賺取知識金幣。",
      "如果遇到難題容易失血，推薦先買「雙重驗證六角護盾」幫你擋掉 1 次答錯反擊，或買「事實查核放大鏡錘」刪掉錯誤選項！"
    ]
  },
  {
    "id": "npc_farmer",
    "name": "科技農夫林伯伯",
    "roleTitle": "水利與基改農業達人",
    "zoneId": "zone_2_biotech",
    "spriteKey": "npc_farmer",
    "portraitKey": "npc_farmer",
    "tipTag": "水力發電與基改農業",
    "lines": [
      "我們種田最懂老天爺臉色！就像上游的水力發電廠雖然零碳排很乾淨，但遇到枯水期沒下雨，發電跟灌溉都會變吃緊。",
      "這幾年農業生技很進步，像臺灣用組織培養種出漂亮的蝴蝶蘭；而基因改造（GMO）黃豆或玉米做成的食品，政府規定一定要強制標示，讓大家買得明白！"
    ]
  },
  {
    "id": "npc_guard",
    "name": "關卡守衛阿勇",
    "roleTitle": "Boss 試煉把關者",
    "zoneId": "zone_1_energy",
    "spriteKey": "npc_guard",
    "portraitKey": "npc_guard",
    "tipTag": "通關門檻提示",
    "lines": [
      "前方就是守護各區的 Boss 試煉場！不過先別急著硬闖——",
      "請先到地圖上點閱本區至少 2 座「📖 課本知識地標」，把發電廠或科技重點看懂後再挑戰魔王，命中弱點一刀更痛喔！"
    ]
  }
];

export const MONSTERS = [
  {
    "id": "mon_power_slime",
    "zoneId": "zone_1_energy",
    "name": "跳電史萊姆",
    "spriteKey": "mon_power_slime",
    "hp": 45,
    "atk": 18,
    "exp": 18,
    "coins": 15,
    "isBoss": false,
    "desc": "因為用電過度而焦躁亂竄的史萊姆，考驗你對電力種類與省電觀念的認識。"
  },
  {
    "id": "mon_carbon_smog",
    "zoneId": "zone_1_energy",
    "name": "碳排放煙霧怪",
    "spriteKey": "mon_carbon_smog",
    "hp": 48,
    "atk": 18,
    "exp": 22,
    "coins": 18,
    "isBoss": false,
    "desc": "由過量二氧化碳聚集而成的灰霧怪，只有綠能與減碳知識才能吹散它。"
  },
  {
    "id": "mon_basic_slime",
    "name": "草地小史萊姆",
    "spriteKey": "mon_basic_slime",
    "hp": 45,
    "atk": 18,
    "exp": 5,
    "coins": 4,
    "noQuiz": true,
    "isRanged": false,
    "desc": "免答題基礎小怪，爽快練劍賺零用錢！"
  },
  {
    "id": "mon_goblin_archer",
    "name": "箭手小哥布林",
    "spriteKey": "mon_goblin_archer",
    "hp": 65,
    "atk": 20,
    "exp": 8,
    "coins": 7,
    "noQuiz": true,
    "isRanged": true,
    "desc": "會發射木箭的免答題小怪，考驗走位閃躲！"
  },
  {
    "id": "boss_energy_golem",
    "zoneId": "zone_1_energy",
    "name": "能源失衡雙子巨像",
    "spriteKey": "boss_energy_golem",
    "hp": 150,
    "atk": 25,
    "exp": 65,
    "coins": 60,
    "isBoss": true,
    "desc": "體內蘊含傳統火力與再生綠能雙重能量的雙子巨像，檢驗你對水、火、核與風電的平衡理解！"
  }
];

export const SHOP_EQUIPMENT = [
  {
    "id": "eq_wpn_bamboo_brush",
    "slot": "weapon",
    "name": "文墨竹筆",
    "spriteKey": "eq_wpn_bamboo_brush",
    "price": 90,
    "atkBonus": 3,
    "hpBonus": 0,
    "desc": "青綠雅緻竹筆，揮毫時可向前發射墨汁彈進行約 3 格遠距攻擊，輕巧靈活！",
    "eduConcept": "數位寫作與言論負責：提筆如在網路留言，先查證思考再落墨，展現素養風範。",
    "skillKey": "range_ink"
  },
  {
    "id": "eq_wpn_ai_saber",
    "slot": "weapon",
    "name": "AI 思辨光劍",
    "spriteKey": "eq_wpn_ai_saber",
    "price": 140,
    "atkBonus": 5,
    "hpBonus": 0,
    "desc": "電光藍長刃，延長「極速會心一擊」判定時間 +1.5 秒並提升斬擊傷害。",
    "eduConcept": "人機協作素養：善用人工智慧工具輔助思考，仍由人類掌握最終判斷。",
    "skillKey": "extend_quick_ms"
  },
  {
    "id": "eq_wpn_magnifier",
    "slot": "weapon",
    "name": "事實查核放大鏡錘",
    "spriteKey": "eq_wpn_magnifier",
    "price": 280,
    "atkBonus": 4,
    "hpBonus": 0,
    "desc": "亮金警示巨錘，每場戰鬥可主動發動 1 次「50/50 刪去錯誤選項」。",
    "eduConcept": "事實查核「停、看、聽」：比對權威來源，過濾不實謠言。",
    "skillKey": "remove_wrong_opt"
  },
  {
    "id": "eq_wpn_star_wand",
    "slot": "weapon",
    "name": "星願數據魔法杖",
    "spriteKey": "eq_wpn_star_wand",
    "price": 320,
    "atkBonus": 5,
    "hpBonus": 10,
    "desc": "可愛星光魔法杖，可射出遠距星光魔法波並延長快答判定 +1.0 秒！",
    "eduConcept": "大數據與精準思考：從海量資訊中辨識關鍵線索，從容做出正確選擇。",
    "skillKey": "range_star_wave"
  },
  {
    "id": "eq_head_ar",
    "slot": "head",
    "name": "AR 藍綠極光風鏡",
    "spriteKey": "eq_head_ar",
    "price": 110,
    "atkBonus": 2,
    "hpBonus": 10,
    "desc": "參考朕老師招牌藍綠風鏡設計，戰鬥時可預覽題目難度與關聯地標提示！",
    "eduConcept": "媒體識讀與來源查證：戴上理性透鏡看清背景脈絡，不被標題帶偏。",
    "skillKey": "preview_tag"
  },
  {
    "id": "eq_head_star_beret",
    "slot": "head",
    "name": "櫻粉星徽貝雷帽",
    "spriteKey": "eq_head_star_beret",
    "price": 220,
    "atkBonus": 1,
    "hpBonus": 20,
    "desc": "點綴閃亮星徽的可愛粉紅貝雷帽，增加 +1 顆心體力且答對金幣獎勵 +15%！",
    "eduConcept": "尊重智慧財產與創用 CC：欣賞原創設計之美，正向支持合法創作生態。",
    "skillKey": "beret_luck"
  },
  {
    "id": "eq_off_shield",
    "slot": "offhand",
    "name": "雙重驗證聖盾",
    "spriteKey": "eq_off_shield",
    "price": 250,
    "atkBonus": 0,
    "hpBonus": 20,
    "desc": "藍金科技聖盾，增加 +1 顆心體力且每場戰鬥可免費抵擋 1 次答錯反擊扣血。",
    "eduConcept": "個人資安防護：高強度密碼搭配雙重驗證（2FA），降低帳號被盜風險。",
    "skillKey": "block_wrong_once"
  },
  {
    "id": "eq_cape_ethics",
    "slot": "cape",
    "name": "數位足跡倫理披風",
    "spriteKey": "eq_cape_ethics",
    "price": 280,
    "atkBonus": 1,
    "hpBonus": 10,
    "desc": "皇室紫金邊披風，答對題目金幣獎勵 +25%，並強化攻擊與體力。",
    "eduConcept": "數位足跡與網路禮儀：凡走過必留下軌跡，在網路空間也應守法有禮。",
    "skillKey": "coin_boost_25"
  },
  {
    "id": "eq_cape_pink_ribbon",
    "slot": "cape",
    "name": "櫻粉星願輕披風",
    "spriteKey": "eq_cape_pink_ribbon",
    "price": 300,
    "atkBonus": 1,
    "hpBonus": 20,
    "desc": "柔美蝴蝶結粉紅披風，增加 +1 顆心體力且答對題目金幣獎勵 +20%！",
    "eduConcept": "溫暖科技與數位共融：消弭城鄉與世代數位落差，讓科技充滿人情溫度。",
    "skillKey": "pink_cape_boost"
  }
];

export const QUICK_NOTES = [
  {
    "id": "qn_01",
    "zoneId": "zone_1_energy",
    "text": "💡 考前速記：水力發電零碳排但受降雨枯水期影響，臺灣主要在大甲溪、濁水溪。"
  },
  {
    "id": "qn_02",
    "zoneId": "zone_1_energy",
    "text": "💡 考前速記：火力發電供電最穩定，但燃煤排放大量二氧化碳加劇全球暖化。"
  },
  {
    "id": "qn_03",
    "zoneId": "zone_1_energy",
    "text": "💡 考前速記：核能發電過程幾乎不排碳，但最大難題是核廢料處置與核安風險。"
  },
  {
    "id": "qn_04",
    "zoneId": "zone_1_energy",
    "text": "💡 考前速記：南部日照推太陽能、臺灣海峽推離岸風電，須搭配「儲能系統」調度。"
  }
];

export const QUESTIONS = [
  {
    "id": "u3_z1_01",
    "zoneId": "zone_1_energy",
    "source": "翰林六上探索群島",
    "difficulty": 1,
    "stem": "下列哪一種發電方式屬於低污染、源源不絕的「再生能源（綠能）」？",
    "options": [
      "燃煤與天然氣火力發電",
      "柴油與重油引擎發電",
      "離岸風電與太陽光電",
      "傳統火力與燃油發電"
    ],
    "answerHash": "0026b904245b5a38",
    "explanation": "風力與太陽能屬於大自然中可持續再生的清潔能源。",
    "landmarkId": "lm_green_energy"
  },
  {
    "id": "u3_z1_02",
    "zoneId": "zone_1_energy",
    "source": "翰林六上探索群島",
    "difficulty": 1,
    "stem": "臺灣海峽因為得天獨厚的地理環境，在冬季特別適合發展哪一種綠能發電？",
    "options": [
      "離岸風力發電",
      "核能分裂發電",
      "燃煤火力發電",
      "冰川融水發電"
    ],
    "answerHash": "1ecac8900b9dd78d",
    "explanation": "臺灣海峽在東北季風盛行時具備世界級的優良風場。",
    "landmarkId": "lm_green_energy"
  },
  {
    "id": "u3_z1_03",
    "zoneId": "zone_1_energy",
    "source": "翰林六上探索群島",
    "difficulty": 1,
    "stem": "是非題：再生能源發電雖然環保，但風力和太陽能的發電量容易受到天氣與日夜變化的影響。",
    "options": [
      "✕ 錯誤",
      "○ 正確"
    ],
    "answerHash": "d8470c272f02e7c6",
    "explanation": "綠能具間歇性特性，因此需要搭配儲能設備與智慧電網。",
    "landmarkId": "lm_green_energy"
  },
  {
    "id": "u3_z1_04",
    "zoneId": "zone_1_energy",
    "source": "翰林六上探索群島",
    "difficulty": 2,
    "stem": "下列哪一組能源全部屬於可再生、低排碳的「綠色能源（再生能源）」？",
    "options": [
      "太陽光電、風力發電、地熱發電",
      "燃煤發電、石油發電、天然氣",
      "核能發電、柴油發電、燃煤發電",
      "木炭燃燒、汽油引擎、重油發電組"
    ],
    "answerHash": "f26ef5657aa92f4c",
    "explanation": "太陽能、風力、水力、地熱皆屬大自然可循環補充的再生能源。",
    "landmarkId": "lm_green_energy"
  },
  {
    "id": "u3_z1_05",
    "zoneId": "zone_1_energy",
    "source": "翰林六上探索群島",
    "difficulty": 1,
    "stem": "臺灣南部縣市日照充足，最適合大力推廣哪一種綠色能源？",
    "options": [
      "極地冰川地熱",
      "北極風力發電",
      "太陽光電",
      "雪地聚熱發電"
    ],
    "answerHash": "0699daeecf448d9a",
    "explanation": "中南部日照時間長、光線充足，非常利於太陽光電板發電。",
    "landmarkId": "lm_green_energy"
  },
  {
    "id": "u3_z1_06",
    "zoneId": "zone_1_energy",
    "source": "翰林六上探索群島",
    "difficulty": 1,
    "stem": "在臺灣西部海面上吹風轉動、將風能轉化為電力的發電機組稱為什麼？",
    "options": [
      "地心煤炭機組",
      "太空太陽機組",
      "離岸風電機組",
      "水底核能機組"
    ],
    "answerHash": "fb4bb952d0359fcd",
    "explanation": "設於近海海面上的大型風機稱為離岸風電機組。",
    "landmarkId": "lm_green_energy"
  },
  {
    "id": "u3_z1_07",
    "zoneId": "zone_1_energy",
    "source": "翰林六上探索群島",
    "difficulty": 2,
    "stem": "探險船若想長途航行並減少傳統燃油消耗，最理想的綠色動力改裝方案是？",
    "options": [
      "拆除船舵並改以人力划槳推進船隻",
      "改燒低價重油並加大引擎馬力",
      "全面改用燃煤鍋爐維持高速航行",
      "加裝風力帆與太陽能板輔助動力"
    ],
    "answerHash": "bc269bae16014933",
    "explanation": "整合風力與太陽能等再生動力，能實質減少化石燃料耗用。",
    "landmarkId": "lm_green_energy"
  },
  {
    "id": "u3_z1_08",
    "zoneId": "zone_1_energy",
    "source": "翰林六上探索群島",
    "difficulty": 2,
    "stem": "與傳統燃煤火力發電相比，發展太陽光電、風力與地熱等再生能源最大的環境優勢是什麼？",
    "options": [
      "可持續再生且發電過程碳排極低",
      "建置成本極低且完全不佔用土地空間",
      "發電量全年固定，完全不受天候變化影響",
      "只需少許燃料燃燒即可長時間穩定供電"
    ],
    "answerHash": "68b40d748bfe25ce",
    "explanation": "再生能源潔淨低碳，是減緩全球暖化與降低空汙的關鍵。",
    "landmarkId": "lm_thermal"
  },
  {
    "id": "u3_z1_09",
    "zoneId": "zone_1_energy",
    "source": "翰林六上探索群島",
    "difficulty": 3,
    "stem": "太陽光電與風力發電容易受天氣、日夜與季節影響，因此需要搭配什麼設施以維持供電穩定？",
    "options": [
      "多蓋十座燃煤工廠隨時燒煤支援",
      "把多餘的電力直接排進大海",
      "大型儲能系統與智慧電網調度",
      "要求民眾每天只能開燈一小時"
    ],
    "answerHash": "acc5f18e42cb221f",
    "explanation": "結合儲能電池與智慧電網，能在發電尖峰存電並於離峰調度。",
    "landmarkId": "lm_green_energy"
  },
  {
    "id": "u3_z1_10",
    "zoneId": "zone_1_energy",
    "source": "翰林六上探索群島",
    "difficulty": 2,
    "stem": "臺灣大甲溪、濁水溪流域設有許多水力發電廠，水力發電主要是利用什麼原理產生電力？",
    "options": [
      "透過燃燒河川藻類產生高壓蒸氣推動",
      "利用水中礦物質化學反應釋放電力",
      "引導海水漲退潮直接加熱鍋爐發電",
      "利用水位高低落差推動渦輪機發電"
    ],
    "answerHash": "ba6afb9b7cf8f0e0",
    "explanation": "水力發電透過水位高低落差衝擊水輪機轉動發電。",
    "landmarkId": "lm_hydro"
  },
  {
    "id": "u3_z1_11",
    "zoneId": "zone_1_energy",
    "source": "AI素養情境",
    "difficulty": 2,
    "stem": "水力發電屬於乾淨的再生能源，但在臺灣卻常面臨發電量不穩的挑戰，最主要原因是什麼？",
    "options": [
      "易受枯水期與降雨變化影響",
      "發電過程會排放大量二氧化碳",
      "臺灣缺乏高山與坡度較陡的溪流",
      "渦輪機在夏季高溫時無法運轉"
    ],
    "answerHash": "98f5f448f704114b",
    "explanation": "水力發電看天吃飯，遇到乾旱枯水期時蓄水不足便會影響發電。",
    "landmarkId": "lm_hydro"
  },
  {
    "id": "u3_z1_12",
    "zoneId": "zone_1_energy",
    "source": "AI素養情境",
    "difficulty": 3,
    "stem": "政府在評估是否於溪流興建大型水壩與水力發電廠時，除了供電量外還必須審慎考量什麼問題？",
    "options": [
      "水壩外牆顏色是否符合地方景觀",
      "水庫水面反光是否影響太陽能發電",
      "水庫淹沒區對生態棲地與魚類的影響",
      "下游農田灌溉水溫是否會過於冰涼"
    ],
    "answerHash": "e4a43d793c7bf98a",
    "explanation": "興建水壩雖能發電蓄水，卻可能改變河川自然生態與居民生活空間。",
    "landmarkId": "lm_hydro"
  },
  {
    "id": "u3_z1_13",
    "zoneId": "zone_1_energy",
    "source": "AI素養情境",
    "difficulty": 2,
    "stem": "火力發電廠（燃煤、燃氣）目前仍是臺灣電力重要來源，其主要優點與環境代價分別為何？",
    "options": [
      "供電穩定，但會排放二氧化碳與空汙",
      "過程零碳排，但只能在晴天穩定發電",
      "不產生廢氣，但會留下放射性核廢料",
      "免用進口燃料，但極度依賴降雨量多寡"
    ],
    "answerHash": "31af756e775beef3",
    "explanation": "火力發電穩定度高，卻是溫室氣體與空氣汙染的主要來源之一。",
    "landmarkId": "lm_thermal"
  },
  {
    "id": "u3_z1_14",
    "zoneId": "zone_1_energy",
    "source": "AI素養情境",
    "difficulty": 1,
    "stem": "燃煤火力發電燃燒化石燃料時會大量排放哪一種氣體，進而加劇全球暖化？",
    "options": [
      "氮氣",
      "水蒸氣",
      "臭氧氣體",
      "二氧化碳"
    ],
    "answerHash": "92449a7b688d9661",
    "explanation": "燃燒煤炭與石油排放大量二氧化碳，使地球溫室效應加劇。",
    "landmarkId": "lm_thermal"
  },
  {
    "id": "u3_z1_15",
    "zoneId": "zone_1_energy",
    "source": "AI素養情境",
    "difficulty": 2,
    "stem": "核能發電廠發電效率極高且幾乎不排碳，但社會對核能仍存在重大爭議的核心原因是？",
    "options": [
      "核廢料難處置，且須防核安風險",
      "燃料消耗極快，須每日大量卡車補煤",
      "發電碳排過高，比燃煤更易造成酸雨",
      "僅能在強風或日照充足時才能夠運轉"
    ],
    "answerHash": "dd6b6ce453e9d1d7",
    "explanation": "高放射性核廢料長久保存與核電廠安全風險，是核能最大難題。",
    "landmarkId": "lm_nuclear"
  },
  {
    "id": "u3_z1_16",
    "zoneId": "zone_1_energy",
    "source": "AI素養情境",
    "difficulty": 3,
    "stem": "小軒整理了「火力發電」與「核能發電」的比較表，下列哪一項敘述最正確？",
    "options": [
      "火力與核能發電都屬於可自然再生的綠能",
      "兩種發電方式都須看季風與日照決定電量",
      "火力碳排較高；核能碳排低但有核廢料難題",
      "核能會製造大量黑煙霧霾，火力則完全零汙染"
    ],
    "answerHash": "503f54199afe4150",
    "explanation": "火力的難題是碳排與空汙，核能則是核廢料處理與輻射安全。",
    "landmarkId": "lm_nuclear"
  },
  {
    "id": "u3_z1_17",
    "zoneId": "zone_1_energy",
    "source": "AI素養情境",
    "difficulty": 1,
    "stem": "是非題：核能發電因為是利用核分裂產生熱能，所以發電過程會排放比燃煤火力發電更多的二氧化碳。",
    "options": [
      "✕ 錯誤",
      "○ 正確"
    ],
    "answerHash": "156ab45a64483aa6",
    "explanation": "核能發電過程幾乎不排放二氧化碳，主要風險在於核廢料與安全。",
    "landmarkId": "lm_nuclear"
  },
  {
    "id": "u3_z1_18",
    "zoneId": "zone_1_energy",
    "source": "AI素養情境",
    "difficulty": 2,
    "stem": "臺灣積極推動「能源轉型」，計畫逐步提高太陽能與離岸風電比例、降低燃煤依賴，主要目的是？",
    "options": [
      "大幅降低電價並全面淘汰所有水力電廠",
      "在西部沿海全面填海造陸興建大型工廠",
      "讓家庭電器不需插電即可長時間自動運作",
      "減少溫室氣體與空汙，提升能源永續發展"
    ],
    "answerHash": "6c6ea906cbb8fe57",
    "explanation": "能源轉型是為了減碳抗暖化並提升潔淨自主的發電比例。",
    "landmarkId": "lm_green_energy"
  },
  {
    "id": "u3_z1_19",
    "zoneId": "zone_1_energy",
    "source": "AI素養情境",
    "difficulty": 2,
    "stem": "如果一個國家的電力過度依賴進口煤炭與天然氣，最可能面臨哪一種國家安全與生活風險？",
    "options": [
      "國際燃料漲價或斷供時衝擊電價",
      "國內水庫與河川水量會因此迅速乾涸",
      "太陽能與風力發電設備會同時停止運作",
      "各地家庭電表與網路連線將全面自動失效"
    ],
    "answerHash": "8c768494f49a5140",
    "explanation": "發展本土再生能源能降低對進口化石燃料的依賴，強化能源韌性。",
    "landmarkId": "lm_green_energy"
  },
  {
    "id": "u3_z1_20",
    "zoneId": "zone_1_energy",
    "source": "AI素養情境",
    "difficulty": 3,
    "stem": "目前全球發電仍沒有「十全十美、完全零缺點」的單一發電方式，因此臺灣電力規劃應採取何種策略？",
    "options": [
      "只保留單一大型燃煤電廠供應全臺用電",
      "全面改用低價重油發電以壓低電費成本",
      "多元能源互補，並結合節能與智慧電網",
      "立刻關閉所有電廠以徹底達到零碳排放"
    ],
    "answerHash": "790b2d0200496ab7",
    "explanation": "各種發電各有優缺點，唯有多元配置、加速綠能與全民節電才能平衡永續。",
    "landmarkId": "lm_thermal"
  }
];
