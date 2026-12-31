import { ensureAudio, sfx } from './audio.js';
import {
  WORLD_W,
  WORLD_H,
  CONTINENT,
  TIER_ROMAN,
  data,
  meta,
  admin,
  state,
  saveMeta,
  maxHpFor,
  maxQiFor,
  atkFor,
  qiRateMultiplier
} from './state.js';
import { spawnBeast } from './world.js';

let uiHooks = {
  updateHUD: () => {},
  openTrade: () => {},
  renderBag: () => {},
  openRegressionModal: () => {}
};

export function registerUIHooks(hooks) {
  uiHooks = { ...uiHooks, ...hooks };
}

export function addLog(msg) {
  state.logs.unshift({ msg, t: 7 });
  if (state.logs.length > 3) state.logs.pop();
  const box = document.getElementById('log-box');
  if (box) box.innerHTML = state.logs.map(l => `<div class="log-line">${l.msg}</div>`).join('');
}

export function showBanner(title, sub = '', color = '#f6c445') {
  const b = document.getElementById('banner');
  if (!b) return;
  b.style.borderColor = color;
  b.style.color = color;
  b.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
  b.classList.add('show');
  state.bannerTimer = 2.4;
}

export function floatText(x, y, text, color = '#fff', big = false) {
  state.floatingTexts.push({
    x,
    y,
    text,
    color,
    vy: big ? -48 : -34,
    life: big ? 1.3 : 0.85,
    maxLife: big ? 1.3 : 0.85,
    big
  });
}

export function spawnBurst(x, y, color, count = 12, speed = 80, life = 0.5, size = 3) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.3 + Math.random() * 0.9) * speed;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 12,
      color,
      life: life * (0.6 + Math.random() * 0.7),
      maxLife: life * 1.3,
      size: size + (Math.random() < 0.35 ? 1 : 0)
    });
  }
}

export function spawnLightning(x, y, color = '#fff6b8') {
  const pts = [];
  let cx = x + (Math.random() - 0.5) * 40;
  let cy = y - 220;
  pts.push({ x: cx, y: cy });
  for (let i = 1; i <= 7; i++) {
    cx += (Math.random() - 0.5) * 28;
    cy += 32;
    pts.push({ x: cx, y: cy });
  }
  pts[pts.length - 1] = { x, y };
  state.lightnings.push({ pts, color, life: 0.36, maxLife: 0.36 });
  state.camera.shake = Math.max(state.camera.shake, 10);
  state.camera.flash = 0.32;
  state.camera.flashColor = color;
  spawnBurst(x, y, color, 20, 140, 0.55, 4);
  sfx('thunder', state.player.realm);
}

export function gainQi(amount, show = false) {
  if (amount <= 0) return;
  const p = state.player;
  const final = amount * qiRateMultiplier();
  p.qi = Math.min(p.maxQi * 1.25, p.qi + final);
  if (show) floatText(p.x, p.y - 26, `+${Math.round(final)} Qi`, '#56e3c2');
}

export function setRealmStage(realm, tier = 0, level = 1, fx = true) {
  const p = state.player;
  p.realm = Math.max(0, Math.min(data.realms.length - 1, realm));
  p.tier = Math.max(0, Math.min(3, tier));
  p.level = Math.max(1, Math.min(9, level));
  p.maxHp = maxHpFor(p.realm, p.tier, p.level);
  p.hp = p.maxHp;
  p.maxQi = maxQiFor(p.realm, p.tier, p.level);
  p.qi = 0;
  p.maxAge = Math.max(p.maxAge, data.realms[p.realm].lifespan + meta.perks.long_life * 15);
  if (p.realm > p.lifeMaxRealm) p.lifeMaxRealm = p.realm;

  const isNewBest =
    p.realm > meta.bestRealm ||
    (p.realm === meta.bestRealm && p.tier > meta.bestTier) ||
    (p.realm === meta.bestRealm && p.tier === meta.bestTier && p.level > meta.bestLevel);
  if (isNewBest) {
    meta.bestRealm = p.realm;
    meta.bestTier = p.tier;
    meta.bestLevel = p.level;
    saveMeta();
  }

  if (fx) {
    const r = data.realms[p.realm];
    const isMajor = p.tier === 0 && p.level === 1 && p.realm > 0;
    if (isMajor || p.level === 1) {
      spawnLightning(p.x, p.y, r.aura);
      state.slashes.push({
        x: p.x,
        y: p.y,
        angle: 0,
        radius: 50 + p.realm * 14,
        color: r.aura,
        life: 0.42,
        maxLife: 0.42,
        ring: true
      });
      state.hitstop = 0.06;
      sfx('break', p.realm);
      showBanner(
        `A${r.num} ${r.name} · ${TIER_ROMAN[p.tier]}-${p.level}!`,
        `Saldırı: ${atkFor()} · Ömür: ${p.maxAge >= 999999 ? 'Sonsuz' : p.maxAge + ' yıl'}`,
        r.aura
      );
      addLog(`⚡ A${r.num} ${r.name} (${TIER_ROMAN[p.tier]}-${p.level})`);
    } else {
      spawnBurst(p.x, p.y, r.aura, 18, 120, 0.55, 3);
      sfx('qi', p.realm);
      floatText(p.x, p.y - 34, `Seviye ${TIER_ROMAN[p.tier]}-${p.level}!`, r.aura, true);
    }
  }
  uiHooks.updateHUD();
}

// Keep backward-compatible alias
export function setRealm(realm, tier = 0, fx = true) {
  setRealmStage(realm, tier, 1, fx);
}

export function tryBreakthrough(force = false) {
  const p = state.player;
  if (!force && !admin.infQi && p.qi < p.maxQi) {
    floatText(p.x, p.y - 28, p.level === 9 ? 'Darboğaz: Qi Doldur!' : 'Yetersiz Qi!', '#ff8585');
    return;
  }
  let nr = p.realm;
  let nt = p.tier;
  let nl = p.level + 1;
  let major = false;
  let tierUp = false;

  if (nl > 9) {
    nl = 1;
    nt++;
    tierUp = true;
    if (nt > 3) {
      if (nr >= data.realms.length - 1) {
        p.qi = 0;
        meta.insight += 150;
        p.lifeEarnedInsight += 150;
        saveMeta();
        spawnLightning(p.x, p.y, '#ffffff');
        showBanner('DAO ZİRVESİ!', '+150 İdrak kazandın!', '#ffffff');
        uiHooks.updateHUD();
        return;
      }
      nr++;
      nt = 0;
      major = true;
    }
  }

  const insightGain = major ? (nr * 28 + 18) : tierUp ? (nr * 8 + 6) : Math.max(1, nr + 1);
  meta.insight += insightGain;
  p.lifeEarnedInsight += insightGain;
  saveMeta();
  setRealmStage(nr, nt, nl, true);

  if (major) {
    setTimeout(() => spawnLightning(p.x - 28, p.y + 8, data.realms[p.realm].aura), 150);
    setTimeout(() => spawnLightning(p.x + 28, p.y - 6, '#fff'), 300);
    for (const e of state.entities) {
      if (e.kind === 'merchant') continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < 180) {
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(a) * 52;
        e.y += Math.sin(a) * 52;
        e.hp -= atkFor() * 1.5;
        e.hurt = 0.25;
      }
    }
  }
  floatText(p.x, p.y - 46, `+${insightGain} İdrak`, '#8ee8ff', major || tierUp);
}

export function triggerRegression(reason = 'Zaman Döngüsü') {
  if (state.pendingRegress) return;
  const p = state.player;
  state.pendingRegress = true;
  p.meditating = false;
  state.regressAnim = 1.0;
  state.camera.flash = 0.48;
  state.camera.flashColor = '#7de8ff';
  sfx('regress', p.realm);
  const bonus = Math.round(p.lifeYears * 0.45 + p.lifeMaxRealm * 16 + p.tier * 4);
  meta.insight += bonus;
  p.lifeEarnedInsight += bonus;
  saveMeta();
  addLog(`↺ Regresyon (${reason}) +${bonus} İdrak`);
  setTimeout(() => {
    uiHooks.openRegressionModal(reason);
    uiHooks.updateHUD();
  }, 340);
}

export function doAttack() {
  const p = state.player;
  if (p.atkCd > 0) return;
  ensureAudio();
  p.meditating = false;
  p.atkCd = Math.max(0.14, 0.35 - p.realm * 0.016);
  p.atkAnim = 0.22;
  const r = data.realms[p.realm];
  const ang = Math.atan2(p.dirY || 0, p.dirX || p.facing);
  const range = r.waveSize + 24;
  state.slashes.push({
    x: p.x + Math.cos(ang) * 14,
    y: p.y + Math.sin(ang) * 14,
    angle: ang,
    radius: range,
    color: r.blade,
    life: 0.22 + Math.min(0.18, p.realm * 0.015),
    maxLife: 0.22 + Math.min(0.18, p.realm * 0.015),
    ring: false
  });
  if (p.realm >= 2) {
    spawnBurst(
      p.x + Math.cos(ang) * range * 0.55,
      p.y + Math.sin(ang) * range * 0.55,
      r.aura,
      6 + Math.min(18, p.realm * 2),
      75,
      0.32,
      3
    );
  }
  sfx('slash', p.realm);

  const dmgBase = admin.oneHit ? 9999999 : atkFor();
  let hitAny = false;
  for (const e of state.entities) {
    if (e.kind === 'merchant') continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= range + e.radius) {
      const dot = (dx * Math.cos(ang) + dy * Math.sin(ang)) / (dist || 1);
      if (dot > -0.25 || dist < 34) {
        hitAny = true;
        const crit = Math.random() < (0.14 + p.swordIntent * 0.04);
        const dmg = Math.round(dmgBase * (crit ? 1.65 : 1));
        e.hp -= dmg;
        e.hurt = 0.22;
        if (e.kind === 'clan') e.hostile = true;
        const push = 16 + Math.min(28, p.realm * 3);
        e.x += (dx / (dist || 1)) * push;
        e.y += (dy / (dist || 1)) * push;
        spawnBurst(e.x, e.y, crit ? '#ffe26a' : r.aura, crit ? 14 : 8, 95, 0.35, 3);
        floatText(e.x, e.y - 22, crit ? `${dmg}!` : `${dmg}`, crit ? '#ffe26a' : '#ff9898', crit);
      }
    }
  }
  for (const res of state.resources) {
    if (res.type !== 'vein' && res.amt > 0 && Math.hypot(res.x - p.x, res.y - p.y) < range + 14) {
      harvestResource(res);
    }
  }
  if (hitAny) {
    sfx('hit', p.realm);
    state.camera.shake = Math.max(state.camera.shake, 3 + Math.min(9, p.realm * 0.9));
    if (p.realm >= 3) state.hitstop = 0.03;
  }
}

export function harvestResource(res) {
  if (res.amt <= 0) return;
  const p = state.player;
  res.amt--;
  if (res.amt <= 0) res.respawn = 18;
  if (res.type === 'herb') {
    p.inv.herb++;
    gainQi(6);
    spawnBurst(res.x, res.y, '#6ef09c', 8, 55, 0.4, 3);
    floatText(res.x, res.y - 16, '+1 Ruhsal Ot', '#7ff5aa');
    sfx('qi', p.realm);
  } else if (res.type === 'mine') {
    const g = 4 + Math.floor(Math.random() * 4) + p.realm * 3;
    p.stones += g;
    spawnBurst(res.x, res.y, '#80e6ff', 10, 65, 0.4, 3);
    floatText(res.x, res.y - 16, `+${g}D Taş`, '#8ee8ff');
    sfx('coin', p.realm);
  }
  uiHooks.updateHUD();
}

export function doDash() {
  const p = state.player;
  if (p.dashCd > 0) return;
  ensureAudio();
  p.meditating = false;
  p.dashCd = Math.max(0.35, 0.88 - p.realm * 0.045);
  p.dashTimer = 0.16;
  const dx = p.dirX || p.facing;
  const dy = p.dirY || 0;
  const len = Math.hypot(dx, dy) || 1;
  const spd = 330 + p.realm * 26;
  p.dashVx = (dx / len) * spd;
  p.dashVy = (dy / len) * spd;
  spawnBurst(p.x, p.y, data.realms[p.realm].aura, 10, 90, 0.35, 3);
  sfx('slash', p.realm);
}

export function useItem(id) {
  const p = state.player;
  const it = data.items.find(i => i.id === id);
  if (!it || (p.inv[id] || 0) <= 0) return;
  p.inv[id]--;
  if (id === 'herb') {
    gainQi(22, true);
    p.hp = Math.min(p.maxHp, p.hp + 18);
  } else if (id === 'qi_pill') {
    gainQi(90, true);
    p.hp = Math.min(p.maxHp, p.hp + 45);
    spawnBurst(p.x, p.y, '#56e3c2', 14, 90, 0.5, 3);
  } else if (id === 'foundation_elixir') {
    gainQi(340, true);
    p.hp = Math.min(p.maxHp, p.hp + 140);
    spawnBurst(p.x, p.y, '#4bb6ff', 22, 110, 0.6, 4);
  } else if (id === 'longevity_pill') {
    p.maxAge += 25;
    floatText(p.x, p.y - 30, '+25 Yıl Ömür!', '#ffcf70', true);
  } else if (id === 'sword_manual') {
    p.swordIntent++;
    floatText(p.x, p.y - 30, 'Kılıç Niyeti +1!', '#ffe27a', true);
  }
  sfx('qi', p.realm);
  uiHooks.renderBag();
  uiHooks.updateHUD();
}

export function update(dtRaw) {
  const p = state.player;
  state.gameTime += dtRaw;
  if (state.hitstop > 0) {
    state.hitstop -= dtRaw;
    return;
  }
  const dt = dtRaw * Math.min(admin.timeScale, 8);
  if (state.bannerTimer > 0) {
    state.bannerTimer -= dtRaw;
    if (state.bannerTimer <= 0) {
      const b = document.getElementById('banner');
      if (b) b.classList.remove('show');
    }
  }
  if (state.barrierWarnCd > 0) state.barrierWarnCd -= dtRaw;
  if (state.camera.shake > 0) state.camera.shake = Math.max(0, state.camera.shake - dtRaw * 28);
  if (state.camera.flash > 0) state.camera.flash = Math.max(0, state.camera.flash - dtRaw * 1.4);
  if (state.regressAnim > 0) state.regressAnim = Math.max(0, state.regressAnim - dtRaw * 1.1);
  if (admin.autoCycle) state.worldTime = (state.worldTime + dtRaw * 0.012 * Math.min(admin.timeScale, 10)) % 1;

  if (!admin.freezeAge && !state.pendingRegress && p.maxAge < 999999) {
    const yrs = dtRaw * admin.timeScale * 0.25;
    p.age += yrs;
    p.lifeYears += yrs;
    if (p.age >= p.maxAge) triggerRegression('Ömrün sona erdi');
  }

  let ix = 0;
  let iy = 0;
  if (state.keys['KeyW'] || state.keys['ArrowUp']) iy -= 1;
  if (state.keys['KeyS'] || state.keys['ArrowDown']) iy += 1;
  if (state.keys['KeyA'] || state.keys['ArrowLeft']) ix -= 1;
  if (state.keys['KeyD'] || state.keys['ArrowRight']) ix += 1;
  if (state.joy.active) {
    ix = state.joy.dx;
    iy = state.joy.dy;
  }

  if (admin.autoBattle && ix === 0 && iy === 0) {
    let nearest = null;
    let nd = 9999;
    for (const e of state.entities) {
      if (e.kind === 'beast' || (e.kind === 'clan' && (e.hostile || admin.clanWar))) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < nd) {
          nd = d;
          nearest = e;
        }
      }
    }
    if (nearest) {
      ix = (nearest.x - p.x) / (nd || 1);
      iy = (nearest.y - p.y) / (nd || 1);
      if (nd < data.realms[p.realm].waveSize + 20) doAttack();
    }
  }

  let nearVein = false;
  for (const r of state.resources) {
    if (r.type === 'vein' && Math.hypot(r.x - p.x, r.y - p.y) < 92) {
      nearVein = true;
      break;
    }
  }

  const ilen = Math.hypot(ix, iy);
  if (p.dashTimer > 0) {
    p.dashTimer -= dtRaw;
    p.x += p.dashVx * dtRaw;
    p.y += p.dashVy * dtRaw;
    if (p.realm >= 2 && Math.random() < 0.85) {
      state.afterimages.push({ x: p.x, y: p.y, facing: p.facing, realm: p.realm, life: 0.25, maxLife: 0.25 });
    }
  } else if (ilen > 0.08) {
    p.meditating = false;
    const nx = ix / Math.max(1, ilen);
    const ny = iy / Math.max(1, ilen);
    const spd = data.realms[p.realm].spd;
    p.x += nx * spd * dtRaw;
    p.y += ny * spd * dtRaw;
    p.dirX = nx;
    p.dirY = ny;
    if (Math.abs(nx) > 0.15) p.facing = nx > 0 ? 1 : -1;
    p.stepPhase += dtRaw * 11;
  }

  // World Barrier enforcement: Alem 7+ (realm >= 6) or Admin barrierBypass can fly out into the Starry Void
  const canCrossBarrier = p.realm >= 6 || admin.barrierBypass;
  if (!canCrossBarrier) {
    let hitBarrier = false;
    if (p.x < CONTINENT.left + 12) { p.x = CONTINENT.left + 12; hitBarrier = true; }
    if (p.x > CONTINENT.right - 12) { p.x = CONTINENT.right - 12; hitBarrier = true; }
    if (p.y < CONTINENT.top + 12) { p.y = CONTINENT.top + 12; hitBarrier = true; }
    if (p.y > CONTINENT.bottom - 12) { p.y = CONTINENT.bottom - 12; hitBarrier = true; }
    if (hitBarrier && state.barrierWarnCd <= 0) {
      state.barrierWarnCd = 2.2;
      floatText(p.x, p.y - 30, 'Dünya Bariyeri (Alem 7+ gerekir)', '#9f8cff', true);
      spawnBurst(p.x, p.y, '#9f8cff', 10, 70, 0.35, 3);
    }
  } else {
    p.x = Math.max(24, Math.min(WORLD_W - 24, p.x));
    p.y = Math.max(24, Math.min(WORLD_H - 24, p.y));
  }

  if (p.atkCd > 0) p.atkCd -= dtRaw;
  if (p.atkAnim > 0) p.atkAnim -= dtRaw;
  if (p.dashCd > 0) p.dashCd -= dtRaw;
  if (p.hurtTimer > 0) p.hurtTimer -= dtRaw;

  // Deliberately slower, authentic meditation curve (scales with realm, root quality, and Qi veins)
  if (admin.infQi) p.qi = p.maxQi;
  if (p.meditating) {
    const baseRate = 2.2 * Math.pow(1.9, p.realm);
    gainQi(baseRate * (nearVein ? 3.2 : 1.0) * dt);
    p.hp = Math.min(p.maxHp, p.hp + (3 + p.maxHp * 0.03) * dt);
    if (Math.random() < 0.32) {
      const a = Math.random() * Math.PI * 2;
      const dist = 36 + Math.random() * 44;
      state.particles.push({
        x: p.x + Math.cos(a) * dist,
        y: p.y + Math.sin(a) * dist,
        vx: -Math.cos(a) * 65,
        vy: -Math.sin(a) * 65,
        color: nearVein ? '#7ef9ff' : data.realms[p.realm].aura,
        life: 0.45,
        maxLife: 0.45,
        size: 3
      });
    }
    if (state.gameTime - state.lastQiSfx > 0.55) {
      sfx('qi', p.realm);
      state.lastQiSfx = state.gameTime;
    }
  } else if (nearVein) {
    gainQi(0.8 * Math.pow(1.8, p.realm) * dt);
  }

  if (p.realm >= 2 && Math.random() < Math.min(0.65, 0.12 * p.realm)) {
    state.particles.push({
      x: p.x + (Math.random() - 0.5) * 28,
      y: p.y + (Math.random() - 0.5) * 24,
      vx: (Math.random() - 0.5) * 14,
      vy: -22 - Math.random() * 18,
      color: data.realms[p.realm].aura,
      life: 0.55,
      maxLife: 0.55,
      size: 2
    });
  }

  for (const r of state.resources) {
    if (r.type !== 'vein' && r.amt <= 0) {
      r.respawn -= dt;
      if (r.respawn <= 0) r.amt = r.maxAmt;
    }
  }

  const deadIds = new Set();
  for (const e of state.entities) {
    if (e.kind === 'merchant') {
      e.anim += dtRaw;
      continue;
    }
    e.anim += dtRaw;
    if (e.hurt > 0) e.hurt -= dtRaw;
    if (e.cd > 0) e.cd -= dtRaw;
    if (e.hp <= 0) {
      deadIds.add(e.id);
      p.stones += e.stones || 5;
      if (e.herbs) p.inv.herb += e.herbs;
      meta.insight += e.insight || 6;
      p.lifeEarnedInsight += e.insight || 6;
      p.lifeBeasts++;
      meta.totalBeasts++;
      saveMeta();
      spawnBurst(e.x, e.y, '#ffe27a', 18, 120, 0.55, 3);
      floatText(e.x, e.y - 20, `+${e.stones}D +${e.insight} İdrak`, '#ffe27a', true);
      addLog(`⚔ ${e.name} yenildi!`);
      sfx('coin', p.realm);
      continue;
    }
    let target = null;
    let td = 9999;
    if (e.kind === 'beast') {
      const dp = Math.hypot(p.x - e.x, p.y - e.y);
      const playerInSafe = Math.hypot(p.x - WORLD_W / 2, p.y - WORLD_H / 2) < 92;
      if (dp < 175 && !state.pendingRegress && !playerInSafe) {
        target = p;
        td = dp;
      }
      for (const o of state.entities) {
        if (o.kind === 'clan') {
          const d2 = Math.hypot(o.x - e.x, o.y - e.y);
          if (d2 < 130 && d2 < td) { target = o; td = d2; }
        }
      }
    } else if (e.kind === 'clan') {
      if (e.hostile || admin.clanWar) {
        const dp = Math.hypot(p.x - e.x, p.y - e.y);
        if (e.hostile && dp < 200) { target = p; td = dp; }
        for (const o of state.entities) {
          if (o.kind === 'clan' && o.clan !== e.clan) {
            const d2 = Math.hypot(o.x - e.x, o.y - e.y);
            if (d2 < (admin.clanWar ? 650 : 180) && d2 < td) { target = o; td = d2; }
          }
          if (o.kind === 'beast') {
            const d2 = Math.hypot(o.x - e.x, o.y - e.y);
            if (d2 < 130 && d2 < td) { target = o; td = d2; }
          }
        }
      } else {
        for (const o of state.entities) {
          if (o.kind === 'beast') {
            const d2 = Math.hypot(o.x - e.x, o.y - e.y);
            if (d2 < 130 && d2 < td) { target = o; td = d2; }
          }
        }
      }
    }
    if (target) {
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.facing = dx > 0 ? 1 : -1;
      if (d > e.radius + 20) {
        e.x += (dx / d) * e.spd * dtRaw;
        e.y += (dy / d) * e.spd * dtRaw;
      } else if (e.cd <= 0) {
        e.cd = 1.05;
        if (target === p) {
          if (!admin.godMode && !state.pendingRegress) {
            const dmg = Math.max(2, e.atk - Math.floor(p.realm * 2));
            p.hp -= dmg;
            p.hurtTimer = 0.25;
            state.camera.shake = Math.max(state.camera.shake, 4);
            floatText(p.x, p.y - 26, `-${dmg}`, '#ff6b6b');
            spawnBurst(p.x, p.y, '#ff6b6b', 6, 65, 0.3, 2);
            sfx('hit', p.realm);
            if (p.hp <= 0) {
              p.hp = 0;
              triggerRegression('Savaşta düştün');
            }
          }
        } else {
          target.hp -= e.atk;
          target.hurt = 0.2;
          spawnBurst(target.x, target.y, '#ff8d6b', 5, 50, 0.28, 2);
        }
      }
    } else {
      e.wanderT -= dtRaw;
      if (e.wanderT <= 0) {
        e.wanderT = 1.5 + Math.random() * 2.5;
        const ang = Math.random() * Math.PI * 2;
        e.vx = Math.cos(ang) * e.spd * 0.45;
        e.vy = Math.sin(ang) * e.spd * 0.45;
        if (Math.hypot(e.x - e.homeX, e.y - e.homeY) > 190) {
          const ha = Math.atan2(e.homeY - e.y, e.homeX - e.x);
          e.vx = Math.cos(ha) * e.spd * 0.5;
          e.vy = Math.sin(ha) * e.spd * 0.5;
        }
      }
      e.x = Math.max(CONTINENT.left + 28, Math.min(CONTINENT.right - 28, e.x + e.vx * dtRaw));
      e.y = Math.max(CONTINENT.top + 28, Math.min(CONTINENT.bottom - 105, e.y + e.vy * dtRaw));
      if (Math.abs(e.vx) > 2) e.facing = e.vx > 0 ? 1 : -1;
    }
  }
  if (deadIds.size > 0) state.entities = state.entities.filter(e => !deadIds.has(e.id));

  state.spawnTimer += dtRaw;
  if (state.spawnTimer > 12) {
    state.spawnTimer = 0;
    if (state.entities.filter(e => e.kind === 'beast').length < 6) {
      const pool = ['fox', 'fox', 'serpent', 'tortoise', 'tiger'];
      spawnBeast(
        pool[Math.floor(Math.random() * pool.length)],
        CONTINENT.left + 100 + Math.random() * (CONTINENT.right - CONTINENT.left - 200),
        CONTINENT.top + 80 + Math.random() * (CONTINENT.bottom - CONTINENT.top - 220)
      );
    }
  }

  for (const pt of state.particles) { pt.x += pt.vx * dtRaw; pt.y += pt.vy * dtRaw; pt.life -= dtRaw; }
  state.particles = state.particles.filter(pt => pt.life > 0);
  for (const s of state.slashes) s.life -= dtRaw;
  state.slashes = state.slashes.filter(s => s.life > 0);
  for (const l of state.lightnings) l.life -= dtRaw;
  state.lightnings = state.lightnings.filter(l => l.life > 0);
  for (const a of state.afterimages) a.life -= dtRaw;
  state.afterimages = state.afterimages.filter(a => a.life > 0);
  for (const f of state.floatingTexts) { f.y += f.vy * dtRaw; f.vy *= 0.94; f.life -= dtRaw; }
  state.floatingTexts = state.floatingTexts.filter(f => f.life > 0);

  if (state.logs.length > 0) {
    state.logs.forEach(l => { l.t -= dtRaw; });
    const b = state.logs.length;
    state.logs = state.logs.filter(l => l.t > 0);
    if (state.logs.length !== b) {
      const box = document.getElementById('log-box');
      if (box) box.innerHTML = state.logs.map(l => `<div class="log-line">${l.msg}</div>`).join('');
    }
  }

  state.camera.x += (p.x - state.camera.x) * Math.min(1, dtRaw * 7.5);
  state.camera.y += (p.y - state.camera.y) * Math.min(1, dtRaw * 7.5);

  const hint = document.getElementById('context-hint');
  if (hint) {
    const merch = state.entities.find(e => e.kind === 'merchant');
    if (merch && Math.hypot(merch.x - p.x, merch.y - p.y) < 76) {
      hint.textContent = '⚖️ Tüccar ile Ticaret Yap';
      hint.onclick = uiHooks.openTrade;
      hint.classList.add('show');
    } else if (nearVein && !p.meditating) {
      hint.textContent = '🧘 Qi Damarı Yakın! Medite Et (×3.2)';
      hint.onclick = () => { p.meditating = true; uiHooks.updateHUD(); };
      hint.classList.add('show');
    } else {
      hint.classList.remove('show');
    }
  }

  uiHooks.updateHUD();
}
