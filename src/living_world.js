import {
  START_X,
  START_Y,
  data,
  meta,
  admin,
  state,
  saveMeta,
  getGlobalLevel,
  organicHpForLevel,
  organicAtkForLevel,
  organicDefForLevel,
  formatStones
} from './state.js';
import { isOnLand } from './world.js';

export const DISCIPLE_ROLES = [
  { id: 'squad', ico: '⚔️', label: 'Bölük', desc: 'Seninle gezer, savaşır ve komuta alır.' },
  { id: 'miner', ico: '⛏️', label: 'Madenci', desc: 'Her 5 günde +12D Ruh Taşı getirir.' },
  { id: 'alchemist', ico: '🌿', label: 'Simyacı', desc: 'Her 5 günde +1 Ruhsal Ot/Hap üretir.' },
  { id: 'guard', ico: '🛡️', label: 'Nöbetçi', desc: 'Konağı korur, klan savunmasını artırır.' },
  { id: 'envoy', ico: '🧭', label: 'Elçi', desc: 'Köyleri gezer, her 5 günde +8 Katkı getirir.' }
];

const NPC_FOUNDER_POOL = [
  { founder: 'Usta Karahan', name: 'Karahan Kılıç Klanı', type: 'clan', color: '#70e4ff' },
  { founder: 'Kılıç Beyi Alparslan', name: 'Alparslan Gök Tarikatı', type: 'sect', color: '#ffd166' },
  { founder: 'Buzul Ana Selin', name: 'Ak Buzul Tarikatı', type: 'sect', color: '#a8ecff' },
  { founder: 'Gölge Beyi Tarkan', name: 'Kara Ay Klanı', type: 'clan', color: '#c09bff' },
  { founder: 'Yıldırım Usta Oğuz', name: 'Fırtına Kardeşliği', type: 'sect', color: '#56e3c2' },
  { founder: 'Alev Hatun Zeynep', name: 'Kızıl Anka Klanı', type: 'clan', color: '#ff8a5b' }
];

const PARTY_TYPES = {
  hunter: { ico: '🏹', label: 'Avcı Grubu', spd: 62, color: '#7ef5aa' },
  expedition: { ico: '🧭', label: 'Keşif Ekibi', spd: 56, color: '#5cc8ff' },
  envoy: { ico: '📜', label: 'Elçi Kafilesi', spd: 52, color: '#ffe27a' },
  caravan: { ico: '🐪', label: 'Ticaret Kervanı', spd: 46, color: '#f6c445' },
  patrol: { ico: '⚔️', label: 'Krallık Devriyesi', spd: 58, color: '#9ab4cc' },
  border_patrol: { ico: '🛡️', label: 'Sınır Muhafız Devriyesi', spd: 74, color: '#78d6ff' },
  bandit: { ico: '💀', label: 'Haydut Çetesi', spd: 66, color: '#ff6b6b' },
  refugee: { ico: '🚶', label: 'Mülteci Kafilesi', spd: 44, color: '#d0d8e0' }
};

export function getPartyTypeMeta(kind) {
  return PARTY_TYPES[kind] || PARTY_TYPES.hunter;
}

// ==================== FAZ 12: DISCIPLES & LIVE SQUAD SYNC ====================
export function syncSquadEntities() {
  const p = state.player;
  if (!p) return;
  const squadDisciples = (meta.disciples || []).filter(d => d.role === 'squad').slice(0, 5);
  const wantIds = new Set(squadDisciples.map(d => d.id));

  // Remove squad entities whose disciple is no longer in 'squad' role
  state.entities = state.entities.filter(e => !e.discipleId || wantIds.has(e.discipleId));

  squadDisciples.forEach((d, idx) => {
    const lv = Math.max(1, d.level || 1);
    const realm = Math.min(data.realms.length - 1, Math.floor((lv - 1) / 36));
    const tier = Math.floor(((lv - 1) % 36) / 9);
    const level = ((lv - 1) % 9) + 1;
    const appMult = d.apprentice ? 1.25 : 1.0;
    const maxHp = Math.round(organicHpForLevel(lv) * 1.15 * appMult);
    const atk = Math.round(organicAtkForLevel(lv) * 1.05 * appMult);
    const def = Math.round(organicDefForLevel(lv) * 1.05 * appMult);

    let ent = state.entities.find(e => e.discipleId === d.id);
    if (!ent) {
      const ang = (idx / Math.max(1, squadDisciples.length)) * Math.PI * 2;
      ent = {
        id: 'sq_' + d.id,
        discipleId: d.id,
        kind: 'clan',
        role: 'disciple',
        name: `${d.apprentice ? '🌟 ' : ''}${d.name}`,
        clan: (meta.sect && meta.sect.id) || 'shadow_willow',
        color: d.color || '#56e3c2',
        realm,
        tier,
        level,
        x: p.x + Math.cos(ang) * 52,
        y: p.y + Math.sin(ang) * 42,
        homeX: p.x,
        homeY: p.y,
        hp: maxHp,
        maxHp,
        atk,
        def,
        spd: 112,
        radius: 13,
        stones: 0,
        insight: 0,
        hostile: false,
        isCompanion: true,
        facing: 1,
        cd: 0,
        windup: 0,
        stun: 0,
        anim: idx,
        hurt: 0,
        wanderT: 1,
        vx: 0,
        vy: 0
      };
      state.entities.push(ent);
    } else {
      ent.name = `${d.apprentice ? '🌟 ' : ''}${d.name}`;
      ent.realm = realm;
      ent.tier = tier;
      ent.level = level;
      ent.maxHp = maxHp;
      ent.hp = Math.min(maxHp, ent.hp > 0 ? ent.hp : maxHp);
      ent.atk = atk;
      ent.def = def;
      ent.isCompanion = true;
    }
  });
}

export function tickDisciples(addLog, addSectContrib) {
  const list = meta.disciples || [];
  if (!list.length || state.pendingRegress) return;
  let mined = 0;
  let brewed = 0;
  let envoyContrib = 0;
  let leveledUp = 0;

  for (const d of list) {
    if (d.role === 'miner') mined += 12;
    else if (d.role === 'alchemist') brewed += 1;
    else if (d.role === 'envoy') envoyContrib += 8;

    const xpGain = Math.round(18 * (d.qiMult || 1) * (d.apprentice ? 2.0 : 1.0));
    d.xp = (d.xp || 0) + xpGain;
    const need = 40 + (d.level || 1) * 18;
    if (d.xp >= need) {
      d.xp -= need;
      d.level = (d.level || 1) + 1;
      leveledUp++;
    }
  }
  if (mined > 0) state.player.stones += mined;
  if (brewed > 0) state.player.inv.herb = (state.player.inv.herb || 0) + brewed;
  if (envoyContrib > 0 && addSectContrib) addSectContrib(envoyContrib);
  if (mined > 0 || brewed > 0 || leveledUp > 0) {
    saveMeta();
    syncSquadEntities();
    const parts = [];
    if (mined > 0) parts.push(`+${formatStones(mined)} Maden`);
    if (brewed > 0) parts.push(`+${brewed} Ot`);
    if (leveledUp > 0) parts.push(`${leveledUp} mürit seviye atladı!`);
    if (addLog && parts.length) addLog(`⛩️ Mürit Raporu: ${parts.join(' · ')}`);
  }
}

export function getTotalGameDay() {
  const c = state.calendar || { year: 1, seasonIdx: 0, day: 1 };
  return (c.year - 1) * 100 + (c.seasonIdx || 0) * 25 + (c.day || 1);
}

export function holdSermon(showBanner, addLog) {
  const today = getTotalGameDay();
  const cdLeft = (meta.lastSermonDay || -99) + 10 - today;
  if (!admin.godMode && cdLeft > 0) {
    if (addLog) addLog(`📜 Vaaz için ${cdLeft} oyun günü daha beklemelisin.`);
    return false;
  }
  const list = meta.disciples || [];
  if (!list.length) return false;
  meta.lastSermonDay = today;
  const p = state.player;
  const boost = 30 + p.realm * 22;
  let ups = 0;
  for (const d of list) {
    d.xp = (d.xp || 0) + Math.round(boost * (d.qiMult || 1) * (d.apprentice ? 2.0 : 1.0));
    d.loyalty = Math.min(100, (d.loyalty || 70) + 5);
    const need = 40 + (d.level || 1) * 18;
    while (d.xp >= need) {
      d.xp -= need;
      d.level = (d.level || 1) + 1;
      ups++;
    }
  }
  saveMeta();
  syncSquadEntities();
  if (showBanner) showBanner('📜 MEYDAN VAAZI VERİLDİ!', `${list.length} mürit Dao dersi aldı · ${ups} mürit seviye atladı!`, '#ffe27a');
  if (addLog) addLog(`📜 Meydan Vaazı: ${list.length} mürit güçlendi (${ups} seviye artışı).`);
  return true;
}

// ==================== FAZ 13: DYNAMIC FACTION FOUNDING, DESTRUCTION & SURVIVOR MIGRATION ====================
export function restoreDynamicFactions() {
  const destroyed = new Set(meta.destroyedFactions || []);
  for (const f of state.factions) {
    if (destroyed.has(f.id)) f.destroyed = true;
  }
  for (const df of meta.dynamicFactions || []) {
    if (!state.factions.some(f => f.id === df.id)) {
      state.factions.push({ ...df, destroyed: destroyed.has(df.id) });
    }
  }
}

export function destroyFaction(facId, killerName, addChronicle, showBanner) {
  const fac = (state.factions || []).find(f => f.id === facId);
  if (!fac || fac.destroyed) return;
  fac.destroyed = true;
  fac.relation = 'YIKILDI';
  fac.power = 0;
  if (!Array.isArray(meta.destroyedFactions)) meta.destroyedFactions = [];
  if (!meta.destroyedFactions.includes(fac.id)) meta.destroyedFactions.push(fac.id);
  saveMeta();

  // Disperse survivors across the world as Refugee & Exile Bandit parties!
  const safeCity = (state.settlements || []).find(s => s.type === 'city' && Math.hypot(s.x - fac.x, s.y - fac.y) > 900) || (state.settlements || [])[1];
  if (safeCity) {
    state.parties.push({
      id: 'ref_' + Math.random().toString(36).slice(2),
      kind: 'refugee',
      name: `${fac.name} Mültecileri`,
      factionId: 'neutral',
      originFaction: fac.name,
      x: fac.x,
      y: fac.y,
      tx: safeCity.x,
      ty: safeCity.y,
      targetName: safeCity.name,
      power: 18,
      members: 4,
      hp: 100,
      maxHp: 100,
      loot: 20,
      color: '#d0d8e0'
    });
  }
  // Angry survivors form an Exile Bandit / Revenge band!
  state.parties.push({
    id: 'exile_' + Math.random().toString(36).slice(2),
    kind: 'bandit',
    name: `${fac.name} Sürgünleri`,
    factionId: 'bandit',
    originFaction: fac.name,
    x: fac.x + 160,
    y: fac.y - 120,
    tx: START_X,
    ty: START_Y,
    targetName: 'Yol Pususu',
    power: 45,
    members: 3,
    hp: 140,
    maxHp: 140,
    loot: 65,
    color: '#ff6b6b'
  });

  if (addChronicle) addChronicle(`💥 ${fac.name}, ${killerName} tarafından yıkıldı! Hayatta kalanlar başka diyarlara dağıldı!`);
  if (showBanner) showBanner(`💥 ${fac.name} YIKILDI!`, 'Hayatta kalanlar mülteci ve sürgün çeteleri olarak haritaya dağıldı!', '#ff6b6b');
}

export function foundNpcFaction(addChronicle, addLog) {
  const existingNames = new Set((state.factions || []).map(f => f.name));
  const candidate = NPC_FOUNDER_POOL.find(c => !existingNames.has(c.name));
  if (!candidate) return null;
  const conts = state.continents || [];
  const cont = conts[Math.floor(Math.random() * conts.length)] || { x: START_X + 1200, y: START_Y - 900, name: 'Yeşim Vadi' };
  const fx = Math.round(cont.x + (Math.random() - 0.5) * 1600);
  const fy = Math.round(cont.y + (Math.random() - 0.5) * 1200);
  const newFac = {
    id: 'dyn_' + Math.random().toString(36).slice(2, 8),
    name: candidate.name,
    type: candidate.type,
    founder: candidate.founder,
    color: candidate.color,
    x: fx,
    y: fy,
    power: 85 + Math.floor(Math.random() * 60),
    disciples: 12,
    recruitedTotal: 12,
    relation: 'Yeni Kuruldu',
    destroyed: false,
    hierarchy: { outer: 8, inner: 3, elders: 1 }
  };
  state.factions.push(newFac);
  if (!Array.isArray(meta.dynamicFactions)) meta.dynamicFactions = [];
  meta.dynamicFactions.push(newFac);
  saveMeta();
  if (addChronicle) addChronicle(`✨ ${candidate.founder}, ${cont.name} topraklarında ${newFac.name}'nı kurdu!`);
  if (addLog) addLog(`⛩️ Yeni Güç Doğdu: ${newFac.name}!`);
  return newFac;
}

// ==================== FAZ 14: LIVING ROAMING MAP PARTIES & AUTONOMOUS AI ====================
function pickRandomSettlement(typeFilter = null) {
  const list = (state.settlements || []).filter(s => !typeFilter || s.type === typeFilter);
  if (!list.length) return { x: START_X, y: START_Y, name: 'Gölge Söğüt' };
  return list[Math.floor(Math.random() * list.length)];
}

export function initLivingParties() {
  state.parties = [];
  const specs = [
    { kind: 'hunter', name: 'Yeşim Kılıç Avcı Bölüğü', fac: 'jade_sword', power: 52, members: 4 },
    { kind: 'hunter', name: 'Gök Yıldırım Canavar Avcıları', fac: 'sky_thunder', power: 88, members: 4 },
    { kind: 'hunter', name: 'Kızıl Ocak Kan Avcıları', fac: 'crimson_furnace', power: 76, members: 4 },
    { kind: 'expedition', name: 'Kara Lotus Harabe Ekibi', fac: 'dark_lotus', power: 94, members: 5 },
    { kind: 'expedition', name: 'Buzul Kılıcı Keşif Bölüğü', fac: 'frost_sword', power: 110, members: 4 },
    { kind: 'envoy', name: 'Yeşim Kılıç Mürit Elçileri', fac: 'jade_sword', power: 40, members: 3 },
    { kind: 'envoy', name: 'Kızıl Ocak Elçi Kafilesi', fac: 'crimson_furnace', power: 58, members: 3 },
    { kind: 'caravan', name: 'Altınbaşak İpek Kervanı', fac: 'golden_grain', power: 36, members: 4 },
    { kind: 'caravan', name: 'Sisliman Simya Kervanı', fac: 'mist_port', power: 44, members: 4 },
    { kind: 'caravan', name: 'Demirtaht Silah Kervanı', fac: 'iron_throne', power: 48, members: 4 },
    { kind: 'patrol', name: 'Altın Başak Sınır Devriyesi', fac: 'golden_grain', power: 55, members: 6 },
    { kind: 'patrol', name: 'Demir Taht Şövalye Devriyesi', fac: 'iron_throne', power: 68, members: 6 },
    { kind: 'bandit', name: 'Kızıl Vadi Haydutları', fac: 'bandit', power: 42, members: 4 },
    { kind: 'bandit', name: 'Sis Bataklığı Yağmacıları', fac: 'bandit', power: 64, members: 5 },
    { kind: 'bandit', name: 'Kanyon İblis Çetesi', fac: 'bandit', power: 78, members: 5 }
  ];
  for (const sp of specs) {
    const start = pickRandomSettlement(sp.kind === 'caravan' ? 'city' : sp.kind === 'envoy' ? 'village' : null);
    const dest = pickRandomSettlement(sp.kind === 'expedition' ? 'ruin' : sp.kind === 'envoy' ? 'village' : sp.kind === 'caravan' ? 'city' : null);
    const pm = getPartyTypeMeta(sp.kind);
    state.parties.push({
      id: 'pty_' + Math.random().toString(36).slice(2, 8),
      kind: sp.kind,
      name: sp.name,
      factionId: sp.fac,
      x: start.x + (Math.random() - 0.5) * 180,
      y: start.y + (Math.random() - 0.5) * 180,
      tx: dest.x,
      ty: dest.y,
      targetName: dest.name,
      power: sp.power,
      members: sp.members,
      hp: 100,
      maxHp: 100,
      loot: 25 + Math.floor(Math.random() * 45),
      color: pm.color,
      clashCd: 0
    });
  }

  // 3 Independent Ice Wall Border Guard Patrol Divisions circling the 6 Border Guard outposts!
  const iceOutposts = (state.settlements || []).filter(s => s.cont === 'ice_border');
  if (iceOutposts.length >= 2) {
    const bgNames = [
      'Kuzey Buzul Sınır Devriyesi',
      'Doğu Buzul Sınır Devriyesi',
      'Güneybatı Buzul Sınır Devriyesi'
    ];
    const pm = getPartyTypeMeta('border_patrol');
    bgNames.forEach((nm, idx) => {
      const sIdx = (idx * 2) % iceOutposts.length;
      const nIdx = (sIdx + 1) % iceOutposts.length;
      const st = iceOutposts[sIdx];
      const dt = iceOutposts[nIdx];
      state.parties.push({
        id: 'pty_bg_' + idx,
        kind: 'border_patrol',
        name: nm,
        factionId: 'border_guard',
        borderStopIdx: nIdx,
        x: st.x,
        y: st.y,
        tx: dt.x,
        ty: dt.y,
        targetName: dt.name,
        power: 135,
        members: 6,
        hp: 150,
        maxHp: 150,
        loot: 0,
        color: pm.color,
        clashCd: 0
      });
    });
  }
}

export function updateLivingParties(dt, addChronicle) {
  if (!state.parties || !state.parties.length) return;
  for (const pt of state.parties) {
    if (pt.hp <= 0) continue;
    if (pt.clashCd > 0) pt.clashCd -= dt;
    const pm = getPartyTypeMeta(pt.kind);
    const dx = pt.tx - pt.x;
    const dy = pt.ty - pt.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 45) {
      // Reached destination! Perform goal action and pick next destination
      if (pt.kind === 'border_patrol') {
        const iceOutposts = (state.settlements || []).filter(s => s.cont === 'ice_border');
        if (iceOutposts.length >= 2) {
          pt.borderStopIdx = ((pt.borderStopIdx || 0) + 1) % iceOutposts.length;
          const nextOut = iceOutposts[pt.borderStopIdx];
          pt.tx = nextOut.x;
          pt.ty = nextOut.y;
          pt.targetName = nextOut.name;
          pt.hp = pt.maxHp;
        }
        continue;
      }
      if (pt.kind === 'refugee') {
        pt.hp = 0;
        if (addChronicle) addChronicle(`🚶 ${pt.name}, ${pt.targetName} şehrine ulaşıp yeni hayat kurdu.`);
        continue;
      }
      if (pt.isPlayerExpedition) {
        pt.hp = 0;
        const rewardStones = 45 + Math.floor(Math.random() * 40);
        const rewardHerbs = 2 + Math.floor(Math.random() * 3);
        const rewardInsight = 20;
        state.player.stones += rewardStones;
        state.player.inv.herb = (state.player.inv.herb || 0) + rewardHerbs;
        if (state.player) state.player.stones += rewardInsight * 2;
        saveMeta();
        if (addChronicle) addChronicle(`🧭 ${pt.name}, ${pt.targetName} seferini başarıyla tamamladı! (+${formatStones(rewardStones)}, +${rewardHerbs} Ot)`);
        continue;
      }
      if (pt.kind === 'hunter' || pt.kind === 'expedition') {
        pt.loot += 18;
        pt.power += 2;
      } else if (pt.kind === 'envoy') {
        const fac = (state.factions || []).find(f => f.id === pt.factionId && !f.destroyed);
        if (fac) { fac.disciples = (fac.disciples || 10) + 1; fac.power += 2; }
      }
      const next = pickRandomSettlement(pt.kind === 'expedition' ? 'ruin' : pt.kind === 'envoy' ? 'village' : pt.kind === 'caravan' ? 'city' : null);
      pt.tx = next.x + (Math.random() - 0.5) * 140;
      pt.ty = next.y + (Math.random() - 0.5) * 140;
      pt.targetName = next.name;
    } else {
      pt.x += (dx / d) * pm.spd * dt;
      pt.y += (dy / d) * pm.spd * dt;
    }
  }

  // Party-vs-Party live clashes (Bandits vs Caravans/Hunters, Rival Sects fighting over beasts/ruins!)
  for (let i = 0; i < state.parties.length; i++) {
    const a = state.parties[i];
    if (a.hp <= 0 || a.clashCd > 0) continue;
    for (let j = i + 1; j < state.parties.length; j++) {
      const b = state.parties[j];
      if (b.hp <= 0 || b.clashCd > 0 || a.factionId === b.factionId) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) < 95) {
        const hostile = a.kind === 'bandit' || b.kind === 'bandit' ||
          (a.factionId === 'crimson_furnace' && b.factionId !== 'crimson_furnace') ||
          (b.factionId === 'crimson_furnace' && a.factionId !== 'crimson_furnace');
        if (!hostile) continue;
        a.clashCd = 6;
        b.clashCd = 6;
        const dmgToB = Math.max(12, Math.round((a.power / Math.max(15, b.power)) * 38));
        const dmgToA = Math.max(12, Math.round((b.power / Math.max(15, a.power)) * 38));
        b.hp -= dmgToB;
        a.hp -= dmgToA;
        if (!state.mapClashes) state.mapClashes = [];
        state.mapClashes.push({
          x: (a.x + b.x) * 0.5,
          y: (a.y + b.y) * 0.5,
          label: `⚔️ ${a.name.split(' ')[0]} vs ${b.name.split(' ')[0]}`,
          life: 6.5,
          maxLife: 6.5
        });
        if (state.mapClashes.length > 10) state.mapClashes.shift();
        if (b.hp <= 0 && a.hp > 0) {
          a.loot += b.loot;
          a.power += 4;
          if (addChronicle) addChronicle(`⚔️ ${a.name}, haritada ${b.name} grubunu bozguna uğrattı!`);
        } else if (a.hp <= 0 && b.hp > 0) {
          b.loot += a.loot;
          b.power += 4;
          if (addChronicle) addChronicle(`⚔️ ${b.name}, haritada ${a.name} grubunu bozguna uğrattı!`);
        }
      }
    }
  }
  state.parties = state.parties.filter(p => p.hp > 0);
}

// Macro Living World Tick (called every 10 days): NPC Sects grow, new clans arise, weak factions can fall!
export function tickMacroWorldAI(addChronicle, addLog, showBanner) {
  const activeFacs = (state.factions || []).filter(f => !f.destroyed);
  // 1. Sects & Clans actively invest their resources to grow stronger
  for (const f of activeFacs) {
    const gain = 2 + Math.floor(Math.random() * 6);
    f.power = (f.power || 50) + gain;
  }
  // 2. Chance for a strong wandering cultivator to found a brand-new Clan/Sect!
  if (activeFacs.length < 13 && Math.random() < 0.28) {
    foundNpcFaction(addChronicle, addLog);
  }
  // 3. Replenish roaming hunting/caravan/bandit parties if depleted
  if ((state.parties || []).length < 10) {
    const kinds = ['hunter', 'expedition', 'caravan', 'bandit'];
    const k = kinds[Math.floor(Math.random() * kinds.length)];
    const pm = getPartyTypeMeta(k);
    const st = pickRandomSettlement();
    const dt = pickRandomSettlement();
    state.parties.push({
      id: 'pty_' + Math.random().toString(36).slice(2, 8),
      kind: k,
      name: `Gezgin ${pm.label}`,
      factionId: k === 'bandit' ? 'bandit' : 'neutral',
      x: st.x,
      y: st.y,
      tx: dt.x,
      ty: dt.y,
      targetName: dt.name,
      power: 45 + Math.floor(Math.random() * 45),
      members: 3 + Math.floor(Math.random() * 3),
      hp: 100,
      maxHp: 100,
      loot: 35,
      color: pm.color,
      clashCd: 0
    });
  }
}

// Autonomous Individual NPC Utility AI: near-player NPCs meditate, heal when hurt, and level up!
export function tickAutonomousNpcGrowth(dt, floatText) {
  for (const e of state.entities || []) {
    if (e.kind !== 'clan' || e.hp <= 0 || e.hostile) continue;
    // Heal slowly when out of combat
    if (e.hp < e.maxHp && e.hurt <= 0) {
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03 * dt);
    }
    // Accumulate cultivation XP and genuinely level up!
    e.aiXp = (e.aiXp || 0) + dt * (e.isCompanion ? 2.2 : 1.0);
    if (e.aiXp >= 45) {
      e.aiXp = 0;
      const curLv = getGlobalLevel(e.realm || 0, e.tier || 0, e.level || 1);
      if (curLv < 120) {
        const nextLv = curLv + 1;
        e.realm = Math.min(data.realms.length - 1, Math.floor((nextLv - 1) / 36));
        e.tier = Math.floor(((nextLv - 1) % 36) / 9);
        e.level = ((nextLv - 1) % 9) + 1;
        e.maxHp = Math.round(organicHpForLevel(nextLv) * 1.1);
        e.hp = e.maxHp;
        e.atk = organicAtkForLevel(nextLv);
        e.def = organicDefForLevel(nextLv);
        if (floatText && Math.hypot(e.x - state.player.x, e.y - state.player.y) < 520) {
          floatText(e.x, e.y - 44, `✨ ${e.name} Sv.${nextLv}!`, '#ffe27a');
        }
      }
    }
  }
}

export function launchPlayerExpedition(addLog, showBanner) {
  const discs = meta.disciples || [];
  if (discs.length < 1) {
    if (addLog) addLog('🧭 Sefer göndermek için en az 1 müritin olmalı!');
    return false;
  }
  const activeCount = (state.parties || []).filter(pt => pt.isPlayerExpedition && pt.hp > 0).length;
  if (activeCount >= 2) {
    if (addLog) addLog('🧭 Aynı anda en fazla 2 mürit seferi yollayabilirsin!');
    return false;
  }
  const dest = pickRandomSettlement('ruin');
  const sectName = (meta.sect && meta.sect.name) || 'Gölge Söğüt';
  const pt = {
    id: 'plexp_' + Math.random().toString(36).slice(2, 8),
    kind: 'expedition',
    isPlayerExpedition: true,
    name: `${sectName} Mürit Seferi`,
    factionId: (meta.sect && meta.sect.id) || 'shadow_willow',
    x: state.player.x,
    y: state.player.y,
    tx: dest.x,
    ty: dest.y,
    targetName: dest.name,
    power: 55 + discs.length * 14,
    members: Math.min(4, discs.length),
    hp: 120,
    maxHp: 120,
    loot: 40,
    color: '#56e3c2',
    clashCd: 0
  };
  state.parties.push(pt);
  if (showBanner) showBanner('🧭 MÜRİT SEFERİ YOLA ÇIKTI!', `${pt.members} mürit ${dest.name} hedefine ilerliyor · Haritadan izleyebilirsin!`, '#56e3c2');
  if (addLog) addLog(`🧭 ${pt.name} → ${dest.name} seferi başladı!`);
  return pt;
}

export function spawnPartyCombat(pt) {
  if (!pt) return;
  const p = state.player;
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  const leaderLv = Math.max(2, Math.min(pLv + 3, Math.round((pt.power || 40) / 8) + 2));
  const lRealm = Math.min(data.realms.length - 1, Math.floor((leaderLv - 1) / 36));
  const lTier = Math.floor(((leaderLv - 1) % 36) / 9);
  const lLevel = ((leaderLv - 1) % 9) + 1;
  const lHp = Math.round(organicHpForLevel(leaderLv) * 1.55);

  pt.hp = 0; // Convert roaming party node into live combat entities!
  state.entities.push({
    id: 'ptlead_' + Math.random().toString(36).slice(2, 8),
    kind: 'clan',
    role: 'commander',
    isPartyLeader: true,
    name: `${pt.name} Lideri`,
    clan: pt.factionId || 'bandit',
    color: pt.color || '#ff6b6b',
    realm: lRealm,
    tier: lTier,
    level: lLevel,
    x: p.x + 135,
    y: p.y - 15,
    homeX: p.x + 135,
    homeY: p.y - 15,
    hp: lHp,
    maxHp: lHp,
    atk: Math.round(organicAtkForLevel(leaderLv) * 1.05),
    def: organicDefForLevel(leaderLv),
    spd: 86,
    radius: 16,
    stones: pt.loot || 35,
    insight: 22,
    hostile: true,
    facing: -1,
    cd: 0.6,
    windup: 0,
    stun: 0,
    anim: 0,
    hurt: 0,
    wanderT: 1,
    vx: 0,
    vy: 0
  });
  for (let i = 0; i < 2; i++) {
    const mLv = Math.max(1, leaderLv - 2);
    const mHp = Math.round(organicHpForLevel(mLv));
    state.entities.push({
      id: 'ptmem_' + i + '_' + Math.random().toString(36).slice(2, 8),
      kind: 'clan',
      role: 'disciple',
      name: `${pt.name} Üyesi`,
      clan: pt.factionId || 'bandit',
      color: pt.color || '#ff8a75',
      realm: Math.min(data.realms.length - 1, Math.floor((mLv - 1) / 36)),
      tier: Math.floor(((mLv - 1) % 36) / 9),
      level: ((mLv - 1) % 9) + 1,
      x: p.x + 115 + i * 26,
      y: p.y + (i === 0 ? -55 : 55),
      homeX: p.x + 115,
      homeY: p.y,
      hp: mHp,
      maxHp: mHp,
      atk: organicAtkForLevel(mLv),
      def: organicDefForLevel(mLv),
      spd: 78,
      radius: 13,
      stones: 12,
      insight: 8,
      hostile: true,
      facing: -1,
      cd: 0.8,
      windup: 0,
      stun: 0,
      anim: i,
      hurt: 0,
      wanderT: 1,
      vx: 0,
      vy: 0
    });
  }
}

