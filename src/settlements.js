import { START_X, START_Y, ICE_WALL_INNER } from './state.js';

function seededVal(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// ==================== REALISTIC FRACTAL COASTLINE GENERATOR ====================
// Replaces plain geometric ellipses with 84-vertex organic peninsulas, bays, fjords & coastal islands!
const COAST_SEGMENTS = 84;

export function buildContinentShape(c, idx = 0) {
  const seed = (idx + 1) * 137.3;
  const radii = new Float32Array(COAST_SEGMENTS);
  const coastPts = [];
  const beachPts = [];
  const shallowPts = [];
  const innerPts = [];

  const h2 = (seededVal(seed + 1) - 0.5) * 0.24;
  const p2 = seededVal(seed + 2) * Math.PI * 2;
  const h3 = (seededVal(seed + 3) - 0.5) * 0.22;
  const p3 = seededVal(seed + 4) * Math.PI * 2;
  const h5 = (seededVal(seed + 5) - 0.5) * 0.14;
  const p5 = seededVal(seed + 6) * Math.PI * 2;
  const h7 = (seededVal(seed + 7) - 0.5) * 0.09;
  const p7 = seededVal(seed + 8) * Math.PI * 2;
  const h11 = (seededVal(seed + 9) - 0.5) * 0.055;
  const p11 = seededVal(seed + 10) * Math.PI * 2;

  for (let i = 0; i < COAST_SEGMENTS; i++) {
    const a = (i / COAST_SEGMENTS) * Math.PI * 2;
    const wobble = 1.0
      + h2 * Math.cos(2 * a + p2)
      + h3 * Math.sin(3 * a + p3)
      + h5 * Math.cos(5 * a + p5)
      + h7 * Math.sin(7 * a + p7)
      + h11 * Math.cos(11 * a + p11);
    const mult = Math.max(0.68, Math.min(1.28, wobble));
    radii[i] = mult;

    const cx = Math.cos(a);
    const sy = Math.sin(a);
    coastPts.push({ x: c.x + cx * c.rx * mult, y: c.y + sy * c.ry * mult });
    beachPts.push({ x: c.x + cx * (c.rx * mult + 68), y: c.y + sy * (c.ry * mult + 56) });
    shallowPts.push({ x: c.x + cx * (c.rx * mult + 210), y: c.y + sy * (c.ry * mult + 175) });

    const innerWob = 0.66 + 0.09 * Math.sin(4 * a + p3) + 0.05 * Math.cos(7 * a + p5);
    innerPts.push({ x: c.x + cx * c.rx * mult * innerWob, y: c.y + sy * c.ry * mult * innerWob });
  }

  // Generate 3 realistic coastal islands off the bays/peninsulas of each continent
  const islands = [];
  for (let k = 0; k < 3; k++) {
    const ang = seededVal(seed + 40 + k * 13) * Math.PI * 2;
    const segIdx = Math.floor(((ang % (Math.PI * 2)) / (Math.PI * 2)) * COAST_SEGMENTS) % COAST_SEGMENTS;
    const edgeM = radii[segIdx] || 1;
    const ix = c.x + Math.cos(ang) * (c.rx * edgeM + 360 + k * 130);
    const iy = c.y + Math.sin(ang) * (c.ry * edgeM + 310 + k * 110);
    const irx = 240 + seededVal(seed + 70 + k * 7) * 260;
    const iry = 180 + seededVal(seed + 90 + k * 11) * 210;
    const iPts = [];
    for (let j = 0; j < 20; j++) {
      const ia = (j / 20) * Math.PI * 2;
      const iw = 0.85 + 0.22 * Math.sin(3 * ia + k * 2.1) + 0.1 * Math.cos(5 * ia + seed);
      iPts.push({ x: ix + Math.cos(ia) * irx * iw, y: iy + Math.sin(ia) * iry * iw });
    }
    islands.push({ x: ix, y: iy, rx: irx, ry: iry, pts: iPts });
  }

  // Cache Path2D objects when running in browser
  let shallowPath = null;
  let beachPath = null;
  let coastPath = null;
  let innerPath = null;
  if (typeof Path2D !== 'undefined') {
    const makePath = pts => {
      const p = new Path2D();
      if (!pts.length) return p;
      p.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) p.lineTo(pts[i].x, pts[i].y);
      p.closePath();
      return p;
    };
    shallowPath = makePath(shallowPts);
    beachPath = makePath(beachPts);
    coastPath = makePath(coastPts);
    innerPath = makePath(innerPts);
    islands.forEach(isl => { isl.path = makePath(isl.pts); });
  }

  return { ...c, radii, coastPts, beachPts, shallowPts, innerPts, islands, shallowPath, beachPath, coastPath, innerPath };
}

export function isPointInContinent(x, y, c) {
  const dx = (x - c.x) / c.rx;
  const dy = (y - c.y) / c.ry;
  const dSq = dx * dx + dy * dy;
  if (dSq > 1.75) {
    // Still check coastal islands
    if (c.islands) {
      for (const isl of c.islands) {
        const idx = (x - isl.x) / isl.rx;
        const idy = (y - isl.y) / isl.ry;
        if (idx * idx + idy * idy <= 0.95) return true;
      }
    }
    return false;
  }
  if (!c.radii) return dSq <= 1.0;
  let ang = Math.atan2(dy, dx);
  if (ang < 0) ang += Math.PI * 2;
  const fIdx = (ang / (Math.PI * 2)) * COAST_SEGMENTS;
  const i0 = Math.floor(fIdx) % COAST_SEGMENTS;
  const i1 = (i0 + 1) % COAST_SEGMENTS;
  const frac = fIdx - Math.floor(fIdx);
  const rLim = c.radii[i0] * (1 - frac) + c.radii[i1] * frac;
  if (dSq <= rLim * rLim) return true;
  if (c.islands) {
    for (const isl of c.islands) {
      const idx = (x - isl.x) / isl.rx;
      const idy = (y - isl.y) / isl.ry;
      if (idx * idx + idy * idy <= 0.95) return true;
    }
  }
  return false;
}

// ==================== 48 LIVING BANNERLORD-STYLE SETTLEMENTS ====================
export const SETTLEMENT_TYPE_META = {
  city: { ico: '🏙️', label: 'Büyük Şehir', r: 44 },
  castle: { ico: '🏰', label: 'Kale / Hisar', r: 34 },
  village: { ico: '🏡', label: 'Ölümlü Köy', r: 26 },
  sect: { ico: '⛩️', label: 'Tarikat Zirvesi', r: 38 },
  clan: { ico: '🏡', label: 'Klan Konağı', r: 36 },
  ruin: { ico: '🕳️', label: 'Kadim Harabe', r: 34 }
};

export function createSettlements() {
  return [
    // ===== KITA 1: YEŞİM VADİ / SÖĞÜT KITASI (9 Yerleşim) =====
    { id: 'home_clan', name: 'Gölge Söğüt Konağı', type: 'clan', cont: 'jade_valley', x: START_X, y: START_Y, owner: 'Gölge Söğüt Klanı', pop: 185, prosp: 64, prod: 'Ruhsal Ot · Çay', color: '#56e3c2', desc: 'Doğduğun ve zamanı geriye sarıp döndüğün ata konağı.' },
    { id: 'altinbasak_city', name: 'Altınbaşak Başkenti', type: 'city', cont: 'jade_valley', x: -4600, y: 4200, owner: 'Altın Başak İmp.', pop: 18500, prosp: 82, prod: 'Tahıl · İpek · Hap', color: '#f6c445', desc: 'Yeşim Vadi\'nin en büyük ölümlü ticaret ve turnuva başkenti.' },
    { id: 'yesim_kilic_sect', name: 'Yeşim Kılıç Zirvesi', type: 'sect', cont: 'jade_valley', x: -8200, y: 2150, owner: 'Yeşim Kılıç Tarikatı', pop: 420, prosp: 88, prod: 'Kılıç Cevheri · Yeşim', color: '#56e3c2', desc: 'Altın Başak\'ı himaye eden köklü kılıç yetiştirme tarikatı.' },
    { id: 'taskopru_castle', name: 'Taşköprü Hisarı', type: 'castle', cont: 'jade_valley', x: -6100, y: 3850, owner: 'Altın Başak İmp.', pop: 1400, prosp: 70, prod: 'Demir · Kalkan', color: '#e6c267', desc: 'Yeşim Nehri ana geçişini tutan stratejik taş kale.' },
    { id: 'sogutgecidi_castle', name: 'Söğütgeçidi Kalesi', type: 'castle', cont: 'jade_valley', x: -4200, y: 2100, owner: 'Altın Başak İmp.', pop: 1150, prosp: 65, prod: 'Kereste · Ok', color: '#e6c267', desc: 'Kuzeydoğu deniz köprüsünü gözeten sınır hisarı.' },
    { id: 'sogutlu_village', name: 'Söğütlü Köyü', type: 'village', cont: 'jade_valley', x: -6250, y: 2750, owner: 'Altın Başak İmp.', pop: 640, prosp: 68, prod: 'Ruhsal Ot · Tahıl', color: '#7ef5aa', rootElem: 'wood', desc: 'Gölge Söğüt\'e en yakın ölümlü köy. İlk ruhsal kök taraması için ideal!' },
    { id: 'zumrutkiyi_village', name: 'Zümrütkıyı Köyü', type: 'village', cont: 'jade_valley', x: -7900, y: 4550, owner: 'Altın Başak İmp.', pop: 510, prosp: 74, prod: 'İnci · Su Otu', color: '#7ef5aa', rootElem: 'water', desc: 'Körfez kıyısındaki balıkçı köyü. Su elementli adaylar sık çıkar.' },
    { id: 'cayirbasi_village', name: 'Çayırbaşı Köyü', type: 'village', cont: 'jade_valley', x: -5350, y: 2650, owner: 'Altın Başak İmp.', pop: 780, prosp: 72, prod: 'At · Deri · Ot', color: '#7ef5aa', rootElem: 'earth', desc: 'Hızlı kır atları ve kervan konaklama hanıyla ünlü verimli köy.' },
    { id: 'ruin_jade_dragon', name: 'Yeşim Ejderha Harabesi', type: 'ruin', cont: 'jade_valley', x: -8600, y: 3100, owner: 'Kadim Muhafızlar', pop: 0, prosp: 95, prod: 'Kadim Kılıç Parşömeni', color: '#56e3c2', desc: '1. Çağdan kalma yeşim tapınağı. Güçlü muhafızlar korur.' },

    // ===== KITA 2: GÖK SIRADAĞLARI / FIRTINA YAYLASI (9 Yerleşim) =====
    { id: 'demirtaht_city', name: 'Demirtaht Başkenti', type: 'city', cont: 'sky_peaks', x: 6400, y: -1200, owner: 'Demir Taht Krallığı', pop: 15200, prosp: 76, prod: 'Çelik · Yıldırım Taşı', color: '#9ab4cc', desc: 'Savaşçı ölümlü krallığın zırh ve mızrak dövme başkenti.' },
    { id: 'gok_yildirim_sect', name: 'Gök Yıldırım Zirvesi', type: 'sect', cont: 'sky_peaks', x: 8400, y: -2600, owner: 'Gök Yıldırım Tarikatı', pop: 560, prosp: 91, prod: 'Şimşek Kristali', color: '#5cc8ff', desc: 'Bulutlara uzanan zirvede 6 Yıldırım Sütunuyla korunan büyük tarikat.' },
    { id: 'firtina_kartali_clan', name: 'Fırtına Kartalı Konağı', type: 'clan', cont: 'sky_peaks', x: 9300, y: -700, owner: 'Fırtına Kartalı Klanı', pop: 260, prosp: 70, prod: 'Rüzgâr Tüyü · Yay', color: '#8ee8ff', desc: 'Usta yay ve rüzgâr tekniği kullanan bağımsız yayla klanı.' },
    { id: 'simsekbogazi_castle', name: 'Şimşekboğazı Kalesi', type: 'castle', cont: 'sky_peaks', x: 7500, y: -200, owner: 'Demir Taht Krallığı', pop: 1600, prosp: 72, prod: 'Demir · Zırh', color: '#9ab4cc', desc: 'Yıldırım Kanyonu güney geçidini tutan sarp kale.' },
    { id: 'kartalburun_castle', name: 'Kartalburun Kalesi', type: 'castle', cont: 'sky_peaks', x: 5000, y: -1900, owner: 'Demir Taht Krallığı', pop: 1250, prosp: 68, prod: 'Kereste · Gemi', color: '#9ab4cc', desc: 'Kutup köprüsüne bakan batı liman kalesi.' },
    { id: 'bakirtepe_village', name: 'Bakırtepe Köyü', type: 'village', cont: 'sky_peaks', x: 6900, y: -2550, owner: 'Demir Taht Krallığı', pop: 590, prosp: 64, prod: 'Bakır · Ruh Taşı', color: '#a8d5ff', rootElem: 'lightning', desc: 'Maden ocağı köyü. Yıldırım ve Metal köklü gençler sık görülür.' },
    { id: 'ruzgardere_village', name: 'Rüzgârdere Köyü', type: 'village', cont: 'sky_peaks', x: 8400, y: -1150, owner: 'Demir Taht Krallığı', pop: 470, prosp: 66, prod: 'Yün · Rüzgâr Otu', color: '#a8d5ff', rootElem: 'lightning', desc: 'Yüksek yaylada fırtına otları toplayan cesur dağ köyü.' },
    { id: 'bulutcayir_village', name: 'Bulutçayır Köyü', type: 'village', cont: 'sky_peaks', x: 5750, y: -2700, owner: 'Demir Taht Krallığı', pop: 620, prosp: 70, prod: 'Tahıl · At', color: '#a8d5ff', rootElem: 'wood', desc: 'Kervanların yaylaya çıkmadan önceki ana ikmal durağı.' },
    { id: 'ruin_sky_wind', name: 'Gök Rüzgârı Harabesi', type: 'ruin', cont: 'sky_peaks', x: 9600, y: -2300, owner: 'Kadim Muhafızlar', pop: 0, prosp: 95, prod: 'Yıldırım Tekniği', color: '#b392ff', desc: 'Kadim fırtına dizilerinin yıkık mabedi.' },

    // ===== KITA 3: KIZIL ÇÖL & VOLKAN DİYARI (9 Yerleşim) =====
    { id: 'kulhan_city', name: 'Külhan Başkenti', type: 'city', cont: 'crimson_desert', x: 3400, y: 8400, owner: 'Kül Bozkırı Hanlığı', pop: 13800, prosp: 71, prod: 'Obsidyen · Alev Otu', color: '#ff9f43', desc: 'Volkanik ticaret merkezi. Ruhsal Ot burada yüksek fiyattan satılır!' },
    { id: 'kizil_ocak_sect', name: 'Kızıl Ocak Mabedi', type: 'sect', cont: 'crimson_desert', x: 5300, y: 8900, owner: 'Kızıl Ocak Tarikatı', pop: 490, prosp: 85, prod: 'Kan Kristali · Alev', color: '#ff6b52', desc: 'Gölge Söğüt\'e saldıran acımasız Kızıl Ocak tarikatının kalesi.' },
    { id: 'alev_dovme_clan', name: 'Alev Dövme Loncası', type: 'clan', cont: 'crimson_desert', x: 6450, y: 7850, owner: 'Alev Dövme Klanı', pop: 310, prosp: 80, prod: 'Efsanevi Silahlar', color: '#ffb84d', desc: 'Volkan ateşinde ruhsal silah döven tarafsız demirci klanı.' },
    { id: 'obsidyen_castle', name: 'Obsidyen Kapı Kalesi', type: 'castle', cont: 'crimson_desert', x: 4250, y: 9900, owner: 'Kül Bozkırı Hanlığı', pop: 1550, prosp: 69, prod: 'Obsidyen · Demir', color: '#e07a5f', desc: 'Lav nehrinin güney geçidini tutan kara taş kale.' },
    { id: 'kukurt_castle', name: 'Kükürt Hisarı', type: 'castle', cont: 'crimson_desert', x: 4650, y: 7250, owner: 'Kül Bozkırı Hanlığı', pop: 1100, prosp: 63, prod: 'Kükürt · İksir', color: '#e07a5f', desc: 'Kuzey kaplıcalarını koruyan sınır hisarı.' },
    { id: 'kulkoy_village', name: 'Külköy', type: 'village', cont: 'crimson_desert', x: 2900, y: 9350, owner: 'Kül Bozkırı Hanlığı', pop: 530, prosp: 56, prod: 'Kömür · Alev Otu', color: '#ffc180', rootElem: 'fire', desc: 'Ağır vergi altında ezilen köy; kurtarırsan çok sadık müritler verir.' },
    { id: 'sicaksu_village', name: 'Sıcaksu Köyü', type: 'village', cont: 'crimson_desert', x: 6100, y: 9650, owner: 'Kül Bozkırı Hanlığı', pop: 480, prosp: 72, prod: 'Şifalı Su · Hap', color: '#ffc180', rootElem: 'fire', desc: 'Doğal simya kaplıcaları; Ateş köklü gençlerin yurdu.' },
    { id: 'kizilbozkir_village', name: 'Kızılbozkır Köyü', type: 'village', cont: 'crimson_desert', x: 3550, y: 7450, owner: 'Kül Bozkırı Hanlığı', pop: 610, prosp: 60, prod: 'Savaş Atı · Deri', color: '#ffc180', rootElem: 'earth', desc: 'Hanlığın bozkır süvarilerinin yetiştiği köy.' },
    { id: 'ruin_hell_forge', name: 'Cehennem Ocağı Harabesi', type: 'ruin', cont: 'crimson_desert', x: 6800, y: 8900, owner: 'Kadim Muhafızlar', pop: 0, prosp: 95, prod: 'Alev Dao Kalıbı', color: '#ff5e2b', desc: 'Lavlar arasında yükselen kadim demirci tapınağı.' },

    // ===== KITA 4: KARANLIK BATAKLIK & KARA ORMAN (9 Yerleşim) =====
    { id: 'sisliman_city', name: 'Sisliman Şehri', type: 'city', cont: 'shadow_marsh', x: -5100, y: -5600, owner: 'Sis Limanı Birliği', pop: 16400, prosp: 84, prod: 'Zehir Otu · Nadir Eşya', color: '#b392ff', desc: 'Sarı Hazine Cenneti ile bağlantılı özgür tüccar liman şehri.' },
    { id: 'kara_lotus_sect', name: 'Kara Lotus Zirvesi', type: 'sect', cont: 'shadow_marsh', x: -7200, y: -6700, owner: 'Kara Lotus Tarikatı', pop: 440, prosp: 86, prod: 'Gölge Tekniği · Simya', color: '#a57cff', desc: 'Sisler içindeki gizemli simya ve gölge suikast tarikatı.' },
    { id: 'gece_kurtlari_clan', name: 'Gece Kurtları Konağı', type: 'clan', cont: 'shadow_marsh', x: -8400, y: -5400, owner: 'Gece Kurtları Klanı', pop: 290, prosp: 73, prod: 'Gölge Kurdu · Tılsım', color: '#8f9bff', desc: 'Gece karanlığında avlanan cesur kurt binicisi klanı.' },
    { id: 'bataklik_burcu_castle', name: 'Bataklık Burcu', type: 'castle', cont: 'shadow_marsh', x: -6400, y: -4650, owner: 'Sis Limanı Birliği', pop: 1300, prosp: 71, prod: 'Kereste · Zehir', color: '#9c89cc', desc: 'Yeşim Vadi köprüsünü tutan sisli sınır kalesi.' },
    { id: 'karanlik_gecit_castle', name: 'Karanlık Geçit Kalesi', type: 'castle', cont: 'shadow_marsh', x: -5600, y: -7900, owner: 'Sis Limanı Birliği', pop: 1200, prosp: 67, prod: 'Gümüş Cevheri', color: '#9c89cc', desc: 'Kuzey buz denizine bakan gözetleme hisarı.' },
    { id: 'sislidere_village', name: 'Sislidere Köyü', type: 'village', cont: 'shadow_marsh', x: -6200, y: -6000, owner: 'Sis Limanı Birliği', pop: 550, prosp: 69, prod: 'Gece Otu · Mantar', color: '#cbb5ff', rootElem: 'water', desc: 'Simya otlarıyla dolu bataklık köyü.' },
    { id: 'karacinar_village', name: 'Karaçınar Köyü', type: 'village', cont: 'shadow_marsh', x: -7900, y: -7450, owner: 'Sis Limanı Birliği', pop: 620, prosp: 66, prod: 'Kadim Odun · Yay', color: '#cbb5ff', rootElem: 'wood', desc: 'Efsanevi yay ve asa kerestesi üreten orman köyü.' },
    { id: 'batifiyort_village', name: 'Batıfiyort Köyü', type: 'village', cont: 'shadow_marsh', x: -8900, y: -6300, owner: 'Sis Limanı Birliği', pop: 440, prosp: 74, prod: 'Balık · İnci', color: '#cbb5ff', rootElem: 'water', desc: 'Batı fiyortlarının sisli balıkçı köyü.' },
    { id: 'ruin_dark_thunder', name: 'Kara Yıldırım Harabesi', type: 'ruin', cont: 'shadow_marsh', x: -4500, y: -7200, owner: 'Kadim Muhafızlar', pop: 0, prosp: 95, prod: 'Gölge Kılıç Mirası', color: '#7ef9ff', desc: 'Batık tapınak; Kara Yıldırım Leviathanı yakındadır.' },

    // ===== KITA 5: GÜNEY BUZUL KIYISI (7 Yerleşim) =====
    { id: 'buzulkapi_city', name: 'Buzulkapı Şehri', type: 'city', cont: 'south_frost', x: -1200, y: 11800, owner: 'Kuzey Kalkanı Krallığı', pop: 11200, prosp: 74, prod: 'Buz Kristali · Kürk', color: '#8ee8ff', desc: '360° Buz Duvarı nöbetçilerinin lojistik başkenti.' },
    { id: 'buzul_kilici_sect', name: 'Buzul Kılıcı Zirvesi', type: 'sect', cont: 'south_frost', x: 700, y: 12300, owner: 'Buzul Kılıcı Tarikatı', pop: 380, prosp: 90, prod: 'Saf Buz Özü', color: '#bfefff', desc: 'Buz Duvarını canı pahasına koruyan onurlu kadim tarikat.' },
    { id: 'duvar_nobeti_castle', name: 'Duvar Nöbeti Hisarı', type: 'castle', cont: 'south_frost', x: -1500, y: 13500, owner: 'Kuzey Kalkanı Krallığı', pop: 1800, prosp: 78, prod: 'Buz Çeliği', color: '#8ab8cc', desc: 'Buz Duvarı ana geçidini tutan dev nöbet hisarı.' },
    { id: 'kristal_bogaz_castle', name: 'Kristal Boğaz Kalesi', type: 'castle', cont: 'south_frost', x: -3400, y: 11500, owner: 'Kuzey Kalkanı Krallığı', pop: 1150, prosp: 70, prod: 'Ruh Taşı', color: '#8ab8cc', desc: 'Yeşim Vadi buz köprüsünü koruyan sınır kalesi.' },
    { id: 'buzkiyi_village', name: 'Buzkıyı Köyü', type: 'village', cont: 'south_frost', x: -2700, y: 12550, owner: 'Kuzey Kalkanı Krallığı', pop: 410, prosp: 62, prod: 'Kürk · Buz Balığı', color: '#d4f5ff', rootElem: 'water', desc: 'Sert kış şartlarında yetişen dayanıklı buzul köyü.' },
    { id: 'karlivadi_village', name: 'Karlıvadi Köyü', type: 'village', cont: 'south_frost', x: 250, y: 11100, owner: 'Kuzey Kalkanı Krallığı', pop: 390, prosp: 65, prod: 'Kar Lotusu (Nadir!)', color: '#d4f5ff', rootElem: 'water', desc: 'Efsanevi Kar Lotusu\'nun yetiştiği gizli vadi köyü.' },
    { id: 'ruin_frozen_sanctum', name: 'Donmuş Mabed Harabesi', type: 'ruin', cont: 'south_frost', x: 1700, y: 12650, owner: 'Kadim Muhafızlar', pop: 0, prosp: 95, prod: 'Buzul Dao Mührü', color: '#9ef7ff', desc: '2. Çağdan kalma buz zindanı.' },

    // ===== KITA 6: MERKEZ KUTUP DAO EKSENİ (5 Yerleşim — Toplam 48!) =====
    { id: 'yildizkapi_city', name: 'Yıldızkapı Şehri', type: 'city', cont: 'pole', x: -650, y: 650, owner: 'Yüce Dao Konseyi', pop: 9500, prosp: 95, prod: 'Gök Taşı · İksir', color: '#fff3c4', desc: '6 kıtanın en büyük ustalarının buluştuğu kutsal merkez şehir.' },
    { id: 'yuce_dao_sect', name: 'Yüce Dao Mabedi', type: 'sect', cont: 'pole', x: 0, y: -150, owner: 'Yüce Dao Konseyi', pop: 320, prosp: 98, prod: 'Evrensel Teknikler', color: '#ffe27a', desc: 'Göksel Diskin kalbindeki Yüce Dao Konseyi merkezi.' },
    { id: 'kuzey_kopru_castle', name: 'Kuzey Köprü Hisarı', type: 'castle', cont: 'pole', x: 900, y: -450, owner: 'Yüce Dao Konseyi', pop: 1500, prosp: 90, prod: 'Yıldız Çeliği', color: '#e6f5ff', desc: 'Merkez kutsal adanın doğu köprüsünü tutan hisar.' },
    { id: 'yildizkoy_village', name: 'Yıldızköy', type: 'village', cont: 'pole', x: -750, y: -650, owner: 'Yüce Dao Konseyi', pop: 680, prosp: 92, prod: 'Gök Çayı · Altın Ot', color: '#fff6d6', rootElem: 'lightning', desc: 'Kadim soy torunlarının köyü. Efsanevi kök şansı en yüksek yer!' },
    { id: 'ruin_star_tower', name: 'Çatlak Yıldız Kulesi', type: 'ruin', cont: 'pole', x: 550, y: 850, owner: 'Kadim Muhafızlar', pop: 0, prosp: 100, prod: 'Dao Lordu Mirası', color: '#ffe27a', desc: 'İlk Çağdan kalma çatlak Dao ekseni kulesi.' },

    // ===== BUZUL SINIR MUHAFIZLARI — 360° BUZ DUVARI KARAKOLLARI (Ayrı Bağımsız Güç!) =====
    ...[
      ['border_north', 'Kuzey Buzul Karakolu', -Math.PI / 2],
      ['border_ne', 'Gök-Buz Gözcü Burcu', -Math.PI / 6],
      ['border_se', 'Kızıl-Ayaz Sınır Kalesi', Math.PI / 6],
      ['border_south', 'Güney Buzul Geçidi', Math.PI / 2],
      ['border_sw', 'Yeşim-Buzul Karakolu', (5 * Math.PI) / 6],
      ['border_nw', 'Batı Sisli Sınır Burcu', -(5 * Math.PI) / 6]
    ].map(([id, name, ang]) => ({
      id,
      name,
      type: 'castle',
      cont: 'ice_border',
      x: Math.round(Math.cos(ang) * (ICE_WALL_INNER - 240)),
      y: Math.round(Math.sin(ang) * (ICE_WALL_INNER - 240)),
      owner: 'Buzul Sınır Muhafızları',
      pop: 950,
      prosp: 82,
      prod: 'Buzul Zırhı · Nöbet Erzağı',
      color: '#78d6ff',
      desc: 'Buz Duvarı’nda dış uzay istilacılarına karşı nöbet tutan bağımsız Buzul Sınır Muhafızları karakolu.'
    }))
  ];
}

// Build visible stone/dirt trade roads connecting nearby settlements on each continent
export function createRoads(settlements) {
  const roads = [];
  const byCont = {};
  for (const s of settlements) {
    if (s.cont === 'ice_border') continue;
    if (!byCont[s.cont]) byCont[s.cont] = [];
    byCont[s.cont].push(s);
  }
  for (const contId of Object.keys(byCont)) {
    const list = byCont[contId];
    // Connect each settlement to its 2 nearest neighbors on the same continent (minimum spanning + loop)
    const seen = new Set();
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      const neighbors = list
        .filter((_, j) => j !== i)
        .sort((u, v) => Math.hypot(u.x - a.x, u.y - a.y) - Math.hypot(v.x - a.x, v.y - a.y))
        .slice(0, 2);
      for (const b of neighbors) {
        const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const mx = (a.x + b.x) / 2 + (seededVal(a.x * 0.01 + b.y * 0.01) - 0.5) * 320;
        const my = (a.y + b.y) / 2 + (seededVal(a.y * 0.01 - b.x * 0.01) - 0.5) * 320;
        roads.push({ x1: a.x, y1: a.y, cx: mx, cy: my, x2: b.x, y2: b.y, cont: contId });
      }
    }
  }
  return roads;
}
