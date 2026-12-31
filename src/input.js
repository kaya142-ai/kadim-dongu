import { ensureAudio, toggleSound } from './audio.js';
import { state } from './state.js';
import {
  doDash,
  doJump,
  castTechnique,
  startAttackCharge,
  releaseAttackCharge,
  tryBreakthrough,
  triggerRegression
} from './systems.js';
import {
  updateHUD,
  renderBag,
  openTrade,
  renderAdmin,
  openTechModal,
  openWorldModal,
  toggleSpectator,
  cycleWeapon
} from './ui.js';

export function bindInputs(tryLockLandscape) {
  window.addEventListener('keydown', e => {
    // Do not hijack typing inside Dao Compiler name input
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    state.keys[e.code] = true;
    ensureAudio();
    if ((e.code === 'Space' || e.code === 'KeyJ') && !e.repeat) startAttackCharge();
    if (e.code === 'KeyF' || e.code === 'KeyC') doJump();
    if (e.code === 'KeyQ') cycleWeapon();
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
      document.getElementById('bag-overlay').classList.add('open');
    }
    if (e.code === 'KeyG') {
      renderAdmin();
      document.getElementById('admin-overlay').classList.add('open');
    }
  });
  window.addEventListener('keyup', e => {
    state.keys[e.code] = false;
    if (e.code === 'Space' || e.code === 'KeyJ') releaseAttackCharge();
  });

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

  document.getElementById('act-meditate').addEventListener('click', () => {
    ensureAudio();
    state.player.meditating = !state.player.meditating;
    updateHUD();
  });
  document.getElementById('act-break').addEventListener('click', () => {
    ensureAudio();
    tryBreakthrough(false);
  });
  document.getElementById('act-dash').addEventListener('pointerdown', e => { e.preventDefault(); doDash(); });
  document.getElementById('act-bag').addEventListener('click', () => {
    renderBag();
    document.getElementById('bag-overlay').classList.add('open');
  });
  document.getElementById('act-trade').addEventListener('click', openTrade);

  // Bannerlord Calendar controls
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
      const speeds = [1, 4, 20];
      const idx = speeds.indexOf(state.calendar.speed);
      state.calendar.speed = speeds[(idx + 1) % speeds.length];
      updateHUD();
    });
  }

  // Top buttons: Spectator, World, Admin, Regression, Fullscreen, Sound
  const specBtn = document.getElementById('btn-spectator');
  if (specBtn) specBtn.addEventListener('click', () => toggleSpectator());
  const worldBtn = document.getElementById('btn-world');
  if (worldBtn) worldBtn.addEventListener('click', openWorldModal);

  // Spectator bar zoom & exit
  const zOut = document.getElementById('spec-zoom-out');
  if (zOut) zOut.addEventListener('click', () => {
    state.spectator.zoom = Math.max(0.18, +(state.spectator.zoom - 0.12).toFixed(2));
  });
  const zIn = document.getElementById('spec-zoom-in');
  if (zIn) zIn.addEventListener('click', () => {
    state.spectator.zoom = Math.min(1.15, +(state.spectator.zoom + 0.15).toFixed(2));
  });
  const fullMap = document.getElementById('spec-fullmap');
  if (fullMap) fullMap.addEventListener('click', () => {
    state.spectator.zoom = 0.22;
    state.spectator.x = 0;
    state.spectator.y = 0;
  });
  const specExit = document.getElementById('spec-exit');
  if (specExit) specExit.addEventListener('click', () => toggleSpectator(false));

  document.getElementById('btn-admin').addEventListener('click', () => {
    renderAdmin();
    document.getElementById('admin-overlay').classList.add('open');
  });
  document.getElementById('btn-regress').addEventListener('click', () => triggerRegression('İsteğe Bağlı'));
  document.getElementById('btn-full').addEventListener('click', tryLockLandscape);
  document.getElementById('btn-sound').addEventListener('click', e => {
    const on = toggleSound();
    e.currentTarget.textContent = on ? '🔊' : '🔇';
  });
}
