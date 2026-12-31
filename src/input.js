import { ensureAudio, toggleSound } from './audio.js';
import { state } from './state.js';
import { doAttack, doDash, tryBreakthrough, triggerRegression } from './systems.js';
import { updateHUD, renderBag, openTrade, renderAdmin } from './ui.js';

export function bindInputs(tryLockLandscape) {
  window.addEventListener('keydown', e => {
    state.keys[e.code] = true;
    ensureAudio();
    if (e.code === 'Space' || e.code === 'KeyJ') doAttack();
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
    // Inverse of rotate(90deg) CW: local = (screenY, -screenX)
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

  document.getElementById('act-attack').addEventListener('pointerdown', e => { e.preventDefault(); doAttack(); });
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
