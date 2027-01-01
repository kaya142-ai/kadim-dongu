// ==================== STUDIO-GRADE 16-BIT/32-BIT XIANXIA PIXEL ART ATLAS ====================
// Pre-rendered, hue-shifted, shaded & outlined offscreen pixel-art sprites and 128x128 terrain tiles.
// Eliminates crude flat rectangles while maintaining locked 60 FPS on mobile WebViews!

const ATLAS_CACHE = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function clamp(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

// Hue-shifted color shading (shadows shift cooler toward indigo/teal, highlights shift warmer toward cream/gold)
export function shiftColor(hex, amt = 0) {
  if (!hex || typeof hex !== 'string' || hex[0] !== '#') return hex || '#778888';
  let h = hex.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const num = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(num)) return hex;
  let r = (num >> 16) & 255;
  let g = (num >> 8) & 255;
  let b = num & 255;
  if (amt < 0) {
    const m = 1 + amt;
    r = r * m * 0.92;
    g = g * m * 0.97;
    b = Math.min(255, b * m * 1.12 + 8 * (-amt));
  } else {
    r = r + (255 - r) * amt * 1.08;
    g = g + (250 - g) * amt * 1.02;
    b = b + (220 - b) * amt * 0.82;
  }
  return '#' + ((1 << 24) + (clamp(r) << 16) + (clamp(g) << 8) + clamp(b)).toString(16).slice(1);
}

// Deterministic pixel hash for subtle organic dithering & bark/stone grain
function hash2(x, y) {
  let n = (x * 374761393 + y * 668265263) ^ (x * y);
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

// Draw a pixel-stepped organic disc/cluster (with optional toroidal tile wrapping for seamless terrain!)
function pxDisc(g, cx, cy, rx, ry, col, dither = 0, step = 2, wrapSize = 0) {
  g.fillStyle = col;
  const x0 = Math.floor((cx - rx) / step) * step;
  const x1 = Math.ceil((cx + rx) / step) * step;
  const y0 = Math.floor((cy - ry) / step) * step;
  const y1 = Math.ceil((cy + ry) / step) * step;
  for (let y = y0; y <= y1; y += step) {
    for (let x = x0; x <= x1; x += step) {
      const dx = (x - cx) / Math.max(1, rx);
      const dy = (y - cy) / Math.max(1, ry);
      const d = dx * dx + dy * dy;
      if (d <= 1) {
        if (dither > 0 && d > 0.62 && hash2(x, y) < dither) continue;
        const wx = wrapSize > 0 ? ((x % wrapSize) + wrapSize) % wrapSize : x;
        const wy = wrapSize > 0 ? ((y % wrapSize) + wrapSize) % wrapSize : y;
        g.fillRect(wx, wy, step, step);
      }
    }
  }
}

function pxFill(g, x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// ==================== 1. RICH 128x128 PIXEL-ART BIOME TERRAIN TILES ====================
const TERRAIN_PATTERNS = {};
export function getRichBiomePattern(ctx, biome) {
  if (TERRAIN_PATTERNS[biome]) return TERRAIN_PATTERNS[biome];
  const S = 128;
  const c = makeCanvas(S, S);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  if (biome === 'valley') {
    // Seamless layered meadow: toroidal shade patches, organic grass blades & soft wildflowers
    for (let i = 0; i < 16; i++) {
      const rx = Math.floor(hash2(i, 11) * S);
      const ry = Math.floor(hash2(i, 29) * S);
      pxDisc(g, rx, ry, 14 + (i % 4) * 4, 10 + (i % 3) * 3, i % 2 === 0 ? 'rgba(20, 48, 30, 0.16)' : 'rgba(98, 168, 92, 0.12)', 0.55, 2, S);
    }
    // Fine grass tufts (3-blade pixel clusters with base shadow)
    for (let i = 0; i < 28; i++) {
      const gx = Math.floor(hash2(i + 40, 7) * (S - 10)) + 4;
      const gy = Math.floor(hash2(i + 40, 19) * (S - 10)) + 4;
      pxFill(g, gx, gy + 4, 6, 2, 'rgba(15, 38, 24, 0.28)');
      pxFill(g, gx, gy + 1, 2, 3, 'rgba(92, 166, 94, 0.36)');
      pxFill(g, gx + 2, gy - 1, 2, 5, 'rgba(126, 202, 114, 0.40)');
      pxFill(g, gx + 4, gy + 1, 2, 3, 'rgba(74, 142, 82, 0.34)');
    }
    // Subtle pebbles & soft cream/blush wildflowers
    const flowers = [[18, 24, '#f5e49c'], [74, 16, '#f2b8c6'], [104, 64, '#f5e49c'], [38, 96, '#d9f2e6'], [92, 108, '#f2b8c6']];
    for (const [fx, fy, fc] of flowers) {
      pxFill(g, fx - 1, fy + 2, 4, 2, 'rgba(20, 48, 28, 0.4)');
      pxFill(g, fx, fy, 2, 2, fc);
      pxFill(g, fx + 2, fy + 1, 2, 2, 'rgba(255,255,255,0.45)');
    }
  } else if (biome === 'desert') {
    // Wind-sculpted dune ridges, warm ochre highlights & cracked desert stones
    for (let y = 10; y < S; y += 22) {
      for (let x = 0; x < S; x += 4) {
        const wave = Math.round(Math.sin((x / S) * Math.PI * 2 + y * 0.1) * 4);
        pxFill(g, x, y + wave, 4, 2, 'rgba(246, 205, 138, 0.22)');
        pxFill(g, x, y + wave + 2, 4, 2, 'rgba(96, 46, 22, 0.24)');
      }
    }
    for (let i = 0; i < 16; i++) {
      const rx = Math.floor(hash2(i, 71) * (S - 8));
      const ry = Math.floor(hash2(i, 83) * (S - 8));
      pxFill(g, rx, ry + 2, 6, 3, 'rgba(72, 34, 18, 0.34)');
      pxFill(g, rx + 1, ry, 4, 2, 'rgba(220, 170, 110, 0.32)');
    }
  } else if (biome === 'mountain') {
    // Layered alpine slate strata, mossy crevices & mountain heather
    for (let i = 0; i < 20; i++) {
      const rx = Math.floor(hash2(i, 51) * S);
      const ry = Math.floor(hash2(i, 61) * S);
      pxDisc(g, rx, ry, 9, 5, i % 2 ? 'rgba(24, 38, 38, 0.28)' : 'rgba(138, 178, 168, 0.18)', 0.4, 2);
    }
    for (let i = 0; i < 20; i++) {
      const gx = Math.floor(hash2(i + 90, 13) * (S - 8));
      const gy = Math.floor(hash2(i + 90, 23) * (S - 8));
      pxFill(g, gx, gy + 2, 8, 2, 'rgba(16, 28, 28, 0.34)');
      pxFill(g, gx + 1, gy, 6, 2, 'rgba(168, 206, 196, 0.30)');
    }
  } else if (biome === 'marsh') {
    // Murky pools, mossy stones & faint bioluminescent swamp mist dots
    for (let i = 0; i < 12; i++) {
      const rx = Math.floor(hash2(i, 91) * S);
      const ry = Math.floor(hash2(i, 97) * S);
      pxDisc(g, rx, ry, 14, 7, 'rgba(12, 26, 24, 0.36)', 0.3, 2);
      pxDisc(g, rx - 2, ry - 1, 7, 3, 'rgba(62, 118, 102, 0.20)', 0.4, 2);
    }
    for (let i = 0; i < 10; i++) {
      const sx = Math.floor(hash2(i + 12, 41) * (S - 4));
      const sy = Math.floor(hash2(i + 12, 53) * (S - 4));
      pxFill(g, sx, sy, 2, 2, 'rgba(130, 238, 196, 0.42)');
    }
  } else {
    // Glacial frost & crisp wind-blown snow drifts + faint crystalline ice seams
    for (let i = 0; i < 16; i++) {
      const rx = Math.floor(hash2(i, 101) * S);
      const ry = Math.floor(hash2(i, 109) * S);
      pxDisc(g, rx, ry, 14, 6, i % 2 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(98, 152, 188, 0.18)', 0.45, 2);
    }
    for (let i = 0; i < 18; i++) {
      const sx = Math.floor(hash2(i + 5, 113) * (S - 4));
      const sy = Math.floor(hash2(i + 5, 127) * (S - 4));
      pxFill(g, sx, sy, 2, 2, 'rgba(255, 255, 255, 0.55)');
    }
  }

  TERRAIN_PATTERNS[biome] = ctx.createPattern(c, 'repeat');
  return TERRAIN_PATTERNS[biome];
}

// ==================== 2. HAND-CRAFTED PIXEL-ART TREES & FLORA (96x112) ====================
export function getTreeSprite(variant = 'pine') {
  const key = `tree|${variant}`;
  if (ATLAS_CACHE.has(key)) return ATLAS_CACHE.get(key);

  const W = 96, H = 112;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const cx = 48, base = 98;

  if (variant === 'pine' || variant === 'cherry' || variant === 'willow') {
    const isCherry = variant === 'cherry';
    const isWillow = variant === 'willow';
    // Dappled soft ground shadow
    pxDisc(g, cx + 3, base + 2, 28, 10, 'rgba(8, 16, 14, 0.34)', 0.25, 2);
    pxDisc(g, cx, base + 1, 20, 7, 'rgba(8, 16, 14, 0.24)', 0.15, 2);

    // Gnarled roots & shaded bark trunk
    const barkOut = '#1a120d';
    const barkDk = '#3b2618';
    const barkMd = '#573a24';
    const barkHi = '#7a5436';
    // Flaring roots
    pxFill(g, cx - 12, base - 4, 24, 6, barkOut);
    pxFill(g, cx - 10, base - 4, 20, 4, barkDk);
    pxFill(g, cx - 8, base - 3, 7, 3, barkMd);
    // Main curved trunk
    pxFill(g, cx - 7, base - 38, 14, 36, barkOut);
    pxFill(g, cx - 5, base - 36, 10, 34, barkDk);
    pxFill(g, cx - 5, base - 36, 6, 32, barkMd);
    pxFill(g, cx - 4, base - 34, 2, 28, barkHi);
    // Visible branches reaching into canopy
    pxFill(g, cx - 13, base - 40, 10, 4, barkDk);
    pxFill(g, cx + 4, base - 42, 10, 4, barkDk);

    // Palette (hue-shifted deep teal shadow -> rich mid -> warm sunlit crown)
    const pal = isCherry
      ? { out: '#381c2e', dk: '#7e3b5c', md: '#c96f92', lt: '#f2a7c1', hi: '#ffe3ec' }
      : isWillow
        ? { out: '#112620', dk: '#224c3a', md: '#3e7d57', lt: '#6eb36b', hi: '#b4e088' }
        : { out: '#0e211c', dk: '#1d4536', md: '#2f6e49', lt: '#56a15c', hi: '#9cd177' };

    // Organic layered canopy clusters (no flat rectangles!)
    const lobes = isWillow
      ? [[0, -52, 32, 20], [-20, -44, 18, 16], [20, -44, 18, 16], [-12, -62, 20, 16], [12, -60, 19, 15], [0, -70, 18, 14]]
      : [[0, -46, 30, 16], [-18, -42, 17, 13], [18, -42, 17, 13], [-12, -56, 20, 15], [13, -55, 19, 14], [0, -64, 22, 16], [-5, -74, 15, 12], [6, -73, 14, 11]];

    // Outline pass
    for (const [ox, oy, rx, ry] of lobes) pxDisc(g, cx + ox, base + oy, rx + 2, ry + 2, pal.out, 0, 2);
    // Deep under-canopy shadow pass
    for (const [ox, oy, rx, ry] of lobes) pxDisc(g, cx + ox, base + oy, rx, ry, pal.dk, 0.08, 2);
    // Midtone leaf clusters (shifted slightly up-left toward sunlight)
    for (const [ox, oy, rx, ry] of lobes) pxDisc(g, cx + ox - 2, base + oy - 3, rx * 0.85, ry * 0.82, pal.md, 0.22, 2);
    // Sunlit upper-left clusters
    for (const [ox, oy, rx, ry] of lobes) {
      if (oy <= -46) pxDisc(g, cx + ox - 4, base + oy - 6, rx * 0.62, ry * 0.58, pal.lt, 0.34, 2);
    }
    // Crisp specular leaf highlights on top-left crown
    pxDisc(g, cx - 8, base - 74, 10, 6, pal.hi, 0.45, 2);
    pxDisc(g, cx - 18, base - 58, 8, 5, pal.hi, 0.5, 2);
    pxDisc(g, cx + 6, base - 68, 7, 5, pal.hi, 0.52, 2);

    // Hanging weeping willow tendrils or drifting cherry petals
    if (isWillow) {
      for (let i = -24; i <= 24; i += 6) {
        const len = 14 + (Math.abs(i * 7) % 14);
        pxFill(g, cx + i, base - 36, 2, len, i % 12 === 0 ? pal.lt : pal.md);
        pxFill(g, cx + i, base - 36 + len - 4, 2, 4, pal.dk);
      }
    } else if (isCherry) {
      // Tiny scattered fallen petals on ground
      pxFill(g, cx - 22, base + 2, 2, 2, '#f2a7c1');
      pxFill(g, cx + 16, base + 4, 2, 2, '#ffe3ec');
      pxFill(g, cx - 6, base + 6, 2, 2, '#f2a7c1');
    }
  } else if (variant === 'bamboo') {
    pxDisc(g, cx, base + 2, 22, 7, 'rgba(8, 16, 14, 0.30)', 0.2, 2);
    const stalks = [[-12, 62, -1], [-3, 76, 0], [6, 68, 1], [14, 54, 1]];
    for (const [ox, h, lean] of stalks) {
      for (let s = 0; s < h; s += 12) {
        const sx = cx + ox + Math.round((s / h) * lean * 6);
        const sy = base - s - 12;
        pxFill(g, sx - 1, sy, 6, 12, '#132b1c');
        pxFill(g, sx, sy, 4, 11, ox === -3 ? '#4c9c56' : '#357842');
        pxFill(g, sx, sy, 2, 11, '#79c972');
        pxFill(g, sx - 1, sy + 10, 6, 2, '#bce89a'); // bamboo node ring
      }
      // Graceful arched leaf sprays near top
      const tx = cx + ox + lean * 6;
      const ty = base - h;
      pxDisc(g, tx - 6, ty + 4, 10, 4, '#245232', 0.25, 2);
      pxDisc(g, tx + 6, ty + 2, 11, 4, '#4c9c56', 0.3, 2);
      pxDisc(g, tx, ty - 3, 12, 5, '#8ad47b', 0.4, 2);
    }
  } else if (variant === 'swamp_tree') {
    pxDisc(g, cx, base + 2, 26, 9, 'rgba(6, 14, 14, 0.38)', 0.25, 2);
    pxFill(g, cx - 8, base - 38, 16, 38, '#161b1c');
    pxFill(g, cx - 6, base - 36, 12, 36, '#2b3336');
    pxFill(g, cx - 5, base - 34, 4, 30, '#455154');
    const lobes = [[0, -50, 28, 15], [-16, -42, 16, 12], [16, -42, 16, 12], [0, -64, 18, 13]];
    for (const [ox, oy, rx, ry] of lobes) pxDisc(g, cx + ox, base + oy, rx + 2, ry + 2, '#0d1a19', 0, 2);
    for (const [ox, oy, rx, ry] of lobes) pxDisc(g, cx + ox, base + oy, rx, ry, '#1c3b36', 0.1, 2);
    for (const [ox, oy, rx, ry] of lobes) pxDisc(g, cx + ox - 2, base + oy - 3, rx * 0.78, ry * 0.75, '#2f5e52', 0.3, 2);
    // Hanging swamp moss & eerie spirit-glow berries
    for (let i = -20; i <= 20; i += 8) {
      pxFill(g, cx + i, base - 36, 2, 16 + (Math.abs(i) % 8), '#4f8c73');
    }
    pxFill(g, cx - 10, base - 52, 2, 2, '#80ffdb');
    pxFill(g, cx + 12, base - 46, 2, 2, '#80ffdb');
  } else if (variant === 'cactus') {
    pxDisc(g, cx, base + 2, 16, 6, 'rgba(38, 18, 10, 0.32)', 0.2, 2);
    pxFill(g, cx - 6, base - 42, 12, 42, '#13301d');
    pxFill(g, cx - 4, base - 40, 8, 40, '#2f7344');
    pxFill(g, cx - 3, base - 40, 3, 38, '#5ca864');
    // Arms
    pxFill(g, cx - 16, base - 32, 12, 8, '#13301d');
    pxFill(g, cx - 16, base - 42, 8, 16, '#13301d');
    pxFill(g, cx - 14, base - 40, 4, 14, '#3e8a52');
    pxFill(g, cx + 6, base - 26, 12, 8, '#13301d');
    pxFill(g, cx + 10, base - 38, 8, 18, '#13301d');
    pxFill(g, cx + 12, base - 36, 4, 16, '#3e8a52');
    // Desert blossom on top
    pxFill(g, cx - 2, base - 46, 4, 4, '#ff7878');
    pxFill(g, cx - 1, base - 45, 2, 2, '#ffe894');
  } else if (variant === 'ice_spire') {
    pxDisc(g, cx, base + 2, 22, 8, 'rgba(12, 28, 44, 0.34)', 0.2, 2);
    const drawShard = (ox, h, w) => {
      for (let y = 0; y < h; y += 2) {
        const hw = Math.max(2, Math.round((w * 0.5) * (1 - y / h)));
        pxFill(g, cx + ox - hw - 1, base - y, hw * 2 + 2, 2, '#1e4663');
        pxFill(g, cx + ox - hw, base - y, hw * 2, 2, '#62b6db');
        pxFill(g, cx + ox - hw, base - y, Math.max(2, Math.round(hw * 0.9)), 2, '#b8efff');
        if (y > h * 0.6) pxFill(g, cx + ox - 2, base - y, 2, 2, '#ffffff');
      }
    };
    drawShard(-12, 34, 14);
    drawShard(12, 38, 16);
    drawShard(0, 58, 22);
  } else if (variant === 'lava_spire') {
    pxDisc(g, cx, base + 2, 22, 8, 'rgba(20, 8, 6, 0.42)', 0.2, 2);
    for (let y = 0; y < 56; y += 2) {
      const hw = Math.max(2, Math.round(16 * (1 - y / 58)));
      pxFill(g, cx - hw - 2, base - y, hw * 2 + 4, 2, '#1c1012');
      pxFill(g, cx - hw, base - y, hw * 2, 2, '#3d2424');
      pxFill(g, cx - hw, base - y, Math.max(2, Math.round(hw * 0.6)), 2, '#5e3832');
      if (y > 6 && y < 44) pxFill(g, cx - 2, base - y, 4, 2, y % 8 < 4 ? '#ff6a2b' : '#ffbe47');
    }
  } else {
    // Ancient Rune Obelisk
    pxDisc(g, cx, base + 2, 20, 7, 'rgba(8, 12, 24, 0.38)', 0.2, 2);
    pxFill(g, cx - 12, base - 10, 24, 12, '#1a2030');
    pxFill(g, cx - 10, base - 8, 20, 8, '#364463');
    pxFill(g, cx - 8, base - 52, 16, 44, '#181e2e');
    pxFill(g, cx - 6, base - 50, 12, 42, '#354566');
    pxFill(g, cx - 6, base - 50, 5, 42, '#566d96');
    pxFill(g, cx - 2, base - 44, 4, 28, '#9f8cff');
    pxFill(g, cx - 4, base - 58, 8, 8, '#c8bfff');
  }

  ATLAS_CACHE.set(key, c);
  return c;
}

// ==================== 3. ORNATE XIANXIA PAGODAS, COTTAGES, TOWERS & CLAN BUILDINGS ====================
// Draws an East-Asian upturned tiled roof with individual ridge tiles, eaves shadow & gold ornaments!
function drawCurvedTiledRoof(g, cx, topY, halfW, height, roofCol) {
  const out = shiftColor(roofCol, -0.58);
  const dk = shiftColor(roofCol, -0.28);
  const lt = shiftColor(roofCol, 0.22);
  const hi = shiftColor(roofCol, 0.45);
  const gold = '#e8c05a';

  for (let row = 0; row < height; row += 2) {
    const t = row / Math.max(1, height);
    // Concave Xianxia curve: narrower near ridge, flaring dramatically outward at upturned eaves!
    const curve = Math.pow(t, 1.35);
    const hw = Math.round(halfW * (0.28 + 0.72 * curve));
    const y = topY + row;
    pxFill(g, cx - hw - 2, y, hw * 2 + 4, 2, out);
    pxFill(g, cx - hw, y, hw * 2, 2, row % 4 === 0 ? roofCol : dk);
    // Sunlit left slope
    pxFill(g, cx - hw, y, Math.max(2, Math.round(hw * 0.85)), 2, row % 4 === 0 ? lt : roofCol);
    // Vertical ceramic roof-tile ribs
    for (let tx = -hw + 4; tx < hw - 2; tx += 6) {
      pxFill(g, cx + tx, y, 2, 2, tx < 0 ? hi : out);
    }
  }
  // Upturned dragon-horn eaves tips!
  pxFill(g, cx - halfW - 6, topY + height - 6, 8, 4, out);
  pxFill(g, cx - halfW - 5, topY + height - 5, 6, 2, gold);
  pxFill(g, cx + halfW - 2, topY + height - 6, 8, 4, out);
  pxFill(g, cx + halfW - 1, topY + height - 5, 6, 2, gold);
  // Top ridge beam & golden finials
  const ridgeW = Math.round(halfW * 0.34);
  pxFill(g, cx - ridgeW - 2, topY - 3, ridgeW * 2 + 4, 5, out);
  pxFill(g, cx - ridgeW, topY - 2, ridgeW * 2, 3, gold);
  pxFill(g, cx - ridgeW - 2, topY - 5, 4, 4, gold);
  pxFill(g, cx + ridgeW - 2, topY - 5, 4, 4, gold);
  // Deep shadow cast under eaves
  pxFill(g, cx - halfW + 4, topY + height, (halfW - 4) * 2, 4, 'rgba(8, 12, 16, 0.45)');
}

export function getBuildingSprite(kind, roofCol = '#3b8c74') {
  const key = `bld|${kind}|${roofCol}`;
  if (ATLAS_CACHE.has(key)) return ATLAS_CACHE.get(key);

  if (kind === 'pagoda') {
    const W = 148, H = 132;
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const cx = 74, base = 118;

    // Ground shadow
    pxDisc(g, cx + 4, base + 2, 62, 14, 'rgba(8, 14, 16, 0.42)', 0.15, 2);
    // Carved stone terrace foundation + front steps
    pxFill(g, cx - 54, base - 12, 108, 16, '#262e30');
    pxFill(g, cx - 52, base - 10, 104, 12, '#626f70');
    pxFill(g, cx - 52, base - 10, 104, 4, '#8b9998');
    for (let sx = -48; sx < 48; sx += 12) pxFill(g, cx + sx, base - 10, 2, 12, '#404b4d');
    // Central stone staircase
    pxFill(g, cx - 16, base - 6, 32, 12, '#485456');
    for (let st = 0; st < 3; st++) pxFill(g, cx - 14, base - 5 + st * 4, 28, 2, '#9eaba8');

    // Ground Floor Hall: Cream plaster + crimson lacquered pillars + warm glowing shoji windows
    pxFill(g, cx - 44, base - 46, 88, 36, '#1f1614');
    pxFill(g, cx - 42, base - 44, 84, 34, '#d9cbb0');
    pxFill(g, cx + 10, base - 44, 32, 34, '#b8a88c'); // right-side shade
    // Timber beams & red pillars
    for (const px0 of [-42, -18, 14, 38]) {
      pxFill(g, cx + px0, base - 44, 6, 34, '#8a2c2c');
      pxFill(g, cx + px0, base - 44, 2, 34, '#bf4943');
    }
    // Warm glowing lattice windows
    for (const wx of [-34, 22]) {
      pxFill(g, cx + wx, base - 36, 14, 16, '#3a2216');
      pxFill(g, cx + wx + 2, base - 34, 10, 12, '#ffdf85');
      pxFill(g, cx + wx + 6, base - 34, 2, 12, '#6b3e24');
      pxFill(g, cx + wx + 2, base - 29, 10, 2, '#6b3e24');
    }
    // Ornate wooden double entrance doors
    pxFill(g, cx - 11, base - 38, 22, 28, '#2b1610');
    pxFill(g, cx - 9, base - 36, 8, 26, '#6e2c22');
    pxFill(g, cx + 1, base - 36, 8, 26, '#59221a');
    pxFill(g, cx - 4, base - 24, 2, 2, '#f6c445');
    pxFill(g, cx + 2, base - 24, 2, 2, '#f6c445');

    // First-tier upturned curved roof
    drawCurvedTiledRoof(g, cx, base - 70, 62, 26, roofCol);

    // Upper Pavilion Floor
    pxFill(g, cx - 28, base - 92, 56, 22, '#1f1614');
    pxFill(g, cx - 26, base - 90, 52, 20, '#cbbba0');
    for (const px0 of [-26, -8, 6, 22]) pxFill(g, cx + px0, base - 90, 4, 20, '#8a2c2c');
    pxFill(g, cx - 4, base - 86, 8, 12, '#ffe694');
    // Second-tier grand crown roof
    drawCurvedTiledRoof(g, cx, base - 112, 46, 22, roofCol);

    // Hanging red glowing lanterns under eaves
    for (const lx of [-50, 46]) {
      pxFill(g, cx + lx + 1, base - 46, 2, 4, '#2a1a12');
      pxFill(g, cx + lx, base - 42, 4, 7, '#ff5247');
      pxFill(g, cx + lx + 1, base - 40, 2, 3, '#ffe894');
    }

    ATLAS_CACHE.set(key, c);
    return c;
  }

  if (kind === 'cottage') {
    const W = 88, H = 76;
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const cx = 44, base = 66;

    pxDisc(g, cx + 3, base + 2, 34, 9, 'rgba(8, 14, 14, 0.36)', 0.2, 2);
    // Stone base
    pxFill(g, cx - 30, base - 6, 60, 8, '#363b3a');
    pxFill(g, cx - 28, base - 5, 56, 5, '#68706e');
    // Timber-framed cream/warm mud walls
    pxFill(g, cx - 28, base - 30, 56, 26, '#241a14');
    pxFill(g, cx - 26, base - 28, 52, 24, '#cfb995');
    pxFill(g, cx + 8, base - 28, 18, 24, '#ad9774'); // shade
    // Timber corner & mid posts
    for (const px0 of [-26, -6, 22]) pxFill(g, cx + px0, base - 28, 4, 24, '#5c3c24');
    pxFill(g, cx - 26, base - 16, 52, 2, '#5c3c24');
    // Warm lit window + wooden door
    pxFill(g, cx - 20, base - 24, 10, 10, '#3a2416');
    pxFill(g, cx - 18, base - 22, 6, 6, '#ffe48a');
    pxFill(g, cx + 4, base - 24, 12, 20, '#301d12');
    pxFill(g, cx + 6, base - 22, 8, 18, '#6e4526');
    pxFill(g, cx + 11, base - 14, 2, 2, '#f6c445');
    // Stone chimney
    pxFill(g, cx + 14, base - 58, 10, 18, '#2d3336');
    pxFill(g, cx + 16, base - 56, 6, 14, '#6d777a');
    // Pitched warm thatched or tiled roof
    drawCurvedTiledRoof(g, cx, base - 52, 36, 24, roofCol);

    ATLAS_CACHE.set(key, c);
    return c;
  }

  if (kind === 'tower') {
    const W = 64, H = 96;
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const cx = 32, base = 86;

    pxDisc(g, cx + 3, base + 2, 22, 7, 'rgba(8, 12, 16, 0.40)', 0.15, 2);
    // Stone tower shaft with individual block courses
    pxFill(g, cx - 16, base - 56, 32, 58, '#1e2629');
    pxFill(g, cx - 14, base - 54, 28, 54, '#6c7a7d');
    pxFill(g, cx + 2, base - 54, 12, 54, '#4e5b5e');
    for (let y = base - 50; y < base - 4; y += 8) {
      pxFill(g, cx - 14, y, 28, 2, 'rgba(20,28,30,0.32)');
    }
    // Arrow slits & faction banner strip
    pxFill(g, cx - 2, base - 38, 4, 10, '#131b1f');
    pxFill(g, cx - 14, base - 16, 28, 4, roofCol);
    // Battlements / Crenellations + mini roof cap
    pxFill(g, cx - 20, base - 64, 40, 10, '#222b2e');
    pxFill(g, cx - 18, base - 62, 36, 6, '#849496');
    for (let bx = -18; bx <= 12; bx += 10) pxFill(g, cx + bx, base - 70, 6, 8, '#849496');
    // Fluttering banner flagpole
    pxFill(g, cx - 1, base - 86, 2, 20, '#d8c8a0');
    pxFill(g, cx + 1, base - 84, 14, 8, roofCol);
    pxFill(g, cx + 1, base - 84, 14, 2, shiftColor(roofCol, 0.35));

    ATLAS_CACHE.set(key, c);
    return c;
  }

  if (kind === 'alchemy') {
    // Ornate Bronze Xianxia Alchemy Cauldron (Ding Furnace) on Carved Stone Pedestal
    const W = 88, H = 88;
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const cx = 44, base = 76;

    pxDisc(g, cx, base + 2, 30, 10, 'rgba(10, 12, 14, 0.42)', 0.15, 2);
    // Octagonal stone dais
    pxDisc(g, cx, base - 4, 26, 9, '#323a3c', 0, 2);
    pxDisc(g, cx, base - 7, 23, 7, '#647070', 0, 2);
    // 3 Bronze tripod legs
    for (const lx of [-14, -2, 10]) pxFill(g, cx + lx, base - 22, 6, 16, '#3a2618');
    // Ornate bronze cauldron belly
    pxDisc(g, cx, base - 30, 20, 14, '#24160e', 0, 2);
    pxDisc(g, cx, base - 30, 18, 12, '#7d5230', 0, 2);
    pxDisc(g, cx - 4, base - 33, 10, 7, '#b88248', 0.25, 2);
    // Glowing rune fire mouth inside furnace
    pxFill(g, cx - 9, base - 32, 18, 8, '#38100a');
    pxFill(g, cx - 7, base - 30, 14, 6, '#ff6a2b');
    pxFill(g, cx - 4, base - 29, 8, 4, '#ffe87a');
    // Rim & curved bronze ear handles
    pxFill(g, cx - 22, base - 44, 44, 6, '#382214');
    pxFill(g, cx - 20, base - 43, 40, 4, '#d4a34c');
    pxFill(g, cx - 26, base - 50, 6, 10, '#a87638');
    pxFill(g, cx + 20, base - 50, 6, 10, '#a87638');
    // Emerald elixir aura ring above lid
    pxDisc(g, cx, base - 48, 14, 5, '#42b883', 0.35, 2);

    ATLAS_CACHE.set(key, c);
    return c;
  }

  if (kind === 'board') {
    // Ornate Roofed Wooden Clan Notice Archway (Xianxia Gate Noticeboard)
    const W = 88, H = 84;
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const cx = 44, base = 74;

    pxDisc(g, cx, base + 2, 28, 8, 'rgba(8, 14, 14, 0.38)', 0.15, 2);
    // Stone pillar bases
    pxFill(g, cx - 24, base - 8, 10, 10, '#5a6666');
    pxFill(g, cx + 14, base - 8, 10, 10, '#5a6666');
    // Red-brown lacquered timber posts
    pxFill(g, cx - 22, base - 44, 6, 38, '#5e281d');
    pxFill(g, cx + 16, base - 44, 6, 38, '#5e281d');
    // Wooden notice frame + pinned scrolls & wax seals
    pxFill(g, cx - 18, base - 40, 36, 24, '#2b1b12');
    pxFill(g, cx - 16, base - 38, 32, 20, '#4f3522');
    pxFill(g, cx - 13, base - 35, 10, 13, '#f2e4c4');
    pxFill(g, cx - 10, base - 35, 4, 2, '#c83e3e');
    pxFill(g, cx + 1, base - 34, 12, 12, '#ffe8a8');
    pxFill(g, cx + 5, base - 34, 4, 2, '#3b8c74');
    // Curved tiled archway roof on top
    drawCurvedTiledRoof(g, cx, base - 58, 32, 16, roofCol || '#2d7a64');

    ATLAS_CACHE.set(key, c);
    return c;
  }

  // Fallback to pagoda (used for 'tech' Scroll Pavilion with purple roof)
  return getBuildingSprite('pagoda', roofCol);
}
