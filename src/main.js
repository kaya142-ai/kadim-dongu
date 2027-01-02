import { data, state, loadMeta, getSaveInfo, applyLoadedRun, saveRun } from './state.js';
import { buildWorldDecor, resetLife, switchWorld } from './world.js';
import { registerUIHooks, addLog, showBanner, update } from './systems.js';
import { render } from './renderer.js';
import { updateHUD, openTrade, renderBag, openRegressionModal, openWorldTab, openNpcModal, openSettlementModal, openPartyModal, openPrisonerModal, openFormationsModal, openSpiritNetModal, openStoryEventModal, bindUIModals } from './ui.js';
import { bindInputs } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const stageEl = document.getElementById('stage');

function resize() {
  const ww = window.innerWidth || document.documentElement.clientWidth || 800;
  const wh = window.innerHeight || document.documentElement.clientHeight || 450;
  const isRotated = wh > ww; // Portrait viewport -> rotate game stage 90° CW into forced landscape
  document.body.classList.toggle('force-rotate', isRotated);
  const viewW = isRotated ? wh : ww;
  const viewH = isRotated ? ww : wh;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  stageEl.style.width = viewW + 'px';
  stageEl.style.height = viewH + 'px';
  canvas.width = Math.max(1, Math.round(viewW * dpr));
  canvas.height = Math.max(1, Math.round(viewH * dpr));
  state.viewport = { viewW, viewH, dpr, isRotated };
}

function tryLockLandscape() {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (_) {}
}

async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} yüklenemedi (HTTP ${res.status})`);
  return res.json();
}

async function boot() {
  const [realms, roots, beasts, items, perks, worlds, techniques, weapons, story] = await Promise.all([
    loadJSON('./data/realms.json'),
    loadJSON('./data/roots.json'),
    loadJSON('./data/beasts.json'),
    loadJSON('./data/items.json'),
    loadJSON('./data/perks.json'),
    loadJSON('./data/worlds.json'),
    loadJSON('./data/techniques.json'),
    loadJSON('./data/weapons.json'),
    loadJSON('./data/story.json')
  ]);
  data.realms = realms;
  data.roots = roots;
  data.beasts = beasts;
  data.items = items;
  data.perks = perks;
  data.worlds = worlds;
  data.techniques = techniques;
  data.weapons = weapons;
  data.story = story;

  loadMeta();
  registerUIHooks({ updateHUD, openTrade, renderBag, openRegressionModal, openWorldTab, openNpcModal, openSettlementModal, openPartyModal, openPrisonerModal, openFormationsModal, openSpiritNetModal, openStoryEventModal });

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));

  resize();
  buildWorldDecor();
  resetLife(true, updateHUD);

  // Restore saved active run if present
  const savedRun = getSaveInfo();
  let restored = false;
  if (savedRun && applyLoadedRun(savedRun)) {
    if (state.currentWorldId > 0) switchWorld(state.currentWorldId, updateHUD);
    else updateHUD();
    restored = true;
  }

  bindUIModals();
  bindInputs(tryLockLandscape);

  // Auto-save every 20 seconds & when leaving tab
  setInterval(() => { if (!state.pendingRegress) saveRun(); }, 20000);
  window.addEventListener('beforeunload', () => { if (!state.pendingRegress) saveRun(); });

  showBanner(restored ? '💾 KAYIT YÜKLENDİ' : 'KADİM DÖNGÜ', restored ? 'Kaldığın yerden devam ediyorsun · ☰ MENÜ ile tüm sistemler' : 'Gölge Söğüt Konağı · Klan üyelerine dokun ve etkileş!', '#56e3c2');
  addLog(restored ? '💾 Kayıtlı oyun yüklendi!' : '✨ Gölge Söğüt Konağı’na hoş geldin! Klan üyelerine dokunarak konuşabilir veya yoldaş alabilirsin.');

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    update(dt);
    render(ctx);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

boot().catch(err => {
  const box = document.getElementById('err-box');
  if (box) {
    box.style.display = 'block';
    const msg = 'Başlatma Hatası: ' + (err && err.message ? err.message : String(err));
    box.innerHTML = '<div>' + msg.replace(/</g, '&lt;') + '</div>' +
      '<button onclick="location.replace(location.pathname + \'?r=\' + Date.now())" style="margin-top:10px;padding:8px 14px;border-radius:8px;border:1px solid #f6c445;background:#2e230a;color:#ffe8a3;font-weight:700;cursor:pointer;">🔄 Önbelleği Temizle &amp; Yenile</button>';
  }
});
