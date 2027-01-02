import { sfx, toggleSound, isSoundOn, toggleMusic, isMusicOn } from './audio.js';
import {
  TIER_ROMAN,
  SEASONS,
  data,
  meta,
  admin,
  state,
  saveMeta,
  clearSavedMeta,
  saveRun,
  getSaveInfo,
  applyLoadedRun,
  clearSavedRun,
  exportSaveCode,
  importSaveCode,
  atkFor,
  getRootElement,
  getRootQuality,
  getCurrentWorld,
  priceFor,
  getAllTechniques,
  getTechniqueById,
  getEquippedWeapon,
  getSectRankData,
  getGlobalLevel,
  getAffinityRank,
  PET_DEFS,
  MOUNT_DEFS,
  getActivePet,
  getActiveMount,
  formatRealmFull,
  formatStones,
  formatNum,
  CONSPIRACY_CLUES
} from './state.js';
import { resetLife, resetWorldEntities, spawnBeast, spawnClanNPC, switchWorld, spawnWorldBoss, spawnArenaRival, spawnRedNightRaid, spawnClanDefensePillars, spawnTrainingDummy, spawnConquestBattle, startRuinChallenge, getZoneName, getContinentAt, teleportToContinent } from './world.js';
import { SETTLEMENT_TYPE_META } from './settlements.js';
import { getCultivatorSprite64, REALM_OUTFIT_NAMES } from './sprites64.js';
import { DISCIPLE_ROLES, syncSquadEntities, holdSermon, destroyFaction, foundNpcFaction, getPartyTypeMeta, launchPlayerExpedition, spawnPartyCombat } from './living_world.js';
import { getSunlightAt } from './astronomy.js';
import {
  showBanner,
  addLog,
  addChronicle,
  floatText,
  spawnBurst,
  spawnLightning,
  triggerEarthFissure,
  triggerSeaSplit,
  gainQi,
  setRealmStage,
  tryBreakthrough,
  triggerRegression,
  useItem,
  addSectContrib,
  startTribulation,
  spawnInvasionRift,
  teleportToIceWallSector,
  getWallCannonCost,
  repairWallCannon,
  upgradeWallCannon,
  teleportToWallCannon,
  launchOrganizedOuterRaid,
  raidOuterBase,
  evacuateRefugeeCamp,
  teleportToOuterBase,
  learnTime,
  unlockNextConspiracyClue
} from './systems.js';
import {
  FORMATION_TYPES,
  FORMATION_TYPE_LIST,
  getCommCoverage,
  getCommTowerRepairCost,
  repairCommTower,
  damageCommTower,
  teleportToCommTower,
  getFormationUpgradeCost,
  upgradeFormation,
  repairFormation,
  installFormationAtSettlement,
  deployPortableFormation,
  teleportToFormation,
  getSettlementEconomySummary
} from './formations_net.js';
import {
  NOVEL_EVENTS,
  REL_STATUS_META,
  ensureSocialState,
  getMoralityTitle,
  getAbsoluteDay,
  formatCalendarDate,
  setWaypoint,
  clearWaypoint,
  getRelationship,
  getActivePartners,
  interactTalkNpc,
  interactGiftNpc,
  attemptRomanceOrBond,
  attemptStealFromNpc,
  performIntrigueAction,
  triggerNextNovelEventNow,
  resolveStoryChoice,
  getCaravanTravelInfo,
  startCaravanJourney
} from './story_social.js';

let currentAdminTab = 'power';
let currentTechTab = 'tree';
let currentWorldTab = 'worlds';
let currentTradeTab = 'merchant';
let currentPetTab = 'pets';
let currentEncyTab = 'parties';

const compilerDraft = {
  name: '',
  form: 'wave',
  element: 'sword',
  mods: ['multi']
};

const COMPILER_FORMS = [
  { id: 'wave', label: '🗡️ Dalga', ico: '🗡️', cd: 1.5, power: 1.55 },
  { id: 'lightning', label: '⚡ Yıldırım', ico: '⚡', cd: 2.4, power: 2.0 },
  { id: 'fissure', label: '🌋 Fay/Deniz', ico: '🌊', cd: 3.1, power: 2.25 },
  { id: 'burst', label: '💥 360° Nova', ico: '✨', cd: 3.8, power: 2.45 },
  { id: 'shield', label: '🛡️ Kalkan', ico: '🛡️', cd: 4.8, power: 1.65 }
];

const COMPILER_ELEMENTS = [
  { id: 'sword', label: 'Kılıç', color: '#7af5d8' },
  { id: 'lightning', label: 'Yıldırım', color: '#b392ff' },
  { id: 'fire', label: 'Ateş', color: '#ff7847' },
  { id: 'earth', label: 'Toprak', color: '#f6c445' },
  { id: 'wood', label: 'Yaşam', color: '#56e3c2' },
  { id: 'ice', label: 'Buz', color: '#8ee8ff' }
];

const COMPILER_MODS = [
  { id: 'multi', label: 'Çoklu Atış', bonus: 0.2 },
  { id: 'chain', label: 'Zincir Sıçrama', bonus: 0.25 },
  { id: 'pierce', label: 'Delici', bonus: 0.2 },
  { id: 'earth_split', label: 'Yeri Yar', bonus: 0.25 },
  { id: 'sea_split', label: 'Denizi Yar', bonus: 0.2 },
  { id: 'lifesteal', label: 'Can Çalma', bonus: 0.15 }
];

function renderSpectatorWorldButtons() {
  const wrap = document.getElementById('spec-worlds');
  if (!wrap || !state.continents.length) return;
  wrap.innerHTML = state.continents
    .map(c => `<button class="spec-btn" data-specc="${c.id}">${c.short || c.name.split(' ')[0]}</button>`)
    .join('');
  wrap.querySelectorAll('[data-specc]').forEach(btn => {
    btn.onclick = () => {
      const c = state.continents.find(x => x.id === btn.dataset.specc);
      if (!c) return;
      state.spectator.x = c.x;
      state.spectator.y = c.y;
      state.spectator.zoom = 0.085;
      const sun = getSunlightAt(c.x, c.y);
      showBanner(`👁 ${c.name}`, `${sun.icon} ${sun.phaseLabel} · Qi ×${c.qiMult}`, '#56e3c2');
    };
  });
}

export function toggleSpectator(forceState = null, focusX = null, focusY = null, zoom = null) {
  const wasActive = state.spectator.active;
  const next = forceState !== null ? !!forceState : !wasActive;
  if (next && !wasActive) {
    state.spectator.returnWorldId = state.currentWorldId;
    state.spectator.returnX = state.player.x;
    state.spectator.returnY = state.player.y;
  }
  state.spectator.active = next;
  if (next) {
    state.spectator.x = focusX !== null ? focusX : state.player.x;
    state.spectator.y = focusY !== null ? focusY : state.player.y;
    if (zoom !== null) state.spectator.zoom = zoom;
    renderSpectatorWorldButtons();
    addLog('👁 Gezinme Modu açık — Parmağınla sürükle, +/− ile yakınlaş.');
  } else if (wasActive) {
    // If the player previewed another world in Spectator mode, return them safely to their real world!
    const retW = state.spectator.returnWorldId;
    if (retW !== null && retW !== state.currentWorldId && !admin.godMode && !admin.barrierBypass) {
      const rx = state.spectator.returnX;
      const ry = state.spectator.returnY;
      switchWorld(retW, updateHUD);
      state.player.x = rx;
      state.player.y = ry;
      state.camera.x = rx;
      state.camera.y = ry;
    }
    state.spectator.returnWorldId = null;
  }
  updateHUD();
}

export function checkStoryDone(id) {
  const p = state.player;
  const gLv = getGlobalLevel(p.realm, p.tier, p.level);
  if (id === 'ch1_qi') return gLv >= 2;
  if (id === 'ch2_weapon') return meta.totalBeasts >= 3 || p.lifeBeasts >= 3 || (meta.sectMissionsDone || 0) >= 1;
  if (id === 'ch3_rednight') return !!meta.redNightCleared || meta.life >= 2;
  if (id === 'ch3_sect') return !!(meta.sect && meta.sect.id);
  if (id === 'ch4_forge') return Object.values(meta.weaponForge || {}).some(v => v >= 1);
  if (id === 'ch5_tribulation' || id === 'ch4_tribulation') return p.realm >= 1;
  if (id === 'ch6_boss') return (meta.bossesSlain || 0) >= 1;
  if (id === 'ch7_beyond' || id === 'ch8_golden') return p.realm >= 3;
  if (id === 'ch7_worlds' || id === 'ch5_worlds') return state.currentWorldId >= 1 || meta.life >= 2;
  return false;
}

export function hasReadyStory() {
  const chapters = (data.story && data.story.chapters) || [];
  const claimed = meta.storyClaimed || [];
  return chapters.some(ch => !claimed.includes(ch.id) && checkStoryDone(ch.id));
}

export function openWorldTab(tab = 'worlds') {
  currentWorldTab = tab;
  document.querySelectorAll('#world-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  openWorldModal();
}

export function updateHUD() {
  const p = state.player;
  const r = data.realms[p.realm] || data.realms[0];
  const w = getCurrentWorld();
  const cal = state.calendar;

  document.getElementById('realm-name').textContent = formatRealmFull(p.realm, p.tier, p.level);
  document.getElementById('realm-name').style.color = r.aura;
  document.getElementById('life-badge').textContent = `Hayat #${meta.life}`;
  document.getElementById('hp-fill').style.width = `${Math.min(100, (p.hp / p.maxHp) * 100)}%`;
  document.getElementById('hp-val').textContent = `${formatNum(p.hp)}/${formatNum(p.maxHp)}`;
  const mpFill = document.getElementById('mp-fill');
  const mpVal = document.getElementById('mp-val');
  if (mpFill && mpVal) {
    const maxMp = p.maxMp || 45;
    const mp = p.mp != null ? p.mp : maxMp;
    mpFill.style.width = `${Math.min(100, (mp / maxMp) * 100)}%`;
    mpVal.textContent = `${formatNum(mp)}/${formatNum(maxMp)}`;
  }
  document.getElementById('qi-fill').style.width = `${Math.min(100, (p.qi / p.maxQi) * 100)}%`;
  document.getElementById('qi-val').textContent = `${formatNum(p.qi)}/${formatNum(p.maxQi)}`;
  document.getElementById('age-val').textContent = p.maxAge >= 999999 ? `${Math.floor(p.age)}/∞` : `${Math.floor(p.age)}/${p.maxAge}`;
  document.getElementById('stone-val').textContent = formatStones(p.stones);
  document.getElementById('herb-val').textContent = `${p.inv.herb}`;
  document.getElementById('insight-val').textContent = meta.learning ? `📖 ${Math.round(100 - 100 * meta.learning.left / Math.max(1, meta.learning.total))}%` : `${meta.unlockedTechs.length}`;
  const medBtn = document.getElementById('act-meditate');
  if (medBtn) medBtn.classList.toggle('on', p.meditating);

  const brkBtn = document.getElementById('act-break');
  if (brkBtn) {
    const canBreak = p.qi >= p.maxQi || admin.infQi;
    brkBtn.classList.toggle('ready', canBreak);
    const lbl = brkBtn.querySelector('.d-lbl');
    if (lbl) {
      const pct = Math.min(100, Math.floor((p.qi / Math.max(1, p.maxQi)) * 100));
      lbl.textContent = canBreak ? 'ATILIM!' : `ATILIM %${pct}`;
    }
  }

  const dashBtn = document.getElementById('act-dash');
  if (dashBtn) {
    const dcd = p.dashCd || 0;
    dashBtn.classList.toggle('on-cd', dcd > 0.05);
    const cdEl = dashBtn.querySelector('.cd-badge');
    if (cdEl) cdEl.textContent = dcd > 0.05 ? `${dcd.toFixed(1)}s` : '';
  }

  const parryBtn = document.getElementById('act-parry');
  if (parryBtn) {
    parryBtn.classList.toggle('active', p.parryTimer > 0);
    const pcd = p.parryCd || 0;
    parryBtn.classList.toggle('on-cd', pcd > 0.05 && p.parryTimer <= 0);
    const cdEl = parryBtn.querySelector('.cd-badge');
    if (cdEl) cdEl.textContent = (pcd > 0.05 && p.parryTimer <= 0) ? `${pcd.toFixed(1)}s` : '';
  }

  // Live Combo & Combination HUD
  const comboHud = document.getElementById('combo-hud');
  if (comboHud) {
    const showCombo = (p.comboCount || 0) >= 1 && !state.spectator.active;
    comboHud.classList.toggle('show', showCombo);
    if (showCombo) {
      const cc = document.getElementById('combo-count');
      const cr = document.getElementById('combo-rank');
      const ch = document.getElementById('combo-hint');
      if (cc) cc.textContent = `🔥 ${p.comboCount}x KOMBO`;
      if (cr) cr.textContent = `${p.comboRank || 'D'}-RANK`;
      if (ch) ch.textContent = p.comboHint || '';
    }
  }

  const storyReady = hasReadyStory();
  const worldBtn = document.getElementById('btn-world');
  if (worldBtn) worldBtn.classList.toggle('has-notif', storyReady);
  const menuBtn = document.getElementById('btn-menu');
  if (menuBtn) menuBtn.classList.toggle('has-notif', storyReady);

  const objEl = document.getElementById('objective');
  if (objEl) {
    const txt = computeObjective(storyReady);
    if (objEl.textContent !== txt) objEl.textContent = txt;
    objEl.classList.toggle('ready', storyReady);
  }

  // Live Flat-Earth Sun/Moon + Zone label inside calendar pill (100-day year = 4 x 25 days)
  const calText = document.getElementById('cal-text');
  if (calText) {
    const zone = getZoneName(p.x, p.y);
    const sunInfo = getSunlightAt(p.x, p.y);
    const ico = admin.nightMode ? '🌙' : sunInfo.icon;
    calText.textContent = `${ico} ${zone} · Y${cal.year} ${SEASONS[cal.seasonIdx]} G${cal.day}/25`;
  }
  const calPause = document.getElementById('cal-pause');
  if (calPause) {
    calPause.textContent = cal.paused ? '▶' : '⏸';
    calPause.classList.toggle('paused', cal.paused);
  }
  const calSpd = document.getElementById('cal-spd');
  if (calSpd) {
    const effSpd = Math.min(10, Math.max(1, (cal.speed || 1) * (admin.timeScale || 1)));
    calSpd.textContent = `${effSpd}×`;
    calSpd.classList.toggle('active', effSpd > 1);
  }

  // 4-Button Touch Squad Command Bar (visible when >=1 live squad/companion is active)
  const sqBar = document.getElementById('squad-bar');
  if (sqBar) {
    const sqCount = state.entities.filter(e => e.isCompanion && e.hp > 0).length;
    const showSq = sqCount > 0 && !state.spectator.active;
    sqBar.classList.toggle('show', showSq);
    if (showSq) {
      const cntEl = document.getElementById('sq-count');
      if (cntEl) cntEl.textContent = `⚔️ Bölük (${sqCount})`;
      const curOrd = state.squadOrder || 'follow';
      sqBar.querySelectorAll('[data-sqord]').forEach(b => b.classList.toggle('active', b.dataset.sqord === curOrd));
    }
  }

  // Top Boss Health Bar when near or fighting a Realm Boss
  const bossBar = document.getElementById('boss-bar');
  if (bossBar) {
    const boss = state.entities.find(e => e.kind === 'boss' && e.hp > 0 && (Math.hypot(e.x - p.x, e.y - p.y) < 520 || e.hp < e.maxHp));
    if (boss && !state.spectator.active) {
      bossBar.classList.add('show');
      const bName = document.getElementById('boss-bar-name');
      const bFill = document.getElementById('boss-bar-fill');
      const bHp = document.getElementById('boss-bar-hp');
      const phaseTag = (boss.bossPhase || 1) >= 3 ? ' 💀 Faz III' : (boss.bossPhase || 1) === 2 ? ' 🔥 Faz II' : ' · Faz I';
      if (bName) bName.textContent = `🐉 ${boss.name} · Sv.${getGlobalLevel(boss.realm, boss.tier, boss.level)}${phaseTag}`;
      if (bFill) bFill.style.width = `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100))}%`;
      if (bHp) bHp.textContent = `${formatNum(boss.hp)}/${formatNum(boss.maxHp)}`;
    } else {
      bossBar.classList.remove('show');
    }
  }

  // Spectator Bar & Button
  const specBar = document.getElementById('spectator-bar');
  const specBtn = document.getElementById('btn-spectator');
  const acts = document.getElementById('actions');
  const quickDock = document.getElementById('quick-dock');
  if (specBar) specBar.classList.toggle('open', state.spectator.active);
  if (specBtn) specBtn.classList.toggle('on', state.spectator.active);
  if (acts) acts.classList.toggle('hidden', state.spectator.active);
  if (quickDock) quickDock.classList.toggle('hidden', state.spectator.active);

  // Active Technique Hotbar (T1 / T2 / T3) with MP cost + cooldown feedback
  for (let i = 0; i < 3; i++) {
    const btn = document.getElementById(`act-t${i}`);
    if (!btn) continue;
    const tid = meta.equippedSlots[i];
    const tech = getTechniqueById(tid);
    const icoEl = btn.querySelector('.ico');
    const lblEl = btn.querySelector('.t-lbl');
    const cdEl = btn.querySelector('.cd-badge');
    const mpEl = btn.querySelector('.mp-tag');
    if (tech) {
      if (icoEl) icoEl.textContent = tech.ico || '✨';
      if (lblEl) lblEl.textContent = tech.name.split(' ')[0];
      btn.style.borderColor = tech.color || 'rgba(179,146,255,0.75)';
      const mpCost = Math.max(10, Math.round((tech.qiCost || 14) * (p.counterReady ? 0.5 : 1.0)));
      if (mpEl) {
        mpEl.textContent = `${mpCost}`;
        mpEl.classList.add('show');
      }
      btn.classList.toggle('no-mp', !admin.infQi && (p.mp || 0) < mpCost);
      const cd = state.techCds[tech.id] || 0;
      btn.classList.toggle('on-cd', cd > 0.05);
      if (cdEl) cdEl.textContent = cd > 0.05 ? `${cd.toFixed(1)}s` : '';
    } else {
      if (icoEl) icoEl.textContent = '—';
      if (lblEl) lblEl.textContent = `T${i + 1}`;
      if (mpEl) mpEl.classList.remove('show');
      btn.classList.remove('on-cd', 'no-mp');
    }
  }

  // Equipped weapon icon & label on Attack button + Quick-Dock Weapon button
  const wep = getEquippedWeapon();
  const atkBtn = document.getElementById('act-attack');
  if (atkBtn) {
    const html = `<span class="ico">${wep.ico}</span><span class="t-lbl">${wep.short.toUpperCase()}</span>`;
    if (atkBtn.dataset.wep !== wep.id) { atkBtn.innerHTML = html; atkBtn.dataset.wep = wep.id; }
  }
  const wepDockBtn = document.getElementById('act-weapon');
  if (wepDockBtn && wepDockBtn.dataset.wep !== wep.id) {
    wepDockBtn.innerHTML = `<span class="ico">${wep.ico}</span><span class="d-lbl">${wep.short}</span>`;
    wepDockBtn.dataset.wep = wep.id;
  }

  // Quick-Dock Heal count badge (Qi Pill + Herb + Foundation Elixir)
  const healBtn = document.getElementById('act-heal');
  const healCnt = document.getElementById('heal-cnt');
  if (healBtn && healCnt) {
    const inv = p.inv || {};
    const totalHeal = (inv.qi_pill || 0) + (inv.herb || 0) + (inv.foundation_elixir || 0);
    healCnt.textContent = `${totalHeal}`;
    healBtn.classList.toggle('empty', totalHeal <= 0);
  }
}

// Short "what should I do next" hint shown in the HUD
function computeObjective(storyReady = false) {
  const p = state.player;
  if (state.tribulation && state.tribulation.active) return '⚡ Kırmızı halkalardan kaç! (ATIL / ZIPLA)';
  if (storyReady) return '🎁 Hikaye Ödülü Hazır! (Tıkla)';
  if (p.qi >= p.maxQi && p.level === 9) return p.tier === 3 ? '⚡ Alem atılımına hazırsın: B / ATILIM (Gök Sınavı)' : '✨ Kademe atılımına hazırsın: B / ATILIM';
  const chapters = (data.story && data.story.chapters) || [];
  const claimed = meta.storyClaimed || [];
  const next = chapters.find(c => !claimed.includes(c.id));
  if (next) return `🎯 ${next.goalText}`;
  if (p.hp < p.maxHp * 0.35) return '🧘 HP düşük — sığınakta medite et (K)';
  return '🎯 Yaratık avla, Qi topla, atılım yap';
}

export function cycleWeapon() {
  const unlocked = data.weapons.filter(w => meta.unlockedWeapons.includes(w.id) || admin.godMode);
  if (!unlocked.length) return;
  const idx = unlocked.findIndex(w => w.id === meta.equippedWeapon);
  const next = unlocked[(idx + 1) % unlocked.length];
  meta.equippedWeapon = next.id;
  saveMeta();
  sfx('coin', state.player.realm);
  floatText(state.player.x, state.player.y - 34, `${next.ico} ${next.name}`, next.color || '#ffe27a', true);
  updateHUD();
}

// Only one menu at a time: opening a menu closes the others (the regression screen always stays on top)
export function openOverlay(id) {
  document.querySelectorAll('.overlay.open').forEach(ov => {
    if (ov.id !== id && ov.id !== 'regress-overlay') ov.classList.remove('open');
  });
  if (state.pendingRegress && id !== 'regress-overlay') return;
  // Drop held inputs so the cultivator doesn't keep walking after the menu closes
  state.keys = {};
  if (state.player) state.player.charging = false;
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

export function closeTopOverlay() {
  const open = [...document.querySelectorAll('.overlay.open')];
  if (!open.length) return false;
  closeModal(open[open.length - 1].id);
  return true;
}

export function closeModal(id) {
  // The regression modal can only be left by starting a new life (otherwise the game soft-locks)
  if (id === 'regress-overlay' && state.pendingRegress) return;
  if (id === 'party-overlay') state.pendingStoryEvent = null;
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

// ==================== MAIN MENU HUB MODAL ====================
export function openMenuHub() {
  renderMenuHub();
  openOverlay('menu-overlay');
}

export function renderMenuHub() {
  const body = document.getElementById('menu-body');
  if (!body) return;
  const p = state.player;
  const wep = getEquippedWeapon();
  const pet = getActivePet();
  const mnt = MOUNT_DEFS.find(m => m.id === meta.activeMount) || MOUNT_DEFS[0];
  const storyReady = hasReadyStory();
  const cont = getContinentAt(p.x, p.y);
  const sun = getSunlightAt(p.x, p.y);
  const cov = getCommCoverage(p.x, p.y);
  const onlineTowers = (state.commTowers || []).filter(t => t.status === 'online').length;
  const totalTowers = (state.commTowers || []).length;
  const homeForms = (state.formations || []).filter(f => f.settlementId === 'home_clan' && !f.portable).length;
  const soc = ensureSocialState();
  const moral = getMoralityTitle();
  const doneEvents = (soc.triggeredEvents || []).length;

  body.innerHTML = `
    <div style="font-size:10px;color:var(--jade)">${sun.icon} <b>${cont ? cont.name : 'Büyük Deniz'}</b> · <span style="color:${moral.color}"><b>${moral.label}</b></span> · Taş: <b>${formatStones(p.stones)}</b>${soc.bounty > 0 ? ` · <span style="color:#ff5e57">🚨 Ödül: ${formatStones(soc.bounty)}</span>` : ''} · ${cov.online ? `📶 %${cov.signalPct}` : `<span style="color:#ff6b6b">⚠️ KOPUK</span>`}</div>
    <div class="hub-grid">
      <button class="hub-card gold" id="hub-novel">
        <span class="hub-ico">📖</span>
        <b>Roman &amp; Kader</b>
        <small>Hatıralar (${doneEvents}/${NOVEL_EVENTS.length})</small>
      </button>
      <button class="hub-card ${soc.bounty > 0 ? 'gold' : ''}" id="hub-intrigue">
        <span class="hub-ico">🕵️</span>
        <b>Entrika &amp; Hukuk</b>
        <small>${soc.bounty > 0 ? `🚨 Ödül: ${formatStones(soc.bounty)}` : `Karma: ${soc.karma}`}</small>
      </button>
      <button class="hub-card jade" id="hub-formations">
        <span class="hub-ico">🛡️</span>
        <b>Formasyonlar</b>
        <small>Kalkan · Yıldırım (${homeForms})</small>
      </button>
      <button class="hub-card ${cov.online ? 'sky' : 'gold'}" id="hub-spiritnet">
        <span class="hub-ico">📡</span>
        <b>Ruhsal İletişim</b>
        <small>${cov.online ? `Ağ Aktif (${onlineTowers}/${totalTowers})` : '⚠️ Sinyal Kopuk!'}</small>
      </button>
      <button class="hub-card ${storyReady ? 'gold' : 'jade'}" id="hub-world">
        <span class="hub-ico">🌍</span>
        <b>Dünya &amp; Kıta${storyReady ? ' ✨' : ''}</b>
        <small>6 Kıta, Klan, Hikaye</small>
      </button>
      <button class="hub-card" id="hub-tech">
        <span class="hub-ico">📜</span>
        <b>Teknik &amp; Dao</b>
        <small>Ağaç &amp; Derleyici</small>
      </button>
      <button class="hub-card" id="hub-bag">
        <span class="hub-ico">🎒</span>
        <b>Çanta &amp; Silah</b>
        <small>${wep.ico} ${wep.short}</small>
      </button>
      <button class="hub-card jade" id="hub-pet">
        <span class="hub-ico">🐾</span>
        <b>Pet &amp; Binek</b>
        <small>${pet ? pet.ico : '—'} · ${mnt.ico}</small>
      </button>
      <button class="hub-card" id="hub-trade">
        <span class="hub-ico">⚖️</span>
        <b>Ticaret &amp; Simya</b>
        <small>Pazar &amp; Dövme</small>
      </button>
      <button class="hub-card ${meta.mounted ? 'gold' : 'jade'}" id="hub-mount">
        <span class="hub-ico">${mnt.ico}</span>
        <b>${meta.mounted ? 'Binekten İn' : 'Bineğe Bin'}</b>
        <small>${mnt.name.split(' ')[0]} (+%${Math.round((mnt.spdMult - 1) * 100)})</small>
      </button>
      <button class="hub-card sky" id="hub-save">
        <span class="hub-ico">💾</span>
        <b>Kayıt &amp; Yedek</b>
        <small>Kaydet &amp; Sıfırla</small>
      </button>
      <button class="hub-card" id="hub-regress">
        <span class="hub-ico">↺</span>
        <b>Regresyon</b>
        <small>Hayat #${meta.life}</small>
      </button>
    </div>
    <div class="btn-grid four">
      <button class="m-btn gold" id="hub-ency">📚 Ansiklopedi</button>
      <button class="m-btn ${isMusicOn() ? 'jade' : ''}" id="hub-music">${isMusicOn() ? '🎵 Müzik: AÇIK' : '🎵 Müzik: KAPALI'}</button>
      <button class="m-btn ${isSoundOn() ? 'jade' : ''}" id="hub-sound">${isSoundOn() ? '🔊 Ses: AÇIK' : '🔇 Ses: KAPALI'}</button>
      <button class="m-btn" id="hub-full">⛶ Tam Ekran</button>
    </div>`;

  body.querySelector('#hub-novel').onclick = () => { closeModal('menu-overlay'); openStoryChronicleModal(); };
  body.querySelector('#hub-intrigue').onclick = () => { closeModal('menu-overlay'); openIntrigueModal(); };
  body.querySelector('#hub-formations').onclick = () => { closeModal('menu-overlay'); openFormationsModal('home_clan'); };
  body.querySelector('#hub-spiritnet').onclick = () => { closeModal('menu-overlay'); openSpiritNetModal(); };
  body.querySelector('#hub-world').onclick = () => openWorldModal();
  body.querySelector('#hub-tech').onclick = () => openTechModal();
  body.querySelector('#hub-bag').onclick = () => { renderBag(); openOverlay('bag-overlay'); };
  body.querySelector('#hub-pet').onclick = () => openPetModal('pets');
  body.querySelector('#hub-trade').onclick = () => openTrade('merchant');
  body.querySelector('#hub-mount').onclick = () => {
    meta.mounted = !meta.mounted;
    saveMeta();
    sfx('qi', p.realm);
    closeModal('menu-overlay');
    showBanner(meta.mounted ? `${mnt.ico} ${mnt.name} ÇAĞRILDI!` : 'Binekten İndin', meta.mounted ? `Hareket hızı +%${Math.round((mnt.spdMult - 1) * 100)}!` : '', mnt.color);
    updateHUD();
  };
  body.querySelector('#hub-save').onclick = () => openSaveModal();
  body.querySelector('#hub-regress').onclick = () => {
    if (state.pendingRegress) return;
    if (window.confirm('Bu hayatı bitirip Regresyon (yeni hayat) başlatmak istiyor musun? Mevcut alem, envanter, silahlar, yerleşimler ve NPC hafızaları sıfırlanır; yalnızca geçmiş teknik anıların kalır.')) {
      closeModal('menu-overlay');
      triggerRegression('İsteğe Bağlı');
    }
  };
  body.querySelector('#hub-ency').onclick = () => openEncyclopedia('parties');
  body.querySelector('#hub-music').onclick = () => {
    const on = toggleMusic();
    addLog(on ? '🎵 Doğu müziği açıldı' : '🎵 Müzik kapatıldı');
    renderMenuHub();
  };
  body.querySelector('#hub-sound').onclick = () => {
    const on = toggleSound();
    addLog(on ? '🔊 Ses açıldı' : '🔇 Ses kapatıldı');
    renderMenuHub();
  };
  body.querySelector('#hub-full').onclick = () => {
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
  };
}

// ==================== PET & MOUNT MODAL ====================
export function openPetModal(tab = null) {
  if (tab) {
    currentPetTab = tab;
    document.querySelectorAll('#pet-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  }
  renderPetModal();
  openOverlay('pet-overlay');
}

export function renderPetModal() {
  const body = document.getElementById('pet-body');
  if (!body) return;
  const p = state.player;
  if (!Array.isArray(meta.unlockedPets)) meta.unlockedPets = ['jade_fox'];
  if (!Array.isArray(meta.unlockedMounts)) meta.unlockedMounts = ['wild_horse'];

  if (currentPetTab === 'pets') {
    const active = getActivePet();
    body.innerHTML = `<div style="font-size:10px;color:var(--jade)">Aktif Pet: <b>${active ? `${active.ico} ${active.name}` : 'Yok'}</b> · Ruh Taşı: <b>${formatStones(p.stones)}</b></div><div class="card-grid">` +
      PET_DEFS.map(pt => {
        const owned = meta.unlockedPets.includes(pt.id) || admin.godMode || pt.cost === 0;
        const eq = meta.activePet === pt.id;
        const canBuy = p.stones >= pt.cost;
        return `<div class="item-row" style="${eq ? 'border-color:var(--jade);background:rgba(86,227,194,0.08)' : ''}">
          <div class="info">
            <b style="color:${pt.color}">${pt.ico} ${pt.name} ${eq ? '★ AKTİF' : ''}</b>
            <small>${pt.desc}</small>
          </div>
          <div class="row-actions">
            ${owned
              ? `<button class="m-btn ${eq ? 'danger' : 'jade'}" data-peq="${pt.id}">${eq ? 'Dinlendir' : '🐾 Çağır'}</button>`
              : `<button class="m-btn gold" data-pbuy="${pt.id}" ${canBuy ? '' : 'disabled style="opacity:.4"'}>Ehlileştir (${formatStones(pt.cost)})</button>`
            }
          </div>
        </div>`;
      }).join('') + `</div>`;

    body.querySelectorAll('[data-peq]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.peq;
        meta.activePet = meta.activePet === id ? null : id;
        saveMeta();
        sfx('qi', p.realm);
        renderPetModal();
        updateHUD();
      };
    });
    body.querySelectorAll('[data-pbuy]').forEach(b => {
      b.onclick = () => {
        const pt = PET_DEFS.find(x => x.id === b.dataset.pbuy);
        if (!pt || p.stones < pt.cost) return;
        p.stones -= pt.cost;
        if (!meta.unlockedPets.includes(pt.id)) meta.unlockedPets.push(pt.id);
        meta.activePet = pt.id;
        saveMeta();
        sfx('break', p.realm);
        showBanner(`${pt.ico} ${pt.name} EHLİLEŞTİRİLDİ!`, pt.desc, pt.color);
        renderPetModal();
        updateHUD();
      };
    });
  } else {
    const curM = MOUNT_DEFS.find(m => m.id === meta.activeMount) || MOUNT_DEFS[0];
    body.innerHTML = `<div class="item-row" style="border-color:var(--gold);background:rgba(246,196,69,0.08)">
        <div class="info"><b style="color:var(--gold)">${curM.ico} Seçili Binek: ${curM.name}</b><small>Durum: <b>${meta.mounted ? 'Üstündesin' : 'İnmiş'}</b> · Hız +%${Math.round((curM.spdMult - 1) * 100)} · Ruh Taşı: <b>${formatStones(p.stones)}</b></small></div>
        <button class="m-btn ${meta.mounted ? 'danger' : 'gold'}" id="btn-toggle-mount">${meta.mounted ? 'İn' : '🐎 Bin'}</button>
      </div><div class="card-grid">` +
      MOUNT_DEFS.map(m => {
        const owned = meta.unlockedMounts.includes(m.id) || admin.godMode || m.cost === 0;
        const eq = meta.activeMount === m.id;
        const canBuy = p.stones >= m.cost;
        return `<div class="item-row" style="${eq ? 'border-color:var(--gold);background:rgba(246,196,69,0.08)' : ''}">
          <div class="info">
            <b style="color:${m.color}">${m.ico} ${m.name} ${eq ? '★' : ''}</b>
            <small>${m.desc}</small>
          </div>
          <div class="row-actions">
            ${owned
              ? `<button class="m-btn ${eq && meta.mounted ? 'jade' : 'gold'}" data-meq="${m.id}">${eq && meta.mounted ? 'Üstündesin' : '🐎 Seç & Bin'}</button>`
              : `<button class="m-btn gold" data-mbuy="${m.id}" ${canBuy ? '' : 'disabled style="opacity:.4"'}>Satın Al (${formatStones(m.cost)})</button>`
            }
          </div>
        </div>`;
      }).join('') + `</div>`;

    const tmBtn = body.querySelector('#btn-toggle-mount');
    if (tmBtn) {
      tmBtn.onclick = () => {
        meta.mounted = !meta.mounted;
        saveMeta();
        sfx('qi', p.realm);
        renderPetModal();
        updateHUD();
      };
    }
    body.querySelectorAll('[data-meq]').forEach(b => {
      b.onclick = () => {
        const m = MOUNT_DEFS.find(x => x.id === b.dataset.meq);
        if (!m) return;
        meta.activeMount = m.id;
        meta.mounted = true;
        saveMeta();
        sfx('qi', p.realm);
        closeModal('pet-overlay');
        showBanner(`${m.ico} ${m.name}`, `Hareket hızı +%${Math.round((m.spdMult - 1) * 100)}!`, m.color);
        updateHUD();
      };
    });
    body.querySelectorAll('[data-mbuy]').forEach(b => {
      b.onclick = () => {
        const m = MOUNT_DEFS.find(x => x.id === b.dataset.mbuy);
        if (!m || p.stones < m.cost) return;
        p.stones -= m.cost;
        if (!meta.unlockedMounts.includes(m.id)) meta.unlockedMounts.push(m.id);
        meta.activeMount = m.id;
        meta.mounted = true;
        saveMeta();
        sfx('break', p.realm);
        showBanner(`${m.ico} ${m.name} ALINDI!`, m.desc, m.color);
        renderPetModal();
        updateHUD();
      };
    });
  }
}

// ==================== 8-OPTION TOUCH NPC INTERACTION WHEEL ====================
function getNpcAffinityKey(npc) {
  return npc.npcKey || npc.id || npc.name;
}

function addNpcAffinity(npc, delta) {
  if (!meta.npcAffinity) meta.npcAffinity = {};
  const k = getNpcAffinityKey(npc);
  const cur = Number(meta.npcAffinity[k]) || 0;
  meta.npcAffinity[k] = Math.max(0, Math.min(100, cur + delta));
  saveMeta();
  return meta.npcAffinity[k];
}

export function openNpcModal(entityId) {
  const npc = state.entities.find(e => e.id === entityId && e.hp > 0);
  if (!npc) return;
  state.activeNpcId = npc.id;
  renderNpcModal();
  openOverlay('npc-overlay');
}

export function renderNpcModal(customMsg = '') {
  const body = document.getElementById('npc-body');
  const titleEl = document.getElementById('npc-modal-title');
  if (!body) return;
  const npc = state.entities.find(e => e.id === state.activeNpcId && e.hp > 0);
  if (!npc) { closeModal('npc-overlay'); return; }
  const p = state.player;
  const k = getNpcAffinityKey(npc);
  const rel = getRelationship(npc);
  const stMeta = REL_STATUS_META[rel.status] || REL_STATUS_META.stranger;
  const today = getAbsoluteDay();
  const talkedToday = rel.lastTalkDay === today;
  const giftedToday = rel.lastGiftDay === today;
  const gLv = getGlobalLevel(npc.realm || 0, npc.tier || 0, npc.level || 1);
  const isSameClan = !!(meta.sect && meta.sect.id && npc.clan === meta.sect.id);
  const reqTrust = isSameClan ? 20 : 32;
  const canComp = (rel.trust >= reqTrust && rel.status !== 'blood_feud' && rel.status !== 'betrayed' && rel.status !== 'rival') || admin.godMode;
  const trustPct = Math.max(0, Math.min(100, rel.trust));
  const affPct = Math.max(0, Math.min(100, rel.affection));

  const q = meta.activeNpcQuest;
  const isThisQuest = q && q.npcKey === k;
  const qDone = isThisQuest && (q.type === 'herb' ? (p.inv.herb >= q.target) : (q.progress >= q.target));
  const qTemplate = npc.questTemplate || {
    type: 'hunt', target: 3, title: `${npc.factionName || 'Klan'} Av Görevi`,
    desc: 'Çevrede 3 Ruhsal Canavar yen.', rewardStones: 30, rewardInsight: 14
  };

  if (titleEl) titleEl.textContent = `💬 ${npc.name} · Sv.${gLv}`;

  const defaultGreeting = rel.status === 'blood_feud'
    ? 'Aramızda kan davası var! Bir adım daha atarsan kılıcımı çekerim!'
    : rel.status === 'betrayed'
      ? 'Beni aldattıktan sonra hâlâ karşıma çıkabiliyor musun?!'
      : (meta.life >= 2 && npc.regressDialogue
        ? npc.regressDialogue
        : (npc.dialogues && npc.dialogues.length
          ? npc.dialogues[Math.floor(Math.max(0, rel.trust) / 25) % npc.dialogues.length]
          : `Selamlar yetiştirici. Ben ${npc.name} (${npc.factionName || 'Gezgin'}).`));

  const dialogHtml = customMsg || `"${defaultGreeting}"`;

  // Romance / Bond stage button
  let bondBtnHtml = '';
  if (rel.status === 'married') {
    bondBtnHtml = `<button class="m-btn gold" disabled style="opacity:.85">💍 Eşin (+%25 Çift Yetiştirme Qi)</button>`;
  } else if (rel.status === 'dao_partner') {
    bondBtnHtml = `<button class="m-btn gold" id="npc-marry">💍 Evlen (150D · +%25 Qi)</button>`;
  } else if (rel.status === 'courting') {
    bondBtnHtml = `<button class="m-btn gold" id="npc-dao">💞 Dao Yoldaşı Ol (62 Güven &amp; 60 Sevgi)</button>`;
  } else if (rel.status !== 'blood_feud' && rel.status !== 'betrayed' && rel.status !== 'rival' && !npc.isCivilian) {
    bondBtnHtml = `<button class="m-btn jade" id="npc-court">🌹 Gönül Bağı Kur (38 Güven &amp; 32 Sevgi)</button>`;
  }

  body.innerHTML = `
    <div class="npc-head-card">
      <div class="info">
        <b style="color:${npc.color || '#56e3c2'}">${npc.name}</b>
        <small>${npc.title || (npc.role === 'soldier' ? 'Krallık Muhafızı' : npc.role || 'Yetiştirici')} · ${npc.factionName || 'Bağımsız'} · Sv.${gLv} ${npc.isCompanion ? '· 🤝 YOLDAŞ' : ''}</small>
        <small style="color:#b8d4ca">Güven: <b>${Math.round(rel.trust)}</b> · Sevgi: <b>${Math.round(rel.affection)}</b> · Saygı: <b>${Math.round(rel.respect)}</b>${rel.jealousy > 0 ? ` · <span style="color:#ff857a">Kıskançlık: ${Math.round(rel.jealousy)}</span>` : ''}</small>
      </div>
      <div class="npc-aff-wrap">
        <div style="display:flex;justify-content:space-between">
          <span style="color:${stMeta.color};font-weight:700">${stMeta.label}</span>
          <span>${Math.round((trustPct + affPct) / 2)}/100</span>
        </div>
        <div class="npc-aff-track"><div class="npc-aff-fill" style="width:${trustPct}%;background:${stMeta.color}"></div></div>
      </div>
    </div>
    <div class="npc-dialog-box" id="npc-dialog">${dialogHtml}</div>
    <div class="npc-wheel-grid">
      <button class="npc-act jade" id="npc-talk" ${talkedToday ? 'style="opacity:.65"' : ''}><span class="n-ico">💬</span>Konuş<small>${talkedToday ? 'Bugün konuşuldu' : 'Günlük +Güven'}</small></button>
      <button class="npc-act gold" id="npc-gift" ${giftedToday ? 'style="opacity:.65"' : ''}><span class="n-ico">🎁</span>Hediye<small>${giftedToday ? 'Bugün verildi' : (p.inv.herb > 0 ? '1 Ot (Günlük)' : '20D Taş')}</small></button>
      <button class="npc-act" id="npc-trade"><span class="n-ico">⚖️</span>Ticaret<small>Pazar &amp; Simya</small></button>
      <button class="npc-act gold" id="npc-spar"><span class="n-ico">🥋</span>İdman<small>Ölümsüz Antrenman</small></button>
      <button class="npc-act ${npc.isCompanion ? 'gold' : 'jade'}" id="npc-comp" ${!npc.isCompanion && !canComp ? 'disabled style="opacity:.45"' : ''}><span class="n-ico">🤝</span>${npc.isCompanion ? 'Yoldaşı Bırak' : 'Yoldaş Al'}<small>${npc.isCompanion ? 'Takibi bırakır' : `Min ${reqTrust} Güven`}</small></button>
      <button class="npc-act ${qDone ? 'gold' : 'jade'}" id="npc-quest"><span class="n-ico">📜</span>${qDone ? 'Ödülü Al!' : isThisQuest ? `Görev (${q.type === 'herb' ? Math.min(p.inv.herb, q.target) : q.progress}/${q.target})` : 'Görev Al'}<small>${qDone ? 'Tamamlandı ✨' : qTemplate.title}</small></button>
      <button class="npc-act" id="npc-steal"><span class="n-ico">🧤</span>Hırsızlık<small>Gizlice Aşır (Risk!)</small></button>
      <button class="npc-act danger" id="npc-duel"><span class="n-ico">⚔️</span>Meydan Oku<small>Öldürmek Suçtur!</small></button>
    </div>
    <div class="btn-grid" style="margin-top:6px">
      ${bondBtnHtml}
      ${rel.status !== 'sworn' && rel.status !== 'married' && rel.status !== 'dao_partner' && rel.status !== 'blood_feud' && rel.status !== 'betrayed' ? `<button class="m-btn sky" id="npc-sworn">🛡️ Kan Kardeşi Ol (55 Güven)</button>` : ''}
      <button class="m-btn" id="npc-inspect">👁 İncele &amp; Geçmiş</button>
    </div>
    ${npc.isRefugee ? `<div class="sec-title" style="margin-top:6px;color:#9cf5ff">🧊 Yıkılan Dış Dünya Mültecisi (${npc.refugeeOrigin || 'Buz Ötesi'})</div>
    <div class="btn-grid">
      <button class="m-btn jade" id="ref-heal" ${npc.refugeeHelped ? 'disabled style="opacity:.45"' : ''}>${npc.refugeeHelped ? '✅ İyileştirildi' : '🌿 İyileştir & Sır Öğren (1 Ot / 10D)'}</button>
      <button class="m-btn gold" id="ref-shelter" ${npc.refugeeSheltered ? 'disabled style="opacity:.45"' : ''}>${npc.refugeeSheltered ? '✅ Klana Sığındı' : '🏡 Klana Sığınmacı Al'}</button>
    </div>` : ''}
    ${npc.isCompanion ? `<div class="sec-title" style="margin-top:6px">📋 Görev Ver (şu an: ${({ follow: 'Takip', guard: 'Nöbet', hunt: 'Av', gather: 'Toplama', scout: 'Keşif' })[npc.task || 'follow']})</div>
    <div class="btn-grid" style="grid-template-columns:repeat(5,1fr)">${[['follow', '🚶', 'Takip'], ['guard', '🛡️', 'Nöbet'], ['hunt', '🏹', 'Av'], ['gather', '⛏️', 'Toplama'], ['scout', '🧭', 'Keşif']].map(([id, ic, lb]) => `<button class="m-btn ${(npc.task || 'follow') === id ? 'gold' : 'jade'}" data-task="${id}">${ic}<br>${lb}</button>`).join('')}</div>
    <div style="font-size:9px;color:#9fb5ad;margin-top:3px">Nöbet: bulunduğun yeri korur · Av: çevrede canavar avlar, taş getirir · Toplama: ot &amp; taş toplar · Keşif: köyleri gezer, klan katkısı getirir.</div>` : ''}`;

  const refHealBtn = body.querySelector('#ref-heal');
  if (refHealBtn) {
    refHealBtn.onclick = () => {
      if (npc.refugeeHelped) return;
      if (p.inv.herb > 0) p.inv.herb--;
      else if (p.stones >= 10) p.stones -= 10;
      else if (!admin.godMode) { renderNpcModal('<span style="color:#ff8585">İyileştirmek için en az 1 Ruhsal Ot veya 10D Taş gerek.</span>'); return; }
      npc.refugeeHelped = true;
      npc.hp = npc.maxHp;
      addSectContrib(20);
      const clue = unlockNextConspiracyClue(npc.name);
      sfx('break', p.realm);
      renderNpcModal(clue
        ? `"Hayatımı kurtardın… sana duvarın ötesindeki gerçeği anlatmalıyım:"<br><b style="color:#9cf5ff">🕵️ ${clue.title}: ${clue.text}</b>`
        : `"Minnettarım yetiştirici! Buz Duvarı’nın sırrını artık biliyorsun — gökyüzüne dikkat et!"`);
      updateHUD();
    };
  }
  const refShelterBtn = body.querySelector('#ref-shelter');
  if (refShelterBtn) {
    refShelterBtn.onclick = () => {
      if (npc.refugeeSheltered) return;
      npc.refugeeSheltered = true;
      if (!meta.disciples) meta.disciples = [];
      meta.disciples.push({
        id: 'ref_disc_' + Date.now().toString(36),
        name: npc.name.replace(' (Mülteci)', ''),
        age: 18 + Math.floor(Math.random() * 9),
        grade: 'Üstün Kök',
        color: npc.color || '#9cf5ff',
        qiMult: 1.55,
        trait: 'Dış Diyar Sığınmacısı',
        level: Math.max(2, npc.level || 2),
        xp: 0,
        role: 'guard',
        apprentice: false,
        loyalty: 95
      });
      saveMeta();
      sfx('break', p.realm);
      addLog(`🏡 ${npc.name} klanına sığınmacı mürit olarak katıldı!`);
      renderNpcModal(`"Bizi kabul ettiğin için sağ ol! Klanın için nöbet tutup dış diyar bilgimizi paylaşacağım."<br><b style="color:var(--gold)">🏡 Klana Nöbetçi olarak katıldı!</b>`);
      updateHUD();
    };
  }

  body.querySelector('#npc-talk').onclick = () => {
    const res = interactTalkNpc(npc);
    if (!res.ok) {
      renderNpcModal(`<span style="color:#ffd166">${res.msg}</span>`);
      return;
    }
    if (res.msg) {
      renderNpcModal(`<span style="color:#ff857a">${res.msg}</span>`);
      updateHUD();
      return;
    }
    const lines = npc.dialogues || [defaultGreeting];
    const picked = (meta.life >= 2 && npc.regressDialogue && Math.random() < 0.5)
      ? npc.regressDialogue
      : lines[Math.floor(Math.random() * lines.length)];
    sfx('qi', p.realm);
    if (!npc.talkedQi) {
      npc.talkedQi = true;
      gainQi(22, false);
      renderNpcModal(`"${picked}"<br><b style="color:var(--jade)">✨ Sohbetten ilham aldın: +22 Qi · Güven +${res.tGain} · Sevgi +${res.aGain}</b>`);
    } else {
      renderNpcModal(`"${picked}"<br><b style="color:var(--jade)">Güven +${res.tGain} · Sevgi +${res.aGain}</b>`);
    }
    updateHUD();
  };

  body.querySelector('#npc-gift').onclick = () => {
    const res = interactGiftNpc(npc);
    if (!res.ok) {
      renderNpcModal(`<b style="color:#ff8585">${res.msg}</b>`);
      return;
    }
    if (isSameClan) addSectContrib(8);
    sfx('coin', p.realm);
    renderNpcModal(`<b style="color:var(--gold)">🎁 ${res.msg}</b>`);
    updateHUD();
  };

  body.querySelector('#npc-steal').onclick = () => {
    const res = attemptStealFromNpc(npc);
    if (res.caught) {
      closeModal('npc-overlay');
      addLog(res.msg);
      showBanner('🚨 HIRSIZLIK SUÇÜSTÜ!', `${npc.name} alarm verdi — muhafızlar peşinde!`, '#ff4757');
      updateHUD();
      return;
    }
    addLog(res.msg);
    renderNpcModal(`<b style="color:${res.ok ? '#ffe27a' : '#ff6b6b'}">${res.msg}</b>`);
    updateHUD();
  };

  const courtBtn = body.querySelector('#npc-court');
  if (courtBtn) courtBtn.onclick = () => {
    const res = attemptRomanceOrBond(npc, 'court');
    renderNpcModal(`<b style="color:${res.cheated ? '#ff6b6b' : res.ok ? '#ff9ec4' : '#ffd166'}">${res.msg}</b>`);
    updateHUD();
  };
  const daoBtn = body.querySelector('#npc-dao');
  if (daoBtn) daoBtn.onclick = () => {
    const res = attemptRomanceOrBond(npc, 'dao_partner');
    renderNpcModal(`<b style="color:${res.cheated ? '#ff6b6b' : res.ok ? '#f6c445' : '#ffd166'}">${res.msg}</b>`);
    updateHUD();
  };
  const marryBtn = body.querySelector('#npc-marry');
  if (marryBtn) marryBtn.onclick = () => {
    const res = attemptRomanceOrBond(npc, 'marry');
    renderNpcModal(`<b style="color:${res.cheated ? '#ff6b6b' : res.ok ? '#ffe27a' : '#ffd166'}">${res.msg}</b>`);
    updateHUD();
  };
  const swornBtn = body.querySelector('#npc-sworn');
  if (swornBtn) swornBtn.onclick = () => {
    const res = attemptRomanceOrBond(npc, 'sworn');
    renderNpcModal(`<b style="color:${res.ok ? '#56e3c2' : '#ffd166'}">${res.msg}</b>`);
    updateHUD();
  };

  body.querySelector('#npc-trade').onclick = () => {
    closeModal('npc-overlay');
    openTrade();
    openOverlay('trade-overlay');
  };

  body.querySelector('#npc-spar').onclick = () => {
    npc.sparring = true;
    npc.hostile = true;
    npc.isCompanion = false;
    npc.hp = npc.maxHp;
    closeModal('npc-overlay');
    showBanner(`🥋 İDMAN BAŞLADI — ${npc.name}`, 'Ölüm yok! Rakibi %25 cana indir → +Qi & +12 İlişki!', '#f6c445');
    addLog(`🥋 ${npc.name} ile dostane idman başladı!`);
    updateHUD();
  };

  body.querySelectorAll('[data-task]').forEach(b => {
    b.onclick = () => {
      const tk = b.dataset.task;
      npc.task = tk;
      npc.taskPos = { x: p.x, y: p.y };
      npc.taskT = 0;
      if (npc.discipleId && meta.disciples) {
        const dd = meta.disciples.find(x => x.id === npc.discipleId);
        if (dd && tk !== 'follow') dd.role = 'squad';
      }
      sfx('coin', p.realm);
      addLog(`📋 ${npc.name}: yeni görev → ${b.textContent.trim()}`);
      renderNpcModal();
    };
  });
  body.querySelector('#npc-comp').onclick = () => {
    if (!npc.isCompanion && !canComp) return;
    npc.isCompanion = !npc.isCompanion;
    npc.hostile = false;
    npc.sparring = false;
    sfx('break', p.realm);
    if (npc.isCompanion) {
      renderNpcModal(`"Seninle omuz omuza savaşmak onurdur! Nereye gidersen arkandayım."<br><b style="color:var(--jade)">🤝 ${npc.name} artık Yoldaşın!</b>`);
      addLog(`🤝 ${npc.name} yoldaş olarak sana katıldı!`);
    } else {
      renderNpcModal(`"Peki, konakta seni bekliyor olacağım."<br><b style="color:var(--muted)">${npc.name} yoldaşlıktan ayrıldı.</b>`);
    }
    updateHUD();
  };

  body.querySelector('#npc-quest').onclick = () => {
    if (qDone) {
      if (q.type === 'herb') p.inv.herb = Math.max(0, p.inv.herb - q.target);
      p.stones += q.rewardStones;
      meta.insight += q.rewardInsight;
      p.lifeEarnedInsight += q.rewardInsight;
      meta.sectMissionsDone = (meta.sectMissionsDone || 0) + 1;
      meta.activeNpcQuest = null;
      const newAff = addNpcAffinity(npc, 18);
      if (isSameClan) addSectContrib(20);
      saveMeta();
      sfx('break', p.realm);
      showBanner('📜 KLAN GÖREVİ TAMAMLANDI!', `+${formatStones(q.rewardStones)} Taş · +18 İlişki`, '#56e3c2');
      renderNpcModal(`"Harika iş çıkardın! Klanımız seninle gurur duyuyor."<br><b style="color:var(--gold)">+${formatStones(q.rewardStones)} Taş · İlişki ${newAff}/100</b>`);
      updateHUD();
    } else if (isThisQuest) {
      renderNpcModal(`<b>Aktif Görev:</b> ${q.title} — ${q.desc}<br><small>İlerleme: ${q.type === 'herb' ? p.inv.herb : q.progress}/${q.target}</small>`);
    } else {
      meta.activeNpcQuest = {
        npcKey: k,
        npcName: npc.name,
        type: qTemplate.type,
        target: qTemplate.target,
        progress: 0,
        title: qTemplate.title,
        desc: qTemplate.desc,
        rewardStones: qTemplate.rewardStones,
        rewardInsight: qTemplate.rewardInsight
      };
      saveMeta();
      sfx('coin', p.realm);
      addLog(`📜 Yeni Görev: ${qTemplate.title}`);
      renderNpcModal(`"Görevi kabul ettin: <b>${qTemplate.title}</b> — ${qTemplate.desc}"<br><b style="color:var(--jade)">Tamamlayınca bana dön!</b>`);
      updateHUD();
    }
  };

  body.querySelector('#npc-inspect').onclick = () => {
    renderNpcModal(`
      <b>👁 ${npc.name} — Ayrıntılı İnceleme</b><br>
      Seviye: <b>Sv.${gLv}</b> · Ruhsal Kök: <b>${npc.root || 'Bilinmiyor'}</b><br>
      HP: <b>${formatNum(npc.hp)}/${formatNum(npc.maxHp)}</b> · Saldırı: <b>${formatNum(npc.atk || 0)}</b> · Savunma: <b>${formatNum(npc.def || 0)}</b><br>
      Klan: <b>${npc.factionName || 'Bağımsız'}</b> · İlişki: <b style="color:${rank.color}">${rank.label} (${aff}/100)</b>
    `);
  };

  body.querySelector('#npc-duel').onclick = () => {
    npc.hostile = true;
    npc.sparring = false;
    npc.isCompanion = false;
    npc.hp = npc.maxHp;
    closeModal('npc-overlay');
    showBanner(`⚔️ DÜELLO — ${npc.name}`, 'Gerçek meydan okuma başladı!', '#ff6b6b');
    addLog(`⚔️ ${npc.name} sana meydan okumayı kabul etti!`);
    updateHUD();
  };
}

// ==================== TECHNIQUE TREE & DAO COMPILER MODAL ====================
export function openTechModal() {
  renderTechModal();
  openOverlay('tech-overlay');
}

export function renderTechModal() {
  const body = document.getElementById('tech-body');
  if (!body) return;
  const p = state.player;
  const allTechs = getAllTechniques();
  const realmMult = 1 + p.realm * 0.14;

  if (currentTechTab === 'tree') {
    body.innerHTML = `<div style="font-size:10px;color:var(--jade)">Ruh Taşı: <b>${formatNum(p.stones)}</b> · Alem Teknik Çarpanı: <b>×${realmMult.toFixed(2)}</b> (Alem &amp; Teknik seviyesi arttıkça güç katlanır!)</div><div class="card-grid">` +
      allTechs.map(t => {
        const unlocked = meta.unlockedTechs.includes(t.id) || admin.godMode;
        const lv = meta.techLevels[t.id] || t.level || 1;
        const upCost = (8 + lv * 6) * 4;
        const unlockCost = (t.unlockCost || 15) * 3;
        const mast = Math.round(((meta.techMastery && meta.techMastery[t.id]) || 0));
        const remembered = !!(meta.pastTechs && meta.pastTechs[t.id]);
        const learningThis = meta.learning && meta.learning.id === t.id;
        const eqIdx = meta.equippedSlots.indexOf(t.id);
        const isCustom = String(t.id).startsWith('custom_');
        const effPower = (t.power * (1 + (lv - 1) * 0.35) * realmMult).toFixed(2);
        const effCd = Math.max(0.6, (t.cd || 2.0) * Math.max(0.55, 1 - (lv - 1) * 0.05)).toFixed(1);
        return `<div class="item-row">
          <div class="info">
            <b style="color:${t.color || '#fff'}">${t.ico} ${t.name} ${unlocked ? `(Sv.${lv} · Ustalık %${mast})` : learningThis ? `(📖 Öğreniliyor %${Math.round(100 - 100 * meta.learning.left / meta.learning.total)})` : remembered ? '(Hatırlanıyor — kolay öğrenilir)' : '(Bilinmiyor)'}</b>
            <small>${t.branch || 'Özel Dao'} · Güç ×${effPower} · CD ${effCd}s — ${t.desc}</small>
          </div>
          <div class="row-actions">
            ${!unlocked
              ? `<button class="m-btn gold" data-tunlock="${t.id}" ${(p.stones < unlockCost || meta.learning) ? 'disabled style="opacity:.4"' : ''}>${learningThis ? 'Öğreniliyor…' : `Öğren (${unlockCost}💎 · ${Math.round(learnTime(t) / 60)} dk)`}</button>`
              : `<button class="m-btn jade" data-tup="${t.id}" ${lv >= 10 || (p.stones < upCost && !admin.godMode) ? 'disabled style="opacity:.4"' : ''}>${lv >= 10 ? 'MAKS' : `↑ Sv.${lv + 1} (${admin.godMode ? '0' : upCost}💎)`}</button>
                 ${[0, 1, 2].map(si => `<button class="m-btn ${eqIdx === si ? 'gold' : ''}" data-teq="${t.id}" data-slot="${si}">T${si + 1}</button>`).join('')}
                 ${isCustom ? `<button class="m-btn danger" data-tdel="${t.id}" title="Özel tekniği sil">🗑</button>` : ''}`
            }
          </div>
        </div>`;
      }).join('') + `</div>`;

    body.querySelectorAll('[data-tunlock]').forEach(b => {
      b.onclick = () => {
        const t = getTechniqueById(b.dataset.tunlock);
        const cost = t ? (t.unlockCost || 15) * 3 : 15;
        if (t && !meta.learning && (p.stones >= cost || admin.godMode)) {
          if (!admin.godMode) p.stones -= cost;
          const tt = admin.godMode ? 1 : learnTime(t);
          meta.learning = { id: t.id, left: tt, total: tt };
          saveMeta();
          showBanner('📖 ÖĞRENME BAŞLADI', `${t.name} — ${Math.round(tt / 60)} dk sürecek (meditasyonla 2× hızlanır)`, '#8ee8ff');
          sfx('break', p.realm);
          renderTechModal();
          updateHUD();
        }
      };
    });
    body.querySelectorAll('[data-tup]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.tup;
        const lv = meta.techLevels[id] || 1;
        const cost = (8 + lv * 6) * 4;
        if (lv < 10 && (p.stones >= cost || admin.godMode)) {
          if (!admin.godMode) p.stones -= cost;
          meta.techLevels[id] = lv + 1;
          saveMeta();
          sfx('coin', p.realm);
          renderTechModal();
          updateHUD();
        }
      };
    });
    body.querySelectorAll('[data-teq]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.teq;
        const si = +b.dataset.slot;
        meta.equippedSlots[si] = id;
        saveMeta();
        sfx('coin', p.realm);
        renderTechModal();
        updateHUD();
      };
    });
    body.querySelectorAll('[data-tdel]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.tdel;
        meta.customTechs = (meta.customTechs || []).filter(x => x.id !== id);
        meta.unlockedTechs = meta.unlockedTechs.filter(x => x !== id);
        delete meta.techLevels[id];
        meta.equippedSlots = meta.equippedSlots.map(s => (s === id ? 'qi_slash' : s));
        saveMeta();
        renderTechModal();
        updateHUD();
      };
    });
  } else {
    // Dao Compiler (software-like spiritual energy manipulation!)
    const selForm = COMPILER_FORMS.find(f => f.id === compilerDraft.form) || COMPILER_FORMS[0];
    const selEl = COMPILER_ELEMENTS.find(e => e.id === compilerDraft.element) || COMPILER_ELEMENTS[0];
    const modBonus = compilerDraft.mods.reduce((acc, mid) => {
      const m = COMPILER_MODS.find(x => x.id === mid);
      return acc + (m ? m.bonus : 0);
    }, 0);
    const estPower = (selForm.power + modBonus).toFixed(2);
    const estCd = (selForm.cd + compilerDraft.mods.length * 0.35).toFixed(1);
    const compileCost = admin.godMode ? 0 : (20 + compilerDraft.mods.length * 6);
    const stoneCompileCost = compileCost * 4;
    const canCompile = p.stones >= stoneCompileCost || admin.godMode;

    body.innerHTML = `
      <div style="font-size:10px;color:var(--jade)">Ruh Taşı: <b>${formatStones(p.stones)}</b> · Derleme Maliyeti: <b>${formatStones(stoneCompileCost)}</b> (tüm modüller savaşta aktif çalışır)</div>
      <div class="sec-title">1. Teknik Adı (Boş bırakırsan otomatik adlandırılır)</div>
      <input id="comp-name" class="text-input" placeholder="Örn: Gök Yaran Yıldırım Kılıcı" value="${compilerDraft.name}" />
      <div class="sec-title">2. Biçim (Form)</div>
      <div class="btn-grid">${COMPILER_FORMS.map(f => `<button class="m-btn ${compilerDraft.form === f.id ? 'gold' : ''}" data-cform="${f.id}">${f.label}</button>`).join('')}</div>
      <div class="sec-title">3. Ruhsal Element (Öz)</div>
      <div class="btn-grid">${COMPILER_ELEMENTS.map(e => `<button class="m-btn ${compilerDraft.element === e.id ? 'jade' : ''}" data-cel="${e.id}" style="color:${e.color}">${e.label}</button>`).join('')}</div>
      <div class="sec-title">4. Dao Kod Modülleri (En fazla 3 modül seç · +24D Taş / modül)</div>
      <div class="btn-grid">${COMPILER_MODS.map(m => `<button class="m-btn ${compilerDraft.mods.includes(m.id) ? 'toggle-on' : ''}" data-cmod="${m.id}">${m.label}</button>`).join('')}</div>
      <div class="item-row">
        <div class="info">
          <b style="color:${selEl.color}">${selForm.ico} Önizleme: ${compilerDraft.name || (selEl.label + ' ' + selForm.label.replace(/^[^ ]+ /, ''))}</b>
          <small>Güç: ×${estPower} · Bekleme: ${estCd}s · Modüller: ${compilerDraft.mods.join(', ') || 'Yok'}</small>
        </div>
        <button class="m-btn gold" id="btn-compile-tech" ${canCompile ? '' : 'disabled style="opacity:.4"'}>⚡ Derle (${formatStones(stoneCompileCost)})</button>
      </div>`;

    const nameInput = document.getElementById('comp-name');
    if (nameInput) nameInput.oninput = () => { compilerDraft.name = nameInput.value; };
    body.querySelectorAll('[data-cform]').forEach(b => {
      b.onclick = () => { compilerDraft.form = b.dataset.cform; renderTechModal(); };
    });
    body.querySelectorAll('[data-cel]').forEach(b => {
      b.onclick = () => { compilerDraft.element = b.dataset.cel; renderTechModal(); };
    });
    body.querySelectorAll('[data-cmod]').forEach(b => {
      b.onclick = () => {
        const m = b.dataset.cmod;
        if (compilerDraft.mods.includes(m)) {
          compilerDraft.mods = compilerDraft.mods.filter(x => x !== m);
        } else if (compilerDraft.mods.length < 3) {
          compilerDraft.mods.push(m);
        }
        renderTechModal();
      };
    });
    const compileBtn = document.getElementById('btn-compile-tech');
    if (compileBtn) {
      compileBtn.onclick = () => {
        if (!admin.godMode && p.stones < stoneCompileCost) return;
        if (!admin.godMode) p.stones -= stoneCompileCost;
        const id = 'custom_' + Date.now().toString(36);
        const cleanName = (compilerDraft.name || '').trim() || `${selEl.label} ${selForm.label.replace(/^[^ ]+ /, '')}`;
        const newTech = {
          id,
          name: cleanName,
          ico: selForm.ico,
          branch: 'Özel Dao',
          form: selForm.id,
          element: selEl.id,
          mods: [...compilerDraft.mods],
          qiCost: 14,
          cd: Number(estCd),
          power: Number(estPower),
          color: selEl.color,
          unlocked: true,
          level: 1,
          desc: `Dao Derleyicisi ile üretildi (${compilerDraft.mods.join(', ') || 'Saf'}).`
        };
        meta.customTechs.push(newTech);
        meta.unlockedTechs.push(id);
        meta.techLevels[id] = 1;
        meta.equippedSlots[0] = id;
        compilerDraft.name = '';
        saveMeta();
        sfx('break', p.realm);
        showBanner('YENİ TEKNİK DERLENDİ!', `${newTech.ico} ${newTech.name} — T1 slotuna kuşandı!`, newTech.color);
        currentTechTab = 'tree';
        document.querySelectorAll('#tech-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === 'tree'));
        renderTechModal();
        updateHUD();
      };
    }
  }
}

// ==================== 7 WORLDS, FACTIONS & CHRONICLE MODAL ====================
export function openWorldModal() {
  renderWorldModal();
  openOverlay('world-overlay');
}

export function renderWorldModal() {
  const body = document.getElementById('world-body');
  if (!body) return;
  const p = state.player;
  const curW = getCurrentWorld();

  if (currentWorldTab === 'worlds') {
    const curCont = getContinentAt(p.x, p.y);
    const curSun = getSunlightAt(p.x, p.y);
    body.innerHTML = `<div style="font-size:10px;color:var(--jade)">Tek Dev BM Düz Dünya (37.000×37.000 px) · Konum: <b>${curSun.icon} ${curCont ? curCont.name : 'Büyük Deniz'}</b> · Ruh Taşı: <b>${formatStones(p.stones)}</b></div><div class="card-grid">` +
      state.continents.map(c => {
        const isHere = curCont && curCont.id === c.id;
        const sun = getSunlightAt(c.x, c.y);
        const jInfo = getCaravanTravelInfo(c.x, c.y);
        const adminTp = !!(admin.freeTeleport || admin.godMode);
        const canCaravan = !isHere && (adminTp || p.stones >= jInfo.cost);
        return `<div class="item-row" style="${isHere ? 'border-color:var(--jade);background:rgba(86,227,194,0.06)' : ''}">
          <div class="info">
            <b style="color:${isHere ? '#56e3c2' : '#ffe8a3'}">${sun.icon} ${c.name} ${isHere ? '★ BURADASIN' : ''}</b>
            <small>${sun.phaseLabel} · Qi ×${c.qiMult} · ${isHere ? 'Şu an bu kıtadasın' : `Mesafe: ${jInfo.dist}m · Kervan/Gemi: ${jInfo.days} gün (${formatStones(jInfo.cost)})`}</small>
          </div>
          <div class="row-actions">
            <button class="m-btn jade" data-cspec="${c.id}">👁 İzle</button>
            ${!isHere ? `<button class="m-btn sky" data-cway="${c.id}">🧭 Rota</button>` : ''}
            <button class="m-btn gold" data-cgo="${c.id}" ${isHere || !canCaravan ? 'disabled style="opacity:.4"' : ''}>${isHere ? 'Mevcut' : adminTp ? '🌀 Işınlan [Admin]' : `🐎 Gemi (${jInfo.days}g)`}</button>
          </div>
        </div>`;
      }).join('') + `</div>`;

    body.querySelectorAll('[data-cspec]').forEach(b => {
      b.onclick = () => {
        const c = state.continents.find(x => x.id === b.dataset.cspec);
        if (!c) return;
        closeModal('world-overlay');
        toggleSpectator(true, c.x, c.y, 0.085);
        const sun = getSunlightAt(c.x, c.y);
        showBanner(`👁 ${c.name}`, `${sun.icon} ${sun.phaseLabel} · Qi ×${c.qiMult}`, '#56e3c2');
      };
    });
    body.querySelectorAll('[data-cway]').forEach(b => {
      b.onclick = () => {
        const c = state.continents.find(x => x.id === b.dataset.cway);
        if (!c) return;
        closeModal('world-overlay');
        setWaypoint(c.x, c.y, c.name, '#ffe27a');
        updateHUD();
      };
    });
    body.querySelectorAll('[data-cgo]').forEach(b => {
      b.onclick = () => {
        const c = state.continents.find(x => x.id === b.dataset.cgo);
        if (!c) return;
        if (admin.freeTeleport || admin.godMode) {
          closeModal('world-overlay');
          state.spectator.active = false;
          teleportToContinent(c.id, updateHUD);
          sfx('regress', p.realm);
          showBanner(`🌀 ${c.name}`, 'Admin Test Işınlanması', '#f6c445');
          return;
        }
        const res = startCaravanJourney(c.x, c.y, c.name, updateHUD);
        if (!res.ok) {
          showBanner('🐎 Kervan Yolculuğu', res.msg, '#ff9f43');
          return;
        }
        closeModal('world-overlay');
        addLog(res.msg);
        showBanner(res.ambushed ? '⚠️ YOLCULUKTA PUSU!' : `🐎 ${c.name}`, res.msg, res.ambushed ? '#ff4757' : '#f6c445');
      };
    });
  } else if (currentWorldTab === 'settlements') {
    const filter = state.settlementFilter || 'all';
    const contFilters = [
      { id: 'all', lbl: `Tümü (${(state.settlements || []).length})` },
      { id: 'jade_valley', lbl: 'Yeşim Vadi' },
      { id: 'sky_peaks', lbl: 'Gök Sıradağ' },
      { id: 'crimson_desert', lbl: 'Kızıl Çöl' },
      { id: 'shadow_marsh', lbl: 'Bataklık' },
      { id: 'south_frost', lbl: 'Buz Kıyısı' },
      { id: 'pole', lbl: 'Kutup' }
    ];
    const list = (state.settlements || []).filter(s => filter === 'all' || s.cont === filter);
    body.innerHTML = `<div class="btn-grid four" style="margin-bottom:4px">${contFilters.map(f => `<button class="m-btn ${filter === f.id ? 'gold' : ''}" data-sfilt="${f.id}">${f.lbl}</button>`).join('')}</div>
      <div class="card-grid">` +
      list.map(s => {
        const tm = SETTLEMENT_TYPE_META[s.type] || { ico: '📍', label: 'Yerleşim' };
        return `<div class="item-row" style="border-color:${s.color || 'var(--border)'}">
          <div class="info">
            <b style="color:${s.color || 'var(--gold)'}">${tm.ico} ${s.name}</b>
            <small>${tm.label} · ${s.owner} · Nüfus: ${s.pop ? formatNum(s.pop) : '—'} · Refah: ${s.prosp}</small>
            <small style="color:var(--jade)">Üretim: ${s.prod}</small>
          </div>
          <div class="row-actions">
            <button class="m-btn gold" data-senter="${s.id}">🚪 Gir</button>
            <button class="m-btn jade" data-smap="${s.id}">👁 Harita</button>
            <button class="m-btn" data-stp="${s.id}">🌀 Git</button>
          </div>
        </div>`;
      }).join('') + `</div>`;

    body.querySelectorAll('[data-sfilt]').forEach(b => {
      b.onclick = () => { state.settlementFilter = b.dataset.sfilt; renderWorldModal(); };
    });
    body.querySelectorAll('[data-senter]').forEach(b => {
      b.onclick = () => { openSettlementModal(b.dataset.senter); };
    });
    body.querySelectorAll('[data-smap]').forEach(b => {
      b.onclick = () => {
        const s = (state.settlements || []).find(x => x.id === b.dataset.smap);
        if (!s) return;
        closeModal('world-overlay');
        toggleSpectator(true, s.x, s.y, 0.35);
        showBanner(`${(SETTLEMENT_TYPE_META[s.type] || { ico: '📍' }).ico} ${s.name}`, s.desc, s.color || '#f6c445');
      };
    });
    body.querySelectorAll('[data-stp]').forEach(b => {
      b.onclick = () => {
        const s = (state.settlements || []).find(x => x.id === b.dataset.stp);
        if (!s) return;
        closeModal('world-overlay');
        state.spectator.active = false;
        p.x = s.x;
        p.y = s.y + 52;
        state.camera.x = p.x;
        state.camera.y = p.y;
        sfx('regress', p.realm);
        showBanner(`🌀 ${s.name}`, `${s.owner} · ${s.prod}`, s.color || '#56e3c2');
        updateHUD();
      };
    });
  } else if (currentWorldTab === 'factions') {
    const rankData = getSectRankData();
    const mySectCard = meta.sect && meta.sect.id
      ? `<div class="item-row" style="border-color:var(--gold);background:rgba(246,196,69,0.08)">
          <div class="info">
            <b style="color:var(--gold)">⛩️ Tarikatım: ${meta.sect.name} · ${rankData.name}</b>
            <small>Katkı: <b>${meta.sect.contrib}</b> · Bonus: Qi +%${Math.round(rankData.qiBonus * 100)}, Saldırı +%${Math.round(rankData.atkBonus * 100)}</small>
          </div>
          <div class="row-actions">
            <button class="m-btn jade" id="btn-sect-donate" ${p.inv.herb < 2 ? 'disabled style="opacity:.4"' : ''}>🌿 2 Ot Bağışla (+20)</button>
            <button class="m-btn gold" id="btn-sect-duel">⚔️ Turnuva</button>
          </div>
        </div>`
      : `<div style="font-size:10px;color:var(--jade)">Henüz bir tarikata katılmadın. Aşağıdan bir Tarikata katılıp rütbe yükseltebilirsin!</div>`;

    const cb = meta.clanBuildings || { alchemy: 1, tech: 1, defense: 1 };
    const bList = [
      { key: 'alchemy', ico: '⚗️', name: 'Simya Ocağı', baseCost: 60, desc: '+%8 Qi hızı / Sv' },
      { key: 'tech', ico: '📜', name: 'Teknik Kitaplığı', baseCost: 75, desc: '+%10 Teknik gücü / Sv' },
      { key: 'defense', ico: '⚡', name: 'Klan Koruma Dizisi', baseCost: 90, desc: 'Sv.2+ Yeşim Yıldırım Sütunu!' }
    ];
    const buildingsHtml = `<div class="sec-title">🏛️ Gölge Söğüt Klan Binaları (Yükselt &amp; Güçlen)</div><div class="btn-grid">` +
      bList.map(b => {
        const lv = cb[b.key] || 1;
        const cost = b.baseCost * lv;
        const maxed = lv >= 5;
        const canUp = !maxed && (admin.godMode || p.stones >= cost);
        return `<button class="m-btn ${maxed ? 'jade' : canUp ? 'gold' : ''}" data-cbup="${b.key}" ${!canUp ? 'disabled style="opacity:.48"' : ''}>
          ${b.ico} ${b.name} <b>Sv.${lv}/5</b><br><small style="color:var(--muted);font-weight:500">${b.desc} · ${maxed ? 'MAKS' : (admin.godMode ? 'Ücretsiz' : formatStones(cost))}</small>
        </button>`;
      }).join('') + `</div>`;

    const conqList = meta.conqueredFactions || [];
    const allyList = meta.alliedFactions || [];
    const tributeAmt = conqList.length * 25 + allyList.length * 5;
    const pLv = getGlobalLevel(p.realm, p.tier, p.level);
    const canFoundSect = !meta.customSect && (admin.godMode || pLv >= 5);
    const wcList = state.wallCannons || [];
    const wcActive = wcList.filter(c => c.status === 'active').length;
    const obList = (state.outerBases || []).filter(b => !b.destroyed);
    const wcBar = wcList.length ? `<div class="item-row" style="border-color:rgba(120,214,255,0.45);background:rgba(120,214,255,0.07)">
      <div class="info">
        <b style="color:#78d6ff">🛡️ Buz Duvarı Savunması · Antik Toplar (${wcActive}/${wcList.length}) &amp; Dış Üsler (${obList.length})</b>
        <small>Top menzili dışında düşman karargahları ve mülteci kampları var · Topları onar veya dış üslere baskın yap!</small>
      </div>
      <div class="row-actions">
        <button class="m-btn sky" id="btn-world-cannons">💠 Toplar &amp; Tamir</button>
        <button class="m-btn danger" id="btn-world-outerbases">🌌 Dış Üsler</button>
      </div>
    </div>` : '';

    const diplomacyBar = `${wcBar}<div class="item-row" style="border-color:rgba(86,227,194,0.45);background:rgba(86,227,194,0.07)">
      <div class="info">
        <b style="color:var(--jade)">👑 Diplomasi &amp; Bölge Haracı</b>
        <small>Fethedilen: <b>${conqList.length}</b> · Müttefik: <b>${allyList.length}</b> · 5 Günlük Gelir: <b style="color:var(--gold)">+${formatStones(tributeAmt)} Taş</b></small>
      </div>
      <div class="row-actions">
        ${meta.customSect
          ? `<button class="m-btn gold" disabled>👑 Patrik Sensin</button>`
          : `<button class="m-btn ${canFoundSect ? 'gold' : ''}" id="btn-found-sect" ${!canFoundSect ? 'disabled style="opacity:.45"' : ''}>👑 Kendi Tarikatını Kur ${canFoundSect ? '' : '(Sv.5)'}</button>`}
      </div>
    </div>`;

    const discList = meta.disciples || [];
    const disciplesHtml = `<div class="item-row" style="border-color:rgba(246,196,69,0.45);background:rgba(246,196,69,0.06)">
      <div class="info">
        <b style="color:var(--gold)">👥 Mürit Kadrom (${discList.length} Kişi) &amp; Eğitim</b>
        <small>Bölüktekiler seninle savaşır · Madenci: +12D/5G · Simyacı: +1 Ot/5G · Elçi: +8 Katkı/5G</small>
      </div>
      <div class="row-actions">
        <button class="m-btn gold" id="btn-sect-sermon">📜 Meydan Vaazı</button>
        <button class="m-btn jade" id="btn-send-expedition">🧭 Sefer Gönder</button>
      </div>
    </div><div class="card-grid">` +
      discList.map((d, idx) => {
        const rm = DISCIPLE_ROLES.find(r => r.id === d.role) || DISCIPLE_ROLES[0];
        return `<div class="item-row" style="border-color:${d.apprentice ? 'var(--gold)' : d.color || 'var(--border)'}">
          <div class="info">
            <b style="color:${d.color || 'var(--jade)'}">${d.apprentice ? '🌟 ' : ''}${d.name} · Sv.${d.level || 1} (${d.grade})</b>
            <small>Rol: <b>${rm.ico} ${rm.label}</b> · Özellik: ${d.trait} · Sadakat: ${d.loyalty || 75}</small>
          </div>
          <div class="row-actions">
            <button class="m-btn jade" data-drole="${idx}">${rm.ico} Rol</button>
            <button class="m-btn ${d.apprentice ? 'gold' : ''}" data-dapp="${idx}">${d.apprentice ? '🌟 Çırak' : '☆ Çırak'}</button>
            <button class="m-btn" data-dherb="${idx}" ${p.inv.herb < 1 ? 'disabled style="opacity:.4"' : ''}>🌿 +Sv</button>
          </div>
        </div>`;
      }).join('') + `</div>`;

    body.innerHTML = mySectCard + diplomacyBar + disciplesHtml + buildingsHtml +
      `<div style="font-size:10px;color:var(--gold)">Dev BM Düz Dünya — Ölümlü Krallıklar, Klanlar &amp; Yetiştirme Tarikatları</div><div class="card-grid">` +
      state.factions.map(f => {
        const h = f.hierarchy || {};
        const isMine = meta.sect && meta.sect.id === f.id;
        const isDead = !!f.destroyed;
        const isConq = conqList.includes(f.id);
        const isAlly = allyList.includes(f.id);
        const canAlly = !isDead && !isMine && !isConq && !isAlly && (admin.godMode || p.stones >= 80);
        const canDestroy = !isDead && !isMine && (isConq || admin.godMode);
        const hText = f.type === 'sect'
          ? `Dış Mürit: ${h.outer || 0} · İç Mürit: ${h.inner || 0} · Yaşlı: ${h.elders || 0}`
          : `Piyade: ${h.infantry || 0} · Şövalye: ${h.knights || 0} · Ölümlü Genç: ${h.mortalYouths || 0}`;
        const statusTag = isDead ? '💥 YIKILDI (Göç)' : isConq ? '👑 FETİH (+25D/5G)' : isAlly ? '🤝 MÜTTEFİK (+5D/5G)' : (f.relation || 'Barış');
        return `<div class="item-row" style="${isDead ? 'opacity:0.5;border-color:#ff5b5b' : isConq ? 'border-color:var(--gold);background:rgba(246,196,69,0.08)' : isAlly ? 'border-color:var(--jade)' : ''}">
          <div class="info">
            <b style="color:${isDead ? '#ff8a8a' : f.color}">${f.type === 'sect' ? '⛩️' : f.type === 'clan' ? '🏡' : '🏰'} ${f.name} ${isMine ? '★ ÜYESİN' : ''}</b>
            <small>Güç: ${f.power} · Durum: <b>${statusTag}</b> · ${hText}</small>
          </div>
          <div class="row-actions">
            ${!isDead && f.type === 'sect' && !isMine && !isConq ? `<button class="m-btn gold" data-fjoin="${f.id}">⛩️ Katıl</button>` : ''}
            ${canAlly ? `<button class="m-btn jade" data-fally="${f.id}">🤝 İttifak</button>` : ''}
            ${!isDead && !isMine && !isConq ? `<button class="m-btn danger" data-fconq="${f.id}">⚔️ Fethet</button>` : ''}
            ${canDestroy ? `<button class="m-btn danger" data-fdest="${f.id}">💥 Yık</button>` : ''}
            <button class="m-btn" data-ffocus="${f.id}">👁 Odaklan</button>
          </div>
        </div>`;
      }).join('') + `</div>`;

    const wcBtn = document.getElementById('btn-world-cannons');
    if (wcBtn) {
      wcBtn.onclick = () => {
        closeModal('world-overlay');
        openWallCannonModal();
      };
    }
    const obBtn = document.getElementById('btn-world-outerbases');
    if (obBtn) {
      obBtn.onclick = () => {
        closeModal('world-overlay');
        openOuterBaseModal();
      };
    }
    const sermBtn = document.getElementById('btn-sect-sermon');
    if (sermBtn) {
      sermBtn.onclick = () => {
        if (holdSermon(showBanner, addLog)) {
          sfx('break', p.realm);
          renderWorldModal();
          updateHUD();
        }
      };
    }
    const expBtn = document.getElementById('btn-send-expedition');
    if (expBtn) {
      expBtn.onclick = () => {
        if (launchPlayerExpedition(addLog, showBanner)) {
          sfx('qi', p.realm);
          closeModal('world-overlay');
          updateHUD();
        }
      };
    }
    body.querySelectorAll('[data-drole]').forEach(b => {
      b.onclick = () => {
        const d = (meta.disciples || [])[+b.dataset.drole];
        if (!d) return;
        const idx = DISCIPLE_ROLES.findIndex(r => r.id === d.role);
        d.role = DISCIPLE_ROLES[(idx + 1) % DISCIPLE_ROLES.length].id;
        saveMeta();
        syncSquadEntities();
        sfx('coin', p.realm);
        renderWorldModal();
        updateHUD();
      };
    });
    body.querySelectorAll('[data-dapp]').forEach(b => {
      b.onclick = () => {
        const d = (meta.disciples || [])[+b.dataset.dapp];
        if (!d) return;
        if (!d.apprentice && (meta.disciples || []).filter(x => x.apprentice).length >= 3) {
          addLog('🌟 En fazla 3 Özel Çırak seçebilirsin!');
          return;
        }
        d.apprentice = !d.apprentice;
        saveMeta();
        syncSquadEntities();
        sfx('qi', p.realm);
        renderWorldModal();
        updateHUD();
      };
    });
    body.querySelectorAll('[data-dherb]').forEach(b => {
      b.onclick = () => {
        const d = (meta.disciples || [])[+b.dataset.dherb];
        if (!d || p.inv.herb < 1) return;
        p.inv.herb--;
        d.level = (d.level || 1) + 1;
        d.loyalty = Math.min(100, (d.loyalty || 75) + 6);
        saveMeta();
        syncSquadEntities();
        sfx('qi', p.realm);
        addLog(`🌿 ${d.name} Ruhsal Ot ile Sv.${d.level} oldu!`);
        renderWorldModal();
        updateHUD();
      };
    });
    body.querySelectorAll('[data-fdest]').forEach(b => {
      b.onclick = () => {
        destroyFaction(b.dataset.fdest, meta.sect ? meta.sect.name : 'Oyuncu', addChronicle, showBanner);
        sfx('thunder', p.realm);
        renderWorldModal();
        updateHUD();
      };
    });

    const foundBtn = document.getElementById('btn-found-sect');
    if (foundBtn) {
      foundBtn.onclick = () => {
        meta.customSect = true;
        meta.sect = { id: 'player_sect', name: 'Kadim Döngü Tarikatı', rank: 4, contrib: Math.max(500, (meta.sect && meta.sect.contrib) || 0) };
        saveMeta();
        sfx('break', p.realm);
        showBanner('👑 KADİM DÖNGÜ TARİKATI KURULDU!', 'Artık Tarikat Patriğisin! Bölgeleri fethedip haraç topla!', '#f6c445');
        addLog('👑 Kadim Döngü Tarikatı kuruldu!');
        renderWorldModal();
        updateHUD();
      };
    }
    body.querySelectorAll('[data-cbup]').forEach(b => {
      b.onclick = () => {
        const key = b.dataset.cbup;
        const spec = bList.find(x => x.key === key);
        if (!spec) return;
        if (!meta.clanBuildings) meta.clanBuildings = { alchemy: 1, tech: 1, defense: 1 };
        const lv = meta.clanBuildings[key] || 1;
        const cost = spec.baseCost * lv;
        if (lv >= 5 || (!admin.godMode && p.stones < cost)) return;
        if (!admin.godMode) p.stones -= cost;
        meta.clanBuildings[key] = lv + 1;
        if (key === 'defense') spawnClanDefensePillars();
        saveMeta();
        sfx('break', p.realm);
        showBanner(`🏛️ ${spec.name} Sv.${lv + 1}!`, key === 'defense' ? 'Avluna Yeşim Yıldırım Sütunları dikildi!' : spec.desc, '#56e3c2');
        renderWorldModal();
        updateHUD();
      };
    });
    const donBtn = document.getElementById('btn-sect-donate');
    if (donBtn) {
      donBtn.onclick = () => {
        if (p.inv.herb >= 2) {
          p.inv.herb -= 2;
          addSectContrib(20);
          sfx('coin', p.realm);
          renderWorldModal();
          updateHUD();
        }
      };
    }
    const duelBtn = document.getElementById('btn-sect-duel');
    if (duelBtn) {
      duelBtn.onclick = () => {
        closeModal('world-overlay');
        state.spectator.active = false;
        spawnArenaRival();
        showBanner('⚔️ TARİKAT TURNUVASI!', 'Rakibini yenip +35 Katkı kazan!', '#ff9f43');
        updateHUD();
      };
    }
    body.querySelectorAll('[data-fjoin]').forEach(b => {
      b.onclick = () => {
        const fac = state.factions.find(x => x.id === b.dataset.fjoin);
        if (!fac) return;
        meta.customSect = false;
        meta.sect = { id: fac.id, name: fac.name, rank: 0, contrib: 0 };
        saveMeta();
        sfx('break', p.realm);
        showBanner(`⛩️ ${fac.name}`, 'Dış Mürit olarak tarikata katıldın! (+%10 Qi)', fac.color);
        renderWorldModal();
        updateHUD();
      };
    });
    body.querySelectorAll('[data-fally]').forEach(b => {
      b.onclick = () => {
        const fac = state.factions.find(x => x.id === b.dataset.fally);
        if (!fac) return;
        if (!admin.godMode && p.stones < 80) return;
        if (!admin.godMode) p.stones -= 80;
        if (!Array.isArray(meta.alliedFactions)) meta.alliedFactions = [];
        if (!meta.alliedFactions.includes(fac.id)) meta.alliedFactions.push(fac.id);
        fac.relation = 'Müttefik';
        saveMeta();
        sfx('coin', p.realm);
        showBanner(`🤝 ${fac.name} İLE İTTİFAK!`, 'Her 5 oyun gününde +5D Ruh Taşı ticaret payı alacaksın!', '#56e3c2');
        renderWorldModal();
        updateHUD();
      };
    });
    body.querySelectorAll('[data-fconq]').forEach(b => {
      b.onclick = () => {
        const fac = state.factions.find(x => x.id === b.dataset.fconq);
        if (!fac) return;
        closeModal('world-overlay');
        state.spectator.active = false;
        spawnConquestBattle(fac);
        showBanner(`⚔️ ${fac.name} FETİH MUHAREBESİ!`, 'Komutanı ve muhafızları yenip bölgeyi fethet!', '#ff6b6b');
        updateHUD();
      };
    });
    body.querySelectorAll('[data-ffocus]').forEach(b => {
      b.onclick = () => {
        const fac = state.factions.find(x => x.id === b.dataset.ffocus);
        if (!fac) return;
        closeModal('world-overlay');
        toggleSpectator(true, fac.x, fac.y, 0.55);
        showBanner(fac.name, fac.type === 'sect' ? 'Tarikat Merkezi & Yıldırım Sütunları' : 'Ölümlü Krallık Kalesi', fac.color);
      };
    });
  } else if (currentWorldTab === 'story') {
    const chapters = (data.story && data.story.chapters) || [];
    const fateStatus = meta.redNightCleared
      ? '✨ KADER DEĞİŞTİRİLDİ! (Kızıl Gece Püskürtüldü)'
      : state.redNightActive
        ? '🔥 KIZIL GECE BASKINI SÜRÜYOR! Akıncıları temizle!'
        : '⏳ Kader Bekliyor — Kızıl Gece Baskınına hazırlan!';
    body.innerHTML = `<div style="font-size:10px;color:var(--sky)">📖 7 Perdelik Regresyon Hikayesi — Hayat #${meta.life} ${meta.life >= 2 ? '(Regresör Diyalogları Aktif!)' : ''} · Tamamlanan: ${(meta.storyClaimed || []).length}/${chapters.length}</div>
      <div class="item-row" style="border-color:${meta.redNightCleared ? 'var(--jade)' : '#ff6b52'};background:${meta.redNightCleared ? 'rgba(86,227,194,0.08)' : 'rgba(255,90,70,0.10)'}">
        <div class="info">
          <b style="color:${meta.redNightCleared ? 'var(--jade)' : '#ff8a75'}">🔥 Kızıl Gece Baskını Olayı</b>
          <small>${fateStatus}</small>
        </div>
        <button class="m-btn ${meta.redNightCleared ? 'jade' : 'danger'}" id="btn-start-rednight" ${state.redNightActive ? 'disabled style="opacity:.45"' : ''}>${state.redNightActive ? 'Sürüyor…' : meta.redNightCleared ? '🔥 Tekrar Yaşa' : '🔥 Baskını Başlat'}</button>
      </div>` +
      chapters.map(ch => {
        const claimed = (meta.storyClaimed || []).includes(ch.id);
        const ready = checkStoryDone(ch.id);
        const line = meta.life >= 2 ? ch.regressText : ch.text;
        return `<div class="item-row" style="${claimed ? 'opacity:0.6' : ready ? 'border-color:var(--gold);background:rgba(246,196,69,0.08)' : ''}">
          <div class="info">
            <b style="color:${claimed ? 'var(--jade)' : 'var(--gold)'}">${claimed ? '✅' : ready ? '✨' : '📖'} ${ch.title}</b>
            <small><b>${ch.speaker}:</b> "${line}"</small>
            <small style="color:var(--jade)">Hedef: ${ch.goalText} · Ödül: +${formatStones(ch.rewardStones + (ch.rewardInsight || 0) * 2)} Taş</small>
          </div>
          <button class="m-btn ${ready && !claimed ? 'gold' : ''}" data-sclaim="${ch.id}" ${claimed || !ready ? 'disabled style="opacity:.45"' : ''}>${claimed ? 'Alındı' : ready ? '🎁 Ödülü Al' : 'Devam'}</button>
        </div>`;
      }).join('');

    const rnBtn = document.getElementById('btn-start-rednight');
    if (rnBtn) {
      rnBtn.onclick = () => {
        closeModal('world-overlay');
        state.spectator.active = false;
        spawnRedNightRaid();
        showBanner('🔥 KIZIL GECE BASKINI BAŞLADI!', 'Kızıl Ocak akıncılarını ve komutanını yen — kaderi değiştir!', '#ff5e57');
        addLog('🔥 Kızıl Ocak akıncıları Gölge Söğüt Konağı’na saldırdı!');
        updateHUD();
      };
    }

    body.querySelectorAll('[data-sclaim]').forEach(b => {
      b.onclick = () => {
        const ch = chapters.find(x => x.id === b.dataset.sclaim);
        if (!ch || (meta.storyClaimed || []).includes(ch.id) || !checkStoryDone(ch.id)) return;
        meta.storyClaimed.push(ch.id);
        p.stones += ch.rewardStones + (ch.rewardInsight || 0) * 2;
        p.lifeEarnedInsight += ch.rewardInsight;
        saveMeta();
        sfx('break', p.realm);
        showBanner(`📖 ${ch.title} TAMAM!`, `+${formatStones(ch.rewardStones + (ch.rewardInsight || 0) * 2)} Taş`, '#f6c445');
        renderWorldModal();
        updateHUD();
      };
    });
  } else {
    const foundClues = CONSPIRACY_CLUES.filter(c => (meta.conspiracyClues || []).includes(c.id));
    body.innerHTML = `<div class="sec-title" style="color:#9cf5ff">🕵️ Buz Duvarı &amp; Dış Dünya Komplosu (${foundClues.length}/${CONSPIRACY_CLUES.length})</div>` +
      (foundClues.length
        ? foundClues.map(c => `<div class="chronicle-item" style="border-left:2px solid #7ef9ff"><b style="color:#9cf5ff">${c.title}</b><br><small style="color:#dbeee8">${c.text}</small></div>`).join('')
        : `<div class="chronicle-item">Henüz bir sır çözülmedi. Buz Duvarı kırıklarından sürünerek geçen mültecilere yardım et veya Gök Gözcü kaptanlarını yen!</div>`) +
      `<div class="sec-title">Dünya Tarihçesi (Klan Rekabetleri, Kızıl Gece, Buz Duvarı Kırıkları, Gök Gemileri)</div>` +
      (state.chronicle.length
        ? state.chronicle.map(line => `<div class="chronicle-item">${line}</div>`).join('')
        : `<div class="chronicle-item">Henüz kayda değer bir olay yaşanmadı. Üstteki takvim hızını 5× veya 10× yaparak olayların akışını izleyebilirsin!</div>`);
  }
}

export function renderBag() {
  const p = state.player;
  const r = data.realms[p.realm] || data.realms[0];
  const wep = getEquippedWeapon();
  const rootEl = getRootElement();
  const rootQ = getRootQuality();
  const body = document.getElementById('bag-body');
  const nextQ = data.roots.qualities[meta.rootQuality + 1];
  const purifyCost = rootQ.upgradeCost * 6;
  const canPurify = nextQ && (p.stones >= purifyCost || admin.godMode);
  const outfitName = REALM_OUTFIT_NAMES[Math.min(REALM_OUTFIT_NAMES.length - 1, p.realm)] || REALM_OUTFIT_NAMES[0];

  body.innerHTML = `<div class="item-row" style="border-color:${r.aura};background:rgba(16,30,26,0.92);align-items:center;gap:12px">
    <canvas id="bag-char-preview" width="64" height="64" style="width:84px;height:84px;image-rendering:pixelated;border-radius:10px;background:radial-gradient(circle,rgba(86,227,194,0.18),rgba(8,14,12,0.92));border:1.5px solid ${r.aura};flex-shrink:0"></canvas>
    <div class="info">
      <b style="color:${r.aura}">👤 ${formatRealmFull(p.realm, p.tier, p.level)}</b>
      <small>👘 Kıyafet &amp; Zırh: <b style="color:var(--gold)">${outfitName}</b> (Alem ${p.realm + 1}/13)</small>
      <small>⚔️ Silah: <b style="color:${wep.color}">${wep.ico} ${wep.name}</b> · Saldırı: <b>${formatNum(atkFor())}</b> · Kılıç Niyeti: <b>Sv.${p.swordIntent}</b></small>
      <small>🌿 Kök: <b style="color:${rootEl.color}">${rootEl.name}</b> · <b style="color:${rootQ.color}">${rootQ.name} (×${rootQ.qiMult})</b> · 🧪 Toksisite: <b style="color:${(p.toxicity || 0) >= 70 ? '#ff6b6b' : 'var(--jade)'}">${Math.round(p.toxicity || 0)}/100</b></small>
    </div>
  </div>` +
    (nextQ ? `<div class="item-row">
      <div class="info"><b>✨ Kök Saflaştır → ${nextQ.name}</b><small>Qi hızı ×${rootQ.qiMult} → ×${nextQ.qiMult} (Kalıcı)</small></div>
      <button class="m-btn gold" id="btn-purify-root" ${canPurify ? '' : 'disabled style="opacity:.4"'}>${formatStones(purifyCost)}</button>
    </div>` : '') +
    `<div class="sec-title">⚔️ Ruhsal Silahlar (Dövme Ocağında Güçlenir)</div><div class="card-grid">` +
    [...data.weapons].sort((a, b) => (meta.unlockedWeapons.includes(b.id) ? 1 : 0) - (meta.unlockedWeapons.includes(a.id) ? 1 : 0)).map(w => {
      const owned = meta.unlockedWeapons.includes(w.id) || admin.godMode;
      const eq = meta.equippedWeapon === w.id;
      const flv = (meta.weaponForge && meta.weaponForge[w.id]) || 0;
      const canBuy = p.stones >= w.cost;
      const tier = flv >= 9 ? ['Efsanevi', '#ffb347'] : flv >= 5 ? ['Destansı', '#c58bff'] : flv >= 2 ? ['Nadir', '#5cc8ff'] : ['Sıradan', '#9aa8a2'];
      return `<div class="item-row" style="${eq ? 'border-color:var(--gold);background:rgba(246,196,69,0.06)' : owned ? `border-color:${tier[1]}88` : 'opacity:.7'}">
        <div class="info">
          <b style="color:${w.color}">${w.ico} ${w.name}${flv > 0 ? ` <span style="color:var(--gold)">+${flv}</span>` : ''} ${eq ? '★' : ''}</b>
          <small>${owned ? `<b style="color:${tier[1]}">${tier[0]}</b> · ` : ''}Saldırı ×${(w.atkMult * (1 + flv * 0.15)).toFixed(2)} · Menzil ${w.range} — ${w.desc}</small>
        </div>
        ${owned
          ? `<button class="m-btn ${eq ? 'gold' : 'jade'}" data-weq="${w.id}" ${eq ? 'disabled' : ''}>${eq ? 'Aktif' : 'Kuşan'}</button>`
          : `<button class="m-btn gold" data-wbuy="${w.id}" ${canBuy ? '' : 'disabled style="opacity:.4"'}>${formatStones(w.cost)}</button>`
        }
      </div>`;
    }).join('') + `</div>` +
    `<div class="sec-title">🎒 İksir &amp; Eşyalar (Alemine göre ölçeklenir)</div><div class="card-grid">` +
    data.items.map(it => {
      const cnt = p.inv[it.id] || 0;
      return `<div class="item-row"><div class="info"><b>${it.ico} ${it.name} ×${cnt}</b><small>${it.desc}</small></div><button class="m-btn jade" data-use="${it.id}" ${cnt <= 0 ? 'disabled style="opacity:.4"' : ''}>Kullan</button></div>`;
    }).join('') + `</div>` +
    `<div class="sec-title">📱 Dokunmatik Kontroller &amp; Savaş İpuçları</div>
    <div class="chronicle-item" style="line-height:1.5">
      <b>Sol Joystick:</b> Hareket · <b>⚔️ SALDIR (Basılı Tut):</b> Şarjlı Güçlü Dalga · <b>🛡️ SAVUN:</b> Mükemmel Parry (+18 MP &amp; Sersemletme!)<br>
      <b>💨 ATIL:</b> Kaçınma · <b>🦘 ZIPLA + SALDIR:</b> Gök Yaran Meteor · <b>Karakterlere/Kervanlara Dokun:</b> Etkileş &amp; Yoldaş Al!
    </div>`;

  const prevCanvas = document.getElementById('bag-char-preview');
  if (prevCanvas) {
    const pctx = prevCanvas.getContext('2d');
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, 64, 64);
    const sp = getCultivatorSprite64({
      realm: p.realm,
      robe: r.robe,
      trim: r.trim,
      blade: wep.color || r.blade,
      aura: r.aura,
      weaponType: wep.type,
      pose: 'idle',
      frame: 0,
      hurt: false,
      isMerchant: false
    });
    pctx.drawImage(sp, 0, 0, 64, 64);
  }

  body.querySelectorAll('[data-weq]').forEach(b => {
    b.onclick = () => {
      meta.equippedWeapon = b.dataset.weq;
      saveMeta();
      sfx('coin', p.realm);
      const nw = getEquippedWeapon();
      showBanner(`${nw.ico} ${nw.name}`, 'Ruhsal silah kuşandı — saldırılar düşmana kilitlenir!', nw.color);
      renderBag();
      updateHUD();
    };
  });
  body.querySelectorAll('[data-wbuy]').forEach(b => {
    b.onclick = () => {
      const w = data.weapons.find(x => x.id === b.dataset.wbuy);
      if (w && p.stones >= w.cost) {
        p.stones -= w.cost;
        if (!meta.unlockedWeapons.includes(w.id)) meta.unlockedWeapons.push(w.id);
        meta.equippedWeapon = w.id;
        saveMeta();
        sfx('break', p.realm);
        showBanner(`${w.ico} ${w.name} ALINDI!`, 'Yeni ruhsal silah otomatik kuşandı!', w.color);
        renderBag();
        updateHUD();
      }
    };
  });

  const prBtn = document.getElementById('btn-purify-root');
  if (prBtn) {
    prBtn.onclick = () => {
      if (nextQ && (p.stones >= purifyCost || admin.godMode)) {
        if (!admin.godMode) p.stones -= purifyCost;
        meta.rootQuality++;
        saveMeta();
        sfx('break', p.realm);
        showBanner('RUHSAL KÖK SAFLAŞTI!', `${rootEl.name} · ${nextQ.name} (×${nextQ.qiMult})`, nextQ.color);
        renderBag();
        updateHUD();
      }
    };
  }
  body.querySelectorAll('[data-use]').forEach(b => {
    b.onclick = () => useItem(b.dataset.use);
  });
}

export function openTrade(tab = null) {
  if (typeof tab === 'string' && tab) {
    currentTradeTab = tab;
    document.querySelectorAll('#trade-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  }
  const p = state.player;
  const body = document.getElementById('trade-body');
  if (!body) return;
  openOverlay('trade-overlay');

  if (currentTradeTab === 'merchant') {
    const cont = getContinentAt(p.x, p.y);
    const MARKET_MODS = {
      jade_valley: { label: 'Yeşim Vadi Pazarı', tip: 'Ruhsal Ot & Qi Hapı bol (-%15 Ucuz Alım)', buy: { qi_pill: 0.85, foundation_elixir: 1.0, longevity_pill: 1.05, sword_manual: 1.05 }, sell: { herb: 0.85, qi_pill: 0.9 } },
      crimson_desert: { label: 'Kızıl Çöl Pazarı', tip: 'Ot +%55 & Qi Hapı +%35 Satış! Temel İksiri -%15 Ucuz', buy: { qi_pill: 1.25, foundation_elixir: 0.85, longevity_pill: 1.15, sword_manual: 1.1 }, sell: { herb: 1.55, qi_pill: 1.35 } },
      sky_peaks: { label: 'Gök Sıradağları Pazarı', tip: 'Kılıç Parşömeni -%20 Ucuz · Ot & Hap +%25 Satış', buy: { qi_pill: 1.15, foundation_elixir: 1.0, longevity_pill: 1.05, sword_manual: 0.8 }, sell: { herb: 1.25, qi_pill: 1.25 } },
      shadow_marsh: { label: 'Karanlık Bataklık Pazarı', tip: 'Ot bol (-%25) · Qi Hapı -%10 Ucuz · Ömür Hapı pahalı', buy: { qi_pill: 0.9, foundation_elixir: 0.95, longevity_pill: 1.35, sword_manual: 1.1 }, sell: { herb: 0.75, qi_pill: 1.05 } },
      south_frost: { label: 'Güney Buz Kıyısı Pazarı', tip: 'Ot +%45 & Qi Hapı +%30 Satış! Ömür Hapı -%10 Ucuz', buy: { qi_pill: 1.2, foundation_elixir: 1.3, longevity_pill: 0.9, sword_manual: 0.95 }, sell: { herb: 1.45, qi_pill: 1.3 } },
      pole: { label: 'Merkez Kutup Pazarı', tip: 'Kadim Dao Ekseni · Tüm satışlarda +%35 prim!', buy: { qi_pill: 1.25, foundation_elixir: 1.2, longevity_pill: 1.2, sword_manual: 1.15 }, sell: { herb: 1.35, qi_pill: 1.35 } }
    };
    const mkt = (cont && MARKET_MODS[cont.id]) || { label: 'Açık Deniz Tüccarı', tip: 'Standart kıtalararası ticaret fiyatları', buy: {}, sell: {} };
    const herbMod = mkt.sell.herb || 1.0;
    const pillSellMod = mkt.sell.qi_pill || 1.0;
    const herbPrice = Math.max(1, Math.round(priceFor(3, p.realm) * herbMod));
    const pillSellPrice = Math.max(2, Math.round(priceFor(5, p.realm) * pillSellMod));
    const pctTag = (mult, invertGood = false) => {
      const pct = Math.round((mult - 1) * 100);
      if (pct === 0) return '';
      const good = invertGood ? pct < 0 : pct > 0;
      const col = good ? 'var(--jade)' : '#ffb26b';
      return `<span style="color:${col};font-weight:700"> (${pct > 0 ? '+' : ''}%${pct})</span>`;
    };
    body.innerHTML = `<div class="item-row" style="border-color:var(--gold);background:rgba(246,196,69,0.08)">
        <div class="info"><b style="color:var(--gold)">📍 ${mkt.label}</b><small>${mkt.tip} · Ruh Taşı: <b>${formatStones(p.stones)}</b></small></div>
      </div>` +
      `<div class="item-row"><div class="info"><b>🌿 Ruhsal Ot Sat <span style="color:var(--jade)">(${p.inv.herb || 0})</span>${pctTag(herbMod, false)}</b><small>1 Ot → +${formatStones(herbPrice)} Ruh Taşı (Kıtalar arası kâr et!)</small></div><div style="display:flex;gap:4px"><button class="m-btn gold" id="sell-herb" ${p.inv.herb <= 0 ? 'disabled style="opacity:.4"' : ''}>1 Sat</button><button class="m-btn gold" id="sell-herb-all" ${p.inv.herb <= 0 ? 'disabled style="opacity:.4"' : ''}>Hepsi</button></div></div>` +
      `<div class="item-row"><div class="info"><b>💊 Qi Hapı Sat <span style="color:var(--jade)">(${p.inv.qi_pill || 0})</span>${pctTag(pillSellMod, false)}</b><small>1 Qi Hapı → +${formatStones(pillSellPrice)} Ruh Taşı (Ucuz kıtada al/damıt, pahalıda sat)</small></div><div style="display:flex;gap:4px"><button class="m-btn gold" id="sell-pill" ${(p.inv.qi_pill || 0) <= 0 ? 'disabled style="opacity:.4"' : ''}>1 Sat</button><button class="m-btn gold" id="sell-pill-all" ${(p.inv.qi_pill || 0) <= 0 ? 'disabled style="opacity:.4"' : ''}>Hepsi</button></div></div>` +
      data.items.filter(i => i.buy > 0).map(it => {
        const bMod = mkt.buy[it.id] || 1.0;
        const pr = Math.max(1, Math.round(priceFor(it.buy, p.realm) * bMod));
        return `<div class="item-row"><div class="info"><b>${it.ico} ${it.name} <span style="color:var(--jade)">(${p.inv[it.id] || 0})</span>${pctTag(bMod, true)}</b><small>${it.desc}</small></div><button class="m-btn jade" data-buy="${it.id}" data-price="${pr}" ${p.stones < pr ? 'disabled style="opacity:.4"' : ''}>${formatStones(pr)}</button></div>`;
      }).join('');
    const sha = document.getElementById('sell-herb-all');
    if (sha) sha.onclick = () => { if (p.inv.herb > 0) { const earned = herbPrice * p.inv.herb; p.stones += earned; p.inv.herb = 0; sfx('coin', p.realm); floatText(p.x, p.y - 26, `+${formatStones(earned)}`, '#ffe27a', true); openTrade(); updateHUD(); } };
    const sh = document.getElementById('sell-herb');
    if (sh) {
      sh.onclick = () => {
        if (p.inv.herb > 0) {
          p.inv.herb--;
          p.stones += herbPrice;
          sfx('coin', p.realm);
          openTrade();
          updateHUD();
        }
      };
    }
    const spa = document.getElementById('sell-pill-all');
    if (spa) spa.onclick = () => { if ((p.inv.qi_pill || 0) > 0) { const earned = pillSellPrice * p.inv.qi_pill; p.stones += earned; p.inv.qi_pill = 0; sfx('coin', p.realm); floatText(p.x, p.y - 26, `+${formatStones(earned)}`, '#ffe27a', true); openTrade(); updateHUD(); } };
    const sp = document.getElementById('sell-pill');
    if (sp) {
      sp.onclick = () => {
        if ((p.inv.qi_pill || 0) > 0) {
          p.inv.qi_pill--;
          p.stones += pillSellPrice;
          sfx('coin', p.realm);
          openTrade();
          updateHUD();
        }
      };
    }
    body.querySelectorAll('[data-buy]').forEach(b => {
      b.onclick = () => {
        const it = data.items.find(i => i.id === b.dataset.buy);
        const pr = +b.dataset.price || priceFor(it.buy, p.realm);
        if (p.stones >= pr) {
          p.stones -= pr;
          p.inv[it.id] = (p.inv[it.id] || 0) + 1;
          sfx('coin', p.realm);
          openTrade();
          updateHUD();
        }
      };
    });
  } else if (currentTradeTab === 'yellow') {
    const yhList = (data.story && data.story.yellowHeaven) || [];
    const rerollCost = admin.godMode ? 0 : priceFor(12, p.realm);
    body.innerHTML = `<div class="item-row" style="border-color:var(--gold);background:rgba(246,196,69,0.08)">
        <div class="info"><b style="color:var(--gold)">🏛️ Sarı Hazine Cenneti (Kıtalararası Canlı Pazar)</b><small>Ruh Taşı: <b>${formatStones(p.stones)}</b> · Fiyatlar her oyun günü otomatik yenilenir.</small></div>
        <button class="m-btn jade" id="yh-refresh" ${p.stones < rerollCost ? 'disabled style="opacity:.4"' : ''}>🔄 Yenile (${rerollCost ? formatStones(rerollCost) : 'Ücretsiz'})</button>
      </div>` +
      yhList.map((it, idx) => {
        const wave = 0.78 + ((Math.sin(state.yellowMarketSeed * 3.1 + idx * 1.7) + 1) * 0.25);
        const baseScaled = priceFor(it.basePrice, p.realm);
        const price = Math.max(10, Math.round(baseScaled * wave));
        const tag = wave < 0.90 ? '📉 UCUZ' : wave > 1.14 ? '📈 PAHALI' : '⚖️ NORMAL';
        return `<div class="item-row">
          <div class="info"><b>${it.ico} ${it.name} <span style="color:var(--jade)">(${tag})</span></b><small>${it.desc}</small></div>
          <button class="m-btn gold" data-yhbuy="${it.id}" data-price="${price}" ${p.stones < price ? 'disabled style="opacity:.4"' : ''}>${formatStones(price)}</button>
        </div>`;
      }).join('');
    const refBtn = document.getElementById('yh-refresh');
    if (refBtn) {
      refBtn.onclick = () => {
        if (p.stones < rerollCost) return;
        p.stones -= rerollCost;
        state.yellowMarketSeed++;
        sfx('coin', p.realm);
        openTrade();
        updateHUD();
      };
    }
    body.querySelectorAll('[data-yhbuy]').forEach(b => {
      b.onclick = () => {
        const it = yhList.find(x => x.id === b.dataset.yhbuy);
        const price = +b.dataset.price;
        if (!it || p.stones < price) return;
        p.stones -= price;
        if (it.item === 'insight_tablet') {
          meta.insight += it.qty;
          p.lifeEarnedInsight += it.qty;
          saveMeta();
        } else {
          p.inv[it.item] = (p.inv[it.item] || 0) + it.qty;
        }
        sfx('coin', p.realm);
        floatText(p.x, p.y - 30, `${it.ico} Alındı!`, '#ffe27a', true);
        openTrade();
        updateHUD();
      };
    });
  } else {
    // Alchemy (cheaper than shop!) & Forge ALL owned weapons
    const elixStone = priceFor(10, p.realm);
    const lifeStone = priceFor(16, p.realm);
    const ownedWeps = data.weapons.filter(w => meta.unlockedWeapons.includes(w.id) || admin.godMode);
    body.innerHTML = `<div style="font-size:10px;color:var(--jade)">⚗️ Simya &amp; Dövme Ocağı — Ot: <b>${p.inv.herb}</b> · Taş: <b>${formatStones(p.stones)}</b></div>
      <div class="sec-title">⚗️ Simya (Tüccardan ~%40 Daha Ucuz!)</div>
      <div class="item-row"><div class="info"><b>💊 Qi Hapı Damıt</b><small>2 Ruhsal Ot → +1 Qi Hapı</small></div><div class="row-actions"><button class="m-btn jade" id="cr-qi" ${p.inv.herb < 2 ? 'disabled style="opacity:.4"' : ''}>×1</button><button class="m-btn jade" id="cr-qi5" ${p.inv.herb < 10 ? 'disabled style="opacity:.4"' : ''}>×5</button></div></div>
      <div class="item-row"><div class="info"><b>🧪 Temel İksiri Damıt</b><small>4 Ruhsal Ot + ${formatStones(elixStone)} → +1 Temel İksiri</small></div><button class="m-btn jade" id="cr-elix" ${p.inv.herb < 4 || p.stones < elixStone ? 'disabled style="opacity:.4"' : ''}>Üret</button></div>
      <div class="item-row"><div class="info"><b>🍑 Ömür Hapı Damıt</b><small>6 Ruhsal Ot + ${formatStones(lifeStone)} → +1 Ömür Hapı (+25 Yıl)</small></div><button class="m-btn gold" id="cr-life" ${p.inv.herb < 6 || p.stones < lifeStone ? 'disabled style="opacity:.4"' : ''}>Üret</button></div>
      <div class="sec-title">🔥 Ruhsal Silah Dövme (Kalıcı +%15 Hasar / Seviye)</div>` +
      ownedWeps.map(w => {
        const flv = (meta.weaponForge && meta.weaponForge[w.id]) || 0;
        const sCost = Math.round((50 + flv * 85) * (1 + flv * 0.2));
        const iCost = 12 + flv * 14;
        const isEq = meta.equippedWeapon === w.id;
        return `<div class="item-row" style="${isEq ? 'border-color:var(--gold)' : ''}">
          <div class="info"><b style="color:${w.color}">${w.ico} ${w.name} (+${flv} → +${flv + 1}) ${isEq ? '★' : ''}</b><small>Maliyet: ${formatStones(sCost)} (Mevcut Bonus: +%${flv * 15})</small></div>
          <button class="m-btn gold" data-forge="${w.id}" data-scost="${sCost}" data-icost="${iCost}" ${p.stones < sCost && !admin.godMode ? 'disabled style="opacity:.4"' : ''}>🔥 Döv</button>
        </div>`;
      }).join('');

    document.getElementById('cr-qi').onclick = () => { if (p.inv.herb >= 2) { p.inv.herb -= 2; p.inv.qi_pill++; sfx('qi', p.realm); openTrade(); updateHUD(); } };
    document.getElementById('cr-qi5').onclick = () => { if (p.inv.herb >= 10) { p.inv.herb -= 10; p.inv.qi_pill += 5; sfx('qi', p.realm); openTrade(); updateHUD(); } };
    document.getElementById('cr-elix').onclick = () => { if (p.inv.herb >= 4 && p.stones >= elixStone) { p.inv.herb -= 4; p.stones -= elixStone; p.inv.foundation_elixir++; sfx('qi', p.realm); openTrade(); updateHUD(); } };
    document.getElementById('cr-life').onclick = () => { if (p.inv.herb >= 6 && p.stones >= lifeStone) { p.inv.herb -= 6; p.stones -= lifeStone; p.inv.longevity_pill++; sfx('break', p.realm); openTrade(); updateHUD(); } };
    body.querySelectorAll('[data-forge]').forEach(btn => {
      btn.onclick = () => {
        const wid = btn.dataset.forge;
        const sCost = +btn.dataset.scost;
        const iCost = +btn.dataset.icost;
        const w = data.weapons.find(x => x.id === wid);
        if (w && (p.stones >= sCost || admin.godMode)) {
          if (!admin.godMode) p.stones -= sCost;
          const nextLv = ((meta.weaponForge && meta.weaponForge[wid]) || 0) + 1;
          meta.weaponForge[wid] = nextLv;
          saveMeta();
          sfx('break', p.realm);
          showBanner(`🔥 ${w.name} +${nextLv}!`, `Silah dövüldü! Kalıcı +%${nextLv * 15} hasar!`, w.color);
          openTrade();
          updateHUD();
        }
      };
    });
  }
  openOverlay('trade-overlay');
}

export function openRegressionModal(reason) {
  const p = state.player;
  const body = document.getElementById('regress-body');
  const r = data.realms[p.lifeMaxRealm] || data.realms[0];
  body.innerHTML = `
    <div class="summary-grid">
      <div class="sum-box">Hayat #<b>${meta.life}</b></div>
      <div class="sum-box">Zirve<b>A${r.num} ${r.name}</b></div>
      <div class="sum-box">Süre<b>${Math.floor(p.lifeYears)} yıl</b></div>
      <div class="sum-box">Teknik Anısı<b>${Object.keys(meta.pastTechs || {}).length}</b></div>
    </div>
    <div class="sec-title">☠️ Tüm istatistikler, envanter, silahlar ve teknikler sıfırlanıyor (${reason})</div>
    <div class="chronicle-item" style="line-height:1.5">Geçmiş hayatta öğrendiğin <b>${Object.keys(meta.pastTechs || {}).length + (meta.unlockedTechs || []).filter(x => !(meta.pastTechs || {})[x]).length}</b> teknik ruhunda iz bıraktı: yeniden öğrenmesi <b>çok daha kolay</b> olacak, ama hiçbiri hazır gelmez. Dünyadaki herkes seni unuttu.</div>
    <button id="btn-new-life" class="m-btn gold" style="padding:10px;font-size:12px;">↺ Yeni Hayata Başla (Hayat #${meta.life + 1})</button>`;
  body.querySelectorAll('[data-perk-disabled]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.perk;
      const pk = data.perks.find(prk => prk.id === id);
      const cost = pk.base + meta.perks[id] * 10;
      if (meta.insight >= cost && meta.perks[id] < pk.max) {
        meta.insight -= cost;
        meta.perks[id]++;
        saveMeta();
        sfx('coin', p.realm);
        openRegressionModal(reason);
        updateHUD();
      }
    };
  });
  document.getElementById('btn-new-life').onclick = () => {
    meta.life++;
    saveMeta();
    closeModal('regress-overlay');
    resetLife(true, updateHUD);
    showBanner(`HAYAT #${meta.life} BAŞLADI`, 'Geçmiş anılar dantianında uyanıyor…', '#5cc8ff');
  };
  openOverlay('regress-overlay');
}

export function renderAdmin() {
  const p = state.player;
  const body = document.getElementById('admin-body');
  if (currentAdminTab === 'power') {
    const rootEl = getRootElement();
    const rootQ = getRootQuality();
    body.innerHTML = `
      <div class="sec-title">13 Ana Alem (468 Aşama — Şu an: A${p.realm + 1} · ${TIER_ROMAN[p.tier]}-${p.level})</div>
      <div class="btn-grid">${data.realms.map(r => `<button class="m-btn ${p.realm === r.id ? 'gold' : ''}" data-setrealm="${r.id}">${r.num}. ${r.name}</button>`).join('')}</div>
      <div class="sec-title">Kademe (I–IV) &amp; Seviye (1–9)</div>
      <div class="btn-grid four">${TIER_ROMAN.map((rom, idx) => `<button class="m-btn ${p.tier === idx ? 'gold' : ''}" data-settier="${idx}">${rom}. Kademe</button>`).join('')}</div>
      <div class="btn-grid" style="grid-template-columns:repeat(9,1fr)">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(lv => `<button class="m-btn ${p.level === lv ? 'jade' : ''}" data-setlv="${lv}">${lv}</button>`).join('')}</div>
      <div class="sec-title">Ruhsal Kök (${rootEl.name} · ${rootQ.name})</div>
      <div class="btn-grid">${data.roots.elements.map(el => `<button class="m-btn ${meta.rootElement === el.id ? 'gold' : ''}" data-rootel="${el.id}">${el.name}${el.rare ? '★' : ''}</button>`).join('')}</div>
      <div class="btn-grid">${data.roots.qualities.map(q => `<button class="m-btn ${meta.rootQuality === q.id ? 'jade' : ''}" data-rootq="${q.id}">${q.name}</button>`).join('')}</div>
      <div class="sec-title">Güç &amp; Hileler</div>
      <div class="btn-grid">
        <button class="m-btn jade" id="a-qi">+10K Qi</button>
        <button class="m-btn gold" id="a-break">⚡ Atılım (+1 Sv)</button>
        <button class="m-btn gold" id="a-alltech">✨ Tüm Teknikler</button>
        <button class="m-btn gold" id="a-allwep">⚔️ Tüm Silahlar</button>
        <button class="m-btn jade" id="a-allpets">🐾 Tüm Pet &amp; Binek</button>
        <button class="m-btn ${admin.godMode ? 'toggle-on' : ''}" id="a-god">Tanrı: ${admin.godMode ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.infQi ? 'toggle-on' : ''}" id="a-infqi">Sonsuz Qi/MP: ${admin.infQi ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.oneHit ? 'toggle-on' : ''}" id="a-ohk">Tek Vuruş: ${admin.oneHit ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.freezeAge ? 'toggle-on' : ''}" id="a-age">Ömür Dondur: ${admin.freezeAge ? 'AÇIK' : 'KAPALI'}</button>
      </div>
      <div class="sec-title">Oyun Hızı — Gerçek Zamanlı (Maks 10× · Şu an: ${Math.min(10, admin.timeScale * state.calendar.speed)}×)</div>
      <div class="btn-grid four">${[1, 2, 5, 10].map(s => `<button class="m-btn ${admin.timeScale === s ? 'gold' : ''}" data-spd="${s}">${s}×</button>`).join('')}</div>`;
    body.querySelectorAll('[data-setrealm]').forEach(b => {
      b.onclick = () => { setRealmStage(+b.dataset.setrealm, 0, 1, true); renderAdmin(); };
    });
    body.querySelectorAll('[data-settier]').forEach(b => {
      b.onclick = () => { setRealmStage(p.realm, +b.dataset.settier, p.level, true); renderAdmin(); };
    });
    body.querySelectorAll('[data-setlv]').forEach(b => {
      b.onclick = () => { setRealmStage(p.realm, p.tier, +b.dataset.setlv, true); renderAdmin(); };
    });
    body.querySelectorAll('[data-rootel]').forEach(b => {
      b.onclick = () => { meta.rootElement = b.dataset.rootel; saveMeta(); renderAdmin(); updateHUD(); };
    });
    body.querySelectorAll('[data-rootq]').forEach(b => {
      b.onclick = () => { meta.rootQuality = +b.dataset.rootq; saveMeta(); renderAdmin(); updateHUD(); };
    });
    body.querySelectorAll('[data-spd]').forEach(b => {
      b.onclick = () => { admin.timeScale = +b.dataset.spd; renderAdmin(); };
    });
    body.querySelector('#a-qi').onclick = () => { p.qi = Math.min(p.maxQi * 1.2, p.qi + Math.max(10000, p.maxQi)); updateHUD(); };
    body.querySelector('#a-break').onclick = () => { closeModal('admin-overlay'); tryBreakthrough(true); };
    body.querySelector('#a-alltech').onclick = () => {
      for (const t of data.techniques) {
        if (!meta.unlockedTechs.includes(t.id)) meta.unlockedTechs.push(t.id);
        meta.techLevels[t.id] = Math.max(meta.techLevels[t.id] || 1, 5);
      }
      saveMeta();
      showBanner('TÜM TEKNİKLER AÇILDI!', 'Tüm ruhsal teknikler en az Sv.5 oldu!', '#b392ff');
      updateHUD();
    };
    body.querySelector('#a-allwep').onclick = () => {
      for (const w of data.weapons) {
        if (!meta.unlockedWeapons.includes(w.id)) meta.unlockedWeapons.push(w.id);
      }
      saveMeta();
      showBanner('TÜM SİLAHLAR AÇILDI!', 'Çantadan tüm silahları kuşanıp deneyebilirsin!', '#f6c445');
      updateHUD();
    };
    body.querySelector('#a-allpets').onclick = () => {
      meta.unlockedPets = PET_DEFS.map(x => x.id);
      meta.unlockedMounts = MOUNT_DEFS.map(x => x.id);
      meta.activePet = 'wind_phoenix';
      meta.activeMount = 'cloud_dragon';
      meta.mounted = true;
      saveMeta();
      closeModal('admin-overlay');
      showBanner('🐾 TÜM PET & BİNEKLER AÇILDI!', '🦅 Gök Ankası & 🐉 Altın Bulut Ejderhası aktif!', '#56e3c2');
      updateHUD();
    };
    body.querySelector('#a-god').onclick = () => { admin.godMode = !admin.godMode; renderAdmin(); };
    body.querySelector('#a-infqi').onclick = () => { admin.infQi = !admin.infQi; renderAdmin(); updateHUD(); };
    body.querySelector('#a-ohk').onclick = () => { admin.oneHit = !admin.oneHit; renderAdmin(); };
    body.querySelector('#a-age').onclick = () => { admin.freezeAge = !admin.freezeAge; renderAdmin(); };
  } else if (currentAdminTab === 'items') {
    body.innerHTML = `<div class="sec-title">4 Kademeli Ruh Taşı &amp; Eşya Ekle</div><div class="btn-grid">
      <button class="m-btn gold" id="ai-stones">+100D (1 Orta)</button>
      <button class="m-btn gold" id="ai-high">+1 Yüksek Taş</button>
      <button class="m-btn gold" id="ai-divine">+1 İlahi Taş</button>
      <button class="m-btn jade" id="ai-herbs">+10 Ot</button>
      <button class="m-btn jade" id="ai-qi">+5 Qi Hapı</button>
      <button class="m-btn jade" id="ai-elix">+3 Temel İksiri</button>
      <button class="m-btn gold" id="ai-life">+2 Ömür Hapı</button>
      <button class="m-btn gold" id="ai-ins">⚡ Öğrenmeyi Bitir</button>
      <button class="m-btn" id="ai-sword">+1 Kılıç Niyeti</button>
      <button class="m-btn" id="ai-heal">❤ Can Full</button></div>`;
    body.querySelector('#ai-stones').onclick = () => { p.stones += 100; sfx('coin', p.realm); updateHUD(); };
    body.querySelector('#ai-high').onclick = () => { p.stones += 10000; sfx('coin', p.realm); updateHUD(); };
    body.querySelector('#ai-divine').onclick = () => { p.stones += 1000000; sfx('coin', p.realm); updateHUD(); };
    body.querySelector('#ai-herbs').onclick = () => { p.inv.herb += 10; updateHUD(); };
    body.querySelector('#ai-qi').onclick = () => { p.inv.qi_pill += 5; updateHUD(); };
    body.querySelector('#ai-elix').onclick = () => { p.inv.foundation_elixir += 3; updateHUD(); };
    body.querySelector('#ai-life').onclick = () => { p.inv.longevity_pill += 2; updateHUD(); };
    body.querySelector('#ai-ins').onclick = () => { meta.insight += 100; saveMeta(); updateHUD(); };
    body.querySelector('#ai-sword').onclick = () => { p.swordIntent++; floatText(p.x, p.y - 28, 'Niyet +1', '#ffe27a'); };
    body.querySelector('#ai-heal').onclick = () => { p.hp = p.maxHp; updateHUD(); };
  } else if (currentAdminTab === 'spawn') {
    body.innerHTML = `<div class="sec-title">Yanına Yaratık / Test Mankeni / Kaynak Çağır</div><div class="btn-grid">
      <button class="m-btn gold" data-sp="dummy" style="grid-column:span 3">🎯 Canlı DPS Test Mankeni Çağır (Ölümsüz)</button>
      <button class="m-btn" data-sp="fox">🦊 Tilki</button><button class="m-btn" data-sp="serpent">🐍 Yılan</button>
      <button class="m-btn" data-sp="tortoise">🐢 Kaplumbağa</button><button class="m-btn danger" data-sp="tiger">🔥 Kaplan</button>
      <button class="m-btn jade" data-sp="cloud">⚔ Bulut Kılıç</button><button class="m-btn danger" data-sp="crimson">🔥 Kızıl Ocak</button>
      <button class="m-btn jade" data-sp="vein">💎 Qi Damarı</button><button class="m-btn jade" data-sp="herb">🌿 Ruhsal Ot</button>
      <button class="m-btn gold" data-sp="mine">🪨 Taş Madeni</button>
      <button class="m-btn danger" data-sp="boss" style="grid-column:span 3">🐉 Alem Bossu Çağır</button></div>`;
    body.querySelectorAll('[data-sp]').forEach(b => {
      b.onclick = () => {
        const t = b.dataset.sp;
        const ox = p.x + (Math.random() - 0.5) * 140;
        const oy = p.y + (Math.random() - 0.5) * 120;
        if (t === 'dummy') {
          spawnTrainingDummy(p.x + p.facing * 75, p.y);
          closeModal('admin-overlay');
          showBanner('🎯 DPS TEST MANKENİ', 'Saldırı & kombo dene — anlık DPS üzerinde görünür!', '#ffe27a');
          return;
        } else if (t === 'boss') {
          const boss = spawnWorldBoss(p.x + 120, p.y);
          if (boss) showBanner(`🐉 ${boss.name} BELİRDİ!`, `Sv.${getGlobalLevel(boss.realm, boss.tier, boss.level)} Alem Bossu!`, boss.color);
        } else if (data.beasts[t]) spawnBeast(t, ox, oy);
        else if (t === 'cloud' || t === 'crimson') spawnClanNPC(t, ox, oy);
        else state.resources.push({ type: t, x: ox, y: oy, amt: t === 'vein' ? 9999 : 3, maxAmt: t === 'vein' ? 9999 : 3, respawn: 0 });
        spawnBurst(ox, oy, '#ffe27a', 10, 60, 0.35, 3);
      };
    });
  } else {
    const curCont = getContinentAt(p.x, p.y);
    const sunInfo = getSunlightAt(p.x, p.y);
    const sunDeg = Math.round(((state.worldTime || 0) % 1) * 360);
    body.innerHTML = `
      <div class="studio-box">
        <div class="sec-title" style="margin:0;color:var(--gold)">☀️ Düz Dünya Güneş &amp; Mevsim Kontrolü</div>
        <div class="studio-slider-row">
          <span id="ae-sun-lbl">${sunInfo.icon} ${sunDeg}° · ${sunInfo.phaseLabel} (%${Math.round(sunInfo.light * 100)})</span>
          <input type="range" min="0" max="359" value="${sunDeg}" id="ae-sun-slider" class="studio-slider" />
        </div>
        <div class="btn-grid four">${SEASONS.map((sn, idx) => `<button class="m-btn ${state.calendar.seasonIdx === idx ? 'gold' : ''}" data-aseason="${idx}">${sn}</button>`).join('')}</div>
      </div>
      <div class="sec-title">6 Kıtaya Anında Işınlan (100× BM Düz Dünya)</div>
      <div class="btn-grid">${state.continents.map(c => `<button class="m-btn ${curCont && curCont.id === c.id ? 'gold' : ''}" data-acont="${c.id}">${c.short || c.name.split(' ')[0]}</button>`).join('')}</div>
      <div class="sec-title">Dünya Olayları &amp; Efekt Testi</div>
      <div class="btn-grid">
        <button class="m-btn gold" id="ae-sunstep">☀️ Güneş +45°</button>
        <button class="m-btn gold" id="ae-dummy">🎯 DPS Mankeni</button>
        <button class="m-btn danger" id="ae-rednight">🔥 Kızıl Gece</button>
        <button class="m-btn sky" id="ae-weather">🌦 Hava: ${state.weather === 'auto' ? 'Oto' : state.weather === 'rain' ? 'Yağmur' : state.weather === 'snow' ? 'Kar' : state.weather === 'mist' ? 'Sis' : 'Açık'}</button>
        <button class="m-btn jade" id="ae-night">${admin.nightMode ? '☀ Zorla Gündüz' : '🌙 Zorla Gece'}</button>
        <button class="m-btn ${admin.clanWar ? 'toggle-on' : 'danger'}" id="ae-war">⚔ Klan Savaşı: ${admin.clanWar ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.pillarsEnabled ? 'toggle-on' : ''}" id="ae-pil">⚡ Sütunlar: ${admin.pillarsEnabled ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.autoBattle ? 'toggle-on' : ''}" id="ae-auto">🤖 Oto-Savaş: ${admin.autoBattle ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.barrierBypass ? 'toggle-on' : ''}" id="ae-bar">🌌 Bariyer Aç: ${admin.barrierBypass ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.freeTeleport ? 'toggle-on' : ''}" id="ae-freetp">🌀 Admin Işınlama: ${admin.freeTeleport ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn gold" id="ae-nextstory">📖 Sonraki Roman Olayı</button>
        <button class="m-btn danger" id="ae-invasion">🛸 Dış Uzay Kuşatması</button>
        <button class="m-btn sky" id="ae-icewall-tp">🛡️ Buz Duvarı’na Git</button>
        <button class="m-btn gold" id="ae-cannons">💠 Antik Ruh Topları</button>
        <button class="m-btn danger" id="ae-outerbases">🌌 Dış Üsler &amp; Kamplar</button>
        <button class="m-btn jade" id="ae-formations">🛡️ Koruma Formasyonları</button>
        <button class="m-btn sky" id="ae-spiritnet">📡 Yeşim İletişim Ağı</button>
        <button class="m-btn jade" id="ae-icewall">🧊 Buz Kırığı &amp; Mülteci</button>
        <button class="m-btn gold" id="ae-trib">⚡ Gök Sınavı</button>
        <button class="m-btn gold" id="ae-bolt">⚡ Yıldırım</button>
        <button class="m-btn gold" id="ae-fiss">🌍 Yeri Yar</button>
        <button class="m-btn jade" id="ae-sea">🌊 Denizi Yar</button>
        <button class="m-btn ${admin.debugOverlay ? 'toggle-on' : ''}" id="ae-dbg">Hitbox: ${admin.debugOverlay ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn" id="ae-clear">🧹 Yaratık Sil</button>
        <button class="m-btn jade" id="ae-reg">↺ Regresyon</button>
        <button class="m-btn danger" id="ae-reset">🔄 Sıfırla</button>
        <button class="m-btn danger" id="ae-wipe">🗑 Kaydı Sıfırla</button>
      </div>`;
    const sunSlider = body.querySelector('#ae-sun-slider');
    const sunLbl = body.querySelector('#ae-sun-lbl');
    if (sunSlider) {
      sunSlider.oninput = () => {
        admin.nightMode = false;
        const deg = +sunSlider.value;
        state.worldTime = (deg / 360) % 1;
        const si = getSunlightAt(p.x, p.y);
        if (sunLbl) sunLbl.textContent = `${si.icon} ${deg}° · ${si.phaseLabel} (%${Math.round(si.light * 100)})`;
        updateHUD();
      };
    }
    body.querySelectorAll('[data-aseason]').forEach(b => {
      b.onclick = () => {
        state.calendar.seasonIdx = +b.dataset.aseason;
        renderAdmin();
        updateHUD();
      };
    });
    body.querySelectorAll('[data-acont]').forEach(b => {
      b.onclick = () => {
        const cid = b.dataset.acont;
        closeModal('admin-overlay');
        teleportToContinent(cid, updateHUD);
        const c = state.continents.find(x => x.id === cid);
        if (c) showBanner(`🌀 ${c.name}`, `Qi ×${c.qiMult}`, '#56e3c2');
      };
    });
    body.querySelector('#ae-sunstep').onclick = () => {
      admin.nightMode = false;
      state.worldTime = (state.worldTime + 0.125) % 1;
      const si = getSunlightAt(p.x, p.y);
      addLog(`${si.icon} Güneş döndürüldü — ${si.phaseLabel} (%${Math.round(si.light * 100)} ışık)`);
      renderAdmin();
      updateHUD();
    };
    body.querySelector('#ae-dummy').onclick = () => {
      spawnTrainingDummy(p.x + p.facing * 75, p.y);
      closeModal('admin-overlay');
      showBanner('🎯 DPS TEST MANKENİ', 'Saldırı & kombo dene — anlık DPS üzerinde görünür!', '#ffe27a');
    };
    body.querySelector('#ae-rednight').onclick = () => {
      closeModal('admin-overlay');
      spawnRedNightRaid();
      showBanner('🔥 KIZIL GECE BASKINI BAŞLADI!', 'Kızıl Ocak akıncılarını ve komutanını yen — kaderi değiştir!', '#ff5e57');
      addLog('🔥 Kızıl Ocak akıncıları Gölge Söğüt Konağı’na saldırdı!');
      updateHUD();
    };
    body.querySelector('#ae-invasion').onclick = () => {
      closeModal('admin-overlay');
      spawnInvasionRift(true, 'ship');
      updateHUD();
    };
    body.querySelector('#ae-icewall-tp').onclick = () => {
      closeModal('admin-overlay');
      teleportToIceWallSector();
      updateHUD();
    };
    body.querySelector('#ae-cannons').onclick = () => {
      closeModal('admin-overlay');
      openWallCannonModal();
    };
    body.querySelector('#ae-outerbases').onclick = () => {
      closeModal('admin-overlay');
      openOuterBaseModal();
    };
    body.querySelector('#ae-formations').onclick = () => {
      closeModal('admin-overlay');
      openFormationsModal('home_clan');
    };
    body.querySelector('#ae-spiritnet').onclick = () => {
      closeModal('admin-overlay');
      openSpiritNetModal();
    };
    body.querySelector('#ae-freetp').onclick = () => {
      admin.freeTeleport = !admin.freeTeleport;
      renderAdmin();
    };
    body.querySelector('#ae-nextstory').onclick = () => {
      closeModal('admin-overlay');
      const ev = triggerNextNovelEventNow(e => openStoryEventModal(e));
      if (!ev) showBanner('📖 TÜM BÖLÜMLER OYNANDI', 'Bu hayattaki tüm zamanlanmış roman olayları tamamlandı!', '#ffe27a');
    };
    body.querySelector('#ae-icewall').onclick = () => {
      closeModal('admin-overlay');
      spawnInvasionRift(true, 'icewall');
      updateHUD();
    };
    body.querySelector('#ae-weather').onclick = () => {
      const modes = ['auto', 'rain', 'snow', 'mist', 'clear'];
      const idx = modes.indexOf(state.weather || 'auto');
      state.weather = modes[(idx + 1) % modes.length];
      renderAdmin();
    };
    body.querySelector('#ae-war').onclick = () => {
      admin.clanWar = !admin.clanWar;
      showBanner(admin.clanWar ? 'KLAN SAVAŞI!' : 'Ateşkes', '', '#ff785a');
      renderAdmin();
    };
    body.querySelector('#ae-pil').onclick = () => { admin.pillarsEnabled = !admin.pillarsEnabled; renderAdmin(); };
    body.querySelector('#ae-auto').onclick = () => { admin.autoBattle = !admin.autoBattle; renderAdmin(); };
    body.querySelector('#ae-bar').onclick = () => { admin.barrierBypass = !admin.barrierBypass; renderAdmin(); };
    body.querySelector('#ae-trib').onclick = () => { closeModal('admin-overlay'); startTribulation(Math.min(12, p.realm + 1)); };
    body.querySelector('#ae-bolt').onclick = () => { closeModal('admin-overlay'); spawnLightning(p.x, p.y, '#fff6a3'); };
    body.querySelector('#ae-fiss').onclick = () => {
      closeModal('admin-overlay');
      const ang = Math.atan2(p.dirY || 0, p.dirX || p.facing);
      triggerEarthFissure(p.x, p.y, ang, 180, data.realms[p.realm].aura);
    };
    body.querySelector('#ae-sea').onclick = () => {
      closeModal('admin-overlay');
      const ang = Math.atan2(p.dirY || 0, p.dirX || p.facing);
      triggerSeaSplit(p.x, p.y, ang, 160);
    };
    body.querySelector('#ae-night').onclick = () => { admin.nightMode = !admin.nightMode; admin.autoCycle = !admin.nightMode; renderAdmin(); };
    body.querySelector('#ae-dbg').onclick = () => { admin.debugOverlay = !admin.debugOverlay; renderAdmin(); };
    body.querySelector('#ae-clear').onclick = () => { state.entities = state.entities.filter(e => e.kind !== 'beast'); };
    body.querySelector('#ae-reg').onclick = () => { closeModal('admin-overlay'); triggerRegression('Admin Testi'); };
    body.querySelector('#ae-reset').onclick = () => {
      closeModal('admin-overlay');
      resetWorldEntities();
      showBanner('Harita Sıfırlandı', '', '#56e3c2');
    };
    body.querySelector('#ae-wipe').onclick = () => {
      clearSavedMeta();
      closeModal('admin-overlay');
      resetLife(false, updateHUD);
      showBanner('Kayıt Sıfırlandı', 'Tüm ilerleme ve teknik anıları temizlendi.', '#ff785a');
    };
  }
}

let confirmFullWipe = false;

export function openSaveModal() {
  confirmFullWipe = false;
  renderSaveModal();
  openOverlay('save-overlay');
}

export function renderSaveModal() {
  const body = document.getElementById('save-body');
  if (!body) return;
  const p = state.player;
  const saved = getSaveInfo();
  const savedTime = saved && saved.savedAt ? new Date(saved.savedAt).toLocaleTimeString('tr-TR') : 'Yok';
  const savedLv = saved && saved.player ? getGlobalLevel(saved.player.realm, saved.player.tier, saved.player.level) : null;

  body.innerHTML = `
    <div class="summary-grid">
      <div class="sum-box">Mevcut<b>Sv.${getGlobalLevel(p.realm, p.tier, p.level)}</b></div>
      <div class="sum-box">Hayat #<b>${meta.life}</b></div>
      <div class="sum-box">Son Kayıt<b>${savedTime}</b></div>
      <div class="sum-box">Kayıtlı Sv.<b>${savedLv ? 'Sv.' + savedLv : '—'}</b></div>
    </div>
    <div class="sec-title">💾 Kayıt Yönetimi (Otomatik kayıt her 20 sn aktif)</div>
    <div class="btn-grid">
      <button class="m-btn jade" id="sv-now">💾 Şimdi Kaydet</button>
      <button class="m-btn gold" id="sv-load" ${saved ? '' : 'disabled style="opacity:.4"'}>📥 Son Kaydı Yükle</button>
      <button class="m-btn" id="sv-export">📋 Kodu Kopyala</button>
    </div>
    <div class="sec-title">📤 / 📥 Kayıt Kodu (Başka telefona/tarayıcıya taşı)</div>
    <input id="sv-code-input" class="text-input" placeholder="Yedek kayıt kodunu buraya yapıştır veya Kodu Kopyala'ya bas..." />
    <button class="m-btn jade" id="sv-import">📥 Kayıt Kodunu Yükle</button>
    <div class="sec-title">🔄 Sıfırlama Seçenekleri</div>
    <div class="item-row">
      <div class="info"><b>🔄 Sadece Bu Hayatı Sıfırla</b><small>Envanter, silahlar, NPC hafızaları ve alem sıfırlanır; yalnızca geçmiş teknik anıları kalır.</small></div>
      <button class="m-btn gold" id="sv-reset-life">Hayatı Sıfırla</button>
    </div>
    <div class="item-row" style="border-color:rgba(239,91,91,0.65)">
      <div class="info"><b style="color:#ff8585">🗑 Tüm Kaydı Tamamen Sıfırla</b><small>Hayat #1, Sv.1 — teknik anıları dahil her şeyi silip tertemiz yeni oyun başlatır.</small></div>
      <button class="m-btn danger" id="sv-wipe-all">${confirmFullWipe ? '⚠️ EMİN MİSİN? BAS!' : 'Tam Sıfırla'}</button>
    </div>`;

  document.getElementById('sv-now').onclick = () => {
    saveRun();
    sfx('coin', p.realm);
    showBanner('💾 OYUN KAYDEDİLDİ!', `Hayat #${meta.life} · Sv.${getGlobalLevel(p.realm, p.tier, p.level)}`, '#56e3c2');
    renderSaveModal();
  };
  const loadBtn = document.getElementById('sv-load');
  if (loadBtn) {
    loadBtn.onclick = () => {
      const info = getSaveInfo();
      if (info && applyLoadedRun(info)) {
        switchWorld(state.currentWorldId, updateHUD);
        closeModal('save-overlay');
        sfx('regress', p.realm);
        showBanner('📥 KAYIT YÜKLENDİ!', `Sv.${getGlobalLevel(state.player.realm, state.player.tier, state.player.level)}`, '#f6c445');
      }
    };
  }
  document.getElementById('sv-export').onclick = () => {
    const code = exportSaveCode();
    const inp = document.getElementById('sv-code-input');
    if (inp) { inp.value = code; inp.select(); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    showBanner('📋 KAYIT KODU HAZIR!', 'Kod panoya kopyalandı ve kutuya yazıldı.', '#56e3c2');
  };
  document.getElementById('sv-import').onclick = () => {
    const inp = document.getElementById('sv-code-input');
    const code = inp ? inp.value.trim() : '';
    if (!code) return;
    if (importSaveCode(code)) {
      const info = getSaveInfo();
      resetLife(true, updateHUD);
      if (info) applyLoadedRun(info);
      switchWorld(state.currentWorldId, updateHUD);
      closeModal('save-overlay');
      sfx('break', state.player.realm);
      showBanner('📥 YEDEK YÜKLENDİ!', `Hayat #${meta.life} · Sv.${getGlobalLevel(state.player.realm, state.player.tier, state.player.level)}`, '#56e3c2');
    } else {
      showBanner('❌ GEÇERSİZ KOD', 'Kayıt kodu okunamadı, eksiksiz yapıştır.', '#ff6b6b');
    }
  };
  document.getElementById('sv-reset-life').onclick = () => {
    clearSavedRun();
    closeModal('save-overlay');
    state.pendingRegress = true;
    resetLife(true, updateHUD);
    saveRun();
    sfx('regress', 0);
    showBanner('🔄 HAYAT SIFIRLANDI', `Hayat #${meta.life} · Silahlar ve teknik anıları korundu.`, '#f6c445');
  };
  document.getElementById('sv-wipe-all').onclick = () => {
    if (!confirmFullWipe) {
      confirmFullWipe = true;
      renderSaveModal();
      return;
    }
    confirmFullWipe = false;
    clearSavedMeta();
    closeModal('save-overlay');
    resetLife(false, updateHUD);
    sfx('regress', 0);
    showBanner('🗑 TÜM KAYIT SIFIRLANDI', 'Hayat #1 · Sv.1 olarak tertemiz yeni oyun başladı!', '#ff785a');
  };
}

export function bindUIModals() {
  document.querySelectorAll('[data-close]').forEach(b => {
    b.onclick = () => closeModal(b.dataset.close);
  });
  document.querySelectorAll('.overlay').forEach(ov => {
    ov.addEventListener('click', e => {
      if (e.target === ov) closeModal(ov.id);
    });
  });
  document.querySelectorAll('#admin-tabs .tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('#admin-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentAdminTab = tab.dataset.tab;
      renderAdmin();
    };
  });
  document.querySelectorAll('#tech-tabs .tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('#tech-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentTechTab = tab.dataset.tab;
      renderTechModal();
    };
  });
  document.querySelectorAll('#world-tabs .tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('#world-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentWorldTab = tab.dataset.tab;
      renderWorldModal();
    };
  });
  document.querySelectorAll('#trade-tabs .tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('#trade-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentTradeTab = tab.dataset.tab;
      openTrade();
    };
  });
  document.querySelectorAll('#pet-tabs .tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('#pet-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentPetTab = tab.dataset.tab;
      renderPetModal();
    };
  });
  document.querySelectorAll('#ency-tabs .tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('#ency-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentEncyTab = tab.dataset.tab;
      renderEncyclopedia();
    };
  });
}

const VILLAGE_YOUTH_NAMES = ['Kerem', 'Elif', 'Arda', 'Zeynep', 'Bora', 'Selin', 'Kaan', 'Defne', 'Emir', 'Aslı', 'Yiğit', 'Nehir', 'Tuna', 'İpek', 'Oğuz', 'Duru'];
const VILLAGE_TRAITS = ['Çalışkan', 'Savaşçı', 'Sadık', 'Simyacı', 'Hırslı', 'Keskin Zekâ'];
const VILLAGE_RUMORS = [
  'Külhan Başkenti\'nde Ruhsal Ot kıtlığı var — tüccarlar iki katı ödüyor!',
  'Karlıvadi Köyü\'nde nadir Kar Lotusu çıktığı söyleniyor.',
  'Kızıl Ocak elçileri son günlerde köyleri dolaşıp gençleri topluyormuş.',
  'Yıldızköy\'de kadim soylardan gelen Efsanevi köklü bir çocuk görülmüş!',
  'Buz Duvarı yakınlarında Kadim Muhafızlar uyanmış, yüksek alem olmadan gitme.'
];

export function openSettlementModal(settlementId) {
  const s = (state.settlements || []).find(x => x.id === settlementId);
  if (!s) return;
  if (!Array.isArray(meta.discoveredSettlements)) meta.discoveredSettlements = [];
  if (!meta.discoveredSettlements.includes(s.id)) {
    meta.discoveredSettlements.push(s.id);
    saveMeta();
  }
  const p = state.player;
  const tm = SETTLEMENT_TYPE_META[s.type] || { ico: '📍', label: 'Yerleşim' };
  const titleEl = document.getElementById('settlement-modal-title');
  const body = document.getElementById('settlement-body');
  if (!body) return;
  if (titleEl) titleEl.textContent = `${tm.ico} ${s.name}`;

  const dist = Math.round(Math.hypot(s.x - p.x, s.y - p.y));
  const restCost = s.id === 'home_clan' ? 0 : 5;
  const scanHtml = state._scanResults && state._scanResults.settlementId === s.id
    ? `<div class="sec-title">🔮 Ruhsal Kök Taraması Sonuçları (${s.name})</div><div class="card-grid">` +
      state._scanResults.youths.map((y, idx) => `
        <div class="item-row" style="border-color:${y.color}">
          <div class="info">
            <b style="color:${y.color}">${y.name} (${y.age} yaş) · ${y.grade}</b>
            <small>Özellik: ${y.trait} · Katkı: +${y.contrib} · Bedel: ${y.cost ? formatStones(y.cost) : 'Ücretsiz'}</small>
          </div>
          <button class="m-btn ${y.recruited ? 'jade' : 'gold'}" data-srec="${idx}" ${y.recruited || (!admin.godMode && p.stones < y.cost) ? 'disabled style="opacity:.45"' : ''}>${y.recruited ? '✓ Alındı' : '⛩️ Mürit Al'}</button>
        </div>`).join('') + `</div>`
    : '';

  const rumorHtml = state._lastRumor && state._lastRumor.settlementId === s.id
    ? `<div class="item-row" style="border-color:var(--sky);background:rgba(92,200,255,0.08)"><div class="info"><b style="color:var(--sky)">🍺 Hancı Söylentisi</b><small>"${state._lastRumor.text}"</small></div></div>`
    : '';

  const econ = getSettlementEconomySummary(s.id);
  const sForms = econ.formations || [];
  const sGoods = econ.goods || {};
  const formsBadge = sForms.length
    ? sForms.map(f => `${f.ico} ${f.short} Sv.${f.level}`).join(' · ')
    : 'Kurulu formasyon yok';
  const goodsLine = s.type !== 'ruin' && s.cont !== 'ice_border'
    ? `🌾 Tahıl:${sGoods.grain || 0} · 🐑 Yün/Süt:${sGoods.livestock || 0} · ⛏️ Cevher:${sGoods.ore || 0} · 🧵 Giysi:${sGoods.clothes || 0}`
    : '';

  body.innerHTML = `
    <div class="item-row" style="border-color:${s.color || 'var(--gold)'};background:rgba(246,196,69,0.06)">
      <div class="info">
        <b style="color:${s.color || 'var(--gold)'}">${tm.ico} ${s.name} · ${tm.label}</b>
        <small>Hakim Güç: <b>${s.owner}</b> · Nüfus: <b>${s.pop ? formatNum(s.pop) : 'Issız'}</b> · Refah: <b>${Math.round(s.prosp || 60)}/100</b> · Mesafe: ${dist}m</small>
        <small style="color:var(--jade)">🛡️ Formasyonlar: ${formsBadge}</small>
        ${goodsLine ? `<small style="color:#ffe89c">📦 Canlı Köy Üretimi: ${goodsLine}</small>` : ''}
        <small style="color:var(--muted)">${s.desc}</small>
      </div>
    </div>
    ${rumorHtml}
    ${scanHtml}
    <div class="btn-grid">
      ${s.type !== 'ruin' ? `<button class="m-btn jade" id="st-forms">🛡️ Koruma Formasyonları (${sForms.length})</button>` : ''}
      ${s.type === 'village' ? `<button class="m-btn gold" id="st-scan">🔮 Ruhsal Kök Taraması (Mürit Ara)</button>` : ''}
      ${s.type === 'city' ? `<button class="m-btn sky" id="st-rumor">🍺 Han &amp; Söylenti Dinle</button>` : ''}
      ${s.type === 'city' ? `<button class="m-btn danger" id="st-arena">⚔️ Şehir Arenası Turnuvası</button>` : ''}
      ${s.type === 'ruin' ? `<button class="m-btn danger" id="st-ruin">🕳️ Kadim Harabeye Gir</button>` : ''}
      ${s.type === 'sect' || s.type === 'clan' ? `<button class="m-btn jade" id="st-factions">⛩️ Tarikat &amp; Diplomasi</button>` : ''}
      ${s.type !== 'ruin' ? `<button class="m-btn jade" id="st-trade">⚖️ Yerel Pazar &amp; Ticaret</button>` : ''}
      ${s.type !== 'ruin' ? `<button class="m-btn" id="st-rest">🛌 Dinlen &amp; Tam İyileş (${restCost ? formatStones(restCost) : 'Ücretsiz'})</button>` : ''}
      ${dist > 180 ? `<button class="m-btn sky" id="st-way">🧭 Rota Çiz (${dist}m)</button>` : ''}
      ${dist > 180 && (admin.freeTeleport || admin.godMode) ? `<button class="m-btn gold" id="st-tp">🌀 Işınlan [Admin]</button>` : (dist > 180 && s.type !== 'ruin' ? `<button class="m-btn gold" id="st-caravan">🐎 Kervanla Git (${getCaravanTravelInfo(s.x, s.y).days}g · ${formatStones(getCaravanTravelInfo(s.x, s.y).cost)})</button>` : '')}
    </div>`;

  const formsBtn = document.getElementById('st-forms');
  if (formsBtn) {
    formsBtn.onclick = () => {
      closeModal('settlement-overlay');
      openFormationsModal(s.id);
    };
  }
  const scanBtn = document.getElementById('st-scan');
  if (scanBtn) {
    scanBtn.onclick = () => {
      const youths = [];
      for (let i = 0; i < 3; i++) {
        const roll = Math.random();
        let grade = 'Sıradan Kök', color = '#7ef5aa', cost = 12, contrib = 12, qiMult = 1.0;
        if (roll > 0.94) {
          grade = '✨ Efsanevi Kök!'; color = '#ffe27a'; cost = 45; contrib = 45; qiMult = 3.0;
          if (!Array.isArray(meta.legendaryVillages)) meta.legendaryVillages = [];
          if (!meta.legendaryVillages.includes(s.name)) { meta.legendaryVillages.push(s.name); saveMeta(); }
        } else if (roll > 0.78) { grade = 'Gök Kökü'; color = '#b392ff'; cost = 28; contrib = 28; qiMult = 2.1; }
        else if (roll > 0.45) { grade = 'Üstün Kök'; color = '#5cc8ff'; cost = 18; contrib = 18; qiMult = 1.45; }
        youths.push({
          name: VILLAGE_YOUTH_NAMES[Math.floor(Math.random() * VILLAGE_YOUTH_NAMES.length)],
          age: 13 + Math.floor(Math.random() * 6),
          trait: VILLAGE_TRAITS[Math.floor(Math.random() * VILLAGE_TRAITS.length)],
          grade,
          color,
          qiMult,
          cost,
          contrib,
          recruited: false
        });
      }
      state._scanResults = { settlementId: s.id, youths };
      sfx('qi', p.realm);
      openSettlementModal(s.id);
    };
  }
  body.querySelectorAll('[data-srec]').forEach(b => {
    b.onclick = () => {
      const y = state._scanResults && state._scanResults.youths[+b.dataset.srec];
      if (!y || y.recruited) return;
      if (!admin.godMode && p.stones < y.cost) return;
      if (!admin.godMode) p.stones -= y.cost;
      y.recruited = true;
      if (!Array.isArray(meta.disciples)) meta.disciples = [];
      const squadCount = meta.disciples.filter(d => d.role === 'squad').length;
      meta.disciples.push({
        id: 'disc_' + Math.random().toString(36).slice(2, 8),
        name: y.name,
        age: y.age,
        grade: y.grade,
        color: y.color,
        qiMult: y.qiMult || 1.0,
        trait: y.trait,
        level: 1 + (y.qiMult >= 2 ? 2 : y.qiMult >= 1.4 ? 1 : 0),
        xp: 0,
        role: squadCount < 3 ? 'squad' : 'miner',
        apprentice: false,
        loyalty: 78
      });
      addSectContrib(y.contrib);
      meta.insight += Math.round(y.contrib * 0.5);
      saveMeta();
      syncSquadEntities();
      sfx('break', p.realm);
      addLog(`🔮 ${y.name} (${y.grade}) mürit kadrona katıldı!`);
      openSettlementModal(s.id);
      updateHUD();
    };
  });
  const rumorBtn = document.getElementById('st-rumor');
  if (rumorBtn) {
    rumorBtn.onclick = () => {
      state._lastRumor = { settlementId: s.id, text: VILLAGE_RUMORS[Math.floor(Math.random() * VILLAGE_RUMORS.length)] };
      sfx('coin', p.realm);
      openSettlementModal(s.id);
    };
  }
  const arenaBtn = document.getElementById('st-arena');
  if (arenaBtn) {
    arenaBtn.onclick = () => {
      closeModal('settlement-overlay');
      spawnArenaRival();
      showBanner(`⚔️ ${s.name} ARENASI!`, 'Rakibini yenip büyük ödül ve itibar kazan!', '#ff9f43');
    };
  }
  const ruinBtn = document.getElementById('st-ruin');
  if (ruinBtn) {
    ruinBtn.onclick = () => {
      closeModal('settlement-overlay');
      const ru = (state.ruins || []).find(r => Math.hypot(r.x - s.x, r.y - s.y) < 1200) || {
        id: s.id, name: s.name, x: p.x + 120, y: p.y, color: s.color || '#ffe27a', lv: Math.max(5, getGlobalLevel(p.realm, p.tier, p.level) + 3), stones: 140, insight: 55
      };
      startRuinChallenge(ru);
      showBanner(`🕳️ ${s.name}`, 'Kadim muhafızlar uyandı! Hepsini yenip hazineyi al!', s.color || '#ffe27a');
    };
  }
  const facBtn = document.getElementById('st-factions');
  if (facBtn) facBtn.onclick = () => openWorldTab('factions');
  const tradeBtn = document.getElementById('st-trade');
  if (tradeBtn) tradeBtn.onclick = () => openTrade('merchant');
  const restBtn = document.getElementById('st-rest');
  if (restBtn) {
    restBtn.onclick = () => {
      if (!admin.godMode && p.stones < restCost) {
        addLog('Yeterli Ruh Taşın yok!');
        return;
      }
      if (!admin.godMode) p.stones -= restCost;
      p.hp = p.maxHp;
      p.mp = p.maxMp;
      sfx('qi', p.realm);
      showBanner(`🛌 ${s.name} — Dinlendin`, 'Can ve MP tamamen yenilendi!', '#56e3c2');
      updateHUD();
    };
  }
  const wayBtn = document.getElementById('st-way');
  if (wayBtn) {
    wayBtn.onclick = () => {
      closeModal('settlement-overlay');
      setWaypoint(s.x, s.y, s.name, s.color || '#ffe27a');
      updateHUD();
    };
  }
  const carBtn = document.getElementById('st-caravan');
  if (carBtn) {
    carBtn.onclick = () => {
      const res = startCaravanJourney(s.x, s.y, s.name, updateHUD);
      if (!res.ok) { showBanner('🐎 Kervan', res.msg, '#ff9f43'); return; }
      closeModal('settlement-overlay');
      addLog(res.msg);
      showBanner(res.ambushed ? '⚠️ YOLDA PUSU!' : `🐎 ${s.name}`, res.msg, res.ambushed ? '#ff4757' : '#56e3c2');
    };
  }
  const tpBtn = document.getElementById('st-tp');
  if (tpBtn) {
    tpBtn.onclick = () => {
      if (!admin.freeTeleport && !admin.godMode) return;
      closeModal('settlement-overlay');
      state.spectator.active = false;
      p.x = s.x;
      p.y = s.y + 52;
      state.camera.x = p.x;
      state.camera.y = p.y;
      sfx('regress', p.realm);
      showBanner(`🌀 ${s.name}`, 'Admin Test Işınlanması', s.color || '#56e3c2');
      updateHUD();
    };
  }
  openOverlay('settlement-overlay');
}

// ==================== BANNERLORD LIVE ENCYCLOPEDIA ====================
export function openEncyclopedia(tab = 'parties') {
  currentEncyTab = tab;
  document.querySelectorAll('#ency-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  renderEncyclopedia();
  openOverlay('ency-overlay');
}

export function renderEncyclopedia() {
  const body = document.getElementById('ency-body');
  if (!body) return;
  const p = state.player;
  if (currentEncyTab === 'parties') {
    const list = (state.parties || []).filter(pt => pt.hp > 0);
    body.innerHTML = `<div style="font-size:10px;color:var(--jade)">Haritada canlı hareket eden <b>${list.length}</b> Sefer Grubu (Avcılar, Keşif Ekipleri, Elçiler, Kervanlar, Devriyeler, Haydutlar &amp; Mülteciler)</div><div class="card-grid">` +
      list.map(pt => {
        const pm = getPartyTypeMeta(pt.kind);
        return `<div class="item-row" style="border-color:${pt.color || 'var(--border)'}">
          <div class="info">
            <b style="color:${pt.color || 'var(--gold)'}">${pm.ico} ${pt.name}</b>
            <small>${pm.label} · Kişi: ${pt.members} · Güç: ${pt.power} · Hedef: <b>${pt.targetName || 'Yolda'}</b></small>
            <small style="color:var(--muted)">Can: ${Math.round(pt.hp)}/${pt.maxHp} · Ganimet: ${formatStones(pt.loot || 0)}</small>
          </div>
          <div class="row-actions">
            <button class="m-btn gold" data-epopen="${pt.id}">💬 Etkileş</button>
            <button class="m-btn jade" data-epfocus="${pt.id}">👁 İzle</button>
          </div>
        </div>`;
      }).join('') + `</div>`;
    body.querySelectorAll('[data-epopen]').forEach(b => {
      b.onclick = () => openPartyModal(b.dataset.epopen);
    });
    body.querySelectorAll('[data-epfocus]').forEach(b => {
      b.onclick = () => {
        const pt = (state.parties || []).find(x => x.id === b.dataset.epfocus);
        if (!pt) return;
        closeModal('ency-overlay');
        toggleSpectator(true, pt.x, pt.y, 0.35);
        showBanner(`${getPartyTypeMeta(pt.kind).ico} ${pt.name}`, `Hedef: ${pt.targetName || 'Seferde'} · Güç: ${pt.power}`, pt.color || '#ffe27a');
      };
    });
  } else if (currentEncyTab === 'factions') {
    const active = (state.factions || []).filter(f => !f.destroyed);
    const dead = (state.factions || []).filter(f => f.destroyed);
    body.innerHTML = `<div class="item-row" style="border-color:var(--gold);background:rgba(246,196,69,0.06)">
      <div class="info">
        <b style="color:var(--gold)">⛩️ Yaşayan Güçler: ${active.length} · 💥 Yıkılanlar: ${dead.length}</b>
        <small>Yeni NPC klanları zamanla doğar; yıkılanların üyeleri mülteci ve sürgün olarak haritaya dağılır.</small>
      </div>
      <button class="m-btn gold" id="btn-ency-spawn-fac">✨ Yeni NPC Klanı Doğur</button>
    </div><div class="card-grid">` +
      (state.factions || []).map(f => `<div class="item-row" style="${f.destroyed ? 'opacity:0.55;border-color:#ff5b5b' : `border-color:${f.color}`}">
        <div class="info">
          <b style="color:${f.destroyed ? '#ff8a8a' : f.color}">${f.destroyed ? '💥' : f.type === 'sect' ? '⛩️' : f.type === 'clan' ? '🏡' : '🏰'} ${f.name}</b>
          <small>Tür: ${f.type === 'sect' ? 'Tarikat' : f.type === 'clan' ? 'Klan' : 'Krallık'} · Güç: ${f.power} · Durum: <b>${f.destroyed ? 'YIKILDI' : (f.relation || 'Aktif')}</b></small>
          ${f.founder ? `<small style="color:var(--jade)">Kurucu: ${f.founder}</small>` : ''}
        </div>
      </div>`).join('') + `</div>`;
    const spBtn = document.getElementById('btn-ency-spawn-fac');
    if (spBtn) {
      spBtn.onclick = () => {
        const nf = foundNpcFaction(addChronicle, addLog);
        if (nf) {
          sfx('break', p.realm);
          showBanner(`✨ ${nf.name} KURULDU!`, `Kurucu: ${nf.founder}`, nf.color);
          renderEncyclopedia();
        } else {
          addLog('Tüm kurucu ustalar zaten kendi klanlarını kurdu!');
        }
      };
    }
  } else if (currentEncyTab === 'people') {
    const discs = meta.disciples || [];
    const clanNpcs = (state.entities || []).filter(e => e.npcKey);
    body.innerHTML = `<div class="sec-title">👥 Mürit Kadrom (${discs.length})</div><div class="card-grid">` +
      discs.map(d => {
        const rm = DISCIPLE_ROLES.find(r => r.id === d.role) || DISCIPLE_ROLES[0];
        return `<div class="item-row" style="border-color:${d.color || 'var(--border)'}">
          <div class="info">
            <b style="color:${d.color || 'var(--jade)'}">${d.apprentice ? '🌟 ' : ''}${d.name} · Sv.${d.level || 1}</b>
            <small>${d.grade} · Rol: ${rm.ico} ${rm.label} · Özellik: ${d.trait} · Sadakat: ${d.loyalty || 75}</small>
          </div>
        </div>`;
      }).join('') + `</div><div class="sec-title">🏛️ Gölge Söğüt Klan Üyeleri</div><div class="card-grid">` +
      clanNpcs.map(n => {
        const aff = (meta.npcAffinity && meta.npcAffinity[n.npcKey]) || 0;
        const rk = getAffinityRank(aff);
        return `<div class="item-row">
          <div class="info">
            <b style="color:${n.color || 'var(--jade)'}">${n.name} · Sv.${getGlobalLevel(n.realm || 0, n.tier || 0, n.level || 1)}</b>
            <small>Yakınlık: <b style="color:${rk.color}">${rk.label} (${aff}/100)</b> ${n.isCompanion ? '· ⚔️ Yoldaş' : ''}</small>
          </div>
          <button class="m-btn jade" data-enpc="${n.id}">💬 Konuş</button>
        </div>`;
      }).join('') + `</div>`;
    body.querySelectorAll('[data-enpc]').forEach(b => {
      b.onclick = () => openNpcModal(b.dataset.enpc);
    });
  } else {
    const discCnt = (meta.discoveredSettlements || []).length;
    const legVill = (meta.legendaryVillages || []).join(', ') || 'Henüz keşfedilmedi';
    body.innerHTML = `<div class="item-row" style="border-color:var(--gold);background:rgba(246,196,69,0.06)">
      <div class="info">
        <b style="color:var(--gold)">↺ Regresör Hafızası (Hayat #${meta.life})</b>
        <small>Keşfedilen Yerleşimler: <b>${discCnt}/48</b> · Efsanevi Kök Çıkan Köyler: <b style="color:var(--jade)">${legVill}</b></small>
      </div>
    </div>
    <div class="sec-title">📜 Göksel Diskin 10.000 Yıllık Kadim Tarihi</div>
    <div class="chronicle-item"><b>Çağ I — İlk Dao Çağı (-10.000):</b> Kuzey Kutbu'ndaki Yıldız Kulesi göğe saf Qi akıttı; 6 kıtada Altı Kadim Mabed kuruldu.</div>
    <div class="chronicle-item"><b>Çağ II — Dokuz Tarikat Savaşı (-6.500):</b> Dış Boşluk istilasına karşı 360° Buz Duvarı mühürlendi; zafer sonrası tarikatlar bölündü ve Yıldız Kulesi çatladı.</div>
    <div class="chronicle-item"><b>Çağ III — Himaye Düzeni (-3.200):</b> Ölümlü Krallıklar yükseldi; tarikatlar koruma karşılığı vergi ve köylerden mürit seçme hakkı aldı.</div>
    <div class="chronicle-item"><b>Çağ IV — Kızıl Ocak &amp; Regresyon (Yıl 1):</b> Kızıl Ocak baskınından dönen Regresör, 6 kıtanın kaderini yeniden yazmak için uyandı!</div>
    <div class="sec-title">🗞️ Canlı Dünya Kroniği (Son Olaylar)</div>` +
      ((state.chronicle || []).length
        ? state.chronicle.slice(0, 10).map(c => `<div class="chronicle-item">${c}</div>`).join('')
        : `<div class="chronicle-item">Dünya olayları zaman ilerledikçe buraya kaydedilecek...</div>`);
  }
}

// ==================== FAZ 17: ROAMING PARTY ENCOUNTER MODAL ====================
export function openPartyModal(partyId) {
  const pt = (state.parties || []).find(x => x.id === partyId && x.hp > 0);
  if (!pt) return;
  const p = state.player;
  const pm = getPartyTypeMeta(pt.kind);
  const titleEl = document.getElementById('party-modal-title');
  const body = document.getElementById('party-body');
  if (!body) return;
  if (titleEl) titleEl.textContent = `${pm.ico} ${pt.name}`;

  body.innerHTML = `
    <div class="item-row" style="border-color:${pt.color || 'var(--gold)'};background:rgba(246,196,69,0.06)">
      <div class="info">
        <b style="color:${pt.color || 'var(--gold)'}">${pm.ico} ${pt.name} · ${pm.label}</b>
        <small>Üye: <b>${pt.members}</b> · Güç: <b>${pt.power}</b> · Hedef: <b>${pt.targetName || 'Seferde'}</b></small>
        <small style="color:var(--jade)">Taşıdıkları Ganimet: ${formatStones(pt.loot || 0)}</small>
      </div>
    </div>
    <div class="btn-grid">
      ${pt.kind === 'caravan' ? `<button class="m-btn jade" id="pm-trade">⚖️ Kervanla Ticaret Yap</button>` : ''}
      ${pt.kind === 'caravan' ? `<button class="m-btn gold" id="pm-escort">🛡️ Kervanı Koru (+45D Taş)</button>` : ''}
      ${pt.kind === 'refugee' ? `<button class="m-btn gold" id="pm-shelter">⛩️ Tarikatına Sığındır (+1 Yeni Mürit!)</button>` : ''}
      ${pt.kind === 'hunter' || pt.kind === 'expedition' || pt.kind === 'envoy' || pt.kind === 'patrol' ? `<button class="m-btn jade" id="pm-coop">🤝 Birlikte Avlan &amp; Bilgi Al (+Qi &amp; +20D Taş)</button>` : ''}
      ${!pt.isPlayerExpedition && pt.kind !== 'refugee' ? `<button class="m-btn danger" id="pm-attack">⚔️ Saldır &amp; Ganimeti Kap!</button>` : ''}
      <button class="m-btn" id="pm-watch">👁 Haritada İzle</button>
    </div>`;

  const trBtn = document.getElementById('pm-trade');
  if (trBtn) trBtn.onclick = () => openTrade('yellow');

  const escBtn = document.getElementById('pm-escort');
  if (escBtn) {
    escBtn.onclick = () => {
      p.stones += 25;
      meta.insight += 10;
      saveMeta();
      sfx('coin', p.realm);
      closeModal('party-overlay');
      showBanner('🛡️ KERVAN KORUNDU!', '+45D Ruh Taşı kazandın!', '#56e3c2');
      updateHUD();
    };
  }
  const shBtn = document.getElementById('pm-shelter');
  if (shBtn) {
    shBtn.onclick = () => {
      pt.hp = 0;
      if (!Array.isArray(meta.disciples)) meta.disciples = [];
      const nm = VILLAGE_YOUTH_NAMES[Math.floor(Math.random() * VILLAGE_YOUTH_NAMES.length)];
      meta.disciples.push({
        id: 'refdisc_' + Math.random().toString(36).slice(2, 8),
        name: nm,
        age: 17,
        grade: 'Üstün Kök',
        color: '#5cc8ff',
        qiMult: 1.45,
        trait: 'Minnettar',
        level: 3,
        xp: 0,
        role: 'guard',
        apprentice: false,
        loyalty: 95
      });
      meta.insight += 20;
      saveMeta();
      syncSquadEntities();
      sfx('break', p.realm);
      closeModal('party-overlay');
      showBanner('⛩️ MÜLTECİLER SIĞINDI!', `${nm} (Üstün Kök · Sv.3) yüksek sadakatle tarikatına katıldı!`, '#56e3c2');
      updateHUD();
    };
  }
  const coopBtn = document.getElementById('pm-coop');
  if (coopBtn) {
    coopBtn.onclick = () => {
      gainQi(Math.round(p.maxQi * 0.14));
      meta.insight += 12;
      saveMeta();
      sfx('qi', p.realm);
      closeModal('party-overlay');
      showBanner(`🤝 ${pt.name}`, 'Ortak av ve tecrübe paylaşımı: +Qi & +20D Taş!', '#7ef5aa');
      updateHUD();
    };
  }
  const atkBtn = document.getElementById('pm-attack');
  if (atkBtn) {
    atkBtn.onclick = () => {
      closeModal('party-overlay');
      state.spectator.active = false;
      spawnPartyCombat(pt);
      showBanner(`⚔️ ${pt.name} İLE ÇATIŞMA!`, 'Lideri yenip esir al ve ganimeti ele geçir!', '#ff6b6b');
      updateHUD();
    };
  }
  const watchBtn = document.getElementById('pm-watch');
  if (watchBtn) {
    watchBtn.onclick = () => {
      closeModal('party-overlay');
      toggleSpectator(true, pt.x, pt.y, 0.35);
    };
  }
  openOverlay('party-overlay');
}

// ==================== FAZ 17: BANNERLORD 4-CHOICE PRISONER FATE MODAL ====================
export function openPrisonerModal(captive) {
  if (!captive) return;
  const p = state.player;
  const titleEl = document.getElementById('prisoner-modal-title');
  const body = document.getElementById('prisoner-body');
  if (!body) return;
  if (titleEl) titleEl.textContent = `⛓️ Esir: ${captive.name}`;

  const lv = captive.level || 5;
  const ransom = 65 + lv * 4;
  body.innerHTML = `
    <div class="item-row" style="border-color:var(--gold);background:rgba(246,196,69,0.08)">
      <div class="info">
        <b style="color:var(--gold)">⛓️ ${captive.name} (Sv.${lv}) Esir Alındı!</b>
        <small>Savaşta yenildi ve diz çöktü. Kaderine nasıl karar vereceksin?</small>
      </div>
    </div>
    <div class="btn-grid">
      <button class="m-btn jade" id="pr-release">🕊️ Serbest Bırak (+20 Katkı &amp; Onur)</button>
      <button class="m-btn gold" id="pr-ransom">💰 Fidye İste (+${formatStones(ransom)} Taş)</button>
      <button class="m-btn sky" id="pr-recruit">⛩️ İkna Et &amp; Mürit Yap (Sv.${lv})</button>
      <button class="m-btn danger" id="pr-execute">⚔️ İnfaz Et (+${formatStones(ransom + 40)} &amp; +1 Kılıç Parşömeni)</button>
    </div>`;

  document.getElementById('pr-release').onclick = () => {
    meta.insight += 30;
    addSectContrib(20);
    saveMeta();
    sfx('qi', p.realm);
    closeModal('prisoner-overlay');
    showBanner('🕊️ ONURLU AF!', `${captive.name} serbest bırakıldı · +20 Katkı & Onur!`, '#56e3c2');
    updateHUD();
  };
  document.getElementById('pr-ransom').onclick = () => {
    p.stones += ransom;
    sfx('coin', p.realm);
    closeModal('prisoner-overlay');
    showBanner('💰 FİDYE ALINDI!', `+${formatStones(ransom)} Ruh Taşı hazinene eklendi!`, '#f6c445');
    updateHUD();
  };
  document.getElementById('pr-recruit').onclick = () => {
    if (!Array.isArray(meta.disciples)) meta.disciples = [];
    meta.disciples.push({
      id: 'cap_' + Math.random().toString(36).slice(2, 8),
      name: captive.name.replace(/^⚔️\s*/, '').split(' ')[0],
      age: 20,
      grade: 'Gök Kökü',
      color: '#b392ff',
      qiMult: 1.8,
      trait: 'Savaşçı',
      level: lv,
      xp: 0,
      role: 'guard',
      apprentice: false,
      loyalty: 68
    });
    saveMeta();
    syncSquadEntities();
    sfx('break', p.realm);
    closeModal('prisoner-overlay');
    showBanner('⛩️ ESİR TARİKATINA KATILDI!', `${captive.name} (Sv.${lv}) artık senin bölüğünde savaşıyor!`, '#b392ff');
    updateHUD();
  };
  document.getElementById('pr-execute').onclick = () => {
    p.stones += ransom + 40;
    p.inv.sword_manual = (p.inv.sword_manual || 0) + 1;
    sfx('thunder', p.realm);
    closeModal('prisoner-overlay');
    showBanner('⚔️ İNFAZ & GANİMET!', `+${formatStones(ransom + 40)} Taş & +1 Kılıç Parşömeni alındı!`, '#ff6b6b');
    addChronicle(`⚔️ ${captive.name} savaş alanında infaz edildi.`);
    updateHUD();
  };
  openOverlay('prisoner-overlay');
}

// ==================== ANCIENT ICE-WALL SPIRIT CANNONS MODAL (INSPECT, REPAIR & UPGRADE) ====================
export function openWallCannonModal(cannonId = null) {
  const cannons = state.wallCannons || [];
  if (!cannons.length) return;
  const p = state.player;
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  const selected = cannons.find(c => c.id === cannonId) || cannons.find(c => c.status !== 'active') || cannons[0];
  const activeCount = cannons.filter(c => c.status === 'active').length;
  const brokenCount = cannons.length - activeCount;

  const titleEl = document.getElementById('party-modal-title');
  const body = document.getElementById('party-body');
  if (!body) return;
  if (titleEl) titleEl.textContent = `💠 Buz Duvarı Antik Ruh Topları (${activeCount}/${cannons.length} Aktif)`;

  const isActive = selected.status === 'active';
  const cost = getWallCannonCost(selected);
  const canAfford = !cost || admin.godMode || ((p.stones || 0) >= cost.stones && ((p.inv && p.inv.herb) || 0) >= cost.herbs);
  const lv = selected.level || 1;
  const estDmg = Math.round((135 * lv + pLv * 14) * 1.35);
  const estRange = 980 + lv * 180;
  const shipRange = 4900 + lv * 500;

  body.innerHTML = `
    <div class="item-row" style="border-color:${isActive ? '#56e3c2' : '#ffd580'};background:${isActive ? 'rgba(86,227,194,0.08)' : 'rgba(255,213,128,0.07)'}">
      <div class="info">
        <b style="color:${isActive ? '#56e3c2' : '#ffd580'}">${isActive ? `💠 ${selected.name} · Sv.${selected.level}` : `⚙️ ${selected.name} (Kırık / Harap)`}</b>
        <small>Konum: <b>${selected.sector}</b> · Hedefler: <b>🛸 Dış Uzay Gemileri &amp; 👹 Boşluk İblisleri</b></small>
        <small style="color:#c9d8d4">${selected.lore || ''}</small>
        ${isActive
          ? `<small style="color:var(--jade)">Hasar: <b>~${estDmg}</b> · Kara Menzili: <b>${estRange}</b> · Gemi Menzili: <b>${shipRange}</b> · İmha: <b>${selected.kills || 0}</b></small>`
          : `<small style="color:#ffd580">Antik çağdan kalma bu ruhsal top parçalanmış. Onarıldığında dış uzay gemilerine ve Boşluk İblislerine otomatik ateş açar!</small>`}
      </div>
    </div>
    <div class="btn-grid">
      ${!isActive
        ? `<button class="m-btn gold" id="wc-repair" ${canAfford ? '' : 'disabled style="opacity:.45"'}>🔧 Antik Topu Tamir Et (${cost ? `${formatStones(cost.stones)} + ${cost.herbs} Ot` : ''})</button>`
        : cost
          ? `<button class="m-btn jade" id="wc-upgrade" ${canAfford ? '' : 'disabled style="opacity:.45"'}>⚡ ${cost.label} (${formatStones(cost.stones)} + ${cost.herbs} Ot)</button>`
          : `<button class="m-btn jade" disabled style="opacity:.8">🌟 Kadim Zirve (Sv.3 Maks)</button>`}
      <button class="m-btn sky" id="wc-tp">🧭 Bu Topun Yanına Git</button>
    </div>
    <div class="sec-title">🛡️ Buz Duvarı Batarya Durumu (${activeCount} Aktif · ${brokenCount} Kırık)</div>
    <div class="list-box">
      ${cannons.map(c => {
        const act = c.status === 'active';
        const isSel = c.id === selected.id;
        return `<div class="item-row" style="border-color:${isSel ? 'var(--gold)' : act ? 'rgba(86,227,194,0.35)' : 'rgba(255,213,128,0.22)'}">
          <div class="info">
            <b style="color:${act ? '#56e3c2' : '#d8c39a'}">${act ? `💠 ${c.name} (Sv.${c.level})` : `⚙️ ${c.name} (Kırık)`}</b>
            <small>${c.sector} · ${act ? `Aktif · ${c.kills || 0} imha` : 'Harap halde · Tamir bekliyor'}</small>
          </div>
          <div class="row-actions">
            <button class="m-btn ${isSel ? 'gold' : ''}" data-wcsel="${c.id}">${isSel ? 'Seçili' : 'İncele'}</button>
          </div>
        </div>`;
      }).join('')}
    </div>`;

  const repBtn = document.getElementById('wc-repair');
  if (repBtn) {
    repBtn.onclick = () => {
      if (repairWallCannon(selected.id)) {
        updateHUD();
        openWallCannonModal(selected.id);
      }
    };
  }
  const upBtn = document.getElementById('wc-upgrade');
  if (upBtn) {
    upBtn.onclick = () => {
      if (upgradeWallCannon(selected.id)) {
        updateHUD();
        openWallCannonModal(selected.id);
      }
    };
  }
  const tpBtn = document.getElementById('wc-tp');
  if (tpBtn) {
    tpBtn.textContent = (admin.freeTeleport || admin.godMode) ? '🌀 Topa Işınlan [Admin]' : '🧭 Topa Rota Çiz';
    tpBtn.onclick = () => {
      closeModal('party-overlay');
      if (admin.freeTeleport || admin.godMode) teleportToWallCannon(selected.id);
      else setWaypoint(selected.x, selected.y, selected.name, '#7ef9ff');
      updateHUD();
    };
  }
  body.querySelectorAll('[data-wcsel]').forEach(b => {
    b.onclick = () => openWallCannonModal(b.dataset.wcsel);
  });

  openOverlay('party-overlay');
}

// ==================== OUTER-RIM BASES MODAL (INVADER HQs, VOID CITADELS & OUTER REFUGEE CAMPS) ====================
export function openOuterBaseModal(baseId = null) {
  const bases = state.outerBases || [];
  if (!bases.length) return;
  const selected = bases.find(b => b.id === baseId) || bases.find(b => !b.destroyed) || bases[0];
  const activeHostiles = bases.filter(b => !b.destroyed && b.kind !== 'refugee_camp').length;
  const activeCamps = bases.filter(b => !b.destroyed && b.kind === 'refugee_camp').length;

  const titleEl = document.getElementById('party-modal-title');
  const body = document.getElementById('party-body');
  if (!body) return;
  if (titleEl) titleEl.textContent = `🌌 Buz Duvarı Ötesi · Dış Üsler (${activeHostiles} Karargah · ${activeCamps} Kamp)`;

  const isCamp = selected.kind === 'refugee_camp';
  const col = selected.destroyed ? '#9aa6b0' : (selected.color || '#78d6ff');

  body.innerHTML = `
    <div class="item-row" style="border-color:${col};background:rgba(120,214,255,0.06)">
      <div class="info">
        <b style="color:${col}">${selected.name} ${selected.destroyed ? '(💥 YIKILDI)' : ''}</b>
        <small>Konum: <b>Top Menzili Dışı (r = ${selected.r})</b> · Tür: <b>${isCamp ? 'Dış Mülteci Kampı' : selected.kind === 'void_citadel' ? 'Boşluk İblis Karargahı' : 'Dış Uzay İstilacı Karargahı'}</b></small>
        <small style="color:#c9d8d4">${selected.desc || ''}</small>
        ${!selected.destroyed
          ? (isCamp
            ? `<small style="color:var(--jade)">Hayatta Kalan: <b>${selected.survivors || 0} kişi</b> · Göç Hazırlığı: <b>%${Math.round(selected.readiness || 0)}</b></small>`
            : `<small style="color:#ff9f70">Saldırı Hazırlığı: <b>%${Math.round(selected.readiness || 0)}</b> · Hedef Sektör: <b>${selected.targetSectorName || 'Kırık Top Hattı'}</b> · Düzenlenen Akın: <b>${selected.raidsLaunched || 0}</b></small>`)
          : `<small style="color:#9aa6b0">Bu düşman karargahı imha edildi; artık bu sektörden organize akın düzenleyemez.</small>`}
      </div>
    </div>
    <div class="btn-grid">
      ${!selected.destroyed && !isCamp ? `<button class="m-btn danger" id="ob-raid">⚔️ Karargaha Baskın Düzenle</button>` : ''}
      ${!selected.destroyed && !isCamp ? `<button class="m-btn gold" id="ob-launch">🚀 Organize Saldırıyı Başlat</button>` : ''}
      ${!selected.destroyed && isCamp ? `<button class="m-btn jade" id="ob-evac" ${(selected.survivors || 0) <= 0 ? 'disabled style="opacity:.45"' : ''}>🏕️ Mültecileri Tahliye Et (+Sır &amp; Mürit)</button>` : ''}
      <button class="m-btn sky" id="ob-tp">🧭 Bu Üsse Git</button>
    </div>
    <div class="sec-title">🗺️ Top Menzili Dışındaki Tüm Üsler (${bases.length})</div>
    <div class="list-box">
      ${bases.map(b => {
        const isSel = b.id === selected.id;
        const camp = b.kind === 'refugee_camp';
        return `<div class="item-row" style="border-color:${isSel ? 'var(--gold)' : b.destroyed ? 'rgba(140,140,140,0.25)' : (b.color || 'var(--border)')}">
          <div class="info">
            <b style="color:${b.destroyed ? '#8b959e' : (b.color || '#eef6f1')}">${b.name} ${b.destroyed ? '(Yıkıldı)' : ''}</b>
            <small>${b.destroyed ? 'İmha edildi' : camp ? `${b.survivors || 0} sığınmacı · Göç %${Math.round(b.readiness || 0)}` : `Hazırlık %${Math.round(b.readiness || 0)} · Hedef: ${b.targetSectorName || 'Zayıf Hat'}`}</small>
          </div>
          <div class="row-actions">
            <button class="m-btn ${isSel ? 'gold' : ''}" data-obsel="${b.id}">${isSel ? 'Seçili' : 'İncele'}</button>
          </div>
        </div>`;
      }).join('')}
    </div>`;

  const raidBtn = document.getElementById('ob-raid');
  if (raidBtn) {
    raidBtn.onclick = () => {
      closeModal('party-overlay');
      raidOuterBase(selected.id);
      updateHUD();
    };
  }
  const launchBtn = document.getElementById('ob-launch');
  if (launchBtn) {
    launchBtn.onclick = () => {
      closeModal('party-overlay');
      launchOrganizedOuterRaid(selected);
      updateHUD();
    };
  }
  const evacBtn = document.getElementById('ob-evac');
  if (evacBtn) {
    evacBtn.onclick = () => {
      if (evacuateRefugeeCamp(selected.id)) {
        updateHUD();
        openOuterBaseModal(selected.id);
      }
    };
  }
  const tpBtn = document.getElementById('ob-tp');
  if (tpBtn) {
    tpBtn.textContent = (admin.freeTeleport || admin.godMode) ? '🌀 Üsse Işınlan [Admin]' : '🧭 Üsse Rota Çiz';
    tpBtn.onclick = () => {
      closeModal('party-overlay');
      if (admin.freeTeleport || admin.godMode) teleportToOuterBase(selected.id);
      else setWaypoint(selected.x, selected.y, selected.name, selected.color || '#d866ff');
      updateHUD();
    };
  }
  body.querySelectorAll('[data-obsel]').forEach(b => {
    b.onclick = () => openOuterBaseModal(b.dataset.obsel);
  });

  openOverlay('party-overlay');
}

// ==================== XIANXIA KORUMA FORMASYONLARI YÖNETİM PANELİ ====================
export function openFormationsModal(settlementId = 'home_clan') {
  const p = state.player;
  const sets = (state.settlements || []).filter(s => s.type !== 'ruin');
  if (!sets.length) return;
  const sel = sets.find(s => s.id === settlementId) || sets.find(s => s.id === 'home_clan') || sets[0];
  const econ = getSettlementEconomySummary(sel.id);
  const sForms = econ.formations || [];
  const sWorks = econ.works || [];
  const sGoods = econ.goods || {};

  // Pick nearest 6 settlements + Home Clan for quick selector pills
  const nearbySets = [
    sets.find(s => s.id === 'home_clan'),
    ...sets
      .filter(s => s.id !== 'home_clan')
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))
      .slice(0, 5)
  ].filter(Boolean);
  if (!nearbySets.some(s => s.id === sel.id)) nearbySets.unshift(sel);

  const titleEl = document.getElementById('party-modal-title');
  const body = document.getElementById('party-body');
  if (!body) return;
  if (titleEl) titleEl.textContent = `🛡️ Koruma Formasyonları · ${sel.name}`;

  const missingTypes = FORMATION_TYPE_LIST.filter(t => !sForms.some(f => f.type === t.id));
  const totalForms = (state.formations || []).filter(f => !f.portable && f.enabled).length;

  body.innerHTML = `
    <div style="font-size:10px;color:var(--jade);margin-bottom:6px">
      Dünya Geneli Aktif Formasyon: <b>${totalForms}</b> · Taş: <b>${formatStones(p.stones)}</b> · Ruhsal Ot: <b>${(p.inv && p.inv.herb) || 0}</b>
    </div>
    <div class="btn-grid" style="margin-bottom:6px">
      ${nearbySets.map(s => `<button class="m-btn ${s.id === sel.id ? 'gold' : ''}" data-fmset="${s.id}">${s.id === 'home_clan' ? '🏡 Konağım' : s.name.split(' ')[0]}</button>`).join('')}
    </div>

    <div class="sec-title">⚡ Portatif Savaş Formasyonu Kur (Yanında 28sn · 18D Taş + 16 MP)</div>
    <div class="btn-grid four">
      <button class="m-btn jade" data-fmport="shield_dome" ${(p.stones < 18 || p.mp < 16) ? 'disabled style="opacity:.45"' : ''}>🛡️ Kalkan</button>
      <button class="m-btn sky" data-fmport="lightning_array" ${(p.stones < 18 || p.mp < 16) ? 'disabled style="opacity:.45"' : ''}>⚡ Yıldırım</button>
      <button class="m-btn danger" data-fmport="flame_ring" ${(p.stones < 18 || p.mp < 16) ? 'disabled style="opacity:.45"' : ''}>🔥 Alev</button>
      <button class="m-btn gold" data-fmport="healing_array" ${(p.stones < 18 || p.mp < 16) ? 'disabled style="opacity:.45"' : ''}>💚 Şifa</button>
    </div>

    <div class="sec-title">🛡️ ${sel.name} — Kurulu Koruma Formasyonları (${sForms.length})</div>
    <div class="list-box">
      ${sForms.map(fm => {
        const upCost = getFormationUpgradeCost(fm);
        const canUp = upCost && p.stones >= upCost.stones && ((p.inv && p.inv.herb) || 0) >= upCost.herbs;
        const needRepair = (fm.maxShieldHp > 0 && (fm.shieldHp < fm.maxShieldHp * 0.9 || fm.rechargeT > 0));
        const repCost = 20 * fm.level;
        const statusTxt = fm.type === 'shield_dome'
          ? (fm.rechargeT > 0 ? `⏳ Şarj: ${Math.ceil(fm.rechargeT)}sn` : `Kalkan: ${Math.round(fm.shieldHp)}/${fm.maxShieldHp} · Engellenen: ${fm.blocks || 0}`)
          : fm.type === 'healing_array'
            ? `Yarıçap: ${fm.radius}m · Dostları iyileştirir`
            : `Hasar: ${fm.atk} · Menzil: ${fm.radius}m · İmha: ${fm.kills || 0}`;
        return `<div class="item-row" style="border-color:${fm.enabled ? fm.color : 'rgba(150,150,150,0.28)'}">
          <div class="info">
            <b style="color:${fm.color}">${fm.ico} ${fm.name} · Sv.${fm.level} ${fm.enabled ? '' : '(KAPALI)'}</b>
            <small>${statusTxt}</small>
          </div>
          <div class="row-actions">
            ${needRepair ? `<button class="m-btn gold" data-fmrep="${fm.id}" ${p.stones < repCost ? 'disabled style="opacity:.45"' : ''}>🔧 Yenile (${repCost}D)</button>` : ''}
            ${upCost ? `<button class="m-btn jade" data-fmup="${fm.id}" ${canUp ? '' : 'disabled style="opacity:.45"'}>⬆ Sv.${upCost.nextLv} (${formatStones(upCost.stones)}+${upCost.herbs}Ot)</button>` : `<button class="m-btn jade" disabled style="opacity:.7">★ Maks</button>`}
            <button class="m-btn" data-fmtog="${fm.id}">${fm.enabled ? 'Kapat' : 'Aç'}</button>
          </div>
        </div>`;
      }).join('')}
    </div>

    ${missingTypes.length ? `
      <div class="sec-title">➕ ${sel.name} İçin Yeni Formasyon Kur</div>
      <div class="list-box">
        ${missingTypes.map(def => {
          const canBuy = p.stones >= def.costStones && ((p.inv && p.inv.herb) || 0) >= def.costHerbs;
          return `<div class="item-row" style="border-color:${def.color}55">
            <div class="info">
              <b style="color:${def.color}">${def.ico} ${def.name}</b>
              <small>${def.desc}</small>
            </div>
            <div class="row-actions">
              <button class="m-btn gold" data-fminstall="${def.id}" ${canBuy ? '' : 'disabled style="opacity:.45"'}>Kur (${formatStones(def.costStones)}+${def.costHerbs}Ot)</button>
            </div>
          </div>`;
        }).join('')}
      </div>` : ''}

    ${sWorks.length ? `
      <div class="sec-title">🌾 ${sel.name} — Canlı Köy &amp; Atölye Üretimi</div>
      <div class="item-row" style="border-color:rgba(246,196,69,0.4);background:rgba(246,196,69,0.05)">
        <div class="info">
          <b style="color:var(--gold)">Depo: 🌾 Tahıl ${sGoods.grain || 0} · 🐑 Hayvan/Yün ${sGoods.livestock || 0} · ⛏️ Cevher ${sGoods.ore || 0} · 🧵 Giysi ${sGoods.clothes || 0}</b>
          <small>${sWorks.map(w => `${w.ico} ${w.label} (%${Math.round((w.progress || 0) * 100)})`).join(' · ')}</small>
        </div>
        <div class="row-actions">
          <button class="m-btn sky" id="fm-go-set">🧭 Yerleşime Git</button>
        </div>
      </div>` : ''}`;

  body.querySelectorAll('[data-fmset]').forEach(b => {
    b.onclick = () => openFormationsModal(b.dataset.fmset);
  });
  body.querySelectorAll('[data-fmport]').forEach(b => {
    b.onclick = () => {
      if (deployPortableFormation(b.dataset.fmport)) {
        closeModal('party-overlay');
        updateHUD();
      }
    };
  });
  body.querySelectorAll('[data-fmup]').forEach(b => {
    b.onclick = () => {
      if (upgradeFormation(b.dataset.fmup)) {
        updateHUD();
        openFormationsModal(sel.id);
      }
    };
  });
  body.querySelectorAll('[data-fmrep]').forEach(b => {
    b.onclick = () => {
      if (repairFormation(b.dataset.fmrep)) {
        updateHUD();
        openFormationsModal(sel.id);
      }
    };
  });
  body.querySelectorAll('[data-fmtog]').forEach(b => {
    b.onclick = () => {
      const fm = (state.formations || []).find(x => x.id === b.dataset.fmtog);
      if (fm) { fm.enabled = !fm.enabled; openFormationsModal(sel.id); }
    };
  });
  body.querySelectorAll('[data-fminstall]').forEach(b => {
    b.onclick = () => {
      if (installFormationAtSettlement(sel.id, b.dataset.fminstall)) {
        updateHUD();
        openFormationsModal(sel.id);
      }
    };
  });
  const goBtn = document.getElementById('fm-go-set');
  if (goBtn) {
    goBtn.textContent = (admin.freeTeleport || admin.godMode) ? '🌀 Işınlan [Admin]' : '🧭 Rota Çiz';
    goBtn.onclick = () => {
      const f0 = sForms[0];
      closeModal('party-overlay');
      if (admin.freeTeleport || admin.godMode) {
        if (f0) teleportToFormation(f0.id);
        else { state.player.x = sel.x; state.player.y = sel.y + 42; state.camera.x = sel.x; state.camera.y = sel.y + 42; }
      } else {
        setWaypoint(sel.x, sel.y, sel.name, '#56e3c2');
      }
      updateHUD();
    };
  }

  openOverlay('party-overlay');
}

// ==================== YEŞİM İLETİŞİM ALETİ — RUHSAL İNTERNET & KULELER ====================
export function openSpiritNetModal(towerId = null) {
  const p = state.player;
  const towers = state.commTowers || [];
  if (!towers.length) return;
  const cov = getCommCoverage(p.x, p.y);
  const selected = towers.find(t => t.id === towerId) || cov.tower || towers[0];
  const onlineCount = towers.filter(t => t.status === 'online').length;
  const downCount = towers.length - onlineCount;
  const feed = state.spiritNetFeed || [];

  const titleEl = document.getElementById('party-modal-title');
  const body = document.getElementById('party-body');
  if (!body) return;
  if (titleEl) titleEl.textContent = `📡 Yeşim İletişim Aleti · Ruhsal Ağ (${onlineCount}/${towers.length} Kule)`;

  const selOnline = selected.status === 'online';
  const repCost = getCommTowerRepairCost(selected);
  const canRep = p.stones >= repCost.stones && ((p.inv && p.inv.herb) || 0) >= repCost.herbs;

  // Regional live village economy report via Spirit Net (offline regions show BLACKOUT!)
  const sampleRegions = [
    { id: 'jade_valley', name: 'Yeşim Vadi', setId: 'sogutlu_village' },
    { id: 'sky_peaks', name: 'Gök Sıradağları', setId: 'bakirtepe_village' },
    { id: 'crimson_desert', name: 'Kızıl Çöl', setId: 'kulkoy_village' },
    { id: 'shadow_marsh', name: 'Karanlık Bataklık', setId: 'sislidere_village' },
    { id: 'south_frost', name: 'Güney Buz Kıyısı', setId: 'buzliman_village' }
  ];

  body.innerHTML = `
    <div class="item-row" style="border-color:${cov.online ? '#56e3c2' : '#ff5e57'};background:${cov.online ? 'rgba(86,227,194,0.08)' : 'rgba(255,94,87,0.12)'}">
      <div class="info">
        <b style="color:${cov.online ? '#56e3c2' : '#ff6b6b'}">${cov.online ? `📶 YEŞİM İLETİŞİM AĞI ÇEVRİMİÇİ · Sinyal %${cov.signalPct}` : '⚠️ BULUNDUĞUN BÖLGEDE SİNYAL KOPUK!'}</b>
        <small>${cov.online
          ? `Bağlı Kule: <b>${cov.tower.name}</b> · Dünya Geneli: <b>${onlineCount} Aktif</b>, <b>${downCount} Yıkık Kule</b>`
          : `En yakın kule (${cov.tower ? cov.tower.name : '—'}) yıkıldı veya menzil dışı! Bölge haberleri kesildi.`}</small>
      </div>
    </div>

    <div class="sec-title">📰 Canlı Ruhsal Haber &amp; İstila Akışı (${cov.online ? 'Canlı Yayın' : '⚠️ Bölgesel Kesinti'})</div>
    <div class="list-box" style="max-height:145px;overflow-y:auto">
      ${!cov.online
        ? `<div class="item-row" style="border-color:#ff5e57"><div class="info"><b style="color:#ff6b6b">📡 [BAĞLANTI KESİK — PARAZİT]</b><small>Bulunduğun bölgenin Ruhsal İletişim Kulesi yıkıldığı için Yeşim Ağına bağlanamıyorsun! Kuleyi onar veya çalışan bir bölgeye git.</small></div></div>`
        : feed.slice(0, 8).map(item => `
            <div class="item-row" style="border-color:${item.blackedOut ? 'rgba(255,94,87,0.55)' : item.category === 'uyari' ? 'rgba(255,180,75,0.55)' : item.category === 'savunma' ? 'rgba(86,227,194,0.45)' : 'rgba(126,249,255,0.32)'}">
              <div class="info">
                <b style="color:${item.blackedOut ? '#ff6b6b' : item.category === 'uyari' ? '#ffd166' : '#d8f6ec'}">${item.date} · ${item.regionName}</b>
                <small style="color:${item.blackedOut ? '#ff9a9a' : '#cde4dc'}">${item.text}</small>
              </div>
            </div>`).join('')}
    </div>

    <div class="sec-title">🗼 Seçili Kule: ${selected.name} (${selOnline ? '🟢 Çevrimiçi' : '🔴 YIKILDI — SİNYAL KOPUK'})</div>
    <div class="item-row" style="border-color:${selOnline ? selected.color : '#ff5e57'}">
      <div class="info">
        <b style="color:${selOnline ? selected.color : '#ff6b6b'}">${selected.name} · ${selected.regionName}</b>
        <small>Durum: <b>${selOnline ? `Aktif (HP ${Math.round(selected.hp)}/${selected.maxHp})` : 'Yıkıldı — Bölge İletişimi Kopuk!'}</b> · Kapsama: <b>${selected.range}m</b></small>
        <small style="color:var(--muted)">${selected.desc}</small>
      </div>
    </div>
    <div class="btn-grid">
      ${(!selOnline || selected.hp < selected.maxHp)
        ? `<button class="m-btn gold" id="sn-repair" ${canRep ? '' : 'disabled style="opacity:.45"'}>🔧 Kuleyi Onar (${formatStones(repCost.stones)} + ${repCost.herbs} Ot)</button>`
        : `<button class="m-btn jade" disabled style="opacity:.75">✅ Kule Tam Güçte</button>`}
      <button class="m-btn sky" id="sn-tp">🧭 Kuleye Git</button>
      ${selOnline ? `<button class="m-btn danger" id="sn-sabotage">💥 Kuleyi Yık (Kesinti Testi)</button>` : ''}
    </div>

    <div class="sec-title">🌍 Kıtalararası İletişim Kuleleri (${onlineCount}/${towers.length} Aktif)</div>
    <div class="list-box">
      ${towers.map(t => {
        const on = t.status === 'online';
        const isSel = t.id === selected.id;
        return `<div class="item-row" style="border-color:${isSel ? 'var(--gold)' : on ? 'rgba(86,227,194,0.35)' : 'rgba(255,94,87,0.6)'}">
          <div class="info">
            <b style="color:${on ? t.color : '#ff6b6b'}">${on ? '🟢' : '🔴'} ${t.name}</b>
            <small>${t.regionName} · ${on ? `Çevrimiçi (${Math.round(t.hp)}/${t.maxHp} HP)` : 'SİNYAL KOPUK · Onarım Bekliyor!'}</small>
          </div>
          <div class="row-actions">
            <button class="m-btn ${isSel ? 'gold' : ''}" data-sntw="${t.id}">${isSel ? 'Seçili' : 'İncele'}</button>
          </div>
        </div>`;
      }).join('')}
    </div>

    <div class="sec-title">📦 Bölgesel Köy Üretim Raporu (Yeşim Ağı Verisi)</div>
    <div class="list-box">
      ${sampleRegions.map(rg => {
        const tw = towers.find(t => t.regionId === rg.id);
        const on = !tw || tw.status === 'online';
        const st = (state.settlements || []).find(s => s.cont === rg.id && s.type === 'village') || (state.settlements || []).find(s => s.cont === rg.id);
        const g = (st && st.goods) || { grain: 10, livestock: 8, ore: 6, clothes: 5 };
        return `<div class="item-row" style="border-color:${on ? 'rgba(246,196,69,0.28)' : 'rgba(255,94,87,0.45)'}">
          <div class="info">
            <b style="color:${on ? '#ffe89c' : '#ff6b6b'}">${rg.name} ${st ? `(${st.name})` : ''}</b>
            <small>${on ? `🌾 Tahıl:${g.grain || 0} · 🐑 Hayvan:${g.livestock || 0} · ⛏️ Maden:${g.ore || 0} · 🧵 Giysi:${g.clothes || 0}` : '⚠️ BAĞLANTI YOK — Kule yıkıldığı için üretim ve piyasa verisi alınamıyor!'}</small>
          </div>
        </div>`;
      }).join('')}
    </div>`;

  const repBtn = document.getElementById('sn-repair');
  if (repBtn) {
    repBtn.onclick = () => {
      if (repairCommTower(selected.id)) {
        updateHUD();
        openSpiritNetModal(selected.id);
      }
    };
  }
  const tpBtn = document.getElementById('sn-tp');
  if (tpBtn) {
    tpBtn.textContent = (admin.freeTeleport || admin.godMode) ? '🌀 Kuleye Işınlan [Admin]' : '🧭 Kuleye Rota Çiz';
    tpBtn.onclick = () => {
      closeModal('party-overlay');
      if (admin.freeTeleport || admin.godMode) teleportToCommTower(selected.id);
      else setWaypoint(selected.x, selected.y, selected.name, selected.color || '#56e3c2');
      updateHUD();
    };
  }
  const sabBtn = document.getElementById('sn-sabotage');
  if (sabBtn) {
    sabBtn.onclick = () => {
      damageCommTower(selected.id, 99999, 'Sabotaj / Baskın');
      updateHUD();
      openSpiritNetModal(selected.id);
    };
  }
  body.querySelectorAll('[data-sntw]').forEach(b => {
    b.onclick = () => openSpiritNetModal(b.dataset.sntw);
  });

  openOverlay('party-overlay');
}

// ==================== ROMAN OLAYI SEÇİM PENCERESİ (ZAMANLANMIŞ KADER OLAYLARI) ====================
export function openStoryEventModal(ev) {
  if (!ev) return;
  const titleEl = document.getElementById('party-modal-title');
  const body = document.getElementById('party-body');
  if (!body) return;
  if (titleEl) titleEl.textContent = `📖 ${ev.chapter} · ${ev.dateLabel}`;

  body.innerHTML = `
    <div class="item-row" style="border-color:var(--gold);background:rgba(246,196,69,0.08)">
      <div class="info">
        <b style="color:var(--gold);font-size:13px">${ev.title}</b>
        <small style="color:var(--jade)">🎙️ ${ev.speaker}</small>
        <div style="margin-top:6px;font-size:11.5px;line-height:1.5;color:#e8f3ee">${ev.body}</div>
      </div>
    </div>
    <div class="sec-title">⚖️ Kader Seçimin (Gelecek Olayları ve İlişkileri Değiştirir!)</div>
    <div class="list-box">
      ${(ev.choices || []).map(ch => `
        <div class="item-row" style="border-color:rgba(86,227,194,0.45);cursor:pointer">
          <div class="info">
            <b style="color:#ffe89c">${ch.label}</b>
            <small style="color:#c4dcd3">${ch.desc}</small>
          </div>
          <div class="row-actions">
            <button class="m-btn gold" data-stchoice="${ch.id}">Seç</button>
          </div>
        </div>`).join('')}
    </div>`;

  body.querySelectorAll('[data-stchoice]').forEach(b => {
    b.onclick = () => {
      const outcome = resolveStoryChoice(ev.id, b.dataset.stchoice);
      closeModal('party-overlay');
      if (outcome) {
        addLog(outcome);
        addChronicle(`${ev.title} — ${outcome}`);
        showBanner(`📖 ${ev.chapter}`, outcome, '#ffe27a');
      }
      sfx('break', state.player.realm || 0);
      updateHUD();
    };
  });

  openOverlay('party-overlay');
}

// ==================== ROMAN & KADER GÜNLÜĞÜ (ÖNCEKİ HAYAT HATIRALARI) ====================
export function openStoryChronicleModal() {
  const s = ensureSocialState();
  const moral = getMoralityTitle();
  const today = getAbsoluteDay();
  const partners = getActivePartners();

  const titleEl = document.getElementById('party-modal-title');
  const body = document.getElementById('party-body');
  if (!body) return;
  if (titleEl) titleEl.textContent = `📖 Roman & Kader Günlüğü · ${formatCalendarDate(today)}`;

  const vowLabels = { revenge: '⚔️ Kanlı İntikam Yolu', redemption: '🛡️ Pişmanlıkları Telafi Yolu', conspiracy: '🕵️ Büyük Komplo Avcısı' };

  body.innerHTML = `
    <div class="item-row" style="border-color:${moral.color};background:rgba(246,196,69,0.06)">
      <div class="info">
        <b style="color:${moral.color}">${moral.label} · ${vowLabels[s.vow] || 'Yemin Bekleniyor'}</b>
        <small>Karma: <b>${s.karma}</b> · Şöhret: <b>${s.fame}</b> · Kötü Şöhret: <b>${s.infamy}</b> · Kelle Ödülü: <b style="color:${s.bounty > 0 ? '#ff5e57' : '#56e3c2'}">${formatStones(s.bounty)}</b></small>
        <small style="color:var(--jade)">Telafi Edilen Pişmanlık: <b>${s.regretsResolved.length}</b> · Gönül/Evlilik Bağı: <b>${partners.length}</b></small>
      </div>
    </div>
    ${state.waypoint ? `
      <div class="item-row" style="border-color:#7ef9ff">
        <div class="info"><b style="color:#7ef9ff">🧭 Aktif Rota: ${state.waypoint.name}</b><small>Mesafe: ${Math.round(Math.hypot(state.waypoint.x - state.player.x, state.waypoint.y - state.player.y))}m</small></div>
        <div class="row-actions"><button class="m-btn danger" id="st-clr-way">Rotayı Sil</button></div>
      </div>` : ''}
    ${s.regretsResolved.length ? `
      <div class="sec-title">✨ Bu Hayatta Değiştirdiğin Kaderler</div>
      <div class="list-box">
        ${s.regretsResolved.map(r => `<div class="item-row" style="border-color:rgba(86,227,194,0.4)"><div class="info"><b style="color:#56e3c2">✅ ${r}</b></div></div>`).join('')}
      </div>` : ''}
    <div class="sec-title">🔮 Önceki Hayat Hatıraları — Yaklaşan Kader Tarihleri</div>
    <div class="list-box">
      ${NOVEL_EVENTS.map(ev => {
        const done = s.triggeredEvents.includes(ev.id);
        const daysLeft = ev.triggerDay - today;
        return `<div class="item-row" style="border-color:${done ? 'rgba(86,227,194,0.35)' : daysLeft <= 5 ? 'rgba(255,190,75,0.65)' : 'rgba(140,165,180,0.28)'}">
          <div class="info">
            <b style="color:${done ? '#56e3c2' : '#ffe27a'}">${done ? '✅' : '⏳'} ${ev.dateLabel} — ${ev.title}</b>
            <small>${ev.memoryHint} ${done ? '(Yaşandı)' : daysLeft <= 0 ? '(Bugün tetikleniyor!)' : `(${daysLeft} gün kaldı)`}</small>
          </div>
        </div>`;
      }).join('')}
    </div>`;

  const clrBtn = document.getElementById('st-clr-way');
  if (clrBtn) clrBtn.onclick = () => { clearWaypoint(); openStoryChronicleModal(); };

  openOverlay('party-overlay');
}

// ==================== ENTRİKA, SUÇ, KELLE ÖDÜLÜ & TARİKAT REKABETİ ====================
export function openIntrigueModal(feedback = '') {
  const s = ensureSocialState();
  const p = state.player;
  const moral = getMoralityTitle();
  const titleEl = document.getElementById('party-modal-title');
  const body = document.getElementById('party-body');
  if (!body) return;
  if (titleEl) titleEl.textContent = '🕵️ Entrika, Hukuk & Tarikat Rekabeti';

  const payBounty = Math.round((s.bounty || 0) * 1.25);

  body.innerHTML = `
    <div class="item-row" style="border-color:${s.bounty > 0 ? '#ff5e57' : moral.color};background:${s.bounty > 0 ? 'rgba(255,71,87,0.1)' : 'rgba(86,227,194,0.06)'}">
      <div class="info">
        <b style="color:${s.bounty > 0 ? '#ff6b6b' : moral.color}">${moral.label} · Kelle Ödülü: ${formatStones(s.bounty || 0)}</b>
        <small>Cinayet: <b>${s.murderCount || 0}</b> · Hırsızlık: <b>${s.theftCount || 0}</b> · Aldatma: <b>${s.cheatingCount || 0}</b> · Kan Davası: <b>${(s.bloodFeuds || []).length}</b></small>
        <small style="color:var(--muted)">Masum köylü, muhafız veya klan üyesi öldürmek kelle ödülü, muhafız saldırısı ve İnfaz Birliği pususu doğurur!</small>
      </div>
    </div>
    ${feedback ? `<div class="item-row" style="border-color:var(--gold);background:rgba(246,196,69,0.08)"><div class="info"><b style="color:var(--gold)">${feedback}</b></div></div>` : ''}
    <div class="sec-title">⚖️ Hukuk &amp; Karanlık Entrika Eylemleri</div>
    <div class="list-box">
      <div class="item-row" style="border-color:${s.bounty > 0 ? '#ffe27a' : 'var(--border)'}">
        <div class="info">
          <b>⚖️ Kefaret Öde &amp; Kelle Ödülünü Temizle</b>
          <small>${s.bounty > 0 ? `Aracılara ${formatStones(payBounty)} ödeyerek yakalama emrini ve muhafız alarmını kaldır.` : 'Şu an aktif kelle ödülün yok.'}</small>
        </div>
        <div class="row-actions">
          <button class="m-btn gold" data-intact="clear_bounty" ${s.bounty <= 0 ? 'disabled style="opacity:.45"' : ''}>Öde</button>
        </div>
      </div>
      <div class="item-row" style="border-color:#ff9f43">
        <div class="info">
          <b style="color:#ff9f43">🕵️ Yeşim Ağına Sahte Belge Sızdır (Tarikat Savaşı Çıkar)</b>
          <small>65D Taş · Bölge iletişim kulesi aktif olmalıdır. İki rakip tarikatı birbirine düşürür ve güçlerini kırar!</small>
        </div>
        <div class="row-actions">
          <button class="m-btn danger" data-intact="spark_war" ${(p.stones < 65 && !admin.godMode) ? 'disabled style="opacity:.45"' : ''}>Uygula (65D)</button>
        </div>
      </div>
      <div class="item-row" style="border-color:#ff5e57">
        <div class="info">
          <b style="color:#ff7878">🧤 Rakip Tarikat Dış Hazinesini Soy (Yüksek Risk!)</b>
          <small>25D Rüşvet · Başarırsan 110–200D + 3 Ot! Yakalanırsan +90D Kelle Ödülü ve anında Suikastçı Pususu!</small>
        </div>
        <div class="row-actions">
          <button class="m-btn danger" data-intact="vault_heist" ${(p.stones < 25 && !admin.godMode) ? 'disabled style="opacity:.45"' : ''}>Soygun (25D)</button>
        </div>
      </div>
      <div class="item-row" style="border-color:#56e3c2">
        <div class="info">
          <b style="color:#56e3c2">👁 Gölge Casus Ağı Kur</b>
          <small>50D Taş · Kızıl Ocak ve Gök Gözcüleri yazışmalarını dinler; gelecek roman bölümlerinde gizli kanıt avantajı açar.</small>
        </div>
        <div class="row-actions">
          <button class="m-btn jade" data-intact="hire_spy" ${(s.storyFlags.spyNetwork || (p.stones < 50 && !admin.godMode)) ? 'disabled style="opacity:.45"' : ''}>${s.storyFlags.spyNetwork ? '✓ Aktif' : 'Kur (50D)'}</button>
        </div>
      </div>
    </div>`;

  body.querySelectorAll('[data-intact]').forEach(b => {
    b.onclick = () => {
      const res = performIntrigueAction(b.dataset.intact);
      updateHUD();
      if (res.msg && res.msg.includes('TUZAK')) {
        closeModal('party-overlay');
        addLog(res.msg);
        showBanner('🚨 SOYGUN TUZAĞI!', res.msg, '#ff4757');
      } else {
        openIntrigueModal(res.msg);
      }
    };
  });

  openOverlay('party-overlay');
}







