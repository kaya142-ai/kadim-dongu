import {
  WORLD_W,
  WORLD_H,
  TILE,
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
  state.ponds = [
    { x: 350, y: 260, rx: 108, ry: 70 },
    { x: 1100, y: 710, rx: 92, ry: 64 }
  ];
  state.decor = [];
  tctx.fillStyle = '#284a35';
  tctx.fillRect(0, 0, WORLD_W, WORLD_H);

  for (let ty = 0; ty < WORLD_H; ty += TILE) {
    for (let tx = 0; tx < WORLD_W; tx += TILE) {
      const h = seeded(tx * 13 + ty * 7);
      tctx.fillStyle = h < 0.25 ? '#244230' : h < 0.6 ? '#2b4e38' : h < 0.85 ? '#30573f' : '#346044';
      tctx.fillRect(tx, ty, TILE, TILE);
      for (let i = 0; i < 4; i++) {
        const g = seeded(tx * 31 + ty * 19 + i * 17);
        const gx = tx + Math.floor(g * 26) + 2;
        const gy = ty + Math.floor(seeded(g * 91) * 26) + 2;
        tctx.fillStyle = g > 0.5 ? '#487f55' : '#1e3928';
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

  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;
  drawPath(cx, cy, 240, cy + 30, 38);
  drawPath(cx, cy, WORLD_W - 240, cy - 30, 38);
  drawPath(cx, cy, cx, 170, 34);
  drawPath(cx, cy, cx, WORLD_H - 160, 34);

  tctx.fillStyle = '#3d4741';
  tctx.beginPath();
  tctx.arc(cx, cy, 78, 0, Math.PI * 2);
  tctx.fill();
  tctx.fillStyle = '#536058';
  tctx.beginPath();
  tctx.arc(cx, cy, 66, 0, Math.PI * 2);
  tctx.fill();
  tctx.strokeStyle = '#75b8a4';
  tctx.lineWidth = 2;
  tctx.beginPath();
  tctx.arc(cx, cy, 52, 0, Math.PI * 2);
  tctx.stroke();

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

  const addDecor = (type, x, y) => {
    if (Math.hypot(x - cx, y - cy) < 110) return;
    for (const p of state.ponds) {
      if (Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry) < 1.15) return;
    }
    state.decor.push({ type, x, y, phase: Math.random() * Math.PI * 2 });
  };
  for (let i = 0; i < 40; i++) {
    addDecor(
      i % 3 === 0 ? 'bamboo' : 'pine',
      60 + seeded(i * 41) * (WORLD_W - 120),
      60 + seeded(i * 73) * (WORLD_H - 120)
    );
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    state.decor.push({ type: 'lantern', x: cx + Math.cos(a) * 90, y: cy + Math.sin(a) * 90, phase: i });
  }
  state.decor.push({ type: 'banner_cloud', x: 205, y: cy - 5, phase: 0 });
  state.decor.push({ type: 'banner_crimson', x: WORLD_W - 205, y: cy - 60, phase: 1.5 });
  state.decor.push({ type: 'stall', x: cx, y: cy + 195, phase: 0 });
}

export function spawnBeast(type, x, y) {
  const d = data.beasts[type];
  if (!d) return;
  state.entities.push({
    id: Math.random().toString(36).slice(2),
    kind: 'beast',
    btype: type,
    name: d.name,
    faction: 'beast',
    realm: d.realm,
    x,
    y,
    homeX: x,
    homeY: y,
    hp: d.hp,
    maxHp: d.hp,
    atk: d.atk,
    spd: d.spd,
    radius: d.radius,
    stones: d.stones,
    herbs: d.herbs,
    insight: d.insight,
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
  state.entities.push({
    id: Math.random().toString(36).slice(2),
    kind: 'clan',
    clan,
    name: isCloud ? 'Bulut Kılıç Müriti' : 'Kızıl Ocak Müriti',
    faction: clan,
    realm: 2,
    x,
    y,
    homeX: x,
    homeY: y,
    hp: 150,
    maxHp: 150,
    atk: 16,
    spd: 58,
    radius: 13,
    stones: 10,
    herbs: 1,
    insight: 16,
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
  state.floatingTexts = [];
  state.afterimages = [];

  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;
  state.resources.push({ type: 'vein', x: cx, y: cy - 38, amt: 9999, maxAmt: 9999, respawn: 0 });
  state.resources.push({ type: 'vein', x: cx, y: 160, amt: 9999, maxAmt: 9999, respawn: 0 });
  state.resources.push({ type: 'vein', x: 245, y: cy + 40, amt: 9999, maxAmt: 9999, respawn: 0 });
  state.resources.push({ type: 'vein', x: WORLD_W - 245, y: cy - 18, amt: 9999, maxAmt: 9999, respawn: 0 });

  for (let i = 0; i < 10; i++) {
    state.resources.push({
      type: 'herb',
      x: 160 + seeded(i * 53 + 9) * (WORLD_W - 320),
      y: 130 + seeded(i * 71 + 4) * (WORLD_H - 260),
      amt: 2,
      maxAmt: 2,
      respawn: 0
    });
  }
  for (let i = 0; i < 6; i++) {
    state.resources.push({
      type: 'mine',
      x: 210 + seeded(i * 97 + 13) * (WORLD_W - 420),
      y: 140 + seeded(i * 43 + 17) * (WORLD_H - 280),
      amt: 3,
      maxAmt: 3,
      respawn: 0
    });
  }

  state.entities.push({
    id: 'merchant',
    kind: 'merchant',
    name: 'Gezgin Tüccar',
    faction: 'neutral',
    x: cx,
    y: cy + 222,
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

  for (let i = 0; i < 3; i++) spawnClanNPC('cloud', 240 + (i - 1) * 44, cy + 65 + (i % 2) * 30);
  for (let i = 0; i < 3; i++) spawnClanNPC('crimson', WORLD_W - 240 + (i - 1) * 44, cy + 10 + (i % 2) * 30);

  spawnBeast('fox', cx - 180, cy - 135);
  spawnBeast('fox', cx + 180, cy - 125);
  spawnBeast('fox', cx - 155, cy + 190);
  spawnBeast('serpent', 460, 240);
  spawnBeast('serpent', WORLD_W - 350, 250);
  spawnBeast('tortoise', 1020, 700);
  spawnBeast('tiger', cx, 120);
}

export function resetLife(keepMeta = true, onAfterReset = null) {
  if (!keepMeta) {
    clearSavedMeta();
  }
  state.player = {
    x: WORLD_W / 2,
    y: WORLD_H / 2 + 12,
    facing: 1,
    dirX: 1,
    dirY: 0,
    realm: 0,
    stage: 0,
    qi: 0,
    maxQi: maxQiFor(0, 0),
    hp: maxHpFor(0, 0),
    maxHp: maxHpFor(0, 0),
    age: 16,
    maxAge: data.realms[0].lifespan + meta.perks.long_life * 15,
    stones: 15,
    swordIntent: meta.perks.sword_memory,
    inv: { herb: 2, qi_pill: 1, foundation_elixir: 0, longevity_pill: 0, sword_manual: 0 },
    meditating: false,
    atkCd: 0,
    atkAnim: 0,
    dashCd: 0,
    dashTimer: 0,
    dashVx: 0,
    dashVy: 0,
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
