// ==================== 64x64 & 96x96 LAYERED PIXEL ART ENGINE ====================
// Procedural high-detail shaded pixel art with LRU offscreen caching (60 FPS on mobile!)

const SPRITE_CACHE = new Map();
const MAX_CACHE = 240;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function clampByte(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function shadeHex(hex, factor = 0) {
  if (!hex || typeof hex !== 'string' || hex[0] !== '#') return hex || '#888888';
  let h = hex.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const num = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(num)) return hex;
  let r = (num >> 16) & 255;
  let g = (num >> 8) & 255;
  let b = num & 255;
  if (factor < 0) {
    const m = 1 + factor;
    r = r * m * 0.92;
    g = g * m * 0.97;
    b = Math.min(255, b * m * 1.12 + 10 * (-factor));
  } else {
    r += (255 - r) * factor * 1.06;
    g += (250 - g) * factor;
    b += (220 - b) * factor * 0.85;
  }
  return '#' + ((1 << 24) + (clampByte(r) << 16) + (clampByte(g) << 8) + clampByte(b)).toString(16).slice(1);
}

// Adds a crisp 1px cohesive dark-indigo silhouette contour around a cached sprite (runs once on cache miss!)
function applyPixelOutline(canvas, r = 18, gr = 22, b = 30) {
  const w = canvas.width, h = canvas.height;
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const out = new Uint8ClampedArray(d);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] > 20) continue;
      if (d[i - 4 + 3] > 180 || d[i + 4 + 3] > 180 || d[i - w * 4 + 3] > 180 || d[i + w * 4 + 3] > 180) {
        out[i] = r; out[i + 1] = gr; out[i + 2] = b; out[i + 3] = 235;
      }
    }
  }
  img.data.set(out);
  ctx.putImageData(img, 0, 0);
}

function px(g, x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function outlinedBox(g, x, y, w, h, fill, outline, hi = null, sh = null) {
  px(g, x - 1, y, w + 2, h, outline);
  px(g, x, y - 1, w, h + 2, outline);
  px(g, x, y, w, h, fill);
  if (hi) px(g, x, y, Math.max(1, Math.floor(w * 0.45)), Math.max(1, Math.floor(h * 0.35)), hi);
  if (sh) px(g, x + Math.floor(w * 0.65), y + 1, Math.max(1, Math.ceil(w * 0.35)), h - 1, sh);
}

export const REALM_OUTFIT_NAMES = [
  'Keten Köy Tuniği',
  'Yeşim Mürit Cübbesi',
  'Gümüş Omuzluklu Savaş Cübbesi',
  'Altın Çekirdek Zırhlı Cübbesi',
  'Gök İpeği Başlangıç Cübbesi',
  'Yıldırım Nakışlı Usta Zırhı',
  'Yıldız Gecesi Boşluk Pelerini',
  'Ejderha Pullu İmparator Zırhı',
  'Gök Gürültüsü Savaş Lordu Zırhı',
  'Göksel Yükseliş Işık Cübbesi',
  'Kristal Ölümsüz Kral Zırhı',
  'Güneş-Ay Altın İmparator Cübbesi',
  'Kozmik Yüce Dao Lordu Cübbesi'
];

// ==================== 64x64 CULTIVATOR PAPER-DOLL SPRITE ====================
export function getCultivatorSprite64(opts) {
  const {
    realm = 0,
    robe = '#2f5d4b',
    trim = '#f6c445',
    blade = '#7af5d8',
    aura = '#56e3c2',
    weaponType = 'sword',
    pose = 'idle', // 'idle' | 'walk' | 'attack' | 'parry' | 'meditate'
    frame = 0,     // 0..3
    hurt = false,
    isMerchant = false
  } = opts;

  const key = `c|${realm}|${robe}|${trim}|${blade}|${aura}|${weaponType}|${pose}|${frame}|${hurt ? 1 : 0}|${isMerchant ? 1 : 0}`;
  if (SPRITE_CACHE.has(key)) return SPRITE_CACHE.get(key);
  if (SPRITE_CACHE.size >= MAX_CACHE) {
    SPRITE_CACHE.delete(SPRITE_CACHE.keys().next().value);
  }

  const canvas = makeCanvas(64, 64);
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;

  const rCol = hurt ? '#ffffff' : robe;
  const rOut = hurt ? '#ffd8d8' : shadeHex(robe, -0.52);
  const rShd = hurt ? '#ffe8e8' : shadeHex(robe, -0.24);
  const rHi = hurt ? '#ffffff' : shadeHex(robe, 0.25);

  const tCol = hurt ? '#fff0d8' : trim;
  const tOut = hurt ? '#ffd0b0' : shadeHex(trim, -0.45);
  const tHi = hurt ? '#ffffff' : shadeHex(trim, 0.35);

  const skin = hurt ? '#ffffff' : '#f2cfb2';
  const skinSh = hurt ? '#ffeaea' : '#d6aa87';
  const skinOut = hurt ? '#ffcccc' : '#7a523c';
  const hair = '#1a2029';
  const hairHi = '#323d4d';

  const cx = 32;
  const sway = (frame === 1 ? 1 : frame === 3 ? -1 : 0);
  const breathe = (pose === 'idle' && (frame === 1 || frame === 2)) ? 1 : 0;
  const baseY = pose === 'meditate' ? 4 : breathe;

  // --- LAYER 1: BACK CAPE & REALM 9+ DIVINE ENERGY WINGS ---
  if (!isMerchant && realm >= 9) {
    // Celestial translucent Dao Wings
    const wingY = 20 + baseY + sway;
    const wCol = shadeHex(aura, 0.2);
    px(g, cx - 26, wingY - 2, 12, 4, wCol);
    px(g, cx - 24, wingY + 2, 11, 5, aura);
    px(g, cx - 21, wingY + 7, 9, 5, shadeHex(aura, -0.2));
    px(g, cx + 14, wingY - 2, 12, 4, wCol);
    px(g, cx + 13, wingY + 2, 11, 5, aura);
    px(g, cx + 12, wingY + 7, 9, 5, shadeHex(aura, -0.2));
  }
  if (!isMerchant && realm >= 2) {
    // Flowing Xianxia Cape behind body
    const capeCol = realm >= 6 ? '#1b1d38' : shadeHex(robe, -0.18);
    const capeOut = shadeHex(capeCol, -0.5);
    const capeW = realm >= 5 ? 24 : 20;
    const capeLen = pose === 'meditate' ? 18 : 26;
    outlinedBox(g, cx - capeW / 2 - 1 + sway, 24 + baseY, capeW, capeLen, capeCol, capeOut);
    px(g, cx - capeW / 2 - 1 + sway, 24 + baseY + capeLen - 3, capeW, 3, tCol);
    if (realm >= 6) {
      // Starlight speckles inside cosmic cape!
      px(g, cx - 7 + sway, 30 + baseY, 2, 2, '#fff5c0');
      px(g, cx + 5 + sway, 36 + baseY, 2, 2, '#9ef7ff');
      px(g, cx - 3 + sway, 42 + baseY, 2, 2, '#ffe27a');
    }
  }

  // --- LAYER 2: LEGS, BOOTS & LOWER ROBE SKIRT (OR LOTUS MEDITATION) ---
  if (pose === 'meditate') {
    // Cross-legged Lotus Pose
    outlinedBox(g, cx - 14, 43 + baseY, 28, 9, rCol, rOut, rHi, rShd);
    px(g, cx - 12, 49 + baseY, 24, 3, tCol);
    px(g, cx - 11, 46 + baseY, 6, 4, '#242b29'); // left foot tucked
    px(g, cx + 5, 46 + baseY, 6, 4, '#242b29');  // right foot tucked
  } else {
    const lStep = pose === 'walk' ? (frame === 1 ? -3 : frame === 3 ? 3 : 0) : 0;
    const rStep = -lStep;
    // Boots
    outlinedBox(g, cx - 8, 49 + lStep, 6, 9, '#23282b', '#0d1012', '#3c454a');
    outlinedBox(g, cx + 2, 49 + rStep, 6, 9, '#23282b', '#0d1012', '#3c454a');
    if (realm >= 3) {
      px(g, cx - 8, 50 + lStep, 6, 2, tCol);
      px(g, cx + 2, 50 + rStep, 6, 2, tCol);
    }
    // Flowing Lower Robe Skirt (2 layers with gold/jade hem)
    outlinedBox(g, cx - 11 + sway, 39 + baseY, 22, 13, rCol, rOut, rHi, rShd);
    px(g, cx - 2 + sway, 40 + baseY, 4, 12, tCol); // center tabard strip
    px(g, cx - 11 + sway, 50 + baseY, 22, 2, tCol); // bottom hem trim
  }

  // --- LAYER 3: TORSO, CROSSED XIANXIA COLLAR, SASH & REALM ARMOR ---
  outlinedBox(g, cx - 10, 25 + baseY, 20, 16, rCol, rOut, rHi, rShd);
  // Traditional crossed V-collar inner white silk
  px(g, cx - 5, 25 + baseY, 10, 4, '#f0f7f4');
  px(g, cx - 4, 26 + baseY, 3, 5, tCol);
  px(g, cx + 1, 26 + baseY, 3, 5, tCol);
  px(g, cx - 2, 29 + baseY, 4, 8, tCol);

  // Waist Sash & Hanging Jade Talisman
  px(g, cx - 10, 37 + baseY, 20, 4, tOut);
  px(g, cx - 10, 38 + baseY, 20, 2, tCol);
  px(g, cx - 3, 37 + baseY, 6, 4, aura); // center jade buckle
  px(g, cx - 2, 38 + baseY, 4, 2, '#ffffff');
  px(g, cx - 7, 41 + baseY, 3, 6, aura); // hanging jade pendant

  // Realm 3+ Chest Seal & Layered Shoulder Pauldrons!
  if (!isMerchant && realm >= 2) {
    const pCol = realm >= 4 ? tCol : '#b8c8d4';
    const pOut = shadeHex(pCol, -0.5);
    const pHi = shadeHex(pCol, 0.38);
    outlinedBox(g, cx - 14, 24 + baseY, 6, 6, pCol, pOut, pHi);
    outlinedBox(g, cx + 8, 24 + baseY, 6, 6, pCol, pOut, pHi);
  }
  if (!isMerchant && realm >= 4) {
    // Glowing Golden Core / Dao Chest Emblem
    px(g, cx - 2, 31 + baseY, 4, 4, aura);
    px(g, cx - 1, 32 + baseY, 2, 2, '#ffffff');
  }

  // Sleeves / Arms
  const lArmY = 27 + baseY + (pose === 'walk' ? -sway * 2 : 0);
  const rArmY = 27 + baseY + (pose === 'attack' ? -3 : pose === 'parry' ? -2 : sway * 2);
  outlinedBox(g, cx - 14, lArmY, 5, 11, rCol, rOut, rHi, rShd);
  px(g, cx - 14, lArmY + 9, 5, 2, tCol);
  px(g, cx - 13, lArmY + 11, 3, 3, skin);
  outlinedBox(g, cx + 9, rArmY, 5, 11, rCol, rOut, rHi, rShd);
  px(g, cx + 9, rArmY + 9, 5, 2, tCol);
  px(g, cx + 10, rArmY + 11, 3, 3, skin);

  // --- LAYER 4: HEAD, FACE, FLOWING HAIR & REALM CROWNS ---
  // Back flowing long hair locks
  px(g, cx - 10, 15 + baseY, 4, 15 + sway, hair);
  px(g, cx + 6, 15 + baseY, 4, 14 - sway, hair);
  // Face
  outlinedBox(g, cx - 7, 12 + baseY, 14, 13, skin, skinOut, null, skinSh);
  // Eyes (serene closed during meditation, sharp during combat)
  if (pose === 'meditate') {
    px(g, cx - 4, 19 + baseY, 3, 1, '#2a1d17');
    px(g, cx + 2, 19 + baseY, 3, 1, '#2a1d17');
  } else {
    px(g, cx - 4, 17 + baseY, 3, 3, '#171c24');
    px(g, cx + 2, 17 + baseY, 3, 3, '#171c24');
    px(g, cx - 3, 17 + baseY, 1, 1, '#ffffff');
    px(g, cx + 3, 17 + baseY, 1, 1, '#ffffff');
    if (pose === 'attack' || pose === 'parry') {
      px(g, cx - 4, 16 + baseY, 3, 1, hair); // fierce brow
      px(g, cx + 2, 16 + baseY, 3, 1, hair);
    }
  }
  // Hair crown & bangs
  px(g, cx - 8, 10 + baseY, 16, 5, hair);
  px(g, cx - 6, 11 + baseY, 5, 2, hairHi);
  px(g, cx - 8, 14 + baseY, 3, 5, hair);
  px(g, cx + 5, 14 + baseY, 3, 5, hair);

  if (isMerchant) {
    // Detailed Conical Bamboo Merchant Hat (Douli)
    outlinedBox(g, cx - 16, 10 + baseY, 32, 4, '#d9b166', '#6b4c1e', '#f5d896');
    outlinedBox(g, cx - 11, 6 + baseY, 22, 4, '#c49b50', '#6b4c1e', '#e8c47c');
    px(g, cx - 5, 4 + baseY, 10, 2, '#a8813c');
  } else {
    // Topknot Bun + Evolving Crown / Headband
    outlinedBox(g, cx - 4, 6 + baseY, 8, 5, hair, '#0c0f14', hairHi);
    px(g, cx - 7, 13 + baseY, 14, 2, tCol); // headband
    if (realm >= 1 && realm < 3) {
      // Jade/Silver Hairpin
      px(g, cx - 7, 7 + baseY, 14, 2, aura);
    } else if (realm >= 3) {
      // Ornate Golden / Sovereign Cultivator Crown!
      const crCol = realm >= 6 ? aura : tCol;
      outlinedBox(g, cx - 5, 5 + baseY, 10, 5, crCol, shadeHex(crCol, -0.5), '#ffffff');
      px(g, cx - 2, 2 + baseY, 4, 3, crCol);
      px(g, cx - 1, 3 + baseY, 2, 2, '#ffffff');
      if (realm >= 9) {
        // Celestial Dao Halo Ring behind head
        px(g, cx - 11, 5 + baseY, 2, 8, '#ffe27a');
        px(g, cx + 9, 5 + baseY, 2, 8, '#ffe27a');
        px(g, cx - 9, 2 + baseY, 18, 2, '#ffe27a');
      }
    }
    // Flowing Ribbon / Hair Tail
    px(g, cx - 11, 13 + baseY + sway, 3, 12, aura);
  }

  // --- LAYER 5: DETAILED 64x64 EQUIPPED WEAPON ---
  if (!isMerchant && pose !== 'meditate') {
    const bOut = shadeHex(blade, -0.5);
    const bHi = '#ffffff';
    if (pose === 'parry') {
      // Crossed defensive sword guard across torso!
      outlinedBox(g, cx - 4, 18 + baseY, 22, 4, blade, bOut, bHi);
      px(g, cx - 6, 16 + baseY, 4, 8, tCol);
    } else if (weaponType === 'bow') {
      const bx = cx + 13 + (pose === 'attack' ? 2 : 0);
      px(g, bx, 18 + baseY, 3, 24, '#7a4c28');
      px(g, bx + 2, 20 + baseY, 3, 4, tCol);
      px(g, bx + 2, 36 + baseY, 3, 4, tCol);
      px(g, bx - 2, 20 + baseY, 1, 20, '#d8f9ff'); // energy bowstring
      if (pose === 'attack') {
        px(g, bx - 2, 29 + baseY, 14, 2, blade); // glowing arrow drawn!
        px(g, bx + 11, 28 + baseY, 3, 4, '#ffffff');
      }
    } else if (weaponType === 'spear') {
      const sx = cx + 14;
      const sy = pose === 'attack' ? 6 : 12;
      px(g, sx, sy + 10 + baseY, 3, 34, '#5e3c23');
      px(g, sx - 1, sy + 8 + baseY, 5, 4, '#ef5b5b'); // crimson tassel
      outlinedBox(g, sx - 1, sy - 2 + baseY, 5, 11, blade, bOut, bHi);
    } else if (weaponType === 'staff') {
      const sx = cx + 14;
      const sy = pose === 'attack' ? 8 : 13;
      px(g, sx, sy + 8 + baseY, 3, 34, '#6e4a2b');
      outlinedBox(g, sx - 3, sy + baseY, 9, 9, blade, bOut, bHi);
    } else {
      // Jian Eastern Sword / Flying Sword
      const sx = cx + 13;
      if (pose === 'attack') {
        // Horizontal forward slash extension!
        outlinedBox(g, sx - 2, 27 + baseY, 20, 4, blade, bOut, bHi);
        px(g, sx - 4, 24 + baseY, 3, 10, tCol);
        px(g, sx - 8, 28 + baseY, 4, 2, '#4f3320');
      } else {
        outlinedBox(g, sx, 11 + baseY, 4, 22, blade, bOut, bHi);
        px(g, sx - 3, 33 + baseY, 10, 3, tCol);
        px(g, sx + 1, 36 + baseY, 2, 6, '#4f3320');
      }
    }
  }

  applyPixelOutline(canvas, 16, 20, 26);
  SPRITE_CACHE.set(key, canvas);
  return canvas;
}

// ==================== 64x64 & 96x96 SHADED PIXEL ART BEASTS & BOSSES ====================
export function getBeastSprite64(btype, color, accent, frame = 0, hurt = false, isBoss = false, bossPhase = 1) {
  const size = isBoss ? 96 : 64;
  const key = `b|${btype}|${color}|${accent}|${frame}|${hurt ? 1 : 0}|${isBoss ? 1 : 0}|${bossPhase}`;
  if (SPRITE_CACHE.has(key)) return SPRITE_CACHE.get(key);
  if (SPRITE_CACHE.size >= MAX_CACHE) {
    SPRITE_CACHE.delete(SPRITE_CACHE.keys().next().value);
  }

  const canvas = makeCanvas(size, size);
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;

  const col = hurt ? '#ffffff' : (color || '#56e3c2');
  const acc = hurt ? '#ffe0e0' : (accent || '#ffe27a');
  const out = hurt ? '#ffcccc' : shadeHex(col, -0.55);
  const shd = hurt ? '#ffe8e8' : shadeHex(col, -0.25);
  const hi = hurt ? '#ffffff' : shadeHex(col, 0.3);

  const bob = frame === 1 ? -2 : frame === 3 ? 1 : 0;
  const cx = Math.floor(size / 2);
  const cy = Math.floor(size * 0.62);

  if (isBoss) {
    // 96x96 Massive Shaded Realm Boss (Dragon / Sovereign Beast)
    const phaseGlow = bossPhase >= 3 ? '#ff4d4d' : bossPhase === 2 ? '#ff9f43' : acc;
    // Giant sweeping wings / aura fins
    outlinedBox(g, cx - 40, cy - 34 + bob, 22, 16, acc, out, hi);
    outlinedBox(g, cx + 18, cy - 34 + bob, 22, 16, acc, out, hi);
    // Tail coils
    outlinedBox(g, cx - 34, cy - 4 - bob, 20, 14, col, out, hi, shd);
    // Armored Muscular Torso
    outlinedBox(g, cx - 22, cy - 20 + bob, 44, 28, col, out, hi, shd);
    // Belly scales
    for (let i = 0; i < 4; i++) px(g, cx - 10 + i * 6, cy - 8 + bob, 4, 12, phaseGlow);
    // Claws / Legs
    outlinedBox(g, cx - 18, cy + 6, 10, 14, shd, out);
    outlinedBox(g, cx + 8, cy + 6, 10, 14, shd, out);
    // Horned Dragon Head
    outlinedBox(g, cx + 6, cy - 36 + bob, 26, 22, col, out, hi, shd);
    // Horns & Crown
    outlinedBox(g, cx + 8, cy - 46 + bob, 5, 11, phaseGlow, out, '#ffffff');
    outlinedBox(g, cx + 21, cy - 46 + bob, 5, 11, phaseGlow, out, '#ffffff');
    // Glowing fierce eyes & fangs
    px(g, cx + 22, cy - 29 + bob, 5, 4, '#ffef78');
    px(g, cx + 24, cy - 28 + bob, 2, 2, '#ff2b2b');
    px(g, cx + 18, cy - 16 + bob, 12, 3, '#ffffff');
  } else if (btype === 'fox') {
    // 64x64 Spirit Nine-Tail / Three-Tail Jade Fox
    const tw = frame === 1 ? -3 : frame === 3 ? 3 : 0;
    outlinedBox(g, cx - 24, cy - 14 + tw, 15, 7, acc, out, '#ffffff');
    outlinedBox(g, cx - 22, cy - 6 - tw, 14, 6, col, out, hi);
    outlinedBox(g, cx - 12, cy - 8 + bob, 24, 14, col, out, hi, shd);
    px(g, cx - 8, cy + 6, 4, 8, shd);
    px(g, cx + 4, cy + 6, 4, 8, shd);
    outlinedBox(g, cx + 4, cy - 19 + bob, 15, 13, col, out, hi, shd);
    outlinedBox(g, cx + 5, cy - 26 + bob, 4, 7, acc, out, '#ffffff');
    outlinedBox(g, cx + 13, cy - 26 + bob, 4, 7, acc, out, '#ffffff');
    px(g, cx + 13, cy - 14 + bob, 3, 3, '#ffe26a');
    px(g, cx + 18, cy - 11 + bob, 3, 2, '#181c22');
  } else if (btype === 'serpent') {
    // 64x64 Coiled Sky Serpent
    for (let s = 4; s >= 0; s--) {
      const sy = cy - 4 + Math.round(Math.sin(frame * 1.5 + s * 1.1) * 5);
      outlinedBox(g, cx - 20 + s * 7, sy, 11, 10, s % 2 === 0 ? col : acc, out, hi);
    }
    outlinedBox(g, cx + 8, cy - 18 + bob, 15, 12, col, out, hi, shd);
    px(g, cx + 9, cy - 23 + bob, 3, 5, acc); // horn
    px(g, cx + 17, cy - 14 + bob, 3, 3, '#ffe26a');
    px(g, cx + 23, cy - 10 + bob, 5, 2, '#ff5b5b'); // forked tongue
  } else if (btype === 'tortoise') {
    // 64x64 Iron-Rune Spirit Tortoise
    outlinedBox(g, cx - 18, cy - 16 + bob, 36, 20, col, out, hi, shd);
    outlinedBox(g, cx - 13, cy - 21 + bob, 26, 9, shd, out, acc);
    px(g, cx - 6, cy - 17 + bob, 12, 4, acc); // glowing rune
    outlinedBox(g, cx - 15, cy + 4, 7, 8, '#5a6e66', out);
    outlinedBox(g, cx + 8, cy + 4, 7, 8, '#5a6e66', out);
    outlinedBox(g, cx + 16, cy - 8 + bob, 11, 10, '#6c8279', out, '#8da89d');
    px(g, cx + 23, cy - 5 + bob, 3, 2, '#ffe26a');
  } else {
    // 64x64 Flame / Spirit Tiger
    outlinedBox(g, cx - 22, cy - 12 + bob, 10, 5, acc, out); // tail
    outlinedBox(g, cx - 16, cy - 12 + bob, 32, 18, col, out, hi, shd);
    px(g, cx - 10, cy - 11 + bob, 4, 15, '#3d1c0c'); // stripes
    px(g, cx - 1, cy - 11 + bob, 4, 15, '#3d1c0c');
    px(g, cx + 8, cy - 11 + bob, 3, 14, '#3d1c0c');
    outlinedBox(g, cx - 14, cy + 6, 6, 9, shd, out);
    outlinedBox(g, cx + 8, cy + 6, 6, 9, shd, out);
    outlinedBox(g, cx + 10, cy - 22 + bob, 16, 15, col, out, hi, shd);
    outlinedBox(g, cx + 8, cy - 26 + bob, 18, 6, acc, out, '#ffffff'); // flame mane
    px(g, cx + 20, cy - 17 + bob, 3, 3, '#fff078');
  }

  applyPixelOutline(canvas, 16, 20, 26);
  SPRITE_CACHE.set(key, canvas);
  return canvas;
}
