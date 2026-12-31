import { CONTINENT, data, admin, state, formatStageBadge } from './state.js';
import { tileCanvas } from './world.js';

function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawLevelBadge(ctx, x, y, text, color) {
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  const w = Math.max(42, ctx.measureText(text).width + 8);
  pxRect(ctx, x - w / 2, y - 10, w, 12, 'rgba(8, 14, 12, 0.78)');
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(x - w / 2) + 0.5, Math.round(y - 10) + 0.5, Math.round(w) - 1, 11);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y - 1);
}

function drawDecor(ctx, d) {
  const x = Math.round(d.x);
  const y = Math.round(d.y);
  const sway = Math.sin(state.gameTime * 2 + d.phase) * 2;
  if (d.type === 'pine') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, x - 4, y - 10, 8, 16, '#4a3121');
    pxRect(ctx, x - 2, y - 10, 3, 14, '#6b4730');
    pxRect(ctx, x - 19 + sway * 0.3, y - 19, 38, 12, '#1a422d');
    pxRect(ctx, x - 15 + sway * 0.5, y - 29, 30, 12, '#255a3d');
    pxRect(ctx, x - 11 + sway * 0.8, y - 39, 22, 12, '#33754e');
    pxRect(ctx, x - 6 + sway, y - 47, 12, 10, '#4c9968');
    pxRect(ctx, x - 2 + sway, y - 49, 4, 4, '#79c990');
  } else if (d.type === 'bamboo') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = -1; i <= 1; i++) {
      const bx = x + i * 7;
      for (let seg = 0; seg < 4; seg++) {
        pxRect(ctx, bx + sway * seg * 0.15, y - seg * 12 - 10, 4, 10, i === 0 ? '#50a65c' : '#3a8248');
        pxRect(ctx, bx + sway * seg * 0.15, y - seg * 12 - 11, 4, 2, '#92d989');
      }
      pxRect(ctx, bx + sway - 6, y - 48, 16, 5, '#68c474');
      pxRect(ctx, bx + sway + 2, y - 42, 11, 4, '#3e914e');
    }
  } else if (d.type === 'lantern') {
    pxRect(ctx, x - 5, y - 16, 10, 20, '#6a7268');
    pxRect(ctx, x - 7, y - 20, 14, 4, '#889184');
    pxRect(ctx, x - 3, y - 13, 6, 6, '#ffe082');
    const g = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 40);
    g.addColorStop(0, 'rgba(255,220,120,0.34)');
    g.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - 10, 40, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.type === 'banner_cloud' || d.type === 'banner_crimson') {
    const col = d.type === 'banner_cloud' ? '#3a89d6' : '#c73a3a';
    const trim = d.type === 'banner_cloud' ? '#b8e8ff' : '#ffd26b';
    pxRect(ctx, x - 2, y - 54, 4, 58, '#59422e');
    pxRect(ctx, x - 15, y - 50, 30, 3, trim);
    pxRect(ctx, x - 13, y - 47, 26 + sway, 28, col);
    pxRect(ctx, x - 8 + sway * 0.4, y - 39, 16, 12, trim);
    pxRect(ctx, x - 5 + sway * 0.4, y - 36, 10, 6, col);
  } else if (d.type === 'stall') {
    pxRect(ctx, x - 34, y - 12, 68, 18, '#664329');
    pxRect(ctx, x - 32, y - 10, 64, 4, '#8c5d3a');
    pxRect(ctx, x - 34, y - 38, 4, 30, '#4a2f1b');
    pxRect(ctx, x + 30, y - 38, 4, 30, '#4a2f1b');
    for (let i = 0; i < 6; i++) {
      pxRect(ctx, x - 36 + i * 12, y - 44, 12, 12, i % 2 === 0 ? '#a83c3c' : '#e8dec5');
    }
    pxRect(ctx, x - 18, y - 16, 8, 6, '#56e3c2');
    pxRect(ctx, x - 4, y - 16, 8, 6, '#f6c445');
    pxRect(ctx, x + 10, y - 16, 8, 6, '#ff86b8');
  }
}

function drawResource(ctx, r) {
  const x = Math.round(r.x);
  const y = Math.round(r.y);
  const pulse = 0.5 + 0.5 * Math.sin(state.gameTime * 3.5 + x);
  if (r.type === 'vein') {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 46 + pulse * 10);
    g.addColorStop(0, 'rgba(110,250,235,0.48)');
    g.addColorStop(1, 'rgba(86,227,194,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 46 + pulse * 10, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, x - 13, y - 4, 26, 12, '#3d5459');
    pxRect(ctx, x - 9, y - 24 - pulse * 2, 11, 24, '#4ee3d5');
    pxRect(ctx, x - 5, y - 30 - pulse * 3, 6, 28, '#b8fff8');
    pxRect(ctx, x + 4, y - 16 - pulse * 2, 8, 16, '#2fa3b8');
  } else if (r.type === 'herb' && r.amt > 0) {
    pxRect(ctx, x - 4, y - 8, 8, 10, '#2e7d47');
    pxRect(ctx, x - 8, y - 12 - pulse, 6, 6, '#62e089');
    pxRect(ctx, x + 2, y - 14 - pulse, 6, 6, '#62e089');
    pxRect(ctx, x - 2, y - 17 - pulse, 4, 7, '#bfffd1');
  } else if (r.type === 'mine' && r.amt > 0) {
    pxRect(ctx, x - 15, y - 10, 30, 18, '#4e5552');
    pxRect(ctx, x - 11, y - 17, 22, 11, '#68736e');
    pxRect(ctx, x - 8, y - 13, 6, 6, '#6de0ff');
    pxRect(ctx, x + 3, y - 9, 6, 5, '#b6f7ff');
  }
}

// High-Detail 24x32 Pixel Cultivator Sprite with 13-Realm Visual Evolution
function drawCultivatorSprite(ctx, x, y, opts) {
  const {
    realm,
    tier = 0,
    level = 1,
    z = 0,
    facing,
    robe,
    trim,
    blade,
    aura,
    step,
    meditating,
    atkAnim,
    hurt,
    isPlayer,
    alpha = 1,
    isMerchant = false,
    showBadge = true
  } = opts;
  const r = data.realms[Math.min(realm, data.realms.length - 1)] || data.realms[0];
  ctx.save();
  ctx.globalAlpha = alpha;
  const hoverY = (isPlayer && r.hover) ? Math.sin(state.gameTime * 3.8) * 4 - 7 : 0;
  const bob = meditating || z > 2 ? 0 : Math.sin(step) * 1.8;
  const px = Math.round(x);
  const py = Math.round(y - z + hoverY + bob);

  // Ground shadow (stays on ground & shrinks as character leaps higher)
  const shScale = Math.max(0.45, 1 - z / 220);
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.beginPath();
  ctx.ellipse(x, y + 11, (isPlayer && r.lotus ? 20 : 12) * shScale, 5.5 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Alem 10+ Dao Domain subtle ground field
  if (isPlayer && r.domain) {
    const dr = 54 + (realm - 9) * 10 + Math.sin(state.gameTime * 3) * 4;
    ctx.strokeStyle = aura + '88';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(px, y + 9, dr, dr * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Alem 8+ Spirit Avatar Silhouette towering behind cultivator
  if (isPlayer && r.avatar) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.22;
    pxRect(ctx, px - 18, py - 52, 36, 46, aura);
    pxRect(ctx, px - 12, py - 66, 24, 16, aura);
    pxRect(ctx, px - 26, py - 46, 10, 30, trim);
    pxRect(ctx, px + 16, py - 46, 10, 30, trim);
    ctx.restore();
  }

  // Alem 2+ Ambient Qi Glow
  if (isPlayer && realm >= 1) {
    const rad = 24 + Math.min(48, realm * 5) + (0.5 + 0.5 * Math.sin(state.gameTime * 4)) * 4;
    const g = ctx.createRadialGradient(px, py - 10, 4, px, py - 10, rad);
    g.addColorStop(0, aura + '55');
    g.addColorStop(1, aura + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py - 10, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Alem 3+ Ground Qi Ring
  if (isPlayer && realm >= 2) {
    ctx.strokeStyle = aura;
    ctx.lineWidth = realm >= 4 ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.ellipse(px, y + 9, 18 + Math.min(18, realm * 2), 7 + Math.min(7, realm * 0.7), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Alem 5+ Spinning Lotus Petals
  if (isPlayer && r.lotus) {
    for (let i = 0; i < 6; i++) {
      const a = state.gameTime * 1.6 + (i / 6) * Math.PI * 2;
      pxRect(ctx, px + Math.cos(a) * 20 - 4, y + 8 + Math.sin(a) * 7.5 - 3, 8, 5, aura);
      pxRect(ctx, px + Math.cos(a) * 20 - 2, y + 8 + Math.sin(a) * 7.5 - 2, 4, 3, '#fff6cc');
    }
  }

  // Alem 4+ Rotating Core Halo Runes
  if (isPlayer && realm >= 3) {
    const hr = 16 + Math.min(12, (realm - 3) * 1.5);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py - 16, hr, 0, Math.PI * 2);
    ctx.stroke();
    const runeCount = Math.min(10, 4 + (realm - 3));
    for (let i = 0; i < runeCount; i++) {
      const a = -state.gameTime * 1.8 + (i / runeCount) * Math.PI * 2;
      pxRect(ctx, px + Math.cos(a) * hr - 2, py - 16 + Math.sin(a) * hr - 2, 4, 4, aura);
    }
  }

  // Orbiting Flying Spirit Swords (Alem 4+: 2 to 12 swords!)
  if (isPlayer && r.orbitSwords > 0) {
    for (let i = 0; i < r.orbitSwords; i++) {
      const a = state.gameTime * 2.6 + (i / r.orbitSwords) * Math.PI * 2;
      const orbitR = 26 + Math.min(18, realm * 1.6);
      const sx = px + Math.cos(a) * orbitR;
      const sy = py - 12 + Math.sin(a) * (orbitR * 0.48);
      pxRect(ctx, sx - 2, sy - 8, 4, 14, blade);
      pxRect(ctx, sx - 1, sy - 9, 2, 12, '#ffffff');
      pxRect(ctx, sx - 4, sy + 2, 8, 2, trim);
    }
  }

  // ===== 24x32 DETAILED PIXEL CHARACTER =====
  const bodyCol = hurt > 0 ? '#ffffff' : robe;
  const trimCol = hurt > 0 ? '#ffd0d0' : trim;
  const sway = Math.sin(state.gameTime * 5 + (meditating ? 0 : step)) * 2;

  // Flowing Immortal Silk Ribbon (Alem 6+)
  if (isPlayer && realm >= 5) {
    pxRect(ctx, px - 14, py - 14 + sway, 4, 14, aura);
    pxRect(ctx, px + 10, py - 14 - sway, 4, 14, aura);
    pxRect(ctx, px - 12, py - 18 + sway * 0.5, 24, 2, trimCol);
  }

  // Boots / Cross-legged Meditation
  if (meditating) {
    pxRect(ctx, px - 11, py + 2, 22, 8, bodyCol);
    pxRect(ctx, px - 9, py + 8, 18, 2, trimCol);
  } else {
    const lo = Math.sin(step) * 3;
    pxRect(ctx, px - 7, py + 3 + lo, 5, 8, '#1b201e');
    pxRect(ctx, px + 2, py + 3 - lo, 5, 8, '#1b201e');
    pxRect(ctx, px - 7, py + 9 + lo, 5, 2, trimCol);
    pxRect(ctx, px + 2, py + 9 - lo, 5, 2, trimCol);
  }

  // Lower Robe Skirt (flares slightly with motion)
  pxRect(ctx, px - 10 + sway * 0.3, py - 2, 20, 8, bodyCol);
  pxRect(ctx, px - 8 + sway * 0.3, py + 4, 16, 2, trimCol);

  // Upper Layered Hanfu Torso
  pxRect(ctx, px - 9, py - 13, 18, 13, bodyCol);
  // Shaded side fold
  pxRect(ctx, px - 9, py - 12, 3, 11, 'rgba(0,0,0,0.22)');
  pxRect(ctx, px + 6, py - 12, 3, 11, 'rgba(0,0,0,0.22)');
  // Diagonal inner white/trim collar (Y-lapel)
  pxRect(ctx, px - 4, py - 13, 8, 3, '#eef6f1');
  pxRect(ctx, px - 2, py - 11, 4, 10, trimCol);
  // Waist Belt + Jade Pendant
  pxRect(ctx, px - 9, py - 3, 18, 3, trimCol);
  pxRect(ctx, px - 3, py - 4, 6, 5, '#56e3c2');
  pxRect(ctx, px - 2, py - 3, 2, 2, '#d6fff5');

  // Wide Sleeves + Hands
  pxRect(ctx, px - 13, py - 11, 4, 11, bodyCol);
  pxRect(ctx, px + 9, py - 11, 4, 11, bodyCol);
  pxRect(ctx, px - 13, py - 2, 4, 3, trimCol);
  pxRect(ctx, px + 9, py - 2, 4, 3, trimCol);
  pxRect(ctx, px - 12, py + 1, 3, 3, '#f2d2b6');
  pxRect(ctx, px + 9, py + 1, 3, 3, '#f2d2b6');

  // Head & Face
  pxRect(ctx, px - 6, py - 25, 12, 12, hurt > 0 ? '#fff' : '#f2d2b6');
  pxRect(ctx, px - 6, py - 15, 12, 2, '#dfb595'); // jaw shade
  // Eyes with glint
  const ex = facing > 0 ? 0 : -4;
  pxRect(ctx, px + ex, py - 20, 2, 3, '#171b1e');
  pxRect(ctx, px + ex + 4, py - 20, 2, 3, '#171b1e');
  pxRect(ctx, px + ex, py - 20, 1, 1, '#ffffff');
  pxRect(ctx, px + ex + 4, py - 20, 1, 1, '#ffffff');

  // Hair / Crown / Merchant Bamboo Hat
  if (isMerchant) {
    pxRect(ctx, px - 15, py - 26, 30, 4, '#d1ab62');
    pxRect(ctx, px - 11, py - 29, 22, 4, '#b88f46');
    pxRect(ctx, px - 6, py - 32, 12, 3, '#967031');
  } else {
    pxRect(ctx, px - 7, py - 28, 14, 6, '#181c22');
    pxRect(ctx, px - 8, py - 24, 2, 8, '#181c22'); // side locks
    pxRect(ctx, px + 6, py - 24, 2, 8, '#181c22');
    pxRect(ctx, px - 4, py - 31, 8, 4, '#242a33'); // topknot
    pxRect(ctx, px - 5, py - 29, 10, 2, trimCol);   // jade/gold crown pin
    pxRect(ctx, px - 7, py - 24, 14, 2, trimCol);   // headband
    // Flowing headband tail
    pxRect(ctx, px - facing * 10, py - 24 + sway, 4, 11, aura);
    pxRect(ctx, px - facing * 12, py - 16 + sway * 1.3, 3, 7, trimCol);
  }

  // Held Detailed Spirit Sword
  if (!isMerchant && !meditating) {
    ctx.save();
    ctx.translate(px + facing * 11, py - 6);
    ctx.rotate(atkAnim > 0 ? facing * 1.15 : facing * -0.32);
    pxRect(ctx, -2, -19, 4, 20, blade);
    pxRect(ctx, -1, -20, 2, 18, '#ffffff');
    pxRect(ctx, -5, 0, 10, 3, trimCol);
    pxRect(ctx, -1.5, 3, 3, 6, '#473021');
    pxRect(ctx, -2, 8, 4, 2, trimCol);
    ctx.restore();
  }

  // Overhead Realm/Tier/Level Badge ([A1·I-1])
  if (showBadge && alpha > 0.8 && !isMerchant) {
    drawLevelBadge(ctx, px, py - 36, formatStageBadge(realm, tier, level), aura);
  }

  ctx.restore();
}

function drawBeast(ctx, b) {
  const x = Math.round(b.x);
  const y = Math.round(b.y);
  const d = data.beasts[b.btype];
  const bob = Math.sin(state.gameTime * 5 + b.anim) * 2;
  const col = b.hurt > 0 ? '#fff' : d.color;
  const acc = b.hurt > 0 ? '#ffe0e0' : d.accent;
  const r = data.realms[Math.min(b.realm || 0, data.realms.length - 1)] || data.realms[0];

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, d.radius + 2, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (b.btype === 'fox') {
    const tw = Math.sin(state.gameTime * 7 + b.anim) * 3;
    // Multi-tail glow
    pxRect(ctx, x - b.facing * 14, y - 9 + tw, 10, 6, acc);
    pxRect(ctx, x - b.facing * 13, y - 3 - tw * 0.6, 11, 7, '#ffffff');
    pxRect(ctx, x - 9, y - 6 + bob, 18, 12, col);
    pxRect(ctx, x - 6, y + 4 + bob, 4, 5, '#c4d4d9');
    pxRect(ctx, x + 2, y + 4 + bob, 4, 5, '#c4d4d9');
    pxRect(ctx, x + b.facing * 4, y - 15 + bob, 10, 10, col);
    pxRect(ctx, x + b.facing * 5, y - 20 + bob, 3, 5, acc);
    pxRect(ctx, x + b.facing * 9, y - 20 + bob, 3, 5, acc);
    pxRect(ctx, x + b.facing * 10, y - 12 + bob, 2, 2, '#1f2426');
  } else if (b.btype === 'serpent') {
    for (let s = 4; s >= 0; s--) {
      const sy = y + Math.sin(state.gameTime * 8 + s + b.anim) * 4;
      pxRect(ctx, x - b.facing * s * 6 - 5, sy - 5, 11, 10, s % 2 === 0 ? col : acc);
    }
    pxRect(ctx, x + b.facing * 7, y - 11 + bob, 11, 9, col);
    pxRect(ctx, x + b.facing * 14, y - 9 + bob, 2, 2, '#ffdb4d');
    pxRect(ctx, x + b.facing * 18, y - 6 + bob, 4, 2, '#ff5959');
  } else if (b.btype === 'tortoise') {
    pxRect(ctx, x - 16, y - 11, 32, 17, col);
    pxRect(ctx, x - 12, y - 16, 24, 7, '#43544e');
    pxRect(ctx, x - 7, y - 10, 14, 5, acc);
    pxRect(ctx, x - 12, y + 5, 6, 5, '#3b4a45');
    pxRect(ctx, x + 6, y + 5, 6, 5, '#3b4a45');
    pxRect(ctx, x + b.facing * 13, y - 4, 9, 8, '#6d8278');
    pxRect(ctx, x + b.facing * 18, y - 2, 2, 2, '#ffe07a');
  } else if (b.btype === 'tiger') {
    pxRect(ctx, x - 16, y - 10 + bob, 32, 16, col);
    pxRect(ctx, x - 10, y - 10 + bob, 4, 15, '#3d1c0c');
    pxRect(ctx, x, y - 10 + bob, 4, 15, '#3d1c0c');
    pxRect(ctx, x + 8, y - 10 + bob, 4, 15, '#3d1c0c');
    pxRect(ctx, x + b.facing * 10, y - 18 + bob, 13, 13, col);
    pxRect(ctx, x + b.facing * 8, y - 22 + bob, 16, 5, acc);
    pxRect(ctx, x + b.facing * 18, y - 14 + bob, 3, 3, '#fff099');
  }

  // HP Bar + Overhead Level Badge
  pxRect(ctx, x - 16, y - 30, 32, 4, 'rgba(0,0,0,0.7)');
  pxRect(ctx, x - 16, y - 30, 32 * Math.max(0, b.hp / b.maxHp), 4, '#ef5b5b');
  drawLevelBadge(ctx, x, y - 33, formatStageBadge(b.realm || 0, b.tier || 0, b.level || 1), r.aura);
}

function drawWorldBarrierAndCelestials(ctx) {
  const cl = CONTINENT.left;
  const cr = CONTINENT.right;
  const ct = CONTINENT.top;
  const cb = CONTINENT.bottom;

  // Twinkling Starry Void stars outside the continent
  for (const st of state.stars) {
    if (st.x > cl - 4 && st.x < cr + 4 && st.y > ct - 4 && st.y < cb + 40) continue;
    const tw = 0.4 + 0.6 * Math.sin(state.gameTime * 2.5 + st.p);
    ctx.globalAlpha = tw;
    pxRect(ctx, st.x, st.y, st.s, st.s, st.c);
  }
  ctx.globalAlpha = 1;

  // Small Orbiting Sun & Moon above the flat floating continent
  const angle = state.worldTime * Math.PI * 2;
  const sunX = (cl + cr) / 2 + Math.cos(angle) * 660;
  const sunY = ct - 58 + Math.sin(angle) * 42;
  const moonX = (cl + cr) / 2 + Math.cos(angle + Math.PI) * 660;
  const moonY = ct - 58 + Math.sin(angle + Math.PI) * 42;

  const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 42);
  sg.addColorStop(0, 'rgba(255, 236, 148, 0.95)');
  sg.addColorStop(0.45, 'rgba(255, 190, 74, 0.45)');
  sg.addColorStop(1, 'rgba(255, 190, 74, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
  ctx.fill();
  pxRect(ctx, sunX - 9, sunY - 9, 18, 18, '#fff4b8');
  pxRect(ctx, sunX - 6, sunY - 6, 12, 12, '#ffffff');

  const mg = ctx.createRadialGradient(moonX, moonY, 3, moonX, moonY, 34);
  mg.addColorStop(0, 'rgba(190, 235, 255, 0.85)');
  mg.addColorStop(1, 'rgba(130, 195, 255, 0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
  ctx.fill();
  pxRect(ctx, moonX - 7, moonY - 7, 14, 14, '#d9f2ff');

  // Shimmering World Barrier around the floating continent
  const pulse = 0.25 + 0.15 * Math.sin(state.gameTime * 2.2);
  ctx.save();
  ctx.strokeStyle = admin.barrierBypass || state.player.realm >= 6
    ? `rgba(86, 227, 194, ${pulse * 0.7})`
    : `rgba(159, 140, 255, ${pulse + 0.15})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(cl - 2, ct - 2, cr - cl + 4, cb - ct + 4);
  ctx.restore();
}

function drawPillar(ctx, pil) {
  if (pil.hp <= 0) return;
  const x = Math.round(pil.x);
  const y = Math.round(pil.y);
  const pulse = 0.5 + 0.5 * Math.sin(state.gameTime * 5 + x);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Obsidian + Jade Lightning Pillar (Apotheosis style)
  pxRect(ctx, x - 11, y - 4, 22, 12, '#2d333b');
  pxRect(ctx, x - 8, y - 44, 16, 44, '#1b2029');
  pxRect(ctx, x - 6, y - 42, 12, 40, '#2a3240');
  pxRect(ctx, x - 2, y - 38, 4, 30, pil.color);
  // Glowing lightning orb atop pillar
  const g = ctx.createRadialGradient(x, y - 46, 2, x, y - 46, 22 + pulse * 8);
  g.addColorStop(0, pil.color + 'cc');
  g.addColorStop(1, pil.color + '00');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y - 46, 22 + pulse * 8, 0, Math.PI * 2);
  ctx.fill();
  pxRect(ctx, x - 5, y - 50, 10, 8, pil.color);
  pxRect(ctx, x - 2, y - 48, 4, 4, '#ffffff');
  // HP Bar
  pxRect(ctx, x - 16, y - 58, 32, 4, 'rgba(0,0,0,0.75)');
  pxRect(ctx, x - 16, y - 58, 32 * Math.max(0, pil.hp / pil.maxHp), 4, pil.color);
}

export function render(ctx) {
  const { viewW, viewH, dpr } = state.viewport;
  const p = state.player;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#070a14';
  ctx.fillRect(0, 0, viewW, viewH);

  const sx = (Math.random() - 0.5) * state.camera.shake;
  const sy = (Math.random() - 0.5) * state.camera.shake;
  ctx.save();
  ctx.translate(Math.round(viewW / 2 - state.camera.x + sx), Math.round(viewH / 2 - state.camera.y + sy));

  ctx.drawImage(tileCanvas, 0, 0);
  drawWorldBarrierAndCelestials(ctx);

  // Clan Protective Formation Rings
  const cy = (CONTINENT.top + CONTINENT.bottom) / 2;
  const fPulse = 0.22 + 0.1 * Math.sin(state.gameTime * 2.5);
  ctx.save();
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  if (state.pillars.some(pl => pl.clan === 'cloud' && pl.hp > 0)) {
    ctx.strokeStyle = `rgba(102, 199, 255, ${fPulse})`;
    ctx.beginPath();
    ctx.arc(CONTINENT.left + 165, cy + 30, 145, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.pillars.some(pl => pl.clan === 'crimson' && pl.hp > 0)) {
    ctx.strokeStyle = `rgba(255, 123, 84, ${fPulse})`;
    ctx.beginPath();
    ctx.arc(CONTINENT.right - 165, cy - 15, 145, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Animated pond water ripples
  for (const pond of state.ponds) {
    ctx.strokeStyle = 'rgba(180,250,255,0.28)';
    ctx.lineWidth = 2;
    const rr = (state.gameTime * 22) % 36;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, rr * 1.4, rr * 0.85, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Southern coast waves
  const waveShift = Math.sin(state.gameTime * 2.6) * 8;
  for (let wx = CONTINENT.left + 80; wx < CONTINENT.right - 80; wx += 90) {
    pxRect(ctx, wx + waveShift, CONTINENT.bottom - 52, 26, 2, 'rgba(186,248,255,0.4)');
    pxRect(ctx, wx - waveShift, CONTINENT.bottom - 28, 20, 2, 'rgba(186,248,255,0.3)');
  }

  // Sea Parting Channels (Denizi Yar!)
  for (const ss of state.seaSplits) {
    const ratio = Math.min(1, ss.life / ss.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio;
    ctx.lineCap = 'round';
    // Exposed golden-sand seabed
    ctx.strokeStyle = '#c4ae7c';
    ctx.lineWidth = ss.width * ratio;
    ctx.beginPath();
    ctx.moveTo(ss.x1, ss.y1);
    ctx.lineTo(ss.x2, ss.y2);
    ctx.stroke();
    // Foaming parted water walls
    ctx.strokeStyle = '#d4fdff';
    ctx.lineWidth = 4;
    const ang = Math.atan2(ss.y2 - ss.y1, ss.x2 - ss.x1);
    const nx = -Math.sin(ang) * (ss.width * ratio * 0.5);
    const ny = Math.cos(ang) * (ss.width * ratio * 0.5);
    ctx.beginPath();
    ctx.moveTo(ss.x1 + nx, ss.y1 + ny);
    ctx.lineTo(ss.x2 + nx, ss.y2 + ny);
    ctx.moveTo(ss.x1 - nx, ss.y1 - ny);
    ctx.lineTo(ss.x2 - nx, ss.y2 - ny);
    ctx.stroke();
    ctx.restore();
  }

  // Earth Fissures (Yeri Yar!)
  for (const f of state.fissures) {
    const ratio = Math.min(1, f.life / f.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1b1410';
    ctx.lineWidth = 8;
    ctx.beginPath();
    f.segs.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  // Sunken Spirit Treasures revealed on parted seabed
  for (const tr of state.sunkenTreasures) {
    const glow = 0.6 + 0.4 * Math.sin(state.gameTime * 6);
    const g = ctx.createRadialGradient(tr.x, tr.y, 2, tr.x, tr.y, 24);
    g.addColorStop(0, `rgba(255, 226, 122, ${glow})`);
    g.addColorStop(1, 'rgba(255, 226, 122, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, 24, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, tr.x - 8, tr.y - 6, 16, 12, '#9e6b24');
    pxRect(ctx, tr.x - 8, tr.y - 6, 16, 4, '#f6c445');
    pxRect(ctx, tr.x - 2, tr.y - 3, 4, 4, '#fff7cc');
  }

  const drawList = [];
  state.decor.forEach(d => drawList.push({ y: d.y, fn: () => drawDecor(ctx, d) }));
  state.resources.forEach(r => drawList.push({ y: r.y, fn: () => drawResource(ctx, r) }));
  state.pillars.forEach(pil => { if (pil.hp > 0) drawList.push({ y: pil.y, fn: () => drawPillar(ctx, pil) }); });
  state.entities.forEach(e => drawList.push({
    y: e.y,
    fn: () => {
      if (e.kind === 'beast') {
        drawBeast(ctx, e);
      } else if (e.kind === 'merchant') {
        drawCultivatorSprite(ctx, e.x, e.y, {
          realm: 2,
          facing: 1,
          robe: '#6b4f35',
          trim: '#e6c16e',
          blade: '#ccc',
          aura: '#ffe07a',
          step: 0,
          meditating: false,
          atkAnim: 0,
          hurt: 0,
          isPlayer: false,
          isMerchant: true,
          showBadge: false
        });
        ctx.fillStyle = '#ffe599';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TÜCCAR', e.x, e.y - 38);
      } else {
        const isC = e.clan === 'cloud';
        drawCultivatorSprite(ctx, e.x, e.y, {
          realm: e.realm || 1,
          tier: e.tier || 0,
          level: e.level || 1,
          facing: e.facing,
          robe: isC ? '#2a6296' : '#8f2929',
          trim: isC ? '#bae8ff' : '#ffd06b',
          blade: isC ? '#8fd8ff' : '#ff9955',
          aura: isC ? '#66c7ff' : '#ff6b4a',
          step: e.anim * 6,
          meditating: false,
          atkAnim: 0,
          hurt: e.hurt,
          isPlayer: false,
          showBadge: true
        });
        pxRect(ctx, e.x - 16, e.y - 33, 32, 4, 'rgba(0,0,0,0.65)');
        pxRect(ctx, e.x - 16, e.y - 33, 32 * Math.max(0, e.hp / e.maxHp), 4, isC ? '#5cc8ff' : '#ff6b52');
      }
    }
  }));

  state.afterimages.forEach(a => drawList.push({
    y: a.y - 1,
    fn: () => {
      const rr = data.realms[a.realm] || data.realms[0];
      drawCultivatorSprite(ctx, a.x, a.y, {
        realm: a.realm,
        facing: a.facing,
        robe: rr.aura,
        trim: '#fff',
        blade: rr.aura,
        aura: rr.aura,
        step: 0,
        meditating: false,
        atkAnim: 0,
        hurt: 0,
        isPlayer: false,
        alpha: (a.life / a.maxLife) * 0.42,
        showBadge: false
      });
    }
  }));

  const pr = data.realms[p.realm] || data.realms[0];
  drawList.push({
    y: p.y,
    fn: () => drawCultivatorSprite(ctx, p.x, p.y, {
      realm: p.realm,
      tier: p.tier,
      level: p.level,
      z: p.z || 0,
      facing: p.facing,
      robe: pr.robe,
      trim: pr.trim,
      blade: pr.blade,
      aura: pr.aura,
      step: p.stepPhase,
      meditating: p.meditating,
      atkAnim: p.atkAnim,
      hurt: p.hurtTimer,
      isPlayer: true,
      showBadge: true
    })
  });

  drawList.sort((a, b) => a.y - b.y);
  drawList.forEach(i => i.fn());

  // Ranged Crescent Sword Wave Projectiles
  for (const proj of state.projectiles) {
    const ratio = proj.life / proj.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.4);
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.ang);
    ctx.strokeStyle = proj.aura;
    ctx.lineWidth = proj.heavy ? 8 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = proj.heavy ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(2, 0, proj.radius * 0.92, -0.9, 0.9);
    ctx.stroke();
    ctx.restore();
  }

  for (const s of state.slashes) {
    const ratio = s.life / s.maxLife;
    ctx.save();
    ctx.globalAlpha = ratio;
    if (s.ring) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 6 * ratio;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * (1.2 - ratio * 0.6), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = (7 + Math.min(18, p.realm * 1.8)) * ratio;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * 0.85, s.angle - 1.05, s.angle + 1.05);
      ctx.stroke();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3 * ratio;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * 0.88, s.angle - 0.85, s.angle + 0.85);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const l of state.lightnings) {
    ctx.save();
    ctx.globalAlpha = l.life / l.maxLife;
    ctx.strokeStyle = l.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    l.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    pxRect(ctx, pt.x, pt.y, pt.size, pt.size, pt.color);
  }
  ctx.globalAlpha = 1;

  if (admin.debugOverlay) {
    ctx.strokeStyle = 'rgba(255,255,0,0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, data.realms[p.realm].waveSize + 24, 0, Math.PI * 2);
    ctx.stroke();
    for (const e of state.entities) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.textAlign = 'center';
  for (const f of state.floatingTexts) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = f.big ? 'bold 13px monospace' : 'bold 11px monospace';
    ctx.fillStyle = '#000';
    ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  const nightAmt = admin.nightMode ? 0.42 : Math.max(0, Math.sin(state.worldTime * Math.PI * 2 - Math.PI) * 0.28);
  if (nightAmt > 0.01) {
    ctx.fillStyle = `rgba(10,18,36,${nightAmt})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  if (state.regressAnim > 0) {
    ctx.save();
    ctx.translate(viewW / 2, viewH / 2);
    ctx.rotate(-state.regressAnim * 6);
    ctx.strokeStyle = `rgba(126,232,255,${state.regressAnim})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 160 * state.regressAnim, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(246,196,69,${state.regressAnim})`;
    ctx.beginPath();
    ctx.arc(0, 0, 95 * state.regressAnim, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (state.camera.flash > 0.01) {
    ctx.fillStyle = state.camera.flashColor;
    ctx.globalAlpha = state.camera.flash * 0.65;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.globalAlpha = 1;
  }
}
