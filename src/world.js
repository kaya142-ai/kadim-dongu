import {
  WORLD_RADIUS,
  ICE_WALL_INNER,
  data,
  meta,
  state,
  clearSavedMeta,
  getCurrentWorld,
  maxHpFor,
  maxQiFor
} from './state.js';

export function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Check if (x, y) is on one of the circular world's continents
export function isOnLand(x, y) {
  if (Math.hypot(x, y) > ICE_WALL_INNER - 24) return false;
  for (const c of state.continents) {
    const dx = (x - c.x) / c.rx;
    const dy = (y - c.y) / c.ry;
    if (dx * dx + dy * dy <= 1.0) return true;
  }
  return false;
}

export function isOverWater(x, y) {
  const dist = Math.hypot(x, y);
  if (dist > ICE_WALL_INNER) return false;
  if (!isOnLand(x, y)) return true; // Great Spirit Ocean between continents!
  for (const pond of state.ponds) {
    if (Math.hypot((x - pond.x) / pond.rx, (y - pond.y) / pond.ry) < 1.05) return true;
  }
  return false;
}

export function buildWorldDecor() {
  const w = getCurrentWorld();
  const wSeed = (w.id + 1) * 137;

  // 3 Distinct Continents arranged like a UN flat-earth projection inside the 360° Ice Wall:
  // Center Sanctuary Isle + West Mortal Kingdoms Continent + East Immortal Sects Continent + North Peak Continent
  state.continents = [
    { id: 'center', name: 'Merkez Sunak Adası',  x: 0,    y: 0,    rx: 340, ry: 290 },
    { id: 'west',   name: 'Batı Ölümlü Kıtası',  x: -780, y: 240,  rx: 640, ry: 560 },
    { id: 'east',   name: 'Doğu Tarikat Kıtası', x: 780,  y: -180, rx: 660, ry: 580 },
    { id: 'north',  name: 'Kuzey Ruhsal Kıta',   x: -120, y: -960, rx: 560, ry: 420 },
    { id: 'south',  name: 'Güney Hazine Kıtası', x: 260,  y: 940,  rx: 520, ry: 380 }
  ];

  state.ponds = [
    { x: -640, y: 120, rx: 95, ry: 65 },
    { x: 690,  y: -280, rx: 105, ry: 72 },
    { x: -80,  y: -920, rx: 88, ry: 60 }
  ];

  state.stars = [];
  for (let i = 0; i < 220; i++) {
    const a = seeded(i * 19 + wSeed) * Math.PI * 2;
    const dist = ICE_WALL_INNER + 160 + seeded(i * 37 + wSeed) * 1200;
    state.stars.push({
      x: Math.cos(a) * dist,
      y: Math.sin(a) * dist,
      s: seeded(i * 53 + wSeed) > 0.78 ? 5 : 3,
      p: seeded(i * 71 + wSeed) * Math.PI * 2,
      c: seeded(i * 89 + wSeed) > 0.8 ? '#9ef7ff' : seeded(i * 97 + wSeed) > 0.65 ? '#ffe79e' : '#dbe8ff'
    });
  }

  // World Decor (Trees, Bamboo, Lanterns, Merchant Stall)
  state.decor = [];
  for (let i = 0; i < 160; i++) {
    const a = seeded(i * 41 + wSeed) * Math.PI * 2;
    const r = 160 + seeded(i * 73 + wSeed) * (ICE_WALL_INNER - 240);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (!isOnLand(x, y)) continue;
    if (Math.hypot(x, y) < 130) continue;
    let inPond = false;
    for (const p of state.ponds) if (Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry) < 1.2) inPond = true;
    if (inPond) continue;
    state.decor.push({ type: i % 3 === 0 ? 'bamboo' : 'pine', x, y, phase: seeded(i * 13) * Math.PI * 2 });
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    state.decor.push({ type: 'lantern', x: Math.cos(a) * 98, y: Math.sin(a) * 98, phase: i });
  }
  state.decor.push({ type: 'stall', x: 0, y: 175, phase: 0 });
}

const BEAST_ORDER = ['fox', 'serpent', 'tortoise', 'tiger'];

// Zone-based difficulty: the farther from the sanctuary, the stronger the beasts.
// Starter beasts (realmOverride !== null) are always weak so new cultivators can fight back.
export function spawnBeast(type, x, y, realmOverride = null) {
  const d = data.beasts[type];
  if (!d) return;
  const w = getCurrentWorld();
  const wl = (w.minRealm || 0) * 36;
  const typeIdx = Math.max(0, BEAST_ORDER.indexOf(type));
  const f = Math.min(1, Math.hypot(x, y) / ICE_WALL_INNER);
  let g;
  if (realmOverride !== null) {
    g = wl + 1 + Math.floor(Math.random() * 3);
  } else {
    g = wl + 1 + typeIdx * 3 + Math.round(f * 42 * (0.55 + Math.random() * 0.45));
  }
  g = Math.max(1, Math.min(468, g));
  const baseR = Math.floor((g - 1) / 36);
  const tier = Math.floor(((g - 1) % 36) / 9);
  const level = ((g - 1) % 9) + 1;
  const rData = data.realms[baseR] || data.realms[0];
  const stage = 1 + tier * 0.24 + (level - 1) * 0.032;
  const hpRel = Math.sqrt(d.hp / 58);
  const atkRel = Math.sqrt(d.atk / 9);
  const hp = Math.max(40, Math.round(rData.hp * 0.75 * stage * hpRel));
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
    atk: Math.max(4, Math.round(rData.atk * 0.55 * atkRel * (0.9 + tier * 0.05))),
    spd: d.spd,
    radius: d.radius,
    stones: Math.round(d.stones * (1 + baseR * 1.2) * (w.qiMult || 1)),
    herbs: d.herbs,
    insight: Math.round(d.insight * (1 + baseR * 0.5)),
    facing: 1,
    cd: 0,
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
  const rData = data.realms[realm] || data.realms[0];
  const hp = Math.round(rData.hp * (role === 'envoy' ? 1.5 : 1.1) * (1 + tier * 0.15));
  const atk = Math.round(rData.atk * (role === 'envoy' ? 1.2 : 0.85));
  state.entities.push({
    id: Math.random().toString(36).slice(2),
    kind: isKingdom ? 'soldier' : 'clan',
    role,
    clan: fac.id,
    factionName: fac.name,
    color: fac.color,
    name: role === 'envoy' ? `${fac.name} Elçisi` : isKingdom ? `${fac.name} Askeri` : `${fac.name} Müriti`,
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
    spd: role === 'envoy' ? 92 : 60,
    radius: 14,
    stones: Math.round(14 * (realm + 1) * (getCurrentWorld().qiMult || 1)),
    herbs: 1,
    insight: 16 * (realm + 1),
    facing: 1,
    cd: 0,
    anim: Math.random() * 6,
    hurt: 0,
    hostile: false,
    targetFactionId: null,
    wanderT: 0,
    vx: 0,
    vy: 0
  });
}

// Keep backward-compatible helper for Admin spawn
export function spawnClanNPC(clan, x, y) {
  const fac = state.factions.find(f => f.type === 'sect' && (clan === 'cloud' ? f.id.includes('cloud') || f === state.factions.find(s => s.type === 'sect') : f.id.includes('crimson') || f === state.factions[state.factions.length - 1]))
    || { id: clan, name: clan === 'cloud' ? 'Bulut Kılıç Tarikatı' : 'Kızıl Ocak Klanı', type: 'sect', color: clan === 'cloud' ? '#5cc8ff' : '#ff6b52', realm: Math.max(1, getCurrentWorld().minRealm), x, y };
  spawnFactionUnit(fac, x, y, 'disciple');
}

export function resetWorldEntities() {
  state.entities = [];
  state.resources = [];
  state.particles = [];
  state.slashes = [];
  state.lightnings = [];
  state.projectiles = [];
  state.fissures = [];
  state.seaSplits = [];
  state.pillars = [];
  state.sunkenTreasures = [];
  state.floatingTexts = [];
  state.afterimages = [];

  const w = getCurrentWorld();

  // Build Live Factions (Mortal Kingdoms + Sects) placed on continents
  state.factions = (w.factions || []).map((f, idx) => {
    const rad = ICE_WALL_INNER * (f.dist || 0.45);
    const fx = Math.round(Math.cos(f.angle) * rad);
    const fy = Math.round(Math.sin(f.angle) * rad);
    return {
      ...f,
      x: fx,
      y: fy,
      relation: idx % 2 === 0 ? 'Tarafsız' : 'Rekabet',
      atWarWith: null,
      recruitedTotal: 0,
      hierarchy: f.type === 'sect'
        ? { outer: Math.round(f.disciples * 0.65), inner: Math.round(f.disciples * 0.25), elders: Math.max(2, Math.round(f.disciples * 0.1)) }
        : { infantry: f.disciples, knights: Math.round(f.disciples * 0.2), mortalYouths: 45 }
    };
  });

  // Set natural rivalries between factions
  const kingdoms = state.factions.filter(f => f.type === 'kingdom');
  const sects = state.factions.filter(f => f.type === 'sect');
  if (kingdoms.length >= 2) {
    kingdoms[0].atWarWith = kingdoms[1].id;
    kingdoms[1].atWarWith = kingdoms[0].id;
    kingdoms[0].relation = 'Savaşta';
    kingdoms[1].relation = 'Savaşta';
  }
  if (sects.length >= 2) {
    sects[0].atWarWith = sects[1].id;
    sects[1].atWarWith = sects[0].id;
    sects[0].relation = 'Rekabet';
    sects[1].relation = 'Rekabet';
  }

  // Central Sanctuary Qi Vein + Merchant + Teleportation Array
  state.resources.push({ type: 'vein', x: 0, y: -42, amt: 9999, maxAmt: 9999, respawn: 0 });
  state.entities.push({
    id: 'merchant',
    kind: 'merchant',
    name: 'Gezgin Tüccar',
    faction: 'neutral',
    realm: Math.max(2, w.minRealm),
    tier: 1,
    level: 5,
    x: 0,
    y: 205,
    hp: 99999,
    maxHp: 99999,
    atk: 0,
    spd: 0,
    radius: 14,
    facing: 1,
    cd: 0,
    anim: 0,
    hurt: 0
  });

  // Spawn Faction HQs, Qi Veins, Lightning Pillars (for Sects), and Units
  for (const fac of state.factions) {
    state.resources.push({ type: 'vein', x: fac.x, y: fac.y - 45, amt: 9999, maxAmt: 9999, respawn: 0 });
    if (fac.type === 'sect') {
      state.pillars.push(
        { id: `p_${fac.id}_1`, clan: fac.id, name: `${fac.name} Yıldırım Sütunu`, x: fac.x - 85, y: fac.y - 45, hp: 450 * (fac.realm + 1), maxHp: 450 * (fac.realm + 1), cd: 0, range: 190, atk: 18 * (fac.realm + 1), color: fac.color },
        { id: `p_${fac.id}_2`, clan: fac.id, name: `${fac.name} Yıldırım Sütunu`, x: fac.x + 85, y: fac.y + 45, hp: 450 * (fac.realm + 1), maxHp: 450 * (fac.realm + 1), cd: 0.7, range: 190, atk: 18 * (fac.realm + 1), color: fac.color }
      );
      for (let i = 0; i < 4; i++) {
        spawnFactionUnit(fac, fac.x + (i - 1.5) * 44, fac.y + (i % 2 ? 40 : -20), 'disciple');
      }
    } else {
      for (let i = 0; i < 5; i++) {
        spawnFactionUnit(fac, fac.x + (i - 2) * 38, fac.y + (i % 2 ? 45 : -25), 'soldier');
      }
    }
  }

  // Scatter Spirit Herbs & Spirit Stone Mines across all continents
  for (let i = 0; i < 28; i++) {
    const a = seeded(i * 53 + 9 + w.id * 17) * Math.PI * 2;
    const r = 180 + seeded(i * 71 + 4 + w.id * 11) * (ICE_WALL_INNER - 280);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (isOnLand(x, y)) {
      state.resources.push({ type: i % 3 === 0 ? 'mine' : 'herb', x, y, amt: 3, maxAmt: 3, respawn: 0 });
    }
  }

  // Scatter Spirit Beasts across all continents (including a few near center for instant action)
  spawnBeast('fox', -175, -110, w.minRealm);
  spawnBeast('fox', 175, -105, w.minRealm);
  spawnBeast('fox', -150, 145, w.minRealm);
  const pool = ['fox', 'serpent', 'tortoise', 'tiger'];
  for (let i = 0; i < 18; i++) {
    const a = seeded(i * 67 + 23 + w.id * 31) * Math.PI * 2;
    const r = 260 + seeded(i * 83 + 5 + w.id * 19) * (ICE_WALL_INNER - 360);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (isOnLand(x, y)) {
      spawnBeast(pool[i % pool.length], x, y);
    }
  }

  // Spawn 1 Realm Boss on North Spirit Continent
  spawnWorldBoss(-120, -960);
}

export function spawnWorldBoss(x, y) {
  const w = getCurrentWorld();
  const bosses = (data.story && data.story.bosses) || [];
  const bd = bosses[w.id] || bosses[0];
  if (!bd) return null;
  const rData = data.realms[Math.min(12, bd.realm)] || data.realms[0];
  const hp = Math.round(rData.hp * bd.hpMult);
  const boss = {
    id: 'boss_' + Math.random().toString(36).slice(2),
    kind: 'boss',
    btype: 'tiger',
    name: bd.name,
    faction: 'beast',
    color: bd.color,
    realm: bd.realm,
    tier: 3,
    level: 9,
    x,
    y,
    homeX: x,
    homeY: y,
    hp,
    maxHp: hp,
    atk: Math.round(rData.atk * bd.atkMult),
    spd: 78,
    radius: bd.radius || 28,
    stones: bd.stones,
    herbs: 4,
    insight: bd.insight,
    facing: 1,
    cd: 0,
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
  const rData = data.realms[p.realm] || data.realms[0];
  const hp = Math.round(maxHpFor(p.realm, p.tier, p.level) * 1.15);
  const rival = {
    id: 'rival_' + Math.random().toString(36).slice(2),
    kind: 'clan',
    isRival: true,
    clan: 'arena_rival',
    name: `${meta.sect.name || 'Tarikat'} Turnuva Rakibi`,
    faction: 'rival',
    color: '#ff9f43',
    realm: p.realm,
    tier: p.tier,
    level: Math.min(9, p.level + 1),
    x: p.x + 110,
    y: p.y,
    homeX: p.x,
    homeY: p.y,
    hp,
    maxHp: hp,
    atk: Math.max(8, Math.round(rData.atk * 0.85)),
    spd: 92,
    radius: 14,
    stones: 25 + p.realm * 20,
    insight: 18 + p.realm * 10,
    hostile: true,
    facing: -1,
    cd: 0,
    vx: 0,
    vy: 0,
    wanderT: 0,
    anim: 0,
    hurt: 0
  };
  state.entities.push(rival);
  return rival;
}

export function switchWorld(worldId, onAfter = null) {
  state.currentWorldId = Math.max(0, Math.min(data.worlds.length - 1, worldId));
  buildWorldDecor();
  resetWorldEntities();
  state.player.x = 0;
  state.player.y = 14;
  state.player.z = 0;
  state.player.vz = 0;
  state.camera.x = 0;
  state.camera.y = 14;
  state.spectator.x = 0;
  state.spectator.y = 0;
  if (onAfter) onAfter();
}

export function resetLife(keepMeta = true, onAfterReset = null) {
  if (!keepMeta) {
    clearSavedMeta();
  }
  state.currentWorldId = 0;
  state.calendar = { year: 1, seasonIdx: 0, day: 1, dayProg: 0, paused: false, speed: 1 };
  state.chronicle = [];
  state.techCds = {};
  state.spectator.active = false;

  buildWorldDecor();
  state.player = {
    x: 0,
    y: 14,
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
