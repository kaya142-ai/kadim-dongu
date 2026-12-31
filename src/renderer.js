import { data, admin, state } from './state.js';
import { tileCanvas } from './world.js';

function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawDecor(ctx, d) {
  const x = Math.round(d.x);
  const y = Math.round(d.y);
  const sway = Math.sin(state.gameTime * 2 + d.phase) * 2;
  if (d.type === 'pine') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, x - 4, y - 10, 8, 16, '#4f3524');
    pxRect(ctx, x - 18 + sway * 0.3, y - 18, 36, 12, '#1d4731');
    pxRect(ctx, x - 14 + sway * 0.5, y - 28, 28, 12, '#275c3e');
    pxRect(ctx, x - 10 + sway * 0.8, y - 38, 20, 12, '#34754d');
    pxRect(ctx, x - 5 + sway, y - 46, 10, 10, '#4d9666');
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
    }
  } else if (d.type === 'lantern') {
    pxRect(ctx, x - 5, y - 16, 10, 20, '#6a7268');
    pxRect(ctx, x - 7, y - 20, 14, 4, '#889184');
    pxRect(ctx, x - 3, y - 13, 6, 6, '#ffe082');
    const g = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 36);
    g.addColorStop(0, 'rgba(255,220,120,0.32)');
    g.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y - 10, 36, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.type === 'banner_cloud' || d.type === 'banner_crimson') {
    const col = d.type === 'banner_cloud' ? '#3a89d6' : '#c73a3a';
    const trim = d.type === 'banner_cloud' ? '#b8e8ff' : '#ffd26b';
    pxRect(ctx, x - 2, y - 52, 4, 56, '#59422e');
    pxRect(ctx, x - 14, y - 48, 28, 3, trim);
    pxRect(ctx, x - 12, y - 45, 24 + sway, 26, col);
    pxRect(ctx, x - 8 + sway * 0.4, y - 38, 16, 12, trim);
  } else if (d.type === 'stall') {
    pxRect(ctx, x - 32, y - 12, 64, 18, '#664329');
    pxRect(ctx, x - 32, y - 36, 4, 28, '#4a2f1b');
    pxRect(ctx, x + 28, y - 36, 4, 28, '#4a2f1b');
    for (let i = 0; i < 6; i++) {
      pxRect(ctx, x - 36 + i * 12, y - 42, 12, 12, i % 2 === 0 ? '#a83c3c' : '#e8dec5');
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
    const g = ctx.createRadialGradient(x, y, 4, x, y, 42 + pulse * 10);
    g.addColorStop(0, 'rgba(110,250,235,0.48)');
    g.addColorStop(1, 'rgba(86,227,194,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 42 + pulse * 10, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, x - 12, y - 4, 24, 12, '#3d5459');
    pxRect(ctx, x - 8, y - 22 - pulse * 2, 10, 22, '#4ee3d5');
    pxRect(ctx, x - 4, y - 28 - pulse * 3, 6, 26, '#b8fff8');
    pxRect(ctx, x + 4, y - 15 - pulse * 2, 7, 15, '#2fa3b8');
  } else if (r.type === 'herb' && r.amt > 0) {
    pxRect(ctx, x - 4, y - 8, 8, 10, '#2e7d47');
    pxRect(ctx, x - 8, y - 12 - pulse, 6, 6, '#62e089');
    pxRect(ctx, x + 2, y - 14 - pulse, 6, 6, '#62e089');
    pxRect(ctx, x - 2, y - 16 - pulse, 4, 6, '#bfffd1');
  } else if (r.type === 'mine' && r.amt > 0) {
    pxRect(ctx, x - 14, y - 10, 28, 18, '#4e5552');
    pxRect(ctx, x - 10, y - 16, 20, 10, '#68736e');
    pxRect(ctx, x - 8, y - 12, 6, 6, '#6de0ff');
    pxRect(ctx, x + 3, y - 8, 5, 5, '#b6f7ff');
  }
}

function drawCultivatorSprite(ctx, x, y, opts) {
  const {
    realm,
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
    isMerchant = false
  } = opts;
  const r = data.realms[Math.min(realm, data.realms.length - 1)];
  ctx.save();
  ctx.globalAlpha = alpha;
  const hoverY = (isPlayer && r.hover) ? Math.sin(state.gameTime * 3.8) * 4 - 6 : 0;
  const bob = meditating ? 0 : Math.sin(step) * 1.6;
  const px = Math.round(x);
  const py = Math.round(y + hoverY + bob);

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, isPlayer && r.lotus ? 18 : 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isPlayer && realm >= 1) {
    const rad = 22 + realm * 7 + (0.5 + 0.5 * Math.sin(state.gameTime * 4)) * 4;
    const g = ctx.createRadialGradient(px, py - 8, 4, px, py - 8, rad);
    g.addColorStop(0, aura + '55');
    g.addColorStop(1, aura + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py - 8, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  if (isPlayer && realm >= 2) {
    ctx.strokeStyle = aura;
    ctx.lineWidth = realm >= 4 ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.ellipse(px, y + 9, 17 + realm * 3, 7 + realm, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (isPlayer && r.lotus) {
    for (let i = 0; i < 6; i++) {
      const a = state.gameTime * 1.6 + (i / 6) * Math.PI * 2;
      pxRect(ctx, px + Math.cos(a) * 18 - 4, y + 8 + Math.sin(a) * 7 - 3, 8, 5, aura);
      pxRect(ctx, px + Math.cos(a) * 18 - 2, y + 8 + Math.sin(a) * 7 - 2, 4, 3, '#fff6cc');
    }
  }
  if (isPlayer && realm >= 3) {
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py - 14, 15 + (realm - 3) * 3, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4 + (realm - 3) * 2; i++) {
      const a = -state.gameTime * 1.8 + (i / (4 + (realm - 3) * 2)) * Math.PI * 2;
      pxRect(
        ctx,
        px + Math.cos(a) * (15 + (realm - 3) * 3) - 2,
        py - 14 + Math.sin(a) * (15 + (realm - 3) * 3) - 2,
        4,
        4,
        aura
      );
    }
  }
  if (isPlayer && r.orbitSwords > 0) {
    for (let i = 0; i < r.orbitSwords; i++) {
      const a = state.gameTime * 2.8 + (i / r.orbitSwords) * Math.PI * 2;
      const sx = px + Math.cos(a) * (24 + realm * 2);
      const sy = py - 10 + Math.sin(a) * 12;
      pxRect(ctx, sx - 2, sy - 7, 4, 13, blade);
      pxRect(ctx, sx - 4, sy + 2, 8, 2, trim);
    }
  }

  const bodyCol = hurt > 0 ? '#ffffff' : robe;
  const trimCol = hurt > 0 ? '#ffd0d0' : trim;
  if (meditating) {
    pxRect(ctx, px - 10, py + 2, 20, 7, bodyCol);
    pxRect(ctx, px - 8, py + 7, 16, 2, trimCol);
  } else {
    const lo = Math.sin(step) * 3;
    pxRect(ctx, px - 6, py + 3 + lo, 5, 7, '#222826');
    pxRect(ctx, px + 1, py + 3 - lo, 5, 7, '#222826');
  }
  pxRect(ctx, px - 8, py - 10, 16, 15, bodyCol);
  pxRect(ctx, px - 2, py - 10, 4, 14, trimCol);
  pxRect(ctx, px - 8, py - 2, 16, 3, trimCol);
  pxRect(ctx, px - 3, py - 3, 6, 4, '#56e3c2');
  pxRect(ctx, px - 11, py - 9, 4, 10, bodyCol);
  pxRect(ctx, px + 7, py - 9, 4, 10, bodyCol);
  pxRect(ctx, px - 5, py - 21, 10, 11, hurt > 0 ? '#fff' : '#f2d2b6');
  const ex = facing > 0 ? 1 : -3;
  pxRect(ctx, px + ex, py - 16, 2, 2, '#1d2224');
  pxRect(ctx, px + ex + 3, py - 16, 2, 2, '#1d2224');
  if (isMerchant) {
    pxRect(ctx, px - 13, py - 23, 26, 4, '#d1ab62');
    pxRect(ctx, px - 9, py - 26, 18, 4, '#b88f46');
    pxRect(ctx, px - 5, py - 29, 10, 3, '#967031');
  } else {
    pxRect(ctx, px - 6, py - 24, 12, 5, '#1e2226');
    pxRect(ctx, px - 4, py - 27, 8, 4, '#24292e');
    pxRect(ctx, px - 6, py - 21, 12, 2, trimCol);
    pxRect(ctx, px - facing * 8, py - 21 + Math.sin(state.gameTime * 6) * 2, 4, 9, aura);
  }
  if (!isMerchant && !meditating) {
    ctx.save();
    ctx.translate(px + facing * 9, py - 5);
    ctx.rotate(atkAnim > 0 ? facing * 1.1 : facing * -0.35);
    pxRect(ctx, -2, -16, 4, 18, blade);
    pxRect(ctx, -4, 0, 8, 3, trimCol);
    pxRect(ctx, -1.5, 3, 3, 5, '#473021');
    ctx.restore();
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
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(x, y + 9, d.radius, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (b.btype === 'fox') {
    const tw = Math.sin(state.gameTime * 7 + b.anim) * 3;
    pxRect(ctx, x - b.facing * 12, y - 6 + tw, 10, 8, acc);
    pxRect(ctx, x - 8, y - 5 + bob, 16, 11, col);
    pxRect(ctx, x + b.facing * 3, y - 13 + bob, 9, 9, col);
    pxRect(ctx, x + b.facing * 4, y - 17 + bob, 3, 4, acc);
    pxRect(ctx, x + b.facing * 8, y - 10 + bob, 2, 2, '#1f2426');
  } else if (b.btype === 'serpent') {
    for (let s = 3; s >= 0; s--) {
      pxRect(ctx, x - b.facing * s * 6 - 5, y + Math.sin(state.gameTime * 8 + s + b.anim) * 4 - 5, 10, 10, s % 2 === 0 ? col : acc);
    }
    pxRect(ctx, x + b.facing * 6, y - 10 + bob, 10, 8, col);
    pxRect(ctx, x + b.facing * 12, y - 8 + bob, 2, 2, '#ffdb4d');
  } else if (b.btype === 'tortoise') {
    pxRect(ctx, x - 14, y - 10, 28, 16, col);
    pxRect(ctx, x - 10, y - 14, 20, 6, '#43544e');
    pxRect(ctx, x - 6, y - 8, 12, 4, acc);
    pxRect(ctx, x + b.facing * 12, y - 3, 8, 7, '#6d8278');
  } else if (b.btype === 'tiger') {
    pxRect(ctx, x - 14, y - 9 + bob, 28, 15, col);
    pxRect(ctx, x - 8, y - 9 + bob, 4, 14, '#3d1c0c');
    pxRect(ctx, x + 2, y - 9 + bob, 4, 14, '#3d1c0c');
    pxRect(ctx, x + b.facing * 9, y - 16 + bob, 12, 12, col);
    pxRect(ctx, x + b.facing * 8, y - 19 + bob, 14, 4, acc);
  }
  pxRect(ctx, x - 14, y - 28, 28, 4, 'rgba(0,0,0,0.65)');
  pxRect(ctx, x - 14, y - 28, 28 * Math.max(0, b.hp / b.maxHp), 4, '#ef5b5b');
}

export function render(ctx) {
  const { viewW, viewH, dpr } = state.viewport;
  const p = state.player;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0e1a14';
  ctx.fillRect(0, 0, viewW, viewH);

  const sx = (Math.random() - 0.5) * state.camera.shake;
  const sy = (Math.random() - 0.5) * state.camera.shake;
  ctx.save();
  ctx.translate(Math.round(viewW / 2 - state.camera.x + sx), Math.round(viewH / 2 - state.camera.y + sy));
  ctx.drawImage(tileCanvas, 0, 0);

  for (const pond of state.ponds) {
    ctx.strokeStyle = 'rgba(180,250,255,0.28)';
    ctx.lineWidth = 2;
    const rr = (state.gameTime * 22) % 36;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, rr * 1.4, rr * 0.85, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const drawList = [];
  state.decor.forEach(d => drawList.push({ y: d.y, fn: () => drawDecor(ctx, d) }));
  state.resources.forEach(r => drawList.push({ y: r.y, fn: () => drawResource(ctx, r) }));
  state.entities.forEach(e => drawList.push({
    y: e.y,
    fn: () => {
      if (e.kind === 'beast') {
        drawBeast(ctx, e);
      } else if (e.kind === 'merchant') {
        drawCultivatorSprite(ctx, e.x, e.y, {
          realm: 0,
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
          isMerchant: true
        });
        ctx.fillStyle = '#ffe599';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TÜCCAR', e.x, e.y - 34);
      } else {
        const isC = e.clan === 'cloud';
        drawCultivatorSprite(ctx, e.x, e.y, {
          realm: 2,
          facing: e.facing,
          robe: isC ? '#2a6296' : '#8f2929',
          trim: isC ? '#bae8ff' : '#ffd06b',
          blade: isC ? '#8fd8ff' : '#ff9955',
          aura: isC ? '#66c7ff' : '#ff6b4a',
          step: e.anim * 6,
          meditating: false,
          atkAnim: 0,
          hurt: e.hurt,
          isPlayer: false
        });
        pxRect(ctx, e.x - 14, e.y - 34, 28, 4, 'rgba(0,0,0,0.65)');
        pxRect(ctx, e.x - 14, e.y - 34, 28 * Math.max(0, e.hp / e.maxHp), 4, isC ? '#5cc8ff' : '#ff6b52');
      }
    }
  }));

  state.afterimages.forEach(a => drawList.push({
    y: a.y - 1,
    fn: () => {
      const rr = data.realms[a.realm];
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
        alpha: (a.life / a.maxLife) * 0.45
      });
    }
  }));

  const pr = data.realms[p.realm];
  drawList.push({
    y: p.y,
    fn: () => drawCultivatorSprite(ctx, p.x, p.y, {
      realm: p.realm,
      facing: p.facing,
      robe: pr.robe,
      trim: pr.trim,
      blade: pr.blade,
      aura: pr.aura,
      step: p.stepPhase,
      meditating: p.meditating,
      atkAnim: p.atkAnim,
      hurt: p.hurtTimer,
      isPlayer: true
    })
  });

  drawList.sort((a, b) => a.y - b.y);
  drawList.forEach(i => i.fn());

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
      ctx.lineWidth = (7 + p.realm * 2) * ratio;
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
