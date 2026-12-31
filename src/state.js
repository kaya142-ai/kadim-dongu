export const WORLD_W = 1440;
export const WORLD_H = 960;
export const TILE = 32;

const META_STORAGE_KEY = 'kadim_dongu_meta_v1';

export const data = {
  realms: [],
  beasts: {},
  items: [],
  perks: []
};

function defaultMeta() {
  return {
    life: 1,
    insight: 0,
    bestRealm: 0,
    totalBeasts: 0,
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
  autoCycle: true
};

export const state = {
  player: {},
  entities: [],
  resources: [],
  particles: [],
  slashes: [],
  lightnings: [],
  floatingTexts: [],
  afterimages: [],
  logs: [],
  decor: [],
  ponds: [],
  camera: { x: WORLD_W / 2, y: WORLD_H / 2, shake: 0, flash: 0, flashColor: '#fff' },
  worldTime: 0.25,
  hitstop: 0,
  regressAnim: 0,
  gameTime: 0,
  bannerTimer: 0,
  spawnTimer: 0,
  lastQiSfx: 0,
  pendingRegress: false,
  keys: {},
  joy: { active: false, dx: 0, dy: 0, id: null },
  viewport: { viewW: 800, viewH: 450, dpr: 1, isRotated: false }
};

export function loadMeta() {
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    meta.life = Math.max(1, Number(saved.life) || 1);
    meta.insight = Math.max(0, Number(saved.insight) || 0);
    meta.bestRealm = Math.max(0, Number(saved.bestRealm) || 0);
    meta.totalBeasts = Math.max(0, Number(saved.totalBeasts) || 0);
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
      totalBeasts: meta.totalBeasts,
      perks: meta.perks
    }));
  } catch (_) {}
}

export function clearSavedMeta() {
  const fresh = defaultMeta();
  meta.life = fresh.life;
  meta.insight = fresh.insight;
  meta.bestRealm = fresh.bestRealm;
  meta.totalBeasts = fresh.totalBeasts;
  meta.perks = fresh.perks;
  try {
    window.localStorage.removeItem(META_STORAGE_KEY);
  } catch (_) {}
}

export function maxHpFor(realm, stage) {
  return Math.round(data.realms[realm].hp * (1 + stage * 0.25 + meta.perks.iron_foundation * 0.25));
}

export function maxQiFor(realm, stage) {
  return Math.round(data.realms[realm].qiBase * Math.pow(1.65, stage));
}

export function atkFor() {
  const p = state.player;
  return Math.round(
    data.realms[p.realm].atk *
    (1 + p.stage * 0.22) *
    (1 + p.swordIntent * 0.25 + meta.perks.sword_memory * 0.25)
  );
}
