import './styles.css';
import {
  HEROES,
  LANDMARKS,
  NPCS,
  SHOP_EQUIPMENT,
  QUICK_NOTES,
  QUESTIONS,
  u3HashAnswer
} from './data/chapter1Data.js';
import { soundEngine } from './audio/sfx.js';
import { Engine3D } from './game3d/engine3d.js';
import { ART_PATHS } from './game3d/artAssets.js';

const SAVE_KEY = 'social_heroes_3d_ch1_save_v1';
const BUFFER_BASE_MS = 2500;
const CRIT_BASE_MS = 6500;
const FAST_BASE_MS = 12500;

const state = {
  started: false,
  playerName: '冒險勇者',
  heroId: 'zhen',
  stats: { pAtk: 5, pHp: 5, pFocus: 6, pLuck: 4 },
  level: 1,
  exp: 0,
  hp: 90,
  coins: 40,
  ownedEquip: [],
  equipped: { weapon: null, head: null, offhand: null, cape: null },
  readLandmarks: new Set(),
  foundNotes: new Set(),
  questionStats: {},
  recentQIds: [],
  bossDefeated: false,
  answeredTotal: 0,
  correctTotal: 0,
  startTimeMs: Date.now()
};

// DOM references
const el = {
  canvas: document.getElementById('gameCanvas'),
  minimap: document.getElementById('minimapCanvas'),
  hudHeroBadge: document.getElementById('hudHeroBadge'),
  hudHeroPortrait: document.getElementById('hudHeroPortrait'),
  hudHeroName: document.getElementById('hudHeroName'),
  hudLevel: document.getElementById('hudLevel'),
  hudHearts: document.getElementById('hudHearts'),
  hudCoins: document.getElementById('hudCoins'),
  hudLandmarks: document.getElementById('hudLandmarks'),
  hudBossState: document.getElementById('hudBossState'),
  hudQuestBanner: document.getElementById('hudQuestBanner'),
  toastStack: document.getElementById('toastStack'),
  interactPromptWrap: document.getElementById('interactPromptWrap'),
  interactPromptText: document.getElementById('interactPromptText'),
  btnInteractPrompt: document.getElementById('btnInteractPrompt'),
  btnTouchInteract: document.getElementById('btnTouchInteract'),
  btnTouchAttack: document.getElementById('btnTouchAttack'),
  skillAimPad: document.getElementById('skillAimPad'),
  skillCancelZone: document.getElementById('skillCancelZone'),
  joystickZone: document.getElementById('joystickZone'),
  joystickBase: document.getElementById('joystickBase'),
  joystickKnob: document.getElementById('joystickKnob'),
  btnCamToggle: document.getElementById('btnCamToggle'),
  btnLightPreset: document.getElementById('btnLightPreset'),
  btnCodex: document.getElementById('btnCodex'),
  btnShopHud: document.getElementById('btnShopHud'),
  btnSound: document.getElementById('btnSound'),
  btnJoyToggle: document.getElementById('btnJoyToggle'),
  titleDialog: document.getElementById('titleDialog'),
  heroPickerGrid: document.getElementById('heroPickerGrid'),
  statsBarsGrid: document.getElementById('statsBarsGrid'),
  btnRerollStats: document.getElementById('btnRerollStats'),
  playerNicknameInput: document.getElementById('playerNicknameInput'),
  btnStartAdventure: document.getElementById('btnStartAdventure'),
  landmarkDialog: document.getElementById('landmarkDialog'),
  landmarkCategory: document.getElementById('landmarkCategory'),
  landmarkTitle: document.getElementById('landmarkTitle'),
  landmarkSummary: document.getElementById('landmarkSummary'),
  landmarkPros: document.getElementById('landmarkPros'),
  landmarkCons: document.getElementById('landmarkCons'),
  landmarkExamTip: document.getElementById('landmarkExamTip'),
  btnSpeakLandmark: document.getElementById('btnSpeakLandmark'),
  quizDialog: document.getElementById('quizDialog'),
  quizMonsterBadge: document.getElementById('quizMonsterBadge'),
  quizMonsterName: document.getElementById('quizMonsterName'),
  quizMonsterHpText: document.getElementById('quizMonsterHpText'),
  quizMonsterHpFill: document.getElementById('quizMonsterHpFill'),
  quizTimerLabel: document.getElementById('quizTimerLabel'),
  quizTimerFill: document.getElementById('quizTimerFill'),
  quizStem: document.getElementById('quizStem'),
  quizEquipHint: document.getElementById('quizEquipHint'),
  quizOptionsList: document.getElementById('quizOptionsList'),
  quizFeedbackBox: document.getElementById('quizFeedbackBox'),
  quizFeedbackHeadline: document.getElementById('quizFeedbackHeadline'),
  quizFeedbackExplain: document.getElementById('quizFeedbackExplain'),
  btnUseMagnifier: document.getElementById('btnUseMagnifier'),
  btnQuizRetreat: document.getElementById('btnQuizRetreat'),
  btnQuizContinue: document.getElementById('btnQuizContinue'),
  npcDialog: document.getElementById('npcDialog'),
  npcRoleChip: document.getElementById('npcRoleChip'),
  npcNameTitle: document.getElementById('npcNameTitle'),
  npcSpeechText: document.getElementById('npcSpeechText'),
  btnNpcAction: document.getElementById('btnNpcAction'),
  btnNpcNext: document.getElementById('btnNpcNext'),
  shopDialog: document.getElementById('shopDialog'),
  shopCoinDisplay: document.getElementById('shopCoinDisplay'),
  shopItemsGrid: document.getElementById('shopItemsGrid'),
  btnBuyPotion: document.getElementById('btnBuyPotion'),
  codexDialog: document.getElementById('codexDialog'),
  codexLandmarksList: document.getElementById('codexLandmarksList'),
  codexNotesList: document.getElementById('codexNotesList'),
  victoryDialog: document.getElementById('victoryDialog'),
  victoryStatsGrid: document.getElementById('victoryStatsGrid'),
  btnVictoryContinueExplore: document.getElementById('btnVictoryContinueExplore'),
  btnVictoryRestart: document.getElementById('btnVictoryRestart')
};

// Derived player stats
function getMaxHp() {
  let bonus = 0;
  for (const eqId of Object.values(state.equipped)) {
    const eq = SHOP_EQUIPMENT.find((e) => e.id === eqId);
    if (eq) bonus += eq.hpBonus || 0;
  }
  return 50 + state.stats.pHp * 10 + (state.level - 1) * 10 + bonus;
}

function getPlayerAtk() {
  let bonus = 0;
  for (const eqId of Object.values(state.equipped)) {
    const eq = SHOP_EQUIPMENT.find((e) => e.id === eqId);
    if (eq) bonus += eq.atkBonus || 0;
  }
  return 10 + state.stats.pAtk * 2 + (state.level - 1) * 2 + bonus;
}

function getFocusBonusMs() {
  let extra = (state.stats.pFocus - 4) * 350;
  if (state.equipped.weapon === 'eq_wpn_ai_saber') extra += 1500;
  if (state.equipped.weapon === 'eq_wpn_star_wand') extra += 1000;
  return extra;
}

function getCoinMultiplier() {
  let mult = 1 + (state.stats.pLuck - 3) * 0.05;
  if (state.equipped.head === 'eq_head_star_beret') mult += 0.15;
  if (state.equipped.cape === 'eq_cape_ethics') mult += 0.25;
  if (state.equipped.cape === 'eq_cape_pink_ribbon') mult += 0.2;
  return mult;
}

function isBossUnlocked() {
  return state.readLandmarks.size >= 2;
}

function isPortalUnlocked() {
  return state.bossDefeated;
}

function addExp(amount) {
  state.exp += amount;
  const needed = state.level * 50;
  if (state.exp >= needed) {
    state.exp -= needed;
    state.level += 1;
    state.hp = getMaxHp();
    soundEngine.playVictory();
    showToast(`🌟 升級了！目前 Lv.${state.level}，體力全滿！`);
  }
}

function showToast(msg) {
  const div = document.createElement('div');
  div.className = 'toast-item';
  div.textContent = msg;
  el.toastStack.appendChild(div);
  setTimeout(() => {
    div.remove();
  }, 3200);
}

function saveProgress() {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        playerName: state.playerName,
        heroId: state.heroId,
        stats: state.stats,
        level: state.level,
        exp: state.exp,
        hp: state.hp,
        coins: state.coins,
        ownedEquip: state.ownedEquip,
        equipped: state.equipped,
        readLandmarks: [...state.readLandmarks],
        foundNotes: [...state.foundNotes],
        bossDefeated: state.bossDefeated,
        answeredTotal: state.answeredTotal,
        correctTotal: state.correctTotal
      })
    );
  } catch {
    // Ignore storage quota issues
  }
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (d.heroId) state.heroId = d.heroId;
    if (d.playerName) state.playerName = d.playerName;
    if (d.stats) state.stats = d.stats;
    if (typeof d.level === 'number') state.level = d.level;
    if (typeof d.exp === 'number') state.exp = d.exp;
    if (typeof d.coins === 'number') state.coins = d.coins;
    if (Array.isArray(d.ownedEquip)) state.ownedEquip = d.ownedEquip;
    if (d.equipped) state.equipped = d.equipped;
    if (Array.isArray(d.readLandmarks)) state.readLandmarks = new Set(d.readLandmarks);
    if (Array.isArray(d.foundNotes)) state.foundNotes = new Set(d.foundNotes);
    if (typeof d.hp === 'number') state.hp = Math.min(getMaxHp(), Math.max(10, d.hp));
    if (typeof d.bossDefeated === 'boolean') state.bossDefeated = d.bossDefeated;
    if (typeof d.answeredTotal === 'number') state.answeredTotal = d.answeredTotal;
    if (typeof d.correctTotal === 'number') state.correctTotal = d.correctTotal;
    return true;
  } catch {
    return false;
  }
}

function updateHud() {
  const hero = HEROES.find((h) => h.id === state.heroId) || HEROES[0];
  if (el.hudHeroPortrait) {
    el.hudHeroPortrait.src = ART_PATHS.PORTRAITS[hero.id] || ART_PATHS.PORTRAITS.zhen;
  }
  el.hudHeroBadge.style.background = `linear-gradient(135deg, ${hero.color}, ${hero.accentColor})`;
  el.hudHeroName.textContent = state.playerName || hero.fullName;
  el.hudLevel.textContent = `Lv.${state.level}`;

  const maxHp = getMaxHp();
  const totalHearts = Math.ceil(maxHp / 20);
  let heartsHtml = '';
  for (let i = 0; i < totalHearts; i++) {
    const heartVal = state.hp - i * 20;
    if (heartVal >= 15) heartsHtml += '❤️';
    else if (heartVal >= 5) heartsHtml += '🩷';
    else heartsHtml += '🤍';
  }
  el.hudHearts.textContent = heartsHtml;
  el.hudHearts.setAttribute('aria-label', `生命值 ${state.hp} / ${maxHp}`);

  el.hudCoins.textContent = `🪙 ${state.coins}`;
  el.hudLandmarks.textContent = `📖 地標 ${state.readLandmarks.size}/4`;

  if (state.bossDefeated) {
    el.hudBossState.textContent = '🌀 傳送陣已開啟';
    el.hudQuestBanner.textContent = '🎉 已擊敗雙子巨像！前往東北方發光傳送陣通關！';
  } else if (isBossUnlocked()) {
    el.hudBossState.textContent = '⚔️ 結界已解除';
    el.hudQuestBanner.textContent = '⚔️ 結界已破除！前往東南方挑戰「能源失衡雙子巨像」！';
  } else {
    el.hudBossState.textContent = '🛡️ 結界未解';
    el.hudQuestBanner.textContent = `🎯 任務：閱讀 ${state.readLandmarks.size}/2 座發電廠地標解除 Boss 結界！`;
  }
}

// Engine Initialization
const engine = new Engine3D(el.canvas, {
  getEquippedWeapon: () => state.equipped.weapon,
  getPlayerAtk,
  isBossUnlocked,
  isPortalUnlocked,
  getReadLandmarks: () => state.readLandmarks,
  onSlashSfx: () => soundEngine.playSlash(),
  onNearestPrompt: (prompt) => {
    if (prompt && state.started) {
      el.interactPromptWrap.hidden = false;
      el.interactPromptText.textContent = prompt.label;
      el.btnTouchInteract.hidden = false;
    } else {
      el.interactPromptWrap.hidden = true;
      el.btnTouchInteract.hidden = true;
    }
  },
  onTriggerLandmark: (lmId) => openLandmarkModal(lmId),
  onTriggerNpc: (npcId) => openNpcModal(npcId),
  onOpenShop: () => openShopModal(),
  onOpenChest: (c) => {
    soundEngine.playPickup();
    state.coins += c.coins;
    state.hp = Math.min(getMaxHp(), state.hp + 20);
    const unseenNote = QUICK_NOTES.find((n) => !state.foundNotes.has(n.id));
    if (unseenNote) {
      state.foundNotes.add(unseenNote.id);
      showToast(`📦 開啟寶箱！獲得 🪙 ${c.coins} 與新考前速記！`);
    } else {
      showToast(`📦 開啟寶箱！獲得 🪙 ${c.coins} 與 ❤️ 回復！`);
    }
    updateHud();
    saveProgress();
  },
  onBushCut: () => {
    if (Math.random() < 0.25) {
      const unseenNote = QUICK_NOTES.find((n) => !state.foundNotes.has(n.id));
      if (unseenNote) {
        state.foundNotes.add(unseenNote.id);
        showToast('📝 在草叢發現考前速記紙條！已收錄圖鑑！');
      }
    }
  },
  onPickup: (type, amount) => {
    soundEngine.playPickup();
    if (type === 'heart') {
      state.hp = Math.min(getMaxHp(), state.hp + amount);
      showToast('❤️ 回復 1 顆愛心！');
    } else {
      const gained = Math.round(amount * getCoinMultiplier());
      state.coins += gained;
      showToast(`🪙 獲得 ${gained} 知識金幣！`);
    }
    updateHud();
    saveProgress();
  },
  onPhysicalHit: (m, dmg) => {
    soundEngine.playHit(false);
    showToast(`⚔️ 補刀命中「${m.def.name}」造成 ${dmg} 傷害！`);
  },
  onMonsterDefeated: (m) => {
    soundEngine.playVictory();
    addExp(m.def.exp || 20);
    if (m.isBoss) {
      state.bossDefeated = true;
      showToast('🏆 擊敗「能源失衡雙子巨像」！東北方傳送陣已開啟！');
    } else {
      showToast(`✨ 擊敗「${m.def.name}」！獲得 EXP +${m.def.exp}`);
    }
    updateHud();
    saveProgress();
  },
  onBossLockedHit: () => {
    soundEngine.playWrong();
    showToast(`🛡️ Boss 結界防護中！請先閱讀至少 2 座發電廠地標（目前 ${state.readLandmarks.size}/2）`);
  },
  onPlayerHurt: (dmg, sourceName) => {
    soundEngine.playHurt();
    state.hp = Math.max(0, state.hp - dmg);
    showToast(`💥 被「${sourceName}」擦撞，扣半顆愛心！`);
    if (state.hp <= 0) {
      state.hp = getMaxHp();
      engine.resetWorldEntities();
      showToast('💫 體力耗盡，已安全傳送回入口並回復全部愛心！');
    }
    updateHud();
  },
  onTriggerQuiz: (monster) => openQuizCombat(monster),
  onEnterPortal: () => openVictoryModal()
});

// Title & Hero Creation
function rollBalancedStats() {
  const arr = [3, 3, 3, 3];
  let rem = 8; // sum = 12 + 8 = 20
  while (rem > 0) {
    const idx = Math.floor(Math.random() * 4);
    if (arr[idx] < 8) {
      arr[idx] += 1;
      rem -= 1;
    }
  }
  state.stats = { pAtk: arr[0], pHp: arr[1], pFocus: arr[2], pLuck: arr[3] };
}

function renderTitleModal() {
  el.heroPickerGrid.innerHTML = '';
  for (const h of HEROES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `hero-choice-card ${state.heroId === h.id ? 'is-selected' : ''}`;
    btn.innerHTML = `
      <div class="hero-choice-head">
        <img class="hero-choice-portrait" src="${ART_PATHS.PORTRAITS[h.id] || ART_PATHS.PORTRAITS.zhen}" alt="">
        <div>
          <div class="hero-choice-title">${h.fullName}</div>
          <div class="hero-choice-role">${h.archetype}</div>
        </div>
      </div>
      <div class="hero-choice-desc">${h.desc}</div>
    `;
    btn.addEventListener('click', () => {
      soundEngine.playCursor();
      const prevDefaultNames = new Set(HEROES.map((x) => x.fullName));
      if (prevDefaultNames.has(el.playerNicknameInput.value.trim())) {
        el.playerNicknameInput.value = h.fullName;
      }
      state.heroId = h.id;
      state.stats = {
        pAtk: h.baseStats.pAtk + 1,
        pHp: h.baseStats.pHp + 1,
        pFocus: h.baseStats.pFocus + 1,
        pLuck: h.baseStats.pLuck + 1
      };
      engine.rebuildHero(state.heroId, state.equipped);
      renderTitleModal();
    });
    el.heroPickerGrid.appendChild(btn);
  }

  const statDefs = [
    { key: 'pAtk', label: '⚔️ 攻擊力' },
    { key: 'pHp', label: '❤️ 體力值' },
    { key: 'pFocus', label: '⚡ 專注力' },
    { key: 'pLuck', label: '🍀 幸運值' }
  ];
  el.statsBarsGrid.innerHTML = '';
  for (const sd of statDefs) {
    const val = state.stats[sd.key];
    const div = document.createElement('div');
    div.className = 'stat-box';
    div.innerHTML = `
      <div class="stat-box-label">${sd.label} (${val})</div>
      <div class="stat-box-stars">${'★'.repeat(val)}${'☆'.repeat(8 - val)}</div>
    `;
    el.statsBarsGrid.appendChild(div);
  }
}

el.btnRerollStats.addEventListener('click', () => {
  soundEngine.playCursor();
  rollBalancedStats();
  renderTitleModal();
});

el.btnStartAdventure.addEventListener('click', () => {
  soundEngine.ensureCtx();
  soundEngine.startBgm();
  soundEngine.playVictory();
  const nick = el.playerNicknameInput.value.trim();
  const hero = HEROES.find((h) => h.id === state.heroId) || HEROES[0];
  state.playerName = nick || hero.fullName;
  state.hp = getMaxHp();
  state.started = true;
  state.startTimeMs = Date.now();
  el.titleDialog.close();
  engine.paused = false;
  engine.rebuildHero(state.heroId, state.equipped);
  updateHud();
  saveProgress();
  showToast('🌟 歡迎來到 3D 能源動力谷！前往探索 4 座發電廠吧！');
});

// Landmark Modal
let currentLandmark = null;
function openLandmarkModal(lmId) {
  const lm = LANDMARKS.find((l) => l.id === lmId);
  if (!lm) return;
  currentLandmark = lm;
  engine.paused = true;
  soundEngine.playCodex();

  el.landmarkCategory.textContent = lm.category;
  el.landmarkTitle.textContent = lm.title;
  el.landmarkSummary.textContent = lm.summary;
  el.landmarkPros.textContent = lm.pros;
  el.landmarkCons.textContent = lm.cons;
  el.landmarkExamTip.textContent = lm.examTip;

  const isFirst = !state.readLandmarks.has(lm.id);
  const wasUnlocked = isBossUnlocked();
  state.readLandmarks.add(lm.id);
  if (isFirst) {
    state.coins += 15;
    addExp(12);
    showToast(`📖 初次收錄「${lm.title}」！獲得 🪙 15 金幣！`);
    if (!wasUnlocked && isBossUnlocked()) {
      setTimeout(() => {
        soundEngine.playShieldBreak();
        showToast('💥 已讀滿 2 座地標！Boss「能源失衡雙子巨像」結界已碎裂！');
      }, 650);
    }
  }
  updateHud();
  saveProgress();
  el.landmarkDialog.showModal();
  el.landmarkDialog.querySelector('.dialog-scroll').scrollTop = 0;
}

el.btnSpeakLandmark.addEventListener('click', () => {
  if (!currentLandmark) return;
  soundEngine.speak(
    `${currentLandmark.title}。${currentLandmark.summary} 優點是：${currentLandmark.pros} 限制與代價是：${currentLandmark.cons} 考點提示：${currentLandmark.examTip}`
  );
});

el.landmarkDialog.addEventListener('close', () => {
  el.landmarkDialog.returnValue = '';
  soundEngine.stopSpeech();
  engine.invulnTimer = Math.max(engine.invulnTimer, 1.2);
  engine.paused = false;
});

// QUIZ_FREEZE Combat System
let activeBattle = null;
let quizRafId = null;

function pickWeightedQuestion() {
  let pool = QUESTIONS.filter((q) => !state.recentQIds.includes(q.id));
  if (!pool.length) pool = QUESTIONS;
  const weights = pool.map((q) => {
    const st = state.questionStats[q.id];
    if (!st || !st.seen) return 3;
    if (st.wrong > 0 && st.streak < 2) return 4;
    if (st.streak >= 2) return 0.25;
    return 1;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[0];
}

function openQuizCombat(monster) {
  const q = pickWeightedQuestion();
  state.recentQIds.push(q.id);
  if (state.recentQIds.length > 8) state.recentQIds.shift();

  activeBattle = {
    monster,
    question: q,
    openedAt: performance.now(),
    answered: false,
    shieldUsed: false,
    magnifierUsed: false
  };

  el.quizMonsterBadge.textContent = monster.isBoss ? '👑 BOSS 決戰・QUIZ_FREEZE' : '⚡ 劍氣聚氣・QUIZ_FREEZE';
  el.quizMonsterName.textContent = monster.def.name;
  updateQuizMonsterHp(monster);

  el.quizStem.textContent = q.stem;

  if (state.equipped.head === 'eq_head_ar') {
    const lm = LANDMARKS.find((l) => l.id === q.landmarkId);
    el.quizEquipHint.hidden = false;
    el.quizEquipHint.textContent = `🥽 AR 極光風鏡提示：難度 ${'★'.repeat(q.difficulty || 1)}｜關聯地標：${lm ? lm.title : '綜合能源'}`;
  } else {
    el.quizEquipHint.hidden = true;
  }

  el.quizFeedbackBox.hidden = true;
  el.btnQuizContinue.hidden = true;
  el.btnQuizRetreat.hidden = false;
  el.btnUseMagnifier.hidden = state.equipped.weapon !== 'eq_wpn_magnifier';
  el.btnUseMagnifier.disabled = false;

  renderQuizOptions(q);
  el.quizDialog.showModal();
  startQuizTimerLoop();
}

function updateQuizMonsterHp(m) {
  el.quizMonsterHpText.textContent = `HP ${m.hp} / ${m.maxHp}`;
  el.quizMonsterHpFill.style.width = `${Math.max(0, (m.hp / m.maxHp) * 100)}%`;
}

function renderQuizOptions(q) {
  el.quizOptionsList.innerHTML = '';
  q.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-option-btn';
    btn.disabled = true; // Anti-guessing 2.5s lock!
    btn.dataset.optIndex = String(idx);
    btn.textContent = `${['A', 'B', 'C', 'D'][idx]}. ${opt}`;
    btn.addEventListener('click', () => handleQuizAnswer(opt, btn));
    el.quizOptionsList.appendChild(btn);
  });
}

function startQuizTimerLoop() {
  if (quizRafId) cancelAnimationFrame(quizRafId);
  const bonusMs = getFocusBonusMs();
  const critWindow = CRIT_BASE_MS + bonusMs;
  const fastWindow = FAST_BASE_MS + bonusMs;

  const tick = (now) => {
    if (!activeBattle || activeBattle.answered) return;
    const elapsed = now - activeBattle.openedAt;

    if (elapsed < BUFFER_BASE_MS) {
      const rem = ((BUFFER_BASE_MS - elapsed) / 1000).toFixed(1);
      el.quizTimerLabel.textContent = `⏳ 讀題緩衝中... ${rem}s（防盲猜鎖定）`;
      el.quizTimerFill.style.width = `${(elapsed / BUFFER_BASE_MS) * 100}%`;
      el.quizTimerFill.style.background = '#94a3b8';
    } else {
      for (const b of el.quizOptionsList.querySelectorAll('button')) {
        if (!b.dataset.eliminated) b.disabled = false;
      }
      const afterBuf = elapsed - BUFFER_BASE_MS;
      if (afterBuf <= critWindow) {
        const pct = Math.max(0, 1 - afterBuf / critWindow) * 100;
        el.quizTimerLabel.textContent = '🔥 極速會心一擊聚氣中！（傷害 2.2x）';
        el.quizTimerFill.style.width = `${pct}%`;
        el.quizTimerFill.style.background = 'linear-gradient(90deg, #f59e0b, #ef4444)';
      } else if (afterBuf <= fastWindow) {
        const pct = Math.max(0, 1 - (afterBuf - critWindow) / (fastWindow - critWindow)) * 100;
        el.quizTimerLabel.textContent = '⚡ 流暢斬擊區間！（傷害 1.6x）';
        el.quizTimerFill.style.width = `${pct}%`;
        el.quizTimerFill.style.background = 'linear-gradient(90deg, #0284c7, #22c55e)';
      } else {
        el.quizTimerLabel.textContent = '🛡️ 穩健思考作答區間（傷害 1.2x）';
        el.quizTimerFill.style.width = '100%';
        el.quizTimerFill.style.background = '#0f766e';
      }
    }
    quizRafId = requestAnimationFrame(tick);
  };
  quizRafId = requestAnimationFrame(tick);
}

el.btnUseMagnifier.addEventListener('click', () => {
  if (!activeBattle || activeBattle.answered || activeBattle.magnifierUsed) return;
  activeBattle.magnifierUsed = true;
  el.btnUseMagnifier.disabled = true;
  soundEngine.playCursor();
  const q = activeBattle.question;
  const wrongBtns = [...el.quizOptionsList.querySelectorAll('button')].filter(
    (b) => u3HashAnswer(q.id, q.options[Number(b.dataset.optIndex)]) !== q.answerHash
  );
  const toEliminate = wrongBtns.slice(0, Math.min(2, Math.max(1, wrongBtns.length - 1)));
  for (const wb of toEliminate) {
    wb.dataset.eliminated = '1';
    wb.disabled = true;
    wb.style.textDecoration = 'line-through';
  }
  showToast('🔍 放大鏡錘發動！已排除錯誤選項！');
});

function handleQuizAnswer(selectedOpt, btnEl) {
  if (!activeBattle || activeBattle.answered) return;
  const elapsed = performance.now() - activeBattle.openedAt;
  if (elapsed < BUFFER_BASE_MS) return;

  activeBattle.answered = true;
  cancelAnimationFrame(quizRafId);

  const q = activeBattle.question;
  const m = activeBattle.monster;
  const isCorrect = u3HashAnswer(q.id, selectedOpt) === q.answerHash;

  state.answeredTotal += 1;
  if (!state.questionStats[q.id]) state.questionStats[q.id] = { seen: true, correct: 0, wrong: 0, streak: 0 };
  state.questionStats[q.id].seen = true;

  for (const b of el.quizOptionsList.querySelectorAll('button')) {
    b.disabled = true;
    const optText = q.options[Number(b.dataset.optIndex)];
    if (u3HashAnswer(q.id, optText) === q.answerHash) b.classList.add('is-correct');
  }

  el.quizFeedbackBox.hidden = false;
  el.btnUseMagnifier.hidden = true;
  el.btnQuizRetreat.hidden = true;

  if (isCorrect) {
    state.correctTotal += 1;
    state.questionStats[q.id].correct += 1;
    state.questionStats[q.id].streak += 1;

    const bonusMs = getFocusBonusMs();
    const afterBuf = elapsed - BUFFER_BASE_MS;
    let mult = 1.2;
    let label = '⚔️ 穩健命中';
    let isCrit = false;
    if (afterBuf <= CRIT_BASE_MS + bonusMs) {
      mult = 2.2;
      label = '🔥 極速會心一擊';
      isCrit = true;
    } else if (afterBuf <= FAST_BASE_MS + bonusMs) {
      mult = 1.6;
      label = '⚡ 流暢劍氣斬';
    }

    const dmg = Math.round(getPlayerAtk() * 2.1 * mult);
    m.hp = Math.max(0, m.hp - dmg);
    updateQuizMonsterHp(m);
    soundEngine.playHit(isCrit);

    el.quizFeedbackHeadline.textContent = `${label}！造成 ${dmg} 點知識傷害！`;
    el.quizFeedbackHeadline.style.color = '#15803d';
    el.quizFeedbackExplain.textContent = `💡 解析：${q.explanation}`;

    if (m.hp <= 0) {
      el.btnQuizContinue.textContent = '✨ 收服勝利！';
    } else if (m.hp <= 15) {
      el.btnQuizContinue.textContent = '⚔️ 怪物殘血！返回地圖可直接補刀';
    } else {
      el.btnQuizContinue.textContent = '繼續戰鬥 ▶';
    }
    el.btnQuizContinue.hidden = false;
  } else {
    btnEl.classList.add('is-wrong');
    state.questionStats[q.id].wrong += 1;
    state.questionStats[q.id].streak = 0;
    soundEngine.playWrong();

    if (state.equipped.offhand === 'eq_off_shield' && !activeBattle.shieldUsed) {
      activeBattle.shieldUsed = true;
      el.quizFeedbackHeadline.textContent = '🛡️ 答錯了！但「雙重驗證聖盾」幫你擋下反擊！';
      el.quizFeedbackHeadline.style.color = '#0369a1';
    } else {
      const counterDmg = m.isBoss ? 15 : 10;
      state.hp = Math.max(0, state.hp - counterDmg);
      el.quizFeedbackHeadline.textContent = `💥 答錯反擊！受到 ${counterDmg} 點傷害！`;
      el.quizFeedbackHeadline.style.color = '#be123c';
    }
    el.quizFeedbackExplain.textContent = `💡 正確觀念：${q.explanation}`;
    el.btnQuizContinue.textContent = state.hp <= 0 ? '💫 重整旗鼓' : '繼續戰鬥 ▶';
    el.btnQuizContinue.hidden = false;
    updateHud();
  }
  saveProgress();
}

el.btnQuizContinue.addEventListener('click', () => {
  if (!activeBattle) return;
  const m = activeBattle.monster;
  el.quizDialog.close();
  engine.quizFreeze = false;

  if (state.hp <= 0) {
    state.hp = getMaxHp();
    engine.resetWorldEntities();
    showToast('💫 體力耗盡，已安全傳送回入口並回復全部愛心！');
    updateHud();
  } else if (m.hp <= 0) {
    engine.defeatMonster(m);
  }
  activeBattle = null;
});

el.btnQuizRetreat.addEventListener('click', () => {
  cancelAnimationFrame(quizRafId);
  activeBattle = null;
  el.quizDialog.close();
  engine.quizFreeze = false;
  engine.invulnTimer = 1.5;
  showToast('🏃 已暫時撤退！');
});

el.quizDialog.addEventListener('cancel', (e) => {
  e.preventDefault();
});

el.quizDialog.addEventListener('close', () => {
  el.quizDialog.returnValue = '';
});

// NPC Dialog
let activeNpc = null;
let npcLineIdx = 0;

function openNpcModal(npcId) {
  const npc = NPCS.find((n) => n.id === npcId);
  if (!npc) return;
  activeNpc = npc;
  npcLineIdx = 0;
  engine.paused = true;
  soundEngine.playCursor();
  renderNpcLine();
  el.npcDialog.showModal();
}

function renderNpcLine() {
  if (!activeNpc) return;
  el.npcRoleChip.textContent = activeNpc.roleTitle;
  el.npcNameTitle.textContent = activeNpc.name;
  el.npcSpeechText.textContent = activeNpc.lines[npcLineIdx];
  el.btnNpcAction.hidden = activeNpc.id !== 'npc_supplier';
  el.btnNpcNext.textContent = npcLineIdx + 1 < activeNpc.lines.length ? '下一句 ▶' : '結束對話';
}

el.btnNpcNext.addEventListener('click', () => {
  if (!activeNpc) return;
  soundEngine.playCursor();
  if (npcLineIdx + 1 < activeNpc.lines.length) {
    npcLineIdx += 1;
    renderNpcLine();
  } else {
    el.npcDialog.close();
  }
});

el.btnNpcAction.addEventListener('click', () => {
  el.npcDialog.close();
  openShopModal();
});

el.npcDialog.addEventListener('close', () => {
  el.npcDialog.returnValue = '';
  activeNpc = null;
  engine.invulnTimer = Math.max(engine.invulnTimer, 1.2);
  engine.paused = false;
});

// Shop & Equipment Modal
function openShopModal() {
  engine.paused = true;
  soundEngine.playCursor();
  renderShop();
  el.shopDialog.showModal();
  el.shopDialog.querySelector('.dialog-scroll').scrollTop = 0;
}

function renderShop() {
  el.shopCoinDisplay.textContent = `🪙 ${state.coins}`;
  el.shopItemsGrid.innerHTML = '';
  const slotLabels = { weapon: '武器', head: '頭部', offhand: '副手', cape: '披風' };

  for (const item of SHOP_EQUIPMENT) {
    const owned = state.ownedEquip.includes(item.id);
    const equipped = state.equipped[item.slot] === item.id;
    const card = document.createElement('div');
    card.className = 'shop-item-card';
    card.innerHTML = `
      <span class="shop-slot-tag">${slotLabels[item.slot] || item.slot} · 攻+${item.atkBonus} 血+${item.hpBonus}</span>
      <h3>${item.name}</h3>
      <p>${item.desc}</p>
      <div class="shop-item-footer">
        <strong>${owned ? (equipped ? '✅ 穿戴中' : '📦 已擁有') : `🪙 ${item.price}`}</strong>
      </div>
    `;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = equipped ? 'secondary-btn' : 'primary-cta-btn';
    btn.textContent = equipped ? '卸下' : owned ? '穿戴' : '購買';
    btn.disabled = !owned && state.coins < item.price;
    btn.addEventListener('click', () => {
      if (!owned) {
        if (state.coins < item.price) return;
        state.coins -= item.price;
        state.ownedEquip.push(item.id);
        state.equipped[item.slot] = item.id;
        soundEngine.playPickup();
        showToast(`🛒 購得並裝備「${item.name}」！`);
      } else if (equipped) {
        state.equipped[item.slot] = null;
        soundEngine.playCursor();
      } else {
        state.equipped[item.slot] = item.id;
        soundEngine.playPickup();
        showToast(`✨ 已裝備「${item.name}」！`);
      }
      state.hp = Math.min(getMaxHp(), state.hp + item.hpBonus);
      engine.rebuildHero(state.heroId, state.equipped);
      updateHud();
      renderShop();
      saveProgress();
    });
    card.querySelector('.shop-item-footer').appendChild(btn);
    el.shopItemsGrid.appendChild(card);
  }
}

el.btnBuyPotion.addEventListener('click', () => {
  if (state.coins < 20) {
    soundEngine.playWrong();
    showToast('🪙 金幣不足 20！');
    return;
  }
  state.coins -= 20;
  state.hp = getMaxHp();
  soundEngine.playPickup();
  showToast('❤️ 已回復全部愛心！');
  updateHud();
  renderShop();
  saveProgress();
});

el.shopDialog.addEventListener('close', () => {
  el.shopDialog.returnValue = '';
  engine.invulnTimer = Math.max(engine.invulnTimer, 1.2);
  engine.paused = false;
});

// Codex Modal
function openCodexModal() {
  engine.paused = true;
  soundEngine.playCodex();
  el.codexLandmarksList.innerHTML = '';
  for (const lm of LANDMARKS) {
    const read = state.readLandmarks.has(lm.id);
    const card = document.createElement('div');
    card.className = 'codex-card';
    card.innerHTML = `
      <h3>${read ? '✅' : '🔒'} ${lm.title}</h3>
      <p>${read ? lm.examTip : '尚未探索！前往地圖發光建築閱讀即可解鎖。'}</p>
    `;
    el.codexLandmarksList.appendChild(card);
  }

  el.codexNotesList.innerHTML = '';
  for (const qn of QUICK_NOTES) {
    const found = state.foundNotes.has(qn.id);
    const card = document.createElement('div');
    card.className = 'codex-card';
    card.innerHTML = `
      <h3>${found ? '📝 已收集速記' : '❓ 未發現紙條'}</h3>
      <p>${found ? qn.text : '砍草叢或開啟寶箱有機會獲得！'}</p>
    `;
    el.codexNotesList.appendChild(card);
  }
  el.codexDialog.showModal();
  el.codexDialog.querySelector('.dialog-scroll').scrollTop = 0;
}

el.codexDialog.addEventListener('close', () => {
  el.codexDialog.returnValue = '';
  engine.invulnTimer = Math.max(engine.invulnTimer, 1.2);
  engine.paused = false;
});

// Victory Modal
function openVictoryModal() {
  if (el.victoryDialog.open) return;
  engine.paused = true;
  soundEngine.playVictory();
  const acc = state.answeredTotal > 0 ? Math.round((state.correctTotal / state.answeredTotal) * 100) : 100;
  const sec = Math.max(1, Math.round((Date.now() - state.startTimeMs) / 1000));
  el.victoryStatsGrid.innerHTML = `
    <div class="victory-stat-card"><strong>冒險主角</strong><span>${state.playerName} (Lv.${state.level})</span></div>
    <div class="victory-stat-card"><strong>知識地標探索</strong><span>${state.readLandmarks.size} / 4 座</span></div>
    <div class="victory-stat-card"><strong>答題正確率</strong><span>${acc}% (${state.correctTotal}/${state.answeredTotal})</span></div>
    <div class="victory-stat-card"><strong>通關耗時</strong><span>${sec} 秒</span></div>
  `;
  el.victoryDialog.showModal();
}

el.btnVictoryContinueExplore.addEventListener('click', () => {
  el.victoryDialog.close();
  engine.paused = false;
});

el.btnVictoryRestart.addEventListener('click', () => {
  localStorage.removeItem(SAVE_KEY);
  window.location.reload();
});

el.victoryDialog.addEventListener('close', () => {
  el.victoryDialog.returnValue = '';
  engine.paused = false;
});

// Toolbar & Action Buttons
el.btnCamToggle.addEventListener('click', () => {
  soundEngine.playCursor();
  const next = engine.cameraMode === 'chase' ? 'overview' : 'chase';
  engine.setCameraMode(next);
  el.btnCamToggle.textContent = next === 'chase' ? '🎥 追尾視角' : '🗺️ 俯視視角';
});

el.btnLightPreset.addEventListener('click', () => {
  soundEngine.playCursor();
  const p = engine.cycleLightingPreset();
  el.btnLightPreset.textContent = p.label;
  showToast(`🎨 已切換光影氛圍：${p.label}`);
});

el.btnCodex.addEventListener('click', openCodexModal);
el.btnShopHud.addEventListener('click', openShopModal);

el.btnSound.addEventListener('click', () => {
  const muted = soundEngine.setMuted(!soundEngine.muted);
  el.btnSound.textContent = muted ? '🔇 靜音' : '🔊 音效';
});

el.btnJoyToggle.addEventListener('click', () => {
  soundEngine.playCursor();
  const hidden = el.joystickZone.classList.toggle('is-hidden');
  el.btnJoyToggle.textContent = hidden ? '🕹️ 顯示搖桿' : '🕹️ 搖桿';
});

el.btnInteractPrompt.addEventListener('click', () => engine.triggerNearestInteract());
el.btnTouchInteract.addEventListener('click', () => engine.triggerNearestInteract());

// 2D-style 360° Aiming Wheel on Attack Orb (hold/drag to aim in 360°, drag to cancel pill to cancel)
(function setupSkillAimPad() {
  const pad = el.skillAimPad;
  const btn = el.btnTouchAttack;
  const cancelZone = el.skillCancelZone;
  if (!pad || !btn) return;

  let activePid = null;
  let holdTimer = null;
  let aiming = false;
  let moved = false;
  let canceling = false;
  let lastDx = 0;
  let lastDy = 0;
  let suppressClickUntil = 0;

  const canAim = () => state.started && !engine.paused && !engine.quizFreeze;

  function resetAim() {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
    activePid = null;
    aiming = false;
    moved = false;
    canceling = false;
    lastDx = 0;
    lastDy = 0;
    btn.classList.remove('is-pressed', 'is-aiming', 'is-canceling');
    btn.style.transform = '';
    pad.classList.remove('is-aiming', 'is-canceling');
    if (cancelZone) cancelZone.classList.remove('is-visible', 'is-hovered');
    engine.setAimPreview({ active: false });
  }

  function updateAim(clientX, clientY) {
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxR = Math.max(20, rect.width * 0.34);
    const scale = dist > maxR ? maxR / dist : 1;

    if (dist >= 10) {
      aiming = true;
      moved = true;
      lastDx = dx;
      lastDy = dy;
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    }

    if (aiming) {
      btn.style.transform = `translate(${(dx * scale).toFixed(1)}px, ${(dy * scale).toFixed(1)}px)`;
      let isCancel = false;
      if (cancelZone) {
        cancelZone.classList.add('is-visible');
        const cRect = cancelZone.getBoundingClientRect();
        const hitPad = 12;
        if (
          clientX >= cRect.left - hitPad &&
          clientX <= cRect.right + hitPad &&
          clientY >= cRect.top - hitPad &&
          clientY <= cRect.bottom + hitPad
        ) {
          isCancel = true;
        }
      }
      if (!isCancel && dy < -rect.height * 0.92 && Math.abs(dx) < rect.width * 0.72) {
        isCancel = true;
      }
      canceling = isCancel;
      btn.classList.toggle('is-aiming', !isCancel);
      btn.classList.toggle('is-canceling', isCancel);
      pad.classList.toggle('is-aiming', !isCancel);
      pad.classList.toggle('is-canceling', isCancel);
      if (cancelZone) cancelZone.classList.toggle('is-hovered', isCancel);

      engine.setAimPreview({
        active: true,
        screenDx: lastDx,
        screenDy: lastDy,
        moved,
        canceling
      });
    }
  }

  pad.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  pad.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  pad.addEventListener('contextmenu', (e) => e.preventDefault());

  pad.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (!canAim()) return;
    if (activePid !== null && activePid !== e.pointerId) {
      resetAim();
    }
    activePid = e.pointerId;
    aiming = false;
    moved = false;
    canceling = false;
    lastDx = 0;
    lastDy = 0;
    btn.classList.add('is-pressed');
    try {
      pad.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic pointer events
    }
    holdTimer = setTimeout(() => {
      holdTimer = null;
      if (activePid === null || !canAim()) return;
      aiming = true;
      btn.classList.add('is-aiming');
      pad.classList.add('is-aiming');
      if (cancelZone) cancelZone.classList.add('is-visible');
      engine.setAimPreview({ active: true, moved: false, canceling: false });
    }, 170);
  });

  window.addEventListener('pointermove', (e) => {
    if (activePid !== null && e.pointerId === activePid) {
      updateAim(e.clientX, e.clientY);
    }
  });

  function finishAim(e, canceledBySystem) {
    if (activePid === null || (e && e.pointerId !== undefined && e.pointerId !== activePid)) return;
    const wasAiming = aiming;
    const wasMoved = moved;
    const wasCanceling = canceling;
    const releaseDx = lastDx;
    const releaseDy = lastDy;
    suppressClickUntil = performance.now() + 350;
    resetAim();

    if (canceledBySystem || !canAim()) return;
    if (wasCanceling) {
      showToast('✕ 已取消攻擊');
      return;
    }
    if (wasAiming && wasMoved) {
      engine.aimAndAttackFromScreenVector(releaseDx, releaseDy);
    } else {
      engine.triggerAttack();
    }
  }

  window.addEventListener('pointerup', (e) => finishAim(e, false));
  window.addEventListener('pointercancel', (e) => finishAim(e, true));
  pad.addEventListener('lostpointercapture', (e) => finishAim(e, true));
  window.addEventListener('blur', resetAim);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetAim();
  });

  // Keyboard accessibility activation fallback
  btn.addEventListener('click', () => {
    if (performance.now() < suppressClickUntil) return;
    engine.triggerAttack();
  });
})();

// Keyboard Input
window.addEventListener('keydown', (e) => {
  if (!state.started || engine.paused || engine.quizFreeze) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  engine.keys.add(e.code);
  if (e.code === 'Space' || e.code === 'KeyJ') engine.triggerAttack();
  if (e.code === 'KeyF' || e.code === 'Enter') engine.triggerNearestInteract();
  if (e.code === 'KeyC') el.btnCamToggle.click();
  if (e.code === 'KeyB') openShopModal();
  if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code)) {
    const idx = Number(e.code.replace('Digit', '')) - 1;
    const p = engine.setLightingPreset(idx);
    el.btnLightPreset.textContent = p.label;
    showToast(`🎨 光影氛圍：${p.label}`);
  }
});

window.addEventListener('keyup', (e) => {
  engine.keys.delete(e.code);
});

// Semi-Transparent Virtual Analog Joystick
(function setupVirtualJoystick() {
  let activePid = null;
  const maxR = 40;

  function updateStick(clientX, clientY) {
    const rect = el.joystickBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    el.joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    engine.joyVec.x = dx / maxR;
    engine.joyVec.y = dy / maxR;
  }

  function resetStick() {
    activePid = null;
    el.joystickKnob.style.transform = 'translate(0px, 0px)';
    engine.joyVec.x = 0;
    engine.joyVec.y = 0;
  }

  el.joystickBase.addEventListener('pointerdown', (e) => {
    if (activePid !== null) return;
    e.preventDefault();
    activePid = e.pointerId;
    el.joystickBase.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  });

  el.joystickBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePid) return;
    updateStick(e.clientX, e.clientY);
  });

  el.joystickBase.addEventListener('pointerup', (e) => {
    if (e.pointerId === activePid) resetStick();
  });

  el.joystickBase.addEventListener('pointercancel', (e) => {
    if (e.pointerId === activePid) resetStick();
  });
})();

// Fallback light-dismiss for browsers lacking dialog[closedby="any"]
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, d) => {
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const d of document.querySelectorAll('dialog[closedby="any"]')) {
    let downOut = false;
    d.addEventListener('pointerdown', (e) => { downOut = outside(e, d); });
    d.addEventListener('pointerup', (e) => { if (downOut && outside(e, d)) d.close(); });
  }
}

// Main Animation Loop
const minimapCtx = el.minimap.getContext('2d');
let lastTime = performance.now();
function loop(now) {
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  engine.update(dt);
  if (state.started) {
    engine.renderMinimap(minimapCtx, el.minimap.width, el.minimap.height, state.readLandmarks);
  }
  requestAnimationFrame(loop);
}

// Boot
const hadSave = loadProgress();
if (hadSave) {
  el.playerNicknameInput.value = state.playerName;
  engine.rebuildHero(state.heroId, state.equipped);
}
renderTitleModal();
updateHud();
el.titleDialog.showModal();
requestAnimationFrame(loop);
