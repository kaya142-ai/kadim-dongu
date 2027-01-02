import {
  state,
  meta,
  admin,
  SEASONS,
  START_X,
  START_Y,
  saveMeta,
  saveRun,
  getGlobalLevel,
  organicHpForLevel,
  organicAtkForLevel,
  organicDefForLevel,
  formatStones
} from './state.js';
import { sfx } from './audio.js';
import { broadcastSpiritNews, getCommCoverage } from './formations_net.js';

// ==================== CALENDAR DAY HELPER ====================
export function getAbsoluteDay() {
  const c = state.calendar || { year: 1, seasonIdx: 0, day: 1 };
  return ((Math.max(1, c.year || 1) - 1) * 100) + ((c.seasonIdx || 0) * 25) + (c.day || 1);
}

export function formatCalendarDate(absDay) {
  const d0 = Math.max(1, absDay) - 1;
  const year = Math.floor(d0 / 100) + 1;
  const rem = d0 % 100;
  const seasonIdx = Math.floor(rem / 25);
  const day = (rem % 25) + 1;
  return `Y${year} ${SEASONS[seasonIdx] || 'İlkbahar'} G${day}`;
}

// ==================== WAYPOINT NAVIGATION (REPLACES CHEAT TELEPORTS!) ====================
export function setWaypoint(x, y, name, color = '#ffe27a') {
  state.waypoint = { x: Math.round(x), y: Math.round(y), name: name || 'Hedef', color };
  state.floatingTexts.push({
    x: state.player.x,
    y: state.player.y - 38,
    text: `🧭 Rota Çizildi: ${name}`,
    color,
    vy: -34,
    life: 1.8,
    maxLife: 1.8,
    big: true
  });
}

export function clearWaypoint() {
  state.waypoint = null;
}

// ==================== MORALITY, KARMA, BOUNTY & REPUTATION ====================
export function getMoralityTitle() {
  const s = state.social || defaultSocialState();
  if ((s.bounty || 0) >= 220 || (s.karma || 0) <= -70) return { label: 'Kanlı İblis (Aranıyor)', color: '#ff4757' };
  if ((s.bounty || 0) >= 80 || (s.karma || 0) <= -25) return { label: 'Karanlık Entrikacı', color: '#ff7f50' };
  if ((s.karma || 0) >= 75 && (s.fame || 0) >= 60) return { label: 'Erdemli Kılıç Azizi', color: '#ffe27a' };
  if ((s.karma || 0) >= 30) return { label: 'Saygın Yetiştirici', color: '#56e3c2' };
  return { label: 'Gizemli Regresör', color: '#8ee8ff' };
}

export function defaultSocialState() {
  return {
    karma: 0,           // -100 (zalim) .. +100 (erdemli)
    fame: 10,           // 0 .. 500
    infamy: 0,          // 0 .. 500
    bounty: 0,          // Ruh Taşı cinsinden kelle ödülü
    murderCount: 0,
    theftCount: 0,
    cheatingCount: 0,
    vow: null,          // 'revenge' | 'redemption' | 'conspiracy'
    storyFlags: {},     // Seçimlerin geleceği değiştirdiği kader bayrakları
    triggeredEvents: [],// Bu hayatta tetiklenmiş roman olayları
    regretsResolved: [],// Önceki hayattan telafi edilen pişmanlıklar
    relationships: {},  // npcKey -> { trust, affection, respect, jealousy, status, lastTalkDay, lastGiftDay, crimesSeen, history[] }
    bloodFeuds: [],     // Kan davası açılan klan/tarikat/kişi listesi
    factionStanding: {},// factionId -> -100..+100
    ambushCd: 28,
    enforcerCd: 40,
    intrigueCd: 0
  };
}

export function ensureSocialState() {
  if (!state.social) state.social = defaultSocialState();
  const s = state.social;
  if (!s.storyFlags) s.storyFlags = {};
  if (!Array.isArray(s.triggeredEvents)) s.triggeredEvents = [];
  if (!Array.isArray(s.regretsResolved)) s.regretsResolved = [];
  if (!s.relationships) s.relationships = {};
  if (!Array.isArray(s.bloodFeuds)) s.bloodFeuds = [];
  if (!s.factionStanding) s.factionStanding = {};
  return s;
}

export function resetSocialForNewLife() {
  // Zaman geri sarıldığında NPC hafızaları, ilişkiler, evlilikler ve kelle ödülleri sıfırlanır!
  // (Yalnızca oyuncunun önceki hayat anıları meta.pastRegrets / meta.life içinde kalır!)
  state.social = defaultSocialState();
  state.pendingStoryEvent = null;
  state.waypoint = null;
  // Başlangıç klan ilişkileri (gerçekçi temel değerler)
  const rels = state.social.relationships;
  rels.lin_feng = { trust: 32, affection: 18, respect: 35, jealousy: 0, status: 'acquaintance', lastTalkDay: -9, lastGiftDay: -9, history: ['Klan liderin ve ustan.'] };
  rels.lin_mei = { trust: 28, affection: 26, respect: 25, jealousy: 0, status: 'friend', lastTalkDay: -9, lastGiftDay: -9, history: ['Önceki hayatında seni korumak için canını vermişti… ama bu döngüde bunu henüz bilmiyor.'] };
  rels.aunt_su = { trust: 34, affection: 24, respect: 30, jealousy: 0, status: 'friend', lastTalkDay: -9, lastGiftDay: -9, history: ['Seni büyüten klan şifacısı.'] };
  rels.bro_chen = { trust: 24, affection: 18, respect: 18, jealousy: 0, status: 'acquaintance', lastTalkDay: -9, lastGiftDay: -9, history: ['Aynı avluda yetiştiğin genç kardeş.'] };
}

// ==================== MULTI-DIMENSIONAL RELATIONSHIP ENGINE ====================
export const REL_STATUS_META = {
  blood_feud: { label: 'Kan Davalı ☠️', color: '#ff3b4e' },
  betrayed: { label: 'İhanete Uğradı 💔', color: '#ff5e57' },
  rival: { label: 'Düşman Rakip ⚔️', color: '#ff8a5b' },
  stranger: { label: 'Yabancı', color: '#9eb5aa' },
  acquaintance: { label: 'Tanıdık', color: '#9ed9f2' },
  friend: { label: 'Dost', color: '#7ef5aa' },
  sworn: { label: 'Kan Kardeşi 🛡️', color: '#56e3c2' },
  courting: { label: 'Gönül Bağı 🌹', color: '#ff9ec4' },
  dao_partner: { label: 'Dao Yoldaşı 💞', color: '#f6c445' },
  married: { label: 'Eş (Evli) 💍', color: '#ffe27a' }
};

export function getNpcRelKey(npc) {
  if (!npc) return 'unknown';
  return npc.npcKey || npc.id || npc.name;
}

export function getRelationship(npc) {
  const s = ensureSocialState();
  const k = getNpcRelKey(npc);
  if (!s.relationships[k]) {
    const isSameClan = !!(meta.sect && meta.sect.id && npc && npc.clan === meta.sect.id);
    s.relationships[k] = {
      trust: isSameClan ? 18 : 6,
      affection: isSameClan ? 12 : 4,
      respect: isSameClan ? 14 : 6,
      jealousy: 0,
      status: isSameClan ? 'acquaintance' : 'stranger',
      lastTalkDay: -9,
      lastGiftDay: -9,
      history: []
    };
  }
  return s.relationships[k];
}

export function getActivePartners() {
  const s = ensureSocialState();
  return Object.entries(s.relationships || {})
    .filter(([, r]) => r && (r.status === 'dao_partner' || r.status === 'married' || r.status === 'courting'))
    .map(([key, rel]) => ({ key, rel }));
}

export function getDualCultivationBonus() {
  const partners = getActivePartners().filter(x => x.rel.status === 'dao_partner' || x.rel.status === 'married');
  if (!partners.length) return 0;
  // Extra bonus if married (+25% Qi), dao_partner (+15% Qi)
  return partners.some(x => x.rel.status === 'married') ? 0.25 : 0.15;
}

function recalcRelStatus(rel) {
  if (rel.status === 'blood_feud' || rel.status === 'betrayed') return;
  if (rel.trust <= -25) { rel.status = 'rival'; return; }
  if (rel.status === 'married' || rel.status === 'dao_partner' || rel.status === 'courting' || rel.status === 'sworn') return;
  if (rel.trust >= 45 && rel.respect >= 35) rel.status = 'friend';
  else if (rel.trust >= 15) rel.status = 'acquaintance';
  else rel.status = 'stranger';
}

export function interactTalkNpc(npc) {
  const s = ensureSocialState();
  const rel = getRelationship(npc);
  const today = getAbsoluteDay();
  if (rel.status === 'blood_feud' || rel.status === 'betrayed') {
    return { ok: false, msg: 'Sana bakmaya bile tahammül edemiyor! Aranızda derin bir kin/ihanet var.' };
  }
  if (rel.lastTalkDay === today) {
    return { ok: false, alreadyToday: true, msg: 'Bugün zaten uzun uzun sohbet ettiniz. Güven bir günde zorla kazanılmaz; yarın tekrar görüş veya görev/savaşta kendini kanıtla.' };
  }
  rel.lastTalkDay = today;
  // Murder/bounty hurts trust with honorable NPCs!
  const isHonorable = !npc.hostile && npc.clan !== 'crimson_clan';
  if (isHonorable && (s.bounty || 0) >= 80) {
    rel.trust = Math.max(-50, rel.trust - 8);
    recalcRelStatus(rel);
    return { ok: true, msg: `"Üzerinde kan ve ${formatStones(s.bounty)} kelle ödülü varken benimle rahatça konuşabileceğini mi sandın?!" (Güven -8)` };
  }
  const tGain = 5 + (s.karma >= 25 ? 2 : 0);
  const aGain = 3;
  rel.trust = Math.min(100, rel.trust + tGain);
  rel.affection = Math.min(100, rel.affection + aGain);
  rel.respect = Math.min(100, rel.respect + 2);
  recalcRelStatus(rel);
  if (!meta.npcAffinity) meta.npcAffinity = {};
  meta.npcAffinity[getNpcRelKey(npc)] = Math.round((rel.trust + rel.affection) / 2);
  saveMeta();
  return { ok: true, tGain, aGain, rel };
}

export function interactGiftNpc(npc) {
  const s = ensureSocialState();
  const rel = getRelationship(npc);
  const p = state.player;
  const today = getAbsoluteDay();
  if (rel.status === 'blood_feud') {
    return { ok: false, msg: 'Kan davalın senin hediyeni yüzüne fırlattı! Önce kan borcunu ödemeden barış olmaz.' };
  }
  if (rel.lastGiftDay === today) {
    return { ok: false, msg: 'Bugün zaten hediye verdin. Sürekli eşya yığmak samimiyetsiz görünür — başka bir gün gel.' };
  }
  let used = '';
  if ((p.inv && p.inv.herb) > 0) { p.inv.herb--; used = '1 Ruhsal Ot'; }
  else if (p.stones >= 20) { p.stones -= 20; used = '20D Ruh Taşı'; }
  else return { ok: false, msg: 'Anlamlı bir hediye için en az 1 Ruhsal Ot veya 20D Ruh Taşı gerek.' };

  rel.lastGiftDay = today;
  if (rel.status === 'betrayed') {
    rel.jealousy = Math.max(0, rel.jealousy - 12);
    rel.trust = Math.min(100, rel.trust + 6);
    rel.history.unshift(`Y${state.calendar.year} G${state.calendar.day}: Özür hediyesi (${used}) verildi.`);
    return { ok: true, msg: `"${used} ile gönlümü hemen alacağını sanma… ama çabanı gördüm." (Kıskançlık -12, Güven +6)` };
  }
  rel.trust = Math.min(100, rel.trust + 7);
  rel.affection = Math.min(100, rel.affection + 9);
  rel.respect = Math.min(100, rel.respect + 4);
  recalcRelStatus(rel);
  if (!meta.npcAffinity) meta.npcAffinity = {};
  meta.npcAffinity[getNpcRelKey(npc)] = Math.round((rel.trust + rel.affection) / 2);
  saveMeta();
  return { ok: true, used, rel, msg: `${used} hediye ettin! Güven +7 · Sevgi +9` };
}

export function attemptRomanceOrBond(npc, action) {
  const s = ensureSocialState();
  const rel = getRelationship(npc);
  const k = getNpcRelKey(npc);
  const p = state.player;
  if (rel.status === 'blood_feud' || rel.status === 'betrayed' || rel.status === 'rival') {
    return { ok: false, msg: 'Aranızdaki düşmanlık yüzünden bunu reddetti!' };
  }

  // Sworn Brotherhood (Kan Kardeşliği)
  if (action === 'sworn') {
    if (rel.trust < 55 || rel.respect < 45) {
      return { ok: false, msg: 'Kan Kardeşliği için en az 55 Güven ve 45 Saygı gerekir.' };
    }
    rel.status = 'sworn';
    rel.trust = Math.min(100, rel.trust + 12);
    rel.history.unshift('Kan Kardeşi yemini edildi.');
    s.fame += 15;
    broadcastSpiritNews(`🛡️ ${npc.name} ile Kan Kardeşliği yemini edildi!`, { regionId: 'jade_valley', category: 'haber' });
    sfx('break', p.realm);
    return { ok: true, msg: `🛡️ ${npc.name} ile kılıç üzerine Kan Kardeşliği yemini ettiniz! Artık seni ölüme dek savunacak!` };
  }

  // Check if player ALREADY has another romantic partner -> CHEATING / SCANDAL!
  const otherPartners = getActivePartners().filter(x => x.key !== k);
  let cheatingTriggered = false;
  if (otherPartners.length > 0 && (action === 'court' || action === 'dao_partner' || action === 'marry')) {
    cheatingTriggered = true;
    s.cheatingCount = (s.cheatingCount || 0) + 1;
    s.karma = Math.max(-100, (s.karma || 0) - 18);
    s.infamy = (s.infamy || 0) + 20;
    for (const op of otherPartners) {
      op.rel.jealousy = Math.min(100, (op.rel.jealousy || 0) + 55);
      op.rel.trust = Math.max(-60, op.rel.trust - 45);
      op.rel.affection = Math.max(-40, op.rel.affection - 40);
      if (op.rel.jealousy >= 55) {
        op.rel.status = 'betrayed';
        op.rel.history.unshift(`💔 ${npc.name} ile aldatıldığını öğrendi!`);
        const ent = (state.entities || []).find(e => getNpcRelKey(e) === op.key && e.hp > 0);
        if (ent) {
          ent.isCompanion = false;
          ent.hostile = true;
          ent.speech = '💔 BENİ ALDATTIN! BUNUN HESABINI VERECEKSİN!';
          ent.speechT = 6.5;
        }
        broadcastSpiritNews(
          `💔 SKANDAL: Bir yetiştiricinin ${npc.name} ile gizli ilişkisi açığa çıktı! Aldatılan eşi intikam yemini etti!`,
          { regionId: 'jade_valley', category: 'uyari' }
        );
      }
    }
  }

  if (action === 'court') {
    if (rel.trust < 38 || rel.affection < 32) {
      return { ok: false, msg: 'Gönül Bağı kurmak için en az 38 Güven ve 32 Sevgi gerekir.' };
    }
    rel.status = 'courting';
    rel.affection = Math.min(100, rel.affection + 12);
    rel.history.unshift('Gönül bağı başladı.');
    sfx('qi', p.realm);
    return {
      ok: true,
      cheated: cheatingTriggered,
      msg: cheatingTriggered
        ? `🌹 ${npc.name} duygularına karşılık verdi — AMA önceki eşin/yoldaşın aldatıldığını duydu ve öfkeyle ayaklandı!`
        : `🌹 ${npc.name} ile aranızda derin bir Gönül Bağı filizlendi!`
    };
  }

  if (action === 'dao_partner') {
    if (rel.trust < 62 || rel.affection < 60) {
      return { ok: false, msg: 'Dao Yoldaşı olmak için en az 62 Güven ve 60 Sevgi gerekir.' };
    }
    rel.status = 'dao_partner';
    rel.trust = Math.min(100, rel.trust + 10);
    rel.affection = Math.min(100, rel.affection + 10);
    rel.history.unshift('Dao Yoldaşı yemini edildi (+%15 Çift Yetiştirme Qi).');
    s.fame += 25;
    broadcastSpiritNews(`💞 ${npc.name} ile Dao Yoldaşlığı yemini edildi!`, { regionId: 'jade_valley', category: 'haber' });
    sfx('break', p.realm);
    return {
      ok: true,
      cheated: cheatingTriggered,
      msg: cheatingTriggered
        ? `💞 ${npc.name} Dao Yoldaşın oldu, ancak aldatılan eski ortağın intikam yeminiyle sana düşman kesildi!`
        : `💞 ${npc.name} artık senin Dao Yoldaşın! (+%15 Çift Yetiştirme Qi Bonusu)`
    };
  }

  if (action === 'marry') {
    if (rel.status !== 'dao_partner' && (rel.trust < 80 || rel.affection < 80)) {
      return { ok: false, msg: 'Evlilik için önce Dao Yoldaşı olmalı veya en az 80 Güven & 80 Sevgi kazanmalısın!' };
    }
    const cost = 150;
    if (p.stones < cost && !admin.godMode) {
      return { ok: false, msg: `Klan düğünü ve çeyiz için ${formatStones(cost)} Ruh Taşı gerekir.` };
    }
    if (!admin.godMode) p.stones -= cost;
    rel.status = 'married';
    rel.trust = 100;
    rel.affection = 100;
    rel.history.unshift('Klan töreniyle evlenildi (+%25 Çift Yetiştirme Qi).');
    s.fame += 50;
    s.storyFlags.married = k;
    broadcastSpiritNews(`💍 BÜYÜK DÜĞÜN: ${npc.name} ile görkemli bir klan töreniyle evlenildi!`, { regionId: 'jade_valley', category: 'haber' });
    sfx('break', p.realm);
    return {
      ok: true,
      cheated: cheatingTriggered,
      msg: cheatingTriggered
        ? `💍 ${npc.name} ile evlendin — ama aldatma skandalı tüm kıtalara yayıldı! Eski eşin sana savaş açtı!`
        : `💍 ${npc.name} ile evlendiniz! Tüm klan kutluyor! (+%25 Çift Yetiştirme Qi Bonusu)`
    };
  }

  return { ok: false, msg: 'Bilinmeyen etkileşim.' };
}

// ==================== CRIME, MURDER CONSEQUENCES & STEALTH THEFT ====================
export function handlePlayerMurderCrime(victim) {
  if (!victim) return null;
  // Beasts, bosses, invaders, Void Demons, Red Night raiders, ruin guards, bandits, conquest enemies & sparring are NOT murder!
  if (
    victim.kind === 'beast' || victim.kind === 'boss' || victim.kind === 'dummy' ||
    victim.isInvader || victim.isVoidDemon || victim.isRedNight || victim.isRuinGuard ||
    victim.isAmbush || victim.isEnforcer || victim.isRival || victim.conquestFactionId ||
    victim.clan === 'crimson_clan' || victim.clan === 'bandit' || victim.sparring
  ) {
    return null;
  }

  const s = ensureSocialState();
  const isNamed = victim.role === 'named' || !!victim.npcKey;
  const isGuard = !!(victim.isGuard || victim.isBorderGuard || victim.kind === 'soldier');
  const isInnocent = !!(victim.isCivilian || victim.isCitizen || victim.isRefugee || isNamed || isGuard);
  if (!isInnocent) return null;

  const bountyAdd = isNamed ? 220 : isGuard ? 140 : 95;
  const karmaDrop = isNamed ? 55 : isGuard ? 35 : 40;
  s.bounty = (s.bounty || 0) + bountyAdd;
  s.karma = Math.max(-100, (s.karma || 0) - karmaDrop);
  s.infamy = (s.infamy || 0) + (isNamed ? 65 : 35);
  s.murderCount = (s.murderCount || 0) + 1;

  const facKey = victim.clan || victim.factionName || 'halk';
  s.factionStanding[facKey] = Math.max(-100, (s.factionStanding[facKey] || 0) - 65);
  if (!s.bloodFeuds.includes(facKey)) s.bloodFeuds.push(facKey);

  // Immediately turn nearby guards, soldiers & faction allies hostile and sound the alarm!
  let witnesses = 0;
  for (const o of state.entities || []) {
    if (!o || o.hp <= 0 || o.id === victim.id) continue;
    if (Math.hypot(o.x - victim.x, o.y - victim.y) < 560) {
      if (o.isGuard || o.isBorderGuard || o.kind === 'soldier' || (o.clan && o.clan === victim.clan && !o.isCivilian)) {
        o.hostile = true;
        o.isCompanion = false;
        o.alertTargetId = 'player';
        o.speech = '⚔️ KATİL! HALKI ÖLDÜRDÜN, HESAP VER!';
        o.speechT = 5.0;
        witnesses++;
      } else if (o.isCivilian) {
        o.speech = '😱 KATİL VAR! MUHAFIZLAR YETİŞİN!';
        o.speechT = 4.5;
        witnesses++;
      }
    }
  }

  // Named clanmates react with horror if you murdered a family member!
  if (victim.clan === 'shadow_willow') {
    for (const nk of ['lin_feng', 'lin_mei', 'aunt_su', 'bro_chen']) {
      if (nk === victim.npcKey) continue;
      const r = s.relationships[nk];
      if (r) {
        r.trust = Math.max(-100, r.trust - 55);
        r.status = 'blood_feud';
        r.history.unshift(`☠️ Klan üyesi ${victim.name} katledildi!`);
      }
    }
  }

  // Synergy with Spirit Relay Network: if regional tower is online, WANTED notice spreads globally!
  const cov = getCommCoverage(victim.x, victim.y);
  if (cov.online) {
    broadcastSpiritNews(
      `🚨 CİNAYET & KELLE ÖDÜLÜ: ${victim.name} katledildi! Suçlunun başına ${formatStones(s.bounty)} ödül kondu — İnfaz Birlikleri yolda!`,
      { regionId: cov.tower ? cov.tower.regionId : 'jade_valley', category: 'uyari' }
    );
  } else {
    state.floatingTexts.push({
      x: state.player.x,
      y: state.player.y - 52,
      text: '📡 Kule kopuk: Cinayet haberi kıtalara henüz yayılmadı!',
      color: '#ffb870',
      vy: -32,
      life: 2.2,
      maxLife: 2.2
    });
  }

  state.floatingTexts.push({
    x: victim.x,
    y: victim.y - 38,
    text: `☠️ CİNAYET! +${formatStones(bountyAdd)} Kelle Ödülü · ${witnesses} Tanık!`,
    color: '#ff4757',
    vy: -44,
    life: 2.4,
    maxLife: 2.4,
    big: true
  });
  saveMeta();
  return { bountyAdd, witnesses };
}

export function attemptStealFromNpc(npc) {
  const s = ensureSocialState();
  const rel = getRelationship(npc);
  const p = state.player;
  if (!npc || npc.hp <= 0) return { ok: false, msg: 'Hedef bulunamadı.' };
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  const nLv = getGlobalLevel(npc.realm || 0, npc.tier || 0, npc.level || 1);
  // Stealth chance higher if player is stronger or it's dark
  const baseChance = Math.max(0.18, Math.min(0.78, 0.44 + (pLv - nLv) * 0.035));
  const success = Math.random() < baseChance;

  s.theftCount = (s.theftCount || 0) + 1;
  s.karma = Math.max(-100, (s.karma || 0) - 12);

  if (success) {
    const lootStones = 18 + Math.floor(Math.random() * 28) + nLv * 2;
    p.stones = (p.stones || 0) + lootStones;
    const gotHerb = Math.random() < 0.45;
    if (gotHerb) p.inv.herb = (p.inv.herb || 0) + 1;
    sfx('coin', p.realm);
    return {
      ok: true,
      caught: false,
      msg: `🧤 Sessizce ${formatStones(lootStones)}${gotHerb ? ' ve 1 Ruhsal Ot' : ''} aşırdın! Kimse fark etmedi (Karma -12).`
    };
  }

  // CAUGHT RED-HANDED!
  s.bounty = (s.bounty || 0) + 45;
  s.infamy = (s.infamy || 0) + 22;
  rel.trust = Math.max(-100, rel.trust - 40);
  rel.respect = Math.max(-50, rel.respect - 30);
  recalcRelStatus(rel);
  npc.isCompanion = false;
  npc.speech = '🚨 HIRSIZ! ÇANTAMI KARIŞTIRIYOR! MUHAFIZLAR!';
  npc.speechT = 5.0;
  if (!npc.isCivilian) npc.hostile = true;
  for (const g of state.entities || []) {
    if (g.hp > 0 && (g.isGuard || g.isBorderGuard) && Math.hypot(g.x - npc.x, g.y - npc.y) < 420) {
      g.hostile = true;
      g.speech = '⚔️ HIRSIZI YAKALAYIN!';
      g.speechT = 4.2;
    }
  }
  broadcastSpiritNews(`🚨 HIRSIZLIK ALARMI: ${npc.name} soyulmaya çalışıldı! (+45D Kelle Ödülü)`, { regionId: 'jade_valley', category: 'uyari' });
  sfx('hit', p.realm);
  return {
    ok: false,
    caught: true,
    msg: `🚨 SUÇÜSTÜ YAKALANDIN! ${npc.name} alarm verdi, muhafızlar saldırıya geçti! (+45D Kelle Ödülü, Güven -40)`
  };
}

// ==================== DYNAMIC AMBUSHES, ENFORCERS & FACTION INTRIGUE ====================
export function spawnAmbushSquad(reason = 'Pusu Birliği', count = 3, isEnforcer = false) {
  const p = state.player;
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  const baseLv = Math.max(2, isEnforcer ? pLv + 2 : pLv + 1);
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const r = 175 + Math.random() * 55;
    const gLv = Math.max(1, baseLv + (i === 0 ? 2 : 0));
    const hp = Math.round(organicHpForLevel(gLv) * (i === 0 ? 1.45 : 0.95));
    state.entities.push({
      id: (isEnforcer ? 'enf_' : 'amb_') + i + '_' + Date.now().toString(36),
      kind: 'clan',
      role: i === 0 ? 'commander' : 'raider',
      isAmbush: !isEnforcer,
      isEnforcer: !!isEnforcer,
      clan: isEnforcer ? 'enforcer' : 'crimson_clan',
      factionName: reason,
      color: isEnforcer ? '#ffe27a' : '#ff4d6d',
      name: i === 0 ? `🗡️ ${reason} Lideri` : `${reason} Suikastçısı`,
      realm: Math.floor((gLv - 1) / 36),
      tier: Math.floor(((gLv - 1) % 36) / 9),
      level: ((gLv - 1) % 9) + 1,
      x: p.x + Math.cos(ang) * r,
      y: p.y + Math.sin(ang) * r,
      homeX: p.x,
      homeY: p.y,
      hp,
      maxHp: hp,
      atk: Math.round(organicAtkForLevel(gLv) * (i === 0 ? 1.12 : 0.9)),
      def: organicDefForLevel(gLv),
      spd: 92,
      radius: i === 0 ? 15 : 13,
      stones: i === 0 ? 55 : 22,
      herbs: i === 0 ? 2 : 0,
      insight: 16,
      hostile: true,
      facing: -1,
      cd: 0.5,
      windup: 0,
      windupMax: 0.44,
      stun: 0,
      vx: 0,
      vy: 0,
      wanderT: 0,
      anim: 0,
      hurt: 0,
      speech: isEnforcer ? '⚖️ İnfaz emri var! Kelle ödülün için geldik!' : '🗡️ PUSU! Kaçacak yerin yok!',
      speechT: 4.5
    });
  }
  sfx('hit', p.realm);
}

export function performIntrigueAction(actionId, targetFactionId = null) {
  const s = ensureSocialState();
  const p = state.player;
  if (actionId === 'clear_bounty') {
    if ((s.bounty || 0) <= 0) return { ok: false, msg: 'Üzerinde aktif kelle ödülü yok.' };
    const pay = Math.round(s.bounty * 1.25);
    if (p.stones < pay && !admin.godMode) return { ok: false, msg: `Aracılara kefaret ödemek için ${formatStones(pay)} gerek.` };
    if (!admin.godMode) p.stones -= pay;
    s.bounty = 0;
    s.bloodFeuds = [];
    // Calm hostile guards
    for (const e of state.entities || []) {
      if ((e.isGuard || e.isBorderGuard) && e.hostile) e.hostile = false;
    }
    broadcastSpiritNews('⚖️ Kefaret ödendi: Aranan bir yetiştirici hakkındaki yakalama emri kaldırıldı.', { regionId: 'jade_valley', category: 'haber' });
    saveRun();
    return { ok: true, msg: `⚖️ ${formatStones(pay)} kefaret ödendi! Kelle ödülün ve muhafız alarmı temizlendi.` };
  }

  if (actionId === 'spark_war') {
    const cost = 65;
    if (p.stones < cost && !admin.godMode) return { ok: false, msg: `Sahte istihbarat yaymak için ${formatStones(cost)} gerek.` };
    const cov = getCommCoverage(p.x, p.y);
    if (!cov.online) return { ok: false, msg: '📡 Bulunduğun bölgede Ruhsal İletişim Kulesi yıkık! Söylenti yaymak için aktif kule bağlantısı gerekir.' };
    if (!admin.godMode) p.stones -= cost;
    s.karma = Math.max(-100, (s.karma || 0) - 10);
    s.infamy = (s.infamy || 0) + 15;
    const facs = (state.factions || []).filter(f => !f.destroyed && f.id !== 'shadow_willow');
    const f1 = facs.find(f => f.id === targetFactionId) || facs[0];
    const f2 = facs.find(f => f.id !== (f1 && f1.id)) || facs[1];
    if (f1 && f2) {
      f1.power = Math.max(20, (f1.power || 80) - 12);
      f2.power = Math.max(20, (f2.power || 80) - 10);
      broadcastSpiritNews(
        `🕵️ ENTRİKA & SAVAŞ: Yeşim Ağına sızdırılan gizli belgeler yüzünden ${f1.name} ile ${f2.name} arasında sınır çatışması patlak verdi!`,
        { regionId: 'jade_valley', category: 'uyari' }
      );
      return { ok: true, msg: `🕵️ Sahte belge Yeşim Ağına yayıldı! ${f1.name} ile ${f2.name} birbirine düştü ve zayıfladı!` };
    }
    return { ok: false, msg: 'Yeterli rakip tarikat bulunamadı.' };
  }

  if (actionId === 'vault_heist') {
    const cost = 25;
    if (p.stones < cost && !admin.godMode) return { ok: false, msg: `Keşif rüşveti için ${formatStones(cost)} gerek.` };
    if (!admin.godMode) p.stones -= cost;
    s.theftCount = (s.theftCount || 0) + 1;
    s.karma = Math.max(-100, (s.karma || 0) - 18);
    const success = Math.random() < 0.56;
    if (success) {
      const gain = 110 + Math.floor(Math.random() * 90);
      p.stones += gain;
      p.inv.herb = (p.inv.herb || 0) + 3;
      sfx('coin', p.realm);
      broadcastSpiritNews('🕵️ GİZEMLİ SOYGUN: Rakip bir tarikatın dış hazinesinden gece yarısı sandıklar çalındı!', { regionId: 'crimson_desert', category: 'uyari' });
      return { ok: true, msg: `🧤 Hazine soygunu kusursuz geçti! +${formatStones(gain)} ve +3 Ruhsal Ot ele geçirdin!` };
    }
    s.bounty = (s.bounty || 0) + 90;
    s.infamy = (s.infamy || 0) + 30;
    spawnAmbushSquad('Tarikat İntikam Pususu', 3, false);
    return { ok: false, msg: '🚨 TUZAK! Hazine bekçileri seni fark etti ve peşine suikastçı saldı! (+90D Kelle Ödülü)' };
  }

  if (actionId === 'hire_spy') {
    const cost = 50;
    if (p.stones < cost && !admin.godMode) return { ok: false, msg: `Casus ağı kurmak için ${formatStones(cost)} gerek.` };
    if (!admin.godMode) p.stones -= cost;
    s.storyFlags.spyNetwork = true;
    s.fame += 10;
    broadcastSpiritNews('🕵️ Gölge Casus Ağı kuruldu: Kızıl Ocak ve Gök Gözcüleri arasındaki gizli yazışmalar izleniyor.', { regionId: 'jade_valley', category: 'haber' });
    return { ok: true, msg: '🕵️ Casus ağı kuruldu! Gelecek roman olaylarında gizli istihbarat seçenekleri açılacak!' };
  }

  return { ok: false, msg: 'Geçersiz entrika.' };
}

// ==================== NOVEL-STYLE DATE-TRIGGERED STORYLINE (REGRESSION + BETRAYAL + CONSPIRACY) ====================
export const NOVEL_EVENTS = [
  {
    id: 'nv_01_awakening',
    triggerDay: 1,
    dateLabel: 'Y1 İlkbahar G1',
    chapter: 'Bölüm I · Önceki Hayatın İhaneti',
    title: '💔 Kanlı Zirve & Kadim Döngünün Uyanışı',
    speaker: 'İç Ses (Önceki Hayat #0 Hatırası)',
    memoryHint: '16 yaşına geri döndüğün gün — intikam, telafi veya komplo yemini et.',
    body: 'Zirveye ulaştığın gece, en güvendiğin kan kardeşin <b>Karanlık Yaşlı Kaan</b> sırtına Kara Lotus zehriyle kaplı kılıcı sapladı. <b>Kıdemli Aybike</b> seni korumak için önüne atlayıp can verdi; <b>Simyacı Bilge Ana</b> zehirlendi; <b>Gölge Söğüt Konağı</b> Kızıl Ocak alevlerinde kül oldu… Son nefesinle göğsündeki <b>Kadim Döngü Mührü</b> kırıldı ve zaman 16 yaşına geri sarıldı! Tüm o acı tarihleri, hainleri ve pişmanlıklarını hâlâ tek tek hatırlıyorsun.',
    choices: [
      {
        id: 'vow_revenge',
        label: '⚔️ Kanlı İntikam Yemini Et',
        desc: 'Kaan ve Kızıl Ocak’ın her bir üyesi bedelini kanla ödeyecek! (+40D Taş, Kılıç Niyeti +1, İntikam Yolu)',
        effect: (s, p) => {
          s.vow = 'revenge';
          s.storyFlags.vowRevenge = true;
          p.stones += 40;
          p.swordIntent = (p.swordIntent || 0) + 1;
          s.karma -= 5;
          return '⚔️ İntikam yemini ruhuna kazındı! (+40D Taş, +1 Kılıç Niyeti)';
        }
      },
      {
        id: 'vow_redemption',
        label: '🛡️ Tüm Pişmanlıkları Telafi Et',
        desc: 'Bu hayatta Aybike, Bilge Ana ve tek bir klan üyesi bile ölmeyecek! (+3 Ot, Karma +20, Klan Güveni +12)',
        effect: (s, p) => {
          s.vow = 'redemption';
          s.storyFlags.vowRedemption = true;
          p.inv.herb = (p.inv.herb || 0) + 3;
          s.karma += 20;
          for (const k of ['lin_feng', 'lin_mei', 'aunt_su', 'bro_chen']) {
            if (s.relationships[k]) s.relationships[k].trust = Math.min(100, s.relationships[k].trust + 12);
          }
          return '🛡️ Pişmanlıkları silme yemini ettin! Klanının güveni arttı (+3 Ot, Karma +20).';
        }
      },
      {
        id: 'vow_conspiracy',
        label: '🕵️ Büyük Dünya Komplosunu Çöz',
        desc: 'Kaan sadece bir piyondu; Buz Duvarı ve Gök Gözcüleri’nin arkasındaki asıl eli bulacağım! (+35D, Casus Sezgisi)',
        effect: (s, p) => {
          s.vow = 'conspiracy';
          s.storyFlags.vowConspiracy = true;
          s.storyFlags.spyNetwork = true;
          p.stones += 35;
          s.fame += 15;
          return '🕵️ Komplo avcısı yemini! Gizli istihbarat seçeneklerin şimdiden açıldı (+35D).';
        }
      }
    ]
  },
  {
    id: 'nv_02_poison_tea',
    triggerDay: 4,
    dateLabel: 'Y1 İlkbahar G4',
    chapter: 'Bölüm II · Zehirli Çay Komplosu',
    title: '☠️ Simyacı Bilge Ana’ya Gizli Suikast',
    speaker: 'Önceki Hayat Hatırası',
    memoryHint: 'Y1 İlkbahar G4: Kara Lotus zehri Simya Ocağı’na sızdırılacak!',
    body: 'Hatırlıyorsun! Önceki hayatında tam bugün — <b>İlkbahar 4. Gün</b> — kervan kılığına girmiş bir hain, <b>Simyacı Bilge Ana</b>’nın iksir ocağına renksiz Kara Lotus zehri kattı ve Bilge Ana haftalar içinde yatağa düştü. Şu an avlunun gölgesinde şüpheli bir ulak dolaşıyor!',
    choices: [
      {
        id: 'intercept_poison',
        label: '⚔️ Suikastçıyı Avluda Yakala & Konuştur',
        desc: 'Haini hemen durdur (Avluda suikastçı belirir, Bilge Ana kurtulur + Kara Mühür kanıtı!)',
        effect: (s, p) => {
          s.storyFlags.savedAuntSu = true;
          s.storyFlags.poisonEvidence = true;
          s.regretsResolved.push('Simyacı Bilge Ana zehirlenmekten kurtarıldı');
          s.karma += 18;
          if (s.relationships.aunt_su) { s.relationships.aunt_su.trust = Math.min(100, s.relationships.aunt_su.trust + 22); s.relationships.aunt_su.affection += 16; }
          p.inv.qi_pill = (p.inv.qi_pill || 0) + 2;
          spawnAmbushSquad('Kara Lotus Zehirci', 2, false);
          broadcastSpiritNews('🕵️ Gölge Söğüt Konağı’nda bir zehir suikastçısı son anda yakalandı! İzler Kızıl Ocak’a uzanıyor.', { regionId: 'jade_valley', category: 'uyari' });
          return '⚔️ Bilge Ana’yı kurtardın ve suikastçıyı ortaya çıkardın! (+2 Qi Hapı, Kara Mühür Kanıtı)';
        }
      },
      {
        id: 'swap_poison',
        label: '🕵️ Zehri Gizlice Değiştirip Asıl Alıcıyı Tuzağa Düşür',
        desc: 'Sessiz entrika! Zehir zararsız çayla değiştirilir, hainin arkasındaki Kaan bağlantısı deşifre olur (+65D).',
        effect: (s, p) => {
          s.storyFlags.savedAuntSu = true;
          s.storyFlags.exposedKaanLink = true;
          s.regretsResolved.push('Zehir komplosu sessizce bozuldu ve Kaan’ın izi bulundu');
          p.stones += 65;
          s.fame += 12;
          if (s.relationships.aunt_su) s.relationships.aunt_su.trust = Math.min(100, s.relationships.aunt_su.trust + 15);
          return '🕵️ Zehir değiştirildi! Mektubun altında Karanlık Yaşlı Kaan’ın gizli mührü çıktı! (+65D)';
        }
      },
      {
        id: 'ignore_poison',
        label: '🌑 Karışma — Kimliğini Gizli Tut',
        desc: 'Geleceği erken değiştirme… (Bilge Ana zehirlenir, pişmanlık büyür; ama hainler seni hafife alır +50D)',
        effect: (s, p) => {
          s.storyFlags.auntSuPoisoned = true;
          s.karma -= 22;
          p.stones += 50;
          if (s.relationships.aunt_su) s.relationships.aunt_su.trust = Math.max(0, s.relationships.aunt_su.trust - 15);
          return '🌑 Sessiz kaldın… Bilge Ana akşam fenalaştı. Bu pişmanlık geleceği gölgeleyecek.';
        }
      }
    ]
  },
  {
    id: 'nv_03_aybike_ambush',
    triggerDay: 9,
    dateLabel: 'Y1 İlkbahar G9',
    chapter: 'Bölüm III · Söğütlü Geçidi Pususu',
    title: '⚔️ Kıdemli Aybike’nin Kader Günü',
    speaker: 'Önceki Hayat Hatırası',
    memoryHint: 'Y1 İlkbahar G9: Kıdemli Aybike, Söğütlü Köyü yolunda Kızıl Ocak pususuna düşecek!',
    body: 'Kalbin sıkışıyor: <b>İlkbahar 9. Gün</b>! Önceki hayatında <b>Kıdemli Aybike</b>, Söğütlü Köyü’ndeki köylüleri korumaya giderken Kızıl Ocak’ın 3 kılıç ustası tarafından pusuya düşürüldü ve ağır yaralanıp ruhsal kökünü yitirdi. Bugün o kaderi kırabilirsin!',
    choices: [
      {
        id: 'save_aybike_direct',
        label: '⚔️ Kılıcını Çek & Pusuyu Bizzat Boz!',
        desc: 'Pusu birliğini karşıla! Aybike kurtulur, Güven +25, Sevgi +25 ve sana ebedi borçlanır!',
        effect: (s, p) => {
          s.storyFlags.savedAybike = true;
          s.regretsResolved.push('Kıdemli Aybike Söğütlü Pususu’ndan kurtarıldı');
          s.karma += 24;
          s.fame += 25;
          if (s.relationships.lin_mei) {
            s.relationships.lin_mei.trust = Math.min(100, s.relationships.lin_mei.trust + 25);
            s.relationships.lin_mei.affection = Math.min(100, s.relationships.lin_mei.affection + 25);
            s.relationships.lin_mei.respect = Math.min(100, s.relationships.lin_mei.respect + 20);
            s.relationships.lin_mei.history.unshift('Söğütlü Pususu’nda hayatını kurtardın!');
          }
          spawnAmbushSquad('Kızıl Ocak Pusu Birliği', 3, false);
          return '⚔️ Pusu birliği açığa çıktı! Aybike yanında savaşa hazır (+25 Güven & Sevgi)!';
        }
      },
      {
        id: 'warn_spirit_net',
        label: '📡 Yeşim İletişim Ağı’ndan Acil Uyarı Gönder',
        desc: 'Yeşim Vadi Kulesi ÇEVRİMİÇİ ise Aybike pusudan sıyrılır! (Kule yıkıksa mesaj ulaşmaz!)',
        effect: (s) => {
          const cov = getCommCoverage(START_X, START_Y);
          if (cov.online) {
            s.storyFlags.savedAybike = true;
            s.regretsResolved.push('Aybike, Yeşim İletişim Ağı uyarısıyla pusudan kurtuldu');
            if (s.relationships.lin_mei) {
              s.relationships.lin_mei.trust = Math.min(100, s.relationships.lin_mei.trust + 16);
              s.relationships.lin_mei.affection = Math.min(100, s.relationships.lin_mei.affection + 12);
            }
            broadcastSpiritNews('📡 Acil Yeşim Uyarısı sayesinde Kıdemli Aybike Söğütlü Pususu’ndan sağ kurtuldu!', { regionId: 'jade_valley', category: 'savunma' });
            return '📡 Mesaj anında ulaştı! Aybike pusudan yara almadan sıyrıldı (+16 Güven)!';
          }
          s.storyFlags.aybikeWounded = true;
          if (s.relationships.lin_mei) s.relationships.lin_mei.trust = Math.max(0, s.relationships.lin_mei.trust - 12);
          return '⚠️ EYVAH! Yeşim Vadi İletişim Kulesi yıkık olduğu için uyarı ulaşmadı! Aybike pusuda ağır yaralandı!';
        }
      },
      {
        id: 'set_counter_trap',
        label: '🧭 Söğütlü Köyü’ne Rota Çiz (Önce Hazırlan)',
        desc: 'Köye rota işaretler; yolda pusucularla kendin yüzleşirsin (+30D).',
        effect: (s, p) => {
          s.storyFlags.savedAybike = true;
          p.stones += 30;
          setWaypoint(-6250, 2750, 'Söğütlü Köyü (Pusu Yeri)', '#ff7847');
          return '🧭 Söğütlü Köyü’ne rota çizildi! Kalkanları hazırla ve yola çık!';
        }
      }
    ]
  },
  {
    id: 'nv_04_red_night_traitor',
    triggerDay: 16,
    dateLabel: 'Y1 İlkbahar G16',
    chapter: 'Bölüm IV · Kızıl Gece & İçerideki Hain',
    title: '🔥 Gölge Söğüt’ün En Karanlık Gecesi',
    speaker: 'Büyük Usta Demirhan',
    memoryHint: 'Y1 İlkbahar G16: Kızıl Ocak, içerideki bir hainin kalkanı indirmesiyle konağa saldıracak!',
    body: 'Gökyüzü kızıla büründü! Önceki hayatında tam bu gece içerideki bir hain <b>Yeşim Enerji Kalkanı</b>’nın mührünü bozmuş ve Kızıl Ocak komutanları konağı yakmıştı. Şimdi senin geçmiş seçimlerin bu gecenin kaderini belirliyor!',
    choices: [
      {
        id: 'expose_traitor_counter',
        label: '🛡️ Haini Deşifre Et & Kalkanı Güçlendir!',
        desc: 'Kanıtların/hazırlığınla haini yakala — Kızıl Ocak komutanı kalkan duvarına çarpar (+120D, Büyük Şöhret!)',
        effect: (s, p) => {
          const hadClue = !!(s.storyFlags.poisonEvidence || s.storyFlags.exposedKaanLink || s.storyFlags.spyNetwork);
          s.storyFlags.redNightWon = true;
          s.regretsResolved.push('Kızıl Gece ihaneti önceden engellendi');
          p.stones += hadClue ? 140 : 80;
          s.fame += hadClue ? 45 : 25;
          s.karma += 20;
          if (s.relationships.lin_feng) s.relationships.lin_feng.respect = Math.min(100, s.relationships.lin_feng.respect + 25);
          spawnAmbushSquad('Kızıl Gece Akıncı Komutanı', hadClue ? 2 : 4, false);
          broadcastSpiritNews('🔥 Gölge Söğüt Konağı’nda Kızıl Gece haini yakalandı! Savunma formasyonları saldırıyı karşılıyor!', { regionId: 'jade_valley', category: 'savunma' });
          return hadClue
            ? '🛡️ Önceki kanıtlarınla haini anında yakaladın! Kalkan sağlam kaldı, akıncılar tuzağa düştü! (+140D)'
            : '⚔️ Haini son anda durdurdun ama 4 akıncı kapıya dayandı! (+80D)';
        }
      },
      {
        id: 'secret_deal_crimson',
        label: '🌑 Kızıl Ocak Elçisiyle Gizli Anlaşma Yap (Karanlık Yol)',
        desc: 'Klanını satarak büyük hazine ve Karanlık Yaşlı Kaan’la gizli görüşme kazan! (+240D, Karma -45, Klan İhaneti!)',
        effect: (s, p) => {
          s.storyFlags.betrayedOwnClan = true;
          p.stones += 240;
          s.karma = Math.max(-100, s.karma - 45);
          s.infamy += 55;
          if (s.relationships.lin_feng) { s.relationships.lin_feng.trust = -40; s.relationships.lin_feng.status = 'betrayed'; }
          broadcastSpiritNews('☠️ ŞOK İHANET: Gölge Söğüt içinden birinin Kızıl Ocak’la anlaştığı fısıldanıyor!', { regionId: 'jade_valley', category: 'uyari' });
          return '🌑 Karanlık anlaşmayı imzaladın… +240D Taş aldın ama Usta Demirhan senin ihanetini sezip bağlarını kopardı!';
        }
      }
    ]
  },
  {
    id: 'nv_05_political_marriage',
    triggerDay: 23,
    dateLabel: 'Y1 İlkbahar G23',
    chapter: 'Bölüm V · Başkent Entrikası & Siyasi Evlilik',
    title: '👑 Altınbaşak Fermanı ve Tarikat Rekabeti',
    speaker: 'Altınbaşak İmparatorluk Elçisi',
    memoryHint: 'Y1 İlkbahar G23: Altınbaşak ve Yeşim Kılıç Tarikatı arasında siyasi evlilik & miras krizi patlayacak.',
    body: 'Altınbaşak Başkenti’nden altın mühürlü bir ferman ulaştı! İmparatorluk, yükselen şöhretini görerek seni soylu bir hanedanla <b>siyasi evliliğe</b> ve Yeşim Kılıç Tarikatı’na karşı ittifaka çağırıyor. Ancak bu ittifak mevcut sevdiğini kıskandırabilir veya tarikatlar arası soğuk savaşı alevlendirebilir!',
    choices: [
      {
        id: 'accept_political_alliance',
        label: '👑 İmparatorluk İttifakını Kabul Et (Siyasi Güç)',
        desc: '+180D Taş, +40 Şöhret — ama mevcut Dao Yoldaşın/Eşin varsa kıskançlık krizine girer!',
        effect: (s, p) => {
          s.storyFlags.imperialAlly = true;
          p.stones += 180;
          s.fame += 40;
          const partners = getActivePartners();
          if (partners.length) {
            for (const op of partners) {
              op.rel.jealousy = Math.min(100, (op.rel.jealousy || 0) + 35);
              op.rel.affection = Math.max(0, op.rel.affection - 18);
            }
            return '👑 İmparatorluk ittifakı kuruldu (+180D), ancak sevdiğin kişi siyasi evlilik söylentilerine çok öfkelendi!';
          }
          broadcastSpiritNews('👑 Altınbaşak İmparatorluğu ile Gölge Söğüt arasında stratejik ittifak ilan edildi!', { regionId: 'jade_valley', category: 'haber' });
          return '👑 Altınbaşak İmparatorluğu ile resmi ittifak imzalandı! (+180D Taş, +40 Şöhret)';
        }
      },
      {
        id: 'refuse_stay_loyal',
        label: '💞 Siyasi Evliliği Reddet — Özgür & Sadık Kal',
        desc: 'Kendi Dao yolunu ve sevdiklerini seç! (+25 Karma, Tüm yoldaşların Güveni +15, Altınbaşak’a rota çiz)',
        effect: (s) => {
          s.storyFlags.independentPath = true;
          s.karma += 25;
          for (const r of Object.values(s.relationships || {})) {
            if (r.status !== 'blood_feud' && r.status !== 'betrayed') r.trust = Math.min(100, r.trust + 15);
          }
          return '💞 Fermanı vakurla geri çevirdin! Klanın ve sevdiklerin sana olan sadakatini perçinledi (+25 Karma).';
        }
      },
      {
        id: 'play_both_sides',
        label: '🕵️ İki Tarafı Birbirine Düşür (Usta Entrika)',
        desc: 'Fermanı Yeşim Kılıç Tarikatı’na sızdır, aradan kazançlı çık! (+130D Taş, +3 Ot, Entrika Ustası)',
        effect: (s, p) => {
          s.storyFlags.masterSchemer = true;
          p.stones += 130;
          p.inv.herb = (p.inv.herb || 0) + 3;
          s.karma -= 8;
          broadcastSpiritNews('🕵️ Altınbaşak ile Yeşim Kılıç Tarikatı arasında gizli belgeler sızdı; gerginlik tırmanıyor!', { regionId: 'jade_valley', category: 'uyari' });
          return '🕵️ İki dev gücü ustaca birbirine düşürdün ve gölgeden hazine topladın (+130D, +3 Ot)!';
        }
      }
    ]
  },
  {
    id: 'nv_06_sky_watcher_pact',
    triggerDay: 35,
    dateLabel: 'Y1 Yaz G10',
    chapter: 'Bölüm VI · Gök Gözcüleri’nin Gizli Paktı',
    title: '🛸 İhanetin Gerçek Yüzü: Dış Diyar Anlaşması',
    speaker: 'Gizli Casus Raporu',
    memoryHint: 'Y1 Yaz G10: Dış uzay gemileriyle gizlice anlaşan hain tarikat yaşlısının kimliği açığa çıkar.',
    body: 'Yeşim İletişim Ağı’nda şifreli bir frekans yakaladın! Buz Duvarı’nın ötesindeki <b>Gök Gözcüleri</b>, tek başlarına gelmiyor — bu dünyanın içindeki <b>Karanlık Yaşlı Kaan</b> ve yozlaşmış tarikat büyükleri, ölümsüzlük iksiri karşılığında Antik Ruh Toplarını sabote edip kıtaları hasada açmayı planlıyor!',
    choices: [
      {
        id: 'broadcast_truth',
        label: '📡 Gerçeği Tüm Kıtaların Yeşim Ağına Yayınla!',
        desc: 'Buzul Sınır Muhafızları alarma geçer, halk uyanır (+60 Şöhret, +30 Karma, Kaan sana suikastçı yollar!)',
        effect: (s) => {
          s.storyFlags.truthBroadcast = true;
          s.karma += 30;
          s.fame += 60;
          broadcastSpiritNews('🚨 BÜYÜK İFŞA: Karanlık Yaşlı Kaan’ın Gök Gözcüleri’yle gizli hasat anlaşması tüm kıtalara ifşa edildi!', { regionId: 'pole', category: 'uyari', forceOnline: true });
          spawnAmbushSquad('Kaan’ın Gölge İnfazcıları', 3, false);
          return '📡 Gerçek tüm kıtalara yayıldı! Kaan’ın suikastçıları seni susturmak için hemen pusuya yattı!';
        }
      },
      {
        id: 'hunt_kaan_secretly',
        label: '🗡️ Sessizce Kaan’ın İkmal Sandıklarını Vur',
        desc: 'Gök Gözcüleri’ne gidecek ruh taşlarına el koy (+280D Taş, +2 Temel İksiri, Gizli İntikam)',
        effect: (s, p) => {
          s.storyFlags.lootedKaanSupply = true;
          p.stones += 280;
          p.inv.foundation_elixir = (p.inv.foundation_elixir || 0) + 2;
          return '🗡️ Kaan’ın gizli sevkiyatına el koydun! (+280D Taş, +2 Temel İksiri)';
        }
      }
    ]
  },
  {
    id: 'nv_07_kaan_reckoning',
    triggerDay: 58,
    dateLabel: 'Y1 Sonbahar G8',
    chapter: 'Bölüm VII · Büyük Hesaplaşma',
    title: '⚔️ Önceki Hayatının Katili: Karanlık Yaşlı Kaan',
    speaker: 'Karanlık Yaşlı Kaan',
    memoryHint: 'Y1 Sonbahar G8: Seni önceki hayatında sırtından bıçaklayan Karanlık Yaşlı Kaan karşına çıkar!',
    body: 'Sislerin arasından tanıdık, soğuk bir ses yankılandı: <i>"Gözlerindeki o bakış… Sen sıradan bir genç mürit değilsin. Tüm planlarımı nasıl önceden bildin?!"</i> Önceki hayatında seni öldüren <b>Karanlık Yaşlı Kaan</b>, Kızıl Ocak ve Boşluk muhafızlarıyla tam karşında!',
    choices: [
      {
        id: 'duel_kaan',
        label: '⚔️ İntikam Vakti! Kaan ile Ölümüne Yüzleş!',
        desc: 'Kaan ve korumaları savaş alanında belirir! Onu yenip eski hayatının intikamını al!',
        effect: (s) => {
          s.storyFlags.foughtKaan = true;
          s.regretsResolved.push('Önceki hayatın katili Karanlık Yaşlı Kaan ile yüzleşildi');
          spawnAmbushSquad('Karanlık Yaşlı Kaan', 4, false);
          broadcastSpiritNews('⚔️ TARİHİ DÜELLO: Efsanevi hain Karanlık Yaşlı Kaan ile büyük hesaplaşma başladı!', { regionId: 'jade_valley', category: 'uyari' });
          return '⚔️ Kılıcını çek! Karanlık Yaşlı Kaan ve gölge muhafızları tam karşında!';
        }
      },
      {
        id: 'expose_kaan_to_border',
        label: '🛡️ Kaan’ı Buzul Sınır Muhafızlarına & Tarikatlara İhbar Et',
        desc: 'İhanet kanıtlarını sun, Kaan’ın başına devasa kelle ödülü konsun (+220D, +50 Şöhret)!',
        effect: (s, p) => {
          s.storyFlags.kaanOutlawed = true;
          s.regretsResolved.push('Kaan tüm kıtalarda vatan haini ilan edildi');
          p.stones += 220;
          s.fame += 50;
          s.karma += 25;
          broadcastSpiritNews('⚖️ BÜYÜK KARAR: Karanlık Yaşlı Kaan, Gök Gözcüleri casusu ilan edilip tüm tarikatlardan afaroz edildi!', { regionId: 'pole', category: 'haber', forceOnline: true });
          return '⚖️ Kaan tüm kıtalarda kaçak ilan edildi! Müttefikleri dağılıyor (+220D, +50 Şöhret)!';
        }
      }
    ]
  }
];

export function checkScheduledStoryEvents(onEventReady) {
  const s = ensureSocialState();
  if (state.pendingStoryEvent || state.pendingRegress) return;
  const today = getAbsoluteDay();
  for (const ev of NOVEL_EVENTS) {
    if (s.triggeredEvents.includes(ev.id)) continue;
    if (today >= ev.triggerDay) {
      s.triggeredEvents.push(ev.id);
      state.pendingStoryEvent = ev;
      if (onEventReady) onEventReady(ev);
      return;
    }
  }
}

export function triggerNextNovelEventNow(onEventReady) {
  const s = ensureSocialState();
  const next = NOVEL_EVENTS.find(ev => !s.triggeredEvents.includes(ev.id));
  if (!next) return null;
  s.triggeredEvents.push(next.id);
  state.pendingStoryEvent = next;
  if (onEventReady) onEventReady(next);
  return next;
}

export function resolveStoryChoice(eventId, choiceId) {
  const s = ensureSocialState();
  const ev = NOVEL_EVENTS.find(e => e.id === eventId);
  if (!ev) return null;
  const ch = ev.choices.find(c => c.id === choiceId);
  if (!ch) return null;
  const outcome = ch.effect ? ch.effect(s, state.player) : 'Seçimin kaderi değiştirdi.';
  state.pendingStoryEvent = null;
  saveRun();
  return outcome;
}

// ==================== CARAVAN / SHIP TRAVEL (IMMERSIVE ALTERNATIVE TO CHEAT TELEPORT) ====================
export function getCaravanTravelInfo(targetX, targetY) {
  const p = state.player;
  const dist = Math.hypot(targetX - p.x, targetY - p.y);
  const days = Math.max(1, Math.min(8, Math.round(dist / 2800)));
  const cost = Math.max(15, Math.round(dist / 95));
  return { dist: Math.round(dist), days, cost };
}

export function startCaravanJourney(targetX, targetY, destName, onAfter = null) {
  const p = state.player;
  const s = ensureSocialState();
  const info = getCaravanTravelInfo(targetX, targetY);
  if (p.stones < info.cost && !admin.godMode) {
    return { ok: false, msg: `Kervan / Gemi yolculuğu için ${formatStones(info.cost)} gerekir. İstersen ücretsiz 🧭 Rota Çizip bineğinle gidebilirsin!` };
  }
  if (!admin.godMode) p.stones -= info.cost;

  // Advance real calendar time during journey!
  for (let i = 0; i < info.days; i++) {
    state.calendar.day++;
    if (state.calendar.day > 25) {
      state.calendar.day = 1;
      state.calendar.seasonIdx = (state.calendar.seasonIdx + 1) % 4;
      if (state.calendar.seasonIdx === 0) state.calendar.year++;
    }
  }

  state.spectator.active = false;
  p.x = targetX;
  p.y = targetY + 46;
  p.z = 0;
  p.vz = 0;
  state.camera.x = p.x;
  state.camera.y = p.y;
  clearWaypoint();

  // Real road ambush chance if player has bounty, blood feuds, or long journey!
  const ambushRisk = Math.min(0.65, 0.12 + ((s.bounty || 0) > 0 ? 0.35 : 0) + ((s.bloodFeuds || []).length ? 0.15 : 0));
  const ambushed = Math.random() < ambushRisk;
  if (ambushed) {
    spawnAmbushSquad((s.bounty || 0) >= 80 ? 'Ödül Avcısı Pususu' : 'Yol Haydutları Pususu', 3, (s.bounty || 0) >= 80);
  }
  if (onAfter) onAfter();
  sfx('qi', p.realm);
  return {
    ok: true,
    ambushed,
    days: info.days,
    cost: info.cost,
    msg: ambushed
      ? `🐎 ${info.days} günlük kervan yolculuğuyla ${destName} yakınına ulaştın — DİKKAT! Yolda PUSU kuruldu!`
      : `🐎 ${info.days} günlük güvenli kervan yolculuğuyla ${destName} yerleşimine ulaştın! (-${formatStones(info.cost)})`
  };
}

// ==================== LIVE SIMULATION TICK (BOUNTY HUNTERS, AMBUSHS, WAYPOINT CLEAR) ====================
export function updateStorySocial(dtRaw, onEventReady) {
  const s = ensureSocialState();
  const p = state.player;
  if (!p || state.pendingRegress) return;

  // Clear waypoint automatically when player arrives!
  if (state.waypoint && Math.hypot(state.waypoint.x - p.x, state.waypoint.y - p.y) < 110) {
    state.floatingTexts.push({
      x: p.x, y: p.y - 40, text: `📍 Hedefe Ulaştın: ${state.waypoint.name}`, color: '#56e3c2', vy: -34, life: 2.0, maxLife: 2.0, big: true
    });
    state.waypoint = null;
  }

  // Check if any scheduled novel event should trigger today!
  if (!document.querySelector('.overlay.open') && !state.spectator.active) {
    checkScheduledStoryEvents(onEventReady);
  }

  // High bounty -> Sect Enforcers / Bounty Hunters periodically hunt the player outside home!
  if ((s.bounty || 0) >= 90) {
    s.enforcerCd = (s.enforcerCd != null ? s.enforcerCd : 42) - dtRaw;
    if (s.enforcerCd <= 0) {
      s.enforcerCd = 55;
      const activeEnf = (state.entities || []).filter(e => e.isEnforcer && e.hp > 0).length;
      if (activeEnf === 0 && Math.hypot(p.x - START_X, p.y - START_Y) > 260) {
        spawnAmbushSquad('Tarikat İnfaz Birliği', 3, true);
        state.floatingTexts.push({
          x: p.x, y: p.y - 46, text: `⚖️ Kelle Ödülün (${formatStones(s.bounty)}) İçin İnfaz Birliği Geldi!`, color: '#ff5e57', vy: -36, life: 2.4, maxLife: 2.4, big: true
        });
      }
    }
  }
}
