export const WORLD_W = 1600;
export const WORLD_H = 1120;
export const TILE = 32;

// Floating flat continent bounds inside the Starry Void
export const CONTINENT = {
  left: 160,
  right: 1440,
  top: 150,
  bottom: 970
};

export const TIER_NAMES = ['I. Erken', 'II. Orta', 'III. Geç', 'IV. Zirve'];
export const TIER_ROMAN = ['I', 'II', 'III', 'IV'];

const META_STORAGE_KEY = 'kadim_dongu_meta_v2';
const LEGACY_META_KEY = 'kadim_dongu_meta_v1';

export const data = {
  realms: [],
  roots: { elements: [], qualities: [] },
  beasts: {},
  items: [],
  perks: []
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
    rootQuality: 0, // Start humble: Kırık Kök
    perks: {
      qi_root: 0,
      sword_memory: 0,
      iron_foundation: 0,
      long_life: 0
    }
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
  stars: [],
  camera: { x: WORLD_W / 2, y: WORLD_H / 2, shake: 0, flash: 0, flashColor: '#fff' },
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

export function loadMeta() {
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY) || window.localStorage.getItem(LEGACY_META_KEY);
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
      perks: meta.perks
    }));
  } catch (_) {}
}

export function clearSavedMeta() {
  const fresh = defaultMeta();
  Object.assign(meta, fresh);
  try {
    window.localStorage.removeItem(META_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_META_KEY);
  } catch (_) {}
}

export function getRootElement() {
  return data.roots.elements.find(e => e.id === meta.rootElement) || data.roots.elements[0] || { id: 'wood', name: 'Tahta', color: '#64de80', atkBonus: 0.04, qiBonus: 0.15 };
}

export function getRootQuality() {
  return data.roots.qualities[meta.rootQuality] || data.roots.qualities[0] || { id: 0, name: 'Kırık Kök', qiMult: 0.65, color: '#98a39f', upgradeCost: 18 };
}

// Continuous 1..468 global level across all 13 realms x 4 tiers x 9 stages
export function getGlobalLevel(realm = 0, tier = 0, level = 1) {
  const r = Math.max(0, Math.min(12, realm || 0));
  const t = Math.max(0, Math.min(3, tier || 0));
  const lv = Math.max(1, Math.min(9, level || 1));
  return r * 36 + t * 9 + lv;
}

// Overhead badge: crisp Sv.1 .. Sv.468
export function formatStageBadge(realm, tier = 0, level = 1) {
  return `Sv.${getGlobalLevel(realm, tier, level)}`;
}

// HUD full realm label: Sv.1 · Ölümlü Beden (I-1)
export function formatRealmFull(realm, tier = 0, level = 1) {
  const r = data.realms[Math.max(0, Math.min(data.realms.length - 1, realm || 0))];
  const gLv = getGlobalLevel(realm, tier, level);
  if (!r) return `Sv.${gLv}`;
  const tRom = TIER_ROMAN[Math.max(0, Math.min(3, tier || 0))];
  return `Sv.${gLv} · ${r.name} (${tRom}-${level})`;
}

// 4-Tier Spirit Stones formatter (100 Düşük = 1 Orta, 100 Orta = 1 Yüksek, 100 Yüksek = 1 İlahi)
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
  // Level 9 is a bottleneck requiring slightly more Qi
  const bottleneck = level === 9 ? 1.35 : 1.0;
  return Math.round(r.qiBase * Math.pow(1.42, tier) * (1 + (level - 1) * 0.14) * bottleneck);
}

export function atkFor() {
  const p = state.player;
  const r = data.realms[p.realm] || data.realms[0];
  const rootEl = getRootElement();
  const stageMult = 1 + p.tier * 0.22 + (p.level - 1) * 0.03;
  const intentMult = 1 + p.swordIntent * 0.25 + meta.perks.sword_memory * 0.25 + (rootEl.atkBonus || 0);
  return Math.round(r.atk * stageMult * intentMult);
}

export function qiRateMultiplier() {
  const rootEl = getRootElement();
  const rootQ = getRootQuality();
  return rootQ.qiMult * (1 + (rootEl.qiBonus || 0) + meta.perks.qi_root * 0.35);
}

export function isAtBottleneck(p = state.player) {
  return p.level === 9;
}

export function isOutsideContinent(x, y) {
  return x < CONTINENT.left || x > CONTINENT.right || y < CONTINENT.top || y > CONTINENT.bottom;
}
