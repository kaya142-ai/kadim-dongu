import {
  WORLD_RADIUS,
  ICE_WALL_INNER,
  ICE_WALL_OUTER,
  START_X,
  START_Y,
  data,
  meta,
  state,
  clearSavedMeta,
  getCurrentWorld,
  getGlobalLevel,
  maxHpFor,
  maxQiFor,
  maxMpFor,
  organicHpForLevel,
  organicAtkForLevel,
  organicDefForLevel,
  resetSocialMemory,
  resetLifeProgress,
} from './state.js';
import { buildContinentShape, isPointInContinent, createSettlements, createRoads } from './settlements.js';
import { restoreDynamicFactions, syncSquadEntities, initLivingParties } from './living_world.js';
import { initSettlementFormations, initCommTowers, initVillageWorks } from './formations_net.js';
import { resetSocialForNewLife } from './story_social.js';

export function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// 6 Huge Continents on the Single 100x Polar Azimuthal Equidistant (UN-Map) Flat-Earth Disc
export const CONTINENT_DEFS = [
  {
    id: 'pole', name: 'Merkez Kutup Adası (Dao Ekseni)', biome: 'tundra',
    x: 0, y: 0, rx: 2300, ry: 2100,
    qiMult: 8.5, baseLv: 160, color: '#cfe7f5', color2: '#e4f3fc',
    desc: 'Kuzey Kutbu ve kadim yıldız ekseni. 6 ay kutup gündüzü/gecesi ve Aurora ışıkları.'
  },
  {
    id: 'jade_valley', name: 'Yeşim Vadi Kıtası', biome: 'valley',
    x: -6800, y: 3200, rx: 4300, ry: 3400,
    qiMult: 1.0, baseLv: 1, color: '#2f5d3e', color2: '#3b734c',
    desc: 'Başlangıç kıtası. Gölge Söğüt Klanı, verimli nehir ovaları, bambu koruları ve ölümlü krallıklar.'
  },
  {
    id: 'sky_peaks', name: 'Gök Sıradağları Kıtası', biome: 'mountain',
    x: 7600, y: -1800, rx: 4500, ry: 3800,
    qiMult: 3.5, baseLv: 42, color: '#39574e', color2: '#486b60',
    desc: 'Bulutlara değen dik sıradağlar, şelaleler ve büyük kılıç tarikatlarının yurdu.'
  },
  {
    id: 'crimson_desert', name: 'Kızıl Çöl & Volkan Kıtası', biome: 'desert',
    x: 4800, y: 8800, rx: 4200, ry: 3300,
    qiMult: 5.0, baseLv: 85, color: '#7a5738', color2: '#946a44',
    desc: 'Sarı kum denizleri, lav nehirleri, simya şehirleri ve Kızıl Ocak Mezhebi.'
  },
  {
    id: 'shadow_marsh', name: 'Karanlık Bataklık & Kadim Orman', biome: 'marsh',
    x: -6800, y: -6400, rx: 4400, ry: 3500,
    qiMult: 4.2, baseLv: 58, color: '#26423a', color2: '#31544a',
    desc: 'Sisli dev ormanlar, nadir şifalı otlar ve gölge suikastçı klanları.'
  },
  {
    id: 'south_frost', name: 'Güney Hazine & Buz Kıyısı', biome: 'frost',
    x: -1400, y: 12200, rx: 4100, ry: 2700,
    qiMult: 7.5, baseLv: 130, color: '#58788a', color2: '#6e92a6',
    desc: '360° Buz Duvarı\'na en yakın kıta. Kadim harabeler ve buzul limanları.'
  }
];

export function getContinentAt(x, y) {
  for (const c of state.continents) {
    if (isPointInContinent(x, y, c)) return c;
  }
  return null;
}

export function isOnBridge(x, y) {
  for (const b of state.bridges || []) {
    const dx = b.x2 - b.x1;
    const dy = b.y2 - b.y1;
    const lenSq = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - b.x1) * dx + (y - b.y1) * dy) / lenSq));
    const px = b.x1 + t * dx;
    const py = b.y1 + t * dy;
    if (Math.hypot(x - px, y - py) <= (b.w || 42)) return true;
  }
  return false;
}

export function isOnLand(x, y, includeBridges = true) {
  const r = Math.hypot(x, y);
  if (r >= ICE_WALL_INNER - 460 && r <= ICE_WALL_INNER) return true; // Frozen Border Guard patrol shelf
  if (r > ICE_WALL_INNER && r < ICE_WALL_OUTER) return false; // Colossal 3200-unit Ice Wall glacier
  if (r >= ICE_WALL_OUTER) return true; // Beyond Ice Wall forbidden lands!
  if (getContinentAt(x, y)) return true;
  if (includeBridges && isOnBridge(x, y)) return true;
  return false;
}

export function isOverWater(x, y) {
  const dist = Math.hypot(x, y);
  if (dist > ICE_WALL_INNER) return false;
  if (isOnBridge(x, y)) return false;
  if (!isOnLand(x, y, false)) return true;
  for (const pond of state.ponds) {
    if (Math.hypot((x - pond.x) / pond.rx, (y - pond.y) / pond.ry) < 1.05) return true;
  }
  return false;
}

// ==================== DETERMINISTIC CHUNK DECOR STREAMING (60 FPS ON 100x MAP) ====================
export const CHUNK_SIZE = 512;
const chunkCache = new Map();

export function clearChunkCache() {
  chunkCache.clear();
}

export function getChunkDecor(cx, cy) {
  const key = `${cx},${cy}`;
  if (chunkCache.has(key)) return chunkCache.get(key);
  if (chunkCache.size > 48) {
    const firstKey = chunkCache.keys().next().value;
    chunkCache.delete(firstKey);
  }
  const items = [];
  const baseSeed = cx * 73856093 ^ cy * 19349663;
  const count = 7;
  for (let i = 0; i < count; i++) {
    const s1 = seeded(baseSeed + i * 31);
    const s2 = seeded(baseSeed + i * 79 + 17);
    const x = cx * CHUNK_SIZE + s1 * CHUNK_SIZE;
    const y = cy * CHUNK_SIZE + s2 * CHUNK_SIZE;
    // Keep starting courtyard & ALL 48 settlements clear of procedural trees/rocks
    if (Math.hypot(x - START_X, y - START_Y) < 250) continue;
    let insideSettlement = false;
    for (const s of state.settlements || []) {
      const clearR = s.type === 'city' ? 260 : (s.type === 'village' || s.type === 'sect' || s.type === 'clan') ? 205 : s.type === 'castle' ? 195 : 115;
      if (Math.abs(x - s.x) < clearR && Math.abs(y - s.y) < clearR) { insideSettlement = true; break; }
    }
    if (insideSettlement) continue;
    const cont = getContinentAt(x, y);
    if (!cont) continue;
    let type = 'pine';
    if (cont.biome === 'valley') type = i % 2 === 0 ? 'bamboo' : 'pine';
    else if (cont.biome === 'mountain') type = i % 3 === 0 ? 'obelisk' : 'pine';
    else if (cont.biome === 'desert') type = i % 2 === 0 ? 'lava_spire' : 'cactus';
    else if (cont.biome === 'marsh') type = i % 2 === 0 ? 'swamp_tree' : 'bamboo';
    else if (cont.biome === 'tundra' || cont.biome === 'frost') type = i % 2 === 0 ? 'ice_spire' : 'pine';
    items.push({ type, x: Math.round(x), y: Math.round(y), phase: s1 * Math.PI * 2 });
  }
  chunkCache.set(key, items);
  return items;
}

export function buildWorldDecor() {
  clearChunkCache();
  state.continents = CONTINENT_DEFS.map((c, i) => buildContinentShape(c, i));

  // 6 Great Sea Bridges / Trade Routes linking all continents
  state.bridges = [
    { x1: -3200, y1: 1500, x2: -1500, y2: 700, w: 54 },    // Yeşim Vadi <-> Kutup
    { x1: 1600, y1: -400, x2: 3600, y2: -900, w: 54 },     // Kutup <-> Gök Sıradağları
    { x1: -3200, y1: 5200, x2: 1400, y2: 7400, w: 54 },    // Yeşim Vadi <-> Kızıl Çöl
    { x1: 6600, y1: 1600, x2: 5600, y2: 5800, w: 54 },     // Gök Sıradağları <-> Kızıl Çöl
    { x1: -6800, y1: -100, x2: -6800, y2: -3200, w: 54 },  // Yeşim Vadi <-> Karanlık Bataklık
    { x1: -4800, y1: 6200, x2: -2800, y2: 9800, w: 54 }    // Yeşim Vadi <-> Güney Buz Kıyısı
  ];

  // 6 Winding Great Rivers flowing from mountain peaks to ocean coasts
  state.rivers = [
    { name: 'Yeşim Nehri', pts: [{ x: -8400, y: 1800 }, { x: -7500, y: 2600 }, { x: -6400, y: 3600 }, { x: -5000, y: 4800 }], w: 38 },
    { name: 'Gök Şelalesi Nehri', pts: [{ x: 8800, y: -3200 }, { x: 7600, y: -1800 }, { x: 6400, y: -600 }, { x: 4800, y: 400 }], w: 42 },
    { name: 'Kızıl Lav Nehri', pts: [{ x: 5600, y: 7400 }, { x: 4900, y: 8600 }, { x: 4100, y: 9800 }, { x: 3200, y: 11200 }], w: 34, lava: true },
    { name: 'Sisli Çay', pts: [{ x: -8200, y: -7600 }, { x: -6800, y: -6200 }, { x: -5200, y: -5100 }, { x: -3800, y: -4200 }], w: 36 },
    { name: 'Kutup Buzulu Çayı', pts: [{ x: 0, y: -1200 }, { x: 600, y: -200 }, { x: 1100, y: 900 }], w: 32 }
  ];

  // Mountain Ranges across the 6 continents
  state.mountains = [
    { x: -8600, y: 1700, r: 420, name: 'Söğüt Sırtı' },
    { x: 8800, y: -3200, r: 620, name: 'Gök Kılıç Zirvesi' },
    { x: 9600, y: -1200, r: 540, name: 'Bulut Sıradağları' },
    { x: 5700, y: 7300, r: 560, name: 'Kızıl Yanardağ', volcano: true },
    { x: -8300, y: -7700, r: 480, name: 'Kara Sis Tepeleri' },
    { x: 0, y: -1100, r: 500, name: 'Kutup Dao Dağı' }
  ];

  state.ponds = [
    { x: START_X - 520, y: START_Y + 340, rx: 110, ry: 72 },
    { x: 7100, y: -2100, rx: 140, ry: 95 },
    { x: -6400, y: -5900, rx: 160, ry: 110 }
  ];

  // 48 Living Bannerlord-Style Settlements across all 6 Continents + Inter-Settlement Roads!
  state.settlements = createSettlements();
  state.roads = createRoads(state.settlements);

  // Void Stars beyond Firmament
  state.stars = [];
  for (let i = 0; i < 240; i++) {
    const a = seeded(i * 19 + 7) * Math.PI * 2;
    const dist = 18500 + seeded(i * 37 + 11) * 9000;
    state.stars.push({
      x: Math.cos(a) * dist,
      y: Math.sin(a) * dist,
      s: seeded(i * 53) > 0.78 ? 60 : 35,
      p: seeded(i * 71) * Math.PI * 2,
      c: seeded(i * 89) > 0.8 ? '#9ef7ff' : seeded(i * 97) > 0.65 ? '#ffe79e' : '#dbe8ff'
    });
  }

  // Static key landmarks around player's home clan (Gölge Söğüt Konağı)
  state.decor = [
    { type: 'willow', x: START_X - 135, y: START_Y - 175, phase: 0.4 },
    { type: 'cherry', x: START_X + 125, y: START_Y - 185, phase: 1.7 },
    { type: 'cherry', x: START_X - 140, y: START_Y + 178, phase: 2.9 },
    { type: 'willow', x: START_X + 158, y: START_Y + 165, phase: 4.1 }
  ];
  state.decor.push({ type: 'stall', x: START_X, y: START_Y + 175, phase: 0 });
}

const BEAST_ORDER = ['fox', 'serpent', 'tortoise', 'tiger'];

export function spawnBeast(type, x, y, levelOverride = null) {
  const d = data.beasts[type];
  if (!d) return;
  const cont = getContinentAt(x, y);
  const typeIdx = Math.max(0, BEAST_ORDER.indexOf(type));
  const distFromHome = Math.hypot(x - START_X, y - START_Y);
  let g;
  if (levelOverride !== null) {
    g = levelOverride;
  } else if (cont) {
    const localSpread = cont.id === 'jade_valley'
      ? Math.min(28, Math.floor(distFromHome / 210))
      : Math.floor(Math.random() * 24);
    g = cont.baseLv + typeIdx * 2 + localSpread;
  } else {
    g = 30 + Math.floor(Math.random() * 30);
  }
  g = Math.max(1, Math.min(468, g));
  const baseR = Math.floor((g - 1) / 36);
  const tier = Math.floor(((g - 1) % 36) / 9);
  const level = ((g - 1) % 9) + 1;
  const hpRel = Math.sqrt(d.hp / 58);
  const atkRel = Math.sqrt(d.atk / 9);
  const hp = Math.max(85, Math.round(organicHpForLevel(g) * (0.85 + hpRel * 0.2)));
  const atk = Math.max(8, Math.round(organicAtkForLevel(g) * (0.82 + atkRel * 0.16)));
  const def = Math.max(5, Math.round(organicDefForLevel(g) * (0.85 + hpRel * 0.15)));
  const qiMult = cont ? cont.qiMult : 1.0;

  state.entities.push({
    id: Math.random().toString(36).slice(2),
    kind: 'beast',
    btype: type,
    name: d.name,
    faction: 'beast',
    realm: baseR,
    tier,
    level,
    x,
    y,
    homeX: x,
    homeY: y,
    hp,
    maxHp: hp,
    atk,
    def,
    spd: d.spd,
    radius: d.radius,
    stones: Math.round(d.stones * (1 + baseR * 1.2) * qiMult),
    herbs: d.herbs,
    insight: Math.round(d.insight * (1 + baseR * 0.5)),
    facing: 1,
    cd: 0,
    windup: 0,
    windupMax: 0.48,
    stun: 0,
    anim: Math.random() * 6,
    hurt: 0,
    wanderT: 0,
    vx: 0,
    vy: 0
  });
}

export function spawnFactionUnit(fac, x, y, role = 'disciple') {
  const isKingdom = fac.type === 'kingdom';
  const realm = isKingdom ? Math.max(0, fac.realm) : Math.min(12, Math.max(0, fac.realm));
  const tier = Math.floor(Math.random() * 4);
  const level = 1 + Math.floor(Math.random() * 9);
  const gLv = getGlobalLevel(realm, tier, level);
  const hp = Math.round(organicHpForLevel(gLv) * (role === 'envoy' ? 1.35 : 1.05));
  const atk = Math.round(organicAtkForLevel(gLv) * (role === 'envoy' ? 1.15 : 0.95));
  const def = Math.round(organicDefForLevel(gLv) * 1.05);
  state.entities.push({
    id: Math.random().toString(36).slice(2),
    kind: isKingdom ? 'soldier' : 'clan',
    def,
    windup: 0,
    windupMax: 0.46,
    stun: 0,
    role,
    clan: fac.id,
    factionName: fac.name,
    color: fac.color,
    name: role === 'envoy' ? `${fac.name} Elçisi` : (isKingdom ? `${fac.name} Askeri` : `${fac.name} Müriti`),
    faction: fac.id,
    realm,
    tier,
    level,
    x,
    y,
    homeX: fac.x,
    homeY: fac.y,
    hp,
    maxHp: hp,
    atk,
    spd: isKingdom ? 76 : 86,
    radius: 13,
    stones: Math.round((isKingdom ? 6 : 18) * (realm + 1)),
    herbs: isKingdom ? 0 : 1,
    insight: isKingdom ? 4 : 14,
    hostile: false,
    facing: 1,
    cd: 0,
    anim: Math.random() * 6,
    hurt: 0,
    wanderT: 0,
    vx: 0,
    vy: 0
  });
}

export function spawnClanNPC(clanKey, x, y) {
  const fac = state.factions.find(f => f.id.includes(clanKey)) || state.factions[0];
  if (fac) spawnFactionUnit(fac, x, y, 'disciple');
}

export function resetWorldEntities() {
  state.entities = [];
  state.resources = [];
  state.particles = [];
  state.slashes = [];
  state.lightnings = [];
  state.projectiles = [];
  state.enemyProjectiles = [];
  state.bossZones = [];
  state.fissures = [];
  state.seaSplits = [];
  state.pillars = [];
  state.sunkenTreasures = [];
  state.floatingTexts = [];
  state.afterimages = [];
  state.manualTargetId = null;

  // All Factions across the 100x Single World (Player's Home Clan + Mortal Kingdoms + Great Sects)
  state.factions = [
    { id: 'shadow_willow', name: 'Gölge Söğüt Klanı', type: 'sect', color: '#56e3c2', x: START_X, y: START_Y, disciples: 24, power: 45, realm: 0, relation: 'Ana Klanın', atWarWith: null, recruitedTotal: 0, hierarchy: { outer: 16, inner: 6, elders: 2 } },
    { id: 'north_king', name: 'Demir Taht Krallığı', type: 'kingdom', color: '#8ea4b8', x: -8900, y: 4200, disciples: 180, power: 32, realm: 0, relation: 'Savaşta', atWarWith: 'south_emp', recruitedTotal: 0, hierarchy: { infantry: 150, knights: 30, mortalYouths: 60 } },
    { id: 'south_emp', name: 'Altın Başak İmparatorluğu', type: 'kingdom', color: '#d9b45b', x: -4600, y: 4400, disciples: 200, power: 38, realm: 0, relation: 'Savaşta', atWarWith: 'north_king', recruitedTotal: 0, hierarchy: { infantry: 165, knights: 35, mortalYouths: 70 } },
    { id: 'cloud_sect', name: 'Bulut Kılıç Tarikatı', type: 'sect', color: '#5cc8ff', x: 7800, y: -2400, disciples: 95, power: 240, realm: 2, relation: 'Rekabet', atWarWith: 'crimson_clan', recruitedTotal: 0, hierarchy: { outer: 62, inner: 24, elders: 9 } },
    { id: 'crimson_clan', name: 'Kızıl Ocak Mezhebi', type: 'sect', color: '#ff6b52', x: 4800, y: 8800, disciples: 88, power: 260, realm: 3, relation: 'Rekabet', atWarWith: 'cloud_sect', recruitedTotal: 0, hierarchy: { outer: 58, inner: 22, elders: 8 } },
    { id: 'marsh_sect', name: 'Gölge Bataklık Klanı', type: 'sect', color: '#b392ff', x: -6800, y: -6400, disciples: 72, power: 210, realm: 2, relation: 'Gizemli', atWarWith: null, recruitedTotal: 0, hierarchy: { outer: 48, inner: 18, elders: 6 } },
    { id: 'pole_sect', name: 'Kutup Gök Gözlem Tarikatı', type: 'sect', color: '#ffffff', x: 0, y: 0, disciples: 120, power: 980, realm: 6, relation: 'Tarafsız', atWarWith: null, recruitedTotal: 0, hierarchy: { outer: 75, inner: 30, elders: 15 } },
    { id: 'border_guard', name: 'Buzul Sınır Muhafızları', type: 'sect', color: '#78d6ff', x: Math.round(Math.cos(5 * Math.PI / 6) * (ICE_WALL_INNER - 240)), y: Math.round(Math.sin(5 * Math.PI / 6) * (ICE_WALL_INNER - 240)), disciples: 140, power: 540, realm: 4, relation: 'Müttefik Nöbetçiler', atWarWith: 'outer_demons', recruitedTotal: 0, hierarchy: { outer: 88, inner: 38, elders: 14 } }
  ];

  // Home Clan Courtyard Qi Vein + 3 Interactive Clan Buildings + Merchant
  state.resources.push({ type: 'vein', x: START_X, y: START_Y - 46, amt: 9999, maxAmt: 9999, respawn: 0 });
  const cb = meta.clanBuildings || { alchemy: 1, tech: 1, defense: 1 };
  state.buildings = [
    { id: 'alchemy_furnace', type: 'alchemy', name: '⚗️ Simya Ocağı', x: START_X - 195, y: START_Y + 112, color: '#ff9f43' },
    { id: 'tech_pavilion', type: 'tech', name: '📜 Teknik Kitaplığı', x: START_X + 195, y: START_Y - 102, color: '#b392ff' },
    { id: 'clan_board', type: 'board', name: '⛩️ Klan Panosu', x: START_X - 195, y: START_Y - 102, color: '#56e3c2' }
  ];
  if ((cb.defense || 1) >= 2) {
    const dLv = cb.defense;
    state.pillars.push(
      { id: 'p_shadow_1', clan: 'shadow_willow', name: `Yeşim Koruma Sütunu Sv.${dLv}`, x: START_X - 125, y: START_Y + 20, hp: 500 * dLv, maxHp: 500 * dLv, cd: 0, range: 230, atk: 22 * dLv, color: '#56e3c2' },
      { id: 'p_shadow_2', clan: 'shadow_willow', name: `Yeşim Koruma Sütunu Sv.${dLv}`, x: START_X + 125, y: START_Y + 20, hp: 500 * dLv, maxHp: 500 * dLv, cd: 0.6, range: 230, atk: 22 * dLv, color: '#56e3c2' }
    );
  }
  // 6 Ancient Cultivator Ruins (Zindan / Mezar) across the 6 Continents!
  state.ruins = [
    { id: 'ruin_jade', name: 'Yeşim Vadi Kadim Mezarı', x: START_X - 360, y: START_Y + 240, minLv: 2, stones: 90, insight: 45, color: '#56e3c2' },
    { id: 'ruin_sky', name: 'Gök Kılıç Tapınağı Harabesi', x: 6900, y: -1800, minLv: 18, stones: 280, insight: 95, color: '#7ef9ff' },
    { id: 'ruin_volcano', name: 'Kızıl Alev Mahzeni', x: 4200, y: 8100, minLv: 42, stones: 650, insight: 160, color: '#ff6b52' },
    { id: 'ruin_marsh', name: 'Kara Bataklık Kemik Kulesi', x: -6100, y: -5800, minLv: 65, stones: 1200, insight: 240, color: '#b392ff' },
    { id: 'ruin_glacier', name: 'Ebedi Buzul Hazine Odası', x: -1200, y: 12600, minLv: 105, stones: 2800, insight: 380, color: '#bfefff' },
    { id: 'ruin_pole', name: 'Kutup Dao Sunağı', x: 420, y: -380, minLv: 160, stones: 8000, insight: 650, color: '#ffe27a' }
  ];
  state.activeRuinId = null;
  state.cannonShots = [];
  // 6 Scarce Ancient Spirit Cannons mounted along the colossal Ice Wall (most shattered from the Ancient Cataclysm — repairable!)
  const cannonR = ICE_WALL_INNER - 95;
  const swAng = (5 * Math.PI) / 6;
  const cannonDefs = [
    { id: 'cannon_sw_active', name: 'Yeşim Kırağı Kadim Topu', sector: 'Güneybatı Burcu', ang: swAng - 0.015, status: 'active', level: 1, lore: 'Kadim çağdan sağlam kalabilen son ruhsal savunma topu. Enerjisi zayıflamış olsa da hâlâ gökyüzünü tarıyor.' },
    { id: 'cannon_sw_ruin', name: 'Güneybatı Yıkık Ruh Topu', sector: 'Güneybatı Burcu', ang: swAng + 0.016, status: 'broken', level: 0, lore: 'Kadim savaşta gökten inen bir yıldız gemisiyle çarpışıp ikiye bölünmüş. Ruh Taşı ve rünle onarılabilir.' },
    { id: 'cannon_north', name: 'Kuzey Burç Antik Topu', sector: 'Kuzey Buzul Burcu', ang: -Math.PI / 2, status: 'broken', level: 0, lore: 'Kuzey ufkunu koruyan kadim buz-yeşim top bataryası. Namlu rünleri çatlamış.' },
    { id: 'cannon_ne', name: 'Kuzeydoğu Gök Topu', sector: 'Kuzeydoğu Burcu', ang: -Math.PI / 6, status: 'broken', level: 0, lore: 'Gök Sıradağları’nın ötesindeki boşluk yarıklarına dönük harap ruhsal top.' },
    { id: 'cannon_se', name: 'Güneydoğu Alev-Buz Topu', sector: 'Güneydoğu Burcu', ang: Math.PI / 6, status: 'broken', level: 0, lore: 'Kızıl Çöl simyacılarının dövdüğü eski çağ topu; gövdesi buz altında parçalanmış.' },
    { id: 'cannon_nw', name: 'Kuzeybatı Boşluk Topu', sector: 'Kuzeybatı Burcu', ang: (-5 * Math.PI) / 6, status: 'broken', level: 0, lore: 'Boşluk İblislerine karşı kurulmuş antik rün topu; onarıldığında karanlık yarıklara ateş açar.' }
  ];
  state.wallCannons = cannonDefs.map(c => ({
    id: c.id,
    name: c.name,
    sector: c.sector,
    angle: c.ang,
    x: Math.round(Math.cos(c.ang) * cannonR),
    y: Math.round(Math.sin(c.ang) * cannonR),
    aimAngle: c.ang,
    status: c.status, // 'broken' | 'active'
    level: c.level,   // 0 (broken) | 1..3 (repaired/upgraded)
    lore: c.lore,
    cd: 0.6,
    recoil: 0,
    muzzleFlash: 0,
    kills: 0
  }));

  // 6 Outer-Rim Bases strictly BEYOND Ancient Spirit Cannon range (r = 22600..23600) in the Outer Wasteland!
  const outerBaseDefs = [
    {
      id: 'hq_star_sw', kind: 'invader_hq', name: '🛸 Yıldız Filosu İleri Karargahı',
      ang: swAng + 0.14, r: 23200, color: '#5ce8ff', threat: 3, maxHp: 1400, readiness: 58,
      desc: 'Antik Ruh Toplarının menzili dışına kurulmuş dış uzay kuşatma karargahı. Zayıf buz sektörü bulup organize gemi ve piyade baskını düzenler.'
    },
    {
      id: 'hq_star_ne', kind: 'invader_hq', name: '🛸 Gök Gözcü Kuşatma Üssü',
      ang: -Math.PI / 6 + 0.1, r: 23400, color: '#78d8ff', threat: 4, maxHp: 1650, readiness: 35,
      desc: 'Kuzeydoğu dış yörüngesinde toplanan gök gözlem filosu. Buz Duvarı’ndaki kırık top sektörlerini gözetler.'
    },
    {
      id: 'hq_void_nw', kind: 'void_citadel', name: '👹 Hiçlik İblis Karargahı',
      ang: (-5 * Math.PI) / 6 - 0.1, r: 23200, color: '#d866ff', threat: 4, maxHp: 1700, readiness: 46,
      desc: 'Boşluktan sızan karanlık iblislerin toplandığı kara kale. Organize iblis akınlarıyla duvarı yarıp iç kıtalara sızmaya çalışır.'
    },
    {
      id: 'hq_void_se', kind: 'void_citadel', name: '👹 Karanlık Yarık Kalesi',
      ang: Math.PI / 6 - 0.12, r: 23500, color: '#ff5ce6', threat: 5, maxHp: 1900, readiness: 24,
      desc: 'Güneydoğu dış buzullarında yükselen boşluk burcu. İblis lordları burada büyük istilaya hazırlanıyor.'
    },
    {
      id: 'camp_ref_s', kind: 'refugee_camp', name: '🏕️ Solmuş Diyar Mülteci Kampı',
      ang: (2 * Math.PI) / 3, r: 22650, color: '#a8e6ff', survivors: 28, maxHp: 600, readiness: 50,
      desc: 'Yıkılan dış dünyalardan kaçan mültecilerin top menzili dışında kurduğu çadır kampı. Küçük buz kırıklarından içeri sığınmaya çalışıyorlar.'
    },
    {
      id: 'camp_ref_n', kind: 'refugee_camp', name: '🏕️ Kül Diyarı Sığınmacı Kampı',
      ang: -Math.PI / 2 + 0.16, r: 22750, color: '#ffe5a8', survivors: 22, maxHp: 600, readiness: 38,
      desc: 'Kuzey buzlarının ötesinde hayatta kalmaya çalışan sürgünler. İstilacı baskınlarından korunup içeri geçmek için fırsat kolluyorlar.'
    }
  ];
  state.outerBases = outerBaseDefs.map(b => ({
    id: b.id,
    kind: b.kind, // 'invader_hq' | 'void_citadel' | 'refugee_camp'
    name: b.name,
    angle: b.ang,
    r: b.r,
    x: Math.round(Math.cos(b.ang) * b.r),
    y: Math.round(Math.sin(b.ang) * b.r),
    color: b.color,
    threat: b.threat || 1,
    survivors: b.survivors || 0,
    hp: b.maxHp,
    maxHp: b.maxHp,
    readiness: b.readiness || 20, // 0..100 organized raid or refugee migration meter
    targetSectorName: null,
    destroyed: false,
    raidsLaunched: 0,
    desc: b.desc
  }));
  state.entities.push({
    id: 'merchant',
    kind: 'merchant',
    name: 'Klan Tüccarı',
    faction: 'neutral',
    realm: 1,
    tier: 0,
    level: 5,
    x: START_X,
    y: START_Y + 205,
    hp: 99999,
    maxHp: 99999,
    atk: 0,
    def: 999,
    spd: 0,
    radius: 14,
    facing: 1,
    cd: 0,
    anim: 0,
    hurt: 0
  });

  // Living Trade Caravans travelling across continents!
  const caravanRoutes = [
    { id: 'caravan_jade', name: 'Yeşim Vadi Kervanı', a: { x: START_X - 240, y: START_Y + 120 }, b: { x: -4600, y: 4400 } },
    { id: 'caravan_sky', name: 'Gök Dağları Kervanı', a: { x: 7800, y: -2400 }, b: { x: 4800, y: 8800 } },
    { id: 'caravan_marsh', name: 'Bataklık İksir Kervanı', a: { x: -6800, y: -6400 }, b: { x: -8900, y: 4200 } }
  ];
  for (const cr of caravanRoutes) {
    state.entities.push({
      id: cr.id,
      kind: 'caravan',
      name: cr.name,
      faction: 'neutral',
      realm: 1,
      tier: 0,
      level: 5,
      x: cr.a.x,
      y: cr.a.y,
      routeA: cr.a,
      routeB: cr.b,
      goingToB: true,
      hp: 99999,
      maxHp: 99999,
      atk: 0,
      def: 999,
      spd: 46,
      radius: 18,
      facing: 1,
      cd: 0,
      anim: 0,
      hurt: 0
    });
  }

  // Spawn Faction HQs, Qi Veins, Lightning Pillars & Units
  for (const fac of state.factions) {
    if (fac.id !== 'shadow_willow') {
      state.resources.push({ type: 'vein', x: fac.x, y: fac.y - 45, amt: 9999, maxAmt: 9999, respawn: 0 });
    }
    if (fac.type === 'sect') {
      if (fac.id !== 'shadow_willow') {
        state.pillars.push(
          { id: `p_${fac.id}_1`, clan: fac.id, name: `${fac.name} Yıldırım Sütunu`, x: fac.x - 105, y: fac.y - 55, hp: 650 * (fac.realm + 1), maxHp: 650 * (fac.realm + 1), cd: 0, range: 210, atk: 24 * (fac.realm + 1), color: fac.color },
          { id: `p_${fac.id}_2`, clan: fac.id, name: `${fac.name} Yıldırım Sütunu`, x: fac.x + 105, y: fac.y + 55, hp: 650 * (fac.realm + 1), maxHp: 650 * (fac.realm + 1), cd: 0.7, range: 210, atk: 24 * (fac.realm + 1), color: fac.color }
        );
      }
      if (fac.id === 'shadow_willow') {
        const clanCast = [
          {
            npcKey: 'lin_feng', name: 'Büyük Usta Demirhan', title: 'Klan Lideri', color: '#f6c445',
            realm: 1, tier: 0, level: 9, ox: -78, oy: -42, root: 'Altın · Saf',
            dialogues: [
              'Genç mürit, Gölge Söğüt Klanı bu vadinin son kalesidir. Sabırla Qi topla, acele eden düşer.',
              'Doğudaki Kızıl Ocak Mezhebi son zamanlarda sınırımıza göz dikiyor… Güçlenmemiz şart.'
            ],
            regressDialogue: 'Gözlerindeki o kadim sükûnet… Sanki bu günleri daha önce yaşamış gibisin, genç mürit.',
            quest: { type: 'hunt', target: 3, title: 'Klan Çevresini Temizle', desc: 'Avlu çevresinde 3 Ruhsal Canavar yen.', rewardStones: 35, rewardInsight: 16 }
          },
          {
            npcKey: 'lin_mei', name: 'Kıdemli Aybike', title: 'Kılıç Eğitmeni', color: '#56e3c2',
            realm: 0, tier: 1, level: 9, ox: 78, oy: -28, root: 'Rüzgar · Üstün',
            dialogues: [
              'Kılıç niyeti sadece güç değil, zamanlamadır. Savun (🛡️) ile mükemmel parry yapmayı unutma!',
              'İstersen seninle idman yapabilirim ya da birlikte canavar avına çıkabiliriz.'
            ],
            regressDialogue: 'Kılıç duruşun bir gecede nasıl bu kadar keskinleşti? Bana da bu sırrı göster!',
            quest: { type: 'hunt', target: 2, title: 'Kılıç İdmanı Avı', desc: '2 Ruhsal Canavar avlayıp kılıç hızını kanıtla.', rewardStones: 28, rewardInsight: 14 }
          },
          {
            npcKey: 'aunt_su', name: 'Simyacı Bilge Ana', title: 'Klan Şifacısı', color: '#7ef9ff',
            realm: 0, tier: 2, level: 6, ox: -64, oy: 66, root: 'Tahta · Üstün',
            dialogues: [
              'Taze ruhsal otlar getirebilirsen sana en saf Qi haplarını damıtırım evladım.',
              'Gece çöktüğünde güneş ışığı ulaşmayan yerler zifiri karanlık olur, dikkatli ol.'
            ],
            regressDialogue: 'Şu ot karışımını benden önce bilmen imkânsızdı… Gerçekten şaşırtıcısın!',
            quest: { type: 'herb', target: 2, title: 'Şifa Otları Topla', desc: 'Çantanda en az 2 Ruhsal Ot bulundur ve teslim et.', rewardStones: 30, rewardInsight: 12 }
          },
          {
            npcKey: 'bro_chen', name: 'Genç Kardeş Alper', title: 'Dış Mürit', color: '#8ee8ff',
            realm: 0, tier: 0, level: 5, ox: 66, oy: 64, root: 'Su · Orta',
            dialogues: [
              'Selam kardeş! Bugün tilkileri avlamaya çıkacağım, beni yoldaş alırsan sırtını kollarım!',
              'Buz Duvarı’nın ötesinde gerçekten eski tanrıların harabeleri var mı dersin?'
            ],
            regressDialogue: 'Vay canına, sanki bütün kıtaları avucunun içi gibi biliyorsun!',
            quest: { type: 'hunt', target: 2, title: 'Birlikte İlk Av', desc: '2 Ruhsal Canavar yen.', rewardStones: 22, rewardInsight: 10 }
          }
        ];
        for (const cm of clanCast) {
          const gLv = getGlobalLevel(cm.realm, cm.tier, cm.level);
          const hp = organicHpForLevel(gLv, 1.05);
          const atk = organicAtkForLevel(gLv, 0.95);
          const def = organicDefForLevel(gLv, 1.0);
          state.entities.push({
            id: cm.npcKey,
            npcKey: cm.npcKey,
            kind: 'clan',
            role: 'named',
            clan: fac.id,
            factionName: fac.name,
            color: cm.color,
            name: cm.name,
            title: cm.title,
            root: cm.root,
            dialogues: cm.dialogues,
            regressDialogue: cm.regressDialogue,
            questTemplate: cm.quest,
            faction: fac.id,
            realm: cm.realm,
            tier: cm.tier,
            level: cm.level,
            x: START_X + cm.ox,
            y: START_Y + cm.oy,
            homeX: START_X + cm.ox,
            homeY: START_Y + cm.oy,
            hp,
            maxHp: hp,
            atk,
            def,
            spd: 92,
            radius: 13,
            stones: 25 + cm.realm * 30,
            herbs: 1,
            insight: 18 + cm.realm * 15,
            hostile: false,
            isCompanion: false,
            sparring: false,
            facing: cm.ox < 0 ? 1 : -1,
            cd: 0,
            windup: 0,
            stun: 0,
            anim: Math.random() * 6,
            hurt: 0,
            wanderT: 1.5,
            vx: 0,
            vy: 0
          });
        }
      } else {
        for (let i = 0; i < 4; i++) {
          spawnFactionUnit(fac, fac.x + (i - 1) * 58, fac.y + (i % 2 ? 55 : -35), 'disciple');
        }
      }
    } else {
      for (let i = 0; i < 4; i++) {
        spawnFactionUnit(fac, fac.x + (i - 1.5) * 48, fac.y + (i % 2 ? 50 : -30), 'soldier');
      }
    }
  }

  // Starter Herbs, Mines & Low-Level Beasts right around Gölge Söğüt Konağı!
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const r = 210 + (i % 3) * 140;
    state.resources.push({ type: i % 2 === 0 ? 'herb' : 'mine', x: START_X + Math.cos(a) * r, y: START_Y + Math.sin(a) * r, amt: 3, maxAmt: 3, respawn: 0 });
  }
  const starterSpecs = [
    { type: 'fox', a: 0.35, r: 220, lv: 1 },
    { type: 'fox', a: 2.1, r: 250, lv: 2 },
    { type: 'serpent', a: -0.9, r: 290, lv: 3 },
    { type: 'fox', a: -2.4, r: 340, lv: 4 },
    { type: 'tortoise', a: 1.2, r: 420, lv: 6 },
    { type: 'tiger', a: -0.3, r: 580, lv: 10 }
  ];
  for (const sb of starterSpecs) {
    spawnBeast(sb.type, START_X + Math.cos(sb.a) * sb.r, START_Y + Math.sin(sb.a) * sb.r, sb.lv);
  }

  // Scatter resources & beasts across all 6 continents
  const pool = ['fox', 'serpent', 'tortoise', 'tiger'];
  for (const cont of state.continents) {
    for (let i = 0; i < 5; i++) {
      const a = seeded(cont.x + i * 53) * Math.PI * 2;
      const rx = cont.x + Math.cos(a) * cont.rx * 0.55;
      const ry = cont.y + Math.sin(a) * cont.ry * 0.55;
      state.resources.push({ type: i % 2 === 0 ? 'herb' : 'mine', x: rx, y: ry, amt: 3, maxAmt: 3, respawn: 0 });
      spawnBeast(pool[i % pool.length], rx + 80, ry - 60);
    }
  }

  // Spawn 5 Regional Realm Bosses across the continents!
  spawnWorldBoss(START_X - 1800, START_Y - 1100, 0); // Yeşim Ejderhası
  spawnWorldBoss(8400, -3000, 1);                    // Gök Rüzgarı Ankası
  spawnWorldBoss(5400, 7900, 2);                     // Kızıl Cehennem İblisi
  spawnWorldBoss(-7500, -7000, 3);                   // Kara Yıldırım Leviathanı
  spawnWorldBoss(0, -1400, 6);                       // Yüce Dao Muhafızı (Kutup)

  // Restore dynamic/destroyed factions, spawn player's active Squad disciples & launch living map parties!
  restoreDynamicFactions();
  syncSquadEntities();
  initLivingParties();

  // Initialize Xianxia Protective Formations, Regional Spirit Relay Towers & Living Village Economy Plots!
  initSettlementFormations();
  initCommTowers();
  initVillageWorks();
  resetSocialForNewLife();

  // Spawn 4 busy Home Clan estate workers physically tending the Tarla, Hayvan Çiftliği, Maden & Dokuma Atölyesi!
  const homeWorks = (state.villageWorks || []).filter(w => w.settlementId === 'home_clan');
  const homeWorkerSpecs = [
    { workType: 'farm', name: 'Çiftçi Ali', role: 'Çiftçi', color: '#c8b068', chatter: ['Ruhsal başaklar bu mevsim çok bereketli!', 'Yeşim Enerji Kalkanı sayesinde tarlalarımız güvende!'] },
    { workType: 'pen', name: 'Çoban Fatma', role: 'Çoban', color: '#d8cfb8', chatter: ['Koyunlar ve inekler çayırda huzurla otluyor.', 'Süt ve yün bereketi klan ambarını dolduruyor!'] },
    { workType: 'mine', name: 'Madenci Hasan', role: 'Madenci', color: '#8ab8d0', chatter: ['Bu damardan saf ruh cevheri ve demir çıkıyor!', 'Yıldırım sütunları maden girişini canavarlardan koruyor.'] },
    { workType: 'tailor', name: 'Terzi Meryem', role: 'Terzi', color: '#f08fb4', chatter: ['Müritler için yeni ipek cübbeler dokuyorum!', 'Dokuma tezgâhı hiç durmuyor, renkler harika oldu!'] }
  ];
  for (const hw of homeWorkerSpecs) {
    const plot = homeWorks.find(w => w.type === hw.workType);
    if (!plot) continue;
    const hp = organicHpForLevel(2);
    state.entities.push({
      id: `home_w_${hw.workType}`,
      settlementId: 'home_clan',
      workPlotId: plot.id,
      workType: hw.workType,
      isCitizen: true,
      isCivilian: true,
      kind: 'clan',
      role: hw.role,
      clan: 'shadow_willow',
      factionName: 'Gölge Söğüt Konağı',
      name: `${hw.name} (${hw.role})`,
      color: hw.color,
      x: plot.x + 14,
      y: plot.y + 18,
      homeX: START_X,
      homeY: START_Y,
      townRadius: 210,
      radius: 12,
      realm: 0,
      tier: 0,
      level: 2,
      hp,
      maxHp: hp,
      atk: 8,
      def: 8,
      spd: 48,
      stones: 6,
      insight: 0,
      hostile: false,
      isCompanion: false,
      chatter: hw.chatter,
      dialogues: hw.chatter,
      facing: 1,
      anim: Math.random() * 6,
      cd: 0.6,
      windup: 0,
      hurt: 0,
      stun: 0,
      wanderT: 1.5
    });
  }
}

export function spawnWorldBoss(x, y, bossIdx = 0) {
  const bosses = (data.story && data.story.bosses) || [];
  const bd = bosses[bossIdx] || bosses[0];
  if (!bd) return null;
  const gLv = getGlobalLevel(bd.realm, 2, 5);
  const hp = Math.round(organicHpForLevel(gLv) * 3.2);
  const atk = Math.round(organicAtkForLevel(gLv) * 1.25);
  const def = Math.round(organicDefForLevel(gLv) * 1.2);
  const boss = {
    id: 'boss_' + Math.random().toString(36).slice(2),
    kind: 'boss',
    btype: 'tiger',
    name: bd.name,
    faction: 'beast',
    color: bd.color,
    realm: bd.realm,
    tier: 2,
    level: 5,
    x,
    y,
    homeX: x,
    homeY: y,
    hp,
    maxHp: hp,
    atk,
    def,
    spd: 78,
    radius: bd.radius || 28,
    stones: bd.stones,
    herbs: 4,
    insight: bd.insight,
    facing: 1,
    cd: 0,
    specialCd: 3.0,
    windup: 0,
    windupMax: 0.62,
    stun: 0,
    vx: 0,
    vy: 0,
    wanderT: 0,
    anim: 0,
    hurt: 0
  };
  state.entities.push(boss);
  return boss;
}

export function spawnArenaRival() {
  const p = state.player;
  const gLv = getGlobalLevel(p.realm, p.tier, Math.min(9, p.level + 1));
  const hp = Math.round(organicHpForLevel(gLv) * 1.15);
  const atk = Math.round(organicAtkForLevel(gLv) * 0.92);
  const def = Math.round(organicDefForLevel(gLv) * 0.95);
  const rival = {
    id: 'rival_' + Math.random().toString(36).slice(2),
    kind: 'clan',
    isRival: true,
    clan: 'arena_rival',
    name: `${meta.sect.name || 'Klan'} Turnuva Rakibi`,
    faction: 'rival',
    color: '#ff9f43',
    realm: p.realm,
    tier: p.tier,
    level: Math.min(9, p.level + 1),
    x: p.x + 115,
    y: p.y,
    homeX: p.x,
    homeY: p.y,
    hp,
    maxHp: hp,
    atk,
    def,
    spd: 90,
    radius: 14,
    stones: 25 + p.realm * 20,
    insight: 18 + p.realm * 10,
    hostile: true,
    facing: -1,
    cd: 0,
    windup: 0,
    windupMax: 0.45,
    stun: 0,
    vx: 0,
    vy: 0,
    wanderT: 0,
    anim: 0,
    hurt: 0
  };
  state.entities.push(rival);
  return rival;
}

export function spawnRedNightRaid() {
  const p = state.player;
  // Clear previous raiders if any
  state.entities = state.entities.filter(e => !e.isRedNight);
  state.redNightActive = true;
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  const baseLv = Math.max(2, Math.min(pLv + 2, 18));
  const raiders = [
    { name: 'Kızıl Ocak Akıncısı', a: 0.4, r: 220, lvOff: 0, isCmd: false },
    { name: 'Kızıl Ocak Akıncısı', a: 2.3, r: 235, lvOff: 0, isCmd: false },
    { name: 'Kızıl Ocak Akıncısı', a: 4.1, r: 230, lvOff: 1, isCmd: false },
    { name: '🔥 Kızıl Gece Komutanı', a: 5.5, r: 260, lvOff: 3, isCmd: true }
  ];
  for (let i = 0; i < raiders.length; i++) {
    const rd = raiders[i];
    const gLv = Math.max(1, baseLv + rd.lvOff);
    const realm = Math.floor((gLv - 1) / 36);
    const rem = (gLv - 1) % 36;
    const tier = Math.floor(rem / 9);
    const level = (rem % 9) + 1;
    const hp = organicHpForLevel(gLv, rd.isCmd ? 1.55 : 0.95);
    const atk = organicAtkForLevel(gLv, rd.isCmd ? 1.15 : 0.85);
    const def = organicDefForLevel(gLv, rd.isCmd ? 1.1 : 0.85);
    const rx = p.x + Math.cos(rd.a) * rd.r;
    const ry = p.y + Math.sin(rd.a) * rd.r;
    state.entities.push({
      id: 'rednight_' + i + '_' + Date.now().toString(36),
      kind: 'clan',
      role: 'raider',
      isRedNight: true,
      isRival: rd.isCmd,
      clan: 'crimson_clan',
      factionName: 'Kızıl Ocak Mezhebi',
      color: rd.isCmd ? '#ff3b3b' : '#ff6b52',
      name: rd.name,
      realm,
      tier,
      level,
      x: rx,
      y: ry,
      homeX: p.x,
      homeY: p.y,
      hp,
      maxHp: hp,
      atk,
      def,
      spd: rd.isCmd ? 92 : 84,
      radius: rd.isCmd ? 16 : 13,
      stones: rd.isCmd ? 55 : 22,
      herbs: rd.isCmd ? 2 : 1,
      insight: rd.isCmd ? 28 : 12,
      hostile: true,
      facing: rx > p.x ? -1 : 1,
      cd: 0.4,
      windup: 0,
      windupMax: 0.45,
      stun: 0,
      vx: 0,
      vy: 0,
      wanderT: 0,
      anim: 0,
      hurt: 0
    });
  }
  return raiders.length;
}

export function spawnClanDefensePillars() {
  const cb = meta.clanBuildings || { alchemy: 1, tech: 1, defense: 1 };
  const dLv = cb.defense || 1;
  state.pillars = state.pillars.filter(p => p.clan !== 'shadow_willow');
  if (dLv >= 2) {
    state.pillars.push(
      { id: 'p_shadow_1', clan: 'shadow_willow', name: `Yeşim Koruma Sütunu Sv.${dLv}`, x: START_X - 125, y: START_Y + 20, hp: 500 * dLv, maxHp: 500 * dLv, cd: 0, range: 230, atk: 22 * dLv, color: '#56e3c2' },
      { id: 'p_shadow_2', clan: 'shadow_willow', name: `Yeşim Koruma Sütunu Sv.${dLv}`, x: START_X + 125, y: START_Y + 20, hp: 500 * dLv, maxHp: 500 * dLv, cd: 0.6, range: 230, atk: 22 * dLv, color: '#56e3c2' }
    );
  }
}

export function startRuinChallenge(ruin) {
  if (!ruin) return 0;
  state.entities = state.entities.filter(e => !e.isRuinGuard);
  state.activeRuinId = ruin.id;
  const baseLv = Math.max(1, ruin.minLv || 2);
  const guards = [
    { name: 'Kadim Mezar Muhafızı', a: 0.5, r: 120, lvOff: 0, isBoss: false },
    { name: 'Kadim Mezar Muhafızı', a: 2.6, r: 125, lvOff: 0, isBoss: false },
    { name: 'Kadim Ruh Şövalyesi', a: 4.5, r: 130, lvOff: 1, isBoss: false },
    { name: `☠️ ${ruin.name.split(' ')[0]} Bekçisi`, a: 5.8, r: 150, lvOff: 3, isBoss: true }
  ];
  for (let i = 0; i < guards.length; i++) {
    const g = guards[i];
    const gLv = Math.max(1, baseLv + g.lvOff);
    const realm = Math.floor((gLv - 1) / 36);
    const rem = (gLv - 1) % 36;
    const tier = Math.floor(rem / 9);
    const level = (rem % 9) + 1;
    const hp = organicHpForLevel(gLv, g.isBoss ? 1.7 : 1.0);
    const atk = organicAtkForLevel(gLv, g.isBoss ? 1.2 : 0.9);
    const def = organicDefForLevel(gLv, g.isBoss ? 1.15 : 0.9);
    const gx = ruin.x + Math.cos(g.a) * g.r;
    const gy = ruin.y + Math.sin(g.a) * g.r;
    state.entities.push({
      id: 'ruin_g_' + i + '_' + Date.now().toString(36),
      kind: 'clan',
      role: 'ruin_guard',
      isRuinGuard: true,
      ruinId: ruin.id,
      clan: 'ancient_ruin',
      factionName: ruin.name,
      color: g.isBoss ? '#ffe27a' : ruin.color,
      name: g.name,
      realm,
      tier,
      level,
      x: gx,
      y: gy,
      homeX: ruin.x,
      homeY: ruin.y,
      hp,
      maxHp: hp,
      atk,
      def,
      spd: g.isBoss ? 88 : 80,
      radius: g.isBoss ? 16 : 13,
      stones: Math.round(ruin.stones * (g.isBoss ? 0.35 : 0.12)),
      herbs: g.isBoss ? 2 : 1,
      insight: Math.round(ruin.insight * (g.isBoss ? 0.35 : 0.12)),
      hostile: true,
      facing: -1,
      cd: 0.4,
      windup: 0,
      windupMax: 0.45,
      stun: 0,
      vx: 0,
      vy: 0,
      wanderT: 0,
      anim: 0,
      hurt: 0
    });
  }
  return guards.length;
}

export function spawnTrainingDummy(x, y) {
  // Remove any previous dummy so the courtyard stays clean
  state.entities = state.entities.filter(e => e.kind !== 'dummy');
  const dummy = {
    id: 'dummy_' + Date.now().toString(36),
    kind: 'dummy',
    name: '🎯 DPS Mankeni',
    color: '#ffe27a',
    realm: state.player.realm,
    tier: state.player.tier,
    level: state.player.level,
    x,
    y,
    homeX: x,
    homeY: y,
    hp: 9999999,
    maxHp: 9999999,
    atk: 0,
    def: 12,
    spd: 0,
    radius: 16,
    stones: 0,
    insight: 0,
    hostile: false,
    facing: 1,
    cd: 0,
    windup: 0,
    stun: 0,
    vx: 0,
    vy: 0,
    wanderT: 0,
    anim: 0,
    hurt: 0,
    dummyTotal: 0,
    dummyLast: 0,
    dummyHits: []
  };
  state.entities.push(dummy);
  return dummy;
}

export function getZoneName(x, y) {
  if (Math.hypot(x - START_X, y - START_Y) < 260) return 'Gölge Söğüt Konağı';
  for (const s of state.settlements || []) {
    if (Math.hypot(x - s.x, y - s.y) < 340) return s.name;
  }
  for (const f of state.factions || []) {
    if (Math.hypot(x - f.x, y - f.y) < 340) return f.name;
  }
  const cont = getContinentAt(x, y);
  if (cont) return cont.name;
  if (Math.hypot(x, y) > ICE_WALL_INNER) return 'Buz Duvarı Ötesi';
  return 'Büyük Deniz';
}

// Teleport player to any of the 6 continents on the single 100x UN Flat-Earth disc
export function teleportToContinent(continentId, onAfter = null) {
  const cont = state.continents.find(c => c.id === continentId) || state.continents[1] || state.continents[0];
  if (!cont) return;
  const tx = cont.id === 'jade_valley' ? START_X : cont.x;
  const ty = cont.id === 'jade_valley' ? START_Y : cont.y;
  state.player.x = tx;
  state.player.y = ty;
  state.player.z = 0;
  state.player.vz = 0;
  state.camera.x = tx;
  state.camera.y = ty;
  state.spectator.x = tx;
  state.spectator.y = ty;
  if (onAfter) onAfter();
}

// Backwards-compatible alias
export function switchWorld(idx, onAfter = null) {
  const cont = state.continents[idx] || state.continents[1];
  if (cont) teleportToContinent(cont.id, onAfter);
  else if (onAfter) onAfter();
}

export function resetLife(keepMeta = true, onAfterReset = null) {
  if (!keepMeta) {
    clearSavedMeta();
  }
  if (state.pendingRegress) { resetSocialMemory(); resetLifeProgress(); }
  state.currentWorldId = 0;
  state.calendar = { year: 1, seasonIdx: 0, day: 1, dayProg: 0, paused: false, speed: 1 };
  state.chronicle = [];
  state.lootDrops = [];
  state.rifts = [];
  state.iceCracks = [];
  state.invasionShips = [];
  state.populatedSettlements = {};
  state.invasionTimer = 45;
  state.techCds = {};
  state.spectator.active = false;
  state.worldTime = 0.42;

  buildWorldDecor();
  state.player = {
    x: START_X,
    y: START_Y,
    z: 0,
    vz: 0,
    facing: 1,
    dirX: 1,
    dirY: 0,
    realm: 0,
    tier: 0,
    level: 1,
    qi: 0,
    maxQi: maxQiFor(0, 0, 1),
    hp: maxHpFor(0, 0, 1),
    maxHp: maxHpFor(0, 0, 1),
    mp: maxMpFor(0, 0, 1),
    maxMp: maxMpFor(0, 0, 1),
    parryTimer: 0,
    parryCd: 0,
    comboCount: 0,
    comboDecay: 0,
    comboRank: '',
    comboHint: '',
    lastTechId: null,
    lastTechTime: 0,
    toxicity: 0,
    age: 16,
    maxAge: data.realms[0].lifespan + meta.perks.long_life * 15,
    stones: 15,
    swordIntent: meta.perks.sword_memory,
    inv: { herb: 2, qi_pill: 1, foundation_elixir: 0, longevity_pill: 0, sword_manual: 0 },
    meditating: false,
    atkCd: 0,
    atkAnim: 0,
    comboStep: 0,
    comboTimer: 0,
    charging: false,
    chargeTime: 0,
    dashCd: 0,
    dashTimer: 0,
    dashVx: 0,
    dashVy: 0,
    invulnTimer: 0,
    counterReady: false,
    slamming: false,
    hurtTimer: 0,
    lifeBeasts: 0,
    lifeMaxRealm: 0,
    lifeEarnedInsight: 0,
    lifeYears: 0,
    stepPhase: 0
  };
  resetWorldEntities();
  state.camera.x = state.player.x;
  state.camera.y = state.player.y;
  state.pendingRegress = false;
  if (onAfterReset) onAfterReset();
}

export function spawnConquestBattle(fac) {
  if (!fac) return;
  const p = state.player;
  // Clear any existing conquest units first
  state.entities = state.entities.filter(e => !e.conquestFactionId);
  state.activeConquestId = fac.id;
  const pLv = getGlobalLevel(p.realm, p.tier, p.level);
  const cmdLv = Math.max(pLv + 2, fac.type === 'sect' ? 8 : 5);
  const cmdRealm = Math.min(data.realms.length - 1, Math.floor((cmdLv - 1) / 36));
  const cmdTier = Math.floor(((cmdLv - 1) % 36) / 9);
  const cmdLevel = ((cmdLv - 1) % 9) + 1;
  const cmdHp = Math.round(organicHpForLevel(cmdLv) * 1.9);
  const cmdAtk = Math.round(organicAtkForLevel(cmdLv) * 1.15);
  const cmdDef = Math.round(organicDefForLevel(cmdLv) * 1.1);
  // Spawn Commander + 2 Guards near player
  state.entities.push({
    id: 'conq_cmd_' + Math.random().toString(36).slice(2),
    kind: fac.type === 'sect' ? 'clan' : 'soldier',
    role: 'commander',
    name: `⚔️ ${fac.name} Komutanı`,
    clan: fac.id,
    conquestFactionId: fac.id,
    color: fac.color || '#ff6b6b',
    realm: cmdRealm,
    tier: cmdTier,
    level: cmdLevel,
    x: p.x + 150,
    y: p.y - 25,
    homeX: p.x + 150,
    homeY: p.y - 25,
    hp: cmdHp,
    maxHp: cmdHp,
    atk: cmdAtk,
    def: cmdDef,
    spd: 86,
    radius: 17,
    stones: 45,
    insight: 25,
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
    const gLv = Math.max(1, cmdLv - 2);
    const gHp = Math.round(organicHpForLevel(gLv) * 1.1);
    state.entities.push({
      id: 'conq_grd_' + i + '_' + Math.random().toString(36).slice(2),
      kind: fac.type === 'sect' ? 'clan' : 'soldier',
      role: 'guard',
      name: `${fac.name} Muhafızı`,
      clan: fac.id,
      conquestFactionId: fac.id,
      color: fac.color || '#ff8a75',
      realm: Math.min(data.realms.length - 1, Math.floor((gLv - 1) / 36)),
      tier: Math.floor(((gLv - 1) % 36) / 9),
      level: ((gLv - 1) % 9) + 1,
      x: p.x + 125 + i * 32,
      y: p.y + (i === 0 ? -70 : 65),
      homeX: p.x + 125,
      homeY: p.y,
      hp: gHp,
      maxHp: gHp,
      atk: Math.round(organicAtkForLevel(gLv) * 0.95),
      def: organicDefForLevel(gLv),
      spd: 78,
      radius: 13,
      stones: 15,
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
