// 10x Huge Circular UN-Map Flat-Earth World Constants (centered at 0, 0)
export const WORLD_RADIUS = 1850;
export const ICE_WALL_INNER = 1740;
export const ICE_WALL_OUTER = 1870;
export const BARRIER_RADIUS = 1940;
export const VOID_LIMIT_R = 2350;
export const TILE = 48;

// Compatibility aliases for older helpers
export const WORLD_W = WORLD_RADIUS * 2;
export const WORLD_H = WORLD_RADIUS * 2;
export const CONTINENT = { left: -ICE_WALL_INNER, right: ICE_WALL_INNER, top: -ICE_WALL_INNER, bottom: ICE_WALL_INNER };

export const TIER_NAMES = ['I. Erken', 'II. Orta', 'III. Geç', 'IV. Zirve'];
export const TIER_ROMAN = ['I', 'II', 'III', 'IV'];
export const SEASONS = ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'];

const META_STORAGE_KEY = 'kadim_dongu_meta_v3';
const LEGACY_KEYS = ['kadim_dongu_meta_v2', 'kadim_dongu_meta_v1'];

export const data = {
  realms: [],
  roots: { elements: [], qualities: [] },
  beasts: {},
  items: [],
  perks: [],
  worlds: [],
  techniques: [],
  weapons: [],
  story: { chapters: [], bosses: [], sectRanks: [], yellowHeaven: [] }
};

function defaultMeta() {
  return {
    life: 1,
    insight: 0,
    bestRealm: 0,
    bestTier: 0,
    bestLevel: 1,
    totalBeasts: 0,
    rootElement: 'wood',
    rootQuality: 0,
    perks: {
      qi_root: 0,
      sword_memory: 0,
      iron_foundation: 0,
      long_life: 0
    },
    unlockedTechs: ['qi_slash', 'thunder_strike', 'earth_split'],
    techLevels: { qi_slash: 1, thunder_strike: 1, earth_split: 1 },
    equippedSlots: ['qi_slash', 'thunder_strike', 'earth_split'],
    customTechs: [],
    unlockedWeapons: ['iron_sword', 'spirit_bow', 'flying_sword'],
    equippedWeapon: 'iron_sword',
    weaponForge: {},
    sect: { id: null, name: '', rank: 0, contrib: 0 },
    storyClaimed: [],
    sectMissionsDone: 0
  };
}

export const meta = defaultMeta();

export const admin = {
  godMode: false,
  infQi: false,
  oneHit: false,
  freezeAge: false,
  debugOverlay: false,
  autoBattle: false,
  timeScale: 1,
  clanWar: false,
  nightMode: false,
  autoCycle: true,
  barrierBypass: false,
  pillarsEnabled: true
};

export const state = {
  currentWorldId: 0,
  targetId: null,
  tribulation: null,
  yellowMarketSeed: 1,
  player: {},
  entities: [],
  resources: [],
  particles: [],
  slashes: [],
  lightnings: [],
  projectiles: [],
  fissures: [],
  seaSplits: [],
  pillars: [],
  sunkenTreasures: [],
  floatingTexts: [],
  afterimages: [],
  logs: [],
  decor: [],
  ponds: [],
  continents: [], // 2+ continents per circular flat-earth disc
  factions: [],   // Mortal kingdoms + Sects with live disciples, hierarchy, relations
  chronicle: [],  // Bannerlord-style world history events
  stars: [],
  techCds: {},
  calendar: { year: 1, seasonIdx: 0, day: 1, dayProg: 0, paused: false, speed: 1 },
  spectator: { active: false, zoom: 0.42, x: 0, y: 0 },
  camera: { x: 0, y: 0, shake: 0, flash: 0, flashColor: '#fff' },
  worldTime: 0.25,
  hitstop: 0,
  slowMo: 0,
  regressAnim: 0,
  gameTime: 0,
  bannerTimer: 0,
  spawnTimer: 0,
  lastQiSfx: 0,
  barrierWarnCd: 0,
  pendingRegress: false,
  keys: {},
  joy: { active: false, dx: 0, dy: 0, id: null },
  viewport: { viewW: 800, viewH: 450, dpr: 1, isRotated: false }
};

export function getCurrentWorld() {
  return data.worlds[state.currentWorldId] || data.worlds[0] || {
    id: 0, num: 1, name: 'Ölümlü Vadi Diyarı', qiMult: 1, minRealm: 0, travelCost: 0,
    sky: '#070b16', ocean: '#1b5870', oceanDeep: '#123f54', grass: '#2c543a', grass2: '#356645', ice: '#bfefff',
    factions: []
  };
}

export function getAllTechniques() {
  return [...data.techniques, ...(meta.customTechs || [])];
}

export function getTechniqueById(id) {
  return getAllTechniques().find(t => t.id === id) || null;
}

export function getEquippedWeapon() {
  return data.weapons.find(w => w.id === meta.equippedWeapon) || data.weapons[0] || {
    id: 'iron_sword', name: 'Demir Ruh Kılıcı', short: 'Kılıç', ico: '⚔️', type: 'melee',
    range: 68, cd: 0.22, atkMult: 1.0, projSpeed: 340, multishot: 1, color: '#a8d8ff', cost: 0
  };
}

// Realistic Xianxia Realm Suppression: Lv.1 cannot beat Lv.100!
export function computeRealmSuppression(attackerLv, targetLv) {
  const diff = targetLv - attackerLv;
  if (diff >= 72) return { mult: 0, immune: true, suppressed: true, crushed: false };
  if (diff >= 36) return { mult: 0.04, immune: false, suppressed: true, crushed: false };
  if (diff >= 18) return { mult: 0.22, immune: false, suppressed: true, crushed: false };
  if (diff >= 9) return { mult: 0.55, immune: false, suppressed: false, crushed: false };
  if (diff <= -72) return { mult: 5.5, immune: false, suppressed: false, crushed: true };
  if (diff <= -36) return { mult: 2.6, immune: false, suppressed: false, crushed: true };
  if (diff <= -18) return { mult: 1.5, immune: false, suppressed: false, crushed: false };
  return { mult: 1.0, immune: false, suppressed: false, crushed: false };
}

export function loadMeta() {
  try {
    let raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) {
      for (const k of LEGACY_KEYS) {
        raw = window.localStorage.getItem(k);
        if (raw) break;
      }
    }
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    meta.life = Math.max(1, Number(saved.life) || 1);
    meta.insight = Math.max(0, Number(saved.insight) || 0);
    meta.bestRealm = Math.max(0, Math.min(12, Number(saved.bestRealm) || 0));
    meta.bestTier = Math.max(0, Math.min(3, Number(saved.bestTier) || 0));
    meta.bestLevel = Math.max(1, Math.min(9, Number(saved.bestLevel) || 1));
    meta.totalBeasts = Math.max(0, Number(saved.totalBeasts) || 0);
    if (typeof saved.rootElement === 'string') meta.rootElement = saved.rootElement;
    if (typeof saved.rootQuality === 'number') meta.rootQuality = Math.max(0, Math.min(5, saved.rootQuality));
    const sp = saved.perks || {};
    meta.perks = {
      qi_root: Math.max(0, Number(sp.qi_root) || 0),
      sword_memory: Math.max(0, Number(sp.sword_memory) || 0),
      iron_foundation: Math.max(0, Number(sp.iron_foundation) || 0),
      long_life: Math.max(0, Number(sp.long_life) || 0)
    };
    if (Array.isArray(saved.unlockedTechs) && saved.unlockedTechs.length) meta.unlockedTechs = saved.unlockedTechs;
    if (saved.techLevels && typeof saved.techLevels === 'object') meta.techLevels = saved.techLevels;
    if (Array.isArray(saved.equippedSlots) && saved.equippedSlots.length === 3) meta.equippedSlots = saved.equippedSlots;
    if (Array.isArray(saved.customTechs)) meta.customTechs = saved.customTechs;
    if (Array.isArray(saved.unlockedWeapons) && saved.unlockedWeapons.length) meta.unlockedWeapons = saved.unlockedWeapons;
    if (typeof saved.equippedWeapon === 'string') meta.equippedWeapon = saved.equippedWeapon;
    if (saved.weaponForge && typeof saved.weaponForge === 'object') meta.weaponForge = saved.weaponForge;
    if (saved.sect && typeof saved.sect === 'object') meta.sect = { id: saved.sect.id || null, name: saved.sect.name || '', rank: Number(saved.sect.rank) || 0, contrib: Number(saved.sect.contrib) || 0 };
    if (Array.isArray(saved.storyClaimed)) meta.storyClaimed = saved.storyClaimed;
    if (typeof saved.sectMissionsDone === 'number') meta.sectMissionsDone = saved.sectMissionsDone;
  } catch (_) {}
}

export function saveMeta() {
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify({
      life: meta.life,
      insight: meta.insight,
      bestRealm: meta.bestRealm,
      bestTier: meta.bestTier,
      bestLevel: meta.bestLevel,
      totalBeasts: meta.totalBeasts,
      rootElement: meta.rootElement,
      rootQuality: meta.rootQuality,
      perks: meta.perks,
      unlockedTechs: meta.unlockedTechs,
      techLevels: meta.techLevels,
      equippedSlots: meta.equippedSlots,
      customTechs: meta.customTechs,
      unlockedWeapons: meta.unlockedWeapons,
      equippedWeapon: meta.equippedWeapon,
      weaponForge: meta.weaponForge,
      sect: meta.sect,
      storyClaimed: meta.storyClaimed,
      sectMissionsDone: meta.sectMissionsDone
    }));
  } catch (_) {}
}

export function clearSavedMeta() {
  const fresh = defaultMeta();
  Object.assign(meta, fresh);
  try {
    window.localStorage.removeItem(META_STORAGE_KEY);
    LEGACY_KEYS.forEach(k => window.localStorage.removeItem(k));
  } catch (_) {}
}

export function getRootElement() {
  return data.roots.elements.find(e => e.id === meta.rootElement) || data.roots.elements[0] || { id: 'wood', name: 'Tahta', color: '#64de80', atkBonus: 0.04, qiBonus: 0.15 };
}

export function getRootQuality() {
  return data.roots.qualities[meta.rootQuality] || data.roots.qualities[0] || { id: 0, name: 'Kırık Kök', qiMult: 0.65, color: '#98a39f', upgradeCost: 18 };
}

export function getGlobalLevel(realm = 0, tier = 0, level = 1) {
  const r = Math.max(0, Math.min(12, realm || 0));
  const t = Math.max(0, Math.min(3, tier || 0));
  const lv = Math.max(1, Math.min(9, level || 1));
  return r * 36 + t * 9 + lv;
}

export function formatStageBadge(realm, tier = 0, level = 1) {
  return `Sv.${getGlobalLevel(realm, tier, level)}`;
}

export function formatRealmFull(realm, tier = 0, level = 1) {
  const r = data.realms[Math.max(0, Math.min(data.realms.length - 1, realm || 0))];
  const gLv = getGlobalLevel(realm, tier, level);
  if (!r) return `Sv.${gLv}`;
  const tRom = TIER_ROMAN[Math.max(0, Math.min(3, tier || 0))];
  return `Sv.${gLv} · ${r.name} (${tRom}-${level})`;
}

export function formatStones(total) {
  const n = Math.max(0, Math.floor(total || 0));
  if (n < 100) return `${n}D`;
  const ilahi = Math.floor(n / 1000000);
  const yuksek = Math.floor((n % 1000000) / 10000);
  const orta = Math.floor((n % 10000) / 100);
  const dusuk = n % 100;
  if (ilahi > 0) return yuksek > 0 ? `${ilahi}İ ${yuksek}Y` : `${ilahi}İ`;
  if (yuksek > 0) return orta > 0 ? `${yuksek}Y ${orta}O` : `${yuksek}Y`;
  return dusuk > 0 ? `${orta}O ${dusuk}D` : `${orta}O`;
}

export function formatNum(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
  return String(Math.round(n));
}

export function maxHpFor(realm, tier = 0, level = 1) {
  const r = data.realms[realm] || data.realms[0];
  const stageMult = 1 + tier * 0.24 + (level - 1) * 0.032;
  const perkMult = 1 + meta.perks.iron_foundation * 0.25;
  return Math.round(r.hp * stageMult * perkMult);
}

export function maxQiFor(realm, tier = 0, level = 1) {
  const r = data.realms[realm] || data.realms[0];
  const bottleneck = level === 9 ? 1.35 : 1.0;
  return Math.round(r.qiBase * Math.pow(1.42, tier) * (1 + (level - 1) * 0.14) * bottleneck);
}

export function getSectRankData() {
  if (!meta.sect || !meta.sect.id) return { id: -1, name: 'Bağımsız', minContrib: 0, qiBonus: 0, atkBonus: 0 };
  const ranks = (data.story && data.story.sectRanks) || [];
  return ranks[Math.min(ranks.length - 1, meta.sect.rank || 0)] || { id: 0, name: 'Dış Mürit', qiBonus: 0.1, atkBonus: 0.05 };
}

export function atkFor() {
  const p = state.player;
  const r = data.realms[p.realm] || data.realms[0];
  const rootEl = getRootElement();
  const wep = getEquippedWeapon();
  const forgeLv = (meta.weaponForge && meta.weaponForge[wep.id]) || 0;
  const sectRank = getSectRankData();
  const stageMult = 1 + p.tier * 0.22 + (p.level - 1) * 0.03;
  const intentMult = 1 + p.swordIntent * 0.25 + meta.perks.sword_memory * 0.25 + (rootEl.atkBonus || 0) + (sectRank.atkBonus || 0);
  const forgeMult = 1 + forgeLv * 0.15;
  return Math.round(r.atk * stageMult * intentMult * (wep.atkMult || 1.0) * forgeMult);
}

export function qiRateMultiplier() {
  const rootEl = getRootElement();
  const rootQ = getRootQuality();
  const w = getCurrentWorld();
  const sectRank = getSectRankData();
  const winterBonus = state.calendar.seasonIdx === 3 ? 1.2 : 1.0;
  return rootQ.qiMult * (1 + (rootEl.qiBonus || 0) + meta.perks.qi_root * 0.35 + (sectRank.qiBonus || 0)) * (w.qiMult || 1) * winterBonus;
}
