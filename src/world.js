import {
  WORLD_W,
  WORLD_H,
  TILE,
  CONTINENT,
  data,
  meta,
  state,
  clearSavedMeta,
  maxHpFor,
  maxQiFor
} from './state.js';

export const tileCanvas = document.createElement('canvas');
tileCanvas.width = WORLD_W;
tileCanvas.height = WORLD_H;
const tctx = tileCanvas.getContext('2d');

export function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function buildWorldDecor() {
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;

  state.ponds = [
    { x: 430, y: 340, rx: 100, ry: 66 },
    { x: 1170, y: 780, rx: 118, ry: 76 }
  ];
  state.decor = [];
  state.stars = [];

  // Starry Void background stars
  for (let i = 0; i < 160; i++) {
    state.stars.push({
      x: seeded(i * 19 + 3) * WORLD_W,
      y: seeded(i * 37 + 11) * WORLD_H,
      s: seeded(i * 53) > 0.78 ? 3 : 2,
      p: seeded(i * 71) * Math.PI * 2,
      c: seeded(i * 89) > 0.8 ? '#9ef7ff' : seeded(i * 97) > 0.65 ? '#ffe79e' : '#dbe8ff'
    });
  }

  // Deep Starry Void outside the floating continent
  tctx.fillStyle = '#070a14';
  tctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Subtle cosmic nebula bands in the void
  const neb1 = tctx.createRadialGradient(180, 180, 20, 180, 180, 280);
  neb1.addColorStop(0, 'rgba(68, 122, 196, 0.22)');
  neb1.addColorStop(1, 'rgba(7, 10, 20, 0)');
  tctx.fillStyle = neb1;
  tctx.fillRect(0, 0, WORLD_W, WORLD_H);

  const neb2 = tctx.createRadialGradient(WORLD_W - 180, WORLD_H - 160, 20, WORLD_W - 180, WORLD_H - 160, 320);
  neb2.addColorStop(0, 'rgba(128, 72, 168, 0.20)');
  neb2.addColorStop(1, 'rgba(7, 10, 20, 0)');
  tctx.fillStyle = neb2;
  tctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Floating Continent Cliff Shadow / Underside Rock Crust
  const cl = CONTINENT.left;
  const cr = CONTINENT.right;
  const ct = CONTINENT.top;
  const cb = CONTINENT.bottom;
  const cw = cr - cl;
  const ch = cb - ct;

  // Underside jagged floating rock cliff (visible below southern edge)
  tctx.fillStyle = '#262b30';
  tctx.fillRect(cl - 8, ct - 6, cw + 16, ch + 38);
  tctx.fillStyle = '#383f44';
  tctx.fillRect(cl - 4, ct - 4, cw + 8, ch + 22);
  for (let x = cl; x < cr; x += 24) {
    const depth = 18 + Math.floor(seeded(x * 13) * 26);
    tctx.fillStyle = '#1b2026';
    tctx.fillRect(x, cb + 10, 20, depth);
    tctx.fillStyle = '#30373d';
    tctx.fillRect(x + 4, cb + 4, 14, Math.floor(depth * 0.65));
  }

  // Continent Terrain Grass Tiles
  for (let ty = ct; ty < cb; ty += TILE) {
    for (let tx = cl; tx < cr; tx += TILE) {
      const h = seeded(tx * 13 + ty * 7);
      tctx.fillStyle = h < 0.25 ? '#23422f' : h < 0.6 ? '#2a4f38' : h < 0.85 ? '#30593f' : '#366346';
      tctx.fillRect(tx, ty, TILE, TILE);
      for (let i = 0; i < 4; i++) {
        const g = seeded(tx * 31 + ty * 19 + i * 17);
        const gx = tx + Math.floor(g * 26) + 2;
        const gy = ty + Math.floor(seeded(g * 91) * 26) + 2;
        tctx.fillStyle = g > 0.5 ? '#4c8559' : '#1d3827';
        tctx.fillRect(gx, gy, 2, 4);
        tctx.fillRect(gx + 2, gy + 1, 2, 3);
      }
      if (h > 0.88) {
        tctx.fillStyle = h > 0.94 ? '#b6f7e7' : '#f2d974';
        tctx.fillRect(tx + 12, ty + 14, 2, 2);
        tctx.fillStyle = '#fff';
        tctx.fillRect(tx + 12, ty + 12, 2, 2);
      }
    }
  }

  // Southern Coastal Spirit Sea / Shore (ready for Faz 2 "Denizi Yar"!)
  tctx.fillStyle = '#b9a77c';
  tctx.fillRect(cl + 60, cb - 96, cw - 120, 18);
  tctx.fillStyle = '#1d5d73';
  tctx.fillRect(cl + 40, cb - 80, cw - 80, 76);
  tctx.fillStyle = '#297991';
  tctx.fillRect(cl + 54, cb - 70, cw - 108, 54);
  // Void waterfall spilling off southern sea edge
  for (let wx = cl + 220; wx < cr - 220; wx += 320) {
    tctx.fillStyle = '#53b7cc';
    tctx.fillRect(wx, cb - 4, 42, 42);
    tctx.fillStyle = '#aef6ff';
    tctx.fillRect(wx + 8, cb - 4, 10, 44);
    tctx.fillRect(wx + 26, cb - 2, 6, 38);
  }

  // Rocky Rim Border of the Floating Continent
  tctx.strokeStyle = '#6c7a72';
  tctx.lineWidth = 4;
  tctx.strokeRect(cl, ct, cw, ch);

  // Cobblestone Crossroads
  function drawPath(x1, y1, x2, y2, w) {
    const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 14);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      tctx.fillStyle = '#4e554d';
      tctx.fillRect(Math.floor(px - w / 2), Math.floor(py - w / 2), w, w);
      tctx.fillStyle = '#6c7368';
      for (let k = 0; k < 3; k++) {
        tctx.fillRect(
          Math.floor(px + (seeded(i * 11 + k * 3) - 0.5) * (w - 8)),
          Math.floor(py + (seeded(i * 7 + k * 5) - 0.5) * (w - 8)),
          6,
          4
        );
      }
    }
  }

  drawPath(cx, cy, cl + 160, cy + 20, 38);
  drawPath(cx, cy, cr - 160, cy - 20, 38);
  drawPath(cx, cy, cx, ct + 105, 34);
  drawPath(cx, cy, cx, cb - 120, 34);

  // Central Bagua Cultivation Sanctuary Terrace
  tctx.fillStyle = '#3d4741';
  tctx.beginPath();
  tctx.arc(cx, cy, 82, 0, Math.PI * 2);
  tctx.fill();
  tctx.fillStyle = '#536058';
  tctx.beginPath();
  tctx.arc(cx, cy, 68, 0, Math.PI * 2);
  tctx.fill();
  tctx.strokeStyle = '#75b8a4';
  tctx.lineWidth = 2;
  tctx.beginPath();
  tctx.arc(cx, cy, 54, 0, Math.PI * 2);
  tctx.stroke();
  tctx.strokeStyle = 'rgba(246,196,69,0.55)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    tctx.beginPath();
    tctx.moveTo(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38);
    tctx.lineTo(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54);
    tctx.stroke();
  }

  // Spirit Ponds
  for (const p of state.ponds) {
    tctx.fillStyle = '#3f4f42';
    tctx.beginPath();
    tctx.ellipse(p.x, p.y, p.rx + 10, p.ry + 10, 0, 0, Math.PI * 2);
    tctx.fill();
    tctx.fillStyle = '#1f5c6e';
    tctx.beginPath();
    tctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    tctx.fill();
    tctx.fillStyle = '#2d7d91';
    tctx.beginPath();
    tctx.ellipse(p.x - 4, p.y - 3, p.rx * 0.78, p.ry * 0.74, 0, 0, Math.PI * 2);
    tctx.fill();
  }

  // Trees, Bamboo, Lanterns, Clan Banners, Merchant Stall
  const addDecor = (type, x, y) => {
    if (x < cl + 40 || x > cr - 40 || y < ct + 40 || y > cb - 115) return;
    if (Math.hypot(x - cx, y - cy) < 115) return;
    for (const p of state.ponds) {
      if (Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry) < 1.15) return;
    }
    state.decor.push({ type, x, y, phase: Math.random() * Math.PI * 2 });
  };
  for (let i = 0; i < 46; i++) {
    addDecor(
      i % 3 === 0 ? 'bamboo' : 'pine',
      cl + 50 + seeded(i * 41) * (cw - 100),
      ct + 50 + seeded(i * 73) * (ch - 180)
    );
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    state.decor.push({ type: 'lantern', x: cx + Math.cos(a) * 94, y: cy + Math.sin(a) * 94, phase: i });
  }
  state.decor.push({ type: 'banner_cloud', x: cl + 135, y: cy - 15, phase: 0 });
  state.decor.push({ type: 'banner_crimson', x: cr - 135, y: cy - 55, phase: 1.5 });
  state.decor.push({ type: 'stall', x: cx, y: cy + 195, phase: 0 });
}

export function spawnBeast(type, x, y, realmOverride = null) {
  const d = data.beasts[type];
  if (!d) return;
  const r = realmOverride !== null ? realmOverride : Math.max(0, (d.realm || 1) - 1);
  const tier = Math.floor(Math.random() * 3);
  const level = 1 + Math.floor(Math.random() * 9);
  const scale = 1 + tier * 0.18 + (level - 1) * 0.025;
  state.entities.push({
    id: Math.random().toString(36).slice(2),
    kind: 'beast',
    btype: type,
    name: d.name,
    faction: 'beast',
    realm: r,
    tier,
    level,
    x,
    y,
    homeX: x,
    homeY: y,
    hp: Math.round(d.hp * scale),
    maxHp: Math.round(d.hp * scale),
    atk: Math.round(d.atk * scale),
    spd: d.spd,
    radius: d.radius,
    stones: Math.round(d.stones * scale),
    herbs: d.herbs,
    insight: Math.round(d.insight * scale),
    facing: 1,
    cd: 0,
    anim: Math.random() * 6,
    hurt: 0,
    wanderT: 0,
    vx: 0,
    vy: 0
  });
}

export function spawnClanNPC(clan, x, y) {
  const isCloud = clan === 'cloud';
  const realm = 1 + (Math.random() < 0.35 ? 1 : 0); // A2 or A3 disciples
  const tier = Math.floor(Math.random() * 4);
  const level = 1 + Math.floor(Math.random() * 9);
  const hp = Math.round(140 * Math.pow(1.6, realm) * (1 + tier * 0.15));
  const atk = Math.round(14 * Math.pow(1.5, realm) * (1 + tier * 0.12));
  state.entities.push({
    id: Math.random().toString(36).slice(2),
    kind: 'clan',
    clan,
    name: isCloud ? 'Bulut Kılıç Müriti' : 'Kızıl Ocak Müriti',
    faction: clan,
    realm,
    tier,
    level,
    x,
    y,
    homeX: x,
    homeY: y,
    hp,
    maxHp: hp,
    atk,
    spd: 58,
    radius: 14,
    stones: 12 * (realm + 1),
    herbs: 1,
    insight: 16 * (realm + 1),
    facing: isCloud ? 1 : -1,
    cd: 0,
    anim: Math.random() * 6,
    hurt: 0,
    hostile: false,
    wanderT: 0,
    vx: 0,
    vy: 0
  });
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

  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;
  const cl = CONTINENT.left;
  const cr = CONTINENT.right;
  const ct = CONTINENT.top;
  const cb = CONTINENT.bottom;

  state.resources.push({ type: 'vein', x: cx, y: cy - 38, amt: 9999, maxAmt: 9999, respawn: 0 });
  state.resources.push({ type: 'vein', x: cx, y: ct + 100, amt: 9999, maxAmt: 9999, respawn: 0 });
  state.resources.push({ type: 'vein', x: cl + 165, y: cy + 30, amt: 9999, maxAmt: 9999, respawn: 0 });
  state.resources.push({ type: 'vein', x: cr - 165, y: cy - 15, amt: 9999, maxAmt: 9999, respawn: 0 });

  for (let i = 0; i < 10; i++) {
    state.resources.push({
      type: 'herb',
      x: cl + 90 + seeded(i * 53 + 9) * (cr - cl - 180),
      y: ct + 70 + seeded(i * 71 + 4) * (cb - ct - 210),
      amt: 2,
      maxAmt: 2,
      respawn: 0
    });
  }
  for (let i = 0; i < 6; i++) {
    state.resources.push({
      type: 'mine',
      x: cl + 120 + seeded(i * 97 + 13) * (cr - cl - 240),
      y: ct + 80 + seeded(i * 43 + 17) * (cb - ct - 220),
      amt: 3,
      maxAmt: 3,
      respawn: 0
    });
  }

  // Apotheosis-style Heavenly Lightning Pillars protecting Clan Formations
  state.pillars.push(
    { id: 'p_c1', clan: 'cloud',   name: 'Bulut Yıldırım Sütunu', x: cl + 95,  y: cy - 40, hp: 420, maxHp: 420, cd: 0, range: 170, atk: 18, color: '#66c7ff' },
    { id: 'p_c2', clan: 'cloud',   name: 'Bulut Yıldırım Sütunu', x: cl + 230, y: cy + 105, hp: 420, maxHp: 420, cd: 0.6, range: 170, atk: 18, color: '#66c7ff' },
    { id: 'p_r1', clan: 'crimson', name: 'Kızıl Yıldırım Sütunu', x: cr - 95,  y: cy - 85, hp: 420, maxHp: 420, cd: 0, range: 170, atk: 18, color: '#ff7b54' },
    { id: 'p_r2', clan: 'crimson', name: 'Kızıl Yıldırım Sütunu', x: cr - 230, y: cy + 60, hp: 420, maxHp: 420, cd: 0.6, range: 170, atk: 18, color: '#ff7b54' }
  );

  state.entities.push({
    id: 'merchant',
    kind: 'merchant',
    name: 'Gezgin Tüccar',
    faction: 'neutral',
    realm: 2,
    tier: 1,
    level: 5,
    x: cx,
    y: cy + 224,
    hp: 9999,
    maxHp: 9999,
    atk: 0,
    spd: 0,
    radius: 14,
    facing: 1,
    cd: 0,
    anim: 0,
    hurt: 0
  });

  for (let i = 0; i < 3; i++) spawnClanNPC('cloud', cl + 165 + (i - 1) * 44, cy + 65 + (i % 2) * 30);
  for (let i = 0; i < 3; i++) spawnClanNPC('crimson', cr - 165 + (i - 1) * 44, cy + 10 + (i % 2) * 30);

  spawnBeast('fox', cx - 185, cy - 135, 0);
  spawnBeast('fox', cx + 185, cy - 125, 0);
  spawnBeast('fox', cx - 155, cy + 175, 0);
  spawnBeast('serpent', 490, 320, 1);
  spawnBeast('serpent', cr - 280, 310, 1);
  spawnBeast('tortoise', 1080, 740, 1);
  spawnBeast('tiger', cx, ct + 115, 2);
}

export function resetLife(keepMeta = true, onAfterReset = null) {
  if (!keepMeta) {
    clearSavedMeta();
  }
  state.player = {
    x: WORLD_W / 2,
    y: WORLD_H / 2 + 12,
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
