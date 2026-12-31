import { sfx } from './audio.js';
import { data, meta, admin, state, saveMeta, clearSavedMeta, atkFor } from './state.js';
import { resetLife, resetWorldEntities, spawnBeast, spawnClanNPC } from './world.js';
import {
  showBanner,
  floatText,
  spawnBurst,
  spawnLightning,
  setRealm,
  tryBreakthrough,
  triggerRegression,
  useItem
} from './systems.js';

let currentAdminTab = 'power';

export function updateHUD() {
  const p = state.player;
  const r = data.realms[p.realm];
  document.getElementById('realm-name').textContent = `${r.name} · ${r.stages[p.stage]}`;
  document.getElementById('realm-name').style.color = r.aura;
  document.getElementById('life-badge').textContent = `Hayat #${meta.life}`;
  document.getElementById('hp-fill').style.width = `${Math.min(100, (p.hp / p.maxHp) * 100)}%`;
  document.getElementById('hp-val').textContent = `${Math.round(p.hp)}/${p.maxHp}`;
  document.getElementById('qi-fill').style.width = `${Math.min(100, (p.qi / p.maxQi) * 100)}%`;
  document.getElementById('qi-val').textContent = `${Math.round(p.qi)}/${p.maxQi}`;
  document.getElementById('age-val').textContent = `${Math.floor(p.age)}/${p.maxAge}`;
  document.getElementById('stone-val').textContent = `${p.stones}`;
  document.getElementById('herb-val').textContent = `${p.inv.herb}`;
  document.getElementById('insight-val').textContent = `${meta.insight}`;
  document.getElementById('act-meditate').classList.toggle('on', p.meditating);
  document.getElementById('act-break').classList.toggle('ready', p.qi >= p.maxQi || admin.infQi);
}

export function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

export function renderBag() {
  const p = state.player;
  const body = document.getElementById('bag-body');
  body.innerHTML = `<div class="summary-grid" style="grid-template-columns:repeat(2,1fr)">
    <div class="sum-box">Kılıç Niyeti<b>Sv. ${p.swordIntent}</b></div>
    <div class="sum-box">Saldırı<b>${atkFor()}</b></div></div>` +
    data.items.map(it => {
      const cnt = p.inv[it.id] || 0;
      return `<div class="item-row"><div class="info"><b>${it.ico} ${it.name} ×${cnt}</b><small>${it.desc}</small></div><button class="m-btn jade" data-use="${it.id}" ${cnt <= 0 ? 'disabled style="opacity:.4"' : ''}>Kullan</button></div>`;
    }).join('');
  body.querySelectorAll('[data-use]').forEach(b => {
    b.onclick = () => useItem(b.dataset.use);
  });
}

export function openTrade() {
  const p = state.player;
  const body = document.getElementById('trade-body');
  body.innerHTML = `<div style="font-size:10.5px;color:var(--gold)">Ruh Taşı: <b>${p.stones}</b> · Ruhsal Ot: <b>${p.inv.herb}</b></div>` +
    `<div class="item-row"><div class="info"><b>🌿 Ruhsal Ot Sat</b><small>1 Ot → +3 Ruh Taşı</small></div><button class="m-btn gold" id="sell-herb" ${p.inv.herb <= 0 ? 'disabled style="opacity:.4"' : ''}>1 Sat</button></div>` +
    data.items.filter(i => i.buy > 0).map(it => `<div class="item-row"><div class="info"><b>${it.ico} ${it.name}</b><small>${it.desc}</small></div><button class="m-btn jade" data-buy="${it.id}" ${p.stones < it.buy ? 'disabled style="opacity:.4"' : ''}>${it.buy} Taş</button></div>`).join('');
  const sh = document.getElementById('sell-herb');
  if (sh) {
    sh.onclick = () => {
      if (p.inv.herb > 0) {
        p.inv.herb--;
        p.stones += 3;
        sfx('coin', p.realm);
        openTrade();
        updateHUD();
      }
    };
  }
  body.querySelectorAll('[data-buy]').forEach(b => {
    b.onclick = () => {
      const it = data.items.find(i => i.id === b.dataset.buy);
      if (p.stones >= it.buy) {
        p.stones -= it.buy;
        p.inv[it.id] = (p.inv[it.id] || 0) + 1;
        sfx('coin', p.realm);
        openTrade();
        updateHUD();
      }
    };
  });
  document.getElementById('trade-overlay').classList.add('open');
}

export function openRegressionModal(reason) {
  const p = state.player;
  const body = document.getElementById('regress-body');
  const r = data.realms[p.lifeMaxRealm];
  body.innerHTML = `
    <div class="summary-grid">
      <div class="sum-box">Hayat #<b>${meta.life}</b></div>
      <div class="sum-box">Zirve<b>${r.name}</b></div>
      <div class="sum-box">Süre<b>${Math.floor(p.lifeYears)} yıl</b></div>
      <div class="sum-box">İdrak<b>+${p.lifeEarnedInsight}</b></div>
    </div>
    <div class="sec-title">Kalıtsal Yatkınlıklar — Mevcut İdrak: ${meta.insight} (${reason})</div>
    <div class="btn-grid">${data.perks.map(pk => {
      const lvl = meta.perks[pk.id];
      const cost = pk.base + lvl * 10;
      const maxed = lvl >= pk.max;
      return `<button class="m-btn jade" data-perk="${pk.id}" ${maxed || meta.insight < cost ? 'disabled style="opacity:.45"' : ''}>${pk.name} (Sv.${lvl})<br><small style="color:#dbeee8;font-weight:400">${pk.desc} · ${maxed ? 'MAKS' : cost + ' İdrak'}</small></button>`;
    }).join('')}</div>
    <button id="btn-new-life" class="m-btn gold" style="padding:10px;font-size:12px;">↺ Yeni Hayata Başla (Hayat #${meta.life + 1})</button>`;
  body.querySelectorAll('[data-perk]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.perk;
      const pk = data.perks.find(prk => prk.id === id);
      const cost = pk.base + meta.perks[id] * 10;
      if (meta.insight >= cost && meta.perks[id] < pk.max) {
        meta.insight -= cost;
        meta.perks[id]++;
        saveMeta();
        sfx('coin', p.realm);
        openRegressionModal(reason);
        updateHUD();
      }
    };
  });
  document.getElementById('btn-new-life').onclick = () => {
    meta.life++;
    saveMeta();
    closeModal('regress-overlay');
    resetLife(true, updateHUD);
    showBanner(`HAYAT #${meta.life} BAŞLADI`, 'Geçmiş anılar dantianında uyanıyor…', '#5cc8ff');
  };
  document.getElementById('regress-overlay').classList.add('open');
}

export function renderAdmin() {
  const p = state.player;
  const body = document.getElementById('admin-body');
  if (currentAdminTab === 'power') {
    body.innerHTML = `
      <div class="sec-title">Anında Alem Seç (Efektleri Test Et)</div>
      <div class="btn-grid">${data.realms.map(r => `<button class="m-btn ${p.realm === r.id ? 'gold' : ''}" data-setrealm="${r.id}">${r.id}. ${r.name}</button>`).join('')}</div>
      <div class="sec-title">Güç &amp; Hileler</div>
      <div class="btn-grid">
        <button class="m-btn jade" id="a-qi">+1000 Qi</button>
        <button class="m-btn gold" id="a-break">⚡ Atılım Yap</button>
        <button class="m-btn ${admin.godMode ? 'toggle-on' : ''}" id="a-god">Tanrı: ${admin.godMode ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.infQi ? 'toggle-on' : ''}" id="a-infqi">Sonsuz Qi: ${admin.infQi ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.oneHit ? 'toggle-on' : ''}" id="a-ohk">Tek Vuruş: ${admin.oneHit ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.freezeAge ? 'toggle-on' : ''}" id="a-age">Ömür Dondur: ${admin.freezeAge ? 'AÇIK' : 'KAPALI'}</button>
      </div>
      <div class="sec-title">Zaman Hızı (${admin.timeScale}x)</div>
      <div class="btn-grid four">${[1, 5, 20, 100].map(s => `<button class="m-btn ${admin.timeScale === s ? 'gold' : ''}" data-spd="${s}">${s}x</button>`).join('')}</div>`;
    body.querySelectorAll('[data-setrealm]').forEach(b => {
      b.onclick = () => { setRealm(+b.dataset.setrealm, 0, true); renderAdmin(); };
    });
    body.querySelectorAll('[data-spd]').forEach(b => {
      b.onclick = () => { admin.timeScale = +b.dataset.spd; renderAdmin(); };
    });
    body.querySelector('#a-qi').onclick = () => { p.qi = Math.min(p.maxQi * 1.2, p.qi + 1000); updateHUD(); };
    body.querySelector('#a-break').onclick = () => { closeModal('admin-overlay'); tryBreakthrough(true); };
    body.querySelector('#a-god').onclick = () => { admin.godMode = !admin.godMode; renderAdmin(); };
    body.querySelector('#a-infqi').onclick = () => { admin.infQi = !admin.infQi; renderAdmin(); updateHUD(); };
    body.querySelector('#a-ohk').onclick = () => { admin.oneHit = !admin.oneHit; renderAdmin(); };
    body.querySelector('#a-age').onclick = () => { admin.freezeAge = !admin.freezeAge; renderAdmin(); };
  } else if (currentAdminTab === 'items') {
    body.innerHTML = `<div class="sec-title">Kaynak &amp; Eşya Ekle</div><div class="btn-grid">
      <button class="m-btn gold" id="ai-stones">+100 Taş</button><button class="m-btn jade" id="ai-herbs">+10 Ot</button>
      <button class="m-btn jade" id="ai-qi">+5 Qi Hapı</button><button class="m-btn jade" id="ai-elix">+3 Temel İksiri</button>
      <button class="m-btn gold" id="ai-life">+2 Ömür Hapı</button><button class="m-btn gold" id="ai-ins">+100 İdrak</button>
      <button class="m-btn" id="ai-sword">+1 Kılıç Niyeti</button><button class="m-btn" id="ai-heal">❤ Can Full</button></div>`;
    body.querySelector('#ai-stones').onclick = () => { p.stones += 100; sfx('coin', p.realm); updateHUD(); };
    body.querySelector('#ai-herbs').onclick = () => { p.inv.herb += 10; updateHUD(); };
    body.querySelector('#ai-qi').onclick = () => { p.inv.qi_pill += 5; updateHUD(); };
    body.querySelector('#ai-elix').onclick = () => { p.inv.foundation_elixir += 3; updateHUD(); };
    body.querySelector('#ai-life').onclick = () => { p.inv.longevity_pill += 2; updateHUD(); };
    body.querySelector('#ai-ins').onclick = () => { meta.insight += 100; saveMeta(); updateHUD(); };
    body.querySelector('#ai-sword').onclick = () => { p.swordIntent++; floatText(p.x, p.y - 28, 'Niyet +1', '#ffe27a'); };
    body.querySelector('#ai-heal').onclick = () => { p.hp = p.maxHp; updateHUD(); };
  } else if (currentAdminTab === 'spawn') {
    body.innerHTML = `<div class="sec-title">Yanına Yaratık / Klan / Kaynak Çağır</div><div class="btn-grid">
      <button class="m-btn" data-sp="fox">🦊 Tilki</button><button class="m-btn" data-sp="serpent">🐍 Yılan</button>
      <button class="m-btn" data-sp="tortoise">🐢 Kaplumbağa</button><button class="m-btn danger" data-sp="tiger">🔥 Kaplan</button>
      <button class="m-btn jade" data-sp="cloud">⚔ Bulut Kılıç</button><button class="m-btn danger" data-sp="crimson">🔥 Kızıl Ocak</button>
      <button class="m-btn jade" data-sp="vein">💎 Qi Damarı</button><button class="m-btn jade" data-sp="herb">🌿 Ruhsal Ot</button>
      <button class="m-btn gold" data-sp="mine">🪨 Taş Madeni</button></div>`;
    body.querySelectorAll('[data-sp]').forEach(b => {
      b.onclick = () => {
        const t = b.dataset.sp;
        const ox = p.x + (Math.random() - 0.5) * 140;
        const oy = p.y + (Math.random() - 0.5) * 120;
        if (data.beasts[t]) spawnBeast(t, ox, oy);
        else if (t === 'cloud' || t === 'crimson') spawnClanNPC(t, ox, oy);
        else state.resources.push({ type: t, x: ox, y: oy, amt: t === 'vein' ? 9999 : 3, maxAmt: t === 'vein' ? 9999 : 3, respawn: 0 });
        spawnBurst(ox, oy, '#ffe27a', 10, 60, 0.35, 3);
      };
    });
  } else {
    body.innerHTML = `<div class="sec-title">Dünya Olayları</div><div class="btn-grid">
      <button class="m-btn ${admin.clanWar ? 'toggle-on' : 'danger'}" id="ae-war">⚔ Klan Savaşı: ${admin.clanWar ? 'AÇIK' : 'KAPALI'}</button>
      <button class="m-btn ${admin.autoBattle ? 'toggle-on' : ''}" id="ae-auto">🤖 Oto-Savaş: ${admin.autoBattle ? 'AÇIK' : 'KAPALI'}</button>
      <button class="m-btn gold" id="ae-bolt">⚡ Yıldırım</button>
      <button class="m-btn jade" id="ae-night">${admin.nightMode ? '☀ Gündüz' : '🌙 Gece'}</button>
      <button class="m-btn ${admin.debugOverlay ? 'toggle-on' : ''}" id="ae-dbg">Hitbox: ${admin.debugOverlay ? 'AÇIK' : 'KAPALI'}</button>
      <button class="m-btn" id="ae-clear">🧹 Yaratık Sil</button>
      <button class="m-btn jade" id="ae-reg">↺ Regresyon</button>
      <button class="m-btn danger" id="ae-reset">🔄 Sıfırla</button>
      <button class="m-btn danger" id="ae-wipe">🗑 Kaydı Sıfırla</button></div>`;
    body.querySelector('#ae-war').onclick = () => {
      admin.clanWar = !admin.clanWar;
      showBanner(admin.clanWar ? 'KLAN SAVAŞI!' : 'Ateşkes', '', '#ff785a');
      renderAdmin();
    };
    body.querySelector('#ae-auto').onclick = () => { admin.autoBattle = !admin.autoBattle; renderAdmin(); };
    body.querySelector('#ae-bolt').onclick = () => { closeModal('admin-overlay'); spawnLightning(p.x, p.y, '#fff6a3'); };
    body.querySelector('#ae-night').onclick = () => { admin.nightMode = !admin.nightMode; admin.autoCycle = !admin.nightMode; renderAdmin(); };
    body.querySelector('#ae-dbg').onclick = () => { admin.debugOverlay = !admin.debugOverlay; renderAdmin(); };
    body.querySelector('#ae-clear').onclick = () => { state.entities = state.entities.filter(e => e.kind !== 'beast'); };
    body.querySelector('#ae-reg').onclick = () => { closeModal('admin-overlay'); triggerRegression('Admin Testi'); };
    body.querySelector('#ae-reset').onclick = () => {
      closeModal('admin-overlay');
      resetWorldEntities();
      showBanner('Harita Sıfırlandı', '', '#56e3c2');
    };
    body.querySelector('#ae-wipe').onclick = () => {
      clearSavedMeta();
      closeModal('admin-overlay');
      resetLife(false, updateHUD);
      showBanner('Kayıt Sıfırlandı', 'Tüm ilerleme ve İdrak temizlendi.', '#ff785a');
    };
  }
}

export function bindUIModals() {
  document.querySelectorAll('[data-close]').forEach(b => {
    b.onclick = () => closeModal(b.dataset.close);
  });
  document.querySelectorAll('.overlay').forEach(ov => {
    ov.addEventListener('click', e => {
      if (e.target === ov) ov.classList.remove('open');
    });
  });
  document.querySelectorAll('#admin-tabs .tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('#admin-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentAdminTab = tab.dataset.tab;
      renderAdmin();
    };
  });
}
