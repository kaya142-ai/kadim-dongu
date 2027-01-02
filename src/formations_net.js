import { state, meta, SEASONS, START_X, START_Y, saveMeta, formatStones } from './state.js';
import { sfx } from './audio.js';

// ==================== 1. XIANXIA KORUMA FORMASYONLARI ====================
export const FORMATION_TYPES = {
  shield_dome: {
    id: 'shield_dome',
    name: 'Yeşim Enerji Kalkanı',
    short: 'Enerji Kalkanı',
    ico: '🛡️',
    color: '#56e3c2',
    accent: '#9ef9e4',
    baseRadius: 215,
    baseShield: 520,
    baseDmg: 16,
    costStones: 45,
    costHerbs: 2,
    desc: 'Köy ve kaleleri saran enerji kalkanı. Düşman mermilerini soğurur, canavarları ve istilacıları geri püskürtür.'
  },
  lightning_array: {
    id: 'lightning_array',
    name: 'Yıldırım Sütunu Dizisi',
    short: 'Yıldırım Sütunu',
    ico: '⚡',
    color: '#7ef9ff',
    accent: '#ffe878',
    baseRadius: 245,
    baseShield: 0,
    baseDmg: 34,
    costStones: 55,
    costHerbs: 2,
    desc: 'Yerleşim çevresine dikilen rünlü yıldırım sütunları. Yaklaşan canavar, haydut ve Boşluk İblislerine zincir şimşek çakar.'
  },
  flame_ring: {
    id: 'flame_ring',
    name: 'Kızıl Alev Çemberi',
    short: 'Alev Çemberi',
    ico: '🔥',
    color: '#ff7847',
    accent: '#ffd166',
    baseRadius: 195,
    baseShield: 0,
    baseDmg: 24,
    costStones: 50,
    costHerbs: 2,
    desc: 'Yerleşim sınırında dönen ateş rünleri. Yalnızca düşmanları yakar ve geri iter; köylülere zarar vermez.'
  },
  frost_ward: {
    id: 'frost_ward',
    name: 'Buzul Kapanı Formasyonu',
    short: 'Buzul Kapanı',
    ico: '❄️',
    color: '#9ee8ff',
    accent: '#e2f8ff',
    baseRadius: 230,
    baseShield: 0,
    baseDmg: 22,
    costStones: 50,
    costHerbs: 2,
    desc: 'İstilacıları ve canavarları dondurucu rünlerle yavaşlatır, keskin buz parçaları fırlatır.'
  },
  healing_array: {
    id: 'healing_array',
    name: 'Yaşam & Şifa Dizisi',
    short: 'Şifa Dizisi',
    ico: '💚',
    color: '#7ef5aa',
    accent: '#ffe27a',
    baseRadius: 180,
    baseShield: 0,
    baseDmg: 0,
    costStones: 40,
    costHerbs: 3,
    desc: 'Avludaki yaralı köylü, muhafız, yoldaş ve yetiştiricilerin canını sürekli yeniler.'
  }
};

export const FORMATION_TYPE_LIST = Object.values(FORMATION_TYPES);

// ==================== 2. RUHSAL İLETİŞİM KULELERİ (RUHSAL İNTERNET) ====================
const COMM_TOWER_DEFS = [
  {
    id: 'tower_jade',
    name: 'Yeşim Vadi İletişim Kulesi',
    regionId: 'jade_valley',
    regionName: 'Yeşim Vadi Kıtası',
    x: START_X + 265,
    y: START_Y - 195,
    range: 5400,
    level: 2,
    startStatus: 'online',
    color: '#56e3c2',
    desc: 'Gölge Söğüt Konağı, Altınbaşak ve Yeşim Vadi köylerini Yeşim İletişim Ağı’na bağlayan ana aktarıcı kule.'
  },
  {
    id: 'tower_sky',
    name: 'Gök Sıradağları Sinyal Kulesi',
    regionId: 'sky_peaks',
    regionName: 'Gök Sıradağları',
    x: 7050,
    y: -1650,
    range: 5600,
    level: 2,
    startStatus: 'online',
    color: '#7ef9ff',
    desc: 'Fırtına yaylasındaki tarikatlar ve Demirtaht Krallığı arasındaki ruhsal haberleşmeyi sağlar.'
  },
  {
    id: 'tower_desert',
    name: 'Kızıl Çöl Alev Aktarıcı Kulesi',
    regionId: 'crimson_desert',
    regionName: 'Kızıl Çöl & Volkan',
    x: 4450,
    y: 8550,
    range: 5400,
    level: 1,
    startStatus: 'online',
    color: '#ff9f43',
    desc: 'Volkanik bölgedeki kervan fiyatlarını ve Kızıl Ocak hareketlerini ağa aktarır.'
  },
  {
    id: 'tower_marsh',
    name: 'Karanlık Bataklık Sinyal Kulesi',
    regionId: 'shadow_marsh',
    regionName: 'Karanlık Bataklık',
    x: -6350,
    y: -5950,
    range: 5400,
    level: 1,
    startStatus: 'down', // Starts offline so player experiences a real blackout zone immediately!
    color: '#b392ff',
    desc: 'Haydut ve Boşluk gölgelerinin saldırısıyla yıkıldı! Onarılana kadar Karanlık Bataklık’tan haber alınamıyor.'
  },
  {
    id: 'tower_frost',
    name: 'Güney Buz Kıyısı Aktarıcı Kulesi',
    regionId: 'south_frost',
    regionName: 'Güney Buz Kıyısı',
    x: -1450,
    y: 11850,
    range: 5200,
    level: 1,
    startStatus: 'online',
    color: '#9ee8ff',
    desc: 'Buzul limanları ve güney sınır karakollarının ruhsal sinyal bağlantısını taşır.'
  },
  {
    id: 'tower_pole',
    name: 'Kutup Dao Ekseni Ana Kulesi',
    regionId: 'pole',
    regionName: 'Merkez Kutup Adası',
    x: 210,
    y: -190,
    range: 4800,
    level: 3,
    startStatus: 'online',
    color: '#ffe27a',
    desc: 'Kıtalararası Yeşim İletişim Ağı’nın kalbi olan kadim kutup aktarıcısı.'
  },
  {
    id: 'tower_icewall',
    name: 'Buz Duvarı Erken Uyarı Kulesi',
    regionId: 'ice_border',
    regionName: 'Buz Duvarı Sınır Hattı',
    x: -11200,
    y: 11100,
    range: 7200,
    level: 2,
    startStatus: 'online',
    color: '#78d6ff',
    desc: 'Buzul Sınır Muhafızları’nın dış uzay gemilerini ve duvar kırıklarını tüm kıtalara bildirdiği kule.'
  }
];

function getDateStamp() {
  const c = state.calendar || { year: 1, seasonIdx: 0, day: 1 };
  return `Y${c.year} ${SEASONS[c.seasonIdx] || 'İlkbahar'} G${c.day}`;
}

function makeFormationObj(settlement, typeId, level = 1, extra = {}) {
  const def = FORMATION_TYPES[typeId] || FORMATION_TYPES.shield_dome;
  const isBig = settlement.type === 'city' || settlement.type === 'sect';
  const isHome = settlement.id === 'home_clan';
  const rScale = isHome ? 1.08 : isBig ? 1.18 : settlement.type === 'castle' ? 1.05 : 0.92;
  const radius = Math.round((def.baseRadius + (level - 1) * 28) * rScale);
  const maxShield = def.baseShield > 0 ? Math.round(def.baseShield * (1 + (level - 1) * 0.75)) : 0;
  return {
    id: extra.id || `fm_${settlement.id}_${typeId}`,
    settlementId: settlement.id,
    settlementName: settlement.name,
    cont: settlement.cont || 'jade_valley',
    type: typeId,
    name: def.name,
    short: def.short,
    ico: def.ico,
    color: def.color,
    accent: def.accent,
    x: extra.x != null ? extra.x : settlement.x,
    y: extra.y != null ? extra.y : settlement.y,
    radius,
    level,
    enabled: true,
    shieldHp: maxShield,
    maxShieldHp: maxShield,
    rechargeT: 0,
    atk: Math.round(def.baseDmg * (1 + (level - 1) * 0.55)),
    cd: Math.random() * 0.8,
    pulse: Math.random() * Math.PI * 2,
    blocks: 0,
    kills: 0,
    portable: !!extra.portable,
    life: extra.life != null ? extra.life : 0
  };
}

export function initSettlementFormations() {
  state.formations = [];
  for (const s of state.settlements || []) {
    if (s.type === 'ruin') continue;
    const isHome = s.id === 'home_clan';
    const isBorder = s.cont === 'ice_border';
    const baseLv = isHome ? 1 : (s.type === 'city' || s.type === 'sect' || isBorder) ? 2 : 1;

    // 1. Every village, city, castle, sect, clan & border outpost gets an Energy Shield Dome!
    state.formations.push(makeFormationObj(s, 'shield_dome', baseLv));

    // 2. Diverse secondary offensive/support formation based on region & settlement type!
    let secType = 'lightning_array';
    if (isHome) secType = 'lightning_array';
    else if (isBorder || s.cont === 'south_frost' || s.cont === 'pole') secType = 'frost_ward';
    else if (s.cont === 'crimson_desert') secType = 'flame_ring';
    else if (s.cont === 'shadow_marsh') secType = s.type === 'village' ? 'healing_array' : 'lightning_array';
    else if (s.type === 'village') {
      const h = s.name.length % 3;
      secType = h === 0 ? 'lightning_array' : h === 1 ? 'flame_ring' : 'healing_array';
    }
    state.formations.push(makeFormationObj(s, secType, baseLv));

    // Home Clan also gets a Healing Array right in the courtyard so player feels all formation variety!
    if (isHome) {
      state.formations.push(makeFormationObj(s, 'healing_array', 1));
    }
  }
}

export function initCommTowers() {
  state.commTowers = COMM_TOWER_DEFS.map(t => {
    const maxHp = 600 + (t.level || 1) * 280;
    const isDown = t.startStatus === 'down';
    return {
      ...t,
      status: isDown ? 'down' : 'online',
      hp: isDown ? 0 : maxHp,
      maxHp,
      pulse: Math.random() * Math.PI * 2,
      underAttackT: 0
    };
  });

  state.spiritNetFeed = [];
  broadcastSpiritNews(
    'Yeşim İletişim Ağı aktif! Tüm kıtalardaki kuleler üzerinden haberler, istila uyarıları ve piyasa fiyatları canlı aktarılıyor.',
    { regionId: 'jade_valley', category: 'haber', forceOnline: true }
  );
  broadcastSpiritNews(
    'Köylerde ve Gölge Söğüt Konağı’nda Koruma Formasyonları (Enerji Kalkanı & Yıldırım Sütunları) devreye alındı.',
    { regionId: 'jade_valley', category: 'savunma', forceOnline: true }
  );
  broadcastSpiritNews(
    'UYARI: Karanlık Bataklık Sinyal Kulesi saldırı sonucu yıkıldı! Bölgeyle ruhsal iletişim kesik — onarım gerekiyor.',
    { regionId: 'pole', category: 'uyari', forceOnline: true }
  );
  broadcastSpiritNews(
    'Söğütlü Köyü ve Altınbaşak çevresinde yeni tarla ekimi, hayvan çiftliği ve ipek dokuma üretimi başladı.',
    { regionId: 'jade_valley', category: 'ekonomi', forceOnline: true }
  );
}

// ==================== 3. YAŞAYAN KÖY & ŞEHİR EKONOMİSİ (TARLA, ÇİFTLİK, MADEN, GİYSİ) ====================
export const WORK_PLOT_META = {
  farm: { label: 'Tahıl & Ot Tarlası', ico: '🌾', goodKey: 'grain', goodName: 'Tahıl & Ot', color: '#e6c85c', workerRole: 'Çiftçi' },
  pen: { label: 'Hayvan Çiftliği', ico: '🐑', goodKey: 'livestock', goodName: 'Yün & Süt', color: '#d8cfb8', workerRole: 'Çoban' },
  mine: { label: 'Maden Ocağı', ico: '⛏️', goodKey: 'ore', goodName: 'Cevher & Taş', color: '#8ab8d0', workerRole: 'Madenci' },
  tailor: { label: 'Dokuma & Giysi Atölyesi', ico: '🧵', goodKey: 'clothes', goodName: 'İpek Giysi', color: '#f08fb4', workerRole: 'Terzi' },
  smithy: { label: 'Demirci Ocağı', ico: '⚒️', goodKey: 'tools', goodName: 'Alet & Zırh', color: '#ff9f68', workerRole: 'Demirci' }
};

function makeLivestock(x, y, seed, cont) {
  const kinds = cont === 'south_frost' || cont === 'pole'
    ? ['yak', 'sheep', 'sheep']
    : cont === 'crimson_desert'
      ? ['goat', 'fowl', 'goat']
      : ['sheep', 'cow', 'sheep', 'fowl'];
  return kinds.map((k, i) => ({
    kind: k,
    ox: -22 + (i % 2) * 34 + ((seed + i * 17) % 9),
    oy: -12 + Math.floor(i / 2) * 20,
    facing: i % 2 === 0 ? 1 : -1,
    t: (seed + i) * 1.3
  }));
}

export function initVillageWorks() {
  state.villageWorks = [];
  let idx = 0;
  for (const s of state.settlements || []) {
    if (s.type === 'ruin' || s.cont === 'ice_border') continue;
    s.goods = { grain: 12, livestock: 8, ore: 6, clothes: 5, tools: 4 };

    // Determine which production plots surround this settlement
    let plotTypes;
    if (s.id === 'home_clan') {
      // Right around Gölge Söğüt Konağı outer ring so player sees ALL 4 production types immediately!
      plotTypes = ['farm', 'pen', 'mine', 'tailor'];
    } else if (s.type === 'village') {
      plotTypes = ['farm', 'pen', 'mine', 'tailor'];
    } else if (s.type === 'city') {
      plotTypes = ['farm', 'tailor', 'smithy', 'mine'];
    } else if (s.type === 'castle') {
      plotTypes = ['smithy', 'pen', 'mine'];
    } else {
      // sect / clan
      plotTypes = ['farm', 'tailor', 'mine'];
    }

    const baseR = s.id === 'home_clan' ? 235 : s.type === 'city' ? 195 : s.type === 'village' ? 148 : 158;
    const homeOffsets = [
      { ox: -255, oy: 18 },   // farm (open West clearing, clear of Simya Ocağı & river)
      { ox: 250, oy: 28 },    // pen (open East meadow, clear of river & trees)
      { ox: -235, oy: -140 }, // mine (open North-West ridge above Klan Panosu)
      { ox: 245, oy: -130 }   // tailor (open North-East yard beside Teknik Kitaplığı)
    ];
    const angles = plotTypes.map((_, i) => (i / plotTypes.length) * Math.PI * 2 + 0.45);

    plotTypes.forEach((pType, i) => {
      idx++;
      const a = angles[i % angles.length];
      const px = s.id === 'home_clan' && homeOffsets[i]
        ? Math.round(s.x + homeOffsets[i].ox)
        : Math.round(s.x + Math.cos(a) * baseR);
      const py = s.id === 'home_clan' && homeOffsets[i]
        ? Math.round(s.y + homeOffsets[i].oy)
        : Math.round(s.y + Math.sin(a) * (baseR * 0.82));
      const metaP = WORK_PLOT_META[pType];
      state.villageWorks.push({
        id: `vw_${s.id}_${pType}_${i}`,
        settlementId: s.id,
        settlementName: s.name,
        cont: s.cont,
        type: pType,
        label: metaP.label,
        ico: metaP.ico,
        goodKey: metaP.goodKey,
        goodName: metaP.goodName,
        workerRole: metaP.workerRole,
        x: px,
        y: py,
        w: pType === 'farm' ? 76 : pType === 'pen' ? 72 : 58,
        h: pType === 'farm' ? 46 : pType === 'pen' ? 44 : 42,
        progress: (idx * 0.23) % 0.9,
        rate: pType === 'farm' ? 0.036 : pType === 'pen' ? 0.032 : pType === 'mine' ? 0.028 : 0.034,
        yieldCount: 0,
        animals: pType === 'pen' ? makeLivestock(px, py, idx, s.cont) : null,
        robeColors: pType === 'tailor' ? ['#56e3c2', '#e05668', '#f6c445', '#78b8ff'] : null,
        paused: false
      });
    });
  }
}

// ==================== COMM NETWORK COVERAGE & NEWS ENGINE ====================
export function getCommCoverage(x, y) {
  const towers = state.commTowers || [];
  let nearest = null;
  let nearestD = Infinity;
  let onlineTower = null;
  let onlineD = Infinity;

  for (const t of towers) {
    const d = Math.hypot(x - t.x, y - t.y);
    if (d < nearestD) { nearestD = d; nearest = t; }
    if (t.status === 'online' && d <= t.range && d < onlineD) {
      onlineD = d;
      onlineTower = t;
    }
  }
  if (onlineTower) {
    const signalPct = Math.max(18, Math.min(100, Math.round((1 - (onlineD / onlineTower.range) * 0.65) * 100)));
    return { online: true, tower: onlineTower, dist: onlineD, signalPct };
  }
  return { online: false, tower: nearest, dist: nearestD, signalPct: 0 };
}

export function isRegionOnline(regionId) {
  if (!regionId) return true;
  const towers = state.commTowers || [];
  const regTower = towers.find(t => t.regionId === regionId);
  if (!regTower) return true;
  return regTower.status === 'online';
}

export function broadcastSpiritNews(text, opts = {}) {
  if (!state.spiritNetFeed) state.spiritNetFeed = [];
  const regionId = opts.regionId || 'jade_valley';
  const category = opts.category || 'haber'; // haber | uyari | ekonomi | savunma
  const online = opts.forceOnline ? true : isRegionOnline(regionId);
  const regTower = (state.commTowers || []).find(t => t.regionId === regionId);
  const regionName = opts.regionName || (regTower ? regTower.regionName : 'Kıta Geneli');
  const entry = {
    id: 'sn_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    date: getDateStamp(),
    regionId,
    regionName,
    category,
    rawText: text,
    blackedOut: !online,
    text: online
      ? text
      : `[SİNYAL KOPUK · ${regionName}] …parazit… kule yıkıldığı için bu bölgeden haber alınamıyor!`
  };
  state.spiritNetFeed.unshift(entry);
  if (state.spiritNetFeed.length > 28) state.spiritNetFeed.pop();
  return entry;
}

export function damageCommTower(towerId, dmg = 120, attackerName = 'Düşman Saldırısı') {
  const t = (state.commTowers || []).find(x => x.id === towerId);
  if (!t || t.status === 'down') return false;
  t.hp = Math.max(0, t.hp - dmg);
  t.underAttackT = 3.0;
  if (t.hp <= 0) {
    t.status = 'down';
    state.particles.push(...Array.from({ length: 16 }, () => ({
      x: t.x, y: t.y - 18,
      vx: (Math.random() - 0.5) * 140,
      vy: -40 - Math.random() * 110,
      color: '#ff6b6b', life: 0.7, maxLife: 0.7, size: 3.5
    })));
    broadcastSpiritNews(
      `🚨 ACİL: ${t.name} (${t.regionName}) ${attackerName} sonucu YIKILDI! Bölgede ruhsal iletişim kesildi!`,
      { regionId: 'pole', regionName: t.regionName, category: 'uyari', forceOnline: true }
    );
    state.floatingTexts.push({
      x: t.x, y: t.y - 54, text: '📡 KULE YIKILDI! SİNYAL KOPUK!', color: '#ff5e57', vy: -42, life: 2.2, maxLife: 2.2, big: true
    });
    sfx('hit', 2);
    return true;
  }
  return false;
}

export function getCommTowerRepairCost(tower) {
  if (!tower) return { stones: 60, herbs: 2 };
  const lv = Math.max(1, tower.level || 1);
  return { stones: 40 + lv * 25, herbs: 1 + lv };
}

export function repairCommTower(towerId) {
  const t = (state.commTowers || []).find(x => x.id === towerId);
  if (!t) return false;
  const p = state.player;
  const cost = getCommTowerRepairCost(t);
  if (t.status === 'online' && t.hp >= t.maxHp) return false;
  if ((p.stones || 0) < cost.stones || ((p.inv && p.inv.herb) || 0) < cost.herbs) return false;
  p.stones -= cost.stones;
  p.inv.herb -= cost.herbs;
  t.status = 'online';
  t.hp = t.maxHp;
  t.underAttackT = 0;
  // Un-scramble recent feed entries for this region? Keep history authentic and add restored alert!
  broadcastSpiritNews(
    `✅ ${t.name} onarıldı! ${t.regionName} tekrar Yeşim İletişim Ağı’na bağlandı.`,
    { regionId: t.regionId, regionName: t.regionName, category: 'haber', forceOnline: true }
  );
  state.floatingTexts.push({
    x: t.x, y: t.y - 56, text: `📡 ${t.name} ÇEVRİMİÇİ!`, color: '#56e3c2', vy: -44, life: 2.0, maxLife: 2.0, big: true
  });
  sfx('break', p.realm || 0);
  saveMeta();
  return true;
}

export function teleportToCommTower(towerId) {
  const t = (state.commTowers || []).find(x => x.id === towerId);
  if (!t) return false;
  state.spectator.active = false;
  state.player.x = t.x - 42;
  state.player.y = t.y + 42;
  state.camera.x = state.player.x;
  state.camera.y = state.player.y;
  return true;
}

// ==================== FORMATION MANAGEMENT ACTIONS ====================
export function getFormationUpgradeCost(fm) {
  if (!fm || fm.level >= 3) return null;
  const nextLv = fm.level + 1;
  return {
    stones: Math.round(50 * nextLv * nextLv * 0.75),
    herbs: nextLv + 1,
    nextLv
  };
}

export function upgradeFormation(fmId) {
  const fm = (state.formations || []).find(x => x.id === fmId);
  if (!fm || fm.level >= 3) return false;
  const cost = getFormationUpgradeCost(fm);
  const p = state.player;
  if (!cost || (p.stones || 0) < cost.stones || ((p.inv && p.inv.herb) || 0) < cost.herbs) return false;
  p.stones -= cost.stones;
  p.inv.herb -= cost.herbs;
  fm.level = cost.nextLv;
  const def = FORMATION_TYPES[fm.type] || FORMATION_TYPES.shield_dome;
  fm.radius += 26;
  if (def.baseShield > 0) {
    fm.maxShieldHp = Math.round(def.baseShield * (1 + (fm.level - 1) * 0.75));
    fm.shieldHp = fm.maxShieldHp;
    fm.rechargeT = 0;
  }
  fm.atk = Math.round(def.baseDmg * (1 + (fm.level - 1) * 0.55));
  fm.enabled = true;
  state.floatingTexts.push({
    x: fm.x, y: fm.y - 44, text: `${fm.ico} ${fm.short} Sv.${fm.level}!`, color: fm.color, vy: -42, life: 1.8, maxLife: 1.8, big: true
  });
  broadcastSpiritNews(
    `${fm.settlementName} yerleşimindeki ${fm.name} Sv.${fm.level} seviyesine yükseltildi!`,
    { regionId: fm.cont, category: 'savunma' }
  );
  sfx('break', p.realm || 0);
  saveMeta();
  return true;
}

export function repairFormation(fmId) {
  const fm = (state.formations || []).find(x => x.id === fmId);
  if (!fm) return false;
  const p = state.player;
  const costStones = 20 * fm.level;
  if ((p.stones || 0) < costStones) return false;
  p.stones -= costStones;
  if (fm.maxShieldHp > 0) fm.shieldHp = fm.maxShieldHp;
  fm.rechargeT = 0;
  fm.enabled = true;
  state.floatingTexts.push({
    x: fm.x, y: fm.y - 40, text: `🛡️ ${fm.short} Yenilendi!`, color: fm.color, vy: -38, life: 1.6, maxLife: 1.6, big: true
  });
  sfx('qi', p.realm || 0);
  return true;
}

export function installFormationAtSettlement(settlementId, typeId) {
  const s = (state.settlements || []).find(x => x.id === settlementId);
  const def = FORMATION_TYPES[typeId];
  if (!s || !def) return false;
  if ((state.formations || []).some(f => f.settlementId === settlementId && f.type === typeId && !f.portable)) return false;
  const p = state.player;
  if ((p.stones || 0) < def.costStones || ((p.inv && p.inv.herb) || 0) < def.costHerbs) return false;
  p.stones -= def.costStones;
  p.inv.herb -= def.costHerbs;
  const fm = makeFormationObj(s, typeId, 1);
  state.formations.push(fm);
  state.floatingTexts.push({
    x: s.x, y: s.y - 48, text: `${def.ico} ${def.name} Kuruldu!`, color: def.color, vy: -42, life: 2.0, maxLife: 2.0, big: true
  });
  broadcastSpiritNews(
    `${s.name} yerleşimine yeni ${def.name} kuruldu!`,
    { regionId: s.cont, category: 'savunma' }
  );
  sfx('break', p.realm || 0);
  saveMeta();
  return true;
}

export function deployPortableFormation(typeId = 'shield_dome') {
  const def = FORMATION_TYPES[typeId];
  const p = state.player;
  if (!def || !p) return false;
  const costStones = 18;
  const costMp = 16;
  if ((p.stones || 0) < costStones || (p.mp || 0) < costMp) return false;
  p.stones -= costStones;
  p.mp = Math.max(0, p.mp - costMp);
  // Limit active portable formations to 2
  const portables = (state.formations || []).filter(f => f.portable);
  if (portables.length >= 2) {
    const oldest = portables[0];
    state.formations = state.formations.filter(f => f.id !== oldest.id);
  }
  const fm = makeFormationObj(
    { id: 'portable', name: 'Savaş Alanı Dizisi', type: 'village', cont: 'jade_valley', x: p.x, y: p.y },
    typeId,
    Math.min(3, 1 + Math.floor((p.realm || 0) / 2)),
    { id: 'fm_port_' + Date.now().toString(36), portable: true, life: 28, x: p.x, y: p.y }
  );
  fm.radius = Math.round(fm.radius * 0.68);
  state.formations.push(fm);
  state.floatingTexts.push({
    x: p.x, y: p.y - 42, text: `${def.ico} Portatif ${def.short} Açıldı! (28s)`, color: def.color, vy: -44, life: 1.9, maxLife: 1.9, big: true
  });
  sfx('break', p.realm || 0);
  return true;
}

export function teleportToFormation(fmId) {
  const fm = (state.formations || []).find(x => x.id === fmId);
  if (!fm) return false;
  state.spectator.active = false;
  state.player.x = fm.x;
  state.player.y = fm.y + 42;
  state.camera.x = state.player.x;
  state.camera.y = state.player.y;
  return true;
}

// ==================== LIVE SIMULATION UPDATES ====================
function isHostileToSettlement(e) {
  if (!e || e.hp <= 0) return false;
  if (e.kind === 'beast' || e.kind === 'boss') return true;
  if (e.isInvader || e.isVoidDemon || e.isRedNight || e.isRuinGuard) return true;
  if (e.hostile && !e.isCitizen && !e.isGuard && !e.isBorderGuard && !e.isCompanion) return true;
  return false;
}

export function updateFormations(dtRaw) {
  const forms = state.formations || [];
  if (!forms.length) return;
  const p = state.player;
  const ents = state.entities || [];
  const eProjs = state.enemyProjectiles || [];
  let needPrune = false;

  for (const fm of forms) {
    if (fm.portable) {
      fm.life -= dtRaw;
      if (fm.life <= 0) { needPrune = true; continue; }
    }
    if (!fm.enabled) continue;
    fm.pulse = (fm.pulse || 0) + dtRaw * 2.4;

    // 1. ENERGY SHIELD DOME: blocks enemy projectiles, repels hostile creatures, recharges!
    if (fm.type === 'shield_dome') {
      if (fm.rechargeT > 0) {
        fm.rechargeT = Math.max(0, fm.rechargeT - dtRaw);
        if (fm.rechargeT <= 0) {
          fm.shieldHp = Math.round(fm.maxShieldHp * 0.65);
          if (Math.hypot(p.x - fm.x, p.y - fm.y) < 900) {
            state.floatingTexts.push({ x: fm.x, y: fm.y - 36, text: '🛡️ Enerji Kalkanı Yeniden Açıldı!', color: fm.color, vy: -34, life: 1.5, maxLife: 1.5 });
          }
        }
        continue;
      }
      // Passive regeneration when shield holds
      if (fm.shieldHp < fm.maxShieldHp) {
        fm.shieldHp = Math.min(fm.maxShieldHp, fm.shieldHp + (12 + fm.level * 8) * dtRaw);
      }

      // Intercept hostile projectiles hitting the shield barrier!
      for (const ep of eProjs) {
        if (ep.life <= 0) continue;
        const d = Math.hypot(ep.x - fm.x, ep.y - fm.y);
        if (d <= fm.radius + 8 && d >= fm.radius - 32) {
          ep.life = 0;
          fm.blocks = (fm.blocks || 0) + 1;
          const dmg = Math.max(8, Math.round((ep.atk || 14) * 0.8));
          fm.shieldHp = Math.max(0, fm.shieldHp - dmg);
          state.particles.push({ x: ep.x, y: ep.y, vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.5) * 70, color: fm.color, life: 0.35, maxLife: 0.35, size: 3 });
          if (fm.shieldHp <= 0) {
            fm.rechargeT = 18;
            broadcastSpiritNews(`⚠️ ${fm.settlementName} Enerji Kalkanı yoğun ateşle kırıldı! (18sn şarj)`, { regionId: fm.cont, category: 'savunma' });
            break;
          }
        }
      }

      // Repel & shock hostile beasts / invaders / Void Demons pushing against the dome!
      fm.cd = Math.max(0, (fm.cd || 0) - dtRaw);
      for (const e of ents) {
        if (!isHostileToSettlement(e)) continue;
        const dx = e.x - fm.x;
        const dy = e.y - fm.y;
        const d = Math.hypot(dx, dy);
        if (d < fm.radius + (e.radius || 14) && d > 1) {
          // Push hostile outside the shield boundary
          const pushR = fm.radius + (e.radius || 14) + 6;
          e.x = fm.x + (dx / d) * pushR;
          e.y = fm.y + (dy / d) * pushR;
          if (fm.cd <= 0) {
            fm.cd = 0.55;
            const recoil = Math.max(6, fm.atk);
            e.hp -= recoil;
            e.hurt = 0.2;
            fm.blocks = (fm.blocks || 0) + 1;
            const drain = Math.max(10, Math.round((e.atk || 12) * 0.7));
            fm.shieldHp = Math.max(0, fm.shieldHp - drain);
            state.particles.push({ x: e.x, y: e.y - 6, vx: (dx / d) * 65, vy: (dy / d) * 65, color: fm.color, life: 0.38, maxLife: 0.38, size: 3 });
            if (Math.hypot(p.x - fm.x, p.y - fm.y) < 700) {
              state.floatingTexts.push({ x: e.x, y: e.y - 24, text: `🛡️ -${recoil}`, color: fm.color, vy: -32, life: 0.85, maxLife: 0.85 });
            }
            if (e.hp <= 0) fm.kills = (fm.kills || 0) + 1;
            if (fm.shieldHp <= 0) {
              fm.rechargeT = 18;
              broadcastSpiritNews(`⚠️ ${fm.settlementName} Enerji Kalkanı saldırı altında kırıldı!`, { regionId: fm.cont, category: 'savunma' });
              break;
            }
          }
        }
      }
      continue;
    }

    // 2. LIGHTNING PILLARS ARRAY: zaps nearby hostile beasts / invaders / Void Demons!
    if (fm.type === 'lightning_array') {
      fm.cd = Math.max(0, (fm.cd || 0) - dtRaw);
      if (fm.cd <= 0) {
        let best = null;
        let bestD = fm.radius + 55;
        for (const e of ents) {
          if (!isHostileToSettlement(e)) continue;
          const d = Math.hypot(e.x - fm.x, e.y - fm.y);
          if (d < bestD) { bestD = d; best = e; }
        }
        if (best) {
          fm.cd = Math.max(0.75, 1.55 - fm.level * 0.25);
          const dmg = fm.atk + (best.isVoidDemon ? Math.round(fm.atk * 0.4) : 0);
          best.hp -= dmg;
          best.hurt = 0.22;
          best.stun = Math.max(best.stun || 0, 0.35);
          // Pick closest Lightning Pillar orb as bolt origin so lightning visibly arcs from the pillar to the beast!
          const pCount = fm.level >= 3 ? 6 : 4;
          let sx = fm.x;
          let sy = fm.y - 36;
          let bestPilD = Infinity;
          for (let i = 0; i < pCount; i++) {
            const a = (i / pCount) * Math.PI * 2 + 0.35;
            const px = fm.x + Math.cos(a) * fm.radius;
            const py = fm.y + Math.sin(a) * (fm.radius * 0.72) - 36;
            const pd = Math.hypot(best.x - px, best.y - py);
            if (pd < bestPilD) { bestPilD = pd; sx = px; sy = py; }
          }
          const pts = [{ x: sx, y: sy }];
          for (let seg = 1; seg <= 5; seg++) {
            const k = seg / 6;
            pts.push({
              x: sx + (best.x - sx) * k + (Math.random() - 0.5) * 18,
              y: sy + (best.y - sy) * k + (Math.random() - 0.5) * 18
            });
          }
          pts.push({ x: best.x, y: best.y - 8 });
          state.lightnings.push({ pts, color: fm.color, life: 0.28, maxLife: 0.28 });
          state.particles.push({ x: best.x, y: best.y - 8, vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 60, color: fm.accent, life: 0.35, maxLife: 0.35, size: 3 });
          if (Math.hypot(p.x - fm.x, p.y - fm.y) < 760) {
            state.floatingTexts.push({ x: best.x, y: best.y - 26, text: `⚡ -${dmg}`, color: '#ffe878', vy: -36, life: 0.9, maxLife: 0.9 });
          }
          if (best.hp <= 0) fm.kills = (fm.kills || 0) + 1;
        }
      }
      continue;
    }

    // 3. FLAME BARRIER RING: scorches all hostile intruders inside the fiery perimeter!
    if (fm.type === 'flame_ring') {
      fm.cd = Math.max(0, (fm.cd || 0) - dtRaw);
      if (fm.cd <= 0) {
        let hitAny = false;
        for (const e of ents) {
          if (!isHostileToSettlement(e)) continue;
          const d = Math.hypot(e.x - fm.x, e.y - fm.y);
          if (d <= fm.radius + 20) {
            hitAny = true;
            e.hp -= fm.atk;
            e.hurt = 0.18;
            const ang = Math.atan2(e.y - fm.y, e.x - fm.x);
            e.x += Math.cos(ang) * 14;
            e.y += Math.sin(ang) * 14;
            state.particles.push({ x: e.x, y: e.y - 6, vx: (Math.random() - 0.5) * 50, vy: -45, color: '#ff7847', life: 0.4, maxLife: 0.4, size: 3 });
            if (e.hp <= 0) fm.kills = (fm.kills || 0) + 1;
          }
        }
        if (hitAny) fm.cd = Math.max(0.7, 1.3 - fm.level * 0.18);
      }
      continue;
    }

    // 4. FROST SLOWING WARD: chills invaders/beasts & fires piercing frost damage!
    if (fm.type === 'frost_ward') {
      fm.cd = Math.max(0, (fm.cd || 0) - dtRaw);
      if (fm.cd <= 0) {
        let hitAny = false;
        for (const e of ents) {
          if (!isHostileToSettlement(e)) continue;
          const d = Math.hypot(e.x - fm.x, e.y - fm.y);
          if (d <= fm.radius + 35) {
            hitAny = true;
            e.hp -= fm.atk;
            e.hurt = 0.16;
            e.stun = Math.max(e.stun || 0, 0.45);
            state.particles.push({ x: e.x, y: e.y - 8, vx: (Math.random() - 0.5) * 45, vy: -25, color: '#9ee8ff', life: 0.42, maxLife: 0.42, size: 3 });
            if (e.hp <= 0) fm.kills = (fm.kills || 0) + 1;
          }
        }
        if (hitAny) fm.cd = Math.max(0.85, 1.45 - fm.level * 0.2);
      }
      continue;
    }

    // 5. HEALING & VITALITY ARRAY: steadily restores HP to player, companions, villagers & guards!
    if (fm.type === 'healing_array') {
      fm.cd = Math.max(0, (fm.cd || 0) - dtRaw);
      if (fm.cd <= 0) {
        fm.cd = 1.6;
        if (p && !state.pendingRegress && p.hp > 0 && p.hp < p.maxHp && Math.hypot(p.x - fm.x, p.y - fm.y) <= fm.radius) {
          const heal = Math.max(4, Math.round(p.maxHp * (0.035 + fm.level * 0.015)));
          p.hp = Math.min(p.maxHp, p.hp + heal);
          state.particles.push({ x: p.x, y: p.y - 8, vx: 0, vy: -28, color: '#7ef5aa', life: 0.45, maxLife: 0.45, size: 2.5 });
        }
        for (const e of ents) {
          if (e.hp > 0 && e.hp < e.maxHp && (e.isCompanion || e.isCitizen || e.isGuard || e.isBorderGuard || e.clan === 'shadow_willow') && !e.hostile) {
            if (Math.hypot(e.x - fm.x, e.y - fm.y) <= fm.radius) {
              e.hp = Math.min(e.maxHp, e.hp + Math.max(5, Math.round(e.maxHp * 0.06)));
            }
          }
        }
      }
    }
  }

  if (needPrune) {
    state.formations = forms.filter(f => !f.portable || f.life > 0);
  }
}

let towerRaidT = 0;
export function updateCommTowers(dtRaw) {
  const towers = state.commTowers || [];
  const ents = state.entities || [];
  for (const t of towers) {
    t.pulse = (t.pulse || 0) + dtRaw * (t.status === 'online' ? 2.6 : 0.6);
    if (t.underAttackT > 0) t.underAttackT = Math.max(0, t.underAttackT - dtRaw);
    if (t.status !== 'online') continue;

    // Nearby invaders, Void Demons, or bandits physically attack the tower!
    for (const e of ents) {
      if (e.hp <= 0 || !(e.isInvader || e.isVoidDemon || e.isRedNight)) continue;
      if (Math.hypot(e.x - t.x, e.y - t.y) < 120) {
        damageCommTower(t.id, (e.atk || 15) * dtRaw * 1.4, e.name || 'İstilacı');
      }
    }
    // Gentle self-repair when not under attack
    if (t.underAttackT <= 0 && t.hp < t.maxHp) {
      t.hp = Math.min(t.maxHp, t.hp + 4 * dtRaw);
    }
  }

  // Periodic living world Spirit Net ticker (every ~38s of sim time, posts real economic/border news!)
  towerRaidT += dtRaw;
  if (towerRaidT > 38) {
    towerRaidT = 0;
    const onlineCount = towers.filter(t => t.status === 'online').length;
    const downTowers = towers.filter(t => t.status === 'down');
    const sets = (state.settlements || []).filter(s => s.type === 'village' || s.type === 'city');
    if (sets.length) {
      const s = sets[Math.floor(Math.random() * sets.length)];
      const g = s.goods || { grain: 10, clothes: 5, ore: 6 };
      const msgs = [
        `${s.name} tarlalarında bereketli hasat! Depo: ${g.grain} Tahıl, ${g.clothes} İpek Giysi.`,
        `${s.name} dokuma atölyeleri yeni sezon ipek cübbe ve zırh astarı üretti.`,
        `${s.name} madenlerinden saf ruh cevheri çıkarıldı (${g.ore} sandık).`
      ];
      broadcastSpiritNews(msgs[Math.floor(Math.random() * msgs.length)], {
        regionId: s.cont,
        category: 'ekonomi'
      });
    }
    if (downTowers.length && onlineCount > 0 && Math.random() < 0.35) {
      const dt = downTowers[0];
      broadcastSpiritNews(
        `📡 Sinyal Raporu: ${dt.regionName} hâlâ çevrimdışı (${onlineCount}/${towers.length} kule aktif).`,
        { regionId: 'pole', category: 'uyari', forceOnline: true }
      );
    }
  }
}

export function updateVillageWorks(dtRaw) {
  const works = state.villageWorks || [];
  if (!works.length) return;
  const p = state.player;
  const ents = state.entities || [];

  for (const w of works) {
    // Animate grazing livestock inside fenced pens!
    if (w.animals && Math.abs(w.x - state.camera.x) < 1100 && Math.abs(w.y - state.camera.y) < 820) {
      for (const a of w.animals) {
        a.t += dtRaw * (a.kind === 'fowl' ? 2.4 : 1.15);
        const nx = a.ox + Math.cos(a.t * 0.7) * 8 * dtRaw;
        const ny = a.oy + Math.sin(a.t * 0.9) * 5 * dtRaw;
        if (Math.abs(nx) < 26) { a.facing = nx >= a.ox ? 1 : -1; a.ox = nx; }
        if (Math.abs(ny) < 14) a.oy = ny;
      }
    }

    // Pause production if hostile enemies are right on top of the work plot
    let threatened = false;
    for (const e of ents) {
      if (isHostileToSettlement(e) && Math.hypot(e.x - w.x, e.y - w.y) < 140) {
        threatened = true;
        break;
      }
    }
    w.paused = threatened;
    if (threatened) continue;

    // Bonus speed if a friendly villager/worker is physically tending this plot!
    let hasWorker = false;
    for (const e of ents) {
      if ((e.isCivilian || e.isCitizen) && !e.hostile && Math.hypot(e.x - w.x, e.y - w.y) < 62) {
        hasWorker = true;
        break;
      }
    }

    w.progress += dtRaw * w.rate * (hasWorker ? 1.55 : 0.85);
    if (w.progress >= 1) {
      w.progress = 0;
      w.yieldCount = (w.yieldCount || 0) + 1;
      const setObj = (state.settlements || []).find(s => s.id === w.settlementId);
      if (setObj) {
        if (!setObj.goods) setObj.goods = { grain: 10, livestock: 6, ore: 5, clothes: 4, tools: 3 };
        setObj.goods[w.goodKey] = (setObj.goods[w.goodKey] || 0) + 2;
        setObj.prosp = Math.min(100, (setObj.prosp || 60) + 0.15);
      }
      // Home Clan farms/pens/mines/tailors passively supply the player's clan treasury!
      if (w.settlementId === 'home_clan' && p && !state.pendingRegress) {
        if (w.type === 'farm') {
          p.inv.herb = (p.inv.herb || 0) + 1;
        } else {
          p.stones = (p.stones || 0) + (w.type === 'mine' ? 4 : w.type === 'tailor' ? 3 : 2);
        }
      }
      if (Math.hypot(p.x - w.x, p.y - w.y) < 560) {
        const gainTxt = w.settlementId === 'home_clan'
          ? (w.type === 'farm' ? '🌾 +1 Ruhsal Ot (Hasat)' : `${w.ico} +${w.type === 'mine' ? 4 : w.type === 'tailor' ? 3 : 2}D (${w.goodName})`)
          : `${w.ico} +2 ${w.goodName}`;
        state.floatingTexts.push({ x: w.x, y: w.y - 26, text: gainTxt, color: '#ffe89c', vy: -28, life: 1.25, maxLife: 1.25 });
      }
    }
  }
}

export function getSettlementEconomySummary(settlementId) {
  const s = (state.settlements || []).find(x => x.id === settlementId);
  const works = (state.villageWorks || []).filter(w => w.settlementId === settlementId);
  const forms = (state.formations || []).filter(f => f.settlementId === settlementId && !f.portable);
  return { settlement: s, works, formations: forms, goods: (s && s.goods) || {} };
}
