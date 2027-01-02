import { ensureAudio, toggleSound } from './audio.js';
import { state, ICE_WALL_OUTER, VOID_LIMIT_R } from './state.js';
import {
  doDash,
  doJump,
  doParry,
  castTechnique,
  startAttackCharge,
  releaseAttackCharge,
  tryBreakthrough,
  triggerRegression,
  useItem,
  isAlliedUnit,
  floatText,
  showBanner
} from './systems.js';
import { startRuinChallenge } from './world.js';
import {
  updateHUD,
  renderBag,
  openTrade,
  renderAdmin,
  openTechModal,
  openWorldModal,
  openWorldTab,
  toggleSpectator,
  cycleWeapon,
  openOverlay,
  closeTopOverlay,
  closeModal,
  openSaveModal,
  openMenuHub,
  openNpcModal,
  openSettlementModal,
  openPartyModal,
  openWallCannonModal,
  openOuterBaseModal,
  openFormationsModal,
  openSpiritNetModal
} from './ui.js';

export function bindInputs(tryLockLandscape) {
  window.addEventListener('keydown', e => {
    // Do not hijack typing inside Dao Compiler name input
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    ensureAudio();
    // While a menu is open: Esc (or the menu's own key) closes it, game keys are ignored
    const openOv = document.querySelector('.overlay.open');
    if (openOv) {
      const toggleKeys = { KeyI: 'bag-overlay', KeyE: 'trade-overlay', KeyT: 'tech-overlay', KeyN: 'world-overlay', KeyG: 'admin-overlay' };
      if (e.code === 'Escape') closeTopOverlay();
      else if (toggleKeys[e.code] === openOv.id) closeModal(openOv.id);
      return;
    }
    if (e.code === 'Escape' && state.spectator.active) { toggleSpectator(false); return; }
    state.keys[e.code] = true;
    if ((e.code === 'Space' || e.code === 'KeyJ') && !e.repeat) startAttackCharge();
    if (e.code === 'KeyF' || e.code === 'KeyC') doJump();
    if (e.code === 'KeyR') doParry();
    if (e.code === 'KeyQ') cycleWeapon();
    if (e.code === 'KeyP') {
      state.calendar.paused = !state.calendar.paused;
      updateHUD();
    }
    if (e.code === 'Digit1') castTechnique(0);
    if (e.code === 'Digit2') castTechnique(1);
    if (e.code === 'Digit3') castTechnique(2);
    if (e.code === 'KeyT') openTechModal();
    if (e.code === 'KeyV') toggleSpectator();
    if (e.code === 'KeyN') openWorldModal();
    if (e.code === 'KeyK' || e.code === 'KeyM') {
      state.player.meditating = !state.player.meditating;
      updateHUD();
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') doDash();
    if (e.code === 'KeyB') tryBreakthrough(false);
    if (e.code === 'KeyE') openTrade();
    if (e.code === 'KeyI') {
      renderBag();
      openOverlay('bag-overlay');
    }
    if (e.code === 'KeyG') {
      renderAdmin();
      openOverlay('admin-overlay');
    }
  });
  window.addEventListener('keyup', e => {
    state.keys[e.code] = false;
    if (e.code === 'Space' || e.code === 'KeyJ') releaseAttackCharge();
  });

  // Clickable HUD Objective -> opens Story tab directly
  const objEl = document.getElementById('objective');
  if (objEl) objEl.addEventListener('click', () => openWorldTab('story'));

  const joyEl = document.getElementById('joystick');
  const knobEl = document.getElementById('joy-knob');

  function setJoyFromClient(cx, cy) {
    const rect = joyEl.getBoundingClientRect();
    const ox = rect.left + rect.width / 2;
    const oy = rect.top + rect.height / 2;
    const { isRotated } = state.viewport;
    const maxR = (isRotated ? rect.height : rect.width) * 0.34;
    const sdx = cx - ox;
    const sdy = cy - oy;
    let lx = isRotated ? sdy : sdx;
    let ly = isRotated ? -sdx : sdy;
    const d = Math.hypot(lx, ly);
    if (d > maxR) {
      lx = (lx / d) * maxR;
      ly = (ly / d) * maxR;
    }
    state.joy.dx = lx / maxR;
    state.joy.dy = ly / maxR;
    knobEl.style.transform = `translate(${lx}px, ${ly}px)`;
  }

  function endJoy() {
    state.joy.active = false;
    state.joy.dx = 0;
    state.joy.dy = 0;
    state.joy.id = null;
    knobEl.style.transform = 'translate(0,0)';
  }

  joyEl.addEventListener('pointerdown', e => {
    ensureAudio();
    e.preventDefault();
    try { joyEl.setPointerCapture(e.pointerId); } catch (_) {}
    state.joy.active = true;
    state.joy.id = e.pointerId;
    setJoyFromClient(e.clientX, e.clientY);
  });
  joyEl.addEventListener('pointermove', e => {
    if (state.joy.active && e.pointerId === state.joy.id) {
      e.preventDefault();
      setJoyFromClient(e.clientX, e.clientY);
    }
  });
  joyEl.addEventListener('pointerup', endJoy);
  joyEl.addEventListener('pointercancel', endJoy);

  // Canvas interactions: Minimap click, Click-to-Target enemy, and Spectator drag/wheel
  const canvas = document.getElementById('game');
  if (canvas) {
    let specDrag = null;
    function clientToStage(cx, cy) {
      const rect = canvas.getBoundingClientRect();
      const { viewW, viewH, isRotated } = state.viewport;
      if (!isRotated) {
        return { sx: ((cx - rect.left) / (rect.width || 1)) * viewW, sy: ((cy - rect.top) / (rect.height || 1)) * viewH };
      }
      const rx = (cx - rect.left) / (rect.width || 1);
      const ry = (cy - rect.top) / (rect.height || 1);
      return { sx: ry * viewW, sy: (1 - rx) * viewH };
    }

    canvas.addEventListener('pointerdown', e => {
      if (document.querySelector('.overlay.open')) return;
      ensureAudio();
      const { sx, sy } = clientToStage(e.clientX, e.clientY);
      const { viewW, viewH } = state.viewport;

      if (state.spectator.active) {
        specDrag = { id: e.pointerId, lastSx: sx, lastSy: sy, startSx: sx, startSy: sy, moved: 0 };
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        return;
      }

      // Check click inside top-right circular minimap -> open Spectator centered on clicked map point!
      const mmSize = Math.min(124, Math.max(84, viewW * 0.12));
      const mmR = mmSize / 2;
      const mmCx = viewW - mmR - 10;
      const mmCy = 44 + mmR;
      const mDist = Math.hypot(sx - mmCx, sy - mmCy);
      if (mDist <= mmR + 4) {
        const wx = ((sx - mmCx) / mmR) * ICE_WALL_OUTER;
        const wy = ((sy - mmCy) / mmR) * ICE_WALL_OUTER;
        toggleSpectator(true, wx, wy, 0.06);
        return;
      }

      // Tap directly on any Spirit Relay Tower, Cannon, Outer Base, Party, Settlement, Building, Caravan, or NPC!
      const wx = state.camera.x + (sx - viewW / 2);
      const wy = state.camera.y + (sy - viewH / 2);
      for (const tw of state.commTowers || []) {
        if (Math.hypot(tw.x - wx, tw.y - wy) < 58) {
          openSpiritNetModal(tw.id);
          return;
        }
      }
      for (const wc of state.wallCannons || []) {
        if (Math.hypot(wc.x - wx, wc.y - wy) < 52) {
          openWallCannonModal(wc.id);
          return;
        }
      }
      for (const ob of state.outerBases || []) {
        if (Math.hypot(ob.x - wx, ob.y - wy) < 72) {
          openOuterBaseModal(ob.id);
          return;
        }
      }
      for (const pt of state.parties || []) {
        if (pt.hp > 0 && Math.hypot(pt.x - wx, pt.y - wy) < 48) {
          openPartyModal(pt.id);
          return;
        }
      }
      for (const s of state.settlements || []) {
        if (s.id !== 'home_clan' && Math.hypot(s.x - wx, s.y - wy) < 54) {
          openSettlementModal(s.id);
          return;
        }
      }
      for (const ru of state.ruins || []) {
        if (Math.hypot(ru.x - wx, ru.y - wy) < 52) {
          startRuinChallenge(ru);
          showBanner(`🕳️ ${ru.name}`, 'Kadim muhafızlar uyandı! Hepsini yenip hazineyi al!', ru.color || '#ffe27a');
          return;
        }
      }
      for (const b of state.buildings || []) {
        if (Math.hypot(b.x - wx, b.y - wy) < 42) {
          if (b.type === 'alchemy') openTrade('craft');
          else if (b.type === 'tech') openTechModal();
          else openFormationsModal('home_clan');
          return;
        }
      }
      for (const ent of state.entities) {
        if (ent.kind === 'caravan' && Math.hypot(ent.x - wx, ent.y - wy) < 42) {
          openTrade('yellow');
          return;
        }
        if (ent.kind === 'merchant' && Math.hypot(ent.x - wx, ent.y - wy) < 42) {
          openTrade('merchant');
          return;
        }
        if ((ent.kind === 'clan' || ent.kind === 'soldier') && !ent.hostile && !ent.sparring && ent.hp > 0) {
          if (Math.hypot(ent.x - wx, ent.y - wy) < 40) {
            openNpcModal(ent.id);
            return;
          }
        }
      }
      // Tap directly on an enemy on screen -> lock manual target onto them!
      let picked = null;
      let bestD = 38;
      for (const ent of state.entities) {
        if (ent.kind === 'merchant' || ent.hp <= 0 || isAlliedUnit(ent)) continue;
        const d = Math.hypot(ent.x - wx, ent.y - wy);
        if (d < bestD + (ent.radius || 14)) {
          bestD = d;
          picked = ent;
        }
      }
      if (picked) {
        state.manualTargetId = picked.id;
        state.targetId = picked.id;
        floatText(picked.x, picked.y - 42, '🎯 Hedef Kilitlendi', '#ffe26a');
      } else {
        state.manualTargetId = null;
      }
    });

    canvas.addEventListener('pointermove', e => {
      if (!specDrag || e.pointerId !== specDrag.id || !state.spectator.active) return;
      const { sx, sy } = clientToStage(e.clientX, e.clientY);
      const z = Math.max(0.011, state.spectator.zoom);
      specDrag.moved += Math.hypot(sx - specDrag.lastSx, sy - specDrag.lastSy);
      state.spectator.x = Math.max(-VOID_LIMIT_R, Math.min(VOID_LIMIT_R, state.spectator.x - (sx - specDrag.lastSx) / z));
      state.spectator.y = Math.max(-VOID_LIMIT_R, Math.min(VOID_LIMIT_R, state.spectator.y - (sy - specDrag.lastSy) / z));
      specDrag.lastSx = sx;
      specDrag.lastSy = sy;
    });
    const endDrag = e => {
      if (specDrag && state.spectator.active && specDrag.moved < 10 && e && e.type === 'pointerup') {
        const { sx, sy } = clientToStage(e.clientX, e.clientY);
        const { viewW, viewH } = state.viewport;
        const z = Math.max(0.011, state.spectator.zoom);
        const wx = state.camera.x + (sx - viewW / 2) / z;
        const wy = state.camera.y + (sy - viewH / 2) / z;
        const hitR = 22 / z;
        for (const tw of state.commTowers || []) {
          if (Math.hypot(tw.x - wx, tw.y - wy) < hitR * 1.1) { specDrag = null; openSpiritNetModal(tw.id); return; }
        }
        for (const ob of state.outerBases || []) {
          if (Math.hypot(ob.x - wx, ob.y - wy) < hitR * 1.15) { specDrag = null; openOuterBaseModal(ob.id); return; }
        }
        for (const wc of state.wallCannons || []) {
          if (Math.hypot(wc.x - wx, wc.y - wy) < hitR) { specDrag = null; openWallCannonModal(wc.id); return; }
        }
        for (const pt of state.parties || []) {
          if (pt.hp > 0 && Math.hypot(pt.x - wx, pt.y - wy) < hitR) { specDrag = null; openPartyModal(pt.id); return; }
        }
        for (const s of state.settlements || []) {
          if (s.id !== 'home_clan' && Math.hypot(s.x - wx, s.y - wy) < hitR * 0.9) { specDrag = null; openSettlementModal(s.id); return; }
        }
      }
      specDrag = null;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('wheel', e => {
      if (!state.spectator.active || document.querySelector('.overlay.open')) return;
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.8 : 1.25;
      state.spectator.zoom = Math.max(0.011, Math.min(1.15, +(state.spectator.zoom * factor).toFixed(4)));
    }, { passive: false });
  }

  // Active Technique Hotbar (T1 / T2 / T3) + Technique Modal
  [0, 1, 2].forEach(slot => {
    const btn = document.getElementById(`act-t${slot}`);
    if (btn) {
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        castTechnique(slot);
      });
    }
  });
  const techBtn = document.getElementById('act-tech');
  if (techBtn) techBtn.addEventListener('click', openTechModal);

  const atkBtn = document.getElementById('act-attack');
  atkBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { atkBtn.setPointerCapture(e.pointerId); } catch (_) {}
    startAttackCharge();
  });
  atkBtn.addEventListener('pointerup', e => { e.preventDefault(); releaseAttackCharge(); });
  atkBtn.addEventListener('pointercancel', () => releaseAttackCharge());

  const jumpBtn = document.getElementById('act-jump');
  if (jumpBtn) jumpBtn.addEventListener('pointerdown', e => { e.preventDefault(); doJump(); });
  const parryBtn = document.getElementById('act-parry');
  if (parryBtn) parryBtn.addEventListener('pointerdown', e => { e.preventDefault(); doParry(); });

  const medBtn = document.getElementById('act-meditate');
  if (medBtn) {
    medBtn.addEventListener('click', () => {
      ensureAudio();
      state.player.meditating = !state.player.meditating;
      updateHUD();
    });
  }
  const brkBtn = document.getElementById('act-break');
  if (brkBtn) {
    brkBtn.addEventListener('click', () => {
      ensureAudio();
      tryBreakthrough(false);
    });
  }
  const dashBtn = document.getElementById('act-dash');
  if (dashBtn) dashBtn.addEventListener('pointerdown', e => { e.preventDefault(); doDash(); });

  const wepDockBtn = document.getElementById('act-weapon');
  if (wepDockBtn) {
    wepDockBtn.addEventListener('click', () => {
      ensureAudio();
      cycleWeapon();
    });
  }
  const healBtn = document.getElementById('act-heal');
  if (healBtn) {
    healBtn.addEventListener('click', () => {
      ensureAudio();
      const inv = state.player.inv || {};
      if ((inv.qi_pill || 0) > 0) useItem('qi_pill');
      else if ((inv.herb || 0) > 0) useItem('herb');
      else if ((inv.foundation_elixir || 0) > 0) useItem('foundation_elixir');
      else floatText(state.player.x, state.player.y - 34, '🌿 İksir/Ot yok! Çanta veya Simya\'dan al', '#ffb4b4');
    });
  }

  const bagBtn = document.getElementById('act-bag');
  if (bagBtn) {
    bagBtn.addEventListener('click', () => {
      renderBag();
      openOverlay('bag-overlay');
    });
  }
  const tradeBtn = document.getElementById('act-trade');
  if (tradeBtn) tradeBtn.addEventListener('click', () => openTrade());

  // Bannerlord Calendar & True Game Speed Controls (Max 10x)
  const calPause = document.getElementById('cal-pause');
  if (calPause) {
    calPause.addEventListener('click', () => {
      state.calendar.paused = !state.calendar.paused;
      updateHUD();
    });
  }
  const calSpd = document.getElementById('cal-spd');
  if (calSpd) {
    calSpd.addEventListener('click', () => {
      const speeds = [1, 2, 5, 10];
      const idx = speeds.indexOf(state.calendar.speed);
      state.calendar.speed = speeds[(idx + 1) % speeds.length];
      updateHUD();
    });
  }

  // 4-Button Touch Squad Command Bar (KORU / HÜCUM / TUT / ÇEKİL)
  document.querySelectorAll('#squad-bar [data-sqord]').forEach(btn => {
    btn.addEventListener('click', () => {
      ensureAudio();
      const ord = btn.dataset.sqord;
      state.squadOrder = ord;
      if (ord === 'hold') state.holdPos = { x: state.player.x, y: state.player.y };
      const labels = { follow: '🛡️ Bölük: KORU!', charge: '⚔️ Bölük: HÜCUM!', hold: '📍 Bölük: MEVZİLEN!', retreat: '🏃 Bölük: GERİ ÇEKİL!' };
      floatText(state.player.x, state.player.y - 44, labels[ord] || ord, '#ffe27a', true);
      updateHUD();
    });
  });

  // Top buttons: Menu Hub, Spectator Map, Admin Studio (plus null-safe legacy hooks)
  const menuBtn = document.getElementById('btn-menu');
  if (menuBtn) menuBtn.addEventListener('click', openMenuHub);
  const specBtn = document.getElementById('btn-spectator');
  if (specBtn) specBtn.addEventListener('click', () => toggleSpectator());
  const worldBtn = document.getElementById('btn-world');
  if (worldBtn) worldBtn.addEventListener('click', openWorldModal);
  const wepBtn = document.getElementById('btn-wep');
  if (wepBtn) wepBtn.addEventListener('click', cycleWeapon);

  // Spectator bar zoom & exit
  const zOut = document.getElementById('spec-zoom-out');
  if (zOut) zOut.addEventListener('click', () => {
    state.spectator.zoom = Math.max(0.011, +(state.spectator.zoom * 0.65).toFixed(4));
  });
  const zIn = document.getElementById('spec-zoom-in');
  if (zIn) zIn.addEventListener('click', () => {
    state.spectator.zoom = Math.min(1.15, +(state.spectator.zoom * 1.55).toFixed(4));
  });
  const fullMap = document.getElementById('spec-fullmap');
  if (fullMap) fullMap.addEventListener('click', () => {
    const minDim = Math.min(state.viewport.viewW || 1280, state.viewport.viewH || 720);
    state.spectator.zoom = Math.max(0.0115, Math.min(0.016, +((minDim * 0.43) / 25200).toFixed(4)));
    state.spectator.x = 0;
    state.spectator.y = 0;
  });
  const specExit = document.getElementById('spec-exit');
  if (specExit) specExit.addEventListener('click', () => toggleSpectator(false));

  const adminBtn = document.getElementById('btn-admin');
  if (adminBtn) adminBtn.addEventListener('click', () => {
    renderAdmin();
    openOverlay('admin-overlay');
  });
  const regBtn = document.getElementById('btn-regress');
  if (regBtn) regBtn.addEventListener('click', () => {
    if (state.pendingRegress) return;
    if (window.confirm('Bu hayatı bitirip Regresyon (yeni hayat) başlatmak istiyor musun? Mevcut alem, envanter, silahlar ve ilişkiler sıfırlanır; yalnızca geçmiş teknik anıların kalır.')) {
      triggerRegression('İsteğe Bağlı');
    }
  });
  const saveBtn = document.getElementById('btn-save');
  if (saveBtn) saveBtn.addEventListener('click', openSaveModal);
  const fullBtn = document.getElementById('btn-full');
  if (fullBtn) fullBtn.addEventListener('click', tryLockLandscape);
  const soundBtn = document.getElementById('btn-sound');
  if (soundBtn) soundBtn.addEventListener('click', e => {
    const on = toggleSound();
    e.currentTarget.textContent = on ? '🔊' : '🔇';
  });
}
