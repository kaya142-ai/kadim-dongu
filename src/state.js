// 100x Huge Single Polar Azimuthal Equidistant (UN-Map) Flat-Earth World (centered at North Pole 0, 0)
export const WORLD_RADIUS = 18500;
export const ICE_WALL_INNER = 16000;
export const ICE_WALL_OUTER = 19200; // 3.2x thicker colossal glacial barrier!
export const BARRIER_RADIUS = 25200; // Expanded Outer Wasteland beyond cannon range for Invader HQs & Refugee Camps!
export const VOID_LIMIT_R = 27200;
export const TILE = 48;

// Player starting home: Gölge Söğüt Konağı on Yeşim Vadi Continent
export const START_X = -6800;
export const START_Y = 3200;

// Compatibility aliases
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
    techMastery: { qi_slash: 25 },
    pastTechs: {},
    learning: null,
    unlockedTechs: ['qi_slash'],
    techLevels: { qi_slash: 1 },
    equippedSlots: ['qi_slash', null, null],
    customTechs: [],
    unlockedWeapons: ['iron_sword'],
    equippedWeapon: 'iron_sword',
    weaponForge: {},
    sect: { id: 'shadow_willow', name: 'Gölge Söğüt Klanı', rank: 0, contrib: 0 },
    storyClaimed: [],
    sectMissionsDone: 0,
    bossesSlain: 0,
    redNightCleared: false,
    npcAffinity: { lin_feng: 25, lin_mei: 20, aunt_su: 20, bro_chen: 15 },
    activeNpcQuest: null,
    unlockedPets: ['jade_fox'],
    activePet: 'jade_fox',
    unlockedMounts: ['wild_horse'],
    activeMount: 'wild_horse',
    mounted: false,
    clanBuildings: { alchemy: 1, tech: 1, defense: 1 },
    clearedRuins: [],
    conqueredFactions: [],
    alliedFactions: [],
    customSect: false,
    lastSermonDay: -99,
    disciples: [
      { id: 'disc_starter_arda', name: 'Arda', age: 16, grade: 'Sıradan Kök', color: '#7ef5aa', qiMult: 1.0, trait: 'Sadık', level: 2, xp: 0, role: 'guard', apprentice: false, loyalty: 80 }
    ],
    destroyedFactions: [],
    dynamicFactions: [],
    discoveredSettlements: ['home_clan', 'sogutlu_village', 'altinbasak_city'],
    legendaryVillages: [],
    conspiracyClues: [],
    fatePoints: 0
  };
}

export const CONSPIRACY_CLUES = [
  { id: 'c1', title: '1. Solan Yedi Diyar', text: 'Buz Duvarı’nın ötesindeki yedi dış diyar birer birer ruhsal enerjisini yitirip çöküyor. Mülteciler sadece hayatta kalmak için duvarı aşmaya çalışıyor.' },
  { id: 'c2', title: '2. Canlı Buz Mührü', text: 'Buz Duvarı sıradan bir buz dağı değil: açılan her ufak çatlağı dakikalar içinde kendi kendine onaran kadim, canlı bir karantina mührü.' },
  { id: 'c3', title: '3. Gök Gemilerinin Gerçek Amacı', text: 'Yıldızlı gökten inen gemiler dışarıdan gelen basit korsanlar değil — duvarı aşan kaçakları takip edip toplayan "Gök Gözcüleri".' },
  { id: 'c4', title: '4. Bu Diyar Neden Hâlâ Canlı?', text: 'Dış dünyalar kururken yalnızca bizim 100× düz dünyamızın ruhsal damarları hâlâ akıyor. Birileri burayı bilinçli olarak "hasat bahçesi" gibi koruyor olabilir.' },
  { id: 'c5', title: '5. Kadim Döngünün Sırrı', text: 'Regresyon (zamanın geri sarılması) yalnızca senin yeteneğin değil; dış dünyalardan kaçan yaşlılar, duvarın dışındaki yıkımın da bir döngü olduğunu söylüyor.' }
];

export const PET_DEFS = [
  { id: 'jade_fox', name: 'Yeşim Tilki', ico: '🦊', color: '#56e3c2', cost: 0, qiBonus: 0.15, atkBonus: 0.04, defBonus: 0, desc: '+%15 Qi hızı · Düşmanlara yeşim kıvılcımı atar.' },
  { id: 'sky_serpent', name: 'Gök Yılanı', ico: '🐍', color: '#7ef9ff', cost: 80, qiBonus: 0.05, atkBonus: 0.14, defBonus: 0, desc: '+%14 Saldırı · Düşmanlara zehirli yıldırım tükürür.' },
  { id: 'iron_tortoise', name: 'Demir Kaplumbağa', ico: '🐢', color: '#9eb5aa', cost: 150, qiBonus: 0.05, atkBonus: 0.05, defBonus: 0.25, desc: '+%25 Savunma · Seni korur ve darbe emer.' },
  { id: 'flame_tiger', name: 'Alev Kaplanı', ico: '🔥', color: '#ff7847', cost: 350, qiBonus: 0.08, atkBonus: 0.24, defBonus: 0.08, desc: '+%24 Saldırı · Alev pençesiyle ağır hasar verir.' },
  { id: 'wind_phoenix', name: 'Gök Ankası', ico: '🦅', color: '#ffe27a', cost: 800, qiBonus: 0.25, atkBonus: 0.20, defBonus: 0.12, desc: '+%25 Qi & Şifa · Ateş dalgası atar, canını yeniler!' }
];

export const MOUNT_DEFS = [
  { id: 'wild_horse', name: 'Yeleli Kır At', ico: '🐎', color: '#c48f5a', cost: 0, spdMult: 1.45, waterFly: false, nightVision: 1.0, desc: '+%45 Hız · Gölge Söğüt Klanı başlangıç bineği.' },
  { id: 'jade_deer', name: 'Yeşim Ruh Geyiği', ico: '🦌', color: '#56e3c2', cost: 120, spdMult: 1.65, waterFly: true, nightVision: 1.1, desc: '+%65 Hız · Nehir ve sularda yavaşlamaz.' },
  { id: 'shadow_wolf', name: 'Gölge Kurt', ico: '🐺', color: '#9f8cff', cost: 280, spdMult: 1.80, waterFly: false, nightVision: 1.45, desc: '+%80 Hız · Gece görüş/meşale alanını +%45 büyütür.' },
  { id: 'flying_sword_m', name: 'Uçan Kadim Kılıç', ico: '🗡️', color: '#7ef9ff', cost: 600, spdMult: 1.95, waterFly: true, nightVision: 1.2, desc: '+%95 Hız · Suların ve engellerin üstünde uçar!' },
  { id: 'cloud_dragon', name: 'Altın Bulut Ejderhası', ico: '🐉', color: '#f6c445', cost: 1500, spdMult: 2.20, waterFly: true, nightVision: 1.5, desc: '+%120 Hız · Efsanevi uçuş ve altın aura izi!' }
];

export function getActivePet() {
  if (!meta.activePet) return null;
  return PET_DEFS.find(x => x.id === meta.activePet) || null;
}

export function getActiveMount() {
  if (!meta.mounted || !meta.activeMount) return null;
  return MOUNT_DEFS.find(x => x.id === meta.activeMount) || null;
}

export function getAffinityRank(val = 0) {
  if (val >= 80) return { label: 'Kan Kardeşi', color: '#ffe27a' };
  if (val >= 60) return { label: 'Can Yoldaşı', color: '#56e3c2' };
  if (val >= 40) return { label: 'Dost', color: '#7ef9c6' };
  if (val >= 20) return { label: 'Tanıdık', color: '#9ed9f2' };
  return { label: 'Yabancı', color: '#9eb5aa' };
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
  pillarsEnabled: true,
  freeTeleport: false
};

export const state = {
  currentWorldId: 0,
  targetId: null,
  manualTargetId: null,
  activeNpcId: null,
  redNightActive: false,
  tribulation: null,
  yellowMarketSeed: 1,
  yellowLastDay: 1,
  player: {},
  pet: { x: START_X - 28, y: START_Y + 16, facing: 1, cd: 0, healCd: 0, anim: 0 },
  entities: [],
  resources: [],
  particles: [],
  slashes: [],
  lightnings: [],
  projectiles: [],
  enemyProjectiles: [],
  bossZones: [],
  fissures: [],
  seaSplits: [],
  pillars: [],
  sunkenTreasures: [],
  lootDrops: [],  // Physical ground loot drops (weapons, pills, herbs, spirit stones)
  rifts: [],      // Legacy markers
  iceCracks: [],  // Self-healing cracks in the Ice Wall where outer-world refugees crawl through
  invasionShips: [], // Visible flying star-ships descending from the starry sky (never crossing Ice Wall)
  populatedSettlements: {}, // Settlement IDs whose physical citizens are currently active on map
  invasionTimer: 45,
  floatingTexts: [],
  afterimages: [],
  logs: [],
  decor: [],
  ponds: [],
  continents: [], // 6 huge continents on the single 100x UN flat-earth disc
  bridges: [],    // Sea routes & spirit bridges connecting continents
  rivers: [],     // Winding rivers from mountains to sea
  mountains: [],  // Mountain ranges across continents
  settlements: [], // Villages, clan halls, kingdom capitals, sect peaks
  buildings: [],   // Interactive Clan Hall buildings (Alchemy Furnace, Tech Pavilion, Clan Board)
  ruins: [],       // 6 Ancient Cultivator Ruins / Dungeons across continents
  wallCannons: [], // Scarce Ancient Spirit Cannons mounted along the Ice Wall (mostly broken, repairable!)
  cannonShots: [], // Active Ancient Spirit Cannon plasma bolts targeting outer-space ships & Void Demons
  outerBases: [],  // Outer-rim Invader HQs, Void Demon Citadels & Refugee Camps strictly beyond cannon range!
  formations: [],  // Protective Xianxia Formations (Shield Domes, Lightning Pillars, Flame Rings, Frost Wards, Healing Arrays)
  commTowers: [],  // Regional Spiritual Relay Towers powering the Yeşim İletişim Ağı (destructible -> regional blackout!)
  spiritNetFeed: [], // Live Spirit Communicator news, invasion warnings & regional market ticker
  villageWorks: [], // Physical village production plots (farms, livestock pens, mines, weaving/tailor workshops, smithies)
  social: null,    // Novel storyline flags, Karma/Bounty/Murder, Relationships, Marriage/Dao Partner, Blood Feuds
  pendingStoryEvent: null,
  waypoint: null,  // Active world navigation waypoint { x, y, name, color } (replaces cheat teleports!)
  activeRuinId: null,
  weather: 'auto', // 'auto' | 'clear' | 'rain' | 'snow' | 'mist'
  factions: [],   // Mortal kingdoms + Sects + Player's home clan + dynamic NPC sects
  parties: [],    // Living roaming map parties (hunters, expeditions, envoys, caravans, patrols, bandits)
  survivors: [],  // Migrating refugees / exiles from destroyed factions
  squadOrder: 'follow', // 'follow' | 'charge' | 'hold' | 'retreat'
  holdPos: null,
  chronicle: [],  // Bannerlord-style world history events
  stars: [],
  techCds: {},
  calendar: { year: 1, seasonIdx: 0, day: 1, dayProg: 0, paused: false, speed: 1 },
  spectator: { active: false, zoom: 0.04, x: START_X, y: START_Y, returnWorldId: null, returnX: START_X, returnY: START_Y },
  camera: { x: START_X, y: START_Y, shake: 0, flash: 0, flashColor: '#fff' },
  worldTime: 0.42, // Starts in daylight over Yeşim Vadi!
  hitstop: 0,
  slowMo: 0,
  regressAnim: 0,
  gameTime: 0,
  fps: 60,
  bannerTimer: 0,
  spawnTimer: 0,
  localSpawnTimer: 0,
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

// Stage-scaled shop price: keeps the economy meaningful in every realm
export function priceFor(base, realm = 0) {
  return Math.max(1, Math.round(base * (1 + realm * 1.4) * Math.pow(1.35, Math.max(0, realm - 2))));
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
    if (saved.techMastery && typeof saved.techMastery === 'object') meta.techMastery = saved.techMastery;
    if (saved.pastTechs && typeof saved.pastTechs === 'object') meta.pastTechs = saved.pastTechs;
    if (saved.learning && typeof saved.learning === 'object') meta.learning = saved.learning;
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
    if (typeof saved.bossesSlain === 'number') meta.bossesSlain = saved.bossesSlain;
    if (typeof saved.redNightCleared === 'boolean') meta.redNightCleared = saved.redNightCleared;
    if (saved.npcAffinity && typeof saved.npcAffinity === 'object') meta.npcAffinity = { ...meta.npcAffinity, ...saved.npcAffinity };
    if (saved.activeNpcQuest && typeof saved.activeNpcQuest === 'object') meta.activeNpcQuest = saved.activeNpcQuest;
    if (Array.isArray(saved.unlockedPets) && saved.unlockedPets.length) meta.unlockedPets = saved.unlockedPets;
    if (saved.activePet !== undefined) meta.activePet = saved.activePet;
    if (Array.isArray(saved.unlockedMounts) && saved.unlockedMounts.length) meta.unlockedMounts = saved.unlockedMounts;
    if (typeof saved.activeMount === 'string') meta.activeMount = saved.activeMount;
    if (typeof saved.mounted === 'boolean') meta.mounted = saved.mounted;
    if (saved.clanBuildings && typeof saved.clanBuildings === 'object') meta.clanBuildings = { alchemy: 1, tech: 1, defense: 1, ...saved.clanBuildings };
    if (Array.isArray(saved.clearedRuins)) meta.clearedRuins = saved.clearedRuins;
    if (Array.isArray(saved.conqueredFactions)) meta.conqueredFactions = saved.conqueredFactions;
    if (Array.isArray(saved.alliedFactions)) meta.alliedFactions = saved.alliedFactions;
    if (typeof saved.customSect === 'boolean') meta.customSect = saved.customSect;
    if (typeof saved.lastSermonDay === 'number') meta.lastSermonDay = saved.lastSermonDay;
    if (Array.isArray(saved.disciples)) meta.disciples = saved.disciples;
    if (Array.isArray(saved.destroyedFactions)) meta.destroyedFactions = saved.destroyedFactions;
    if (Array.isArray(saved.dynamicFactions)) meta.dynamicFactions = saved.dynamicFactions;
    if (Array.isArray(saved.discoveredSettlements)) meta.discoveredSettlements = saved.discoveredSettlements;
    if (Array.isArray(saved.legendaryVillages)) meta.legendaryVillages = saved.legendaryVillages;
    if (Array.isArray(saved.conspiracyClues)) meta.conspiracyClues = saved.conspiracyClues;
    if (typeof saved.fatePoints === 'number') meta.fatePoints = saved.fatePoints;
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
      techMastery: meta.techMastery,
      pastTechs: meta.pastTechs,
      learning: meta.learning,
      unlockedTechs: meta.unlockedTechs,
      techLevels: meta.techLevels,
      equippedSlots: meta.equippedSlots,
      customTechs: meta.customTechs,
      unlockedWeapons: meta.unlockedWeapons,
      equippedWeapon: meta.equippedWeapon,
      weaponForge: meta.weaponForge,
      sect: meta.sect,
      storyClaimed: meta.storyClaimed,
      sectMissionsDone: meta.sectMissionsDone,
      bossesSlain: meta.bossesSlain,
      redNightCleared: meta.redNightCleared,
      npcAffinity: meta.npcAffinity,
      activeNpcQuest: meta.activeNpcQuest,
      unlockedPets: meta.unlockedPets,
      activePet: meta.activePet,
      unlockedMounts: meta.unlockedMounts,
      activeMount: meta.activeMount,
      mounted: meta.mounted,
      clanBuildings: meta.clanBuildings,
      clearedRuins: meta.clearedRuins,
      conqueredFactions: meta.conqueredFactions,
      alliedFactions: meta.alliedFactions,
      customSect: meta.customSect,
      lastSermonDay: meta.lastSermonDay,
      disciples: meta.disciples,
      destroyedFactions: meta.destroyedFactions,
      dynamicFactions: meta.dynamicFactions,
      discoveredSettlements: meta.discoveredSettlements,
      legendaryVillages: meta.legendaryVillages,
      conspiracyClues: meta.conspiracyClues,
      fatePoints: meta.fatePoints
    }));
  } catch (_) {}
}

const RUN_STORAGE_KEY = 'kadim_dongu_run_v1';

export function saveRun() {
  saveMeta();
  try {
    const p = state.player || {};
    const payload = {
      savedAt: Date.now(),
      currentWorldId: state.currentWorldId || 0,
      calendar: {
        year: state.calendar.year || 1,
        seasonIdx: state.calendar.seasonIdx || 0,
        day: state.calendar.day || 1,
        speed: state.calendar.speed || 1
      },
      player: {
        realm: p.realm || 0,
        tier: p.tier || 0,
        level: p.level || 1,
        qi: p.qi || 0,
        hp: p.hp || 80,
        age: p.age || 16,
        maxAge: p.maxAge || 70,
        stones: p.stones || 0,
        swordIntent: p.swordIntent || 0,
        inv: p.inv || { herb: 2, qi_pill: 1, foundation_elixir: 0, longevity_pill: 0, sword_manual: 0 },
        lifeBeasts: p.lifeBeasts || 0,
        lifeMaxRealm: p.lifeMaxRealm || 0,
        lifeEarnedInsight: p.lifeEarnedInsight || 0,
        lifeYears: p.lifeYears || 0
      },
      wallCannons: (state.wallCannons || []).map(c => ({ id: c.id, status: c.status, level: c.level, kills: c.kills || 0 })),
      outerBases: (state.outerBases || []).map(b => ({ id: b.id, destroyed: !!b.destroyed, hp: b.hp, readiness: b.readiness, survivors: b.survivors || 0, raidsLaunched: b.raidsLaunched || 0 })),
      formations: (state.formations || []).filter(f => !f.portable).map(f => ({ id: f.id, settlementId: f.settlementId, type: f.type, level: f.level, enabled: f.enabled, shieldHp: Math.round(f.shieldHp || 0), kills: f.kills || 0, blocks: f.blocks || 0 })),
      commTowers: (state.commTowers || []).map(t => ({ id: t.id, status: t.status, hp: Math.round(t.hp || 0) })),
      social: state.social || null
    };
    window.localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (_) {
    return false;
  }
}

export function getSaveInfo() {
  try {
    const raw = window.localStorage.getItem(RUN_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

export function applyLoadedRun(saved) {
  if (!saved || !saved.player) return false;
  const p = state.player;
  const sp = saved.player;
  p.realm = Math.max(0, Math.min(data.realms.length - 1, Number(sp.realm) || 0));
  p.tier = Math.max(0, Math.min(3, Number(sp.tier) || 0));
  p.level = Math.max(1, Math.min(9, Number(sp.level) || 1));
  p.maxHp = maxHpFor(p.realm, p.tier, p.level);
  p.maxMp = maxMpFor(p.realm, p.tier, p.level);
  p.mp = p.maxMp;
  p.maxQi = maxQiFor(p.realm, p.tier, p.level);
  p.hp = Math.max(1, Math.min(p.maxHp, Number(sp.hp) || p.maxHp));
  p.qi = Math.max(0, Math.min(p.maxQi * 1.2, Number(sp.qi) || 0));
  p.age = Math.max(16, Number(sp.age) || 16);
  p.maxAge = Math.max(60, Number(sp.maxAge) || (data.realms[p.realm].lifespan + meta.perks.long_life * 15));
  p.stones = Math.max(0, Number(sp.stones) || 0);
  p.swordIntent = Math.max(0, Number(sp.swordIntent) || 0);
  if (sp.inv && typeof sp.inv === 'object') {
    p.inv = { herb: 0, qi_pill: 0, foundation_elixir: 0, longevity_pill: 0, sword_manual: 0, ...sp.inv };
  }
  p.lifeBeasts = Math.max(0, Number(sp.lifeBeasts) || 0);
  p.lifeMaxRealm = Math.max(p.realm, Number(sp.lifeMaxRealm) || p.realm);
  p.lifeEarnedInsight = Math.max(0, Number(sp.lifeEarnedInsight) || 0);
  p.lifeYears = Math.max(0, Number(sp.lifeYears) || 0);
  if (saved.calendar) {
    state.calendar.year = Math.max(1, Number(saved.calendar.year) || 1);
    state.calendar.seasonIdx = Math.max(0, Math.min(3, Number(saved.calendar.seasonIdx) || 0));
    state.calendar.day = Math.max(1, Math.min(25, Number(saved.calendar.day) || 1));
    state.calendar.speed = Math.max(1, Math.min(10, Number(saved.calendar.speed) || 1));
  }
  if (Array.isArray(saved.wallCannons) && Array.isArray(state.wallCannons)) {
    for (const sc of saved.wallCannons) {
      const target = state.wallCannons.find(c => c.id === sc.id);
      if (target) {
        target.status = sc.status === 'active' ? 'active' : 'broken';
        target.level = Math.max(0, Math.min(3, Number(sc.level) || 0));
        target.kills = Math.max(0, Number(sc.kills) || 0);
      }
    }
  }
  if (Array.isArray(saved.outerBases) && Array.isArray(state.outerBases)) {
    for (const sb of saved.outerBases) {
      const target = state.outerBases.find(b => b.id === sb.id);
      if (target) {
        target.destroyed = !!sb.destroyed;
        target.hp = Math.max(0, Math.min(target.maxHp, Number(sb.hp) || target.maxHp));
        target.readiness = Math.max(0, Math.min(100, Number(sb.readiness) || 20));
        target.survivors = Math.max(0, Number(sb.survivors) || 0);
        target.raidsLaunched = Math.max(0, Number(sb.raidsLaunched) || 0);
      }
    }
  }
  if (Array.isArray(saved.formations) && Array.isArray(state.formations)) {
    for (const sf of saved.formations) {
      const target = state.formations.find(f => f.id === sf.id);
      if (target) {
        target.level = Math.max(1, Math.min(3, Number(sf.level) || 1));
        target.enabled = sf.enabled !== false;
        if (target.maxShieldHp > 0) target.shieldHp = Math.max(0, Math.min(target.maxShieldHp, Number(sf.shieldHp) || target.maxShieldHp));
        target.kills = Math.max(0, Number(sf.kills) || 0);
        target.blocks = Math.max(0, Number(sf.blocks) || 0);
      }
    }
  }
  if (Array.isArray(saved.commTowers) && Array.isArray(state.commTowers)) {
    for (const st of saved.commTowers) {
      const target = state.commTowers.find(t => t.id === st.id);
      if (target) {
        target.status = st.status === 'down' ? 'down' : 'online';
        target.hp = target.status === 'down' ? 0 : Math.max(1, Math.min(target.maxHp, Number(st.hp) || target.maxHp));
      }
    }
  }
  if (saved.social && typeof saved.social === 'object') {
    state.social = { ...(state.social || {}), ...saved.social };
  }
  state.currentWorldId = Math.max(0, Math.min((data.worlds.length || 1) - 1, Number(saved.currentWorldId) || 0));
  return true;
}

export function clearSavedRun() {
  try {
    window.localStorage.removeItem(RUN_STORAGE_KEY);
  } catch (_) {}
}

export function exportSaveCode() {
  saveRun();
  try {
    const bundle = {
      meta: JSON.parse(window.localStorage.getItem(META_STORAGE_KEY) || '{}'),
      run: JSON.parse(window.localStorage.getItem(RUN_STORAGE_KEY) || 'null')
    };
    return btoa(unescape(encodeURIComponent(JSON.stringify(bundle))));
  } catch (_) {
    return '';
  }
}

export function importSaveCode(code) {
  try {
    const jsonStr = decodeURIComponent(escape(atob((code || '').trim())));
    const bundle = JSON.parse(jsonStr);
    if (!bundle || typeof bundle !== 'object' || !bundle.meta) return false;
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(bundle.meta));
    if (bundle.run) window.localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(bundle.run));
    loadMeta();
    return true;
  } catch (_) {
    return false;
  }
}

export function resetLifeProgress() {
  // Geçmiş hayatın tekniklerini hafızaya al (daha çabuk öğrenilir), envanter & ekipman dahil her şeyi sıfırla
  meta.pastTechs = meta.pastTechs || {};
  for (const id of meta.unlockedTechs || []) {
    meta.pastTechs[id] = Math.max(meta.pastTechs[id] || 0, (meta.techLevels && meta.techLevels[id]) || 1);
  }
  const f = defaultMeta();
  meta.insight = 0;
  meta.perks = f.perks;
  meta.rootQuality = f.rootQuality;
  meta.unlockedTechs = f.unlockedTechs;
  meta.techLevels = f.techLevels;
  meta.techMastery = f.techMastery;
  meta.learning = null;
  meta.equippedSlots = f.equippedSlots;
  meta.unlockedWeapons = f.unlockedWeapons;
  meta.equippedWeapon = f.equippedWeapon;
  meta.weaponForge = {};
  meta.unlockedPets = f.unlockedPets;
  meta.activePet = f.activePet;
  meta.unlockedMounts = f.unlockedMounts;
  meta.activeMount = f.activeMount;
  meta.mounted = false;
  meta.storyClaimed = [];
  meta.bossesSlain = 0;
  meta.redNightCleared = false;
  meta.customTechs = meta.customTechs || [];
  saveMeta();
}

export function resetSocialMemory() {
  const f = defaultMeta();
  ['npcAffinity','activeNpcQuest','clanBuildings','clearedRuins','conqueredFactions','alliedFactions','destroyedFactions','dynamicFactions','discoveredSettlements','legendaryVillages','disciples','lastSermonDay','sectMissionsDone','sect','customSect'].forEach(k => { meta[k] = f[k]; });
  saveMeta();
}

export function clearSavedMeta() {
  const fresh = defaultMeta();
  Object.assign(meta, fresh);
  try {
    window.localStorage.removeItem(META_STORAGE_KEY);
    window.localStorage.removeItem(RUN_STORAGE_KEY);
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

// ==================== FAZ 6A: ORGANIC STAT CURVES (NO REALM SUPPRESSION) ====================
export function organicHpForLevel(gLv) {
  const lv = Math.max(1, Math.min(468, gLv || 1));
  // Smooth exponential-linear curve: Sv.1 = 100, Sv.10 = 495, Sv.37 = 2280
  return Math.round(100 * Math.pow(1.078, lv - 1) + 22 * (lv - 1));
}

export function organicAtkForLevel(gLv) {
  const lv = Math.max(1, Math.min(468, gLv || 1));
  // Smooth curve: Sv.1 = 10, Sv.10 = 47, Sv.37 = 165
  return Math.round(10 * Math.pow(1.062, lv - 1) + 2.2 * (lv - 1));
}

export function organicDefForLevel(gLv) {
  const lv = Math.max(1, Math.min(468, gLv || 1));
  // Physical & Spiritual Defense: Sv.1 = 8, Sv.10 = 44, Sv.37 = 163
  return Math.round(8 * Math.pow(1.060, lv - 1) + 2.5 * (lv - 1));
}

export function maxHpFor(realm, tier = 0, level = 1) {
  const gLv = getGlobalLevel(realm, tier, level);
  const perkMult = 1 + meta.perks.iron_foundation * 0.20;
  return Math.round(organicHpForLevel(gLv) * perkMult);
}

export function maxMpFor(realm, tier = 0, level = 1) {
  const gLv = getGlobalLevel(realm, tier, level);
  return Math.round(45 + 6 * (gLv - 1) + 12 * realm * realm);
}

export function defFor(realm, tier = 0, level = 1) {
  const gLv = getGlobalLevel(realm, tier, level);
  const pet = getActivePet();
  const petDef = pet ? (1 + (pet.defBonus || 0)) : 1;
  return Math.round(organicDefForLevel(gLv) * petDef);
}

export function maxQiFor(realm, tier = 0, level = 1) {
  // Faz 6A: Slower, meaningful cultivation progression (not instant!)
  const gLv = getGlobalLevel(realm, tier, level);
  const bottleneck = level === 9 ? 1.85 : 1.0;
  return Math.round((160 * Math.pow(1.14, gLv - 1) + 45 * (gLv - 1)) * bottleneck);
}

export function getSectRankData() {
  if (!meta.sect || !meta.sect.id) return { id: -1, name: 'Bağımsız', minContrib: 0, qiBonus: 0, atkBonus: 0 };
  const ranks = (data.story && data.story.sectRanks) || [];
  return ranks[Math.min(ranks.length - 1, meta.sect.rank || 0)] || { id: 0, name: 'Dış Mürit', qiBonus: 0.1, atkBonus: 0.05 };
}

export function atkFor() {
  const p = state.player;
  const gLv = getGlobalLevel(p.realm, p.tier, p.level);
  const rootEl = getRootElement();
  const wep = getEquippedWeapon();
  const forgeLv = (meta.weaponForge && meta.weaponForge[wep.id]) || 0;
  const sectRank = getSectRankData();
  const pet = getActivePet();
  const intentMult = 1 + p.swordIntent * 0.12 + meta.perks.sword_memory * 0.15 + (rootEl.atkBonus || 0) + (sectRank.atkBonus || 0) + (pet ? (pet.atkBonus || 0) : 0);
  const forgeMult = 1 + forgeLv * 0.12;
  return Math.round(organicAtkForLevel(gLv) * intentMult * (wep.atkMult || 1.0) * forgeMult);
}

export function qiRateMultiplier() {
  const rootEl = getRootElement();
  const rootQ = getRootQuality();
  const w = getCurrentWorld();
  const sectRank = getSectRankData();
  const pet = getActivePet();
  const cb = meta.clanBuildings || { alchemy: 1, tech: 1, defense: 1 };
  const alchBonus = Math.max(0, (cb.alchemy || 1) - 1) * 0.08;
  const rels = (state.social && state.social.relationships) ? Object.values(state.social.relationships) : [];
  const dualBonus = rels.some(r => r && r.status === 'married') ? 0.25 : rels.some(r => r && r.status === 'dao_partner') ? 0.15 : 0;
  const winterBonus = state.calendar.seasonIdx === 3 ? 1.15 : 1.0;
  return rootQ.qiMult * (1 + (rootEl.qiBonus || 0) + meta.perks.qi_root * 0.25 + (sectRank.qiBonus || 0) + (pet ? (pet.qiBonus || 0) : 0) + alchBonus + dualBonus) * (w.qiMult || 1) * winterBonus;
}
