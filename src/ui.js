import { sfx } from './audio.js';
import {
  TIER_ROMAN,
  data,
  meta,
  admin,
  state,
  saveMeta,
  clearSavedMeta,
  atkFor,
  getRootElement,
  getRootQuality,
  formatRealmFull,
  formatStones,
  formatNum
} from './state.js';
import { resetLife, resetWorldEntities, spawnBeast, spawnClanNPC } from './world.js';
import {
  showBanner,
  floatText,
  spawnBurst,
  spawnLightning,
  triggerEarthFissure,
  triggerSeaSplit,
  setRealmStage,
  tryBreakthrough,
  triggerRegression,
  useItem
} from './systems.js';

let currentAdminTab = 'power';

export function updateHUD() {
  const p = state.player;
  const r = data.realms[p.realm] || data.realms[0];
  document.getElementById('realm-name').textContent = formatRealmFull(p.realm, p.tier, p.level);
  document.getElementById('realm-name').style.color = r.aura;
  document.getElementById('life-badge').textContent = `Hayat #${meta.life}`;
  document.getElementById('hp-fill').style.width = `${Math.min(100, (p.hp / p.maxHp) * 100)}%`;
  document.getElementById('hp-val').textContent = `${formatNum(p.hp)}/${formatNum(p.maxHp)}`;
  document.getElementById('qi-fill').style.width = `${Math.min(100, (p.qi / p.maxQi) * 100)}%`;
  document.getElementById('qi-val').textContent = `${formatNum(p.qi)}/${formatNum(p.maxQi)}`;
  document.getElementById('age-val').textContent = p.maxAge >= 999999 ? `${Math.floor(p.age)}/∞` : `${Math.floor(p.age)}/${p.maxAge}`;
  document.getElementById('stone-val').textContent = formatStones(p.stones);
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
  const rootEl = getRootElement();
  const rootQ = getRootQuality();
  const body = document.getElementById('bag-body');
  const nextQ = data.roots.qualities[meta.rootQuality + 1];
  const canPurify = nextQ && meta.insight >= rootQ.upgradeCost;

  body.innerHTML = `<div class="summary-grid">
    <div class="sum-box">Kılıç Niyeti<b>Sv. ${p.swordIntent}</b></div>
    <div class="sum-box">Saldırı<b>${formatNum(atkFor())}</b></div>
    <div class="sum-box">Ruhsal Kök<b style="color:${rootEl.color}">${rootEl.name}</b></div>
    <div class="sum-box">Kök Kalitesi<b style="color:${rootQ.color}">${rootQ.name} (×${rootQ.qiMult})</b></div>
  </div>` +
    (nextQ ? `<div class="item-row">
      <div class="info"><b>✨ Kök Saflaştır → ${nextQ.name}</b><small>Qi hızı ×${rootQ.qiMult} → ×${nextQ.qiMult} (Kalıcı)</small></div>
      <button class="m-btn gold" id="btn-purify-root" ${canPurify ? '' : 'disabled style="opacity:.4"'}>${rootQ.upgradeCost} İdrak</button>
    </div>` : '') +
    data.items.map(it => {
      const cnt = p.inv[it.id] || 0;
      return `<div class="item-row"><div class="info"><b>${it.ico} ${it.name} ×${cnt}</b><small>${it.desc}</small></div><button class="m-btn jade" data-use="${it.id}" ${cnt <= 0 ? 'disabled style="opacity:.4"' : ''}>Kullan</button></div>`;
    }).join('');

  const prBtn = document.getElementById('btn-purify-root');
  if (prBtn) {
    prBtn.onclick = () => {
      if (nextQ && meta.insight >= rootQ.upgradeCost) {
        meta.insight -= rootQ.upgradeCost;
        meta.rootQuality++;
        saveMeta();
        sfx('break', p.realm);
        showBanner('RUHSAL KÖK SAFLAŞTI!', `${rootEl.name} · ${nextQ.name} (×${nextQ.qiMult})`, nextQ.color);
        renderBag();
        updateHUD();
      }
    };
  }
  body.querySelectorAll('[data-use]').forEach(b => {
    b.onclick = () => useItem(b.dataset.use);
  });
}

export function openTrade() {
  const p = state.player;
  const body = document.getElementById('trade-body');
  body.innerHTML = `<div style="font-size:10.5px;color:var(--gold)">Ruh Taşı: <b>${formatStones(p.stones)}</b> · Ruhsal Ot: <b>${p.inv.herb}</b></div>` +
    `<div class="item-row"><div class="info"><b>🌿 Ruhsal Ot Sat</b><small>1 Ot → +3D Ruh Taşı</small></div><button class="m-btn gold" id="sell-herb" ${p.inv.herb <= 0 ? 'disabled style="opacity:.4"' : ''}>1 Sat</button></div>` +
    data.items.filter(i => i.buy > 0).map(it => `<div class="item-row"><div class="info"><b>${it.ico} ${it.name}</b><small>${it.desc}</small></div><button class="m-btn jade" data-buy="${it.id}" ${p.stones < it.buy ? 'disabled style="opacity:.4"' : ''}>${formatStones(it.buy)}</button></div>`).join('');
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
  const r = data.realms[p.lifeMaxRealm] || data.realms[0];
  body.innerHTML = `
    <div class="summary-grid">
      <div class="sum-box">Hayat #<b>${meta.life}</b></div>
      <div class="sum-box">Zirve<b>A${r.num} ${r.name}</b></div>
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
    const rootEl = getRootElement();
    const rootQ = getRootQuality();
    body.innerHTML = `
      <div class="sec-title">13 Ana Alem (468 Aşama — Şu an: A${p.realm + 1} · ${TIER_ROMAN[p.tier]}-${p.level})</div>
      <div class="btn-grid">${data.realms.map(r => `<button class="m-btn ${p.realm === r.id ? 'gold' : ''}" data-setrealm="${r.id}">${r.num}. ${r.name}</button>`).join('')}</div>
      <div class="sec-title">Kademe (I–IV) &amp; Seviye (1–9)</div>
      <div class="btn-grid four">${TIER_ROMAN.map((rom, idx) => `<button class="m-btn ${p.tier === idx ? 'gold' : ''}" data-settier="${idx}">${rom}. Kademe</button>`).join('')}</div>
      <div class="btn-grid" style="grid-template-columns:repeat(9,1fr)">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(lv => `<button class="m-btn ${p.level === lv ? 'jade' : ''}" data-setlv="${lv}">${lv}</button>`).join('')}</div>
      <div class="sec-title">Ruhsal Kök (${rootEl.name} · ${rootQ.name})</div>
      <div class="btn-grid">${data.roots.elements.map(el => `<button class="m-btn ${meta.rootElement === el.id ? 'gold' : ''}" data-rootel="${el.id}">${el.name}${el.rare ? '★' : ''}</button>`).join('')}</div>
      <div class="btn-grid">${data.roots.qualities.map(q => `<button class="m-btn ${meta.rootQuality === q.id ? 'jade' : ''}" data-rootq="${q.id}">${q.name}</button>`).join('')}</div>
      <div class="sec-title">Güç &amp; Hileler</div>
      <div class="btn-grid">
        <button class="m-btn jade" id="a-qi">+10K Qi</button>
        <button class="m-btn gold" id="a-break">⚡ Atılım (+1 Sv)</button>
        <button class="m-btn ${admin.godMode ? 'toggle-on' : ''}" id="a-god">Tanrı: ${admin.godMode ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.infQi ? 'toggle-on' : ''}" id="a-infqi">Sonsuz Qi: ${admin.infQi ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.oneHit ? 'toggle-on' : ''}" id="a-ohk">Tek Vuruş: ${admin.oneHit ? 'AÇIK' : 'KAPALI'}</button>
        <button class="m-btn ${admin.freezeAge ? 'toggle-on' : ''}" id="a-age">Ömür Dondur: ${admin.freezeAge ? 'AÇIK' : 'KAPALI'}</button>
      </div>
      <div class="sec-title">Zaman Hızı (${admin.timeScale}x)</div>
      <div class="btn-grid four">${[1, 5, 20, 100].map(s => `<button class="m-btn ${admin.timeScale === s ? 'gold' : ''}" data-spd="${s}">${s}x</button>`).join('')}</div>`;
    body.querySelectorAll('[data-setrealm]').forEach(b => {
      b.onclick = () => { setRealmStage(+b.dataset.setrealm, 0, 1, true); renderAdmin(); };
    });
    body.querySelectorAll('[data-settier]').forEach(b => {
      b.onclick = () => { setRealmStage(p.realm, +b.dataset.settier, p.level, true); renderAdmin(); };
    });
    body.querySelectorAll('[data-setlv]').forEach(b => {
      b.onclick = () => { setRealmStage(p.realm, p.tier, +b.dataset.setlv, true); renderAdmin(); };
    });
    body.querySelectorAll('[data-rootel]').forEach(b => {
      b.onclick = () => { meta.rootElement = b.dataset.rootel; saveMeta(); renderAdmin(); updateHUD(); };
    });
    body.querySelectorAll('[data-rootq]').forEach(b => {
      b.onclick = () => { meta.rootQuality = +b.dataset.rootq; saveMeta(); renderAdmin(); updateHUD(); };
    });
    body.querySelectorAll('[data-spd]').forEach(b => {
      b.onclick = () => { admin.timeScale = +b.dataset.spd; renderAdmin(); };
    });
    body.querySelector('#a-qi').onclick = () => { p.qi = Math.min(p.maxQi * 1.2, p.qi + Math.max(10000, p.maxQi)); updateHUD(); };
    body.querySelector('#a-break').onclick = () => { closeModal('admin-overlay'); tryBreakthrough(true); };
    body.querySelector('#a-god').onclick = () => { admin.godMode = !admin.godMode; renderAdmin(); };
    body.querySelector('#a-infqi').onclick = () => { admin.infQi = !admin.infQi; renderAdmin(); updateHUD(); };
    body.querySelector('#a-ohk').onclick = () => { admin.oneHit = !admin.oneHit; renderAdmin(); };
    body.querySelector('#a-age').onclick = () => { admin.freezeAge = !admin.freezeAge; renderAdmin(); };
  } else if (currentAdminTab === 'items') {
    body.innerHTML = `<div class="sec-title">4 Kademeli Ruh Taşı &amp; Eşya Ekle</div><div class="btn-grid">
      <button class="m-btn gold" id="ai-stones">+100D (1 Orta)</button>
      <button class="m-btn gold" id="ai-high">+1 Yüksek Taş</button>
      <button class="m-btn gold" id="ai-divine">+1 İlahi Taş</button>
      <button class="m-btn jade" id="ai-herbs">+10 Ot</button>
      <button class="m-btn jade" id="ai-qi">+5 Qi Hapı</button>
      <button class="m-btn jade" id="ai-elix">+3 Temel İksiri</button>
      <button class="m-btn gold" id="ai-life">+2 Ömür Hapı</button>
      <button class="m-btn gold" id="ai-ins">+100 İdrak</button>
      <button class="m-btn" id="ai-sword">+1 Kılıç Niyeti</button>
      <button class="m-btn" id="ai-heal">❤ Can Full</button></div>`;
    body.querySelector('#ai-stones').onclick = () => { p.stones += 100; sfx('coin', p.realm); updateHUD(); };
    body.querySelector('#ai-high').onclick = () => { p.stones += 10000; sfx('coin', p.realm); updateHUD(); };
    body.querySelector('#ai-divine').onclick = () => { p.stones += 1000000; sfx('coin', p.realm); updateHUD(); };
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
    body.innerHTML = `<div class="sec-title">Dünya Olayları &amp; Efekt Testi</div><div class="btn-grid">
      <button class="m-btn ${admin.clanWar ? 'toggle-on' : 'danger'}" id="ae-war">⚔ Klan Savaşı: ${admin.clanWar ? 'AÇIK' : 'KAPALI'}</button>
      <button class="m-btn ${admin.pillarsEnabled ? 'toggle-on' : ''}" id="ae-pil">⚡ Sütunlar: ${admin.pillarsEnabled ? 'AÇIK' : 'KAPALI'}</button>
      <button class="m-btn ${admin.autoBattle ? 'toggle-on' : ''}" id="ae-auto">🤖 Oto-Savaş: ${admin.autoBattle ? 'AÇIK' : 'KAPALI'}</button>
      <button class="m-btn ${admin.barrierBypass ? 'toggle-on' : ''}" id="ae-bar">🌌 Bariyer Aç: ${admin.barrierBypass ? 'AÇIK' : 'KAPALI'}</button>
      <button class="m-btn gold" id="ae-bolt">⚡ Yıldırım</button>
      <button class="m-btn gold" id="ae-fiss">🌍 Yeri Yar</button>
      <button class="m-btn jade" id="ae-sea">🌊 Denizi Yar</button>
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
    body.querySelector('#ae-pil').onclick = () => { admin.pillarsEnabled = !admin.pillarsEnabled; renderAdmin(); };
    body.querySelector('#ae-auto').onclick = () => { admin.autoBattle = !admin.autoBattle; renderAdmin(); };
    body.querySelector('#ae-bar').onclick = () => { admin.barrierBypass = !admin.barrierBypass; renderAdmin(); };
    body.querySelector('#ae-bolt').onclick = () => { closeModal('admin-overlay'); spawnLightning(p.x, p.y, '#fff6a3'); };
    body.querySelector('#ae-fiss').onclick = () => {
      closeModal('admin-overlay');
      const ang = Math.atan2(p.dirY || 0, p.dirX || p.facing);
      triggerEarthFissure(p.x, p.y, ang, 180, data.realms[p.realm].aura);
    };
    body.querySelector('#ae-sea').onclick = () => {
      closeModal('admin-overlay');
      const ang = Math.atan2(p.dirY || 0, p.dirX || p.facing);
      triggerSeaSplit(p.x, p.y, ang, 160);
    };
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
