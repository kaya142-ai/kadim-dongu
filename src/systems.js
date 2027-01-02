import { ensureAudio, sfx } from './audio.js';
import {
  ICE_WALL_INNER,
  ICE_WALL_OUTER,
  BARRIER_RADIUS,
  VOID_LIMIT_R,
  START_X,
  START_Y,
  TIER_ROMAN,
  SEASONS,
  data,
  meta,
  admin,
  state,
  saveMeta,
  saveRun,
  maxHpFor,
  maxQiFor,
  maxMpFor,
  defFor,
  organicHpForLevel,
  organicAtkForLevel,
  organicDefForLevel,
  atkFor,
  qiRateMultiplier,
  getGlobalLevel,
  getTechniqueById,
  getCurrentWorld,
  getEquippedWeapon,
  getActivePet,
  getActiveMount,
  formatNum,
  formatStones,
  CONSPIRACY_CLUES
} from './state.js';

export function unlockNextConspiracyClue(sourceLabel = 'Mülteci') {
  if (!meta.conspiracyClues) meta.conspiracyClues = [];
  const next = CONSPIRACY_CLUES.find(c => !meta.conspiracyClues.includes(c.id));
  if (!next) return null;
  meta.conspiracyClues.push(next.id);
  saveMeta();
  addChronicle(`🕵️ KOMPLO İPUCU (${sourceLabel}): ${next.title} — ${next.text}`);
  showBanner(`🕵️ GİZEM AÇILDI: ${next.title}`, next.text, '#7ef9ff');
  return next;
}
import { isOverWater, isOnLand, spawnBeast, spawnFactionUnit, getContinentAt, startRuinChallenge } from './world.js';
import { tickDisciples, tickMacroWorldAI, updateLivingParties, tickAutonomousNpcGrowth } from './living_world.js';
import { getSunlightAt } from './astronomy.js';
import {
  updateFormations,
  updateCommTowers,
  updateVillageWorks,
  getCommCoverage,
  broadcastSpiritNews
} from './formations_net.js';
import {
  updateStorySocial,
  handlePlayerMurderCrime,
  setWaypoint
} from './story_social.js';

// ==================== SITUATIONAL-AWARE SMART NPC HELPERS ====================
function sayNpc(e, text, dur = 4.2, force = false) {
  if (!e || !text) return;
  if (!force && (e.speechT || 0) > 0.6) return;
  e.speech = text;
  e.speechT = dur;
  e.speechMax = dur;
}

function broadcastNpcAlert(sender, threat, callText) {
  if (!sender || !threat) return;
  sayNpc(sender, callText, 3.8, true);
  for (const ally of state.entities || []) {
    if (ally === sender || ally.hp <= 0 || ally.isCivilian || ally.kind === 'beast' || ally.kind === 'boss') continue;
    const sameSide = ally.clan === sender.clan || (ally.isGuard && !sender.isInvader) || (ally.isBorderGuard && threat.isInvader) || (isAlliedUnit(ally) && !threat.isCompanion && !isAlliedUnit(threat));
    if (!sameSide) continue;
    if (Math.hypot(ally.x - sender.x, ally.y - sender.y) < 460) {
      ally.alertTargetId = threat.id;
      ally.alertTimer = 8.0;
      if (Math.random() < 0.45) sayNpc(ally, '⚔️ Geliyorum! Hattı tutun!', 3.2);
    }
  }
}

function pickSituationalNpcLine(e, p) {
  const pLv = p ? getGlobalLevel(p.realm, p.tier, p.level) : 1;
  // 0. Regional Spirit Relay Tower blackout awareness!
  const cov = getCommCoverage(e.x, e.y);
  if (!cov.online && Math.random() < 0.5) {
    return '📡 Ruhsal iletişim kulesi yıkıldı! Bölgede sinyal kopuk, haber alamıyoruz!';
  }
  // 1. Live invasion / outer-space ship / Ice Wall breach awareness!
  if ((state.invasionShips || []).length > 0) {
    if (e.isBorderGuard) return '🛡️ Dış uzay gemisi sınırda! Antik toplar ateşe hazır!';
    if (e.isRefugee) return '😱 Göklerdeki gemiler bizi takip ediyor!';
    return Math.random() < 0.5 ? '🛸 Yeşim Ağından uyarı geldi: Buz Duvarı dışında gemiler var!' : '💠 Antik Ruh Topları ateş açıyor, umarım duvar dayanır!';
  }
  if ((state.iceCracks || []).some(c => c.kind === 'siege')) {
    return e.isBorderGuard ? '⚔️ Kuşatma kırığı açıldı! Tüm muhafızlar ileri!' : '⚠️ Ruhsal ağdan duyduk: Buz Duvarı’nda kırık açılmış!';
  }
  // 2. Player wounded nearby -> genuine concern!
  if (p && p.hp < p.maxHp * 0.45 && Math.hypot(p.x - e.x, p.y - e.y) < 280 && !e.hostile) {
    return e.npcKey === 'aunt_su' ? '💚 Yaralısın! Yaklaş, seni hemen iyileştireyim!' : '⚠️ Ağır yaralısın! Şifa dizisine gir ya da iksir iç!';
  }
  // 3. Player strong realm / fame reaction!
  if (p && pLv >= 16 && Math.hypot(p.x - e.x, p.y - e.y) < 220 && Math.random() < 0.45) {
    return e.isGuard ? '🫡 Usta yetiştirici, bu bölge sizin varlığınızla güvende!' : '🙇 Usta, auranız etrafı titretiyor!';
  }
  // 4. Real weather & day/night awareness (never say "nice weather" during rain or night!)
  const sun = getSunlightAt(e.x, e.y);
  let wMode = state.weather || 'auto';
  if (wMode === 'auto') {
    const cont = getContinentAt(e.x, e.y);
    if (cont && (cont.id === 'pole' || cont.id === 'south_frost')) wMode = 'snow';
    else if (cont && cont.id === 'shadow_marsh') wMode = 'mist';
    else if (state.calendar && state.calendar.seasonIdx === 2 && (state.calendar.day % 5 === 0)) wMode = 'rain';
    else wMode = 'clear';
  }
  if (wMode === 'rain') return '🌧️ Yağmur bastırdı, çatı altına sığınmalı…';
  if (wMode === 'snow') return '❄️ Ayaz keskinleşti, buz rüzgârı sert esiyor!';
  if (wMode === 'mist') return '🌫️ Sis çöktü, gözümüzü dört açmalıyız…';
  if (sun.light < 0.48) return '🌙 Gece çöktü, koruma formasyonları yanıyor, dikkatli olalım…';
  // 5. Fallback to NPC's own personality chatter
  const lines = e.chatter || e.dialogues || ['Buralar şimdilik sakin, dikkatli olalım.'];
  return lines[Math.floor(Math.random() * lines.length)];
}

let uiHooks = {
  updateHUD: () => {},
  openTrade: () => {},
  renderBag: () => {},
  openRegressionModal: () => {},
  openWorldTab: () => {},
  openNpcModal: () => {}
};

export function registerUIHooks(hooks) {
  uiHooks = { ...uiHooks, ...hooks };
}

export function addLog(msg) {
  state.logs.unshift({ msg, t: 7 });
  if (state.logs.length > 3) state.logs.pop();
  const box = document.getElementById('log-box');
  if (box) box.innerHTML = state.logs.map(l => `<div class="log-line">${l.msg}</div>`).join('');
}

export function addChronicle(msg, regionId = null) {
  const c = state.calendar;
  state.chronicle.unshift(`Y${c.year} ${SEASONS[c.seasonIdx]} G${c.day} — ${msg}`);
  if (state.chronicle.length > 18) state.chronicle.pop();
  const reg = regionId || (getContinentAt(state.player?.x || START_X, state.player?.y || START_Y)?.id) || 'jade_valley';
  broadcastSpiritNews(msg, { regionId: reg, category: /⚠️|🛸|🔥|☠️|🚨/.test(msg) ? 'uyari' : 'haber' });
}

export function showBanner(title, sub = '', color = '#f6c445') {
  const b = document.getElementById('banner');
  if (!b) return;
  b.style.borderColor = color;
  b.style.color = color;
  b.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
  b.classList.add('show');
  state.bannerTimer = 2.4;
}

export function floatText(x, y, text, color = '#fff', big = false) {
  state.floatingTexts.push({
    x,
    y,
    text,
    color,
    vy: big ? -48 : -34,
    life: big ? 1.3 : 0.85,
    maxLife: big ? 1.3 : 0.85,
    big
  });
}

export function spawnBurst(x, y, color, count = 12, speed = 80, life = 0.5, size = 3) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.3 + Math.random() * 0.9) * speed;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 12,
      color,
      life: life * (0.6 + Math.random() * 0.7),
      maxLife: life * 1.3,
      size: size + (Math.random() < 0.35 ? 1 : 0)
    });
  }
}

export function spawnLightning(x, y, color = '#fff6b8', fromX = null, fromY = null) {
  const pts = [];
  let cx = fromX !== null ? fromX : x + (Math.random() - 0.5) * 40;
  let cy = fromY !== null ? fromY : y - 220;
  pts.push({ x: cx, y: cy });
  const steps = 7;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    cx = (fromX !== null ? fromX : x) + (x - (fromX !== null ? fromX : x)) * t + (Math.random() - 0.5) * 26;
    cy = (fromY !== null ? fromY : y - 220) + (y - (fromY !== null ? fromY : y - 220)) * t + (Math.random() - 0.5) * 14;
    pts.push({ x: cx, y: cy });
  }
  pts.push({ x, y });
  state.lightnings.push({ pts, color, life: 0.34, maxLife: 0.34 });
  if (fromX === null) {
    state.camera.shake = Math.max(state.camera.shake, 10);
    state.camera.flash = 0.28;
    state.camera.flashColor = color;
  }
  spawnBurst(x, y, color, 16, 125, 0.48, 3);
  sfx('thunder', state.player.realm);
}

export function triggerEarthFissure(x, y, ang, length = 150, color = '#f6c445') {
  const segs = [];
  const steps = Math.max(5, Math.floor(length / 22));
  let px = x;
  let py = y;
  segs.push({ x: px, y: py });
  for (let i = 1; i <= steps; i++) {
    const jitter = (Math.random() - 0.5) * 14;
    px = x + Math.cos(ang) * (length * (i / steps)) - Math.sin(ang) * jitter;
    py = y + Math.sin(ang) * (length * (i / steps)) + Math.cos(ang) * jitter;
    segs.push({ x: px, y: py });
    spawnBurst(px, py, '#91816e', 3, 75, 0.4, 3);
    spawnBurst(px, py, color, 2, 55, 0.45, 2);
  }
  state.fissures.push({ segs, color, life: 4.5, maxLife: 4.5 });
  state.camera.shake = Math.max(state.camera.shake, 9);
  sfx('thunder', state.player.realm);
}

export function triggerSeaSplit(x, y, ang, length = 140) {
  const x2 = x + Math.cos(ang) * length;
  const y2 = y + Math.sin(ang) * length;
  state.seaSplits.push({
    x1: x,
    y1: y,
    x2,
    y2,
    width: 26 + Math.min(28, state.player.realm * 3),
    life: 5.5,
    maxLife: 5.5
  });
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    spawnBurst(x + (x2 - x) * t, y + (y2 - y) * t, '#c8fbff', 6, 110, 0.55, 3);
  }
  state.camera.shake = Math.max(state.camera.shake, 8);
  floatText(x + Math.cos(ang) * (length * 0.5), y + Math.sin(ang) * (length * 0.5) - 18, '🌊 DENİZ YARILDI!', '#9ef7ff', true);
  if (state.sunkenTreasures.length < 4) {
    state.sunkenTreasures.push({
      id: Math.random().toString(36).slice(2),
      x: x + Math.cos(ang) * (length * 0.55),
      y: y + Math.sin(ang) * (length * 0.55),
      stones: Math.round((25 + state.player.realm * 30) * (getCurrentWorld().qiMult || 1)),
      insight: 12 + state.player.realm * 8,
      life: 16
    });
  }
}

export function gainQi(amount, show = false) {
  if (amount <= 0) return;
  const p = state.player;
  const cont = getContinentAt(p.x, p.y);
  const contMult = cont ? (cont.qiMult || 1) : 1;
  const final = amount * qiRateMultiplier() * contMult;
  p.qi = Math.min(p.maxQi * 1.25, p.qi + final);
  if (show) floatText(p.x, p.y - 26, `+${Math.round(final)} Qi`, '#56e3c2');
}

export function setRealmStage(realm, tier = 0, level = 1, fx = true) {
  const p = state.player;
  p.realm = Math.max(0, Math.min(data.realms.length - 1, realm));
  p.tier = Math.max(0, Math.min(3, tier));
  p.level = Math.max(1, Math.min(9, level));
  p.maxHp = maxHpFor(p.realm, p.tier, p.level);
  p.hp = p.maxHp;
  p.maxMp = maxMpFor(p.realm, p.tier, p.level);
  p.mp = p.maxMp;
  p.maxQi = maxQiFor(p.realm, p.tier, p.level);
  p.qi = 0;
  p.maxAge = Math.max(p.maxAge, data.realms[p.realm].lifespan + meta.perks.long_life * 15);
  if (p.realm > p.lifeMaxRealm) p.lifeMaxRealm = p.realm;

  const isNewBest =
    p.realm > meta.bestRealm ||
    (p.realm === meta.bestRealm && p.tier > meta.bestTier) ||
    (p.realm === meta.bestRealm && p.tier === meta.bestTier && p.level > meta.bestLevel);
  if (isNewBest) {
    meta.bestRealm = p.realm;
    meta.bestTier = p.tier;
    meta.bestLevel = p.level;
    saveMeta();
  }

  if (fx) {
    const r = data.realms[p.realm];
    const gLv = getGlobalLevel(p.realm, p.tier, p.level);
    const isMajor = p.tier === 0 && p.level === 1 && p.realm > 0;
    if (isMajor || p.level === 1) {
      spawnLightning(p.x, p.y, r.aura);
      state.slashes.push({ x: p.x, y: p.y, angle: 0, radius: 50 + p.realm * 14, color: r.aura, life: 0.42, maxLife: 0.42, ring: true });
      state.hitstop = 0.06;
      sfx('break', p.realm);
      showBanner(`Sv.${gLv} · ${r.name} (${TIER_ROMAN[p.tier]}-${p.level})`, `Saldırı: ${atkFor()} · Ömür: ${p.maxAge >= 999999 ? 'Sonsuz' : p.maxAge + ' yıl'}`, r.aura);
      addLog(`⚡ Sv.${gLv} · ${r.name}`);
    } else {
      spawnBurst(p.x, p.y, r.aura, 18, 120, 0.55, 3);
      sfx('qi', p.realm);
      floatText(p.x, p.y - 34, `Sv.${gLv}!`, r.aura, true);
    }
  }
  uiHooks.updateHUD();
}

export function setRealm(realm, tier = 0, fx = true) {
  setRealmStage(realm, tier, 1, fx);
}

export function addSectContrib(amount) {
  if (!meta.sect || !meta.sect.id) return;
  meta.sect.contrib = (meta.sect.contrib || 0) + amount;
  const ranks = (data.story && data.story.sectRanks) || [];
  for (let i = ranks.length - 1; i >= 0; i--) {
    if (meta.sect.contrib >= ranks[i].minContrib) {
      if (i > (meta.sect.rank || 0)) {
        meta.sect.rank = i;
        showBanner('⛩️ TARİKAT RÜTBESİ YÜKSELDİ!', `${meta.sect.name} · ${ranks[i].name}`, '#f6c445');
        addLog(`⛩️ Yeni rütben: ${ranks[i].name}!`);
      }
      break;
    }
  }
  saveMeta();
}

export function startTribulation(nextRealm) {
  const p = state.player;
  const nr = data.realms[nextRealm] || data.realms[0];
  state.tribulation = {
    active: true,
    targetRealm: nextRealm,
    strikesLeft: 3,
    warnX: p.x,
    warnY: p.y,
    warnTimer: 0.95,
    color: nr.aura || '#ffe27a'
  };
  showBanner('⚡ GÖK SINAVI BAŞLADI!', `A${nr.num} ${nr.name} için 3 yıldırım dalgasından kaçın!`, '#ffe27a');
  addLog('⚡ Gök Sınavı başladı! Kırmızı halkalardan ATIL/ZIPLA ile kaçın!');
}

export function tryBreakthrough(force = false) {
  const p = state.player;
  if (!force && !admin.infQi && p.qi < p.maxQi) {
    floatText(p.x, p.y - 28, p.level === 9 ? 'Darboğaz: Qi Doldur!' : 'Yetersiz Qi!', '#ff8585');
    return;
  }
  if (state.tribulation && state.tribulation.active) {
    floatText(p.x, p.y - 28, '⚡ Gök Sınavı sürüyor!', '#ffe27a');
    return;
  }
  let nr = p.realm;
  let nt = p.tier;
  let nl = p.level + 1;
  let major = false;
  let tierUp = false;

  if (nl > 9) {
    nl = 1;
    nt++;
    tierUp = true;
    if (nt > 3) {
      if (nr >= data.realms.length - 1) {
        p.qi = 0;
        meta.insight += 150;
        p.lifeEarnedInsight += 150;
        saveMeta();
        spawnLightning(p.x, p.y, '#ffffff');
        showBanner('DAO ZİRVESİ (Sv.468)!', 'Ölümsüzlüğün zirvesine ulaştın!', '#ffffff');
        uiHooks.updateHUD();
        return;
      }
      nr++;
      nt = 0;
      major = true;
    }
  }

  if (major && !force && !admin.godMode) {
    startTribulation(nr);
    return;
  }

  const insightGain = major ? (nr * 28 + 18) : tierUp ? (nr * 8 + 6) : Math.max(1, nr + 1);
  meta.insight += insightGain;
  p.lifeEarnedInsight += insightGain;
  saveMeta();
  setRealmStage(nr, nt, nl, true);

  if (major) {
    setTimeout(() => spawnLightning(p.x - 28, p.y + 8, data.realms[p.realm].aura), 150);
    setTimeout(() => spawnLightning(p.x + 28, p.y - 6, '#fff'), 300);
    for (const e of state.entities) {
      if (e.kind === 'merchant' || isAlliedUnit(e) || e.isCivilian || !e.hostile) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < 180) {
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(a) * 52;
        e.y += Math.sin(a) * 52;
        e.hp -= atkFor() * 1.5;
        e.hurt = 0.25;
      }
    }
  }
  // Nearby friendly NPCs notice and react to the player's breakthrough!
  for (const witness of state.entities) {
    if (witness.hp <= 0 || witness.hostile || witness.kind === 'beast' || witness.kind === 'boss') continue;
    if (Math.hypot(witness.x - p.x, witness.y - p.y) < 320) {
      witness.facing = p.x >= witness.x ? 1 : -1;
      if (Math.random() < 0.7) {
        sayNpc(witness, major ? '🌟 İnanılmaz! Yeni aleme geçtin!' : '✨ Tebrikler! Auran gözle görülür biçimde güçlendi!', 4.0, true);
      }
    }
  }
  floatText(p.x, p.y - 46, `✨ Ruhsal Enerji Arttı!`, '#8ee8ff', major || tierUp);
}

export function triggerRegression(reason = 'Zaman Döngüsü') {
  if (state.pendingRegress) return;
  const p = state.player;
  state.pendingRegress = true;
  p.meditating = false;
  p.charging = false;
  state.regressAnim = 1.0;
  state.camera.flash = 0.48;
  state.camera.flashColor = '#7de8ff';
  sfx('regress', p.realm);
  const bonus = Math.round(p.lifeYears * 0.45 + p.lifeMaxRealm * 16 + p.tier * 4);
  meta.insight += bonus;
  p.lifeEarnedInsight += bonus;
  saveMeta();
  addLog(`↺ Regresyon (${reason}) — Geçmişe dönülüyor…`);
  setTimeout(() => {
    uiHooks.openRegressionModal(reason);
    uiHooks.updateHUD();
  }, 340);
}

// ==================== ALLIES, SMART AUTO-AIM & COMBAT ====================
export function isAlliedUnit(e) {
  if (!e || e.isRival || e.hostile || e.sparring) return false;
  if (e.kind === 'caravan' || e.kind === 'merchant') return true;
  if (e.isCompanion || e.isBorderGuard) return true;
  return !!(meta.sect && meta.sect.id && e.clan === meta.sect.id);
}

export function findBestTarget(maxRange = 320) {
  const p = state.player;
  // Respect explicit player click-target if alive and in generous range
  if (state.manualTargetId) {
    const mt = state.entities.find(e => e.id === state.manualTargetId && e.hp > 0 && e.kind !== 'merchant' && !isAlliedUnit(e));
    if (mt && Math.hypot(mt.x - p.x, mt.y - p.y) <= maxRange + 150) return mt;
    state.manualTargetId = null;
  }
  let best = null;
  let bestScore = Infinity;
  for (const e of state.entities) {
    if (e.kind === 'merchant' || e.hp <= 0 || isAlliedUnit(e)) continue;
    // Never auto-lock onto neutral sect disciples or soldiers unless hostile or clan war is on
    const isAggroTarget = e.kind === 'beast' || e.kind === 'boss' || e.kind === 'dummy' || e.isRival || e.hostile || admin.clanWar;
    if (!isAggroTarget) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d > maxRange + (e.radius || 14)) continue;
    const prio = e.kind === 'boss' ? -25 : e.isRival ? -15 : 0;
    const score = d + prio;
    if (score < bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return best;
}

function aimAtTarget(maxRange = 320) {
  const p = state.player;
  const target = findBestTarget(maxRange);
  state.targetId = target ? target.id : null;
  if (target) {
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    p.dirX = dx / d;
    p.dirY = dy / d;
    if (Math.abs(dx) > 2) p.facing = dx >= 0 ? 1 : -1;
    return { ang: Math.atan2(dy, dx), target };
  }
  return { ang: Math.atan2(p.dirY || 0, p.dirX || p.facing), target: null };
}

export function gainMp(amount) {
  const p = state.player;
  if (!p.maxMp) p.maxMp = maxMpFor(p.realm, p.tier, p.level);
  p.mp = Math.min(p.maxMp, (p.mp || 0) + amount);
}

export function spendMp(cost) {
  const p = state.player;
  if (admin.infQi || cost <= 0) return true;
  if (!p.maxMp) p.maxMp = maxMpFor(p.realm, p.tier, p.level);
  if ((p.mp || 0) < cost) {
    floatText(p.x, p.y - p.z - 34, `⚡ Enerji Yetersiz! (${Math.ceil(cost)} MP)`, '#5cc8ff', true);
    return false;
  }
  p.mp = Math.max(0, p.mp - cost);
  return true;
}

export function registerComboHit(nextHint = '') {
  const p = state.player;
  p.comboCount = (p.comboCount || 0) + 1;
  p.comboDecay = 3.4;
  const c = p.comboCount;
  p.comboRank = c >= 30 ? 'DAO' : c >= 20 ? 'S' : c >= 13 ? 'A' : c >= 8 ? 'B' : c >= 4 ? 'C' : 'D';
  if (nextHint) p.comboHint = nextHint;
}

export function doParry() {
  const p = state.player;
  if (p.parryCd > 0) return;
  ensureAudio();
  p.meditating = false;
  p.parryTimer = 0.42;
  p.parryCd = 0.68;
  spawnBurst(p.x, p.y - 8, '#ffe26a', 8, 65, 0.25, 2);
  floatText(p.x, p.y - p.z - 30, '🛡️ SAVUNMA!', '#ffe26a');
  sfx('qi', p.realm);
}

export function applyPlayerDamageToEntity(e, rawDmg, opts = {}) {
  const p = state.player;
  if (!e || e.kind === 'merchant' || e.hp <= 0 || isAlliedUnit(e)) return 0;
  const { color = '#ff9898', crit = false, push = 0, armorPierce = 0, suffix = '', chain = false, lifesteal = false, nextHint = '' } = opts;
  e.lastHitByPlayer = true;
  if ((e.kind === 'clan' || e.kind === 'soldier') && !e.isCivilian && !e.isRefugee) e.hostile = true;

  if (admin.oneHit) {
    const dmg = 9999999;
    e.hp -= dmg;
    e.hurt = 0.24;
    registerComboHit(nextHint);
    spawnBurst(e.x, e.y, '#ffe26a', 14, 105, 0.38, 3);
    floatText(e.x, e.y - 24, `${dmg}!`, '#ffe26a', true);
    return dmg;
  }

  // Organic defense formula (NO artificial realm suppression!)
  const eDef = e.def != null ? e.def : organicDefForLevel(getGlobalLevel(e.realm || 0, e.tier || 0, e.level || 1));
  const effDef = eDef * (1 - Math.min(0.75, armorPierce));
  const mitigation = 100 / (100 + effDef);
  const comboRankBonus = p.comboCount >= 20 ? 1.25 : p.comboCount >= 10 ? 1.15 : p.comboCount >= 4 ? 1.07 : 1.0;
  const stunBonus = (e.stun > 0) ? 1.35 : 1.0;
  const finalDmg = Math.max(1, Math.round(rawDmg * mitigation * comboRankBonus * stunBonus));
  if (e.kind === 'dummy') {
    e.hp = e.maxHp;
    e.dummyLast = finalDmg;
    e.dummyTotal = (e.dummyTotal || 0) + finalDmg;
    if (!e.dummyHits) e.dummyHits = [];
    e.dummyHits.push({ t: state.gameTime, dmg: finalDmg });
    if (e.dummyHits.length > 40) e.dummyHits.shift();
  } else if (e.sparring) {
    e.hp = Math.max(1, e.hp - finalDmg);
    if (e.hp <= e.maxHp * 0.25) {
      e.sparring = false;
      e.hostile = false;
      e.hp = e.maxHp;
      p.hp = p.maxHp;
      const k = e.npcKey || e.id || e.name;
      if (!meta.npcAffinity) meta.npcAffinity = {};
      meta.npcAffinity[k] = Math.min(100, (Number(meta.npcAffinity[k]) || 0) + 12);
      meta.insight += 10;
      p.lifeEarnedInsight += 10;
      gainQi(45, true);
      saveMeta();
      sfx('break', p.realm);
      showBanner(`🥋 İDMAN ZAFERİ — ${e.name}`, '+45 Qi · +12 İlişki!', '#56e3c2');
      addLog(`🥋 ${e.name} ile idmanı kazandın! (+12 İlişki)`);
      uiHooks.updateHUD();
    }
  } else {
    e.hp -= finalDmg;
  }
  e.hurt = 0.22;
  registerComboHit(nextHint);

  if (lifesteal && p.hp < p.maxHp) {
    const heal = Math.max(1, Math.min(Math.round(p.maxHp * 0.14), Math.round(finalDmg * 0.18)));
    p.hp = Math.min(p.maxHp, p.hp + heal);
  }

  const kb = push > 0 ? push : (crit ? 14 : 7);
  if (kb > 0 && e.kind !== 'boss' && e.kind !== 'dummy') {
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d) * kb;
    e.y += (dy / d) * kb;
  }

  // Tactile ARPG hitstop & micro camera shake on crits / kills
  if (crit || e.hp <= 0) {
    state.hitstop = Math.max(state.hitstop || 0, e.hp <= 0 ? 0.04 : 0.028);
    state.camera.shake = Math.max(state.camera.shake || 0, e.hp <= 0 ? 7 : 4.5);
  } else {
    state.camera.shake = Math.max(state.camera.shake || 0, 2);
  }

  const txtColor = (e.stun > 0 || crit) ? '#ffe26a' : color;
  const label = crit ? `${finalDmg}!${suffix}` : `${finalDmg}${suffix}`;
  spawnBurst(e.x, e.y, txtColor, crit ? 14 : 8, 95, 0.35, 3);
  floatText(e.x, e.y - 22, label, txtColor, crit);

  // Chain lightning modifier: arc to up to 2 nearby enemies!
  if (chain) {
    let jumps = 0;
    for (const o of state.entities) {
      if (o === e || o.hp <= 0 || o.kind === 'merchant' || isAlliedUnit(o)) continue;
      if (Math.hypot(o.x - e.x, o.y - e.y) < 165) {
        spawnLightning(o.x, o.y, color, e.x, e.y);
        applyPlayerDamageToEntity(o, rawDmg * 0.55, { color, crit: false, suffix: '⚡' });
        jumps++;
        if (jumps >= 2) break;
      }
    }
  }
  return finalDmg;
}

// ==================== ACTIVE SPIRITUAL TECHNIQUES (HOTBAR T1/T2/T3) ====================
export function castTechnique(slotIdx) {
  const techId = meta.equippedSlots[slotIdx];
  const tech = getTechniqueById(techId);
  if (!tech) return;
  if (!admin.godMode && !meta.unlockedTechs.includes(tech.id)) {
    floatText(state.player.x, state.player.y - 38, '📖 Önce bu tekniği öğrenmelisin!', '#ff9f43');
    return;
  }
  const p = state.player;
  if ((state.techCds[tech.id] || 0) > 0) return;

  // Faz 6B: Spiritual Techniques consume Combat MP (tactical energy management!)
  const mpCost = Math.max(10, Math.round((tech.qiCost || 14) * (p.counterReady ? 0.5 : 1.0)));
  if (!spendMp(mpCost)) return;

  ensureAudio();
  p.meditating = false;
  const { ang, target } = aimAtTarget(360);
  const tLv = meta.techLevels[tech.id] || tech.level || 1;
  const lvScale = 1 + (tLv - 1) * 0.28;
  const techBldBonus = 1 + Math.max(0, ((meta.clanBuildings && meta.clanBuildings.tech) || 1) - 1) * 0.10;
  meta.techMastery = meta.techMastery || {};
  const mastery = admin.godMode ? 100 : Math.min(100, meta.techMastery[tech.id] == null ? 25 : meta.techMastery[tech.id]);
  const masteryMult = 0.50 + 0.65 * (mastery / 100);
  // Ruhsal enerji (Alem + Kademe + mevcut MP yoğunluğu) tekniğin gücünü doğrudan belirler
  const realmEnergy = 1 + p.realm * 0.16 + p.tier * 0.04;
  const mpDensity = 0.72 + 0.38 * Math.max(0, Math.min(1, p.maxMp > 0 ? p.mp / p.maxMp : 1));
  const energyMult = realmEnergy * mpDensity;
  if (!admin.godMode) {
    const pastBonus = (meta.pastTechs && meta.pastTechs[tech.id]) ? 2.2 : 1.0;
    const nextM = mastery + 2.5 * pastBonus;
    if (nextM >= 100 && tLv < 10) {
      meta.techLevels[tech.id] = tLv + 1;
      meta.techMastery[tech.id] = 15;
      floatText(p.x, p.y - 54, `✨ ${tech.name} Sv.${tLv + 1} oldu!`, '#ffe27a', true);
      addLog(`✨ ${tech.name} pratikle Sv.${tLv + 1} seviyesine ulaştı!`);
      saveMeta();
    } else {
      meta.techMastery[tech.id] = Math.min(100, nextM);
    }
  }
  const totalPower = (tech.power || 1.4) * lvScale * techBldBonus * masteryMult * energyMult;
  const dmg = Math.round(atkFor() * totalPower);
  const mods = tech.mods || [];
  const hasMulti = mods.includes('multi');
  const hasChain = mods.includes('chain');
  const hasPierce = mods.includes('pierce');

  // Element Chain Combo: chaining two different techniques within 2.8s!
  if (p.lastTechId && p.lastTechId !== tech.id && (state.gameTime - (p.lastTechTime || 0)) < 2.8) {
    gainMp(10);
    p.comboCount = (p.comboCount || 0) + 2;
    p.comboDecay = 3.6;
    p.comboHint = '🌩️ ELEMENT ZİNCİRİ! (+10 MP)';
    floatText(p.x, p.y - p.z - 52, '🌩️ ELEMENT ZİNCİRİ PATLAMASI!', '#ffe27a', true);
    if (target) {
      spawnLightning(target.x, target.y, '#ffe27a');
      applyPlayerDamageToEntity(target, atkFor() * 1.45, { color: '#ffe27a', crit: true, armorPierce: 0.35, suffix: '🌩️' });
    }
  } else {
    p.comboHint = '👉 Başka bir teknikle bağla → ELEMENT ZİNCİRİ!';
  }
  p.lastTechId = tech.id;
  p.lastTechTime = state.gameTime;
  const hasLifesteal = mods.includes('lifesteal');
  const col = tech.color || data.realms[p.realm].aura;

  state.techCds[tech.id] = Math.max(0.6, (tech.cd || 2.0) * Math.max(0.55, 1 - (tLv - 1) * 0.05));
  p.atkAnim = 0.28;
  floatText(p.x, p.y - p.z - 36, `${tech.ico} ${tech.name} (Sv.${tLv})`, col, true);

  if (tech.form === 'wave') {
    const count = hasMulti ? 2 + Math.min(4, Math.floor(p.realm / 2) + Math.floor(tLv / 2)) : 1;
    const spread = 0.18;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spread;
      spawnSwordWave(ang + offset, totalPower, true, col, {
        pierce: true,
        armorPierce: hasPierce ? 1.2 : 0,
        explodeLightning: hasChain,
        lifesteal: hasLifesteal,
        targetId: target ? target.id : null
      });
    }
    sfx('slash', p.realm);
  } else if (tech.form === 'lightning') {
    const targets = state.entities
      .filter(e => e.kind !== 'merchant' && e.hp > 0 && !isAlliedUnit(e) && (e.kind === 'beast' || e.kind === 'boss' || e.isRival || e.hostile || admin.clanWar) && Math.hypot(e.x - p.x, e.y - p.y) < 300 + p.realm * 35)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    const maxHits = (hasChain ? 3 : 1) + (hasMulti ? 2 : 0) + Math.min(4, Math.floor(p.realm / 2) + Math.floor(tLv / 2));
    if (targets.length === 0) {
      spawnLightning(p.x + Math.cos(ang) * 90, p.y + Math.sin(ang) * 90, col);
    } else {
      targets.slice(0, maxHits).forEach((t, idx) => {
        setTimeout(() => {
          if (t.hp <= 0) return;
          spawnLightning(t.x, t.y, col);
          applyPlayerDamageToEntity(t, dmg, { color: col, crit: true, suffix: '⚡', armorPierce: hasPierce ? 1.2 : 0, lifesteal: hasLifesteal });
        }, idx * 70);
      });
    }
  } else if (tech.form === 'fissure') {
    const len = 155 + p.realm * 22 + tLv * 18;
    const angles = hasMulti ? [ang - 0.28, ang, ang + 0.28] : [ang];
    for (const a of angles) {
      triggerEarthFissure(p.x + Math.cos(a) * 16, p.y + Math.sin(a) * 16, a, len, col);
      if (mods.includes('sea_split') || isOverWater(p.x + Math.cos(a) * 50, p.y + Math.sin(a) * 50)) {
        triggerSeaSplit(p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 14, a, len);
      }
    }
    for (const e of state.entities) {
      if (e.kind === 'merchant' || isAlliedUnit(e)) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) < len) {
        applyPlayerDamageToEntity(e, dmg, { color: col, crit: true, armorPierce: hasPierce ? 1.2 : 0, chain: hasChain, lifesteal: hasLifesteal });
      }
    }
  } else if (tech.form === 'burst') {
    const bolts = (hasMulti ? 10 : 6) + Math.min(10, p.realm + tLv);
    for (let i = 0; i < bolts; i++) {
      const a = (i / bolts) * Math.PI * 2;
      spawnSwordWave(a, totalPower * 0.85, false, col, { pierce: hasPierce, armorPierce: hasPierce ? 1.0 : 0, explodeLightning: hasChain, lifesteal: hasLifesteal });
    }
    state.slashes.push({ x: p.x, y: p.y, angle: 0, radius: 105 + p.realm * 14, color: col, life: 0.36, maxLife: 0.36, ring: true });
    sfx('break', p.realm);
  } else if (tech.form === 'shield') {
    const heal = Math.round(p.maxHp * (0.28 + tLv * 0.04 + (hasLifesteal ? 0.08 : 0)));
    p.hp = Math.min(p.maxHp, p.hp + heal);
    p.invulnTimer = Math.max(p.invulnTimer, 1.6 + tLv * 0.22);
    spawnBurst(p.x, p.y, col, 22, 100, 0.55, 3);
    state.slashes.push({ x: p.x, y: p.y, angle: 0, radius: 64, color: col, life: 0.45, maxLife: 0.45, ring: true });
    floatText(p.x, p.y - 28, `+${formatNum(heal)} HP & Kalkan!`, col, true);
    if (hasChain || hasMulti) {
      for (const e of state.entities) {
        if (e.kind !== 'merchant' && !isAlliedUnit(e) && Math.hypot(e.x - p.x, e.y - p.y) < 130) {
          applyPlayerDamageToEntity(e, dmg * 0.7, { color: col, push: 28, chain: hasChain });
        }
      }
    }
    sfx('qi', p.realm);
  }

  if (hasLifesteal && tech.form !== 'shield') {
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.08));
  }
  if (mods.includes('earth_split') && tech.form !== 'fissure') {
    const len = 135 + p.realm * 14;
    triggerEarthFissure(p.x, p.y, ang, len, col);
    for (const e of state.entities) {
      if (e.kind !== 'merchant' && !isAlliedUnit(e) && Math.hypot(e.x - p.x, e.y - p.y) < len * 0.85) {
        applyPlayerDamageToEntity(e, dmg * 0.4, { color: col });
      }
    }
  }
  if (mods.includes('sea_split') && tech.form !== 'fissure' && isOverWater(p.x + Math.cos(ang) * 40, p.y + Math.sin(ang) * 40)) {
    triggerSeaSplit(p.x, p.y, ang, 135 + p.realm * 14);
  }
  uiHooks.updateHUD();
}

export function doJump() {
  const p = state.player;
  if (p.z > 4) return;
  ensureAudio();
  p.meditating = false;
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  p.vz = 235 + Math.min(280, (pLv - 1) * 2.2 + p.realm * 16);
  p.slamming = false;
  spawnBurst(p.x, p.y + 8, data.realms[p.realm].aura, 10, 85, 0.35, 3);
  sfx('slash', p.realm);
}

export function startAttackCharge() {
  const p = state.player;
  ensureAudio();
  p.charging = true;
  p.chargeTime = 0;
  const btn = document.getElementById('act-attack');
  if (btn) btn.classList.add('charging');
}

export function releaseAttackCharge() {
  const p = state.player;
  const btn = document.getElementById('act-attack');
  if (btn) btn.classList.remove('charging');
  if (!p.charging) return;
  const held = p.chargeTime;
  p.charging = false;
  p.chargeTime = 0;
  if (held >= 0.35) doChargedWave(Math.min(1.5, held));
  else doAttack();
}

export function spawnSwordWave(ang, power = 1.0, heavy = false, colorOverride = null, extra = {}) {
  const p = state.player;
  const r = data.realms[p.realm];
  const kind = extra.kind || 'wave';
  const spd = extra.speed || (330 + p.realm * 28);
  const dmg = Math.round(atkFor() * power);
  const maxLife = extra.life || (heavy ? 0.95 : 0.65);
  state.projectiles.push({
    kind,
    x: p.x + Math.cos(ang) * 18,
    y: p.y + Math.sin(ang) * 18,
    vx: Math.cos(ang) * spd,
    vy: Math.sin(ang) * spd,
    speed: spd,
    ang,
    radius: extra.radius || ((heavy ? 24 : 15) + Math.min(24, p.realm * 2.4)),
    color: colorOverride || r.blade,
    aura: colorOverride || r.aura,
    dmg,
    heavy,
    pierce: !!extra.pierce,
    homing: !!extra.homing,
    boomerang: !!extra.boomerang,
    explodeLightning: !!extra.explodeLightning,
    lifesteal: !!extra.lifesteal,
    armorPierce: extra.armorPierce || 0,
    targetId: extra.targetId || state.targetId || null,
    life: maxLife,
    maxLife,
    hitSet: new Set(),
    splitDone: false
  });
}

function doChargedWave(held) {
  const p = state.player;
  if (p.atkCd > 0) return;
  if (!spendMp(14)) return;
  p.meditating = false;
  const wep = getEquippedWeapon();
  p.atkCd = 0.28;
  p.atkAnim = 0.28;
  const r = data.realms[p.realm];
  const { ang, target } = aimAtTarget(Math.max(300, wep.range + 60));
  const power = 1.35 + held * 0.3 + (p.counterReady ? 0.55 : 0);
  p.counterReady = false;
  const col = wep.color || r.aura;

  if (wep.type === 'bow') {
    const count = p.realm >= 3 ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * 0.14;
      spawnSwordWave(ang + off, power * 0.78, true, col, { kind: 'arrow', speed: wep.projSpeed + 90, radius: 13, pierce: true, homing: true, life: 0.9, targetId: target ? target.id : null });
    }
    floatText(p.x, p.y - p.z - 34, '🏹 ŞARJLI OK YAĞMURU!', col, true);
  } else if (wep.type === 'flying_sword') {
    const count = Math.max(3, (wep.multishot || 1) + 1);
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * 0.26;
      spawnSwordWave(ang + off, power * 0.75, true, col, { kind: 'flying_sword', speed: wep.projSpeed + 50, radius: 16, pierce: true, homing: true, boomerang: true, life: 1.25, targetId: target ? target.id : null });
    }
    floatText(p.x, p.y - p.z - 34, '🗡️ UÇAN KILIÇ DİZİSİ!', col, true);
  } else if (wep.type === 'staff') {
    const orbs = Math.max(1, wep.multishot || 1);
    for (let i = 0; i < orbs; i++) {
      const off = (i - (orbs - 1) / 2) * 0.22;
      spawnSwordWave(ang + off, power * 1.05, true, col, { kind: 'orb', speed: wep.projSpeed + 40, radius: 18, homing: true, explodeLightning: true, life: 1.0, targetId: target ? target.id : null });
    }
    floatText(p.x, p.y - p.z - 34, '🪄 GÖK YILDIRIM KÜRESİ!', col, true);
  } else {
    spawnSwordWave(ang, power, true, col, { armorPierce: wep.type === 'spear' ? 0.45 : 0.15 });
    state.slashes.push({ x: p.x + Math.cos(ang) * 16, y: p.y + Math.sin(ang) * 16, angle: ang, radius: r.waveSize + 36, color: col, life: 0.28, maxLife: 0.28, ring: false });
    if (p.realm >= 2) triggerEarthFissure(p.x + Math.cos(ang) * 18, p.y + Math.sin(ang) * 18, ang, 130 + p.realm * 16, col);
    if (isOverWater(p.x + Math.cos(ang) * 40, p.y + Math.sin(ang) * 40)) triggerSeaSplit(p.x + Math.cos(ang) * 12, p.y + Math.sin(ang) * 12, ang, 135 + p.realm * 14);
    floatText(p.x, p.y - p.z - 34, '⚡ ŞARJLI KILIÇ DALGASI!', col, true);
  }
  sfx('slash', p.realm);
}

// Compute agile directional footwork impulse when attacking (blends joystick input + martial arts flank dance!)
function applyAgileCombatStep(p, ang, target, comboStep, maxCombo, pLv, isRanged = false) {
  const joyLen = Math.hypot(p.moveIx || 0, p.moveIy || 0);
  const agiScale = 1 + Math.min(1.35, (pLv - 1) * 0.014 + p.realm * 0.08);
  const perpX = -Math.sin(ang);
  const perpY = Math.cos(ang);
  const fwdX = Math.cos(ang);
  const fwdY = Math.sin(ang);

  let vx = 0, vy = 0;
  let dur = 0.13;
  let spawnGhosts = pLv >= 8 || comboStep >= 3;

  if (joyLen > 0.18) {
    // Player actively steers left / right / up / down / back during combat!
    const jx = (p.moveIx || 0) / joyLen;
    const jy = (p.moveIy || 0) / joyLen;
    const dot = jx * fwdX + jy * fwdY;
    const stepSpd = (isRanged ? 225 : dot < -0.35 ? 255 : 280) * agiScale;
    vx = jx * stepSpd;
    vy = jy * stepSpd;
    dur = dot < -0.35 ? 0.15 : 0.13;
    if (Math.abs(jx) > 0.2) p.facing = jx > 0 ? 1 : -1;
  } else if (isRanged) {
    // Ranged kiting sidestep (left / right / back-weave)
    const side = comboStep % 2 === 0 ? 1 : -1;
    const spd = 200 * agiScale;
    vx = (perpX * side * 0.85 - fwdX * 0.35) * spd;
    vy = (perpY * side * 0.85 - fwdY * 0.35) * spd;
    dur = 0.12;
  } else {
    // Acrobatic melee Xianxia martial dance: alternates forward lunge, right flank, left flank, hop, shadow blink!
    const dist = target ? Math.hypot(target.x - p.x, target.y - p.y) : 999;
    const closeFactor = dist < 44 ? -0.15 : dist > 78 ? 0.85 : 0.35;
    if (comboStep === 1) {
      const spd = 240 * agiScale;
      vx = (fwdX * Math.max(0.45, closeFactor) + perpX * 0.25) * spd;
      vy = (fwdY * Math.max(0.45, closeFactor) + perpY * 0.25) * spd;
    } else if (comboStep === 2) {
      const spd = 275 * agiScale;
      vx = (perpX * 0.88 + fwdX * closeFactor) * spd;
      vy = (perpY * 0.88 + fwdY * closeFactor) * spd;
      dur = 0.14;
    } else if (comboStep === 3) {
      const spd = 290 * agiScale;
      vx = (-perpX * 0.90 + fwdX * closeFactor) * spd;
      vy = (-perpY * 0.90 + fwdY * closeFactor) * spd;
      dur = 0.15;
    } else if (comboStep === 4) {
      // Sv.8+ Acrobatic rising hop strike!
      p.vz = Math.max(p.vz || 0, 155 + Math.min(90, pLv * 1.2));
      const spd = 260 * agiScale;
      vx = (fwdX * 0.65 + perpX * 0.55) * spd;
      vy = (fwdY * 0.65 + perpY * 0.55) * spd;
      dur = 0.16;
    } else if (comboStep === 5) {
      // Sv.18+ Shadow Blink behind/around flank with brief invulnerability!
      p.invulnTimer = Math.max(p.invulnTimer || 0, 0.20);
      const spd = 380 * agiScale;
      vx = (fwdX * 0.78 - perpX * 0.65) * spd;
      vy = (fwdY * 0.78 - perpY * 0.65) * spd;
      dur = 0.16;
      spawnGhosts = true;
    } else {
      // Sv.36+ Lightning Whirlwind Dance!
      p.invulnTimer = Math.max(p.invulnTimer || 0, 0.22);
      const spd = 340 * agiScale;
      vx = (perpX * 0.75 + fwdX * 0.65) * spd;
      vy = (perpY * 0.75 + fwdY * 0.65) * spd;
      dur = 0.16;
      spawnGhosts = true;
    }
  }

  p.stepVx = vx;
  p.stepVy = vy;
  p.stepTimer = dur;
  if (spawnGhosts) {
    state.afterimages.push({ x: p.x, y: p.y - p.z, facing: p.facing, realm: p.realm, life: 0.26, maxLife: 0.26 });
  }
}

export function doAttack() {
  const p = state.player;
  if (p.atkCd > 0) return;
  ensureAudio();
  p.meditating = false;
  const wep = getEquippedWeapon();
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);

  if (p.z > 18) {
    if (wep.type === 'bow') {
      if (!spendMp(10)) return;
      const { ang, target } = aimAtTarget(360);
      p.atkCd = 0.26;
      p.vz = Math.max(p.vz, 65);
      for (let i = -1; i <= 1; i++) {
        spawnSwordWave(ang + i * 0.16, 1.1, true, wep.color, { kind: 'arrow', speed: wep.projSpeed + 60, radius: 13, pierce: true, homing: true, life: 0.85, targetId: target ? target.id : null });
      }
      p.comboHint = '🦅 GÖK OKÇUSU KOMBO!';
      floatText(p.x, p.y - p.z - 28, '🦅 GÖK OKÇUSU!', '#7ef9c6', true);
      sfx('slash', p.realm);
      return;
    }
    p.slamming = true;
    p.vz = -520;
    p.atkCd = 0.24;
    p.atkAnim = 0.28;
    const isSkyCombo = p.comboStep >= 2;
    p.skyComboReady = isSkyCombo;
    floatText(p.x, p.y - p.z - 24, isSkyCombo ? '☄️ GÖK YARAN KOMBO!' : '☄ METEOR ÇAKILMASI!', isSkyCombo ? '#ffe26a' : data.realms[p.realm].aura, true);
    sfx('slash', p.realm);
    return;
  }

  const r = data.realms[p.realm];
  const lockRange = Math.max(wep.range + 75, r.waveSize + 115);
  const { ang, target } = aimAtTarget(lockRange);

  // Combo depth evolves as the player levels up (3 -> 4 at Sv.8 -> 5 at Sv.18 -> 6 at Sv.36!)
  const maxCombo = pLv >= 36 ? 6 : pLv >= 18 ? 5 : pLv >= 8 ? 4 : 3;
  p.comboStep = p.comboTimer > 0 ? (p.comboStep % maxCombo) + 1 : 1;
  p.comboTimer = 0.92;
  const isFinisher = p.comboStep === maxCombo || p.comboStep === 3;
  const speedScale = Math.max(0.56, 1 - Math.min(0.44, (pLv - 1) * 0.0045 + p.realm * 0.02));
  p.atkCd = Math.max(0.11, (wep.cd || 0.22) * speedScale * (isFinisher ? 1.18 : 1.0));
  p.atkAnim = isFinisher ? 0.26 : 0.19;

  const counterMult = p.counterReady ? 1.55 : 1.0;
  const counterPierce = p.counterReady ? 0.50 : 0;
  const comboMult = p.comboStep >= 5 ? 1.42 : isFinisher ? 1.28 : p.comboStep === 2 ? 1.10 : 1.0;
  if (p.counterReady) {
    p.counterReady = false;
    p.comboHint = '⚡ ANİ KARŞI KESİK! (+%50 Zırh Delme)';
    floatText(p.x, p.y - 38, '⚡ ANİ KARŞI KESİK!', '#ffe26a', true);
  }
  const col = wep.color || r.aura;

  if (wep.type === 'bow') {
    const cost = isFinisher ? 10 : 6;
    if (!spendMp(cost)) return;
    applyAgileCombatStep(p, ang, target, p.comboStep, maxCombo, pLv, true);
    const shots = p.comboStep >= 5 ? 3 : isFinisher ? 2 : 1;
    for (let i = 0; i < shots; i++) {
      const off = (i - (shots - 1) / 2) * 0.12;
      spawnSwordWave(ang + off, comboMult * counterMult, isFinisher, col, {
        kind: 'arrow',
        speed: wep.projSpeed + Math.min(140, pLv * 2),
        radius: 12,
        pierce: isFinisher,
        homing: true,
        armorPierce: counterPierce,
        life: 0.78,
        targetId: target ? target.id : null
      });
    }
    sfx('slash', p.realm);
    return;
  }

  if (wep.type === 'flying_sword') {
    const cost = isFinisher ? 14 : 10;
    if (!spendMp(cost)) return;
    applyAgileCombatStep(p, ang, target, p.comboStep, maxCombo, pLv, true);
    const count = (wep.multishot || 1) + (isFinisher ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * 0.25;
      spawnSwordWave(ang + off, comboMult * counterMult * (count > 2 ? 0.68 : 0.9), isFinisher, col, {
        kind: 'flying_sword',
        speed: wep.projSpeed + Math.min(140, pLv * 2),
        radius: 15,
        pierce: true,
        homing: true,
        boomerang: true,
        armorPierce: counterPierce,
        life: 1.05,
        targetId: target ? target.id : null
      });
    }
    sfx('slash', p.realm);
    return;
  }

  if (wep.type === 'staff') {
    if (!spendMp(12)) return;
    applyAgileCombatStep(p, ang, target, p.comboStep, maxCombo, pLv, true);
    const orbs = Math.max(1, wep.multishot || 1);
    for (let i = 0; i < orbs; i++) {
      const off = (i - (orbs - 1) / 2) * 0.18;
      spawnSwordWave(ang + off, comboMult * counterMult * (orbs > 1 ? 0.8 : 1), isFinisher, col, {
        kind: 'orb',
        speed: wep.projSpeed + Math.min(120, pLv * 1.8),
        radius: 16,
        homing: true,
        explodeLightning: true,
        armorPierce: counterPierce,
        life: 0.9,
        targetId: target ? target.id : null
      });
    }
    sfx('thunder', p.realm);
    return;
  }

  // Agile multi-directional melee footwork (right/left flank, forward lunge, aerial hop, shadow blink!)
  applyAgileCombatStep(p, ang, target, p.comboStep, maxCombo, pLv, false);

  const isSpear = wep.type === 'spear';
  const range = (isSpear ? wep.range : r.waveSize) + (isFinisher ? 36 : 24) + Math.min(28, Math.floor(pLv * 0.3));
  state.slashes.push({ x: p.x + Math.cos(ang) * 14, y: p.y + Math.sin(ang) * 14, angle: ang, radius: range, color: isFinisher ? col : r.blade, life: 0.22 + Math.min(0.16, p.realm * 0.012), maxLife: 0.22 + Math.min(0.16, p.realm * 0.012), ring: (isFinisher || p.comboStep >= 4) && !isSpear });
  if (p.comboStep === 5) {
    state.slashes.push({ x: p.x + Math.cos(ang + 0.5) * 14, y: p.y + Math.sin(ang + 0.5) * 14, angle: ang + Math.PI, radius: range * 0.92, color: '#ffe27a', life: 0.24, maxLife: 0.24, ring: false });
  }
  if (isFinisher && p.mp >= 5) {
    spendMp(5);
    if (p.comboStep === 6) {
      for (let k = -1; k <= 1; k++) spawnSwordWave(ang + k * 0.2, 0.95, true, col, { armorPierce: 0.3 });
    } else {
      spawnSwordWave(ang, 1.08, false, col, { armorPierce: isSpear ? 0.35 : 0 });
    }
  }
  if (p.realm >= 2) spawnBurst(p.x + Math.cos(ang) * range * 0.55, p.y + Math.sin(ang) * range * 0.55, col, 6 + Math.min(14, p.realm * 2), 75, 0.32, 3);
  sfx('slash', p.realm);

  const dmgBase = atkFor() * comboMult * counterMult;
  let hitAny = false;
  const nextHint = p.comboStep === 2 ? '👉 [🦘 ZIPLA + SALDIR] → GÖK YARAN!' : isFinisher ? '👉 [T1/T2] → TEKNİK ZİNCİRİ!' : '👉 [⚔️ SALDIR] → 3\'lü Kombo (+MP)';
  for (const e of state.entities) {
    if (e.kind === 'merchant' || isAlliedUnit(e)) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= range + e.radius) {
      const dot = (dx * Math.cos(ang) + dy * Math.sin(ang)) / (dist || 1);
      if (isFinisher || dot > -0.2 || dist < 38) {
        hitAny = true;
        const crit = counterMult > 1 || Math.random() < (0.12 + p.swordIntent * 0.03);
        const push = (isSpear ? 28 : (isFinisher ? 20 : 10)) + Math.min(20, p.realm * 2);
        applyPlayerDamageToEntity(e, dmgBase * (crit ? 1.35 : 1), {
          color: r.aura,
          crit,
          push,
          armorPierce: (isSpear ? 0.35 : 0) + counterPierce,
          nextHint
        });
      }
    }
  }
  // Melee hits restore tactical MP!
  if (hitAny) gainMp(isFinisher ? 10 : 6);
  for (const pil of state.pillars) {
    if (pil.hp <= 0 || (meta.sect && meta.sect.id && pil.clan === meta.sect.id)) continue;
    if (Math.hypot(pil.x - p.x, pil.y - p.y) <= range + 20) {
      hitAny = true;
      const dmg = admin.oneHit ? 9999999 : Math.round(dmgBase);
      pil.hp -= dmg;
      spawnBurst(pil.x, pil.y - 16, pil.color, 12, 100, 0.4, 3);
      floatText(pil.x, pil.y - 34, `-${dmg}`, '#ffe27a');
      if (pil.hp <= 0) {
        p.stones += 65;
        meta.insight += 30;
        p.lifeEarnedInsight += 30;
        saveMeta();
        spawnLightning(pil.x, pil.y, pil.color);
        addLog(`💥 ${pil.name} yıkıldı!`);
      }
    }
  }
  for (const res of state.resources) {
    if (res.type !== 'vein' && res.amt > 0 && Math.hypot(res.x - p.x, res.y - p.y) < range + 14) harvestResource(res);
  }
  if (hitAny) {
    sfx('hit', p.realm);
    state.camera.shake = Math.max(state.camera.shake, (isFinisher ? 5 : 3) + Math.min(8, p.realm * 0.8));
    if (p.realm >= 3 || isFinisher) state.hitstop = 0.03;
  }
}

function handleMeteorLanding() {
  const p = state.player;
  const r = data.realms[p.realm];
  p.slamming = false;
  const { ang } = aimAtTarget(200);
  state.slashes.push({ x: p.x, y: p.y, angle: 0, radius: 75 + p.realm * 12, color: r.aura, life: 0.36, maxLife: 0.36, ring: true });
  triggerEarthFissure(p.x, p.y, ang, 110 + p.realm * 14, r.aura);
  if (isOverWater(p.x, p.y)) triggerSeaSplit(p.x - Math.cos(ang) * 40, p.y - Math.sin(ang) * 40, ang, 140 + p.realm * 12);
  const dmg = Math.round(atkFor() * 1.8);
  for (const e of state.entities) {
    if (e.kind === 'merchant' || isAlliedUnit(e)) continue;
    if (Math.hypot(e.x - p.x, e.y - p.y) < 105 + p.realm * 10) {
      applyPlayerDamageToEntity(e, dmg, { color: '#ffe26a', crit: true, push: 22 });
    }
  }
  state.hitstop = 0.05;
}

export function harvestResource(res) {
  if (res.amt <= 0) return;
  const p = state.player;
  res.amt--;
  if (res.amt <= 0) res.respawn = 18;
  if (res.type === 'herb') {
    p.inv.herb++;
    gainQi(6);
    spawnBurst(res.x, res.y, '#6ef09c', 8, 55, 0.4, 3);
    floatText(res.x, res.y - 16, '+1 Ruhsal Ot', '#7ff5aa');
    sfx('qi', p.realm);
  } else if (res.type === 'mine') {
    const g = Math.round((4 + Math.floor(Math.random() * 4) + p.realm * 3) * (getCurrentWorld().qiMult || 1));
    p.stones += g;
    spawnBurst(res.x, res.y, '#80e6ff', 10, 65, 0.4, 3);
    floatText(res.x, res.y - 16, `+${g}D Taş`, '#8ee8ff');
    sfx('coin', p.realm);
  }
  uiHooks.updateHUD();
}

export function doDash() {
  const p = state.player;
  if (p.dashCd > 0) return;
  ensureAudio();
  p.meditating = false;
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  p.dashCd = Math.max(0.28, 0.85 - Math.min(0.55, (pLv - 1) * 0.0045 + p.realm * 0.025));
  p.dashTimer = 0.17 + Math.min(0.06, pLv * 0.0005);
  p.invulnTimer = 0.30;
  const dx = (Math.abs(p.moveIx || 0) > 0.12 || Math.abs(p.moveIy || 0) > 0.12) ? p.moveIx : (p.dirX || p.facing);
  const dy = (Math.abs(p.moveIx || 0) > 0.12 || Math.abs(p.moveIy || 0) > 0.12) ? p.moveIy : (p.dirY || 0);
  const len = Math.hypot(dx, dy) || 1;
  const spd = 355 + Math.min(340, (pLv - 1) * 2.4 + p.realm * 18);
  p.dashVx = (dx / len) * spd;
  p.dashVy = (dy / len) * spd;
  spawnBurst(p.x, p.y, data.realms[p.realm].aura, 12, 95, 0.35, 3);
  sfx('slash', p.realm);
}

export function useItem(id) {
  const p = state.player;
  const it = data.items.find(i => i.id === id);
  if (!it || (p.inv[id] || 0) <= 0) return;
  p.inv[id]--;
  const tox = p.toxicity || 0;
  const toxMult = tox >= 70 ? 0.5 : 1.0;
  // Consumables scale with your current stage so they stay useful in every realm
  const addQi = frac => { const q = Math.round(p.maxQi * frac * toxMult); p.qi = Math.min(p.maxQi * 1.25, p.qi + q); floatText(p.x, p.y - 26, `+${formatNum(q)} Qi${toxMult < 1 ? ' (Toksisite!)' : ''}`, toxMult < 1 ? '#ff9f43' : '#56e3c2'); };
  if (id === 'herb') {
    p.toxicity = Math.max(0, tox - 12);
    addQi(0.06);
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.15));
  } else if (id === 'qi_pill') {
    p.toxicity = Math.min(100, tox + 16);
    addQi(0.22);
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.35));
    spawnBurst(p.x, p.y, '#56e3c2', 14, 90, 0.5, 3);
  } else if (id === 'foundation_elixir') {
    p.toxicity = Math.min(100, tox + 22);
    addQi(0.55);
    p.hp = p.maxHp;
    spawnBurst(p.x, p.y, '#4bb6ff', 22, 110, 0.6, 4);
  } else if (id === 'longevity_pill') { p.maxAge += 25; floatText(p.x, p.y - 30, '+25 Yıl Ömür!', '#ffcf70', true); }
  else if (id === 'sword_manual') { p.swordIntent++; floatText(p.x, p.y - 30, 'Kılıç Niyeti +1!', '#ffe27a', true); }
  sfx('qi', p.realm);
  uiHooks.renderBag();
  uiHooks.updateHUD();
}

// ==================== BANNERLORD CALENDAR & LIVING FACTIONS ====================
function tickCalendar(simDt) {
  const cal = state.calendar;
  if (cal.paused || simDt <= 0) return;
  cal.dayProg += simDt * 0.45; // ~2.2s per day at 1x, ~0.22s per day at 10x
  while (cal.dayProg >= 1) {
    cal.dayProg -= 1;
    cal.day++;
    state.yellowMarketSeed++;
    state.yellowLastDay = cal.day;
    // Player ages naturally with the calendar (100 days = 1 year, 4 seasons x 25 days)
    if (!admin.freezeAge && !state.pendingRegress && state.player.maxAge < 999999) {
      state.player.age += 1 / 100;
      state.player.lifeYears += 1 / 100;
      if (state.player.age >= state.player.maxAge) triggerRegression('Ömrün sona erdi');
    }

    // Periodic Living World Events, Disciple Production & Tribute Income (every 5 days)
    if (cal.day % 5 === 0) {
      runFactionCycle();
      tickDisciples(addLog, addSectContrib);
      const conqCount = (meta.conqueredFactions || []).length;
      const allyCount = (meta.alliedFactions || []).length;
      const tribute = conqCount * 25 + allyCount * 5;
      if (tribute > 0 && !state.pendingRegress) {
        state.player.stones += tribute;
        addLog(`👑 Bölge Haracı & İttifak Geliri: +${formatStones(tribute)} Taş!`);
      }
    }
    if (cal.day % 10 === 0) {
      tickMacroWorldAI(addChronicle, addLog, showBanner);
    }

    if (cal.day > 25) {
      cal.day = 1;
      cal.seasonIdx++;
      if (cal.seasonIdx > 3) {
        cal.seasonIdx = 0;
        cal.year++;
        addChronicle(`Yeni Yıl ${cal.year} başladı! (100 Günlük Döngü) Tarikatlar mürit seçmelerine hazırlanıyor.`);
      } else {
        addChronicle(`${SEASONS[cal.seasonIdx]} mevsimi girdi.`);
      }
    }
  }
}

function runFactionCycle() {
  // Replenish faction garrisons so the world doesn't empty out over time
  for (const fac of state.factions) {
    const units = state.entities.filter(e => e.clan === fac.id && e.role !== 'envoy').length;
    const cap = fac.type === 'sect' ? 4 : 5;
    if (units < cap) spawnFactionUnit(fac, fac.x + (Math.random() - 0.5) * 120, fac.y + (Math.random() - 0.5) * 80, fac.type === 'sect' ? 'disciple' : 'soldier');
  }
  const kingdoms = state.factions.filter(f => f.type === 'kingdom');
  const sects = state.factions.filter(f => f.type === 'sect');

  // 1. Sect Disciple Recruitment from Mortal Kingdoms (Ruhsal Köklü Mürit Toplama!)
  if (sects.length > 0 && kingdoms.length > 0) {
    const sect = sects[Math.floor(Math.random() * sects.length)];
    const king = kingdoms[Math.floor(Math.random() * kingdoms.length)];
    const found = 1 + Math.floor(Math.random() * 4);
    sect.disciples += found;
    sect.recruitedTotal += found;
    sect.power += found * 2;
    if (sect.hierarchy) {
      sect.hierarchy.outer += found;
      if (sect.hierarchy.outer > 35 && Math.random() < 0.35) {
        sect.hierarchy.outer -= 2;
        sect.hierarchy.inner += 2;
      }
    }
    addChronicle(`✨ ${sect.name} elçisi, ${king.name}'ndan ${found} ruhsal köklü mürit topladı.`);
    // Spawn a visible traveling Envoy on the map if not overcrowded
    if (state.entities.filter(e => e.role === 'envoy').length < 2) {
      spawnFactionUnit(sect, king.x + (Math.random() - 0.5) * 80, king.y + (Math.random() - 0.5) * 80, 'envoy');
    }
  }

  // 2. Mortal Kingdom Border Wars
  if (kingdoms.length >= 2 && Math.random() < 0.55) {
    const k1 = kingdoms[0];
    const k2 = kingdoms[1];
    const winner = Math.random() < 0.5 ? k1 : k2;
    const loser = winner === k1 ? k2 : k1;
    winner.power += 3;
    loser.disciples = Math.max(40, loser.disciples - 4);
    addChronicle(`⚔ Ölümlü Savaşı: ${winner.name} ordusu ${loser.name} sınırında üstünlük kurdu!`);
  }

  // 3. Sect Rivalry / Internal Breakthrough
  if (sects.length >= 2 && Math.random() < 0.45) {
    const s = sects[Math.floor(Math.random() * sects.length)];
    s.power += 8;
    addChronicle(`🏛 ${s.name} iç kıdemlilerinden biri atılım yaptı (+8 Tarikat Gücü).`);
  }
}

export function update(dtReal) {
  const p = state.player;
  state.fps = state.fps * 0.9 + (1 / Math.max(0.001, dtReal)) * 0.1;
  // Pause the simulation while any menu / modal is open so the player can't be killed in the bag or shop
  if (document.querySelector('.overlay.open')) return;

  if (state.bannerTimer > 0) {
    state.bannerTimer -= dtReal;
    if (state.bannerTimer <= 0) {
      const b = document.getElementById('banner');
      if (b) b.classList.remove('show');
    }
  }
  if (state.camera.shake > 0) state.camera.shake = Math.max(0, state.camera.shake - dtReal * 28);
  if (state.camera.flash > 0) state.camera.flash = Math.max(0, state.camera.flash - dtReal * 1.4);
  if (state.regressAnim > 0) state.regressAnim = Math.max(0, state.regressAnim - dtReal * 1.1);
  if (state.logs.length > 0) {
    state.logs.forEach(l => { l.t -= dtReal; });
    const b = state.logs.length;
    state.logs = state.logs.filter(l => l.t > 0);
    if (state.logs.length !== b) {
      const box = document.getElementById('log-box');
      if (box) box.innerHTML = state.logs.map(l => `<div class="log-line">${l.msg}</div>`).join('');
    }
  }

  let ix = 0;
  let iy = 0;
  if (state.keys['KeyW'] || state.keys['ArrowUp']) iy -= 1;
  if (state.keys['KeyS'] || state.keys['ArrowDown']) iy += 1;
  if (state.keys['KeyA'] || state.keys['ArrowLeft']) ix -= 1;
  if (state.keys['KeyD'] || state.keys['ArrowRight']) ix += 1;
  if (state.joy.active) { ix = state.joy.dx; iy = state.joy.dy; }

  // Spectator Free-Cam Mode: pan freely across the entire 100x UN-map disc while time STILL flows unless player explicitly paused!
  const inSpec = !!state.spectator.active;
  if (inSpec) {
    const panSpd = (650 / Math.max(0.011, state.spectator.zoom));
    state.spectator.x = Math.max(-VOID_LIMIT_R, Math.min(VOID_LIMIT_R, state.spectator.x + ix * panSpd * dtReal));
    state.spectator.y = Math.max(-VOID_LIMIT_R, Math.min(VOID_LIMIT_R, state.spectator.y + iy * panSpd * dtReal));
    state.camera.x += (state.spectator.x - state.camera.x) * Math.min(1, dtReal * 9);
    state.camera.y += (state.spectator.y - state.camera.y) * Math.min(1, dtReal * 9);
  }

  if (state.hitstop > 0) { state.hitstop -= dtReal; return; }
  let simDtReal = dtReal;
  if (state.slowMo > 0) { state.slowMo -= dtReal; simDtReal *= 0.38; }

  // True gameplay speed: capped strictly at 10x, 0 ONLY when player explicitly paused!
  const simSpeed = state.calendar.paused ? 0 : Math.min(10, Math.max(1, (state.calendar.speed || 1) * (admin.timeScale || 1)));
  if (simSpeed > 0) {
    const totalSimDt = simDtReal * simSpeed;
    const subSteps = Math.max(1, Math.min(12, Math.ceil(totalSimDt / 0.032)));
    const stepDt = totalSimDt / subSteps;
    const pIx = inSpec ? 0 : ix;
    const pIy = inSpec ? 0 : iy;
    for (let step = 0; step < subSteps; step++) {
      stepSimulation(stepDt, pIx, pIy);
    }
  }

  if (!inSpec) {
    state.camera.x += (p.x - state.camera.x) * Math.min(1, dtReal * Math.max(7.5, 5 + simSpeed * 1.4));
    state.camera.y += (p.y - state.camera.y) * Math.min(1, dtReal * Math.max(7.5, 5 + simSpeed * 1.4));
    updateContextHint();
  }
  uiHooks.updateHUD();
}

export function learnTime(t) {
  // saniye (oyun zamanı): bilinmeyen teknik uzun, geçmiş hayatta bilinen çok kısa
  const base = 120 + (t.unlockCost || 15) * 6;
  const past = meta.pastTechs && meta.pastTechs[t.id];
  return Math.round(base * (past ? 0.2 : 1));
}

function tickLearning(dtRaw) {
  const L = meta.learning;
  if (!L) return;
  L.left -= dtRaw * (state.player.meditating ? 2 : 1);
  if (L.left <= 0) {
    if (!meta.unlockedTechs.includes(L.id)) meta.unlockedTechs.push(L.id);
    const past = (meta.pastTechs && meta.pastTechs[L.id]) || 1;
    meta.techLevels[L.id] = Math.max(1, Math.floor(past / 2));
    meta.techMastery = meta.techMastery || {};
    meta.techMastery[L.id] = past > 1 ? 35 : 5;
    meta.learning = null;
    saveMeta();
    const t = getTechniqueById ? getTechniqueById(L.id) : null;
    showBanner('📖 TEKNİK ÖĞRENİLDİ', `${t ? t.name : L.id} artık kullanılabilir — kullandıkça ustalaşır`, '#8ee8ff');
    addLog(`📖 ${t ? t.name : L.id} tekniği öğrenildi.`);
  }
}

function stepSimulation(dtRaw, ix, iy) {
  const p = state.player;
  state.gameTime += dtRaw;

  // Cooldowns for techniques
  for (const k of Object.keys(state.techCds)) {
    state.techCds[k] = Math.max(0, state.techCds[k] - dtRaw);
  }

  tickCalendar(dtRaw);
  tickLearning(dtRaw);

  if (state.barrierWarnCd > 0) state.barrierWarnCd -= dtRaw;
  if (admin.autoCycle && !state.calendar.paused) {
    state.worldTime = (state.worldTime + dtRaw * 0.015) % 1;
  }

  if (p.z > 0 || p.vz !== 0) {
    p.z += p.vz * dtRaw;
    p.vz -= 680 * dtRaw;
    if (p.z <= 0) {
      p.z = 0;
      p.vz = 0;
      if (p.slamming) handleMeteorLanding();
    }
  }

  if (p.charging) {
    p.chargeTime += dtRaw;
    if (Math.random() < 0.45) {
      const a = Math.random() * Math.PI * 2;
      state.particles.push({ x: p.x + Math.cos(a) * 26, y: p.y - p.z + Math.sin(a) * 26, vx: -Math.cos(a) * 80, vy: -Math.sin(a) * 80, color: p.chargeTime >= 0.35 ? '#ffe26a' : data.realms[p.realm].aura, life: 0.25, maxLife: 0.25, size: 3 });
    }
  }

  if (admin.autoBattle && ix === 0 && iy === 0) {
    let nearest = null;
    let nd = 9999;
    for (const e of state.entities) {
      if (e.kind === 'beast' || ((e.kind === 'clan' || e.kind === 'soldier') && (e.hostile || admin.clanWar))) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < nd) { nd = d; nearest = e; }
      }
    }
    if (nearest) {
      ix = (nearest.x - p.x) / (nd || 1);
      iy = (nearest.y - p.y) / (nd || 1);
      if (nd < data.realms[p.realm].waveSize + 20) doAttack();
    }
  }

  let nearVein = false;
  for (const r of state.resources) {
    if (r.type === 'vein' && Math.hypot(r.x - p.x, r.y - p.y) < 92) { nearVein = true; break; }
  }

  const mount = getActiveMount();
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  p.moveIx = ix;
  p.moveIy = iy;
  const ilen = Math.hypot(ix, iy);
  const levelSpdBonus = Math.min(260, (pLv - 1) * 1.45 + p.tier * 6);
  const waterSlow = isOverWater(p.x, p.y) && p.realm < 3 && !(mount && mount.waterFly) ? 0.68 : 1.0;
  const mountMult = mount ? (mount.spdMult || 1.4) : 1.0;
  const baseSpd = ((data.realms[p.realm]?.spd || 105) + levelSpdBonus) * (p.z > 0 ? 1.15 : 1.0) * waterSlow * mountMult;

  if (p.dashTimer > 0) {
    p.dashTimer -= dtRaw;
    p.x += p.dashVx * dtRaw;
    p.y += p.dashVy * dtRaw;
    if (Math.random() < 0.85) state.afterimages.push({ x: p.x, y: p.y - p.z, facing: p.facing, realm: p.realm, life: 0.24, maxLife: 0.24 });
  } else if ((p.stepTimer || 0) > 0) {
    // Smooth acrobatic combat step glide (while still letting joystick steer left/right/up/down!)
    p.stepTimer -= dtRaw;
    const steerX = ilen > 0.1 ? (ix / Math.max(1, ilen)) * baseSpd * 0.45 : 0;
    const steerY = ilen > 0.1 ? (iy / Math.max(1, ilen)) * baseSpd * 0.45 : 0;
    p.x += ((p.stepVx || 0) + steerX) * dtRaw;
    p.y += ((p.stepVy || 0) + steerY) * dtRaw;
    p.stepVx *= 0.88;
    p.stepVy *= 0.88;
    p.stepPhase += dtRaw * 16;
    if (Math.random() < (pLv >= 12 ? 0.55 : 0.30)) {
      state.particles.push({ x: p.x, y: p.y + 8, vx: -(p.stepVx || 0) * 0.15, vy: -(p.stepVy || 0) * 0.15, color: data.realms[p.realm].aura, life: 0.25, maxLife: 0.25, size: 2.5 });
    }
  } else if (ilen > 0.08) {
    p.meditating = false;
    const nx = ix / Math.max(1, ilen);
    const ny = iy / Math.max(1, ilen);
    p.x += nx * baseSpd * dtRaw;
    p.y += ny * baseSpd * dtRaw;
    p.dirX = nx;
    p.dirY = ny;
    if (Math.abs(nx) > 0.15) p.facing = nx > 0 ? 1 : -1;
    p.stepPhase += dtRaw * (mount ? 14 : 11 + Math.min(8, pLv * 0.08));
    if (mount && Math.random() < 0.45) {
      state.particles.push({ x: p.x - nx * 12, y: p.y + 8, vx: -nx * 30, vy: -ny * 30 - 8, color: mount.color, life: 0.35, maxLife: 0.35, size: 3 });
    } else if (pLv >= 10 && Math.random() < Math.min(0.45, 0.12 + pLv * 0.005)) {
      state.particles.push({ x: p.x - nx * 10, y: p.y + 8, vx: -nx * 24, vy: -ny * 24 - 4, color: data.realms[p.realm].aura, life: 0.28, maxLife: 0.28, size: 2.2 });
      if (pLv >= 22 && Math.random() < 0.22) {
        state.afterimages.push({ x: p.x, y: p.y - p.z, facing: p.facing, realm: p.realm, life: 0.18, maxLife: 0.18 });
      }
    }
  }

  // Live Spiritual Pet follow & combat support AI
  const activePet = getActivePet();
  if (activePet && state.pet) {
    const pt = state.pet;
    pt.anim = (pt.anim || 0) + dtRaw * 5;
    pt.cd = Math.max(0, (pt.cd || 0) - dtRaw);
    pt.healCd = Math.max(0, (pt.healCd || 0) - dtRaw);
    const tx = p.x - p.facing * 32;
    const ty = p.y + 14;
    const dx = tx - pt.x;
    const dy = ty - pt.y;
    const dp = Math.hypot(dx, dy);
    if (dp > 460) {
      pt.x = tx;
      pt.y = ty;
    } else if (dp > 6) {
      pt.x += dx * Math.min(1, dtRaw * 6.5);
      pt.y += dy * Math.min(1, dtRaw * 6.5);
      if (Math.abs(dx) > 2) pt.facing = dx > 0 ? 1 : -1;
    }
    if (activePet.id === 'wind_phoenix' && pt.healCd <= 0 && p.hp < p.maxHp * 0.9 && !state.pendingRegress) {
      pt.healCd = 8.0;
      const heal = Math.max(6, Math.round(p.maxHp * 0.1));
      p.hp = Math.min(p.maxHp, p.hp + heal);
      spawnBurst(p.x, p.y - 8, '#ffe27a', 10, 60, 0.4, 2);
      floatText(p.x, p.y - 36, `+${formatNum(heal)} 🦅 Anka Şifası`, '#ffe27a');
    }
    if (pt.cd <= 0 && !state.pendingRegress) {
      const foe = findBestTarget(230);
      if (foe && foe.hp > 0) {
        pt.cd = 2.6;
        pt.facing = foe.x >= pt.x ? 1 : -1;
        const petDmg = Math.max(4, Math.round(atkFor() * (0.48 + (activePet.atkBonus || 0))));
        spawnBurst(foe.x, foe.y - 6, activePet.color, 8, 70, 0.3, 2);
        applyPlayerDamageToEntity(foe, petDmg, { color: activePet.color, suffix: activePet.ico });
      }
    }
  }

  // Circular 360° Ice Wall & World Barrier enforcement
  const distFromCenter = Math.hypot(p.x, p.y);
  const canCrossBarrier = p.realm >= 6 || admin.barrierBypass;
  if (!canCrossBarrier && distFromCenter > ICE_WALL_INNER - 10) {
    const a = Math.atan2(p.y, p.x);
    p.x = Math.cos(a) * (ICE_WALL_INNER - 10);
    p.y = Math.sin(a) * (ICE_WALL_INNER - 10);
    if (state.barrierWarnCd <= 0) {
      state.barrierWarnCd = 2.4;
      floatText(p.x, p.y - 30, '🧊 Buz Duvarı & Dünya Bariyeri (Alem 7+)', '#9ef7ff', true);
      spawnBurst(p.x, p.y, '#9ef7ff', 10, 70, 0.35, 3);
    }
  } else if (distFromCenter > VOID_LIMIT_R) {
    const a = Math.atan2(p.y, p.x);
    p.x = Math.cos(a) * VOID_LIMIT_R;
    p.y = Math.sin(a) * VOID_LIMIT_R;
  }

  if (p.atkCd > 0) p.atkCd -= dtRaw;
  if (p.atkAnim > 0) p.atkAnim -= dtRaw;
  if (p.comboTimer > 0) p.comboTimer -= dtRaw;
  if (p.dashCd > 0) p.dashCd -= dtRaw;
  if (p.invulnTimer > 0) p.invulnTimer -= dtRaw;
  if (p.hurtTimer > 0) p.hurtTimer -= dtRaw;
  if (p.parryTimer > 0) p.parryTimer -= dtRaw;
  if (p.parryCd > 0) p.parryCd -= dtRaw;
  if (p.comboDecay > 0) {
    p.comboDecay -= dtRaw;
    if (p.comboDecay <= 0) { p.comboCount = 0; p.comboRank = ''; p.comboHint = ''; }
  }
  if (!p.maxMp) p.maxMp = maxMpFor(p.realm, p.tier, p.level);
  if (admin.infQi) p.mp = p.maxMp;
  else if (!state.pendingRegress && p.mp < p.maxMp) {
    const mpRate = p.meditating ? (12 + p.maxMp * 0.14) : (3.2 + p.maxMp * 0.035);
    p.mp = Math.min(p.maxMp, p.mp + mpRate * dtRaw);
  }

  for (const tr of state.sunkenTreasures) {
    tr.life -= dtRaw;
    if (Math.hypot(tr.x - p.x, tr.y - p.y) < 36) {
      tr.life = 0;
      p.stones += tr.stones;
      meta.insight += tr.insight;
      p.lifeEarnedInsight += tr.insight;
      saveMeta();
      spawnBurst(tr.x, tr.y, '#ffe27a', 20, 110, 0.55, 3);
      floatText(tr.x, tr.y - 24, `💎 Batık Hazine! +${tr.stones}D Taş`, '#ffe27a', true);
      sfx('coin', p.realm);
    }
  }
  state.sunkenTreasures = state.sunkenTreasures.filter(tr => tr.life > 0);

  // Live auto-lock indicator on nearest enemy
  const wepNow = getEquippedWeapon();
  const liveT = findBestTarget(Math.max(240, (wepNow.range || 68) + 60));
  state.targetId = liveT ? liveT.id : null;

  for (const pr of state.projectiles) {
    // Boomerang return phase for flying swords
    if (pr.boomerang && pr.life < pr.maxLife * 0.45) {
      const dx = p.x - pr.x;
      const dy = p.y - pr.y;
      const d = Math.hypot(dx, dy) || 1;
      const spd = pr.speed || 420;
      pr.vx += ((dx / d) * spd - pr.vx) * Math.min(1, dtRaw * 8);
      pr.vy += ((dy / d) * spd - pr.vy) * Math.min(1, dtRaw * 8);
      pr.ang = Math.atan2(pr.vy, pr.vx);
      if (d < 22) { pr.life = 0; continue; }
    } else if (pr.homing) {
      const tgt = state.entities.find(e => e.id === pr.targetId && e.hp > 0) || findBestTarget(340);
      if (tgt) {
        const dx = tgt.x - pr.x;
        const dy = tgt.y - pr.y;
        const d = Math.hypot(dx, dy) || 1;
        const spd = pr.speed || 420;
        const steer = pr.kind === 'flying_sword' ? 9.5 : 5.5;
        pr.vx += ((dx / d) * spd - pr.vx) * Math.min(1, dtRaw * steer);
        pr.vy += ((dy / d) * spd - pr.vy) * Math.min(1, dtRaw * steer);
        pr.ang = Math.atan2(pr.vy, pr.vx);
      }
    }

    pr.x += pr.vx * dtRaw;
    pr.y += pr.vy * dtRaw;
    pr.life -= dtRaw;
    if (Math.random() < 0.55) state.particles.push({ x: pr.x, y: pr.y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, color: pr.aura, life: 0.22, maxLife: 0.22, size: pr.kind === 'arrow' ? 2 : 3 });
    if (!pr.splitDone && pr.heavy && pr.kind === 'wave' && isOverWater(pr.x, pr.y)) {
      pr.splitDone = true;
      triggerSeaSplit(pr.x, pr.y, pr.ang, 125 + p.realm * 12);
    }
    for (const e of state.entities) {
      if (e.kind === 'merchant' || isAlliedUnit(e) || pr.hitSet.has(e.id)) continue;
      if (Math.hypot(e.x - pr.x, e.y - pr.y) < pr.radius + e.radius) {
        pr.hitSet.add(e.id);
        applyPlayerDamageToEntity(e, pr.dmg, {
          color: pr.aura,
          crit: pr.heavy,
          push: pr.kind === 'arrow' ? 8 : 14,
          armorPierce: pr.armorPierce || 0,
          suffix: pr.explodeLightning ? '⚡' : '',
          chain: pr.explodeLightning && pr.kind !== 'orb',
          lifesteal: !!pr.lifesteal
        });
        if (pr.explodeLightning) {
          spawnLightning(e.x, e.y, pr.aura);
        }
        sfx('hit', p.realm);
        if (!pr.pierce && pr.kind !== 'wave' && !pr.boomerang) {
          pr.life = 0;
          break;
        }
      }
    }
  }
  state.projectiles = state.projectiles.filter(pr => pr.life > 0);

  // Enemy Qi Bolts (fired by hostile Sect Disciples, Rivals, and Bosses)
  for (const ep of state.enemyProjectiles) {
    ep.x += ep.vx * dtRaw;
    ep.y += ep.vy * dtRaw;
    ep.life -= dtRaw;
    if (Math.random() < 0.45) {
      state.particles.push({ x: ep.x, y: ep.y, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, color: ep.color, life: 0.18, maxLife: 0.18, size: 2 });
    }
    if (ep.targetPlayer && !state.pendingRegress) {
      if (Math.hypot(p.x - ep.x, p.y - ep.y) < ep.radius + 14) {
        ep.life = 0;
        enemyStrike({ name: ep.ownerName || 'Ruhsal Mermi', atk: ep.atk }, p);
        continue;
      }
    } else if (ep.clan) {
      for (const o of state.entities) {
        if (o.hp > 0 && o.kind !== 'merchant' && o.clan !== ep.clan && Math.hypot(o.x - ep.x, o.y - ep.y) < ep.radius + o.radius) {
          ep.life = 0;
          o.hp -= ep.atk;
          o.hurt = 0.2;
          spawnBurst(o.x, o.y, ep.color, 6, 55, 0.25, 2);
          break;
        }
      }
    }
  }
  state.enemyProjectiles = state.enemyProjectiles.filter(ep => ep.life > 0);

  // Boss Telegraphed AoE Calamity Zones
  for (const bz of state.bossZones) {
    bz.timer -= dtRaw;
    if (bz.timer <= 0) {
      bz.done = true;
      spawnLightning(bz.x, bz.y, bz.color || '#ff6b47');
      spawnBurst(bz.x, bz.y, bz.color || '#ff6b47', 20, 125, 0.45, 3);
      state.slashes.push({ x: bz.x, y: bz.y, angle: 0, radius: bz.radius, color: bz.color || '#ff6b47', life: 0.3, maxLife: 0.3, ring: true });
      const dp = Math.hypot(p.x - bz.x, p.y - bz.y);
      if (dp < bz.radius && !state.pendingRegress) {
        enemyStrike({ name: bz.ownerName || 'Alem Bossu', atk: bz.atk }, p);
      } else if (dp < bz.radius + 55) {
        floatText(p.x, p.y - 32, '⚡ Boss Alanından Kaçındın!', '#7ef9ff', true);
      }
    }
  }
  state.bossZones = state.bossZones.filter(bz => !bz.done);

  if (admin.pillarsEnabled) {
    for (const pil of state.pillars) {
      if (pil.hp <= 0) continue;
      if (pil.cd > 0) { pil.cd -= dtRaw; continue; }
      const isMySect = !!(meta.sect && meta.sect.id && pil.clan === meta.sect.id);
      let target = null;
      let td = pil.range;
      for (const e of state.entities) {
        if (e.kind === 'beast' || e.kind === 'boss' || ((e.kind === 'clan' || e.kind === 'soldier') && e.clan !== pil.clan)) {
          const d = Math.hypot(e.x - pil.x, e.y - pil.y);
          if (d < td) { td = d; target = e; }
        }
      }
      const clanHostile = !isMySect && state.entities.some(e => e.clan === pil.clan && e.hostile);
      const dp = Math.hypot(p.x - pil.x, p.y - pil.y);
      if (!isMySect && (clanHostile || admin.clanWar) && dp < td && !state.pendingRegress) target = p;
      if (target) {
        pil.cd = 1.8;
        spawnLightning(target.x, target.y - (target === p ? p.z : 0), pil.color, pil.x, pil.y - 34);
        if (target === p) {
          if (p.invulnTimer > 0) {
            p.counterReady = true;
            state.slowMo = 0.35;
            gainQi(18, true);
            floatText(p.x, p.y - 34, '⚡ MÜKEMMEL KAÇINMA!', '#7ef9ff', true);
          } else if (!admin.godMode) {
            const dmg = Math.max(3, pil.atk - Math.floor(p.realm * 1.5));
            p.hp -= dmg;
            p.hurtTimer = 0.25;
            floatText(p.x, p.y - 26, `-${dmg} ⚡`, pil.color);
            if (p.hp > 0) { gainQi(10); floatText(p.x, p.y - 42, 'Beden Arındırma +Qi', '#ffe27a'); }
            else { p.hp = 0; playerDefeated('Yıldırım Sütununda düştün'); }
          } else {
            gainQi(15);
            floatText(p.x, p.y - 36, '⚡ Yıldırım Arındırması!', '#ffe27a');
          }
        } else {
          target.hp -= pil.atk * 1.6;
          target.hurt = 0.22;
        }
      }
    }
  }

  if (admin.infQi) p.qi = p.maxQi;
  if (p.meditating) {
    // Faz 6A: Deliberate, slower cultivation pace (takes patience + veins/pills/combat!)
    const baseRate = 1.05 * Math.pow(1.48, p.realm);
    gainQi(baseRate * (nearVein ? 2.4 : 1.0) * dtRaw);
    p.hp = Math.min(p.maxHp, p.hp + (3 + p.maxHp * 0.03) * dtRaw);
    if ((p.toxicity || 0) > 0) p.toxicity = Math.max(0, p.toxicity - 9 * dtRaw);
    if (Math.random() < 0.32) {
      const a = Math.random() * Math.PI * 2;
      const dist = 36 + Math.random() * 44;
      state.particles.push({ x: p.x + Math.cos(a) * dist, y: p.y + Math.sin(a) * dist, vx: -Math.cos(a) * 65, vy: -Math.sin(a) * 65, color: nearVein ? '#7ef9ff' : data.realms[p.realm].aura, life: 0.45, maxLife: 0.45, size: 3 });
    }
    if (state.gameTime - state.lastQiSfx > 0.55) { sfx('qi', p.realm); state.lastQiSfx = state.gameTime; }
  } else if (nearVein) {
    gainQi(0.35 * Math.pow(1.42, p.realm) * dtRaw);
  }
  updateLivingParties(dtRaw, addChronicle);
  tickAutonomousNpcGrowth(dtRaw, floatText);
  // Slow natural recovery so one scratch doesn't force a meditation break
  if (!state.pendingRegress && p.hp > 0 && p.hp < p.maxHp && !p.meditating && !(p.hurtTimer > 0)) {
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.006 * dtRaw);
  }

  if (p.realm >= 2 && Math.random() < Math.min(0.65, 0.12 * p.realm)) {
    state.particles.push({ x: p.x + (Math.random() - 0.5) * 28, y: p.y - p.z + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 14, vy: -22 - Math.random() * 18, color: data.realms[p.realm].aura, life: 0.55, maxLife: 0.55, size: 2 });
  }

  for (const r of state.resources) if (r.type !== 'vein' && r.amt <= 0) { r.respawn -= dtRaw; if (r.respawn <= 0) r.amt = r.maxAmt; }

  // Heavenly Tribulation (Gök Sınavı) active waves
  if (state.tribulation && state.tribulation.active) {
    const tr = state.tribulation;
    tr.warnTimer -= dtRaw;
    if (tr.warnTimer <= 0) {
      spawnLightning(tr.warnX, tr.warnY, tr.color);
      const dist = Math.hypot(p.x - tr.warnX, p.y - tr.warnY);
      if (dist < 46 && p.invulnTimer <= 0 && p.z < 20 && !admin.godMode) {
        const dmg = Math.max(12, Math.round(p.maxHp * 0.34));
        p.hp -= dmg;
        p.hurtTimer = 0.3;
        floatText(p.x, p.y - 32, `⚡ -${dmg} Gök Yıldırımı!`, '#ff6b6b', true);
        if (p.hp <= 0) {
          p.hp = 0;
          state.tribulation = null;
          playerDefeated('Gök Sınavında düştün');
        }
      } else if (dist < 95) {
        floatText(p.x, p.y - 32, '⚡ Sınavdan Kaçındın!', '#7ef9ff', true);
      }
      if (state.tribulation) {
        tr.strikesLeft--;
        if (tr.strikesLeft <= 0) {
          const targetR = tr.targetRealm;
          state.tribulation = null;
          const insightGain = targetR * 32 + 25;
          meta.insight += insightGain;
          p.lifeEarnedInsight += insightGain;
          saveMeta();
          setRealmStage(targetR, 0, 1, true);
          showBanner('⚡ GÖK SINAVINI GEÇTİN!', 'Yeni Ana Alem! Ruhsal enerjin katlandı!', '#ffe27a');
        } else {
          tr.warnX = p.x + (Math.random() - 0.5) * 44;
          tr.warnY = p.y + (Math.random() - 0.5) * 44;
          tr.warnTimer = 0.95;
        }
      }
    }
  }

  const deadIds = new Set();
  for (const e of state.entities) {
    if (e.kind === 'merchant') { e.anim += dtRaw; continue; }
    if (e.kind === 'caravan') {
      e.anim += dtRaw;
      const dest = e.goingToB ? e.routeB : e.routeA;
      if (dest) {
        const dx = dest.x - e.x;
        const dy = dest.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 35) e.goingToB = !e.goingToB;
        else {
          e.x += (dx / d) * (e.spd || 46) * dtRaw;
          e.y += (dy / d) * (e.spd || 46) * dtRaw;
          if (Math.abs(dx) > 2) e.facing = dx > 0 ? 1 : -1;
        }
      }
      continue;
    }
    if (e.kind === 'dummy') { e.anim += dtRaw; if (e.hurt > 0) e.hurt -= dtRaw; continue; }
    e.anim += dtRaw;
    if (e.hurt > 0) e.hurt -= dtRaw;
    if (e.cd > 0) e.cd -= dtRaw;
    if (e.specialCd > 0) e.specialCd -= dtRaw;
    if (e.stun > 0) { e.stun -= dtRaw; e.windup = 0; if (e.hp > 0) continue; }
    if (e.hp <= 0) {
      deadIds.add(e.id);
      if (state.manualTargetId === e.id) state.manualTargetId = null;
      if (e.lastHitByPlayer) {
        const crime = handlePlayerMurderCrime(e);
        if (crime) {
          addLog(`☠️ CİNAYET! ${e.name} öldürüldü · +${formatStones(crime.bountyAdd)} Kelle Ödülü · ${crime.witnesses} tanık!`);
          showBanner('🚨 CİNAYET & KELLE ÖDÜLÜ!', `${e.name} katledildi! Muhafızlar alarma geçti (+${formatStones(crime.bountyAdd)} Ödül)`, '#ff4757');
        }
      }
      spawnEnemyLootDrops(e);
      meta.insight += e.insight || 6;
      p.lifeEarnedInsight += e.insight || 6;
      p.lifeBeasts++;
      meta.totalBeasts++;
      if (meta.activeNpcQuest && meta.activeNpcQuest.type === 'hunt' && (e.kind === 'beast' || e.kind === 'boss')) {
        meta.activeNpcQuest.progress = Math.min(meta.activeNpcQuest.target, (meta.activeNpcQuest.progress || 0) + 1);
        if (meta.activeNpcQuest.progress >= meta.activeNpcQuest.target) {
          addLog(`📜 Görev tamam! ${meta.activeNpcQuest.npcName} ile konuşup ödülünü al!`);
        }
      }
      {
        const eLv = getGlobalLevel(e.realm || 0, e.tier || 0, e.level || 1);
        const pLv = getGlobalLevel(p.realm, p.tier, p.level);
        const ratio = Math.max(0.15, Math.min(2.5, eLv / Math.max(1, pLv)));
        const essence = Math.max(1, Math.round(p.maxQi * (e.kind === 'boss' ? 0.65 : 0.09) * ratio));
        p.qi = Math.min(p.maxQi * 1.25, p.qi + essence);
        floatText(e.x, e.y - 36, `+${formatNum(essence)} Qi Özü`, '#56e3c2');
      }
      if (e.lastHitByPlayer && !e.isInvader && !e.isCitizen && !e.isRefugee && (e.isRival || e.isPartyLeader || e.role === 'commander')) {
        if (e.isRival) {
          meta.sectMissionsDone = (meta.sectMissionsDone || 0) + 1;
          addSectContrib(35);
        }
        const capLv = getGlobalLevel(e.realm || 0, e.tier || 0, e.level || 1);
        if (uiHooks.openPrisonerModal) {
          uiHooks.openPrisonerModal({ name: e.name, level: capLv });
        }
      } else if (e.kind === 'boss') {
        meta.bossesSlain = (meta.bossesSlain || 0) + 1;
        addSectContrib(50);
        showBanner(`🐉 ${e.name} YENİLDİ!`, 'Yere Efsanevi Ganimet & Silah düştü!', e.color || '#ffe27a');
        addChronicle(`🐉 Alem Bossu ${e.name} bir yetiştirici tarafından yenildi!`);
      } else if (e.isInvader) {
        addSectContrib(25);
        if (e.lastHitByPlayer && e.isPartyLeader) {
          unlockNextConspiracyClue(e.name);
        }
        if (e.isHqBoss && e.hqBaseId) {
          const hq = (state.outerBases || []).find(b => b.id === e.hqBaseId && !b.destroyed);
          if (hq) {
            hq.destroyed = true;
            hq.hp = 0;
            p.stones = (p.stones || 0) + 350;
            spawnBurst(hq.x, hq.y, '#ffe27a', 45, 220, 0.9, 5);
            showBanner(`💥 ${hq.name.toUpperCase()} YOK EDİLDİ!`, 'Top menzili dışındaki düşman karargahı çöktü! (+3O 50D Ruh Taşı)', '#ffe27a');
            addChronicle(`💥 ${hq.name} yok edildi — o sektördeki organize istila akınları durdu!`);
            saveRun();
          }
        }
        if (e.lastHitByPlayer) addLog(`🛸 ${e.isVoidDemon ? 'Boşluk İblisi' : 'Gök Gözcüsü'} ${e.name} yok edildi!`);
      } else if (meta.sect && meta.sect.id && e.lastHitByPlayer) {
        addSectContrib(5);
      }
      // Nearby NPCs genuinely react to deaths around them!
      const wasHostile = !!(e.hostile || e.isInvader || e.kind === 'beast' || e.kind === 'boss');
      for (const witness of state.entities) {
        if (witness === e || witness.hp <= 0 || witness.kind === 'beast' || witness.kind === 'boss' || witness.isInvader) continue;
        if (Math.hypot(witness.x - e.x, witness.y - e.y) < 340) {
          if (wasHostile) {
            if (Math.random() < 0.45) sayNpc(witness, e.isVoidDemon ? '🔥 Boşluk İblisi temizlendi!' : '✨ Harika vuruş! Tehlike geçti!', 3.2);
          } else if (witness.clan === e.clan || witness.isGuard || witness.isBorderGuard) {
            sayNpc(witness, '💢 Kardeşimiz düştü! Hattı bırakmayın!', 3.8, true);
          }
        }
      }
      saveMeta();
      spawnBurst(e.x, e.y, '#ffe27a', e.kind === 'boss' ? 32 : 18, 120, 0.55, 3);
      if (e.lastHitByPlayer) {
        floatText(e.x, e.y - 20, `⚔ Zafer!`, '#8ee8ff', false);
        addLog(`⚔ ${e.name} yenildi!`);
        sfx('coin', p.realm);
      }
      continue;
    }

    if (e.speechT > 0) e.speechT = Math.max(0, e.speechT - dtRaw);
    if (e.alertTimer > 0) {
      e.alertTimer = Math.max(0, e.alertTimer - dtRaw);
      if (e.alertTimer <= 0) e.alertTargetId = null;
    }

    let target = null;
    let td = 9999;
    const allied = isAlliedUnit(e);
    if (e.kind === 'beast' || e.kind === 'boss') {
      const dp = Math.hypot(p.x - e.x, p.y - e.y);
      const playerInSafe = Math.hypot(p.x - START_X, p.y - START_Y) < 140;
      const homeD = Math.hypot(e.x - e.homeX, e.y - e.homeY);
      const aggro = e.kind === 'boss' ? 280 : 175;
      if (dp < aggro && homeD < (e.kind === 'boss' ? 540 : 460) && !state.pendingRegress && !playerInSafe) { target = p; td = dp; }
      for (const o of state.entities) if ((o.kind === 'clan' || o.kind === 'soldier')) { const d2 = Math.hypot(o.x - e.x, o.y - e.y); if (d2 < 140 && d2 < td) { target = o; td = d2; } }
    } else if ((e.kind === 'clan' || e.kind === 'soldier') && !e.isCivilian) {
      // Honor active mutual-defense help call from nearby allies or fleeing civilians!
      if (e.alertTargetId && !(e.isCompanion && state.squadOrder === 'retreat')) {
        const at = state.entities.find(x => x.id === e.alertTargetId && x.hp > 0);
        if (at && Math.hypot(at.x - e.x, at.y - e.y) < 560) {
          target = at;
          td = Math.hypot(at.x - e.x, at.y - e.y);
        } else {
          e.alertTargetId = null;
        }
      }
      if (e.hostile && !allied) {
        const dp = Math.hypot(p.x - e.x, p.y - e.y);
        if (dp < 240 && dp < td) { target = p; td = dp; }
      }
      const myFac = state.factions.find(f => f.id === e.clan);
      for (const o of state.entities) {
        if ((o.kind === 'clan' || o.kind === 'soldier') && o.clan !== e.clan && !o.isCivilian) {
          const isInvaderClash = (e.isInvader && !o.isInvader) || (!e.isInvader && o.isInvader);
          const isRival = isInvaderClash || admin.clanWar || (myFac && myFac.atWarWith === o.clan);
          if (isRival) {
            const d2 = Math.hypot(o.x - e.x, o.y - e.y);
            const detectR = admin.clanWar ? 900 : (e.isBorderGuard && o.isInvader) ? 560 : isInvaderClash ? 380 : 320;
            if (d2 < detectR && d2 < td) { target = o; td = d2; }
          }
        }
        if (o.kind === 'beast' || o.kind === 'boss' || (e.isCompanion && o.hostile && !isAlliedUnit(o))) {
          if (e.isCompanion && state.squadOrder === 'retreat') continue;
          const agg = e.isCompanion && state.squadOrder === 'charge' ? 440 : (allied || e.isGuard ? 265 : 155);
          const d2 = Math.hypot(o.x - e.x, o.y - e.y);
          if (d2 < agg && d2 < td) { target = o; td = d2; }
        }
      }
      // Shout & rally nearby allies when first spotting an invader/Void Demon/beast!
      if (target && target !== p && !e.isInvader && (e.shoutCd || 0) <= 0) {
        e.shoutCd = 11;
        const alertMsg = target.isVoidDemon
          ? '👹 Boşluk İblisi! Safları sıklaştırın!'
          : target.isInvader
            ? '🛡️ İstilacılar burada! Yardıma gelin!'
            : '⚔️ Tehdit tespit edildi, saldırın!';
        broadcastNpcAlert(e, target, alertMsg);
      }
      if (e.shoutCd > 0) e.shoutCd = Math.max(0, e.shoutCd - dtRaw);
    }

    // Kovalama sınırı: düşman oyuncuyu en fazla ~7 sn kovalar, sonra 9 sn pes eder; evinden çok uzaklaşmaz
    if (!e.isCompanion && !allied) {
      e.giveUp = Math.max(0, (e.giveUp || 0) - dtRaw);
      if (target === p) {
        const hx = e.homeX != null ? e.homeX : e.x, hy = e.homeY != null ? e.homeY : e.y;
        const far = Math.hypot(e.x - hx, e.y - hy) > (e.isInvader ? 900 : e.kind === 'boss' ? 540 : 420);
        if (e.giveUp > 0 || far) { target = null; td = 9999; if (far) e.giveUp = Math.max(e.giveUp, 6); }
        else {
          e.chaseT = (e.chaseT || 0) + dtRaw;
          if (e.chaseT > 7 && td > 70) { e.giveUp = 9; e.chaseT = 0; target = null; td = 9999; }
        }
      } else { e.chaseT = Math.max(0, (e.chaseT || 0) - dtRaw * 2); }
      if (!target && e.homeX != null && !e.isInvader && e.giveUp > 0 && (e.kind === "beast" || e.kind === "boss" || e.hostile)) {
        const hd = Math.hypot(e.x - e.homeX, e.y - e.homeY);
        if (hd > 60) { const sp = (e.spd || 60) * 0.8 * dtRaw; e.x += (e.homeX - e.x) / hd * sp; e.y += (e.homeY - e.y) / hd * sp; }
      }
    }

    // Active Healer & Companion Skills (Bilge Ana heals player AND wounded allies, Demirhan calls lightning, Aybike wind slash!)
    if (e.isCompanion || e.npcKey === 'aunt_su') {
      e.skillCd = Math.max(0, (e.skillCd || 0) - dtRaw);
      if (e.npcKey === 'aunt_su' && e.skillCd <= 0) {
        if (p.hp < p.maxHp * 0.85 && Math.hypot(p.x - e.x, p.y - e.y) < 300) {
          e.skillCd = 6.5;
          const heal = Math.max(10, Math.round(p.maxHp * 0.16));
          p.hp = Math.min(p.maxHp, p.hp + heal);
          spawnBurst(p.x, p.y - 8, '#56e3c2', 14, 70, 0.45, 3);
          floatText(p.x, p.y - 34, `+${formatNum(heal)} 💚 Bilge Ana Şifası`, '#56e3c2', true);
          sayNpc(e, '💚 Dayan, yaranı sarıyorum!', 3.2);
          sfx('qi', p.realm);
        } else {
          // Also heal any wounded nearby friendly ally!
          const hurtAlly = state.entities.find(o => o !== e && o.hp > 0 && o.hp < o.maxHp * 0.72 && (o.isCompanion || o.clan === e.clan || o.isBorderGuard) && Math.hypot(o.x - e.x, o.y - e.y) < 280);
          if (hurtAlly) {
            e.skillCd = 6.5;
            const heal = Math.max(10, Math.round(hurtAlly.maxHp * 0.22));
            hurtAlly.hp = Math.min(hurtAlly.maxHp, hurtAlly.hp + heal);
            spawnBurst(hurtAlly.x, hurtAlly.y - 8, '#56e3c2', 12, 60, 0.4, 2.5);
            sayNpc(e, `💚 ${hurtAlly.name.split(' ')[0]}, şifa gönderdim!`, 3.2);
          }
        }
      } else if (e.isCompanion && target && target !== p && e.skillCd <= 0 && Math.hypot(target.x - e.x, target.y - e.y) < 220) {
        if (e.npcKey === 'lin_feng') {
          e.skillCd = 4.5;
          spawnLightning(target.x, target.y, '#f6c445');
          target.hp -= Math.round(e.atk * 1.6);
          target.hurt = 0.25;
          sayNpc(e, '⚡ Altın Yıldırım Kılıcı!', 2.6);
        } else if (e.npcKey === 'lin_mei') {
          e.skillCd = 4.0;
          state.slashes.push({ x: target.x, y: target.y, angle: 0, radius: 52, color: '#56e3c2', life: 0.28, maxLife: 0.28, ring: true });
          target.hp -= Math.round(e.atk * 1.45);
          target.hurt = 0.22;
          sayNpc(e, '🗡️ Rüzgar Kesiği!', 2.6);
        }
      }
    }

    // Self-Preservation AI: Injured non-boss human cultivators/guards/companions retreat briefly & meditate to heal!
    const canSelfHeal = (e.kind === 'clan' || e.kind === 'soldier') && !e.isCivilian && !e.isInvader && !e.isHqBoss;
    if (canSelfHeal) {
      const hpRatio = e.hp / Math.max(1, e.maxHp);
      if (!e.retreatHealing && hpRatio < 0.28 && target) {
        e.retreatHealing = true;
        e.windup = 0;
        sayNpc(e, '🩹 Yaralandım! Geri çekilip Qi topluyorum!', 3.6, true);
      } else if (e.retreatHealing && hpRatio >= 0.62) {
        e.retreatHealing = false;
        sayNpc(e, '⚡ Qi topladım, savaşa dönüyorum!', 2.8);
      }
    }
    if (e.retreatHealing) {
      e.meditating = true;
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.11 * dtRaw);
      if (Math.random() < 0.28) {
        state.particles.push({ x: e.x + (Math.random() - 0.5) * 18, y: e.y + 4, vx: 0, vy: -24, color: '#56e3c2', life: 0.45, maxLife: 0.45, size: 2.5 });
      }
      if (target) {
        const rx = e.x - target.x;
        const ry = e.y - target.y;
        const rd = Math.hypot(rx, ry) || 1;
        if (rd < 175) {
          const nx = e.x + (rx / rd) * (e.spd || 75) * 0.95 * dtRaw;
          const ny = e.y + (ry / rd) * (e.spd || 75) * 0.95 * dtRaw;
          if (isOnLand(nx, ny)) { e.x = nx; e.y = ny; }
          e.facing = rx >= 0 ? 1 : -1;
        }
      }
      continue;
    }
    e.meditating = false;

    if (target) {
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.facing = dx > 0 ? 1 : -1;

      // Multi-Phase Realm Boss AI (Faz 1 -> Faz 2 Öfke <= 60% -> Faz 3 Kıyamet <= 25%)
      if (e.kind === 'boss') {
        const hpFrac = e.hp / Math.max(1, e.maxHp);
        const curPhase = e.bossPhase || 1;
        if (curPhase < 2 && hpFrac <= 0.6) {
          e.bossPhase = 2;
          e.atk = Math.round(e.atk * 1.18);
          e.spd = Math.round(e.spd * 1.15);
          state.camera.shake = Math.max(state.camera.shake, 10);
          spawnBurst(e.x, e.y, e.color || '#ff7847', 28, 150, 0.6, 4);
          showBanner(`🔥 ${e.name} — FAZ II: ÖFKE!`, 'Saldırı & Hız arttı! Çoklu alan saldırılarına dikkat et!', e.color || '#ff7847');
        } else if (curPhase < 3 && hpFrac <= 0.25) {
          e.bossPhase = 3;
          e.atk = Math.round(e.atk * 1.2);
          state.camera.shake = Math.max(state.camera.shake, 14);
          spawnLightning(e.x, e.y, '#ff5b5b');
          showBanner(`💀 ${e.name} — FAZ III: KIYAMET!`, 'Boss son gücünü açtı ve 2 Muhafız Ruhu çağırdı!', '#ff5b5b');
          for (let g = 0; g < 2; g++) {
            const angG = g * Math.PI + 0.5;
            spawnBeast('serpent', e.x + Math.cos(angG) * 75, e.y + Math.sin(angG) * 75, Math.max(1, getGlobalLevel(e.realm, e.tier, e.level) - 6));
          }
        }
        const phase = e.bossPhase || 1;
        if (target === p && (e.specialCd || 0) <= 0 && d < 340) {
          e.specialCd = phase === 3 ? 3.5 : phase === 2 ? 4.0 : 4.6;
          const zones = phase;
          for (let z = 0; z < zones; z++) {
            const ox = z === 0 ? 0 : (Math.random() - 0.5) * 140;
            const oy = z === 0 ? 0 : (Math.random() - 0.5) * 140;
            state.bossZones.push({
              x: p.x + ox,
              y: p.y + oy,
              radius: phase === 3 ? 72 : 66,
              timer: 1.05 + z * 0.22,
              maxTimer: 1.05 + z * 0.22,
              atk: Math.round(e.atk * (phase === 3 ? 1.45 : 1.35)),
              color: e.color || '#ff6b47',
              ownerName: e.name
            });
          }
          if (phase >= 2) {
            const bolts = phase === 3 ? 6 : 4;
            for (let b = 0; b < bolts; b++) {
              const ba = (b / bolts) * Math.PI * 2 + state.gameTime;
              state.enemyProjectiles.push({
                x: e.x,
                y: e.y - 6,
                vx: Math.cos(ba) * 235,
                vy: Math.sin(ba) * 235,
                radius: 8,
                atk: Math.round(e.atk * 0.8),
                color: e.color || '#ff6b47',
                life: 1.4,
                targetPlayer: true,
                ownerName: e.name
              });
            }
          }
          floatText(e.x, e.y - 54, phase === 3 ? '💀 KIYAMET NOVASI!' : phase === 2 ? '🔥 ÖFKE ÇEMBERİ!' : '🔥 ALAN SALDIRISI!', e.color || '#ff6b47', true);
        }
      }

      // Sect Disciples & Rivals fire ranged Qi Bolts when target is at mid-range
      if (e.kind === 'clan' && d > 95 && d < 250 && e.cd <= 0 && !(e.windup > 0)) {
        e.cd = 1.9;
        const spd = 255;
        state.enemyProjectiles.push({
          x: e.x,
          y: e.y - 6,
          vx: (dx / d) * spd,
          vy: (dy / d) * spd,
          radius: 7,
          atk: Math.round(e.atk * 0.85),
          color: e.color || '#5cc8ff',
          life: 1.2,
          targetPlayer: target === p,
          clan: e.clan,
          ownerName: e.name
        });
      }

      if (d > e.radius + 20 && !(e.windup > 0)) {
        // Smart flanking weave for human combatants instead of robotic straight-line charging!
        const isMartial = e.kind === 'clan' || e.kind === 'soldier';
        const strafe = isMartial ? Math.sin(state.gameTime * 3.1 + (e.anim || 0)) * 0.34 : 0;
        const ux = dx / d;
        const uy = dy / d;
        const mvx = ux - uy * strafe;
        const mvy = uy + ux * strafe;
        const mLen = Math.hypot(mvx, mvy) || 1;
        const nx = e.x + (mvx / mLen) * e.spd * dtRaw;
        const ny = e.y + (mvy / mLen) * e.spd * dtRaw;
        if (e.kind === 'boss' || e.kind === 'clan' || isOnLand(nx, ny)) {
          e.x = nx;
          e.y = ny;
        }
      } else if (e.cd <= 0 && !(e.windup > 0)) {
        // Telegraph: enemies wind up before striking so the player can dash / jump away
        e.windup = e.kind === 'boss' ? 0.62 : 0.4;
        e.windupMax = e.windup;
      }
      if (e.windup > 0) {
        e.windup -= dtRaw;
        if (e.windup <= 0) {
          e.windup = 0;
          e.cd = e.kind === 'boss' ? 1.35 : 1.1;
          const reach = Math.hypot(target.x - e.x, target.y - e.y);
          if (reach <= e.radius + (e.kind === 'boss' ? 58 : 36)) enemyStrike(e, target);
          else if (target === p) floatText(p.x, p.y - 30, 'Kaçındın!', '#7ef9ff');
        }
      }
    } else if (e.isCompanion && e.task && e.task !== 'follow' && state.squadOrder !== 'retreat') {
      // Verilen görevi kendi başına yürüt
      e.windup = 0;
      const tp = e.taskPos || { x: e.homeX || e.x, y: e.homeY || e.y };
      e.taskT = (e.taskT || 0) + dtRaw;
      let gx = tp.x, gy = tp.y;
      if (e.task === 'hunt' || e.task === 'scout') {
        e.wanderT -= dtRaw;
        if (e.wanderT <= 0 || !e.wpt) {
          e.wanderT = 3 + Math.random() * 3;
          const R = e.task === 'scout' ? 900 : 320;
          const a = Math.random() * Math.PI * 2;
          e.wpt = { x: tp.x + Math.cos(a) * R * Math.random(), y: tp.y + Math.sin(a) * R * Math.random() };
        }
        gx = e.wpt.x; gy = e.wpt.y;
      } else if (e.task === 'gather') {
        gx = tp.x + Math.cos(e.taskT * 0.5) * 40; gy = tp.y + Math.sin(e.taskT * 0.5) * 30;
      }
      const dx = gx - e.x, dy = gy - e.y, dd2 = Math.hypot(dx, dy) || 1;
      if (dd2 > 10) {
        const sp = e.spd * (e.task === 'guard' ? 0.9 : 0.7);
        e.x += (dx / dd2) * sp * dtRaw; e.y += (dy / dd2) * sp * dtRaw;
        if (Math.abs(dx) > 3) e.facing = dx > 0 ? 1 : -1;
      }
      const every = e.task === 'guard' ? 1e9 : e.task === 'scout' ? 35 : 25;
      if (e.taskT > every) {
        e.taskT = 0;
        const lvC = getGlobalLevel(e.realm || 0, e.tier || 0, e.level || 1);
        if (e.task === 'hunt') { const v = 6 + lvC * 2; p.stones += v; floatText(e.x, e.y - 30, `+${v} 💎 (${e.name} avdan)`, '#ffe27a'); }
        else if (e.task === 'gather') { if (Math.random() < 0.5) { p.inv.herb = (p.inv.herb || 0) + 1; floatText(e.x, e.y - 30, '+1 🌿', '#7ef5aa'); } else { const v = 4 + lvC; p.stones += v; floatText(e.x, e.y - 30, `+${v} 💎`, '#ffe27a'); } }
        else if (e.task === 'scout') { addSectContrib(6); floatText(e.x, e.y - 30, '+6 Katkı (keşif)', '#8ee8ff'); }
      }
    } else if (e.isCompanion) {
      e.windup = 0;
      const ord = state.squadOrder || 'follow';
      if (ord === 'retreat') {
        // Disengage & rapidly heal while staying behind player
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.14 * dtRaw);
        const rx = p.x - p.facing * 75;
        const ry = p.y + 24;
        const dx = rx - e.x;
        const dy = ry - e.y;
        const dp = Math.hypot(dx, dy) || 1;
        if (dp > 16) {
          const sp = Math.max(e.spd * 1.25, (data.realms[p.realm]?.spd || 105) * 1.05);
          e.x += (dx / dp) * sp * dtRaw;
          e.y += (dy / dp) * sp * dtRaw;
          if (Math.abs(dx) > 3) e.facing = dx > 0 ? 1 : -1;
        }
      } else if (ord === 'hold' && state.holdPos) {
        const dx = state.holdPos.x - e.x;
        const dy = state.holdPos.y - e.y;
        const dp = Math.hypot(dx, dy) || 1;
        if (dp > 44) {
          e.x += (dx / dp) * e.spd * dtRaw;
          e.y += (dy / dp) * e.spd * dtRaw;
          if (Math.abs(dx) > 3) e.facing = dx > 0 ? 1 : -1;
        }
      } else {
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const dp = Math.hypot(dx, dy) || 1;
        if (dp > 620) {
          e.x = p.x - p.facing * 45;
          e.y = p.y + 18;
        } else if (dp > 72) {
          const sp = Math.max(e.spd * 1.15, (data.realms[p.realm]?.spd || 105) * 0.96);
          e.x += (dx / dp) * sp * dtRaw;
          e.y += (dy / dp) * sp * dtRaw;
          if (Math.abs(dx) > 3) e.facing = dx > 0 ? 1 : -1;
        }
      }
    } else if (e.isInvader && e.marchTargetX != null) {
      e.windup = 0;
      const mdx = e.marchTargetX - e.x;
      const mdy = e.marchTargetY - e.y;
      const md = Math.hypot(mdx, mdy) || 1;
      if (md > 55) {
        const msp = (e.spd || 85) * 0.85;
        e.x += (mdx / md) * msp * dtRaw;
        e.y += (mdy / md) * msp * dtRaw;
        if (Math.abs(mdx) > 3) e.facing = mdx > 0 ? 1 : -1;
      } else {
        // Reached target settlement/zone: patrol & raid locally
        e.homeX = e.marchTargetX;
        e.homeY = e.marchTargetY;
        e.marchTargetX = null;
        e.marchTargetY = null;
      }
    } else if (e.isCivilian) {
      e.windup = 0;
      // Outer-world refugees first crawl/squeeze through the Ice Wall crack, then limp toward shelter
      if (e.isRefugee && (e.crawlingT || 0) > 0) {
        e.crawlingT = Math.max(0, e.crawlingT - dtRaw);
        const tx = e.shelterX != null ? e.shelterX : e.homeX;
        const ty = e.shelterY != null ? e.shelterY : e.homeY;
        const dx = tx - e.x;
        const dy = ty - e.y;
        const dd = Math.hypot(dx, dy) || 1;
        const crawlSpd = (e.spd || 46) * 0.36;
        e.x += (dx / dd) * crawlSpd * dtRaw;
        e.y += (dy / dd) * crawlSpd * dtRaw;
        e.facing = dx >= 0 ? 1 : -1;
        if (Math.random() < 0.14) {
          state.particles.push({ x: e.x, y: e.y + 4, vx: (Math.random() - 0.5) * 14, vy: -8 - Math.random() * 10, color: '#bfefff', life: 0.4, maxLife: 0.4, size: 2.5 });
        }
        e.chatCd = Math.max(0, (e.chatCd || 0) - dtRaw);
        if (e.chatCd <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < 380) {
          e.chatCd = 5.5;
          floatText(e.x, e.y - 24, '🥶 Sürünerek geçtim… duvar kapanıyor!', '#bfefff');
        }
        continue;
      }
      // Check for nearby threat (beasts or invaders) -> civilians & refugees flee TOWARD nearest Guard/Town & call for help!
      let threat = null;
      for (const o of state.entities) {
        if (o.hp > 0 && (o.kind === 'beast' || o.kind === 'boss' || o.isInvader)) {
          if (Math.hypot(o.x - e.x, o.y - e.y) < 210) { threat = o; break; }
        }
      }
      if (threat) {
        // Find nearest friendly Guard or Town Hall to run toward instead of blindly running into water!
        let safeX = e.homeX != null ? e.homeX : e.x + (e.x - threat.x);
        let safeY = e.homeY != null ? e.homeY : e.y + (e.y - threat.y);
        let bestGuardD = 420;
        for (const g of state.entities) {
          if (g.hp > 0 && (g.isGuard || g.isBorderGuard || g.isCompanion)) {
            const gd = Math.hypot(g.x - e.x, g.y - e.y);
            if (gd < bestGuardD && Math.hypot(g.x - threat.x, g.y - threat.y) > 40) {
              bestGuardD = gd;
              safeX = g.x;
              safeY = g.y;
            }
          }
        }
        const awayX = e.x - threat.x;
        const awayY = e.y - threat.y;
        const awayD = Math.hypot(awayX, awayY) || 1;
        const toSafeX = safeX - e.x;
        const toSafeY = safeY - e.y;
        const toSafeD = Math.hypot(toSafeX, toSafeY) || 1;
        // Blend away-from-threat + toward-guard/shelter
        const fx = (awayX / awayD) * 0.55 + (toSafeX / toSafeD) * 0.65;
        const fy = (awayY / awayD) * 0.55 + (toSafeY / toSafeD) * 0.65;
        const fd = Math.hypot(fx, fy) || 1;
        const fsp = (e.spd || 56) * 1.48;
        const nx = e.x + (fx / fd) * fsp * dtRaw;
        const ny = e.y + (fy / fd) * fsp * dtRaw;
        if (isOnLand(nx, ny, false)) { e.x = nx; e.y = ny; }
        e.facing = fx >= 0 ? 1 : -1;
        e.chatCd = Math.max(0, (e.chatCd || 0) - dtRaw);
        if (e.chatCd <= 0) {
          e.chatCd = 6.5 + Math.random() * 4;
          const cry = e.isRefugee
            ? '😱 Gök Gözcüleri bizi buldu! Muhafızlar!'
            : (threat.isVoidDemon ? '😱 İmdat! Boşluk İblisi saldırıyor!' : threat.isInvader ? '😱 İmdat! İstilacılar geldi!' : '🏃 Muhafızlar! Canavar saldırıyor!');
          broadcastNpcAlert(e, threat, cry);
        }
      } else if (e.isRefugee && e.shelterX != null && Math.hypot(e.shelterX - e.x, e.shelterY - e.y) > 95) {
        const dx = e.shelterX - e.x;
        const dy = e.shelterY - e.y;
        const dd = Math.hypot(dx, dy) || 1;
        const sp = (e.spd || 46) * 0.85;
        e.x += (dx / dd) * sp * dtRaw;
        e.y += (dy / dd) * sp * dtRaw;
        if (Math.abs(dx) > 2) e.facing = dx > 0 ? 1 : -1;
        e.chatCd = (e.chatCd != null ? e.chatCd : 6) - dtRaw;
        if (e.chatCd <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < 340) {
          e.chatCd = 11 + Math.random() * 7;
          sayNpc(e, pickSituationalNpcLine(e, p), 4.2);
        }
      } else {
        // Dedicated Village Workers (Çiftçi, Çoban, Madenci, Terzi, Demirci) actively tend their work plot!
        const myPlot = e.workPlotId ? (state.villageWorks || []).find(w => w.id === e.workPlotId) : null;
        e.wanderT = (e.wanderT || 0) - dtRaw;
        if (e.wanderT <= 0) {
          if (myPlot && Math.random() < 0.78) {
            e.wanderT = 3.2 + Math.random() * 3.0;
            e.strollX = myPlot.x + (Math.random() - 0.5) * (myPlot.w * 0.72);
            e.strollY = myPlot.y + (Math.random() - 0.5) * (myPlot.h * 0.65);
            e.pauseT = 1.8 + Math.random() * 2.2;
            e.workingAtPlot = true;
          } else {
            e.wanderT = 2.2 + Math.random() * 3.5;
            const R = e.townRadius || 125;
            const a = Math.random() * Math.PI * 2;
            e.strollX = e.homeX + Math.cos(a) * R * (0.25 + Math.random() * 0.75);
            e.strollY = e.homeY + Math.sin(a) * R * (0.25 + Math.random() * 0.75);
            e.pauseT = Math.random() < 0.4 ? 1.4 + Math.random() * 2.0 : 0;
            e.workingAtPlot = false;
          }
        }
        const dpPlayer = Math.hypot(p.x - e.x, p.y - e.y);
        if (dpPlayer < 95) {
          // Turn respectfully to look at the player when they walk up!
          e.facing = p.x >= e.x ? 1 : -1;
        } else if ((e.pauseT || 0) > 0) {
          e.pauseT -= dtRaw;
          // Emit lively work particles when tending a farm, mine, loom, or smithy!
          if (myPlot && e.workingAtPlot && Math.hypot(myPlot.x - e.x, myPlot.y - e.y) < 55 && Math.random() < 0.12) {
            const pCol = myPlot.type === 'mine' ? '#ffe27a' : myPlot.type === 'farm' ? '#a6e66c' : myPlot.type === 'tailor' ? '#f08fb4' : myPlot.type === 'smithy' ? '#ff9f43' : '#f2ece0';
            state.particles.push({ x: e.x + e.facing * 8, y: e.y - 6, vx: (Math.random() - 0.5) * 28, vy: -18 - Math.random() * 18, color: pCol, life: 0.38, maxLife: 0.38, size: 2.2 });
          }
        } else if (e.strollX != null) {
          const sx = e.strollX - e.x;
          const sy = e.strollY - e.y;
          const sd = Math.hypot(sx, sy) || 1;
          if (sd > 6) {
            const sp = (e.spd || 46) * 0.78;
            const nx = e.x + (sx / sd) * sp * dtRaw;
            const ny = e.y + (sy / sd) * sp * dtRaw;
            if (isOnLand(nx, ny, false)) { e.x = nx; e.y = ny; }
            if (Math.abs(sx) > 2) e.facing = sx > 0 ? 1 : -1;
          }
        }
        // Situationally aware ambient speech bubble (knows weather, night, outer-space ships, blackout, player HP & realm!)
        e.chatCd = (e.chatCd != null ? e.chatCd : (4 + Math.random() * 9)) - dtRaw;
        if (e.chatCd <= 0 && dpPlayer < 310) {
          e.chatCd = 13 + Math.random() * 12;
          sayNpc(e, pickSituationalNpcLine(e, p), 4.4);
        }
      }
    } else {
      e.windup = 0;
      const dpPlayer = Math.hypot(p.x - e.x, p.y - e.y);
      // Idle named Clan NPCs, Border Guards & Cultivators: meditate near Qi Veins, face player, and react to live world events!
      if ((e.kind === 'clan' || e.kind === 'soldier') && !e.hostile) {
        e.chatCd = (e.chatCd != null ? e.chatCd : (5 + Math.random() * 8)) - dtRaw;
        if (e.chatCd <= 0 && dpPlayer < 300) {
          e.chatCd = 12 + Math.random() * 12;
          sayNpc(e, pickSituationalNpcLine(e, p), 4.5);
        }
        // Periodically pause and meditate to cultivate Qi instead of pacing blindly!
        e.medCycle = (e.medCycle != null ? e.medCycle : (3 + Math.random() * 6)) - dtRaw;
        if (e.medCycle <= 0) {
          e.idleMed = !e.idleMed;
          e.medCycle = e.idleMed ? (4.5 + Math.random() * 4.5) : (5.0 + Math.random() * 5.0);
        }
        if (e.idleMed && !e.isBorderGuard && dpPlayer > 85) {
          e.meditating = true;
          if (Math.random() < 0.14) {
            state.particles.push({ x: e.x + (Math.random() - 0.5) * 16, y: e.y + 4, vx: 0, vy: -18, color: e.color || '#56e3c2', life: 0.45, maxLife: 0.45, size: 2 });
          }
          continue;
        }
        if (dpPlayer < 105) {
          e.facing = p.x >= e.x ? 1 : -1;
        }
      }
      e.wanderT -= dtRaw;
      if (e.wanderT <= 0) {
        e.wanderT = 1.6 + Math.random() * 2.6;
        const ang = Math.random() * Math.PI * 2;
        const sp = e.spd || 65;
        e.vx = Math.cos(ang) * sp * 0.45;
        e.vy = Math.sin(ang) * sp * 0.45;
        if (Math.hypot(e.x - e.homeX, e.y - e.homeY) > 220) {
          const ha = Math.atan2(e.homeY - e.y, e.homeX - e.x);
          e.vx = Math.cos(ha) * e.spd * 0.55;
          e.vy = Math.sin(ha) * e.spd * 0.55;
        }
      }
      const nx = e.x + e.vx * dtRaw;
      const ny = e.y + e.vy * dtRaw;
      if (isOnLand(nx, ny, false)) {
        e.x = nx;
        e.y = ny;
      } else {
        e.vx = -e.vx;
        e.vy = -e.vy;
      }
      if (Math.abs(e.vx) > 2) e.facing = e.vx > 0 ? 1 : -1;
    }
  }
  if (deadIds.size > 0) {
    state.entities = state.entities.filter(e => !deadIds.has(e.id));
    if (state.redNightActive && !state.entities.some(e => e.isRedNight && e.hp > 0)) {
      state.redNightActive = false;
      meta.redNightCleared = true;
      p.stones += 120;
      meta.insight += 60;
      p.lifeEarnedInsight += 60;
      addSectContrib(40);
      saveMeta();
      sfx('break', p.realm);
      showBanner('🔥 KIZIL GECE PÜSKÜRTÜLDÜ!', 'Kaderi Değiştirdin! +180D Taş · +40 Klan Katkısı', '#ffe27a');
      addChronicle('🔥 Gölge Söğüt Klanı, Kızıl Ocak baskınını püskürterek kaderi değiştirdi!');
    }
    if (state.activeRuinId && !state.entities.some(e => e.isRuinGuard && e.hp > 0)) {
      const ru = (state.ruins || []).find(r => r.id === state.activeRuinId);
      state.activeRuinId = null;
      if (ru) {
        if (!Array.isArray(meta.clearedRuins)) meta.clearedRuins = [];
        if (!meta.clearedRuins.includes(ru.id)) meta.clearedRuins.push(ru.id);
        p.stones += ru.stones;
        meta.insight += ru.insight;
        p.lifeEarnedInsight += ru.insight;
        p.inv.foundation_elixir = (p.inv.foundation_elixir || 0) + 1;
        p.inv.sword_manual = (p.inv.sword_manual || 0) + 1;
        addSectContrib(30);
        saveMeta();
        sfx('break', p.realm);
        showBanner(`💎 ${ru.name} FETHEDİLDİ!`, `+${formatStones(ru.stones)} Taş · +1 İksir & +1 Kılıç Parşömeni!`, '#ffe27a');
        addChronicle(`🕳️ ${ru.name} fethedildi ve kadim hazinesi alındı!`);
      }
    }
    if (state.activeConquestId && !state.entities.some(e => e.conquestFactionId === state.activeConquestId && e.hp > 0)) {
      const fac = (state.factions || []).find(f => f.id === state.activeConquestId);
      state.activeConquestId = null;
      if (fac) {
        if (!Array.isArray(meta.conqueredFactions)) meta.conqueredFactions = [];
        if (!meta.conqueredFactions.includes(fac.id)) meta.conqueredFactions.push(fac.id);
        fac.relation = 'Fethedildi (Haraç)';
        p.stones += 150;
        meta.insight += 60;
        p.lifeEarnedInsight += 60;
        addSectContrib(50);
        saveMeta();
        sfx('break', p.realm);
        showBanner(`👑 ${fac.name} FETHEDİLDİ!`, '+200D Taş · Her 5 günde +25D Haraç Geliri!', '#f6c445');
        addChronicle(`👑 ${fac.name} fethedildi ve düzenli haraç bağlandı!`);
      }
    }
  }

  state.spawnTimer += dtRaw;
  if (state.spawnTimer > 12) {
    state.spawnTimer = 0;
    if (state.entities.filter(e => e.kind === 'beast').length < 16) {
      const pool = ['fox', 'fox', 'serpent', 'tortoise', 'tiger'];
      const a = Math.random() * Math.PI * 2;
      const r = 240 + Math.random() * (ICE_WALL_INNER - 360);
      const bx = Math.cos(a) * r;
      const by = Math.sin(a) * r;
      if (isOnLand(bx, by, false)) spawnBeast(pool[Math.floor(Math.random() * pool.length)], bx, by);
    }
  }

  // Automatic minor breakthroughs (levels 1-8). Tier / realm breakthroughs still need the player.
  if (!state.pendingRegress && p.level < 9 && p.qi >= p.maxQi && !(state.tribulation && state.tribulation.active)) {
    tryBreakthrough(false);
  }

  // Keep the area around the player alive: top up nearby beasts
  state.localSpawnTimer = (state.localSpawnTimer || 0) + dtRaw;
  if (state.localSpawnTimer > 5) {
    state.localSpawnTimer = 0;
    const beasts = state.entities.filter(e => e.kind === 'beast');
    const near = beasts.filter(e => Math.hypot(e.x - p.x, e.y - p.y) < 900).length;
    if (near < 6 && beasts.length < 40) {
      for (let tries = 0; tries < 8; tries++) {
        const a = Math.random() * Math.PI * 2;
        const r = 480 + Math.random() * 380;
        const bx = p.x + Math.cos(a) * r;
        const by = p.y + Math.sin(a) * r;
        if (Math.hypot(bx - START_X, by - START_Y) > 260 && isOnLand(bx, by, false)) {
          const pool = ['fox', 'fox', 'serpent', 'tortoise', 'tiger'];
          spawnBeast(pool[Math.floor(Math.random() * pool.length)], bx, by);
          break;
        }
      }
    }
  }

  for (const pt of state.particles) { pt.x += pt.vx * dtRaw; pt.y += pt.vy * dtRaw; pt.life -= dtRaw; }
  state.particles = state.particles.filter(pt => pt.life > 0);
  for (const s of state.slashes) s.life -= dtRaw;
  state.slashes = state.slashes.filter(s => s.life > 0);
  for (const l of state.lightnings) l.life -= dtRaw;
  state.lightnings = state.lightnings.filter(l => l.life > 0);
  for (const f of state.fissures) f.life -= dtRaw;
  state.fissures = state.fissures.filter(f => f.life > 0);
  for (const ss of state.seaSplits) ss.life -= dtRaw;
  state.seaSplits = state.seaSplits.filter(ss => ss.life > 0);
  for (const a of state.afterimages) a.life -= dtRaw;
  state.afterimages = state.afterimages.filter(a => a.life > 0);
  for (const f of state.floatingTexts) { f.y += f.vy * dtRaw; f.vy *= 0.94; f.life -= dtRaw; }
  state.floatingTexts = state.floatingTexts.filter(f => f.life > 0);

  if (state.logs && state.logs.length) {
    const prevLen = state.logs.length;
    for (const lg of state.logs) lg.t -= dtRaw;
    state.logs = state.logs.filter(lg => lg.t > 0);
    if (state.logs.length !== prevLen) {
      const box = document.getElementById('log-box');
      if (box) box.innerHTML = state.logs.map(l => `<div class="log-line">${l.msg}</div>`).join('');
    }
  }

  updateLootDrops(dtRaw);
  updateInvasions(dtRaw);
  updateWallCannons(dtRaw);
  updateOuterBases(dtRaw);
  updateFormations(dtRaw);
  updateCommTowers(dtRaw);
  updateVillageWorks(dtRaw);
  updateStorySocial(dtRaw, ev => uiHooks.openStoryEventModal && uiHooks.openStoryEventModal(ev));
  updateSettlementLife(dtRaw);
}

// ==================== PHYSICAL GROUND LOOT DROPS (WEAPONS, PILLS, HERBS, STONES) ====================
let nextLootId = 1;
export function spawnLootDrop(x, y, drop) {
  const ang = Math.random() * Math.PI * 2;
  const spd = 42 + Math.random() * 68;
  if (!state.lootDrops) state.lootDrops = [];
  state.lootDrops.push({
    id: nextLootId++,
    x,
    y,
    z: 6,
    vz: 85 + Math.random() * 45,
    vx: Math.cos(ang) * spd,
    vy: Math.sin(ang) * spd,
    life: 45,
    ...drop
  });
  if (state.lootDrops.length > 90) state.lootDrops.shift();
}

export function spawnEnemyLootDrops(e) {
  const stones = Math.max(1, e.stones || 5);
  spawnLootDrop(e.x, e.y, {
    kind: 'stones',
    amt: stones,
    ico: '💎',
    color: '#ffe27a',
    rarity: stones >= 60 ? 'epic' : 'common',
    label: `+${formatStones(stones)}`
  });
  if (e.herbs || Math.random() < 0.42) {
    const hAmt = Math.max(1, e.herbs || 1);
    spawnLootDrop(e.x, e.y, {
      kind: 'item',
      itemId: 'herb',
      amt: hAmt,
      ico: '🌿',
      color: '#64de80',
      rarity: 'common',
      label: `Ruhsal Ot ×${hAmt}`
    });
  }
  const isSpecial = e.kind === 'boss' || e.isInvader || e.isRival || e.role === 'commander';
  if (isSpecial || Math.random() < 0.16) {
    const roll = Math.random();
    if (e.kind === 'boss' || roll < 0.35) {
      spawnLootDrop(e.x, e.y, {
        kind: 'item',
        itemId: 'foundation_elixir',
        amt: 1,
        ico: '🧪',
        color: '#5cc8ff',
        rarity: 'epic',
        label: 'Temel İksiri'
      });
    } else if (roll < 0.65) {
      spawnLootDrop(e.x, e.y, {
        kind: 'item',
        itemId: 'qi_pill',
        amt: isSpecial ? 2 : 1,
        ico: '💊',
        color: '#56e3c2',
        rarity: 'rare',
        label: 'Qi Hapı'
      });
    } else {
      spawnLootDrop(e.x, e.y, {
        kind: 'item',
        itemId: 'sword_manual',
        amt: 1,
        ico: '📜',
        color: '#c49bff',
        rarity: 'epic',
        label: 'Kılıç Parşömeni'
      });
    }
  }
  // Physical Weapon Drop! (Guaranteed on Bosses, 45% on Invaders/Rivals, 9% on normal beasts)
  const wepChance = e.kind === 'boss' ? 1.0 : e.isInvader ? 0.55 : isSpecial ? 0.35 : 0.09;
  if (data.weapons && data.weapons.length > 0 && Math.random() < wepChance) {
    const eLv = getGlobalLevel(e.realm || 0, e.tier || 0, e.level || 1);
    const eligible = data.weapons.filter(w => (w.minRealm || 0) <= Math.max(1, (e.realm || 0) + 1));
    const pool = eligible.length ? eligible : data.weapons;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const rr = Math.random() + Math.min(0.25, eLv / 200) + (e.kind === 'boss' ? 0.35 : e.isInvader ? 0.12 : 0);
    const wRar = rr > 1.1 ? 'legendary' : rr > 0.85 ? 'epic' : rr > 0.5 ? 'rare' : 'common';
    spawnLootDrop(e.x, e.y, {
      kind: 'weapon',
      weaponId: picked.id,
      ico: picked.ico || '⚔️',
      color: picked.color || '#ffe27a',
      rarity: wRar,
      label: `${picked.ico} ${RARITY_NAMES[wRar]} ${picked.name}`
    });
  }
}

const RARITY_NAMES = { common: 'Sıradan', rare: 'Nadir', epic: 'Destansı', legendary: 'Efsanevi' };
const RARITY_FORGE = { common: 1, rare: 1, epic: 2, legendary: 4 };

function updateLootDrops(dtRaw) {
  const drops = state.lootDrops;
  if (!drops || !drops.length) return;
  const p = state.player;
  const keep = [];
  for (const d of drops) {
    d.life -= dtRaw;
    if (d.life <= 0) continue;
    // Physics bounce on spawn
    if (d.z > 0 || d.vz > 0) {
      d.z += d.vz * dtRaw;
      d.vz -= 290 * dtRaw;
      d.x += d.vx * dtRaw;
      d.y += d.vy * dtRaw;
      d.vx *= 0.92;
      d.vy *= 0.92;
      if (d.z < 0) {
        d.z = 0;
        d.vz = Math.abs(d.vz) > 35 ? -d.vz * 0.38 : 0;
      }
    }
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    const dist = Math.hypot(dx, dy);
    // Magnetic pull toward player
    if (dist < 105 && dist > 1) {
      const pull = (1 - dist / 105) * 320 + 90;
      d.x += (dx / dist) * pull * dtRaw;
      d.y += (dy / dist) * pull * dtRaw;
    }
    // Pickup!
    if (dist < 28) {
      if (d.kind === 'stones') {
        p.stones += d.amt;
        floatText(p.x, p.y - 26, `+${formatStones(d.amt)}`, '#ffe27a');
        sfx('coin', p.realm);
      } else if (d.kind === 'item') {
        p.inv[d.itemId] = (p.inv[d.itemId] || 0) + (d.amt || 1);
        floatText(p.x, p.y - 30, `${d.ico} ${d.label}`, d.color || '#56e3c2', d.rarity === 'epic');
        sfx('coin', p.realm);
      } else if (d.kind === 'weapon') {
        const w = data.weapons.find(x => x.id === d.weaponId);
        if (w) {
          if (!meta.unlockedWeapons.includes(w.id)) {
            meta.unlockedWeapons.push(w.id);
            meta.equippedWeapon = w.id;
            saveMeta();
            showBanner(`${w.ico} YENİ SİLAH BULUNDU! (${RARITY_NAMES[d.rarity] || ''})`, `${w.name} yerden alındı ve kuşanıldı!`, w.color || '#ffe27a');
            addLog(`⚔️ Yerden yeni silah alındı: ${w.name}!`);
          } else {
            if (!meta.weaponForge) meta.weaponForge = {};
            const nl = (meta.weaponForge[w.id] || 0) + (RARITY_FORGE[d.rarity] || 1);
            meta.weaponForge[w.id] = nl;
            saveMeta();
            floatText(p.x, p.y - 38, `${w.ico} ${w.name} +${nl} Güçlendi!`, '#ffe27a', true);
            addLog(`🔥 Yerden düşen ${w.name} özümsendi → +${nl}!`);
          }
          sfx('break', p.realm);
          uiHooks.updateHUD();
        }
      }
      continue;
    }
    keep.push(d);
  }
  state.lootDrops = keep;
}

// ==================== SKY-ONLY OFF-WORLD WATCHER SHIPS & SELF-HEALING ICE-WALL REFUGEE CRACKS ====================
const OFFWORLD_UNITS = {
  star_ark: [
    { name: '🛸 Gök Gözcü Kaptanı', hpMult: 2.0, atkMult: 1.3, spd: 94, radius: 17, color: '#5ce8ff', lead: true },
    { name: 'Yıldız Şövalyesi', hpMult: 1.25, atkMult: 1.05, spd: 98, radius: 14, color: '#78d8ff' },
    { name: 'Gök Mekanik Muhafız', hpMult: 1.55, atkMult: 0.92, spd: 78, radius: 16, color: '#a8c8dc' },
    { name: '👹 Boşluk İblisi', hpMult: 1.35, atkMult: 1.22, spd: 108, radius: 15, color: '#e040fb', voidDemon: true }
  ],
  void_galleon: [
    { name: '👹 Boşluk İblis Lordu', hpMult: 2.25, atkMult: 1.38, spd: 94, radius: 19, color: '#d866ff', lead: true, voidDemon: true },
    { name: '👹 Hiçlik Yarık İblisi', hpMult: 1.3, atkMult: 1.25, spd: 106, radius: 15, color: '#ff4dd2', voidDemon: true },
    { name: '🌌 Boşluk Sihirbazı', hpMult: 0.98, atkMult: 1.25, spd: 95, radius: 13, color: '#b56bff', voidDemon: true },
    { name: '👹 Karanlık Yutucu İblis', hpMult: 1.45, atkMult: 1.18, spd: 100, radius: 15, color: '#9c4dff', voidDemon: true }
  ]
};

const REFUGEE_POOL = [
  { name: 'Sürgün Kael', origin: 'Solmuş Diyar', color: '#a8e6ff', chatter: ['Dünyamız kurudu… Buz Duvarı’ndan sürünerek geçtik!', 'Duvar kendi kendini kapatmadan çıkmamız gerekti!'] },
  { name: 'Yaralı Lira', origin: 'Kül Diyarı', color: '#d4c2ff', chatter: ['Gökten inen gemiler peşimizde! Bizi ele verme!', 'Öte yakada yedi diyar birer birer çöküyor…'] },
  { name: 'Kaçak Torin', origin: 'Kırık Gök', color: '#8ee8ff', chatter: ['Buz Duvarı canlı bir mühür… açtığımız deliği hemen onarıyor!', 'Bir parça ruhsal otun var mı, donmak üzereyim…'] },
  { name: 'Bilge Vael', origin: 'Sönük Yıldız', color: '#ffe5a8', chatter: ['Sizin dünyanız hâlâ canlı… biri burayı kasten koruyor.', 'Buz Duvarı bir kalkan değil, bir karantina duvarı!'] },
  { name: 'Genç Nira', origin: 'Buz Ötesi', color: '#b8f7ff', chatter: ['Ailemi duvarın ötesinde kaybettim…', 'Sığınacak bir köy arıyoruz, lütfen yardım et!'] }
];

function spawnInvaderUnit(archetype, x, y, marchX, marchY, baseLv, originTag) {
  const lv = archetype.lead ? baseLv + 3 : baseLv;
  const rIdx = Math.min(data.realms.length - 1, Math.floor((lv - 1) / 36));
  const tIdx = Math.floor(((lv - 1) % 36) / 9);
  const lIdx = ((lv - 1) % 9) + 1;
  const maxHp = Math.round(organicHpForLevel(lv) * (archetype.hpMult || 1.1));
  state.entities.push({
    id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    kind: 'soldier',
    isInvader: true,
    isVoidDemon: !!archetype.voidDemon,
    invaderType: originTag,
    isPartyLeader: !!archetype.lead,
    hostile: true,
    clan: 'outer_demons',
    name: archetype.name,
    x,
    y,
    homeX: marchX,
    homeY: marchY,
    marchTargetX: marchX,
    marchTargetY: marchY,
    radius: archetype.radius || 14,
    realm: rIdx,
    tier: tIdx,
    level: lIdx,
    hp: maxHp,
    maxHp,
    atk: Math.round(organicAtkForLevel(lv) * (archetype.atkMult || 1.0)),
    def: organicDefForLevel(lv),
    spd: archetype.spd || 92,
    stones: Math.round(32 + lv * 4.5),
    insight: 0,
    color: archetype.color || '#b85cff',
    facing: marchX >= x ? 1 : -1,
    anim: Math.random() * 6,
    cd: 0.4,
    windup: 0,
    hurt: 0,
    stun: 0,
    wanderT: 1.2
  });
}

function spawnRefugeeEntity(x, y, shelterX, shelterY, shelterName, crawlingT = 5.5) {
  const prof = REFUGEE_POOL[Math.floor(Math.random() * REFUGEE_POOL.length)];
  const lv = 2 + Math.floor(Math.random() * 4);
  const maxHp = Math.round(organicHpForLevel(lv) * 0.85);
  state.entities.push({
    id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'clan',
    isCitizen: true,
    isCivilian: true,
    isRefugee: true,
    refugeeOrigin: prof.origin,
    refugeeHelped: false,
    crawlingT,
    role: 'Mülteci',
    clan: 'outer_refugees',
    factionName: `${prof.origin} Mültecisi`,
    name: `${prof.name} (Mülteci)`,
    color: prof.color,
    x,
    y,
    homeX: shelterX,
    homeY: shelterY,
    shelterX,
    shelterY,
    shelterName,
    townRadius: 110,
    radius: 12,
    realm: 0,
    tier: 0,
    level: lv,
    hp: Math.round(maxHp * 0.6), // Arrives cold & wounded from crawling through the Ice Wall!
    maxHp,
    atk: 6,
    def: 8,
    spd: 48,
    stones: 0,
    insight: 0,
    hostile: false,
    isCompanion: false,
    chatter: prof.chatter,
    dialogues: prof.chatter,
    facing: shelterX >= x ? 1 : -1,
    anim: Math.random() * 6,
    cd: 1,
    windup: 0,
    hurt: 0,
    stun: 0,
    wanderT: 1.5
  });
}

// Outer-space invader ships approach from deep space, HALT STRICTLY OUTSIDE the Ice Wall, blast a crack, and send foot soldiers & Void Demons through (SHIPS NEVER ENTER!)
export function spawnSkyShipInvasion(nearPlayer = true) {
  const p = state.player;
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  const shipType = Math.random() < 0.5 ? 'star_ark' : 'void_galleon';
  const shipName = shipType === 'star_ark' ? 'Dış Uzay Yıkım Gemisi' : 'Boşluk İblis Kalyonu';
  const shipColor = shipType === 'star_ark' ? '#5ce8ff' : '#d866ff';

  // Pick a sector along the 360° Ice Wall (gently align near SW / nearest Ancient Cannon sector when nearPlayer)
  let rimAng = nearPlayer ? Math.atan2(p.y || 1, p.x || -1) : Math.random() * Math.PI * 2;
  if (nearPlayer && (state.wallCannons || []).length) {
    let bestC = null, bestDiff = 0.55;
    for (const wc of state.wallCannons) {
      let diff = Math.abs(wc.angle - rimAng);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < bestDiff) { bestDiff = diff; bestC = wc; }
    }
    if (bestC) rimAng = bestC.angle + (Math.random() - 0.5) * 0.025;
  }
  const startR = VOID_LIMIT_R - 450;
  const haltR = ICE_WALL_OUTER + 420; // STRICTLY OUTSIDE the Ice Wall!
  const breachR = ICE_WALL_INNER - 40; // Inner exit point of the wall crack!

  const sx = Math.cos(rimAng) * startR;
  const sy = Math.sin(rimAng) * startR;
  const tx = Math.cos(rimAng) * haltR;
  const ty = Math.sin(rimAng) * haltR;
  const bx = Math.cos(rimAng) * breachR;
  const by = Math.sin(rimAng) * breachR;

  let targetSet = { x: START_X, y: START_Y, name: 'Yeşim Vadi' };
  let bestD = Infinity;
  for (const s of state.settlements || []) {
    if (s.type === 'ruin') continue;
    const d = Math.hypot(s.x - bx, s.y - by);
    if (d < bestD) { bestD = d; targetSet = s; }
  }

  const baseLv = Math.max(4, pLv + Math.floor(Math.random() * 4));
  const shipMaxHp = Math.round(780 + baseLv * 52);
  const count = 4 + Math.min(3, Math.floor(p.realm / 2));
  if (!state.invasionShips) state.invasionShips = [];
  state.invasionShips.push({
    id: `ship_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    kind: shipType,
    name: shipName,
    color: shipColor,
    rimAng,
    x: sx,
    y: sy,
    z: 180,
    targetX: tx,
    targetY: ty,
    breachX: bx,
    breachY: by,
    marchX: targetSet.x,
    marchY: targetSet.y,
    marchName: targetSet.name,
    phase: 'approach', // 'approach' (outer space -> outer wall) -> 'siege' (blast wall & send troops) -> 'depart' (retreat to space)
    spd: 580,
    angle: Math.atan2(ty - sy, tx - sx),
    hp: shipMaxHp,
    maxHp: shipMaxHp,
    hurt: 0,
    dropsLeft: count,
    dropIndex: 0,
    dropTimer: 1.6,
    crackOpened: false,
    baseLv,
    beamAlpha: 0,
    life: 110
  });
  if (state.invasionShips.length > 3) state.invasionShips.shift();

  showBanner(`🛸 ${shipName.toUpperCase()} BUZ DUVARI DIŞINDA!`, `Gemi içeri giremiyor — dış uzaydan Buz Duvarı’nı kırıp istilacı ve Boşluk İblisi yolluyor! Antik Ruh Topları ve Sınır Muhafızları alarmda!`, shipColor);
  addChronicle(`🛸 ${shipName}, dış uzaydan Buz Duvarı’nın dış kıyısına yanaştı; duvarı kırıp ${targetSet.name} yönüne istilacı ve Boşluk İblisleri gönderiyor!`);
  addLog(`🛸 ${shipName} Buz Duvarı dışına yanaştı!`);
  sfx('lightning', p.realm);
}

// Spawn Border Guard rapid-response defenders right at the Ice Wall breach to fight invaders!
function spawnBorderGuardResponse(bx, by, rimAng, baseLv) {
  const inX = -Math.cos(rimAng);
  const inY = -Math.sin(rimAng);
  const guardNames = ['🛡️ Sınır Yüzbaşısı', '🛡️ Buzul Mızrakçısı', '🛡️ Duvar Nöbetçisi', '🛡️ Ayaz Kılıç Ustası'];
  for (let i = 0; i < 4; i++) {
    const isCap = i === 0;
    const lv = Math.max(8, baseLv + (isCap ? 4 : 1));
    const rIdx = Math.min(data.realms.length - 1, Math.floor((lv - 1) / 36));
    const tIdx = Math.floor(((lv - 1) % 36) / 9);
    const lIdx = ((lv - 1) % 9) + 1;
    const maxHp = Math.round(organicHpForLevel(lv) * (isCap ? 1.85 : 1.25));
    const perpX = -inY, perpY = inX;
    const ox = inX * 145 + perpX * ((i - 1.5) * 42);
    const oy = inY * 145 + perpY * ((i - 1.5) * 42);
    state.entities.push({
      id: `bg_resp_${Date.now()}_${i}`,
      kind: 'soldier',
      role: isCap ? 'guard_captain' : 'border_guard',
      isGuard: true,
      isBorderGuard: true,
      hostile: false,
      clan: 'border_guard',
      factionName: 'Buzul Sınır Muhafızları',
      name: guardNames[i],
      color: isCap ? '#ffe27a' : '#78d6ff',
      x: bx + ox,
      y: by + oy,
      homeX: bx + inX * 90,
      homeY: by + inY * 90,
      radius: isCap ? 16 : 13,
      realm: rIdx,
      tier: tIdx,
      level: lIdx,
      hp: maxHp,
      maxHp,
      atk: Math.round(organicAtkForLevel(lv) * (isCap ? 1.25 : 1.05)),
      def: Math.round(organicDefForLevel(lv) * 1.15),
      spd: 98,
      stones: 12,
      insight: 0,
      dialogues: [
        'Buz Duvarı’nı canımız pahasına tutuyoruz! Gemiler içeri asla giremez!',
        'Kırık açıldı, tüm Sınır Muhafızları ileri! Duvar kendini onarana kadar direnin!'
      ],
      facing: -inX >= 0 ? 1 : -1,
      anim: Math.random() * 6,
      cd: 0.3,
      windup: 0,
      hurt: 0,
      stun: 0,
      wanderT: 1
    });
  }
}

export function teleportToIceWallSector(rimAng = null) {
  const p = state.player;
  const activeShip = (state.invasionShips || [])[0];
  const activeCrack = (state.iceCracks || []).find(c => !c.isFissurePreview);
  const ang = rimAng != null ? rimAng : (activeShip ? activeShip.rimAng : activeCrack ? activeCrack.angle : Math.atan2(p.y || 1, p.x || -1));
  const r = ICE_WALL_INNER - 240;
  p.x = Math.cos(ang) * r;
  p.y = Math.sin(ang) * r;
  state.camera.x = p.x;
  state.camera.y = p.y;
  state.spectator.active = false;
  showBanner('🛡️ BUZ DUVARI SINIR HATTI', 'Buzul Sınır Muhafızları’nın yanındasın — dışarıdaki uzay gemilerini ve duvar kırıklarını izle!', '#78d6ff');
}

// Self-healing small cracks IN the Ice Wall: refugees crawl & squeeze through before the Ice Wall repairs itself!
export function spawnIceWallInvasion(nearPlayer = false) {
  const p = state.player;
  const rimAng = Math.atan2(p.y || 1, p.x || -1) + (Math.random() - 0.5) * 0.45;
  const wallX = Math.cos(rimAng) * (ICE_WALL_INNER - 40);
  const wallY = Math.sin(rimAng) * (ICE_WALL_INNER - 40);

  let targetSet = { x: START_X, y: START_Y, name: 'Gölge Söğüt Konağı' };
  let bestD = Infinity;
  for (const s of state.settlements || []) {
    if (s.type === 'ruin') continue;
    const d = Math.hypot(s.x - wallX, s.y - wallY);
    if (d < bestD) { bestD = d; targetSet = s; }
  }

  if (!state.iceCracks) state.iceCracks = [];
  const crack = {
    id: `crack_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    kind: 'refugee',
    x: wallX,
    y: wallY,
    angle: rimAng,
    phase: 'cracking', // 'cracking' (0-5s) -> 'open' (5-22s) -> 'healing' (22-36s)
    age: 0,
    width: 4,
    maxWidth: 28,
    healProgress: 0,
    refugeesLeft: 4,
    spawnCd: 1.5,
    shelterX: targetSet.x,
    shelterY: targetSet.y,
    shelterName: targetSet.name
  };
  state.iceCracks.push(crack);
  if (state.iceCracks.length > 3) state.iceCracks.shift();

  // If triggered from Admin / nearPlayer, also let 3 newly-escaped crawling refugees emerge right near player so you can inspect & help them immediately!
  if (nearPlayer) {
    const dirX = Math.cos(rimAng);
    const dirY = Math.sin(rimAng);
    const nearCrackX = p.x + dirX * 210;
    const nearCrackY = p.y + dirY * 210;
    state.iceCracks.push({
      id: `crack_near_${Date.now()}`,
      kind: 'refugee',
      x: nearCrackX,
      y: nearCrackY,
      angle: rimAng,
      phase: 'open',
      age: 5.5,
      width: 24,
      maxWidth: 28,
      healProgress: 0,
      refugeesLeft: 3,
      spawnCd: 0.4,
      shelterX: p.x,
      shelterY: p.y,
      shelterName: 'Yakın Sığınak',
      isFissurePreview: true
    });
  }

  showBanner('🧊 BUZ DUVARINDA UFAK KIRIK AÇILDI!', `Yıkılan dış dünyalardan kaçan mülteciler sürünerek geçiyor — Buz Duvarı birazdan kendini onaracak!`, '#9cf5ff');
  addChronicle(`🧊 Buz Duvarı’nda ufak bir kırık açıldı: yıkılan dış dünyalardan mülteciler sürünerek ${targetSet.name} yönüne sızdı!`);
  addLog(`🧊 Buz Duvarı kırığından mülteciler sürünerek geçiyor!`);
  sfx('qi', p.realm);
}

export function spawnInvasionRift(nearPlayer = false, mode = null) {
  const pickMode = mode || (Math.random() < 0.5 ? 'ship' : 'icewall');
  if (pickMode === 'icewall') spawnIceWallInvasion(nearPlayer);
  else spawnSkyShipInvasion(nearPlayer);
}

function updateInvasions(dtRaw) {
  if (state.rifts && state.rifts.length) {
    for (const rf of state.rifts) rf.life -= dtRaw;
    state.rifts = state.rifts.filter(rf => rf.life > 0);
  }

  // Update Self-Healing Ice Wall Cracks (cracking -> open & crawling refugees / siege breach -> self-healing -> sealed!)
  if (state.iceCracks && state.iceCracks.length) {
    const keepCracks = [];
    for (const cr of state.iceCracks) {
      cr.age += dtRaw;
      if (cr.phase === 'cracking') {
        cr.width = Math.min(cr.maxWidth, 4 + (cr.age / 5) * (cr.maxWidth - 4));
        if (Math.random() < 0.35) {
          state.particles.push({ x: cr.x + (Math.random() - 0.5) * 24, y: cr.y + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 30, vy: -15 - Math.random() * 20, color: '#bfefff', life: 0.45, maxLife: 0.45, size: 3 });
        }
        if (cr.age >= 5) cr.phase = 'open';
      } else if (cr.phase === 'open') {
        cr.width = cr.maxWidth;
        if (cr.kind !== 'siege') {
          cr.spawnCd -= dtRaw;
          if (cr.spawnCd <= 0 && cr.refugeesLeft > 0) {
            cr.spawnCd = 2.6;
            cr.refugeesLeft--;
            const inX = -Math.cos(cr.angle);
            const inY = -Math.sin(cr.angle);
            spawnRefugeeEntity(
              cr.x + inX * 14 + (Math.random() - 0.5) * 16,
              cr.y + inY * 14 + (Math.random() - 0.5) * 16,
              cr.shelterX,
              cr.shelterY,
              cr.shelterName,
              5.5
            );
            spawnBurst(cr.x, cr.y, '#bfefff', 10, 60, 0.4, 2.5);
          }
          if (cr.refugeesLeft <= 0 && cr.age >= 17) {
            cr.phase = 'healing';
            cr.healProgress = 0;
          }
        } else if (cr.age >= 24) {
          cr.phase = 'healing';
          cr.healProgress = 0;
        }
      } else if (cr.phase === 'healing') {
        cr.healProgress = Math.min(1, cr.healProgress + dtRaw / 12);
        cr.width = Math.max(0, cr.maxWidth * (1 - cr.healProgress));
        if (Math.random() < 0.45) {
          state.particles.push({ x: cr.x + (Math.random() - 0.5) * 34, y: cr.y + (Math.random() - 0.5) * 34, vx: (Math.random() - 0.5) * 18, vy: -12, color: '#7ef9ff', life: 0.5, maxLife: 0.5, size: 3 });
        }
        if (cr.healProgress >= 1) {
          addLog('❄️ Buz Duvarı kendi kendini onardı ve kırığı mühürledi.');
          if (!cr.isFissurePreview) addChronicle('❄️ Buz Duvarı kendini onararak açılan kırığı tamamen mühürledi.');
          continue;
        }
      }
      keepCracks.push(cr);
    }
    state.iceCracks = keepCracks;
  }

  // Update Outer-Space Invader Ships (STRICTLY OUTSIDE ICE_WALL_OUTER — NEVER ENTER INNER WORLD!)
  if (state.invasionShips && state.invasionShips.length) {
    const keepShips = [];
    for (const sh of state.invasionShips) {
      sh.life -= dtRaw;
      if (sh.life <= 0) continue;
      if (sh.phase === 'approach') {
        const dx = sh.targetX - sh.x;
        const dy = sh.targetY - sh.y;
        const d = Math.hypot(dx, dy) || 1;
        sh.angle = Math.atan2(dy, dx);
        const step = sh.spd * dtRaw;
        if (d <= step + 25) {
          sh.x = sh.targetX;
          sh.y = sh.targetY;
          sh.phase = 'siege';
          sh.beamAlpha = 1;
          sh.z = 95;
          if (!sh.crackOpened) {
            sh.crackOpened = true;
            if (!state.iceCracks) state.iceCracks = [];
            state.iceCracks.push({
              id: `siege_crack_${Date.now()}`,
              kind: 'siege',
              x: sh.breachX,
              y: sh.breachY,
              angle: sh.rimAng,
              phase: 'open',
              age: 6,
              width: 34,
              maxWidth: 34,
              healProgress: 0,
              refugeesLeft: 0,
              shelterX: sh.marchX,
              shelterY: sh.marchY,
              shelterName: sh.marchName
            });
            // Buzul Sınır Muhafızları alarm verir ve kırığa karşı saldırıya geçer!
            spawnBorderGuardResponse(sh.breachX, sh.breachY, sh.rimAng, sh.baseLv);
            addLog('🛡️ Buzul Sınır Muhafızları kırığa müdahale ediyor!');
            addChronicle(`🛡️ Buzul Sınır Muhafızları, ${sh.name} tarafından açılan Buz Duvarı kırığında istilacıları karşıladı!`);
          }
        } else {
          sh.x += (dx / d) * step;
          sh.y += (dy / d) * step;
        }
      } else if (sh.phase === 'siege') {
        sh.beamAlpha = 0.75 + 0.25 * Math.sin(state.gameTime * 14);
        sh.dropTimer -= dtRaw;
        if (sh.dropTimer <= 0 && sh.dropsLeft > 0) {
          sh.dropTimer = 1.4;
          const pool = OFFWORLD_UNITS[sh.kind] || OFFWORLD_UNITS.star_ark;
          const arch = pool[sh.dropIndex % pool.length];
          const inX = -Math.cos(sh.rimAng);
          const inY = -Math.sin(sh.rimAng);
          const perpX = -inY, perpY = inX;
          const ux = sh.breachX + inX * 36 + perpX * ((sh.dropIndex - 2) * 26);
          const uy = sh.breachY + inY * 36 + perpY * ((sh.dropIndex - 2) * 26);
          spawnInvaderUnit(arch, ux, uy, sh.marchX, sh.marchY, sh.baseLv, sh.kind);
          spawnBurst(ux, uy, sh.color, 12, 85, 0.38, 3);
          sh.dropIndex++;
          sh.dropsLeft--;
          if (sh.dropsLeft <= 0) {
            sh.phase = 'depart';
            sh.beamAlpha = 0;
          }
        }
      } else {
        // Depart strictly OUTWARD back into deep space!
        sh.beamAlpha = Math.max(0, sh.beamAlpha - dtRaw * 2);
        sh.x += Math.cos(sh.rimAng) * (sh.spd * 1.1) * dtRaw;
        sh.y += Math.sin(sh.rimAng) * (sh.spd * 1.1) * dtRaw;
        sh.z += dtRaw * 40;
        if (Math.hypot(sh.x, sh.y) > VOID_LIMIT_R + 600) continue;
      }
      if (sh.hurt > 0) sh.hurt = Math.max(0, sh.hurt - dtRaw);
      // HARD GUARANTEE: Alien ships can NEVER cross inside the Ice Wall!
      const curR = Math.hypot(sh.x, sh.y);
      if (curR < ICE_WALL_OUTER + 280) {
        const a = Math.atan2(sh.y, sh.x);
        sh.x = Math.cos(a) * (ICE_WALL_OUTER + 280);
        sh.y = Math.sin(a) * (ICE_WALL_OUTER + 280);
      }
      keepShips.push(sh);
    }
    state.invasionShips = keepShips;
  }

  if (state.mapClashes && state.mapClashes.length) {
    for (const mc of state.mapClashes) mc.life -= dtRaw;
    state.mapClashes = state.mapClashes.filter(mc => mc.life > 0);
  }

  if (state.pendingRegress) return;
  state.invasionTimer = (state.invasionTimer != null ? state.invasionTimer : 55) - dtRaw;
  if (state.invasionTimer <= 0) {
    state.invasionTimer = 115 + Math.random() * 65;
    if ((state.iceCracks || []).length < 2 && Math.random() < 0.55) {
      spawnIceWallInvasion(false);
    } else if ((state.invasionShips || []).length < 1) {
      spawnSkyShipInvasion(false);
    }
  }
}

// ==================== ANCIENT ICE-WALL SPIRIT CANNONS (REPAIRABLE ANTI-SHIP & ANTI-VOID-DEMON ARTILLERY) ====================
export function getWallCannonCost(cannon) {
  if (!cannon) return { stones: 120, herbs: 2, label: 'Tamir Et' };
  if (cannon.status !== 'active') return { stones: 120, herbs: 2, label: 'Tamir Et' };
  if ((cannon.level || 1) === 1) return { stones: 260, herbs: 3, label: 'Sv.2 Güçlendir' };
  if ((cannon.level || 1) === 2) return { stones: 520, herbs: 5, label: 'Sv.3 Kadim Zirve' };
  return null;
}

export function repairWallCannon(cannonId) {
  const c = (state.wallCannons || []).find(x => x.id === cannonId);
  if (!c || c.status === 'active') return false;
  const p = state.player;
  const cost = getWallCannonCost(c);
  if (!admin.godMode) {
    if ((p.stones || 0) < cost.stones || ((p.inv && p.inv.herb) || 0) < cost.herbs) {
      addLog(`🔧 Tamir için ${cost.stones}D Ruh Taşı ve ${cost.herbs} Ruhsal Ot gerekiyor.`);
      return false;
    }
    p.stones -= cost.stones;
    p.inv.herb -= cost.herbs;
  }
  c.status = 'active';
  c.level = 1;
  c.cd = 0.3;
  c.muzzleFlash = 0.35;
  spawnBurst(c.x, c.y, '#56e3c2', 26, 130, 0.55, 3.5);
  spawnBurst(c.x, c.y, '#ffe27a', 18, 95, 0.45, 3);
  sfx('break', p.realm);
  const activeCnt = state.wallCannons.filter(x => x.status === 'active').length;
  showBanner('💠 ANTİK RUH TOPU ONARILDI!', `${c.name} yeniden ateşlendi! (${activeCnt}/${state.wallCannons.length} Aktif) — Dış uzay gemilerine ve Boşluk İblislerine kilitleniyor!`, '#56e3c2');
  addChronicle(`🔧 ${c.name} kadim rünlerle onarıldı ve Buz Duvarı savunmasına katıldı (${activeCnt}/${state.wallCannons.length}).`);
  addLog(`💠 ${c.name} onarıldı!`);
  saveRun();
  return true;
}

export function upgradeWallCannon(cannonId) {
  const c = (state.wallCannons || []).find(x => x.id === cannonId);
  if (!c || c.status !== 'active' || (c.level || 1) >= 3) return false;
  const p = state.player;
  const cost = getWallCannonCost(c);
  if (!cost) return false;
  if (!admin.godMode) {
    if ((p.stones || 0) < cost.stones || ((p.inv && p.inv.herb) || 0) < cost.herbs) {
      addLog(`⚡ Güçlendirme için ${cost.stones}D Ruh Taşı ve ${cost.herbs} Ruhsal Ot gerekiyor.`);
      return false;
    }
    p.stones -= cost.stones;
    p.inv.herb -= cost.herbs;
  }
  c.level = (c.level || 1) + 1;
  c.cd = 0.2;
  c.muzzleFlash = 0.35;
  spawnBurst(c.x, c.y, '#ffe27a', 28, 145, 0.55, 3.5);
  sfx('break', p.realm);
  showBanner(`⚡ ${c.name.toUpperCase()} SV.${c.level}!`, `Hasar, menzil ve atış hızı arttı — dış uzaylılar ve Boşluk İblisleri bu ateşten kaçamaz!`, '#ffe27a');
  addLog(`⚡ ${c.name} Sv.${c.level} oldu!`);
  saveRun();
  return true;
}

export function teleportToWallCannon(cannonId) {
  const c = (state.wallCannons || []).find(x => x.id === cannonId);
  if (!c) return false;
  const p = state.player;
  const inX = -Math.cos(c.angle);
  const inY = -Math.sin(c.angle);
  p.x = Math.round(c.x + inX * 92);
  p.y = Math.round(c.y + inY * 92);
  state.camera.x = p.x;
  state.camera.y = p.y;
  state.spectator.active = false;
  showBanner(`💠 ${c.name.toUpperCase()}`, c.status === 'active' ? `Aktif (Sv.${c.level}) · Dış uzay gemilerine ve Boşluk İblislerine ateş ediyor!` : `Harap Halde · Dokunarak onarabilirsin!`, c.status === 'active' ? '#56e3c2' : '#ffe27a');
  return true;
}

function updateWallCannons(dtRaw) {
  const cannons = state.wallCannons || [];
  const p = state.player;
  const pLv = p ? getGlobalLevel(p.realm, p.tier, p.level) : 1;

  for (const c of cannons) {
    if (c.recoil > 0) c.recoil = Math.max(0, c.recoil - dtRaw * 3.8);
    if (c.muzzleFlash > 0) c.muzzleFlash = Math.max(0, c.muzzleFlash - dtRaw);
    if (c.status !== 'active') continue;
    if (c.cd > 0) c.cd -= dtRaw;

    const lv = c.level || 1;
    const groundRange = 980 + lv * 180;
    const shipRange = 4900 + lv * 500; // Reaches cleanly across the 3200-unit thick Ice Wall into outer space!

    // 1. Prioritize nearby invading Void Demons & off-world foot soldiers inside the Ice Wall breach
    let bestTarget = null;
    let bestKind = null;
    let bestDist = Infinity;

    for (const e of state.entities || []) {
      if (e.hp <= 0 || (!e.isInvader && !e.isVoidDemon)) continue;
      const d = Math.hypot(e.x - c.x, e.y - c.y);
      const priorityBias = e.isVoidDemon ? 0.8 : 1.0;
      if (d <= groundRange && d * priorityBias < bestDist) {
        bestDist = d * priorityBias;
        bestTarget = e;
        bestKind = 'entity';
      }
    }

    // 2. If no ground breach invader in range (or alternate), lock onto Outer-Space Invader Ships outside the Ice Wall!
    if (!bestTarget) {
      for (const sh of state.invasionShips || []) {
        if (sh.life <= 0 || (sh.hp != null && sh.hp <= 0)) continue;
        const d = Math.hypot(sh.x - c.x, sh.y - c.y);
        if (d <= shipRange && d < bestDist) {
          bestDist = d;
          bestTarget = sh;
          bestKind = 'ship';
        }
      }
    }

    if (bestTarget) {
      const wantAng = Math.atan2(bestTarget.y - c.y, bestTarget.x - c.x);
      // Smooth angular tracking
      let diff = wantAng - (c.aimAngle || 0);
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      c.aimAngle = (c.aimAngle || 0) + diff * Math.min(1, dtRaw * 7);

      if (c.cd <= 0) {
        c.cd = Math.max(0.85, 2.2 - lv * 0.42);
        c.recoil = 1;
        c.muzzleFlash = 0.28;
        const dmg = Math.round((135 * lv + pLv * 14) * (bestKind === 'ship' ? 1.35 : (bestTarget.isVoidDemon ? 1.35 : 1.0)));
        const spd = bestKind === 'ship' ? 1650 : 720;
        const mx = c.x + Math.cos(c.aimAngle) * 30;
        const my = c.y + Math.sin(c.aimAngle) * 30;
        const col = lv >= 3 ? '#ffe27a' : lv === 2 ? '#7ef9ff' : '#56e3c2';
        if (!state.cannonShots) state.cannonShots = [];
        state.cannonShots.push({
          id: `cshot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          cannonId: c.id,
          targetKind: bestKind,
          targetId: bestTarget.id,
          x: mx,
          y: my,
          tx: bestTarget.x,
          ty: bestTarget.y,
          vx: Math.cos(c.aimAngle) * spd,
          vy: Math.sin(c.aimAngle) * spd,
          spd,
          dmg,
          splash: 75 + lv * 18,
          color: col,
          life: bestKind === 'ship' ? 4.2 : 2.2,
          maxLife: bestKind === 'ship' ? 4.2 : 2.2
        });
        spawnBurst(mx, my, col, 10, 85, 0.3, 3);
        if (p && Math.hypot(p.x - c.x, p.y - c.y) < 1100) {
          sfx('lightning', Math.min(8, lv + 1));
          state.camera.shake = Math.max(state.camera.shake || 0, 3.5);
        }
      }
    }
  }

  // Update flying Ancient Spirit Cannon plasma bolts
  if (!state.cannonShots || !state.cannonShots.length) return;
  const keepShots = [];
  for (const s of state.cannonShots) {
    s.life -= dtRaw;
    if (s.life <= 0) continue;

    // Gentle homing onto live target
    let liveTarget = null;
    if (s.targetKind === 'ship') {
      liveTarget = (state.invasionShips || []).find(sh => sh.id === s.targetId && sh.life > 0 && (sh.hp == null || sh.hp > 0));
    } else {
      liveTarget = (state.entities || []).find(e => e.id === s.targetId && e.hp > 0);
    }
    if (liveTarget) {
      s.tx = liveTarget.x;
      s.ty = liveTarget.y;
    }
    const dx = s.tx - s.x;
    const dy = s.ty - s.y;
    const dist = Math.hypot(dx, dy) || 1;
    const step = s.spd * dtRaw;
    s.vx = (dx / dist) * s.spd;
    s.vy = (dy / dist) * s.spd;

    if (Math.random() < 0.65) {
      state.particles.push({ x: s.x, y: s.y, vx: (Math.random() - 0.5) * 35, vy: (Math.random() - 0.5) * 35, color: s.color, life: 0.28, maxLife: 0.28, size: 3.5 });
    }

    if (dist <= step + (s.targetKind === 'ship' ? 54 : 24)) {
      // IMPACT!
      const ix = s.tx, iy = s.ty;
      spawnBurst(ix, iy, s.color, 20, 140, 0.48, 3.5);
      spawnBurst(ix, iy, '#ffffff', 8, 90, 0.3, 2.5);
      state.slashes.push({ x: ix, y: iy, angle: 0, radius: s.splash, color: s.color, life: 0.28, maxLife: 0.28, ring: true });

      const cannon = cannons.find(x => x.id === s.cannonId);
      if (s.targetKind === 'ship' && liveTarget) {
        liveTarget.hp = (liveTarget.hp != null ? liveTarget.hp : 800) - s.dmg;
        liveTarget.hurt = 0.28;
        floatText(ix, iy - 46, `-${s.dmg} 💠`, s.color, true);
        if (liveTarget.hp <= 0) {
          liveTarget.life = 0;
          if (cannon) cannon.kills = (cannon.kills || 0) + 1;
          spawnBurst(ix, iy, '#ffe27a', 42, 220, 0.85, 5);
          spawnBurst(ix, iy, liveTarget.color || '#5ce8ff', 36, 190, 0.75, 4);
          if (p) p.stones = (p.stones || 0) + 180;
          showBanner('💥 DIŞ UZAY GEMİSİ İMHA EDİLDİ!', `${cannon ? cannon.name : 'Antik Ruh Topu'} ${liveTarget.name} gemisini Buz Duvarı dışında parçaladı! (+1O 80D Ruh Taşı)`, '#ffe27a');
          addChronicle(`💥 ${cannon ? cannon.name : 'Antik Ruh Topu'}, ${liveTarget.name} adlı dış uzay gemisini Buz Duvarı dışında imha etti!`);
          addLog(`💥 ${liveTarget.name} Antik Ruh Topu ateşiyle imha edildi! (+1O 80D Taş)`);
          sfx('break', p ? p.realm : 1);
        } else if (liveTarget.phase === 'siege' && liveTarget.hp < (liveTarget.maxHp || 800) * 0.42 && !liveTarget.retreatedToHq) {
          // Tactical adaptation: cannon fire forces the ship to break off and fall back to an Outer HQ beyond cannon range!
          liveTarget.retreatedToHq = true;
          liveTarget.phase = 'depart';
          liveTarget.beamAlpha = 0;
          const hq = (state.outerBases || []).find(b => !b.destroyed && (b.kind === 'invader_hq' || b.kind === 'void_citadel'));
          if (hq) hq.readiness = Math.min(95, (hq.readiness || 0) + 22);
          addLog(`⚠️ ${liveTarget.name} Antik Ruh Topu ateşinden kaçınıp top menzili dışındaki üsse çekiliyor!`);
        }
      } else {
        // Splash damage all invaders & Void Demons in blast radius
        for (const e of state.entities || []) {
          if (e.hp <= 0 || (!e.isInvader && !e.isVoidDemon)) continue;
          if (Math.hypot(e.x - ix, e.y - iy) <= s.splash + (e.radius || 14)) {
            const mult = e.isVoidDemon ? 1.25 : 1.0;
            const dealt = Math.max(12, Math.round(s.dmg * mult * (100 / (100 + (e.def || 10) * 0.45))));
            e.hp -= dealt;
            e.hurt = 0.25;
            floatText(e.x, e.y - 26, `-${dealt} 💠`, s.color, e.isVoidDemon);
            if (e.hp <= 0 && cannon) {
              cannon.kills = (cannon.kills || 0) + 1;
            }
          }
        }
      }
      continue;
    }

    s.x += s.vx * dtRaw;
    s.y += s.vy * dtRaw;
    keepShots.push(s);
  }
  state.cannonShots = keepShots;
}

// ==================== OUTER-RIM BASES BEYOND CANNON RANGE (INVADER HQs, VOID CITADELS & REFUGEE CAMPS) ====================
function pickWeakestIceWallSector(fromAngle) {
  const cannons = state.wallCannons || [];
  // Strongly prefer sectors where the Ancient Spirit Cannon is BROKEN so invaders evade cannon fire!
  const broken = cannons.filter(c => c.status !== 'active');
  const pool = broken.length ? broken : cannons;
  if (!pool.length) return { angle: fromAngle, sector: 'Buz Duvarı Hattı', hasActiveCannon: false };
  // Pick closest broken-cannon sector (or lowest-level cannon sector if all repaired)
  let best = pool[0];
  let bestScore = Infinity;
  for (const c of pool) {
    let diff = Math.abs(c.angle - fromAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const score = diff + (c.status === 'active' ? (c.level || 1) * 1.4 : 0);
    if (score < bestScore) { bestScore = score; best = c; }
  }
  return { angle: best.angle + (Math.random() - 0.5) * 0.03, sector: best.sector, hasActiveCannon: best.status === 'active' };
}

export function launchOrganizedOuterRaid(base) {
  if (!base || base.destroyed) return false;
  const p = state.player;
  const pLv = p ? getGlobalLevel(p.realm, p.tier, p.level) : 1;
  const pick = pickWeakestIceWallSector(base.angle);
  const rimAng = pick.angle;
  const isVoid = base.kind === 'void_citadel';
  const shipType = isVoid ? 'void_galleon' : 'star_ark';
  const shipName = isVoid ? 'Organize Boşluk İblis Kalyonu' : 'Organize Dış Uzay Kuşatma Gemisi';
  const shipColor = base.color || (isVoid ? '#d866ff' : '#5ce8ff');

  const haltR = ICE_WALL_OUTER + 420; // STRICTLY OUTSIDE ICE WALL!
  const breachR = ICE_WALL_INNER - 40;
  const tx = Math.cos(rimAng) * haltR;
  const ty = Math.sin(rimAng) * haltR;
  const bx = Math.cos(rimAng) * breachR;
  const by = Math.sin(rimAng) * breachR;

  let targetSet = { x: START_X, y: START_Y, name: 'Yeşim Vadi' };
  let bestD = Infinity;
  for (const s of state.settlements || []) {
    if (s.type === 'ruin') continue;
    const d = Math.hypot(s.x - bx, s.y - by);
    if (d < bestD) { bestD = d; targetSet = s; }
  }

  const baseLv = Math.max(5, pLv + (base.threat || 2));
  const shipMaxHp = Math.round(920 + baseLv * 60);
  if (!state.invasionShips) state.invasionShips = [];
  state.invasionShips.push({
    id: `raidship_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    fromBaseId: base.id,
    kind: shipType,
    name: shipName,
    color: shipColor,
    rimAng,
    x: base.x,
    y: base.y,
    z: 150,
    targetX: tx,
    targetY: ty,
    breachX: bx,
    breachY: by,
    marchX: targetSet.x,
    marchY: targetSet.y,
    marchName: targetSet.name,
    phase: 'approach',
    spd: 540,
    angle: Math.atan2(ty - base.y, tx - base.x),
    hp: shipMaxHp,
    maxHp: shipMaxHp,
    hurt: 0,
    dropsLeft: 5 + Math.min(3, Math.floor((base.threat || 2) / 2)),
    dropIndex: 0,
    dropTimer: 1.3,
    crackOpened: false,
    baseLv,
    beamAlpha: 0,
    life: 130
  });
  if (state.invasionShips.length > 3) state.invasionShips.shift();

  base.raidsLaunched = (base.raidsLaunched || 0) + 1;
  base.targetSectorName = pick.sector;
  const note = pick.hasActiveCannon
    ? `${pick.sector} hattındaki aktif toplara rağmen ağır kuşatma başlattı!`
    : `Antik topu kırık olan ${pick.sector} sektörünü hedefleyerek organize saldırı başlattı!`;
  showBanner(`⚠️ ${base.name.toUpperCase()} SALDIRIYA GEÇTİ!`, note, shipColor);
  addChronicle(`⚠️ ${base.name}, top menzili dışındaki üssünden ${pick.sector} yönüne organize kuşatma başlattı!`);
  addLog(`⚠️ ${base.name} organize saldırı başlattı → ${pick.sector}!`);
  return true;
}

function updateOuterBases(dtRaw) {
  const bases = state.outerBases || [];
  if (!bases.length || state.pendingRegress) return;
  for (const b of bases) {
    if (b.destroyed) continue;
    if (b.kind === 'invader_hq' || b.kind === 'void_citadel') {
      // Continuously scout weakest Ice Wall sector
      if (!b.targetSectorName || Math.random() < dtRaw * 0.15) {
        b.targetSectorName = pickWeakestIceWallSector(b.angle).sector;
      }
      b.readiness = Math.min(100, (b.readiness || 0) + dtRaw * (0.65 + (b.threat || 2) * 0.14));
      if (b.readiness >= 100 && (state.invasionShips || []).length < 2) {
        b.readiness = 0;
        launchOrganizedOuterRaid(b);
      }
    } else if (b.kind === 'refugee_camp' && (b.survivors || 0) > 0) {
      b.readiness = Math.min(100, (b.readiness || 0) + dtRaw * 0.55);
      if (b.readiness >= 100 && (state.iceCracks || []).length < 2) {
        b.readiness = 0;
        b.survivors = Math.max(0, b.survivors - 3);
        // Refugees sneak from the outer camp toward the Ice Wall rim and squeeze through a tiny crack!
        const wallX = Math.cos(b.angle) * (ICE_WALL_INNER - 40);
        const wallY = Math.sin(b.angle) * (ICE_WALL_INNER - 40);
        if (!state.iceCracks) state.iceCracks = [];
        state.iceCracks.push({
          id: `camp_crack_${Date.now()}`,
          kind: 'refugee',
          x: wallX,
          y: wallY,
          angle: b.angle,
          phase: 'cracking',
          age: 0,
          width: 4,
          maxWidth: 24,
          healProgress: 0,
          refugeesLeft: 3,
          spawnCd: 1.5,
          shelterX: START_X,
          shelterY: START_Y,
          shelterName: 'Yeşim Vadi Sığınağı'
        });
        addLog(`🏕️ ${b.name} mültecileri Buz Duvarı’nda ufak bir kırık açıp içeri sızmaya çalışıyor!`);
      }
    }
  }
}

export function teleportToOuterBase(baseId) {
  const b = (state.outerBases || []).find(x => x.id === baseId);
  if (!b) return false;
  const p = state.player;
  const inX = -Math.cos(b.angle);
  const inY = -Math.sin(b.angle);
  p.x = Math.round(b.x + inX * 140);
  p.y = Math.round(b.y + inY * 140);
  state.camera.x = p.x;
  state.camera.y = p.y;
  state.spectator.active = false;
  showBanner(`🌌 ${b.name.toUpperCase()}`, b.kind === 'refugee_camp' ? `Buz Duvarı ötesindeki mülteci kampına ulaştın (${b.survivors} sığınmacı).` : `Top menzili dışındaki düşman karargahı önündesin!`, b.color || '#78d6ff');
  return true;
}

export function raidOuterBase(baseId) {
  const b = (state.outerBases || []).find(x => x.id === baseId && !x.destroyed);
  if (!b || b.kind === 'refugee_camp') return false;
  const p = state.player;
  const dist = Math.hypot(b.x - p.x, b.y - p.y);
  if (dist > 480) {
    if (admin.freeTeleport || admin.godMode) {
      teleportToOuterBase(b.id);
    } else {
      setWaypoint(b.x, b.y, `${b.name} (Baskın)`, b.color || '#ff6b6b');
      showBanner('🧭 BASKIN ROTASI ÇİZİLDİ', `${b.name} ${Math.round(dist)}m uzakta — oraya bizzat gidip saldır!`, b.color || '#ff9f43');
      return false;
    }
  }
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  const lv = Math.max(8, pLv + (b.threat || 3));
  const pool = b.kind === 'void_citadel' ? OFFWORLD_UNITS.void_galleon : OFFWORLD_UNITS.star_ark;
  // Spawn HQ garrison + Commander linked to this Outer Base
  for (let i = 0; i < 4; i++) {
    const arch = pool[i % pool.length];
    const ang = (i / 4) * Math.PI * 2;
    const ux = b.x + Math.cos(ang) * 75;
    const uy = b.y + Math.sin(ang) * 75;
    spawnInvaderUnit(arch, ux, uy, p.x, p.y, lv, b.kind);
    const spawned = state.entities[state.entities.length - 1];
    if (spawned) {
      spawned.hqBaseId = b.id;
      if (i === 0) spawned.isHqBoss = true;
    }
  }
  showBanner(`⚔️ KARARGAH BASKINI: ${b.name.toUpperCase()}!`, `Karargah komutanını ve muhafızlarını yenerek dış üssü tamamen imha et!`, b.color);
  addLog(`⚔️ ${b.name} üzerine baskın başlattın!`);
  sfx('lightning', p.realm);
  return true;
}

export function evacuateRefugeeCamp(baseId) {
  const b = (state.outerBases || []).find(x => x.id === baseId && !x.destroyed);
  if (!b || b.kind !== 'refugee_camp' || (b.survivors || 0) <= 0) return false;
  const p = state.player;
  const rescued = Math.min(8, b.survivors);
  b.survivors = Math.max(0, b.survivors - rescued);
  p.stones = (p.stones || 0) + 65;
  if (!Array.isArray(meta.disciples)) meta.disciples = [];
  const prof = REFUGEE_POOL[Math.floor(Math.random() * REFUGEE_POOL.length)];
  if (meta.disciples.length < 18) {
    meta.disciples.push({
      id: `campref_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: prof.name,
      age: 18,
      grade: 'Üstün Kök',
      color: prof.color,
      qiMult: 1.5,
      trait: 'Dış Diyar Bilgesi',
      level: Math.max(3, Math.floor(getGlobalLevel(p.realm, p.tier, p.level) * 0.6)),
      xp: 0,
      role: 'alchemist',
      apprentice: false,
      loyalty: 95
    });
  }
  unlockNextConspiracyClue(b.name);
  saveMeta();
  saveRun();
  sfx('break', p.realm);
  showBanner('🏕️ MÜLTECİLER TAHLİYE EDİLDİ!', `${rescued} sığınmacı güvenli bölgeye alındı · ${prof.name} klanına katıldı & yeni komplo sırrı açıldı!`, '#56e3c2');
  addChronicle(`🏕️ ${b.name} kampından ${rescued} mülteci başarıyla tahliye edildi!`);
  return true;
}

// ==================== LIVING SETTLEMENT CITIZENS (REAL WALKABLE TOWNS & VILLAGES) ====================
const CITIZEN_PROFILES = {
  village: [
    { role: 'Çiftçi', workType: 'farm', names: ['Mehmet', 'Hasan', 'Ayşe', 'Fatma', 'Ali'], color: '#d4b46a', civilian: true, chatter: ['Tarlada hasat bu yıl çok bereketli!', 'Enerji kalkanı sayesinde ekinlerimiz canavarlardan korunuyor!', 'Ruhsal başaklar olgunlaşıyor.'] },
    { role: 'Çoban', workType: 'pen', names: ['Çoban Yusuf', 'Hatice', 'Emre', 'Zeynep'], color: '#dfd6c2', civilian: true, chatter: ['Koyunlar ve inekler ağılda huzurla otluyor.', 'Taze süt ve yün kervanlara hazır!'] },
    { role: 'Madenci', workType: 'mine', names: ['Madenci Kaya', 'Veli', 'Osman', 'Kerem'], color: '#8ab8d0', civilian: true, chatter: ['Maden ocağından saf demir ve ruh taşı çıkarıyoruz!', 'Kazma sesleri tüm vadiyi inletiyor!'] },
    { role: 'Terzi', workType: 'tailor', names: ['Terzi Elif', 'Dokumacı Sema', 'Selim'], color: '#f08fb4', civilian: true, chatter: ['Tezgâhta rengârenk ipek cübbeler dokuyoruz!', 'Yetiştiriciler için dayanıklı giysiler hazır!'] },
    { role: 'Köy Çocuğu', names: ['Minik Can', 'Küçük Ece', 'Ufak Mert'], color: '#8ee8ff', civilian: true, chatter: ['Büyüyünce ben de kılıç ustası olacağım!', 'Gökte parlayan gemiler gördüm!', 'Yıldırım sütunu çok havalı!'] },
    { role: 'Köy Bekçisi', names: ['Bekçi Kaya', 'Nöbetçi Demir', 'Korucu Alp'], color: '#6cb4d4', civilian: false, guard: true, chatter: ['Köy kalkanı ve bekçiler nöbette, gözümüz dört açık!'] }
  ],
  city: [
    { role: 'Şehirli', names: ['Hakan', 'Derya', 'Burak', 'Selin', 'Kaan'], color: '#d8cfb8', civilian: true, chatter: ['Başkentte bugün pazar çok kalabalık!', 'Yeşim İletişim Ağından gelen haberleri duydun mu?', 'Turnuva yaklaşıyor!'] },
    { role: 'Demirci', workType: 'smithy', names: ['Usta Orhan', 'Demirci Turan', 'Çekiç Kemal'], color: '#ff9f68', civilian: true, chatter: ['En keskin kılıçlar benim örsümden çıkar!', 'Ruh çeliği fiyatları yükseldi.'] },
    { role: 'Terzi', workType: 'tailor', names: ['Usta Terzi Lale', 'İpekçi Nehir', 'Dokumacı Bilge'], color: '#f08fb4', civilian: true, chatter: ['Altın işlemeli ipek cübbeler diktim!', 'Şehrin giysi üretimi tüm kıtaya yetiyor!'] },
    { role: 'Madenci', workType: 'mine', names: ['Cevherci Sinan', 'Madenci Murat'], color: '#8ab8d0', civilian: true, chatter: ['Şehir madeninden yeni ruh kristalleri geldi!', 'Ocak arabaları dolu dönüyor!'] },
    { role: 'Çiftçi', workType: 'farm', names: ['Bahçıvan İrfan', 'Ekinci Leyla'], color: '#d4b46a', civilian: true, chatter: ['Şehir çevresindeki tarlalar ambarları dolduruyor!'] },
    { role: 'Şehir Muhafızı', names: ['Muhafız Bora', 'Nöbetçi Yavuz', 'Komutan Ertuğ'], color: '#7fb3e8', civilian: false, guard: true, chatter: ['Şehir surları ve koruma formasyonları bizim gözetimimizde!'] }
  ],
  castle: [
    { role: 'Kale Muhafızı', names: ['Nöbetçi Oğuz', 'Muhafız Göktürk', 'Mızrakçı Aras'], color: '#9ab8d4', civilian: false, guard: true, chatter: ['Sur nöbeti ve kalkan dizisi aktif!'] },
    { role: 'Yüzbaşı', names: ['Yüzbaşı Barış', 'Subay Alparslan'], color: '#f6c445', civilian: false, guard: true, chatter: ['İstilacılar yaklaşırsa borazanı çalın!'] },
    { role: 'Demirci', workType: 'smithy', names: ['Kale Demircisi Uğur', 'Zırhçı Kaya'], color: '#ff9f68', civilian: true, chatter: ['Kale garnizonu için zırh ve ok dövüyorum!'] },
    { role: 'Ulak', names: ['Ulak Deniz', 'Haberci Rüzgar'], color: '#c8d6a8', civilian: true, chatter: ['Ruhsal kule kesilirse mektupları atla ben taşıyorum!'] }
  ],
  sect: [
    { role: 'Dış Mürit', names: ['Mürit Eren', 'Mürit Sude', 'Mürit Berk', 'Mürit Ada'], color: '#56e3c2', civilian: false, guard: true, chatter: ['Sabah meditasyonu ruhu arındırır.', 'Tarikat formasyonu tüm zirveyi koruyor!'] },
    { role: 'İç Mürit', names: ['Kıdemli Doğa', 'Kıdemli Kuzey', 'Kıdemli Umut'], color: '#8ee8ff', civilian: false, guard: true, chatter: ['Alem atlamak için acele etme, temelini sağlam kur.'] },
    { role: 'Terzi', workType: 'tailor', names: ['Çırak Taha', 'Cübbeci Sema'], color: '#a8c8b0', civilian: true, chatter: ['Tarikat cübbelerini yeni dokuduk, tertemiz!', 'Hoş geldiniz kıdemli kardeş!'] }
  ]
};

let settlementCheckT = 0;
function updateSettlementLife(dtRaw) {
  settlementCheckT -= dtRaw;
  if (settlementCheckT > 0) return;
  settlementCheckT = 0.65;

  const p = state.player;
  if (!state.populatedSettlements) state.populatedSettlements = {};

  for (const s of state.settlements || []) {
    if (s.type === 'ruin' || s.id === 'home_clan') continue;
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    const isPop = !!state.populatedSettlements[s.id];

    if (d < 1150 && !isPop) {
      state.populatedSettlements[s.id] = true;
      const isBorderOutpost = s.cont === 'ice_border';
      const key = s.type === 'clan' ? 'sect' : (CITIZEN_PROFILES[s.type] ? s.type : 'village');
      const pool = CITIZEN_PROFILES[key];
      const sWorks = (state.villageWorks || []).filter(w => w.settlementId === s.id);
      const count = isBorderOutpost ? 6 : s.type === 'city' ? 9 : s.type === 'village' ? 8 : s.type === 'sect' ? 6 : 5;
      const townR = s.type === 'city' ? 175 : s.type === 'village' ? 145 : s.type === 'sect' ? 135 : 120;
      const baseLv = isBorderOutpost ? 14 : s.type === 'sect' ? 8 : s.type === 'castle' ? 6 : s.type === 'city' ? 4 : 2;
      const borderRoles = [
        { role: 'Sınır Yüzbaşısı', names: ['Korgeneral Ayaz', 'Yüzbaşı Bora', 'Komutan Kutup'], color: '#ffe27a', chatter: ['Buz Duvarı’nda nöbetteyiz! Dış uzay gemileri içeri asla giremez!', 'İstilacılar kırık açtığı an tüm karakollar yardıma koşar!'] },
        { role: 'Buzul Muhafızı', names: ['Kırağı', 'Alper', 'Buzul', 'Tuna', 'Sarp'], color: '#78d6ff', chatter: ['Duvar kalınlaştı ama gökyüzündeki dış uzay gemilerini hep izliyoruz.', 'Kırık açıldığında duvar kendini onarana dek geçidi kapatırız!'] }
      ];

      for (let i = 0; i < count; i++) {
        const prof = isBorderOutpost ? borderRoles[i === 0 ? 0 : 1] : pool[i % pool.length];
        const isGuardUnit = isBorderOutpost || !!prof.guard;
        const isCivUnit = !isBorderOutpost && !!prof.civilian;
        const matchedPlot = prof.workType ? sWorks.find(w => w.type === prof.workType) : null;
        const ang = (i / count) * Math.PI * 2 + 0.3;
        const rad = 36 + (i % 3) * (townR * 0.28);
        const cx = matchedPlot ? matchedPlot.x + (Math.random() - 0.5) * 24 : s.x + Math.cos(ang) * rad;
        const cy = matchedPlot ? matchedPlot.y + (Math.random() - 0.5) * 18 : s.y + Math.sin(ang) * rad;
        const lv = isBorderOutpost ? (i === 0 ? baseLv + 4 : baseLv) : (isGuardUnit ? baseLv + 3 : Math.max(1, baseLv - 1));
        const rIdx = Math.min(data.realms.length - 1, Math.floor((lv - 1) / 36));
        const tIdx = Math.floor(((lv - 1) % 36) / 9);
        const lIdx = ((lv - 1) % 9) + 1;
        const maxHp = Math.round(organicHpForLevel(lv) * (isBorderOutpost ? 1.55 : isGuardUnit ? 1.35 : 0.75));
        const nm = prof.names[(i + s.name.length) % prof.names.length];
        state.entities.push({
          id: `cit_${s.id}_${i}`,
          settlementId: s.id,
          workPlotId: matchedPlot ? matchedPlot.id : null,
          workType: prof.workType || null,
          isCitizen: !isBorderOutpost,
          isCivilian: isCivUnit,
          isGuard: isGuardUnit,
          isBorderGuard: isBorderOutpost,
          kind: isGuardUnit ? 'soldier' : 'clan',
          role: prof.role,
          clan: isBorderOutpost ? 'border_guard' : (s.owner || s.id),
          factionName: isBorderOutpost ? 'Buzul Sınır Muhafızları' : s.name,
          name: isBorderOutpost ? `🛡️ ${nm}` : `${nm} (${prof.role})`,
          color: prof.color || s.color || '#d8cfb8',
          x: cx,
          y: cy,
          homeX: s.x,
          homeY: s.y,
          townRadius: townR,
          radius: isBorderOutpost && i === 0 ? 15 : 12,
          realm: rIdx,
          tier: tIdx,
          level: lIdx,
          hp: maxHp,
          maxHp,
          atk: Math.round(organicAtkForLevel(lv) * (isBorderOutpost ? 1.2 : isGuardUnit ? 1.05 : 0.45)),
          def: Math.round(organicDefForLevel(lv) * (isBorderOutpost ? 1.15 : 1.0)),
          spd: isCivUnit ? 46 : isBorderOutpost ? 92 : 76,
          stones: 8,
          insight: 0,
          hostile: false,
          isCompanion: false,
          chatter: prof.chatter,
          dialogues: prof.chatter,
          facing: Math.random() < 0.5 ? 1 : -1,
          anim: Math.random() * 6,
          cd: 0.6,
          windup: 0,
          hurt: 0,
          stun: 0,
          wanderT: Math.random() * 2.5
        });
      }
    } else if (d > 1750 && isPop) {
      delete state.populatedSettlements[s.id];
      state.entities = state.entities.filter(e => !(e.settlementId === s.id && !e.isCompanion));
    }
  }
}

function updateContextHint() {
  const p = state.player;
  const hint = document.getElementById('context-hint');
  if (!hint) return;
  let nearVein = false;
  for (const r of state.resources) {
    if (r.type === 'vein' && Math.hypot(r.x - p.x, r.y - p.y) < 92) { nearVein = true; break; }
  }
  const nearTower = (state.commTowers || []).find(t => Math.hypot(t.x - p.x, t.y - p.y) < 96);
  const nearNpc = state.entities
    .filter(e => (e.kind === 'clan' || e.kind === 'soldier') && !e.hostile && !e.sparring && e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 92)
    .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  const nearRuin = (state.ruins || []).find(r => Math.hypot(r.x - p.x, r.y - p.y) < 105);
  const nearSet = (state.settlements || []).find(s => s.id !== 'home_clan' && Math.hypot(s.x - p.x, s.y - p.y) < 105);
  const nearParty = (state.parties || []).find(pt => pt.hp > 0 && !pt.isPlayerExpedition && Math.hypot(pt.x - p.x, pt.y - p.y) < 105);
  const nearCaravan = state.entities.find(e => e.kind === 'caravan' && Math.hypot(e.x - p.x, e.y - p.y) < 92);
  const merch = state.entities.find(e => e.kind === 'merchant');
  const nearRes = state.resources.find(r => r.type !== 'vein' && r.amt > 0 && Math.hypot(r.x - p.x, r.y - p.y) < 62);
  const nearSect = state.factions.find(f => f.type === 'sect' && Math.hypot(f.x - p.x, f.y - p.y) < 95);
  if (nearTower) {
    hint.textContent = nearTower.status === 'online'
      ? `📡 ${nearTower.name} — Ruhsal Ağı Aç`
      : `⚠️ ${nearTower.name} (YIKILDI) — Dokun & Onar`;
    hint.onclick = () => uiHooks.openSpiritNetModal && uiHooks.openSpiritNetModal(nearTower.id);
    hint.classList.add('show');
  } else if (nearParty) {
    hint.textContent = `🚩 ${nearParty.name} — Dokun & Etkileş`;
    hint.onclick = () => uiHooks.openPartyModal && uiHooks.openPartyModal(nearParty.id);
    hint.classList.add('show');
  } else if (nearSet) {
    const ico = nearSet.type === 'city' ? '🏙️' : nearSet.type === 'castle' ? '🏰' : nearSet.type === 'village' ? '🏡' : nearSet.type === 'ruin' ? '🕳️' : '⛩️';
    hint.textContent = `${ico} ${nearSet.name} — Dokun & Gir`;
    hint.onclick = () => uiHooks.openSettlementModal && uiHooks.openSettlementModal(nearSet.id);
    hint.classList.add('show');
  } else if (nearRuin) {
    hint.textContent = `🕳️ ${nearRuin.name} — Dokun & Keşfet`;
    hint.onclick = () => {
      startRuinChallenge(nearRuin);
      showBanner(`🕳️ ${nearRuin.name}`, 'Kadim muhafızlar uyandı! Hepsini yenip hazineyi al!', nearRuin.color || '#ffe27a');
    };
    hint.classList.add('show');
  } else if (nearNpc) {
    hint.textContent = `💬 ${nearNpc.name} — Dokun & Etkileş`;
    hint.onclick = () => uiHooks.openNpcModal(nearNpc.id);
    hint.classList.add('show');
  } else if (nearCaravan) {
    hint.textContent = `🐪 ${nearCaravan.name} — Dokun & Ticaret`;
    hint.onclick = () => uiHooks.openTrade('yellow');
    hint.classList.add('show');
  } else if (merch && Math.hypot(merch.x - p.x, merch.y - p.y) < 76) {
    hint.textContent = '⚖️ Tüccar ile Ticaret Yap';
    hint.onclick = () => uiHooks.openTrade('merchant');
    hint.classList.add('show');
  } else if (nearRes) {
    hint.textContent = nearRes.type === 'herb' ? `🌿 Ruhsal Ot Topla (${nearRes.amt})` : `🪨 Ruh Taşı Kaz (${nearRes.amt})`;
    hint.onclick = () => harvestResource(nearRes);
    hint.classList.add('show');
  } else if (nearSect) {
    hint.textContent = `⛩️ ${nearSect.name} — Tarikat Salonu`;
    hint.onclick = () => uiHooks.openWorldTab('factions');
    hint.classList.add('show');
  } else if (nearVein && !p.meditating) {
    hint.textContent = '🧘 Qi Damarı Yakın! Dokun ve Medite Et (×2.4)';
    hint.onclick = () => { p.meditating = true; uiHooks.updateHUD(); };
    hint.classList.add('show');
  } else {
    hint.classList.remove('show');
  }
}

// Enemy hit on player or another unit (organic DEF mitigation + Perfect Parry!)
function enemyStrike(e, target) {
  const p = state.player;
  if (target !== p) {
    const tDef = target.def != null ? target.def : organicDefForLevel(getGlobalLevel(target.realm || 0, target.tier || 0, target.level || 1));
    const dmg = Math.max(1, Math.round(e.atk * (100 / (100 + tDef))));
    target.hp -= dmg;
    target.hurt = 0.2;
    spawnBurst(target.x, target.y, '#ff8d6b', 5, 50, 0.28, 2);
    return;
  }
  if (p.z > 24) { floatText(p.x, p.y - p.z - 28, 'Hava Kaçınması!', '#7ef9ff'); return; }
  // Perfect Parry! Stuns attacker, restores +18 MP, unlocks Counter Strike!
  if (p.parryTimer > 0) {
    p.parryTimer = 0;
    p.counterReady = true;
    state.slowMo = 0.26;
    gainMp(18);
    e.stun = 1.65;
    e.windup = 0;
    p.comboHint = '⚡ PARRY! [⚔️ SALDIR] → ANİ KARŞI KESİK!';
    spawnBurst(p.x, p.y - 8, '#ffe26a', 20, 130, 0.45, 3);
    floatText(p.x, p.y - 36, '🛡️ MÜKEMMEL PARRY! (+18 MP)', '#ffe26a', true);
    floatText(e.x, e.y - 30, '💫 SERSEMLEDİ!', '#ffe26a', true);
    sfx('break', p.realm);
    return;
  }
  if (p.invulnTimer > 0) {
    p.counterReady = true;
    state.slowMo = 0.32;
    gainMp(12);
    p.comboHint = '⚡ KAÇINMA! [⚔️ SALDIR] veya [T1] → GÖLGE YANKISI!';
    spawnBurst(p.x, p.y, '#7ef9ff', 14, 110, 0.4, 3);
    floatText(p.x, p.y - 34, '⚡ MÜKEMMEL KAÇINMA! (+12 MP)', '#7ef9ff', true);
    sfx('qi', p.realm);
    return;
  }
  if (admin.godMode || state.pendingRegress) return;
  const pDef = defFor(p.realm, p.tier, p.level);
  const dmg = Math.max(1, Math.round(e.atk * (100 / (100 + pDef))));
  p.hp -= dmg;
  p.hurtTimer = 0.25;
  const big = dmg > p.maxHp * 0.25;
  state.camera.shake = Math.max(state.camera.shake, big ? 9 : 4);
  floatText(p.x, p.y - 26, `-${formatNum(dmg)}`, '#ff6b6b', big);
  spawnBurst(p.x, p.y, '#ff6b6b', big ? 14 : 6, 75, 0.3, 2);
  sfx('hit', p.realm);
  if (e.sparring && p.hp <= Math.max(10, p.maxHp * 0.2)) {
    e.sparring = false;
    e.hostile = false;
    e.hp = e.maxHp;
    p.hp = p.maxHp;
    gainQi(20, true);
    meta.insight += 5;
    saveMeta();
    showBanner(`🥋 İDMAN BİTTİ — ${e.name}`, 'Güzel antrenmandı! +20 Qi!', '#7ef9ff');
    return;
  }
  if (p.hp <= 0) { p.hp = 0; playerDefeated(`${e.name} seni öldürdü`); }
}

// TRUE DEATH -> FULL STAT-RESET REGRESSION! (No free center teleport!)
export function playerDefeated(reason = 'Savaşta öldün') {
  if (state.pendingRegress) return;
  state.tribulation = null;
  state.camera.flash = 0.55;
  state.camera.flashColor = '#ff3b4e';
  addLog(`☠️ ${reason}! Zaman geriye sarılıyor...`);
  triggerRegression(`☠️ ${reason} — Tüm istatistikler sıfırlanıyor`);
}
