import {
  ICE_WALL_INNER,
  ICE_WALL_OUTER,
  BARRIER_RADIUS,
  START_X,
  START_Y,
  data,
  meta,
  admin,
  state,
  formatStageBadge,
  getCurrentWorld,
  getEquippedWeapon,
  getActivePet,
  getActiveMount,
  getGlobalLevel
} from './state.js';
import { getChunkDecor, CHUNK_SIZE, getContinentAt } from './world.js';
import { getSunAndMoon, getSunlightAt, TROPIC_INNER_R, EQUATOR_R, TROPIC_OUTER_R } from './astronomy.js';
import { getCultivatorSprite64, getBeastSprite64 } from './sprites64.js';

function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawLevelBadge(ctx, x, y, text, color) {
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  const w = Math.max(36, ctx.measureText(text).width + 8);
  pxRect(ctx, x - w / 2, y - 10, w, 12, 'rgba(8, 14, 12, 0.80)');
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(x - w / 2) + 0.5, Math.round(y - 10) + 0.5, Math.round(w) - 1, 11);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y - 1);
}

// Cached 64x64 Pixel-Art Biome Ground Patterns (eliminates flat untextured terrain at 60 FPS!)
const biomePatterns = {};
function getBiomePattern(ctx, biome) {
  if (biomePatterns[biome]) return biomePatterns[biome];
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  if (biome === 'valley') {
    // Rich grass tufts, tiny wildflowers & soft moss patches
    const tufts = [[6, 8], [24, 14], [46, 6], [14, 34], [38, 28], [56, 38], [8, 54], [30, 50], [50, 56]];
    for (const [tx, ty] of tufts) {
      g.fillStyle = 'rgba(20, 48, 28, 0.34)';
      g.fillRect(tx, ty + 2, 6, 2);
      g.fillStyle = 'rgba(116, 198, 126, 0.34)';
      g.fillRect(tx, ty, 2, 3);
      g.fillRect(tx + 3, ty - 1, 2, 4);
    }
    // Tiny pixel wildflowers & pebbles
    g.fillStyle = 'rgba(255, 232, 130, 0.52)';
    g.fillRect(20, 22, 2, 2);
    g.fillStyle = 'rgba(255, 165, 195, 0.45)';
    g.fillRect(52, 18, 2, 2);
    g.fillStyle = 'rgba(170, 220, 210, 0.32)';
    g.fillRect(34, 42, 3, 2);
  } else if (biome === 'desert') {
    // Wind-rippled sand dune lines & warm pebbles
    g.fillStyle = 'rgba(235, 195, 125, 0.24)';
    g.fillRect(4, 12, 18, 2);
    g.fillRect(34, 28, 22, 2);
    g.fillRect(10, 48, 20, 2);
    g.fillStyle = 'rgba(85, 45, 22, 0.25)';
    g.fillRect(6, 14, 16, 2);
    g.fillRect(36, 30, 20, 2);
    g.fillRect(52, 52, 3, 2);
  } else if (biome === 'mountain') {
    // Highland stone speckles & alpine grass
    g.fillStyle = 'rgba(20, 32, 30, 0.28)';
    g.fillRect(10, 14, 6, 3);
    g.fillRect(42, 36, 7, 3);
    g.fillStyle = 'rgba(155, 196, 184, 0.26)';
    g.fillRect(11, 13, 4, 2);
    g.fillRect(43, 35, 5, 2);
    g.fillRect(24, 52, 3, 2);
  } else if (biome === 'marsh') {
    // Dark mossy puddles & glowing spirit spores
    g.fillStyle = 'rgba(14, 28, 24, 0.38)';
    g.fillRect(12, 16, 12, 4);
    g.fillRect(38, 44, 14, 4);
    g.fillStyle = 'rgba(128, 232, 188, 0.30)';
    g.fillRect(16, 17, 3, 2);
    g.fillRect(46, 22, 2, 2);
  } else {
    // Frost / Tundra crisp snow sparkles & ice cracks
    g.fillStyle = 'rgba(255, 255, 255, 0.35)';
    g.fillRect(8, 10, 3, 2);
    g.fillRect(36, 18, 2, 2);
    g.fillRect(20, 44, 3, 2);
    g.fillRect(52, 50, 2, 2);
    g.fillStyle = 'rgba(110, 165, 200, 0.24)';
    g.fillRect(12, 28, 12, 2);
    g.fillRect(40, 36, 10, 2);
  }
  biomePatterns[biome] = ctx.createPattern(c, 'repeat');
  return biomePatterns[biome];
}

// Procedural 100x UN-Map Circular Flat-Earth World (360° Ice Wall + Beyond Ice + 6 Continents + Rivers + Mountains)
function drawFlatEarthDisc(ctx, zoom) {
  // 1. Twinkling Stars in the Outer Starry Void
  for (const st of state.stars) {
    const tw = 0.4 + 0.6 * Math.sin(state.gameTime * 2.5 + st.p);
    ctx.globalAlpha = tw;
    pxRect(ctx, st.x, st.y, st.s, st.s, st.c);
  }
  ctx.globalAlpha = 1;

  // 1b. Beyond Ice Wall Forbidden Lands (r = 18200..21200)
  ctx.fillStyle = '#182433';
  ctx.beginPath();
  ctx.arc(0, 0, BARRIER_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  // 2. Outer 360° Ring of Ice Mountains / Ice Wall (UN-Map Rim!)
  ctx.fillStyle = '#4e778c';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_OUTER + 180, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#bfefff';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_OUTER, 0, Math.PI * 2);
  ctx.fill();

  // Glacial jagged ice peaks all around the 360° rim
  const peakCount = 72;
  for (let i = 0; i < peakCount; i++) {
    const a = (i / peakCount) * Math.PI * 2;
    const px = Math.cos(a) * (ICE_WALL_INNER + 480);
    const py = Math.sin(a) * (ICE_WALL_INNER + 480);
    const sz = 360 + (i % 3) * 140;
    ctx.fillStyle = i % 2 === 0 ? '#e3f9ff' : '#9ed9f0';
    ctx.beginPath();
    ctx.arc(px, py, sz, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Great Spirit Ocean filling the circular disc
  ctx.fillStyle = '#0f364a';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_INNER, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#184f66';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_INNER - 450, 0, Math.PI * 2);
  ctx.fill();

  // Tropic of Cancer, Equator, Tropic of Capricorn UN-map latitude rings
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 245, 255, 0.14)';
  ctx.lineWidth = Math.max(2, 1.5 / zoom);
  ctx.setLineDash([40, 40]);
  for (const r of [TROPIC_INNER_R, EQUATOR_R, TROPIC_OUTER_R]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Great Sea Bridges / Trade Routes connecting continents
  for (const br of state.bridges || []) {
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = 'rgba(0,0,0,0.32)';
    ctx.lineWidth = (br.w || 54) * 2 + 8;
    ctx.beginPath();
    ctx.moveTo(br.x1, br.y1 + 6);
    ctx.lineTo(br.x2, br.y2 + 6);
    ctx.stroke();
    ctx.strokeStyle = '#75b8a4';
    ctx.lineWidth = (br.w || 54) * 1.9;
    ctx.beginPath();
    ctx.moveTo(br.x1, br.y1);
    ctx.lineTo(br.x2, br.y2);
    ctx.stroke();
    ctx.strokeStyle = '#4e5b53';
    ctx.lineWidth = (br.w || 54) * 1.62;
    ctx.beginPath();
    ctx.moveTo(br.x1, br.y1);
    ctx.lineTo(br.x2, br.y2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. 6 Realistic Fractal Continents + Coastal Islands + Pixel Ground Texture!
  for (const c of state.continents) {
    if (c.shallowPath) {
      ctx.fillStyle = 'rgba(92, 210, 224, 0.22)';
      ctx.fill(c.shallowPath);
      ctx.fillStyle = c.biome === 'tundra' || c.biome === 'frost' ? '#a8c8d8' : '#bfa97a';
      ctx.fill(c.beachPath);
      ctx.fillStyle = c.color || '#2c543a';
      ctx.fill(c.coastPath);
      ctx.fillStyle = c.color2 || '#356645';
      ctx.fill(c.innerPath);
      if (zoom >= 0.28) {
        const pat = getBiomePattern(ctx, c.biome || 'valley');
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fill(c.coastPath);
        }
      }
      // Subtle coastal contour outline
      ctx.strokeStyle = 'rgba(10, 24, 20, 0.35)';
      ctx.lineWidth = Math.max(4, 2 / zoom);
      ctx.stroke(c.coastPath);
      // Coastal Islands
      if (c.islands) {
        for (const isl of c.islands) {
          if (!isl.path) continue;
          ctx.fillStyle = c.color || '#2c543a';
          ctx.fill(isl.path);
          ctx.strokeStyle = c.biome === 'tundra' || c.biome === 'frost' ? '#a8c8d8' : '#bfa97a';
          ctx.lineWidth = 14;
          ctx.stroke(isl.path);
        }
      }
    } else {
      ctx.fillStyle = c.color || '#2c543a';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5b. Visible Stone / Dirt Inter-Settlement Trade Roads
  ctx.save();
  ctx.lineCap = 'round';
  for (const rd of state.roads || []) {
    ctx.strokeStyle = 'rgba(42, 34, 24, 0.45)';
    ctx.lineWidth = Math.max(24, 3.2 / zoom);
    ctx.beginPath();
    ctx.moveTo(rd.x1, rd.y1);
    ctx.quadraticCurveTo(rd.cx, rd.cy, rd.x2, rd.y2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 162, 120, 0.52)';
    ctx.lineWidth = Math.max(14, 1.8 / zoom);
    ctx.setLineDash([28, 14]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // 6. Winding Curved Great Rivers (Blue water & Red volcanic lava rivers!)
  for (const rv of state.rivers || []) {
    if (!rv.pts || rv.pts.length < 2) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const traceRiver = () => {
      ctx.beginPath();
      ctx.moveTo(rv.pts[0].x, rv.pts[0].y);
      for (let i = 1; i < rv.pts.length - 1; i++) {
        const xc = (rv.pts[i].x + rv.pts[i + 1].x) / 2;
        const yc = (rv.pts[i].y + rv.pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(rv.pts[i].x, rv.pts[i].y, xc, yc);
      }
      const last = rv.pts[rv.pts.length - 1];
      ctx.lineTo(last.x, last.y);
    };
    ctx.strokeStyle = rv.lava ? '#4a1b12' : '#3a4a3f';
    ctx.lineWidth = (rv.w || 38) + 16;
    traceRiver();
    ctx.stroke();
    ctx.strokeStyle = rv.lava ? '#ff5e2b' : '#237691';
    ctx.lineWidth = rv.w || 38;
    ctx.stroke();
    ctx.strokeStyle = rv.lava ? '#ffc15e' : '#5ec7e0';
    ctx.lineWidth = Math.max(5, (rv.w || 38) * 0.34);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Jagged Multi-Peak Alpine & Volcanic Mountain Ranges
  for (const m of state.mountains || []) {
    const peaks = [
      { ox: -m.r * 0.42, oy: m.r * 0.12, s: m.r * 0.65 },
      { ox: m.r * 0.44, oy: m.r * 0.16, s: m.r * 0.58 },
      { ox: 0, oy: -m.r * 0.08, s: m.r * 0.88 }
    ];
    for (const pk of peaks) {
      const px = m.x + pk.ox;
      const py = m.y + pk.oy;
      const s = pk.s;
      // Base shadow
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(px, py + s * 0.36, s * 0.85, s * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      // Left sunlit slope
      ctx.fillStyle = m.volcano ? '#5c3128' : '#65757f';
      ctx.beginPath();
      ctx.moveTo(px, py - s * 0.82);
      ctx.lineTo(px - s * 0.82, py + s * 0.38);
      ctx.lineTo(px, py + s * 0.38);
      ctx.closePath();
      ctx.fill();
      // Right shaded slope
      ctx.fillStyle = m.volcano ? '#3d1f19' : '#414d54';
      ctx.beginPath();
      ctx.moveTo(px, py - s * 0.82);
      ctx.lineTo(px + s * 0.82, py + s * 0.38);
      ctx.lineTo(px, py + s * 0.38);
      ctx.closePath();
      ctx.fill();
      // Snow or Lava peak cap
      ctx.fillStyle = m.volcano ? '#ff6b35' : '#e6f6ff';
      ctx.beginPath();
      ctx.moveTo(px, py - s * 0.82);
      ctx.lineTo(px - s * 0.28, py - s * 0.34);
      ctx.lineTo(px + s * 0.28, py - s * 0.34);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 7b. 48 Living Settlements (Cities, Castles, Villages, Sects, Clan Halls, Ruins)
  const isMapZoom = zoom < 0.25;
  for (const s of state.settlements || []) {
    const col = s.color || '#f6c445';
    if (isMapZoom) {
      // Crisp strategic Bannerlord-style icon on world/spectator map
      const r = (s.type === 'city' ? 7 : s.type === 'sect' || s.type === 'castle' ? 5.5 : 4) / zoom;
      ctx.fillStyle = 'rgba(8, 16, 14, 0.85)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, r + 2 / zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fill();
      if (zoom > 0.045 || s.type === 'city' || s.type === 'sect' || s.id === 'home_clan') {
        ctx.font = `bold ${Math.round(10 / zoom)}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(s.name, s.x, s.y - r - 4 / zoom);
      }
      continue;
    }
    // Real physical walkable town/city/village/sect on the map (skip only if far off-screen)
    if (Math.abs(s.x - state.camera.x) > 1350 || Math.abs(s.y - state.camera.y) > 950) continue;
    if (s.id === 'home_clan') continue; // Home clan has its dedicated detailed courtyard below
    ctx.save();
    const glow = 0.72 + Math.sin(state.gameTime * 3.5 + s.x) * 0.28;
    if (s.type === 'city') {
      // Full walkable Walled City (~420x340px) with stone avenues, central square, market stalls, gates & 9 buildings
      ctx.fillStyle = '#333b37';
      ctx.fillRect(s.x - 210, s.y - 168, 420, 336);
      // Stone paving grid & crossroad boulevards
      ctx.fillStyle = '#48544e';
      ctx.fillRect(s.x - 210, s.y - 26, 420, 52);
      ctx.fillRect(s.x - 28, s.y - 168, 56, 336);
      // Central fountain plaza
      ctx.fillStyle = '#5a6860';
      ctx.beginPath(); ctx.arc(s.x, s.y, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3aa6c4';
      ctx.beginPath(); ctx.arc(s.x, s.y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9fe9ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(s.x, s.y, 9 + Math.sin(state.gameTime * 4) * 2, 0, Math.PI * 2); ctx.stroke();
      // Perimeter walls with 4 open city gates
      ctx.fillStyle = '#626d68';
      ctx.fillRect(s.x - 214, s.y - 174, 180, 12); ctx.fillRect(s.x + 34, s.y - 174, 180, 12);
      ctx.fillRect(s.x - 214, s.y + 162, 180, 12); ctx.fillRect(s.x + 34, s.y + 162, 180, 12);
      ctx.fillRect(s.x - 214, s.y - 174, 12, 144); ctx.fillRect(s.x - 214, s.y + 30, 12, 144);
      ctx.fillRect(s.x + 202, s.y - 174, 12, 144); ctx.fillRect(s.x + 202, s.y + 30, 12, 144);
      // 4 Corner Guard Towers
      for (const [tx, ty] of [[-208, -162], [208, -162], [-208, 166], [208, 166]]) {
        drawTowerPx(ctx, s.x + tx, s.y + ty, col);
      }
      // City district buildings (Grand Hall + Houses + Shops)
      drawHouse(ctx, s.x, s.y - 110, 68, 34, col, '#5d4c3b');
      drawHouse(ctx, s.x - 135, s.y - 115, 42, 24, '#9a4d3a', '#745f48');
      drawHouse(ctx, s.x - 75, s.y - 112, 36, 22, '#5a6f8f', '#6d5c49');
      drawHouse(ctx, s.x + 80, s.y - 115, 40, 24, '#a67b3c', '#745f48');
      drawHouse(ctx, s.x + 140, s.y - 110, 38, 22, '#8b4646', '#6b5a44');
      drawHouse(ctx, s.x - 140, s.y + 82, 44, 24, '#5a7f6a', '#6b5a44');
      drawHouse(ctx, s.x - 78, s.y + 92, 36, 22, '#9a683a', '#75604b');
      drawHouse(ctx, s.x + 82, s.y + 88, 42, 24, '#4c6d8a', '#6b5a44');
      drawHouse(ctx, s.x + 142, s.y + 82, 38, 22, '#8c5346', '#745f48');
      // Market stalls along main square
      for (const [mx, my, mc] of [[-78, -42, '#c84b4b'], [78, -42, '#d89b38'], [-78, 42, '#3d8b74'], [78, 42, '#7b58a8']]) {
        pxRect(ctx, s.x + mx - 18, s.y + my - 6, 36, 12, '#614128');
        pxRect(ctx, s.x + mx - 20, s.y + my - 16, 40, 10, mc);
        pxRect(ctx, s.x + mx - 12, s.y + my - 8, 6, 5, '#56e3c2');
        pxRect(ctx, s.x + mx + 4, s.y + my - 8, 6, 5, '#ffe27a');
      }
      // Street lanterns
      for (const [lx, ly] of [[-38, -46], [38, -46], [-38, 46], [38, 46]]) {
        pxRect(ctx, s.x + lx - 2, s.y + ly - 10, 4, 12, '#4a524d');
        ctx.fillStyle = `rgba(255, 220, 115, ${0.45 * glow})`;
        ctx.beginPath(); ctx.arc(s.x + lx, s.y + ly - 10, 12, 0, Math.PI * 2); ctx.fill();
        pxRect(ctx, s.x + lx - 2, s.y + ly - 12, 4, 4, '#fff2b0');
      }
      drawLevelBadge(ctx, s.x, s.y - 184, `🏙️ ${s.name}`, col);
    } else if (s.type === 'castle') {
      // Walkable Fortress (~300x240px) with stone courtyard, barracks, keep & 4 corner towers
      ctx.fillStyle = '#3f484d';
      ctx.fillRect(s.x - 150, s.y - 120, 300, 240);
      ctx.fillStyle = '#536068';
      ctx.fillRect(s.x - 24, s.y - 120, 48, 240);
      ctx.fillStyle = '#6d7b82';
      ctx.fillRect(s.x - 154, s.y - 126, 308, 12);
      ctx.fillRect(s.x - 154, s.y + 114, 126, 12); ctx.fillRect(s.x + 28, s.y + 114, 126, 12);
      ctx.fillRect(s.x - 154, s.y - 126, 12, 252); ctx.fillRect(s.x + 142, s.y - 126, 12, 252);
      for (const [tx, ty] of [[-148, -114], [148, -114], [-148, 120], [148, 120]]) {
        drawTowerPx(ctx, s.x + tx, s.y + ty, col);
      }
      drawHouse(ctx, s.x, s.y - 68, 60, 34, col, '#64727a');
      drawHouse(ctx, s.x - 92, s.y + 24, 44, 24, '#5a6d7a', '#556066');
      drawHouse(ctx, s.x + 92, s.y + 24, 44, 24, '#5a6d7a', '#556066');
      drawLevelBadge(ctx, s.x, s.y - 138, `🏰 ${s.name}`, col);
    } else if (s.type === 'village') {
      // Lively Walkable Mortal Village (~320x260px): dirt crossroads, village well, wheat fields, 6 cottages & lanterns
      ctx.fillStyle = 'rgba(136, 108, 72, 0.42)';
      ctx.fillRect(s.x - 160, s.y - 18, 320, 36);
      ctx.fillRect(s.x - 18, s.y - 125, 36, 250);
      // Golden crop fields on east & south edges
      ctx.fillStyle = 'rgba(198, 168, 72, 0.36)';
      ctx.fillRect(s.x + 56, s.y + 34, 96, 68);
      ctx.fillRect(s.x - 152, s.y + 34, 88, 64);
      for (let i = 0; i < 10; i++) {
        pxRect(ctx, s.x + 62 + (i % 5) * 18, s.y + 42 + Math.floor(i / 5) * 26, 3, 10, '#e3c356');
        pxRect(ctx, s.x - 144 + (i % 4) * 20, s.y + 44 + Math.floor(i / 4) * 22, 3, 9, '#d6b449');
      }
      // Central stone well
      pxRect(ctx, s.x - 11, s.y - 8, 22, 16, '#6d7773');
      pxRect(ctx, s.x - 7, s.y - 5, 14, 9, '#327894');
      pxRect(ctx, s.x - 13, s.y - 20, 26, 5, '#8a5a32');
      // 6 spaced-out village cottages
      const vHouses = [
        [-115, -88, 34, 20, '#c99b4a'], [-48, -94, 30, 18, '#b5653a'],
        [52, -92, 34, 20, '#a8893f'], [118, -82, 30, 18, '#c08242'],
        [-105, -24, 28, 18, '#9e6238'], [102, -26, 30, 18, '#bd9446']
      ];
      vHouses.forEach(([hx, hy, hw, hh, rc]) => drawHouse(ctx, s.x + hx, s.y + hy, hw, hh, rc, '#8a6a46'));
      // Warm village lanterns
      for (const [lx, ly] of [[-24, -24], [24, 24]]) {
        ctx.fillStyle = `rgba(255, 215, 110, ${0.42 * glow})`;
        ctx.beginPath(); ctx.arc(s.x + lx, s.y + ly, 12, 0, Math.PI * 2); ctx.fill();
        pxRect(ctx, s.x + lx - 2, s.y + ly - 2, 4, 4, '#ffe894');
      }
      drawLevelBadge(ctx, s.x, s.y - 130, `🏡 ${s.name}`, col);
    } else if (s.type === 'sect' || s.type === 'clan') {
      // Grand Walkable Cultivation Sect / Clan Compound (~340x280px)
      ctx.fillStyle = '#23302d';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 165, 130, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 158, 124, 0, 0, Math.PI * 2); ctx.stroke();
      // Spiritual Dao Array Ring in center courtyard
      ctx.strokeStyle = 'rgba(126, 245, 210, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, s.y + 12, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(s.x, s.y + 12, 26, 0, Math.PI * 2); ctx.stroke();
      // Grand Sect Main Hall + 4 Training Pavilions
      drawHouse(ctx, s.x, s.y - 86, 72, 36, col, '#2b3b38');
      drawHouse(ctx, s.x - 102, s.y - 26, 38, 22, '#3a625c', '#263634');
      drawHouse(ctx, s.x + 102, s.y - 26, 38, 22, '#3a625c', '#263634');
      drawHouse(ctx, s.x - 86, s.y + 62, 34, 20, '#446862', '#263634');
      drawHouse(ctx, s.x + 86, s.y + 62, 34, 20, '#446862', '#263634');
      // Jade spirit braziers
      for (const [lx, ly] of [[-52, 12], [52, 12], [0, -34]]) {
        ctx.fillStyle = `rgba(86, 227, 194, ${0.42 * glow})`;
        ctx.beginPath(); ctx.arc(s.x + lx, s.y + ly, 13, 0, Math.PI * 2); ctx.fill();
        pxRect(ctx, s.x + lx - 3, s.y + ly - 3, 6, 6, '#9efce4');
      }
      drawLevelBadge(ctx, s.x, s.y - 140, `⛩️ ${s.name}`, col);
    } else if (s.type === 'ruin') {
      ctx.fillStyle = 'rgba(42, 48, 52, 0.55)';
      ctx.beginPath(); ctx.arc(s.x, s.y, 82, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(s.x, s.y, 72, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      for (const [rx, ry, rh] of [[-44, -28, 34], [36, -24, 30], [-36, 26, 24], [34, 22, 28]]) {
        pxRect(ctx, s.x + rx, s.y + ry, 10, rh, '#6a7478');
        pxRect(ctx, s.x + rx + 2, s.y + ry + 4, 4, rh - 10, col);
      }
      drawLevelBadge(ctx, s.x, s.y - 84, `🏛️ ${s.name}`, col);
    }
    ctx.restore();
  }

  // 7c. Living Roaming Map Parties (Hunters, Expeditions, Envoys, Caravans, Patrols, Bandits, Refugees!)
  for (const pt of state.parties || []) {
    if (pt.hp <= 0) continue;
    const pCol = pt.color || '#ffe27a';
    if (isMapZoom) {
      const r = 4.5 / zoom;
      ctx.fillStyle = pCol;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0c1411';
      ctx.lineWidth = 1.5 / zoom;
      ctx.stroke();
      if (zoom > 0.06) {
        ctx.font = `bold ${Math.round(8.5 / zoom)}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = pCol;
        ctx.fillText(pt.name, pt.x, pt.y - r - 3 / zoom);
      }
    } else if (Math.abs(pt.x - state.camera.x) < 900 && Math.abs(pt.y - state.camera.y) < 620) {
      // Close-up roaming party banner & squad dots!
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y + 10, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
      ctx.stroke();
      pxRect(ctx, pt.x - 2, pt.y - 26, 3, 28, '#c9b38c');
      pxRect(ctx, pt.x + 1, pt.y - 26, 16, 10, pCol);
      drawLevelBadge(ctx, pt.x, pt.y - 32, `${pt.name} (${pt.members})`, pCol);
      ctx.restore();
    }
  }

  // 8. Home Clan Courtyard (Gölge Söğüt Konağı at START_X, START_Y) — Carved Stone & Jade Flagstone Plaza
  ctx.save();
  ctx.strokeStyle = 'rgba(86, 227, 194, 0.24)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(START_X, START_Y, 146, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Outer carved stone terrace + shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.arc(START_X, START_Y + 5, 98, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4c5750';
  ctx.beginPath();
  ctx.arc(START_X, START_Y, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#75b8a4';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Inner flagstone court + radial tile seams
  ctx.fillStyle = '#606d64';
  ctx.beginPath();
  ctx.arc(START_X, START_Y, 80, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(28, 36, 32, 0.42)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(START_X + Math.cos(a) * 28, START_Y + Math.sin(a) * 28);
    ctx.lineTo(START_X + Math.cos(a) * 95, START_Y + Math.sin(a) * 95);
    ctx.stroke();
  }
  // Inner jade meditation ring & golden Dao emblem
  ctx.fillStyle = '#3f524a';
  ctx.beginPath();
  ctx.arc(START_X, START_Y, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#56e3c2';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(246, 196, 69, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(START_X, START_Y, 28, 0, Math.PI * 2);
  ctx.stroke();
  // 4 Warm Glowing Stone Lanterns on courtyard rim
  const lanPulse = 0.75 + 0.25 * Math.sin(state.gameTime * 3.5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const lx = START_X + Math.cos(a) * 88;
    const ly = START_Y + Math.sin(a) * 88;
    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 22 * lanPulse);
    lg.addColorStop(0, 'rgba(255, 224, 125, 0.55)');
    lg.addColorStop(1, 'rgba(255, 190, 70, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 22 * lanPulse, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, lx - 3, ly - 5, 6, 8, '#363d39');
    pxRect(ctx, lx - 2, ly - 4, 4, 4, '#ffe894');
  }
  ctx.restore();

  // Spirit Ponds
  for (const p of state.ponds) {
    ctx.fillStyle = '#3f4f42';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx + 10, p.ry + 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f5c6e';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faction Headquarters (Castles & Sect Halls)
  const fPulse = 0.22 + 0.1 * Math.sin(state.gameTime * 2.5);
  for (const fac of state.factions) {
    if (fac.type === 'sect') {
      ctx.save();
      ctx.strokeStyle = fac.color;
      ctx.globalAlpha = fPulse + 0.15;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(fac.x, fac.y, 150, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      pxRect(ctx, fac.x - 28, fac.y - 18, 56, 30, '#2a3338');
      pxRect(ctx, fac.x - 34, fac.y - 24, 68, 8, fac.color);
      pxRect(ctx, fac.x - 22, fac.y - 36, 44, 12, '#3a464d');
      pxRect(ctx, fac.x - 26, fac.y - 40, 52, 6, fac.color);
    } else {
      pxRect(ctx, fac.x - 34, fac.y - 22, 68, 36, '#5c646b');
      pxRect(ctx, fac.x - 38, fac.y - 30, 14, 44, '#737d85');
      pxRect(ctx, fac.x + 24, fac.y - 30, 14, 44, '#737d85');
      pxRect(ctx, fac.x - 10, fac.y - 4, 20, 18, '#2b241d');
      pxRect(ctx, fac.x - 34, fac.y - 34, 68, 5, fac.color);
    }
    ctx.save();
    const fSize = Math.max(12, Math.round(13 / Math.max(0.025, zoom)));
    ctx.font = `bold ${Math.min(540, fSize)}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillText(fac.name, fac.x + 2, fac.y - 52);
    ctx.fillStyle = fac.color;
    ctx.fillText(fac.name, fac.x, fac.y - 54);
    ctx.restore();
  }

  // Continent Nameplates when zoomed out in Spectator / World Map Mode
  if (zoom < 0.25) {
    ctx.save();
    const cSize = Math.min(820, Math.max(60, Math.round(18 / Math.max(0.018, zoom))));
    ctx.font = `bold ${cSize}px monospace`;
    ctx.textAlign = 'center';
    for (const c of state.continents) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillText(c.name, c.x + 12, c.y + c.ry * 0.55 + 12);
      ctx.fillStyle = 'rgba(240, 255, 245, 0.92)';
      ctx.fillText(c.name, c.x, c.y + c.ry * 0.55);
    }
    ctx.restore();
  }

  // World Firmament Barrier Ring
  ctx.save();
  ctx.strokeStyle = 'rgba(159, 140, 255, 0.35)';
  ctx.lineWidth = Math.max(6, 3 / zoom);
  ctx.setLineDash([120, 80]);
  ctx.beginPath();
  ctx.arc(0, 0, BARRIER_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// Advanced Flat-Earth Theory Spiral Sun & Moon + Wide Daylight Spotlight!
function drawFlatEarthSunAndMoon(ctx, zoom) {
  const { sunX, sunY, sunR, moonX, moonY } = getSunAndMoon();

  // In World-Map / Spectator zoom-out: render wide daylight zone & atmospheric night outside!
  if (zoom < 0.35) {
    ctx.save();
    const darkGrad = ctx.createRadialGradient(sunX, sunY, 9200, sunX, sunY, 16800);
    darkGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    darkGrad.addColorStop(0.55, 'rgba(18, 14, 34, 0.18)');
    darkGrad.addColorStop(1, 'rgba(6, 12, 28, 0.56)');
    ctx.fillStyle = darkGrad;
    ctx.beginPath();
    ctx.arc(0, 0, BARRIER_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    // Current seasonal spiral Sun orbit track
    ctx.strokeStyle = 'rgba(255, 232, 130, 0.32)';
    ctx.lineWidth = Math.max(4, 2 / zoom);
    ctx.setLineDash([80, 80]);
    ctx.beginPath();
    ctx.arc(0, 0, sunR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Sun Orb & Glow
  const sunRad = zoom < 0.2 ? 620 : 120;
  const sg = ctx.createRadialGradient(sunX, sunY, sunRad * 0.2, sunX, sunY, sunRad * 2.4);
  sg.addColorStop(0, 'rgba(255, 250, 200, 0.98)');
  sg.addColorStop(0.5, 'rgba(255, 185, 65, 0.45)');
  sg.addColorStop(1, 'rgba(255, 185, 65, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRad * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9d1';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRad * 0.55, 0, Math.PI * 2);
  ctx.fill();

  // Moon Orb & Glow
  const moonRad = zoom < 0.2 ? 460 : 90;
  const mg = ctx.createRadialGradient(moonX, moonY, moonRad * 0.15, moonX, moonY, moonRad * 2.2);
  mg.addColorStop(0, 'rgba(190, 235, 255, 0.92)');
  mg.addColorStop(1, 'rgba(110, 175, 255, 0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonRad * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dff5ff';
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonRad * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawHouse(ctx, x, y, w, h, roof, wall) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(x - w / 2 + 3, y + h - 2, w, 5);
  pxRect(ctx, x - w / 2, y, w, h, wall);
  pxRect(ctx, x - w / 2, y + h - 4, w, 4, 'rgba(0,0,0,0.25)');
  pxRect(ctx, x + w / 2 - 5, y, 5, h, 'rgba(0,0,0,0.18)');
  for (let i = 0; i < 4; i++) pxRect(ctx, x - w / 2, y + 3 + i * 4, w, 1, 'rgba(0,0,0,0.12)');
  pxRect(ctx, x - 4, y + h - 11, 8, 11, '#3a2616');
  pxRect(ctx, x - w / 2 + 3, y + 4, 6, 6, '#ffe894');
  pxRect(ctx, x - w / 2 + 5, y + 4, 2, 6, '#7a5a3a');
  const rh = Math.round(h * 0.7);
  for (let r = 0; r < rh; r += 3) {
    const inset = Math.round((r / rh) * (w / 2 - 3));
    pxRect(ctx, x - w / 2 - 4 + inset, y - rh + r, w + 8 - inset * 2, 3, r % 6 === 0 ? roof : shadeHex(roof));
  }
  pxRect(ctx, x - 1, y - rh - 3, 3, 4, '#3a2616');
}
function shadeHex(c) {
  if (typeof c !== 'string' || c[0] !== '#' || c.length !== 7) return c;
  const n = parseInt(c.slice(1), 16);
  const r = Math.max(0, (n >> 16) - 26), g = Math.max(0, ((n >> 8) & 255) - 26), b = Math.max(0, (n & 255) - 26);
  return `rgb(${r},${g},${b})`;
}
function drawTowerPx(ctx, x, y, col) {
  pxRect(ctx, x - 9, y - 30, 18, 34, '#6c7772');
  pxRect(ctx, x + 3, y - 30, 6, 34, '#4f5a56');
  for (let i = 0; i < 3; i++) pxRect(ctx, x - 10 + i * 8, y - 36, 5, 6, '#8a9690');
  pxRect(ctx, x - 2, y - 20, 4, 8, '#1a2422');
  pxRect(ctx, x - 9, y - 4, 18, 3, col);
}

function drawDecor(ctx, d) {
  const x = Math.round(d.x);
  const y = Math.round(d.y);
  const sway = Math.sin(state.gameTime * 2 + d.phase) * 2;
  if (d.type === 'pine') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, x - 4, y - 10, 8, 16, '#4a3121');
    pxRect(ctx, x + 1, y - 10, 3, 16, '#33200f');
    pxRect(ctx, x - 5, y + 4, 10, 3, '#5d4030');
    const tiers = [[19, 19, '#1a422d', '#0f2c1d'], [15, 29, '#255a3d', '#183f2b'], [11, 39, '#33754e', '#225237'], [6, 47, '#4c9968', '#33754e']];
    tiers.forEach(([hw, yy, c1, c2], i) => {
      const o = sway * (0.3 + i * 0.25);
      pxRect(ctx, x - hw + o, y - yy, hw * 2, 12, c1);
      pxRect(ctx, x + o, y - yy, hw, 12, c2);
      pxRect(ctx, x - hw + 2 + o, y - yy, hw * 0.8, 2, 'rgba(190,255,210,0.25)');
      pxRect(ctx, x - hw + o + (i % 2) * 6, y - yy + 10, 5, 3, c1);
      pxRect(ctx, x + hw - 7 + o - (i % 2) * 6, y - yy + 10, 5, 3, c2);
    });
  } else if (d.type === 'bamboo') {
    for (let i = -1; i <= 1; i++) {
      const bx = x + i * 7;
      for (let seg = 0; seg < 4; seg++) {
        pxRect(ctx, bx + sway * seg * 0.15, y - seg * 12 - 10, 4, 10, i === 0 ? '#50a65c' : '#3a8248');
        pxRect(ctx, bx + sway * seg * 0.15, y - seg * 12 - 11, 4, 2, '#92d989');
      }
      pxRect(ctx, bx + sway - 6, y - 48, 16, 5, '#68c474');
    }
  } else if (d.type === 'lantern') {
    pxRect(ctx, x - 5, y - 16, 10, 20, '#6a7268');
    pxRect(ctx, x - 7, y - 20, 14, 4, '#889184');
    pxRect(ctx, x - 3, y - 13, 6, 6, '#ffe082');
  } else if (d.type === 'stall') {
    pxRect(ctx, x - 34, y - 12, 68, 18, '#664329');
    pxRect(ctx, x - 34, y - 38, 4, 30, '#4a2f1b');
    pxRect(ctx, x + 30, y - 38, 4, 30, '#4a2f1b');
    for (let i = 0; i < 6; i++) pxRect(ctx, x - 36 + i * 12, y - 44, 12, 12, i % 2 === 0 ? '#a83c3c' : '#e8dec5');
    pxRect(ctx, x - 18, y - 16, 8, 6, '#56e3c2');
    pxRect(ctx, x - 4, y - 16, 8, 6, '#f6c445');
    pxRect(ctx, x + 10, y - 16, 8, 6, '#ff86b8');
  } else if (d.type === 'lava_spire') {
    pxRect(ctx, x - 12, y - 8, 24, 14, '#2d1c19');
    pxRect(ctx, x - 8, y - 28, 16, 22, '#422520');
    pxRect(ctx, x - 4, y - 42, 8, 16, '#5e2f24');
    pxRect(ctx, x - 2, y - 34, 4, 22, '#ff6b35');
    pxRect(ctx, x - 1, y - 38, 2, 10, '#ffd466');
  } else if (d.type === 'obelisk') {
    pxRect(ctx, x - 10, y - 6, 20, 12, '#282f4a');
    pxRect(ctx, x - 6, y - 40, 12, 36, '#38446b');
    pxRect(ctx, x - 2, y - 34, 4, 24, '#9f8cff');
    pxRect(ctx, x - 3, y - 44, 6, 5, '#d8d2ff');
  } else if (d.type === 'sword_relic') {
    // Giant ancient broken sword planted at an angle in the earth
    pxRect(ctx, x - 12, y - 4, 24, 8, '#384247');
    pxRect(ctx, x - 4, y - 38, 8, 36, '#9cb4bf');
    pxRect(ctx, x - 2, y - 36, 4, 34, '#e6f4fa');
    pxRect(ctx, x - 12, y - 36, 24, 5, '#c4a14a');
    pxRect(ctx, x - 3, y - 48, 6, 12, '#4d3a27');
  } else if (d.type === 'golden_pillar') {
    pxRect(ctx, x - 10, y - 6, 20, 10, '#78622b');
    pxRect(ctx, x - 6, y - 42, 12, 38, '#bfa14a');
    pxRect(ctx, x - 3, y - 38, 6, 32, '#ffe894');
    pxRect(ctx, x - 8, y - 46, 16, 5, '#ffd970');
  } else if (d.type === 'dao_monolith') {
    const floatY = Math.sin(state.gameTime * 2.4 + d.phase) * 4;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    pxRect(ctx, x - 7, y - 44 + floatY, 14, 36, '#263447');
    pxRect(ctx, x - 5, y - 42 + floatY, 10, 32, '#415a77');
    pxRect(ctx, x - 2, y - 36 + floatY, 4, 20, '#aefcf0');
    pxRect(ctx, x - 3, y - 28 + floatY, 6, 4, '#ffffff');
  } else if (d.type === 'cactus') {
    pxRect(ctx, x - 4, y - 28, 8, 30, '#3e7a47');
    pxRect(ctx, x - 12, y - 20, 8, 5, '#3e7a47');
    pxRect(ctx, x - 12, y - 28, 4, 10, '#4f9959');
    pxRect(ctx, x + 4, y - 16, 8, 5, '#3e7a47');
    pxRect(ctx, x + 8, y - 24, 4, 10, '#4f9959');
    pxRect(ctx, x - 1, y - 26, 2, 24, '#6cc477');
  } else if (d.type === 'swamp_tree') {
    pxRect(ctx, x - 5, y - 18, 10, 22, '#3d2e29');
    pxRect(ctx, x - 18 + sway * 0.4, y - 34, 36, 16, '#2c4a38');
    pxRect(ctx, x - 13 + sway * 0.6, y - 42, 26, 12, '#3a664c');
    pxRect(ctx, x - 14 + sway, y - 18, 3, 14, '#4c7a5c');
    pxRect(ctx, x + 10 + sway, y - 20, 3, 15, '#4c7a5c');
  } else if (d.type === 'ice_spire') {
    pxRect(ctx, x - 10, y - 8, 20, 12, '#6ea9c4');
    pxRect(ctx, x - 7, y - 28, 14, 22, '#9ed9f2');
    pxRect(ctx, x - 4, y - 42, 8, 16, '#d1f2ff');
    pxRect(ctx, x - 1, y - 38, 2, 24, '#ffffff');
  }
}

function drawResource(ctx, r) {
  const x = Math.round(r.x);
  const y = Math.round(r.y);
  const pulse = 0.5 + 0.5 * Math.sin(state.gameTime * 3.5 + x);
  if (r.type === 'vein') {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 46 + pulse * 10);
    g.addColorStop(0, 'rgba(110,250,235,0.48)');
    g.addColorStop(1, 'rgba(86,227,194,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 46 + pulse * 10, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, x - 13, y - 4, 26, 12, '#3d5459');
    pxRect(ctx, x - 9, y - 24 - pulse * 2, 11, 24, '#4ee3d5');
    pxRect(ctx, x - 5, y - 30 - pulse * 3, 6, 28, '#b8fff8');
    pxRect(ctx, x + 4, y - 16 - pulse * 2, 8, 16, '#2fa3b8');
  } else if (r.type === 'herb' && r.amt > 0) {
    pxRect(ctx, x - 4, y - 8, 8, 10, '#2e7d47');
    pxRect(ctx, x - 8, y - 12 - pulse, 6, 6, '#62e089');
    pxRect(ctx, x + 2, y - 14 - pulse, 6, 6, '#62e089');
    pxRect(ctx, x - 2, y - 17 - pulse, 4, 7, '#bfffd1');
  } else if (r.type === 'mine' && r.amt > 0) {
    pxRect(ctx, x - 15, y - 10, 30, 18, '#4e5552');
    pxRect(ctx, x - 11, y - 17, 22, 11, '#68736e');
    pxRect(ctx, x - 8, y - 13, 6, 6, '#6de0ff');
    pxRect(ctx, x + 3, y - 9, 6, 5, '#b6f7ff');
  }
}

function drawCultivatorSprite(ctx, x, y, opts) {
  const { realm, tier = 0, level = 1, z = 0, facing, robe, trim, blade, aura, step, meditating, atkAnim, hurt, isPlayer, alpha = 1, isMerchant = false, showBadge = true } = opts;
  const r = data.realms[Math.min(realm, data.realms.length - 1)] || data.realms[0];
  ctx.save();
  ctx.globalAlpha = alpha;
  const hoverY = (isPlayer && r.hover) ? Math.sin(state.gameTime * 3.8) * 4 - 7 : 0;
  const bob = meditating || z > 2 ? 0 : Math.sin(step) * 1.8;
  const px = Math.round(x);
  const py = Math.round(y - z + hoverY + bob);

  const shScale = Math.max(0.45, 1 - z / 220);
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.beginPath();
  ctx.ellipse(x, y + 11, (isPlayer && r.lotus ? 20 : 12) * shScale, 5.5 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isPlayer && r.domain) {
    const dr = 54 + (realm - 9) * 10 + Math.sin(state.gameTime * 3) * 4;
    ctx.strokeStyle = aura + '88';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(px, y + 9, dr, dr * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (isPlayer && r.avatar) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.22;
    pxRect(ctx, px - 18, py - 52, 36, 46, aura);
    pxRect(ctx, px - 12, py - 66, 24, 16, aura);
    ctx.restore();
  }
  if (isPlayer && realm >= 1) {
    const rad = 24 + Math.min(48, realm * 5) + (0.5 + 0.5 * Math.sin(state.gameTime * 4)) * 4;
    const g = ctx.createRadialGradient(px, py - 10, 4, px, py - 10, rad);
    g.addColorStop(0, aura + '55');
    g.addColorStop(1, aura + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py - 10, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  if (isPlayer && realm >= 2) {
    ctx.strokeStyle = aura;
    ctx.lineWidth = realm >= 4 ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.ellipse(px, y + 9, 18 + Math.min(18, realm * 2), 7 + Math.min(7, realm * 0.7), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (isPlayer && r.lotus) {
    for (let i = 0; i < 6; i++) {
      const a = state.gameTime * 1.6 + (i / 6) * Math.PI * 2;
      pxRect(ctx, px + Math.cos(a) * 20 - 4, y + 8 + Math.sin(a) * 7.5 - 3, 8, 5, aura);
      pxRect(ctx, px + Math.cos(a) * 20 - 2, y + 8 + Math.sin(a) * 7.5 - 2, 4, 3, '#fff6cc');
    }
  }
  if (isPlayer && realm >= 3) {
    const hr = 16 + Math.min(12, (realm - 3) * 1.5);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py - 16, hr, 0, Math.PI * 2);
    ctx.stroke();
  }
  const wep = isPlayer ? getEquippedWeapon() : null;
  const swordCount = isPlayer ? Math.max(r.orbitSwords || 0, wep && wep.type === 'flying_sword' ? (wep.multishot || 1) + 1 : 0) : 0;
  if (isPlayer && swordCount > 0) {
    const swCol = (wep && wep.type === 'flying_sword' && wep.color) ? wep.color : blade;
    for (let i = 0; i < swordCount; i++) {
      const a = state.gameTime * 2.8 + (i / swordCount) * Math.PI * 2;
      const orbitR = 26 + Math.min(18, realm * 1.6);
      const sx = px + Math.cos(a) * orbitR;
      const sy = py - 12 + Math.sin(a) * (orbitR * 0.48);
      pxRect(ctx, sx - 2, sy - 8, 4, 14, swCol);
      pxRect(ctx, sx - 1, sy - 9, 2, 12, '#ffffff');
      pxRect(ctx, sx - 4, sy + 2, 8, 2, trim);
    }
  }

  // 64x64 High-Detail Layered Paper-Doll Pixel Art Sprite!
  const isParry = isPlayer && state.player.parryTimer > 0;
  const pose = meditating ? 'meditate' : isParry ? 'parry' : (atkAnim > 0 ? 'attack' : (Math.abs(step % (Math.PI * 2)) > 0.05 && !isMerchant ? 'walk' : 'idle'));
  const frame = pose === 'walk'
    ? (Math.floor(Math.abs(step) * 2.2) % 4)
    : (Math.floor(state.gameTime * 3.2) % 4);
  const sprite64 = getCultivatorSprite64({
    realm,
    robe,
    trim,
    blade: (wep && wep.color) ? wep.color : blade,
    aura,
    weaponType: wep ? wep.type : 'sword',
    pose,
    frame,
    hurt: hurt > 0,
    isMerchant
  });
  ctx.save();
  ctx.translate(px, py - 12);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite64, -32, -38, 64, 64);
  ctx.restore();

  if (showBadge && alpha > 0.8 && !isMerchant) {
    drawLevelBadge(ctx, px, py - 46, formatStageBadge(realm, tier, level), aura);
  }
  ctx.restore();
}

function drawBeast(ctx, b) {
  const x = Math.round(b.x);
  const y = Math.round(b.y);
  const d = data.beasts[b.btype] || data.beasts.fox;
  const isBoss = b.kind === 'boss';
  const r = data.realms[Math.min(b.realm || 0, data.realms.length - 1)] || data.realms[0];

  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, (isBoss ? 34 : d.radius + 4), isBoss ? 11 : 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isBoss) {
    // Boss phase aura ring on ground
    const bCol = (b.bossPhase || 1) >= 3 ? '#ff4d4d' : (b.bossPhase || 1) === 2 ? '#ff9f43' : (b.color || r.aura);
    ctx.strokeStyle = bCol;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 40 + Math.sin(state.gameTime * 4) * 4, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const frame = Math.floor(state.gameTime * 5 + (b.anim || 0)) % 4;
  const sp = getBeastSprite64(b.btype, isBoss ? (b.color || d.color) : d.color, d.accent, frame, b.hurt > 0, isBoss, b.bossPhase || 1);
  const sz = isBoss ? 96 : 64;
  ctx.save();
  ctx.translate(x, y - (isBoss ? 18 : 10));
  if ((b.facing || 1) < 0) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sp, -sz / 2, -sz * 0.62, sz, sz);
  ctx.restore();

  const barW = isBoss ? 56 : 36;
  const barY = isBoss ? y - 62 : y - 36;
  pxRect(ctx, x - barW / 2, barY, barW, 4, 'rgba(0,0,0,0.75)');
  pxRect(ctx, x - barW / 2, barY, barW * Math.max(0, b.hp / b.maxHp), 4, isBoss ? '#ff9f43' : '#ef5b5b');
  drawLevelBadge(ctx, x, barY - 4, formatStageBadge(b.realm || 0, b.tier || 0, b.level || 1), isBoss ? (b.color || '#ffe27a') : r.aura);
}

function drawPillar(ctx, pil) {
  if (pil.hp <= 0) return;
  const x = Math.round(pil.x);
  const y = Math.round(pil.y);
  const pulse = 0.5 + 0.5 * Math.sin(state.gameTime * 5 + x);
  pxRect(ctx, x - 11, y - 4, 22, 12, '#2d333b');
  pxRect(ctx, x - 8, y - 44, 16, 44, '#1b2029');
  pxRect(ctx, x - 2, y - 38, 4, 30, pil.color);
  const g = ctx.createRadialGradient(x, y - 46, 2, x, y - 46, 22 + pulse * 8);
  g.addColorStop(0, pil.color + 'cc');
  g.addColorStop(1, pil.color + '00');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y - 46, 22 + pulse * 8, 0, Math.PI * 2);
  ctx.fill();
  pxRect(ctx, x - 5, y - 50, 10, 8, pil.color);
  pxRect(ctx, x - 2, y - 48, 4, 4, '#ffffff');
  pxRect(ctx, x - 16, y - 58, 32, 4, 'rgba(0,0,0,0.75)');
  pxRect(ctx, x - 16, y - 58, 32 * Math.max(0, pil.hp / pil.maxHp), 4, pil.color);
}

function drawBuilding(ctx, b) {
  const x = Math.round(b.x);
  const y = Math.round(b.y);
  const pulse = 0.5 + 0.5 * Math.sin(state.gameTime * 4 + x);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(x, y + 10, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
  if (b.type === 'alchemy') {
    // Glowing Alchemy Furnace
    pxRect(ctx, x - 16, y - 10, 32, 18, '#3b2e26');
    pxRect(ctx, x - 12, y - 22, 24, 14, '#594235');
    pxRect(ctx, x - 8, y - 16, 16, 8, '#ff7847');
    pxRect(ctx, x - 5, y - 14, 10, 5, '#ffe27a');
    pxRect(ctx, x - 14, y - 26, 28, 5, '#b88f46');
    pxRect(ctx, x - 3, y - 32 - pulse * 5, 6, 6, 'rgba(180,255,220,0.65)');
  } else if (b.type === 'tech') {
    // Ancient Scroll Pavilion
    pxRect(ctx, x - 18, y - 24, 36, 30, '#2a223b');
    pxRect(ctx, x - 14, y - 20, 28, 22, '#3c2e54');
    pxRect(ctx, x - 22, y - 30, 44, 7, '#5a3d80');
    pxRect(ctx, x - 16, y - 36, 32, 6, '#b392ff');
    pxRect(ctx, x - 5, y - 14, 10, 12, '#ffe894');
  } else {
    // Clan Mission Board
    pxRect(ctx, x - 16, y - 22, 4, 28, '#5c3c24');
    pxRect(ctx, x + 12, y - 22, 4, 28, '#5c3c24');
    pxRect(ctx, x - 16, y - 24, 32, 18, '#38291e');
    pxRect(ctx, x - 19, y - 28, 38, 5, '#2b6e5c');
    pxRect(ctx, x - 12, y - 20, 9, 10, '#f0e2c2');
    pxRect(ctx, x + 1, y - 20, 10, 10, '#ffe894');
  }
  const cb = meta.clanBuildings || { alchemy: 1, tech: 1, defense: 1 };
  const lv = b.type === 'alchemy' ? (cb.alchemy || 1) : b.type === 'tech' ? (cb.tech || 1) : (cb.defense || 1);
  if (Math.hypot(state.player.x - x, state.player.y - y) < 250) {
    drawLevelBadge(ctx, x, y - 40, `${b.name} Sv.${lv}`, b.color || '#56e3c2');
  }
}

function drawRuin(ctx, r) {
  const x = Math.round(r.x);
  const y = Math.round(r.y);
  const cleared = (meta.clearedRuins || []).includes(r.id);
  const pulse = 0.5 + 0.5 * Math.sin(state.gameTime * 3.2 + x);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(x, y + 12, 32, 11, 0, 0, Math.PI * 2); ctx.fill();
  // Ancient Stone Archway & Portal Glow
  const g = ctx.createRadialGradient(x, y - 16, 4, x, y - 16, 36 + pulse * 8);
  g.addColorStop(0, cleared ? 'rgba(86,227,194,0.35)' : (r.color + '88'));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y - 16, 36 + pulse * 8, 0, Math.PI * 2); ctx.fill();
  pxRect(ctx, x - 24, y - 34, 9, 44, '#3a424a');
  pxRect(ctx, x + 15, y - 34, 9, 44, '#3a424a');
  pxRect(ctx, x - 28, y - 42, 56, 10, '#4f5a66');
  pxRect(ctx, x - 15, y - 32, 30, 38, cleared ? '#152b26' : '#1b1429');
  pxRect(ctx, x - 9, y - 26, 18, 28, cleared ? '#56e3c2' : r.color);
  if (Math.hypot(state.player.x - x, state.player.y - y) < 270) {
    drawLevelBadge(ctx, x, y - 48, `${cleared ? '✅' : '🕳️'} ${r.name} (Sv.${r.minLv}+)`, cleared ? '#56e3c2' : '#ffe27a');
  }
}

export function render(ctx) {
  const { viewW, viewH, dpr } = state.viewport;
  const p = state.player;
  const w = getCurrentWorld();
  const zoom = state.spectator.active ? state.spectator.zoom : 1.0;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = w.sky || '#070a14';
  ctx.fillRect(0, 0, viewW, viewH);

  const sx = (Math.random() - 0.5) * state.camera.shake;
  const sy = (Math.random() - 0.5) * state.camera.shake;
  ctx.save();
  ctx.translate(Math.round(viewW / 2 + sx), Math.round(viewH / 2 + sy));
  ctx.scale(zoom, zoom);
  ctx.translate(Math.round(-state.camera.x), Math.round(-state.camera.y));

  drawFlatEarthDisc(ctx, zoom);

  // Sea Splits
  for (const ss of state.seaSplits) {
    const ratio = Math.min(1, ss.life / ss.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#c4ae7c';
    ctx.lineWidth = ss.width * ratio;
    ctx.beginPath();
    ctx.moveTo(ss.x1, ss.y1);
    ctx.lineTo(ss.x2, ss.y2);
    ctx.stroke();
    ctx.strokeStyle = '#d4fdff';
    ctx.lineWidth = 4;
    const ang = Math.atan2(ss.y2 - ss.y1, ss.x2 - ss.x1);
    const nx = -Math.sin(ang) * (ss.width * ratio * 0.5);
    const ny = Math.cos(ang) * (ss.width * ratio * 0.5);
    ctx.beginPath();
    ctx.moveTo(ss.x1 + nx, ss.y1 + ny);
    ctx.lineTo(ss.x2 + nx, ss.y2 + ny);
    ctx.moveTo(ss.x1 - nx, ss.y1 - ny);
    ctx.lineTo(ss.x2 - nx, ss.y2 - ny);
    ctx.stroke();
    ctx.restore();
  }

  // Earth Fissures
  for (const f of state.fissures) {
    const ratio = Math.min(1, f.life / f.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1b1410';
    ctx.lineWidth = 8;
    ctx.beginPath();
    f.segs.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.strokeStyle = f.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  // Sunken Spirit Treasures
  for (const tr of state.sunkenTreasures) {
    pxRect(ctx, tr.x - 8, tr.y - 6, 16, 12, '#9e6b24');
    pxRect(ctx, tr.x - 8, tr.y - 6, 16, 4, '#f6c445');
    pxRect(ctx, tr.x - 2, tr.y - 3, 4, 4, '#fff7cc');
  }

  // Viewport culling radius for smooth 60 FPS on 10x huge worlds
  const cullDist = Math.max(viewW, viewH) / zoom * 0.72 + 120;
  const cx = state.camera.x;
  const cy = state.camera.y;

  const drawList = [];
  if (zoom >= 0.35) {
    for (const d of state.decor) {
      if (Math.abs(d.x - cx) < cullDist && Math.abs(d.y - cy) < cullDist) drawList.push({ y: d.y, fn: () => drawDecor(ctx, d) });
    }
    // Stream deterministic 512x512 biome chunk decor around camera
    const minCx = Math.floor((cx - cullDist) / CHUNK_SIZE);
    const maxCx = Math.floor((cx + cullDist) / CHUNK_SIZE);
    const minCy = Math.floor((cy - cullDist) / CHUNK_SIZE);
    const maxCy = Math.floor((cy + cullDist) / CHUNK_SIZE);
    for (let gcx = minCx; gcx <= maxCx; gcx++) {
      for (let gcy = minCy; gcy <= maxCy; gcy++) {
        const items = getChunkDecor(gcx, gcy);
        for (let i = 0; i < items.length; i++) {
          const d = items[i];
          if (Math.abs(d.x - cx) < cullDist && Math.abs(d.y - cy) < cullDist) {
            drawList.push({ y: d.y, fn: () => drawDecor(ctx, d) });
          }
        }
      }
    }
  }
  for (const r of state.resources) {
    if (Math.abs(r.x - cx) < cullDist && Math.abs(r.y - cy) < cullDist) drawList.push({ y: r.y, fn: () => drawResource(ctx, r) });
  }
  for (const pil of state.pillars) {
    if (pil.hp > 0 && Math.abs(pil.x - cx) < cullDist && Math.abs(pil.y - cy) < cullDist) drawList.push({ y: pil.y, fn: () => drawPillar(ctx, pil) });
  }
  for (const b of state.buildings || []) {
    if (Math.abs(b.x - cx) < cullDist && Math.abs(b.y - cy) < cullDist) drawList.push({ y: b.y, fn: () => drawBuilding(ctx, b) });
  }
  for (const ru of state.ruins || []) {
    if (Math.abs(ru.x - cx) < cullDist && Math.abs(ru.y - cy) < cullDist) drawList.push({ y: ru.y, fn: () => drawRuin(ctx, ru) });
  }
  for (const e of state.entities) {
    if (Math.abs(e.x - cx) > cullDist || Math.abs(e.y - cy) > cullDist) continue;
    drawList.push({
      y: e.y,
      fn: () => {
        if (e.kind === 'beast') drawBeast(ctx, e);
        else if (e.kind === 'boss') {
          // Giant Realm Boss Sprite + Golden/Red Boss HP Bar
          const bx = Math.round(e.x);
          const by = Math.round(e.y + Math.sin(e.anim * 3) * 3);
          const bCol = e.hurt > 0 ? '#ffffff' : (e.color || '#ff6b47');
          ctx.fillStyle = 'rgba(0,0,0,0.48)';
          ctx.beginPath(); ctx.ellipse(bx, e.y + 16, 30, 11, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = bCol; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(bx, e.y + 14, 34 + Math.sin(state.gameTime * 5) * 4, 14, 0, 0, Math.PI * 2); ctx.stroke();
          pxRect(ctx, bx - 22, by - 26, 44, 34, bCol);
          pxRect(ctx, bx - 16, by - 36, 32, 14, bCol);
          pxRect(ctx, bx - 18, by - 44, 6, 10, '#ffe27a');
          pxRect(ctx, bx + 12, by - 44, 6, 10, '#ffe27a');
          pxRect(ctx, bx - 9, by - 31, 5, 5, '#ff2e2e');
          pxRect(ctx, bx + 4, by - 31, 5, 5, '#ff2e2e');
          drawLevelBadge(ctx, bx, by - 50, `🐉 ${e.name} · ${formatStageBadge(e.realm, e.tier, e.level)}`, '#ffe27a');
          pxRect(ctx, bx - 32, by - 46, 64, 6, 'rgba(0,0,0,0.82)');
          pxRect(ctx, bx - 32, by - 46, 64 * Math.max(0, e.hp / e.maxHp), 6, '#ff4757');
        } else if (e.kind === 'dummy') {
          const dx = Math.round(e.x);
          const dy = Math.round(e.y);
          const wob = e.hurt > 0 ? Math.sin(state.gameTime * 45) * 4 : 0;
          ctx.fillStyle = 'rgba(0,0,0,0.38)';
          ctx.beginPath(); ctx.ellipse(dx, dy + 11, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
          pxRect(ctx, dx - 3, dy - 10, 6, 20, '#6e4c2e');
          pxRect(ctx, dx - 14 + wob, dy - 22, 28, 6, '#8c623d');
          pxRect(ctx, dx - 8 + wob, dy - 28, 16, 18, e.hurt > 0 ? '#fff3c4' : '#b88a58');
          pxRect(ctx, dx - 4 + wob, dy - 22, 8, 8, '#ef5b5b');
          pxRect(ctx, dx - 2 + wob, dy - 20, 4, 4, '#ffe27a');
          pxRect(ctx, dx - 6 + wob, dy - 38, 12, 10, e.hurt > 0 ? '#fff' : '#d1a471');
          const now = state.gameTime;
          const recent = (e.dummyHits || []).filter(h => now - h.t <= 3.0);
          const dps = recent.length ? Math.round(recent.reduce((s, h) => s + h.dmg, 0) / 3.0) : 0;
          drawLevelBadge(ctx, dx, dy - 44, `🎯 DPS:${dps} · Son:${e.dummyLast || 0}`, '#ffe27a');
        } else if (e.kind === 'caravan') {
          const cx0 = Math.round(e.x);
          const cy0 = Math.round(e.y + Math.sin(e.anim * 5) * 1.5);
          ctx.fillStyle = 'rgba(0,0,0,0.38)';
          ctx.beginPath(); ctx.ellipse(cx0, e.y + 12, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
          pxRect(ctx, cx0 - 18, cy0 - 10, 36, 16, '#6e4522');
          pxRect(ctx, cx0 - 16, cy0 - 20, 32, 12, '#a83c3c');
          pxRect(ctx, cx0 - 18, cy0 - 22, 36, 4, '#f6c445');
          pxRect(ctx, cx0 - 12, cy0 + 4, 7, 7, '#2d231a');
          pxRect(ctx, cx0 + 5, cy0 + 4, 7, 7, '#2d231a');
          pxRect(ctx, cx0 - 3, cy0 - 15, 6, 6, '#ffe894');
          drawLevelBadge(ctx, cx0, cy0 - 28, `🐪 ${e.name}`, '#ffe27a');
        } else if (e.kind === 'merchant') {
          drawCultivatorSprite(ctx, e.x, e.y, { realm: 2, facing: 1, robe: '#6b4f35', trim: '#e6c16e', blade: '#ccc', aura: '#ffe07a', step: 0, meditating: false, atkAnim: 0, hurt: 0, isPlayer: false, isMerchant: true, showBadge: false });
          drawLevelBadge(ctx, e.x, e.y + 22, '⚖️ TÜCCAR', '#ffe599');
        } else {
          const col = e.color || '#5cc8ff';
          const isAlly = !e.isRival && !e.hostile && !e.sparring && (e.isCompanion || (meta.sect && meta.sect.id && e.clan === meta.sect.id));
          const distP = Math.hypot(p.x - e.x, p.y - e.y);
          if (e.isRefugee && (e.crawlingT || 0) > 0) {
            // Physically crawling / squeezing through the Ice Wall crack!
            const shiv = Math.sin(state.gameTime * 22 + e.x) * 1.2;
            const cx0 = Math.round(e.x + shiv);
            const cy0 = Math.round(e.y + 4);
            ctx.fillStyle = 'rgba(0,0,0,0.34)';
            ctx.beginPath(); ctx.ellipse(cx0, cy0 + 6, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
            // Horizontal ragged cloak + outstretched hands + shivering head
            pxRect(ctx, cx0 - 12, cy0 - 3, 18, 8, col);
            pxRect(ctx, cx0 + (e.facing > 0 ? 5 : -16), cy0 - 5, 7, 7, '#f0d4b8');
            pxRect(ctx, cx0 + (e.facing > 0 ? 11 : -19), cy0 + 1, 5, 3, '#f0d4b8');
            pxRect(ctx, cx0 - 10, cy0 - 4, 14, 2, '#d8f6ff'); // frost dust on cloak
          } else {
            drawCultivatorSprite(ctx, e.x, e.y, { realm: e.realm || 0, tier: e.tier || 0, level: e.level || 1, facing: e.facing, robe: col, trim: e.isCompanion ? '#ffe27a' : e.isRefugee ? '#bfefff' : isAlly ? '#56e3c2' : '#eef6f1', blade: col, aura: col, step: e.anim * 6, meditating: false, atkAnim: 0, hurt: e.hurt, isPlayer: false, showBadge: zoom >= 0.55 && (!e.isCivilian || distP < 200) });
          }
          // Only draw HP bars on hostile enemies, sparring units, or damaged units (no bar spam on peaceful civilians!)
          if (e.hostile || e.sparring || e.hp < e.maxHp) {
            pxRect(ctx, e.x - 16, e.y - 36, 32, 4, 'rgba(0,0,0,0.72)');
            pxRect(ctx, e.x - 16, e.y - 36, 32 * Math.max(0, e.hp / e.maxHp), 4, e.isCompanion ? '#ffe27a' : e.isRefugee ? '#7ef9ff' : isAlly ? '#56e3c2' : col);
          }
          if (zoom >= 0.65) {
            let tagText = '';
            let tagCol = col;
            if (e.isCompanion) {
              tagText = `🤝 ${e.name}`;
              tagCol = '#ffe27a';
            } else if (e.sparring) {
              tagText = `🥋 ${e.name}`;
              tagCol = '#ff9f43';
            } else if (e.isRefugee) {
              tagText = (e.crawlingT || 0) > 0 ? `🥶 Sürünüyor · ${e.name.split(' ')[0]}` : `🧊 ${e.name}`;
              tagCol = '#9cf5ff';
            } else if (e.isInvader) {
              tagText = `🛸 ${e.name}`;
              tagCol = '#ff6be6';
            } else if (e.role === 'named' && distP < 250) {
              tagText = `💬 ${e.name}`;
              tagCol = e.color || '#56e3c2';
            } else if (e.isCitizen && distP < 180) {
              tagText = e.name;
              tagCol = e.color || '#dbece4';
            }
            if (tagText) {
              ctx.font = 'bold 9px monospace';
              ctx.textAlign = 'center';
              const ty = (e.isRefugee && (e.crawlingT || 0) > 0) ? e.y - 20 : e.y - 60;
              const tw = ctx.measureText(tagText).width + 8;
              pxRect(ctx, e.x - tw / 2, ty - 9, tw, 12, 'rgba(6, 12, 10, 0.76)');
              ctx.fillStyle = tagCol;
              ctx.fillText(tagText, e.x, ty);
            }
          }
        }
        if (e.windup > 0) drawWindup(ctx, e);
        if (e.stun > 0) {
          ctx.fillStyle = '#ffe26a'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
          ctx.fillText('💫 SERSEM', e.x, e.y - 74);
        }
      }
    });
  }

  for (const a of state.afterimages) {
    drawList.push({
      y: a.y - 1,
      fn: () => {
        const rr = data.realms[a.realm] || data.realms[0];
        drawCultivatorSprite(ctx, a.x, a.y, { realm: a.realm, facing: a.facing, robe: rr.aura, trim: '#fff', blade: rr.aura, aura: rr.aura, step: 0, meditating: false, atkAnim: 0, hurt: 0, isPlayer: false, alpha: (a.life / a.maxLife) * 0.42, showBadge: false });
      }
    });
  }

  const pr = data.realms[p.realm] || data.realms[0];
  const activeMount = getActiveMount();
  const activePet = getActivePet();
  if (activePet && state.pet) {
    drawList.push({
      y: state.pet.y,
      fn: () => {
        const pt = state.pet;
        const px = Math.round(pt.x);
        const py = Math.round(pt.y + Math.sin(pt.anim || state.gameTime * 5) * 2.5);
        const col = activePet.color || '#56e3c2';
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.ellipse(px, pt.y + 8, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
        if (activePet.id === 'wind_phoenix') {
          pxRect(ctx, px - 10, py - 10, 20, 5, col);
          pxRect(ctx, px - 5, py - 13, 10, 8, '#ff7847');
          pxRect(ctx, px + pt.facing * 5, py - 14, 4, 4, '#fff6cc');
        } else if (activePet.id === 'iron_tortoise') {
          pxRect(ctx, px - 9, py - 8, 18, 10, '#4f665d');
          pxRect(ctx, px - 6, py - 11, 12, 5, col);
          pxRect(ctx, px + pt.facing * 8, py - 5, 5, 5, '#8ba399');
        } else if (activePet.id === 'sky_serpent') {
          for (let s = 3; s >= 0; s--) pxRect(ctx, px - pt.facing * s * 4 - 3, py - 6 + Math.sin(state.gameTime * 7 + s) * 2, 6, 6, s % 2 === 0 ? col : '#fff');
        } else {
          pxRect(ctx, px - pt.facing * 9, py - 7, 6, 4, '#fff6cc');
          pxRect(ctx, px - 7, py - 7, 14, 9, col);
          pxRect(ctx, px + pt.facing * 3, py - 13, 7, 7, col);
          pxRect(ctx, px + pt.facing * 4, py - 16, 2, 3, '#fff');
          pxRect(ctx, px + pt.facing * 7, py - 16, 2, 3, '#fff');
        }
        drawLevelBadge(ctx, px, py - 20, `${activePet.ico} ${activePet.name.split(' ')[0]}`, col);
      }
    });
  }
  drawList.push({
    y: p.y,
    fn: () => {
      let rideLift = 0;
      if (activeMount) {
        const mx = Math.round(p.x);
        const my = Math.round(p.y - (p.z || 0));
        const bob = Math.sin(p.stepPhase || state.gameTime * 4) * 2;
        rideLift = activeMount.waterFly ? 12 : 9;
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath(); ctx.ellipse(mx, p.y + 12, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
        if (activeMount.id === 'flying_sword_m') {
          // Glowing Immortal Flying Sword surfboard beneath feet
          pxRect(ctx, mx - 22, my + 2 + bob, 44, 6, activeMount.color);
          pxRect(ctx, mx - 18, my + 3 + bob, 36, 3, '#ffffff');
          pxRect(ctx, mx + p.facing * 20, my + 1 + bob, 6, 8, '#f6c445');
        } else if (activeMount.id === 'cloud_dragon') {
          // Golden Cloud Dragon
          for (let s = 3; s >= 0; s--) {
            pxRect(ctx, mx - p.facing * s * 8 - 8, my - 2 + Math.sin(state.gameTime * 6 + s) * 3, 14, 10, s % 2 === 0 ? '#f6c445' : '#ffe894');
          }
          pxRect(ctx, mx + p.facing * 12, my - 10 + bob, 12, 10, '#f6c445');
          pxRect(ctx, mx + p.facing * 16, my - 14 + bob, 4, 5, '#ffffff');
        } else {
          // Horse / Jade Deer / Shadow Wolf
          const c = activeMount.color;
          pxRect(ctx, mx - 14, my - 4 + bob, 28, 12, c);
          pxRect(ctx, mx + p.facing * 10, my - 12 + bob, 10, 10, c);
          pxRect(ctx, mx - 11, my + 6, 4, 7, '#222');
          pxRect(ctx, mx + 7, my + 6, 4, 7, '#222');
          if (activeMount.id === 'jade_deer') {
            pxRect(ctx, mx + p.facing * 12, my - 18 + bob, 2, 7, '#e8fff9');
            pxRect(ctx, mx + p.facing * 15, my - 17 + bob, 2, 6, '#e8fff9');
          }
        }
      }
      drawCultivatorSprite(ctx, p.x, p.y, { realm: p.realm, tier: p.tier, level: p.level, z: (p.z || 0) + rideLift, facing: p.facing, robe: pr.robe, trim: pr.trim, blade: pr.blade, aura: pr.aura, step: activeMount ? 0 : p.stepPhase, meditating: p.meditating, atkAnim: p.atkAnim, hurt: p.hurtTimer, isPlayer: true, showBadge: true });
      if (p.parryTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#ffe26a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y - (p.z || 0) - rideLift - 10, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  });

  drawList.sort((a, b) => a.y - b.y);
  drawList.forEach(i => i.fn());

  // Boss Telegraphed AoE Calamity Zones
  for (const bz of state.bossZones || []) {
    const prog = 1 - Math.max(0, bz.timer / (bz.maxTimer || 1.0));
    ctx.save();
    ctx.fillStyle = `rgba(255, 71, 87, ${0.14 + prog * 0.28})`;
    ctx.beginPath(); ctx.arc(bz.x, bz.y, bz.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = bz.color || '#ff4757';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bz.x, bz.y, bz.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bz.x, bz.y, bz.radius * prog, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🔥 KAÇIN!', bz.x, bz.y - bz.radius - 6);
    ctx.restore();
  }

  // Auto-Aim Target Lock Ring (shows which enemy attacks will lock onto!)
  if (state.targetId && !state.spectator.active) {
    const tgt = state.entities.find(e => e.id === state.targetId && e.hp > 0);
    if (tgt) {
      const pLv = getGlobalLevel(p.realm, p.tier, p.level);
      const eLv = getGlobalLevel(tgt.realm || 0, tgt.tier || 0, tgt.level || 1);
      const isDanger = eLv - pLv >= 30;
      const isManual = state.manualTargetId === tgt.id;
      const lockCol = isDanger ? '#ff4757' : isManual ? '#7ef9ff' : '#ffe26a';
      const pulse = 1 + Math.sin(state.gameTime * 8) * 0.1;
      const rr = (tgt.radius + 7) * pulse;
      ctx.save();
      ctx.strokeStyle = lockCol;
      ctx.lineWidth = isManual ? 2.6 : 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(tgt.x, tgt.y + 6, rr, rr * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (isDanger) {
        ctx.fillStyle = '#ff4757';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('☠️ ÇOK GÜÇLÜ', tgt.x, tgt.y - 46);
      }
      ctx.restore();
    }
  }

  // Heavenly Tribulation Strike Warning Zone
  if (state.tribulation && state.tribulation.active) {
    const tr = state.tribulation;
    const prog = 1 - Math.max(0, tr.warnTimer / 0.95);
    ctx.save();
    ctx.fillStyle = `rgba(255, 71, 87, ${0.18 + prog * 0.25})`;
    ctx.beginPath();
    ctx.arc(tr.warnX, tr.warnY, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff4757';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tr.warnX, tr.warnY, 46 * (1 - prog * 0.65), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`⚡ KAÇIN! (${tr.strikesLeft})`, tr.warnX, tr.warnY - 52);
    ctx.restore();
  }

  // Enemy Qi Bolts
  for (const ep of state.enemyProjectiles || []) {
    ctx.save();
    const g = ctx.createRadialGradient(ep.x, ep.y, 1, ep.x, ep.y, ep.radius * 2);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, ep.color || '#ff6b6b');
    g.addColorStop(1, 'rgba(255,100,100,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, ep.radius * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Projectiles (Arrows, Flying Swords, Thunder Orbs, Sword Waves)
  for (const proj of state.projectiles) {
    const ratio = proj.life / proj.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.6);
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.ang);
    if (proj.kind === 'arrow') {
      // Glowing Spiritual Arrow
      ctx.strokeStyle = proj.aura;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      // Arrowhead & fletching
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(8, -4);
      ctx.lineTo(8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = proj.aura;
      ctx.fillRect(-17, -3, 5, 2);
      ctx.fillRect(-17, 1, 5, 2);
    } else if (proj.kind === 'flying_sword') {
      // Boomerang Immortal Flying Sword
      ctx.fillStyle = proj.aura;
      ctx.fillRect(-18, -3, 30, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-14, -1.5, 26, 3);
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(10, -4);
      ctx.lineTo(10, 4);
      ctx.closePath();
      ctx.fill();
      // Crossguard & hilt
      ctx.fillStyle = '#f6c445';
      ctx.fillRect(-14, -6, 3, 12);
      ctx.fillRect(-20, -2, 6, 4);
    } else if (proj.kind === 'orb') {
      // Thunder Staff Orb
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, proj.radius);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, proj.aura);
      g.addColorStop(1, 'rgba(179, 146, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Sword Qi Wave
      ctx.strokeStyle = proj.aura;
      ctx.lineWidth = proj.heavy ? 8 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius, -1.1, 1.1);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = proj.heavy ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(2, 0, proj.radius * 0.92, -0.9, 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const s of state.slashes) {
    const ratio = s.life / s.maxLife;
    ctx.save();
    ctx.globalAlpha = ratio;
    if (s.ring) {
      ctx.strokeStyle = s.color; ctx.lineWidth = 6 * ratio; ctx.beginPath(); ctx.arc(s.x, s.y, s.radius * (1.2 - ratio * 0.6), 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.strokeStyle = s.color; ctx.lineWidth = (7 + Math.min(18, p.realm * 1.8)) * ratio; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.radius * 0.85, s.angle - 1.05, s.angle + 1.05); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * ratio;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.radius * 0.88, s.angle - 0.85, s.angle + 0.85); ctx.stroke();
    }
    ctx.restore();
  }
  for (const l of state.lightnings) {
    ctx.save();
    ctx.globalAlpha = l.life / l.maxLife;
    ctx.strokeStyle = l.color; ctx.lineWidth = 5;
    ctx.beginPath(); l.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y))); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  for (const pt of state.particles) { ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife); pxRect(ctx, pt.x, pt.y, pt.size, pt.size, pt.color); }
  ctx.globalAlpha = 1;

  // Advanced Flat-Earth Orbiting Sun & Moon rendered above the world!
  drawFlatEarthSunAndMoon(ctx, zoom);

  // Admin Debug Hitboxes inside world space
  if (admin.debugOverlay) {
    ctx.save();
    ctx.strokeStyle = '#56e3c2';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.stroke();
    for (const e of state.entities) {
      if (Math.abs(e.x - cx) > cullDist || Math.abs(e.y - cy) > cullDist) continue;
      ctx.strokeStyle = e.kind === 'boss' ? '#ff4757' : '#ffe27a';
      ctx.beginPath(); ctx.arc(e.x, e.y, e.radius || 14, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  ctx.textAlign = 'center';
  for (const f of state.floatingTexts) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = f.big ? 'bold 13px monospace' : 'bold 11px monospace';
    ctx.fillStyle = '#000'; ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // Physical Ground Loot Drops (Weapons, Pills, Herbs, Spirit Stones with rarity light beams!)
  for (const drop of state.lootDrops || []) {
    if (Math.abs(drop.x - cx) > cullDist || Math.abs(drop.y - cy) > cullDist) continue;
    const bob = Math.sin(state.gameTime * 5 + drop.id) * 3 + (drop.z || 0);
    const col = drop.color || '#ffe27a';
    ctx.save();
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(drop.x, drop.y + 6, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    // Rarity light pillar for weapons / rare items
    if (drop.rarity === 'epic' || drop.rarity === 'legendary' || drop.kind === 'weapon') {
      const beamH = drop.kind === 'weapon' ? 54 : 36;
      const bg = ctx.createLinearGradient(drop.x, drop.y, drop.x, drop.y - beamH);
      bg.addColorStop(0, col + '88');
      bg.addColorStop(1, col + '00');
      ctx.fillStyle = bg;
      ctx.fillRect(drop.x - 4, drop.y - beamH, 8, beamH);
    }
    // Glowing pickup orb & pixel icon
    ctx.fillStyle = 'rgba(10, 18, 16, 0.85)';
    ctx.beginPath(); ctx.arc(drop.x, drop.y - 6 - bob, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(drop.ico || '💎', drop.x, drop.y - 5 - bob);
    if (drop.label && (drop.kind === 'weapon' || Math.hypot(p.x - drop.x, p.y - drop.y) < 130)) {
      ctx.textBaseline = 'alphabetic';
      drawLevelBadge(ctx, drop.x, drop.y - 20 - bob, drop.label, col);
    }
    ctx.restore();
  }

  // Self-Healing Ice Wall Cracks (Buz Duvarı Ufak Kırıkları — Mülteciler sürünerek geçer, sonra duvar kendini onarır!)
  for (const cr of state.iceCracks || []) {
    ctx.save();
    const w = Math.max(2, cr.width || 10);
    if (zoom < 0.25) {
      const r = 8 / zoom;
      ctx.strokeStyle = '#9cf5ff';
      ctx.lineWidth = 2.2 / zoom;
      ctx.beginPath(); ctx.arc(cr.x, cr.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = cr.phase === 'healing' ? '#56e3c2' : '#d8f6ff';
      ctx.beginPath(); ctx.arc(cr.x, cr.y, r * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.font = `bold ${Math.round(10 / zoom)}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bfefff';
      ctx.fillText(cr.phase === 'healing' ? '❄️ Duvar Onarılıyor' : '🧊 Buz Duvarı Kırığı', cr.x, cr.y - r - 4 / zoom);
    } else if (Math.abs(cr.x - state.camera.x) < 1000 && Math.abs(cr.y - state.camera.y) < 700) {
      // Jagged icy fissure on the ground/wall edge
      ctx.translate(cr.x, cr.y);
      ctx.rotate(cr.angle + Math.PI / 2);
      // Outer frost halo
      const fg = ctx.createRadialGradient(0, 0, w * 0.2, 0, 0, 48);
      fg.addColorStop(0, cr.phase === 'healing' ? 'rgba(126, 249, 255, 0.55)' : 'rgba(155, 235, 255, 0.42)');
      fg.addColorStop(1, 'rgba(30, 80, 120, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();
      // Jagged dark void crevice
      ctx.fillStyle = '#081a28';
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(-18, -w * 0.55);
      ctx.lineTo(0, -w * 0.72);
      ctx.lineTo(18, -w * 0.5);
      ctx.lineTo(36, 0);
      ctx.lineTo(18, w * 0.55);
      ctx.lineTo(0, w * 0.7);
      ctx.lineTo(-18, w * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#bfefff';
      ctx.lineWidth = 2;
      ctx.stroke();
      // During 'healing', glowing crystalline ice bridges visibly knit across the crack!
      if (cr.phase === 'healing') {
        const hp = cr.healProgress || 0;
        ctx.strokeStyle = '#7ef9ff';
        ctx.lineWidth = 2.5;
        for (let i = -2; i <= 2; i++) {
          const sx = i * 11;
          ctx.beginPath();
          ctx.moveTo(sx, -w * 0.7);
          ctx.lineTo(sx + (i % 2 ? 3 : -3), -w * 0.7 + w * 1.4 * hp);
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.save();
      const statusTxt = cr.phase === 'cracking'
        ? '🧊 Buz Duvarı Çatlıyor…'
        : cr.phase === 'healing'
          ? `❄️ Kendini Onarıyor %${Math.round((cr.healProgress || 0) * 100)}`
          : '🧊 Ufak Kırık · Mülteciler Geçiyor';
      drawLevelBadge(ctx, cr.x, cr.y - 34, statusTxt, cr.phase === 'healing' ? '#56e3c2' : '#9cf5ff');
    }
    ctx.restore();
  }

  // Visible Flying Star-Ships / Sky Arks / Ice-Wall Assault Barges
  for (const sh of state.invasionShips || []) {
    if (sh.life <= 0) continue;
    const col = sh.color || '#5ce8ff';
    const bob = Math.sin(state.gameTime * 5 + sh.x * 0.02) * 3;
    ctx.save();
    if (zoom < 0.25) {
      // Strategic trajectory + pulsing flying ship icon on full world map
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2 / zoom;
      ctx.setLineDash([10 / zoom, 8 / zoom]);
      ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.targetX, sh.targetY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      const sr = 9 / zoom;
      ctx.fillStyle = '#0d1a24';
      ctx.beginPath(); ctx.arc(sh.x, sh.y, sr + 2 / zoom, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(sh.x, sh.y, sr, 0, Math.PI * 2); ctx.fill();
      ctx.font = `bold ${Math.round(11 / zoom)}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`🛸 ${sh.name}`, sh.x, sh.y - sr - 5 / zoom);
    } else {
      const sy = sh.y - (sh.z || 60) + bob;
      // Ground shadow directly beneath the flying ship
      const shScale = Math.max(0.4, 1 - (sh.z || 60) / 360);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(sh.x, sh.y + 8, 56 * shScale, 18 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deployment energy tractor beam to the ground
      if (sh.beamAlpha > 0.05) {
        const bg = ctx.createLinearGradient(sh.x, sy + 10, sh.x, sh.y + 8);
        bg.addColorStop(0, col);
        bg.addColorStop(1, 'rgba(255,255,255,0.12)');
        ctx.globalAlpha = sh.beamAlpha * 0.55;
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(sh.x - 16, sy + 10);
        ctx.lineTo(sh.x + 16, sy + 10);
        ctx.lineTo(sh.x + 42, sh.y + 8);
        ctx.lineTo(sh.x - 42, sh.y + 8);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sh.x, sh.y + 6, 40 + Math.sin(state.gameTime * 12) * 4, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Pixel-art Flying Vessel silhouette
      const sx = Math.round(sh.x);
      const hy = Math.round(sy);
      if (sh.kind === 'star_ark') {
        // Metallic Off-World Star-Ark with glowing plasma thrusters & twin wings
        pxRect(ctx, sx - 52, hy - 8, 104, 14, '#2c3d4c');
        pxRect(ctx, sx - 42, hy - 15, 84, 10, '#4d6a80');
        pxRect(ctx, sx - 26, hy - 23, 52, 10, '#739bb5');
        pxRect(ctx, sx - 14, hy - 28, 28, 6, '#5ce8ff');
        pxRect(ctx, sx - 46, hy - 2, 92, 4, '#5ce8ff');
        // Glowing side thrusters
        const fl = 6 + Math.sin(state.gameTime * 18) * 3;
        pxRect(ctx, sx - 48, hy + 5, 14, fl, '#5ce8ff');
        pxRect(ctx, sx + 34, hy + 5, 14, fl, '#5ce8ff');
        pxRect(ctx, sx - 8, hy + 6, 16, fl + 2, '#d6ffff');
      } else if (sh.kind === 'void_galleon') {
        // Dark Starry-Sky Void Galleon with glowing purple energy sails
        pxRect(ctx, sx - 46, hy - 6, 92, 16, '#261738');
        pxRect(ctx, sx - 36, hy + 6, 72, 6, '#180d26');
        pxRect(ctx, sx - 38, hy - 2, 76, 3, '#d866ff');
        // Mast + glowing energy sails
        pxRect(ctx, sx - 2, hy - 44, 4, 40, '#6a4b8c');
        pxRect(ctx, sx - 28, hy - 38, 24, 24, 'rgba(216,102,255,0.72)');
        pxRect(ctx, sx + 4, hy - 38, 24, 24, 'rgba(175,80,255,0.72)');
        pxRect(ctx, sx - 6, hy - 14, 12, 8, '#ff77f0');
      } else {
        // Ice-Wall Frost Assault Barge (frozen jagged ironclad hull)
        pxRect(ctx, sx - 48, hy - 8, 96, 16, '#2e4c61');
        pxRect(ctx, sx - 38, hy - 18, 76, 12, '#5c93b5');
        pxRect(ctx, sx - 22, hy - 28, 12, 14, '#9ef5ff');
        pxRect(ctx, sx + 8, hy - 32, 14, 18, '#7ef9ff');
        pxRect(ctx, sx - 44, hy + 2, 88, 4, '#b8f7ff');
      }
      drawLevelBadge(ctx, sx, hy - 40, `${sh.kind === 'ice_breach' ? '❄️' : '🛸'} ${sh.name}`, col);
    }
    ctx.restore();
  }

  ctx.restore();

  // Wide Flat-Earth Day/Twilight/Moonlit Night Lighting (brighter & much more readable!)
  if (!state.spectator.active) {
    const sunInfo = getSunlightAt(p.x, p.y);
    const light = admin.nightMode ? 0.24 : sunInfo.light;
    const twilight = admin.nightMode ? 0 : sunInfo.twilight;
    if (twilight > 0.08) {
      ctx.fillStyle = `rgba(255, 148, 72, ${(twilight * 0.14).toFixed(3)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    if (light < 0.96) {
      const darkness = Math.min(0.52, (1 - light) * 0.65);
      const pxScr = viewW * 0.5 + (p.x - state.camera.x);
      const pyScr = viewH * 0.5 + (p.y - state.camera.y);
      const mountNv = activeMount ? (activeMount.nightVision || 1.0) : 1.0;
      const torchR = (210 + Math.min(180, p.realm * 16) + Math.sin(state.gameTime * 4) * 5) * mountNv;
      const g = ctx.createRadialGradient(pxScr, pyScr, torchR * 0.25, pxScr, pyScr, torchR * 2.4);
      g.addColorStop(0, `rgba(10, 18, 38, ${(darkness * 0.06).toFixed(3)})`);
      g.addColorStop(0.5, `rgba(10, 18, 38, ${(darkness * 0.36).toFixed(3)})`);
      g.addColorStop(1, `rgba(8, 14, 34, ${darkness.toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    // Dynamic Biome Weather (Snow at Pole/Frost, Mist at Marsh, Rain or Admin Override)
    let wMode = state.weather || 'auto';
    if (wMode === 'auto') {
      const cont = getContinentAt(p.x, p.y);
      if (cont && (cont.id === 'pole' || cont.id === 'south_frost')) wMode = 'snow';
      else if (cont && cont.id === 'shadow_marsh') wMode = 'mist';
      else if (state.calendar && state.calendar.seasonIdx === 2 && (state.calendar.day % 5 === 0)) wMode = 'rain';
      else wMode = 'clear';
    }
    if (wMode === 'rain') {
      ctx.save();
      ctx.strokeStyle = 'rgba(170, 220, 255, 0.35)';
      ctx.lineWidth = 1.2;
      const t = state.gameTime * 480;
      ctx.beginPath();
      for (let i = 0; i < 42; i++) {
        const rx = ((i * 97.3 + t * 0.35) % (viewW + 40)) - 20;
        const ry = ((i * 53.7 + t) % (viewH + 40)) - 20;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 13);
      }
      ctx.stroke();
      ctx.restore();
    } else if (wMode === 'snow') {
      ctx.save();
      ctx.fillStyle = 'rgba(235, 248, 255, 0.72)';
      const t = state.gameTime * 55;
      for (let i = 0; i < 38; i++) {
        const sx = ((i * 89.1 + Math.sin(state.gameTime * 1.4 + i) * 24 + t * 0.25) % viewW + viewW) % viewW;
        const sy = ((i * 61.3 + t) % viewH);
        ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
      }
      ctx.restore();
    } else if (wMode === 'mist') {
      ctx.save();
      ctx.fillStyle = 'rgba(145, 95, 210, 0.14)';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }
  }
  if (state.regressAnim > 0) {
    ctx.save();
    ctx.translate(viewW / 2, viewH / 2);
    ctx.rotate(-state.regressAnim * 6);
    ctx.strokeStyle = `rgba(126,232,255,${state.regressAnim})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 160 * state.regressAnim, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (state.camera.flash > 0.01) {
    ctx.fillStyle = state.camera.flashColor;
    ctx.globalAlpha = state.camera.flash * 0.65;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.globalAlpha = 1;
  }
  if (!state.spectator.active) drawMinimap(ctx, viewW);

  if (admin.debugOverlay) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 12, 10, 0.82)';
    ctx.fillRect(8, viewH - 28, 320, 20);
    ctx.fillStyle = '#56e3c2';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    const si = getSunlightAt(p.x, p.y);
    ctx.fillText(`FPS:${Math.round(state.fps || 60)}  POS:(${Math.round(p.x)},${Math.round(p.y)})  IŞIK:${Math.round(si.light * 100)}%  ENT:${state.entities.length}`, 14, viewH - 14);
    ctx.restore();
  }
}

// Enemy attack telegraph: red shrinking ring + "!" so the player can dodge
function drawWindup(ctx, e) {
  const prog = 1 - Math.max(0, e.windup / (e.windupMax || 0.4));
  const reach = e.radius + (e.kind === 'boss' ? 58 : 36);
  ctx.save();
  ctx.strokeStyle = `rgba(255, 71, 87, ${0.35 + prog * 0.6})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + 6, reach, reach * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 71, 87, ${0.08 + prog * 0.22})`;
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + 6, reach * prog, reach * 0.5 * prog, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff4757';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('!', e.x, e.y - (e.kind === 'boss' ? 64 : 44));
  ctx.restore();
}

// Circular minimap of the 100x UN flat-earth disc with ALL 48 Settlements & Invasion Rifts!
function drawMinimap(ctx, viewW) {
  const size = Math.min(108, Math.max(76, viewW * 0.105));
  const R = size / 2;
  const cx = viewW - R - 8;
  const cy = 42 + R;
  const scale = R / ICE_WALL_OUTER;
  const w = getCurrentWorld();
  const p = state.player;
  const { sun, moon } = getSunAndMoon();
  ctx.save();
  ctx.globalAlpha = 0.94;
  ctx.fillStyle = 'rgba(5,10,18,0.84)';
  ctx.beginPath(); ctx.arc(cx, cy, R + 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = w.oceanDeep || '#0d3147';
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  // Spirit bridges on minimap
  ctx.strokeStyle = '#75b8a4';
  ctx.lineWidth = 1.2;
  for (const br of state.bridges || []) {
    ctx.beginPath();
    ctx.moveTo(cx + br.x1 * scale, cy + br.y1 * scale);
    ctx.lineTo(cx + br.x2 * scale, cy + br.y2 * scale);
    ctx.stroke();
  }
  for (const c of state.continents) {
    ctx.fillStyle = c.color || '#2c543a';
    ctx.beginPath();
    ctx.ellipse(cx + c.x * scale, cy + c.y * scale, c.rx * scale, c.ry * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wide Sun spotlight & gentle night shadow on minimap
  const sx = cx + sun.x * scale;
  const sy = cy + sun.y * scale;
  const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, 14800 * scale);
  sg.addColorStop(0, 'rgba(255, 240, 170, 0.24)');
  sg.addColorStop(0.62, 'rgba(255, 230, 150, 0.04)');
  sg.addColorStop(1, 'rgba(4, 10, 26, 0.42)');
  ctx.fillStyle = sg;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  ctx.restore();
  ctx.strokeStyle = w.ice || '#bfefff';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

  // ALL 48 Settlements (Cities, Castles, Villages, Sects, Ruins) visible on minimap!
  for (const s of state.settlements || []) {
    const mx = cx + s.x * scale;
    const my = cy + s.y * scale;
    if (s.type === 'city') {
      ctx.fillStyle = '#ffe27a';
      ctx.fillRect(mx - 2, my - 2, 4, 4);
    } else if (s.type === 'castle') {
      ctx.fillStyle = '#9fd3ff';
      ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
    } else if (s.type === 'sect' || s.type === 'clan') {
      ctx.fillStyle = s.color || '#56e3c2';
      ctx.fillRect(mx - 1.8, my - 1.8, 3.6, 3.6);
    } else if (s.type === 'ruin') {
      ctx.fillStyle = '#c49bff';
      ctx.fillRect(mx - 1.2, my - 1.2, 2.4, 2.4);
    } else {
      // Mortal villages
      ctx.fillStyle = '#e8dec5';
      ctx.fillRect(mx - 1, my - 1, 2, 2);
    }
  }
  // Self-healing Ice Wall cracks & sky-only off-world ships on minimap
  for (const cr of state.iceCracks || []) {
    const rp = 2.6 + Math.sin(state.gameTime * 6) * 0.9;
    ctx.strokeStyle = cr.phase === 'healing' ? '#56e3c2' : '#bfefff';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(cx + cr.x * scale, cy + cr.y * scale, rp, 0, Math.PI * 2); ctx.stroke();
  }
  for (const sh of state.invasionShips || []) {
    if (sh.life <= 0) continue;
    const sp = 3.0 + Math.sin(state.gameTime * 8) * 1.0;
    ctx.fillStyle = sh.color || '#5ce8ff';
    ctx.beginPath(); ctx.arc(cx + sh.x * scale, cy + sh.y * scale, sp, 0, Math.PI * 2); ctx.fill();
  }
  for (const e of state.entities) {
    if (e.kind === 'boss') {
      const bp = 2.6 + Math.sin(state.gameTime * 6) * 0.8;
      ctx.fillStyle = '#ff4757';
      ctx.beginPath(); ctx.arc(cx + e.x * scale, cy + e.y * scale, bp, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Orbiting Sun & Moon dots on minimap
  ctx.fillStyle = '#ffe566';
  ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#cfe4ff';
  ctx.beginPath(); ctx.arc(cx + moon.x * scale, cy + moon.y * scale, 2, 0, Math.PI * 2); ctx.fill();
  // Player dot + facing indicator
  const px = cx + Math.max(-R, Math.min(R, p.x * scale));
  const py = cy + Math.max(-R, Math.min(R, p.y * scale));
  const dirAng = Math.atan2(p.dirY || 0, p.dirX || p.facing || 1);
  ctx.strokeStyle = '#56e3c2';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + Math.cos(dirAng) * 7, py + Math.sin(dirAng) * 7);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}
