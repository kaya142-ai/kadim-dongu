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
import { getRichBiomePattern, getTreeSprite, getBuildingSprite } from './pixel_art.js';

function pxRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Clean, borderless RPG typography (no harsh neon debug boxes obscuring the artwork!)
function drawLevelBadge(ctx, x, y, text, color) {
  ctx.save();
  ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const tw = ctx.measureText(text).width;
  const w = tw + 10;
  ctx.fillStyle = 'rgba(10, 16, 18, 0.56)';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x - w / 2, y - 10, w, 13, 4) : ctx.rect(x - w / 2, y - 10, w, 13);
  ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillText(text, x + 0.8, y + 0.2);
  ctx.fillStyle = color || '#eef6f1';
  ctx.fillText(text, x, y - 0.6);
  ctx.restore();
}

function getBiomePattern(ctx, biome) {
  return getRichBiomePattern(ctx, biome);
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

  // 1b. Beyond Ice Wall Outer Space & Forbidden Rim (r = 19200..22800)
  ctx.fillStyle = '#121c29';
  ctx.beginPath();
  ctx.arc(0, 0, BARRIER_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  // 2. Colossal Multi-Layered 360° Ice Wall (3200 units thick: ICE_WALL_INNER 16000 .. ICE_WALL_OUTER 19200)
  ctx.fillStyle = '#335970';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_OUTER + 260, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#73b3cf';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_OUTER, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#bfefff';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_INNER + 2250, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#def9ff';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_INNER + 1150, 0, Math.PI * 2);
  ctx.fill();

  // Dual rings of 108 towering jagged glacial peaks forming the colossal Ice Wall!
  const peakCount = 108;
  for (let i = 0; i < peakCount; i++) {
    const a = (i / peakCount) * Math.PI * 2;
    const rMid = ICE_WALL_INNER + 780 + (i % 3) * 620;
    const px = Math.cos(a) * rMid;
    const py = Math.sin(a) * rMid;
    const sz = 420 + (i % 4) * 140;
    ctx.fillStyle = i % 3 === 0 ? '#eefcff' : i % 3 === 1 ? '#b2e6f7' : '#7ec1db';
    ctx.beginPath();
    ctx.arc(px, py, sz, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Frozen Inner Border Shelf (ICE_WALL_INNER - 460 .. ICE_WALL_INNER) where Border Guard outposts stand!
  ctx.fillStyle = '#97cde0';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_INNER, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#75b2c9';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_INNER - 220, 0, Math.PI * 2);
  ctx.fill();

  // 4. Great Spirit Ocean filling the circular disc inside the Border Shelf
  ctx.fillStyle = '#0f364a';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_INNER - 460, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#184f66';
  ctx.beginPath();
  ctx.arc(0, 0, ICE_WALL_INNER - 880, 0, Math.PI * 2);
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

  // 5b. Organic Stone & Worn Dirt Inter-Settlement Trade Roads (no ugly dashed highway stripes!)
  ctx.save();
  ctx.lineCap = 'round';
  for (const rd of state.roads || []) {
    ctx.strokeStyle = 'rgba(34, 48, 30, 0.34)';
    ctx.lineWidth = Math.max(30, 4.0 / zoom);
    ctx.beginPath();
    ctx.moveTo(rd.x1, rd.y1);
    ctx.quadraticCurveTo(rd.cx, rd.cy, rd.x2, rd.y2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(138, 114, 78, 0.54)';
    ctx.lineWidth = Math.max(20, 2.5 / zoom);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(176, 150, 108, 0.36)';
    ctx.lineWidth = Math.max(10, 1.2 / zoom);
    ctx.stroke();
  }
  ctx.restore();

  // 6. Winding Curved Great Rivers (Sandy shoreline, deep/mid water & animated sunlit shimmer!)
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
    // Warm sand/pebble riverbank
    ctx.strokeStyle = rv.lava ? '#3d1912' : 'rgba(162, 144, 104, 0.65)';
    ctx.lineWidth = (rv.w || 38) + 18;
    traceRiver();
    ctx.stroke();
    // Deep river bed
    ctx.strokeStyle = rv.lava ? '#d9481f' : '#1b5a73';
    ctx.lineWidth = rv.w || 38;
    ctx.stroke();
    // Mid translucent current
    ctx.strokeStyle = rv.lava ? '#ff8b38' : '#2d829e';
    ctx.lineWidth = Math.max(8, (rv.w || 38) * 0.68);
    ctx.stroke();
    // Animated shimmering water highlights
    ctx.strokeStyle = rv.lava ? 'rgba(255, 224, 125, 0.55)' : 'rgba(182, 238, 248, 0.34)';
    ctx.lineWidth = Math.max(3, (rv.w || 38) * 0.22);
    ctx.setLineDash([18, 28]);
    ctx.lineDashOffset = -(state.gameTime * 22);
    ctx.stroke();
    ctx.setLineDash([]);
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
      // Real miniature pixel-art settlements on the World Map (NO circle/emoji icons!)
      ctx.save();
      ctx.translate(s.x, s.y);
      const ms = (s.type === 'city' ? 0.34 : (s.type === 'sect' || s.type === 'clan') ? 0.30 : s.type === 'castle' ? 0.29 : 0.24) / zoom;
      ctx.scale(ms, ms);
      if (s.type === 'city') {
        // Miniature Walled City with courtyard, 4 corner towers & central pagoda
        pxRect(ctx, -38, -28, 76, 56, '#363f3b');
        pxRect(ctx, -34, -24, 68, 48, '#536058');
        pxRect(ctx, -40, -30, 80, 6, '#7a8780');
        pxRect(ctx, -40, 24, 80, 6, '#7a8780');
        pxRect(ctx, -40, -30, 6, 60, '#7a8780');
        pxRect(ctx, 34, -30, 6, 60, '#7a8780');
        const pag = getBuildingSprite('pagoda', col);
        ctx.drawImage(pag, Math.round(-pag.width * 0.36), Math.round(-pag.height * 0.56), Math.round(pag.width * 0.72), Math.round(pag.height * 0.72));
        for (const [tx, ty] of [[-36, -26], [36, -26], [-36, 26], [36, 26]]) {
          pxRect(ctx, tx - 5, ty - 8, 10, 14, '#5a6661');
          pxRect(ctx, tx - 6, ty - 11, 12, 4, col);
        }
      } else if (s.type === 'sect' || s.type === 'clan') {
        const pag = getBuildingSprite('pagoda', col);
        ctx.drawImage(pag, Math.round(-pag.width * 0.45), Math.round(-pag.height * 0.75), Math.round(pag.width * 0.9), Math.round(pag.height * 0.9));
      } else if (s.type === 'castle') {
        // Stone fortress bastion with twin watchtowers (e.g. Ice Wall Border Guard Outposts!)
        pxRect(ctx, -28, -14, 56, 28, '#3b4a54');
        pxRect(ctx, -24, -18, 48, 22, '#5a707d');
        pxRect(ctx, -32, -26, 14, 38, '#4c606c');
        pxRect(ctx, 18, -26, 14, 38, '#4c606c');
        pxRect(ctx, -34, -30, 18, 5, col);
        pxRect(ctx, 16, -30, 18, 5, col);
        pxRect(ctx, -8, -4, 16, 18, '#1d272e');
        pxRect(ctx, -2, -32, 3, 18, '#d8e6ee');
        pxRect(ctx, 1, -32, 12, 7, col);
      } else if (s.type === 'ruin') {
        // Ancient broken stone pillars & glowing altar
        pxRect(ctx, -18, -6, 36, 16, '#383044');
        pxRect(ctx, -16, -20, 7, 22, '#6c6282');
        pxRect(ctx, 9, -16, 7, 18, '#6c6282');
        pxRect(ctx, -4, -12, 8, 12, '#b392ff');
      } else {
        // Cluster of 2 tiny timber cottages for mortal villages
        const cot = getBuildingSprite('cottage', col);
        ctx.drawImage(cot, Math.round(-cot.width * 0.65), Math.round(-cot.height * 0.65), Math.round(cot.width * 0.72), Math.round(cot.height * 0.72));
        ctx.drawImage(cot, Math.round(cot.width * 0.02), Math.round(-cot.height * 0.48), Math.round(cot.width * 0.65), Math.round(cot.height * 0.65));
      }
      ctx.restore();
      if (zoom > 0.048 || s.type === 'city' || s.type === 'sect' || s.id === 'home_clan') {
        ctx.font = `bold ${Math.round(9.5 / zoom)}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.78)';
        ctx.fillText(s.name, s.x + 1 / zoom, s.y - 16 / zoom + 1 / zoom);
        ctx.fillStyle = '#eef6f1';
        ctx.fillText(s.name, s.x, s.y - 16 / zoom);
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

  // 7c. Living Roaming Map Parties — REAL miniature pixel-art wagons & marching squads (NO dot/emoji icons!)
  for (const pt of state.parties || []) {
    if (pt.hp <= 0) continue;
    const pCol = pt.color || '#ffe27a';
    if (isMapZoom) {
      // Subtle route trail showing where each squad/caravan is heading
      if (pt.tx != null && pt.ty != null) {
        ctx.save();
        ctx.strokeStyle = pCol;
        ctx.globalAlpha = zoom >= 0.03 ? 0.34 : 0.18;
        ctx.lineWidth = 1.2 / zoom;
        ctx.setLineDash([5 / zoom, 5 / zoom]);
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.tx, pt.ty);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(pt.x, pt.y);
      const ms = (pt.kind === 'border_patrol' ? 0.56 : 0.50) / zoom;
      ctx.scale(ms, ms);
      const dir = (pt.tx != null && pt.tx < pt.x) ? -1 : 1;
      const bob = Math.sin(state.gameTime * 9 + pt.x * 0.05) * 1.5;
      if (pt.kind === 'caravan') {
        // Miniature Covered Trade Wagon with wheels & golden trim!
        pxRect(ctx, -14, -4 + bob * 0.4, 28, 10, '#6e4522');
        pxRect(ctx, -12, -13 + bob * 0.4, 24, 10, '#a83c3c');
        pxRect(ctx, -14, -15 + bob * 0.4, 28, 3, '#f6c445');
        pxRect(ctx, -10, 5, 5, 5, '#221a14');
        pxRect(ctx, 5, 5, 5, 5, '#221a14');
        // Pack beast in front
        pxRect(ctx, dir * 15 - 4, -4 + bob, 9, 8, '#c7a46b');
        pxRect(ctx, dir * 19 - 2, -8 + bob, 5, 5, '#d6b67c');
      } else {
        // 3-person animated marching pixel-art squad with robes, heads, weapons & fluttering banner!
        const members = [[-9, 3, 0], [0, -2, 1.8], [9, 3, 3.4]];
        for (const [ox, oy, ph] of members) {
          const sb = Math.sin(state.gameTime * 11 + ph + pt.x * 0.02) * 1.6;
          pxRect(ctx, ox - 3, oy - 4 + sb, 6, 8, pCol);
          pxRect(ctx, ox - 2, oy - 8 + sb, 4, 4, '#f0d4b8');
          pxRect(ctx, ox + dir * 3, oy - 8 + sb, 2, 10, pt.kind === 'bandit' ? '#ff6b6b' : '#dfefff'); // spear/sword
        }
        // Fluttering squad banner
        const fl = Math.sin(state.gameTime * 8 + pt.y) * 2;
        pxRect(ctx, -1, -22, 2, 20, '#d6c49a');
        pxRect(ctx, 1, -22, 12, 7 + fl * 0.2, pCol);
      }
      ctx.restore();
      if (zoom >= 0.04) {
        ctx.font = `bold ${Math.round(8.5 / zoom)}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.78)';
        const destTxt = pt.targetName ? ` → ${pt.targetName.split(' ')[0]}` : '';
        const lbl = `${pt.name}${zoom >= 0.06 ? destTxt : ''}`;
        ctx.fillText(lbl, pt.x + 1 / zoom, pt.y - 13 / zoom + 1 / zoom);
        ctx.fillStyle = pCol;
        ctx.fillText(lbl, pt.x, pt.y - 13 / zoom);
      }
    }
  }

  // 7d. Live World-Map Units — REAL miniature pixel-art Invaders, Void Demons, Border Guards, Bosses, Clashes & Player!
  if (isMapZoom) {
    ctx.save();
    // Active clashes: crossed glowing blades & sparks!
    for (const mc of state.mapClashes || []) {
      const prog = 1 - Math.max(0, mc.life / (mc.maxLife || 6.5));
      const pulseR = (8 + (prog * 14) % 14) / zoom;
      ctx.strokeStyle = '#ff6b57';
      ctx.globalAlpha = Math.max(0.28, mc.life / (mc.maxLife || 6.5));
      ctx.lineWidth = 2 / zoom;
      ctx.beginPath(); ctx.arc(mc.x, mc.y, pulseR, 0, Math.PI * 2); ctx.stroke();
      ctx.save();
      ctx.translate(mc.x, mc.y);
      const cs = 0.65 / zoom;
      ctx.scale(cs, cs);
      ctx.strokeStyle = '#ffe27a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(10, 10); ctx.moveTo(10, -10); ctx.lineTo(-10, 10); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Live Invaders, Void Demons, Border Guards & World Bosses as real miniature pixel-art warriors/monsters!
    for (const e of state.entities || []) {
      if (e.hp <= 0) continue;
      if (e.isInvader || e.isVoidDemon) {
        if (e.marchTargetX != null && e.marchTargetY != null) {
          ctx.strokeStyle = e.isVoidDemon ? 'rgba(216,102,255,0.32)' : 'rgba(255,107,122,0.32)';
          ctx.lineWidth = 1.1 / zoom;
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.marchTargetX, e.marchTargetY); ctx.stroke();
        }
        ctx.save();
        ctx.translate(e.x, e.y);
        const us = 0.52 / zoom;
        ctx.scale(us, us);
        const bob = Math.sin(state.gameTime * 10 + e.x) * 1.4;
        if (e.isVoidDemon) {
          // Horned dark-purple Void Demon with glowing magenta eyes!
          pxRect(ctx, -6, -6 + bob, 12, 12, '#3d155c');
          pxRect(ctx, -5, -11 + bob, 10, 6, '#5c1e8a');
          pxRect(ctx, -7, -15 + bob, 3, 5, '#ff5ce6');
          pxRect(ctx, 4, -15 + bob, 3, 5, '#ff5ce6');
          pxRect(ctx, -3, -9 + bob, 2, 2, '#ff3366');
          pxRect(ctx, 1, -9 + bob, 2, 2, '#ff3366');
        } else {
          // Armored Off-World Sky-Invader soldier with glowing plasma spear
          pxRect(ctx, -5, -6 + bob, 10, 11, '#3c6882');
          pxRect(ctx, -4, -11 + bob, 8, 5, '#7ef9ff');
          pxRect(ctx, 5, -12 + bob, 2, 15, '#5ce8ff');
        }
        ctx.restore();
      } else if (e.isBorderGuard) {
        ctx.save();
        ctx.translate(e.x, e.y);
        const gs = 0.50 / zoom;
        ctx.scale(gs, gs);
        pxRect(ctx, -5, -6, 10, 11, '#4c94b8');
        pxRect(ctx, -3, -10, 6, 4, '#f0d4b8');
        pxRect(ctx, -8, -5, 4, 9, '#bfefff'); // frost shield
        pxRect(ctx, 5, -12, 2, 16, '#ffe27a'); // halberd
        ctx.restore();
      } else if (e.kind === 'boss') {
        ctx.save();
        ctx.translate(e.x, e.y);
        const bs = 0.44 / zoom;
        ctx.scale(bs, bs);
        const bCol = e.color || '#ff6b47';
        pxRect(ctx, -18, -16, 36, 26, bCol);
        pxRect(ctx, -13, -26, 26, 12, bCol);
        pxRect(ctx, -16, -34, 5, 10, '#ffe27a');
        pxRect(ctx, 11, -34, 5, 10, '#ffe27a');
        pxRect(ctx, -7, -22, 4, 4, '#ff2e2e');
        pxRect(ctx, 3, -22, 4, 4, '#ff2e2e');
        ctx.restore();
        if (zoom >= 0.024) {
          ctx.font = `bold ${Math.round(9 / zoom)}px "Segoe UI", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ff9a8b';
          ctx.fillText(e.name, e.x, e.y - 18 / zoom);
        }
      }
    }

    // Player's actual miniature glowing cultivator figure on the World Map!
    const pl = state.player;
    if (pl) {
      ctx.save();
      ctx.translate(pl.x, pl.y);
      const ps = 0.62 / zoom;
      ctx.scale(ps, ps);
      const aura = (data.realms[pl.realm] && data.realms[pl.realm].aura) || '#56e3c2';
      ctx.strokeStyle = aura;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 15 + Math.sin(state.gameTime * 5) * 2, 0, Math.PI * 2); ctx.stroke();
      pxRect(ctx, -5, -6, 10, 13, '#2d7a64');
      pxRect(ctx, -4, -5, 8, 10, '#56e3c2');
      pxRect(ctx, -3, -12, 6, 6, '#f4d9be');
      pxRect(ctx, -4, -14, 8, 3, '#1f2833');
      pxRect(ctx, 6, -13, 2, 16, '#ffe27a'); // spirit sword
      ctx.restore();
      ctx.font = `bold ${Math.round(9.5 / zoom)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe27a';
      ctx.fillText('SEN', pl.x, pl.y - 14 / zoom);
    }
    ctx.restore();
  }

  // 8. Home Clan Courtyard (Gölge Söğüt Konağı) — Warm Carved Stone Xianxia Plaza & Framing Blossoms
  if (Math.abs(START_X - state.camera.x) < 1200 && Math.abs(START_Y - state.camera.y) < 850) {
    ctx.save();
    // Soft mossy outer stone border & drop shadow
    ctx.fillStyle = 'rgba(10, 18, 16, 0.30)';
    ctx.beginPath();
    ctx.arc(START_X, START_Y + 7, 108, 0, Math.PI * 2);
    ctx.fill();

    // 4 Cardinal Stone Staircases (N/S/E/W)
    for (const [sx, sy, sw, sh] of [[-24, -118, 48, 22], [-24, 96, 48, 22], [-118, -22, 22, 44], [96, -22, 22, 44]]) {
      pxRect(ctx, START_X + sx, START_Y + sy, sw, sh, '#535e58');
      pxRect(ctx, START_X + sx + 2, START_Y + sy + 2, sw - 4, sh - 4, '#7d8a82');
      pxRect(ctx, START_X + sx + 4, START_Y + sy + 4, sw - 8, 3, '#a4b0a7');
    }

    // Main Warm Carved Limestone Terrace
    ctx.fillStyle = '#5c665f';
    ctx.beginPath();
    ctx.arc(START_X, START_Y, 104, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#313a35';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner Flagstone Ring
    ctx.fillStyle = '#788279';
    ctx.beginPath();
    ctx.arc(START_X, START_Y, 92, 0, Math.PI * 2);
    ctx.fill();
    // Sunlit top-left rim bevel
    ctx.strokeStyle = 'rgba(218, 228, 210, 0.36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(START_X, START_Y, 90, Math.PI * 0.85, Math.PI * 1.9);
    ctx.stroke();

    // Flagstone radial & concentric mortar seams
    ctx.strokeStyle = 'rgba(36, 44, 39, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(START_X, START_Y, 64, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(START_X + Math.cos(a) * 34, START_Y + Math.sin(a) * 34);
      ctx.lineTo(START_X + Math.cos(a) * 92, START_Y + Math.sin(a) * 92);
      ctx.stroke();
    }

    // Recessed Jade & Antique Gold Dao Engraving Center
    ctx.fillStyle = '#475951';
    ctx.beginPath();
    ctx.arc(START_X, START_Y, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218, 184, 102, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 206, 178, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(START_X, START_Y, 24, 0, Math.PI * 2);
    ctx.stroke();

    // 4 Ornate Carved Stone Lanterns with warm flickering amber light pools
    const lanPulse = 0.86 + 0.14 * Math.sin(state.gameTime * 3.4);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const lx = Math.round(START_X + Math.cos(a) * 95);
      const ly = Math.round(START_Y + Math.sin(a) * 95);
      const lg = ctx.createRadialGradient(lx, ly - 4, 2, lx, ly - 4, 34 * lanPulse);
      lg.addColorStop(0, 'rgba(255, 214, 118, 0.45)');
      lg.addColorStop(0.5, 'rgba(255, 175, 78, 0.14)');
      lg.addColorStop(1, 'rgba(255, 160, 60, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly - 4, 34 * lanPulse, 0, Math.PI * 2);
      ctx.fill();
      pxRect(ctx, lx - 5, ly - 3, 10, 6, '#3c4541');
      pxRect(ctx, lx - 3, ly - 13, 6, 11, '#5d6963');
      pxRect(ctx, lx - 6, ly - 16, 12, 4, '#47524d');
      pxRect(ctx, lx - 2, ly - 11, 4, 5, '#ffe58c');
    }
    ctx.restore();
  }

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

  // Faction Headquarters (Ornate Xianxia Pagodas & Castles — no crude boxes over spawn plaza!)
  for (const fac of state.factions) {
    if (zoom >= 0.25 && (Math.abs(fac.x - state.camera.x) > 1300 || Math.abs(fac.y - state.camera.y) > 950)) continue;
    if (fac.id === 'shadow_willow') {
      // Grand Ancestral Clan Pagoda standing proudly north of the courtyard plaza!
      if (zoom >= 0.25) {
        const spr = getBuildingSprite('pagoda', '#2e7d67');
        ctx.drawImage(spr, Math.round(fac.x - spr.width / 2), Math.round(fac.y - 235));
      } else {
        ctx.save();
        ctx.font = `bold ${Math.min(540, Math.max(12, Math.round(13 / Math.max(0.025, zoom))))}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = fac.color;
        ctx.fillText(fac.name, fac.x, fac.y - 54);
        ctx.restore();
      }
      continue;
    }
    if (zoom >= 0.25) {
      if (fac.type === 'sect') {
        const spr = getBuildingSprite('pagoda', fac.color || '#56e3c2');
        ctx.drawImage(spr, Math.round(fac.x - spr.width / 2), Math.round(fac.y - spr.height * 0.85));
      } else {
        const spr = getBuildingSprite('pagoda', fac.color || '#f6c445');
        ctx.drawImage(spr, Math.round(fac.x - spr.width / 2), Math.round(fac.y - spr.height * 0.85));
        drawTowerPx(ctx, fac.x - 62, fac.y + 8, fac.color);
        drawTowerPx(ctx, fac.x + 62, fac.y + 8, fac.color);
      }
    }
    ctx.save();
    const fSize = Math.max(11, Math.round(12 / Math.max(0.025, zoom)));
    ctx.font = `bold ${Math.min(540, fSize)}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    const labelY = zoom < 0.25 ? fac.y - 54 : fac.y - 118;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillText(fac.name, fac.x + 1.5, labelY + 1.5);
    ctx.fillStyle = fac.color;
    ctx.fillText(fac.name, fac.x, labelY);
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

function drawHouse(ctx, x, y, w, h, roof) {
  const isGrand = w >= 48;
  const spr = getBuildingSprite(isGrand ? 'pagoda' : 'cottage', roof || '#3b8c74');
  const scale = isGrand ? Math.max(0.75, Math.min(1.15, w / 92)) : Math.max(0.72, Math.min(1.1, w / 52));
  const dw = Math.round(spr.width * scale);
  const dh = Math.round(spr.height * scale);
  ctx.drawImage(spr, Math.round(x - dw / 2), Math.round(y + h - dh * 0.88), dw, dh);
}

function drawTowerPx(ctx, x, y, col) {
  const spr = getBuildingSprite('tower', col || '#56e3c2');
  ctx.drawImage(spr, Math.round(x - spr.width / 2), Math.round(y - spr.height * 0.88));
}

function drawDecor(ctx, d) {
  const x = Math.round(d.x);
  const y = Math.round(d.y);
  const sway = Math.sin(state.gameTime * 1.8 + (d.phase || 0)) * 1.8;
  if (d.type === 'pine' || d.type === 'willow' || d.type === 'cherry') {
    // Mix lush Pines, Weeping Willows & Xianxia Cherry Blossoms deterministically by position!
    const pick = Math.abs(Math.round(d.x * 0.07 + d.y * 0.13)) % 7;
    const variant = d.type === 'pine' ? (pick === 0 ? 'cherry' : (pick === 1 || pick === 2) ? 'willow' : 'pine') : d.type;
    const spr = getTreeSprite(variant);
    ctx.drawImage(spr, Math.round(x - spr.width / 2 + sway * 0.35), Math.round(y - spr.height * 0.88));
  } else if (d.type === 'bamboo' || d.type === 'swamp_tree' || d.type === 'cactus' || d.type === 'ice_spire' || d.type === 'lava_spire' || d.type === 'obelisk') {
    const spr = getTreeSprite(d.type);
    const wind = (d.type === 'bamboo' || d.type === 'swamp_tree') ? sway * 0.45 : 0;
    ctx.drawImage(spr, Math.round(x - spr.width / 2 + wind), Math.round(y - spr.height * 0.88));
  } else if (d.type === 'lantern') {
    const lp = 0.85 + 0.15 * Math.sin(state.gameTime * 3.8 + x);
    const lg = ctx.createRadialGradient(x, y - 14, 2, x, y - 14, 26 * lp);
    lg.addColorStop(0, 'rgba(255, 218, 120, 0.48)');
    lg.addColorStop(1, 'rgba(255, 175, 65, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(x, y - 14, 26 * lp, 0, Math.PI * 2); ctx.fill();
    pxRect(ctx, x - 6, y - 2, 12, 6, '#39423e');
    pxRect(ctx, x - 4, y - 18, 8, 17, '#64706a');
    pxRect(ctx, x - 8, y - 22, 16, 4, '#4c5752');
    pxRect(ctx, x - 3, y - 15, 6, 7, '#ffe68c');
  } else if (d.type === 'stall') {
    // Rich Xianxia Market Canopy Stall with warm wood & striped awning
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(x, y + 6, 38, 10, 0, 0, Math.PI * 2); ctx.fill();
    pxRect(ctx, x - 36, y - 14, 72, 18, '#362114');
    pxRect(ctx, x - 34, y - 12, 68, 14, '#7a4d2c');
    pxRect(ctx, x - 34, y - 12, 68, 3, '#a67044');
    pxRect(ctx, x - 34, y - 40, 5, 32, '#4d2c19');
    pxRect(ctx, x + 29, y - 40, 5, 32, '#4d2c19');
    // Striped fabric awning with scalloped hem
    for (let i = 0; i < 6; i++) {
      pxRect(ctx, x - 38 + i * 13, y - 48, 13, 14, i % 2 === 0 ? '#a83632' : '#efe3c8');
      pxRect(ctx, x - 38 + i * 13, y - 34, 13, 3, i % 2 === 0 ? '#73211e' : '#c7b899');
    }
    // Potion jars, spirit stones & silks on counter
    pxRect(ctx, x - 22, y - 18, 8, 7, '#56e3c2');
    pxRect(ctx, x - 8, y - 18, 8, 7, '#f6c445');
    pxRect(ctx, x + 6, y - 18, 8, 7, '#ff86b8');
    pxRect(ctx, x + 18, y - 17, 9, 6, '#8ee8ff');
  } else if (d.type === 'sword_relic') {
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    pxRect(ctx, x - 12, y - 4, 24, 8, '#384247');
    pxRect(ctx, x - 5, y - 40, 10, 38, '#1e282e');
    pxRect(ctx, x - 3, y - 38, 6, 36, '#9cb4bf');
    pxRect(ctx, x - 2, y - 36, 3, 34, '#e6f4fa');
    pxRect(ctx, x - 13, y - 38, 26, 5, '#d4af52');
    pxRect(ctx, x - 3, y - 50, 6, 12, '#4d3a27');
  } else if (d.type === 'golden_pillar') {
    pxRect(ctx, x - 11, y - 6, 22, 10, '#6e5826');
    pxRect(ctx, x - 7, y - 44, 14, 40, '#bfa14a');
    pxRect(ctx, x - 3, y - 40, 6, 34, '#ffe894');
    pxRect(ctx, x - 9, y - 48, 18, 5, '#ffd970');
  } else if (d.type === 'dao_monolith') {
    const floatY = Math.sin(state.gameTime * 2.4 + (d.phase || 0)) * 4;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    pxRect(ctx, x - 8, y - 46 + floatY, 16, 38, '#182230');
    pxRect(ctx, x - 6, y - 44 + floatY, 12, 34, '#3a5472');
    pxRect(ctx, x - 2, y - 36 + floatY, 4, 20, '#aefcf0');
    pxRect(ctx, x - 3, y - 28 + floatY, 6, 4, '#ffffff');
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
  const pulse = 0.5 + 0.5 * Math.sin(state.gameTime * 3.8 + x);
  if (b.type === 'alchemy') {
    // Warm amber firelight halo on ground around the Bronze Alchemy Cauldron
    const fg = ctx.createRadialGradient(x, y - 16, 4, x, y - 16, 48 + pulse * 8);
    fg.addColorStop(0, 'rgba(255, 162, 72, 0.34)');
    fg.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(x, y - 16, 48 + pulse * 8, 0, Math.PI * 2); ctx.fill();
    const spr = getBuildingSprite('alchemy', '#d4a34c');
    ctx.drawImage(spr, Math.round(x - spr.width / 2), Math.round(y - spr.height * 0.86));
    // Rising emerald elixir vapor wisps
    const rise = (state.gameTime * 22) % 18;
    ctx.fillStyle = `rgba(130, 245, 200, ${(0.65 * (1 - rise / 18)).toFixed(2)})`;
    ctx.fillRect(Math.round(x - 3 + Math.sin(state.gameTime * 4) * 2), Math.round(y - 46 - rise), 4, 4);
    ctx.fillRect(Math.round(x + 4 - Math.sin(state.gameTime * 3.5) * 2), Math.round(y - 40 - ((rise + 9) % 18)), 3, 3);
  } else if (b.type === 'tech') {
    // Ornate 2-tier Xianxia Scroll Pavilion Pagoda
    const spr = getBuildingSprite('pagoda', '#6d4c9c');
    const dw = Math.round(spr.width * 0.84);
    const dh = Math.round(spr.height * 0.84);
    ctx.drawImage(spr, Math.round(x - dw / 2), Math.round(y - dh * 0.86), dw, dh);
  } else {
    // Ornate Curved-Roof Wooden Clan Notice Archway
    const spr = getBuildingSprite('board', '#2f7a64');
    ctx.drawImage(spr, Math.round(x - spr.width / 2), Math.round(y - spr.height * 0.86));
  }
  const cb = meta.clanBuildings || { alchemy: 1, tech: 1, defense: 1 };
  const lv = b.type === 'alchemy' ? (cb.alchemy || 1) : b.type === 'tech' ? (cb.tech || 1) : (cb.defense || 1);
  if (Math.hypot(state.player.x - x, state.player.y - y) < 250) {
    drawLevelBadge(ctx, x, y - (b.type === 'tech' ? 92 : 66), `${b.name} Sv.${lv}`, b.color || '#56e3c2');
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

// ==================== REAL PIXEL-ART LIVING VILLAGE ECONOMY (TARLA, ÇİFTLİK, MADEN, GİYSİ) ====================
function drawPixelAnimal(ctx, ax, ay, animal) {
  const x = Math.round(ax);
  const y = Math.round(ay);
  const dir = animal.facing || 1;
  const bob = Math.sin(animal.t * 3.5) > 0 ? 1 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(x - 5, y + 3, 10, 3);
  if (animal.kind === 'sheep') {
    pxRect(ctx, x - 5, y - 4 - bob, 10, 7, '#f2efe6');
    pxRect(ctx, x - 4, y - 6 - bob, 8, 3, '#ffffff');
    pxRect(ctx, x + (dir > 0 ? 4 : -7), y - 4 - bob, 3, 4, '#2c2724');
    pxRect(ctx, x - 4, y + 2, 2, 3, '#3b332e');
    pxRect(ctx, x + 2, y + 2, 2, 3, '#3b332e');
  } else if (animal.kind === 'cow' || animal.kind === 'yak') {
    const body = animal.kind === 'yak' ? '#4a3a2f' : '#b87a4b';
    pxRect(ctx, x - 7, y - 6 - bob, 14, 9, body);
    pxRect(ctx, x - 2, y - 5 - bob, 5, 4, animal.kind === 'yak' ? '#33261e' : '#f4eee2');
    pxRect(ctx, x + (dir > 0 ? 6 : -10), y - 6 - bob, 4, 5, body);
    pxRect(ctx, x + (dir > 0 ? 7 : -9), y - 8 - bob, 2, 2, '#e6dcc5');
    pxRect(ctx, x - 5, y + 3, 2, 4, '#36261b');
    pxRect(ctx, x + 3, y + 3, 2, 4, '#36261b');
  } else if (animal.kind === 'goat') {
    pxRect(ctx, x - 5, y - 4 - bob, 10, 6, '#d9cbb3');
    pxRect(ctx, x + (dir > 0 ? 4 : -7), y - 6 - bob, 3, 4, '#c4b397');
    pxRect(ctx, x - 4, y + 2, 2, 3, '#524536');
    pxRect(ctx, x + 2, y + 2, 2, 3, '#524536');
  } else {
    // Spirit Fowl / Chicken
    pxRect(ctx, x - 3, y - 2 - bob, 6, 4, '#fff8e8');
    pxRect(ctx, x + (dir > 0 ? 2 : -4), y - 4 - bob, 2, 2, '#ff4d4d');
    pxRect(ctx, x - 1, y + 2, 2, 2, '#e6a832');
  }
}

function drawVillageWorksGround(ctx, cx, cy, cullDist, zoom) {
  if (zoom < 0.32) return;
  const t = state.gameTime;
  for (const w of state.villageWorks || []) {
    if (Math.abs(w.x - cx) > cullDist || Math.abs(w.y - cy) > cullDist) continue;
    const x = Math.round(w.x);
    const y = Math.round(w.y);
    const hw = Math.round(w.w / 2);
    const hh = Math.round(w.h / 2);

    if (w.type === 'farm') {
      // Plowed soil rows + visibly growing wheat / spirit rice crops!
      pxRect(ctx, x - hw - 2, y - hh - 2, w.w + 4, w.h + 4, '#3a2918');
      pxRect(ctx, x - hw, y - hh, w.w, w.h, '#523b24');
      const prog = Math.max(0, Math.min(1, w.progress || 0));
      const cropCol = prog > 0.72 ? '#f0ca54' : prog > 0.34 ? '#6ed465' : '#4a9e52';
      const tipCol = prog > 0.72 ? '#fff0a6' : '#a8f08a';
      const stalkH = Math.max(3, Math.round(3 + prog * 7));
      for (let row = 0; row < 4; row++) {
        const ry = y - hh + 6 + row * 10;
        pxRect(ctx, x - hw + 3, ry + 2, w.w - 6, 3, '#3d2a19');
        for (let col = 0; col < 7; col++) {
          const rx = x - hw + 7 + col * 10;
          const sway = prog > 0.5 ? Math.round(Math.sin(t * 2.5 + col + row) * 1.2) : 0;
          pxRect(ctx, rx + sway, ry - stalkH + 3, 4, stalkH, cropCol);
          if (prog > 0.45) pxRect(ctx, rx + sway, ry - stalkH + 1, 4, 2, tipCol);
        }
      }
      // Wooden harvest crate beside field
      pxRect(ctx, x + hw + 2, y + hh - 11, 10, 10, '#78502a');
      pxRect(ctx, x + hw + 4, y + hh - 9, 6, 5, '#e8c456');
    } else if (w.type === 'pen') {
      // Wooden Fenced Livestock Pasture + Animated Grazing Animals!
      pxRect(ctx, x - hw, y - hh, w.w, w.h, '#3d6134');
      pxRect(ctx, x - hw + 6, y - hh + 5, w.w - 12, w.h - 10, '#49733c');
      // Hay bale & water trough
      pxRect(ctx, x - hw + 5, y - hh + 4, 12, 6, '#d9b54c');
      pxRect(ctx, x + hw - 17, y - hh + 4, 12, 5, '#4b3622');
      pxRect(ctx, x + hw - 15, y - hh + 5, 8, 3, '#5cc8ff');
      // Back & side wooden fence rails
      pxRect(ctx, x - hw, y - hh, w.w, 3, '#7d542d');
      pxRect(ctx, x - hw, y - hh, 3, w.h, '#6b4522');
      pxRect(ctx, x + hw - 3, y - hh, 3, w.h, '#6b4522');
      // Draw animated pixel-art sheep / cows / goats / fowl inside fence
      for (const a of w.animals || []) {
        drawPixelAnimal(ctx, x + a.ox, y + a.oy, a);
      }
      // Front fence rail & posts
      pxRect(ctx, x - hw, y + hh - 3, w.w, 3, '#7d542d');
      for (let fp = -hw; fp <= hw; fp += 18) {
        pxRect(ctx, x + fp - 1, y - hh - 3, 3, 6, '#59391c');
        pxRect(ctx, x + fp - 1, y + hh - 5, 3, 7, '#59391c');
      }
    } else if (w.type === 'mine') {
      // Timber Mine Shaft Entrance + Iron Rail Tracks + Glowing Spirit Ore Cart!
      pxRect(ctx, x - 26, y - 20, 52, 26, '#485661');
      pxRect(ctx, x - 22, y - 26, 44, 12, '#5c6d7a');
      pxRect(ctx, x - 14, y - 16, 28, 22, '#141a20');
      // Timber entrance beams
      pxRect(ctx, x - 16, y - 18, 4, 24, '#704926');
      pxRect(ctx, x + 12, y - 18, 4, 24, '#704926');
      pxRect(ctx, x - 18, y - 20, 36, 4, '#8a5c32');
      // Iron rail tracks
      pxRect(ctx, x - 7, y + 4, 2, 16, '#8fa3b0');
      pxRect(ctx, x + 5, y + 4, 2, 16, '#8fa3b0');
      for (let tie = 0; tie < 4; tie++) pxRect(ctx, x - 9, y + 6 + tie * 4, 18, 2, '#5c3c20');
      // Ore cart loaded with spirit crystals
      const cartY = y + 8 + Math.round(Math.sin(t * 1.4 + x) * 2);
      pxRect(ctx, x - 9, cartY - 5, 18, 9, '#5e4328');
      pxRect(ctx, x - 7, cartY - 8, 5, 4, '#56e3c2');
      pxRect(ctx, x - 1, cartY - 9, 5, 5, '#ffe27a');
      pxRect(ctx, x + 4, cartY - 7, 4, 3, '#7ef9ff');
    } else if (w.type === 'tailor') {
      // Weaving Loom + Dye Vat + Clothesline Rack of Swaying Cultivator Robes!
      pxRect(ctx, x - 28, y - 16, 56, 34, '#5c442c');
      pxRect(ctx, x - 25, y - 13, 50, 28, '#73573a');
      // Wooden weaving loom (left)
      pxRect(ctx, x - 22, y - 12, 3, 18, '#4a321d');
      pxRect(ctx, x - 8, y - 12, 3, 18, '#4a321d');
      pxRect(ctx, x - 22, y - 12, 17, 3, '#91683f');
      pxRect(ctx, x - 19, y - 8, 11, 10, '#f08fb4');
      pxRect(ctx, x - 19, y - 4, 11, 3, '#ffe27a');
      // Hanging dyed robes on rack (right)
      pxRect(ctx, x - 1, y - 14, 24, 2, '#4a321d');
      const cols = w.robeColors || ['#56e3c2', '#e05668', '#f6c445'];
      for (let r = 0; r < 3; r++) {
        const sw = Math.round(Math.sin(t * 2.2 + r * 1.4) * 1.2);
        pxRect(ctx, x + 1 + r * 8 + sw, y - 12, 6, 12, cols[r % cols.length]);
        pxRect(ctx, x + 2 + r * 8 + sw, y - 12, 4, 2, '#ffffff');
      }
      // Dye vat
      pxRect(ctx, x - 20, y + 6, 10, 7, '#2d3944');
      pxRect(ctx, x - 18, y + 7, 6, 4, '#7ef9ff');
    } else if (w.type === 'smithy') {
      // Stone Forge Hearth + Glowing Fire + Iron Anvil!
      pxRect(ctx, x - 24, y - 14, 48, 30, '#444b52');
      pxRect(ctx, x - 20, y - 18, 22, 18, '#2d3338');
      const flick = Math.sin(t * 14 + x) > 0 ? '#ffe27a' : '#ff6b35';
      pxRect(ctx, x - 15, y - 12, 12, 8, '#ff5e2b');
      pxRect(ctx, x - 13, y - 10, 8, 5, flick);
      // Iron anvil (right)
      pxRect(ctx, x + 6, y - 6, 14, 6, '#1f262c');
      pxRect(ctx, x + 9, y, 8, 7, '#343e47');
      pxRect(ctx, x + 8, y - 8, 10, 2, '#ff9f43');
    }

    if (Math.hypot(state.player.x - x, state.player.y - y) < 320) {
      const pct = Math.round((w.progress || 0) * 100);
      drawLevelBadge(ctx, x, y - hh - 8, `${w.ico} ${w.label} · %${pct}${w.paused ? ' (Durdu)' : ''}`, w.paused ? '#ff857a' : '#e6f5dc');
    }
  }
}

// ==================== REAL PIXEL-ART XIANXIA FORMATIONS (SHIELDS, PILLARS, RUNES) ====================
function drawFormationsGround(ctx, cx, cy, cullDist, zoom) {
  const t = state.gameTime;
  for (const fm of state.formations || []) {
    if (!fm.enabled || fm.type === 'shield_dome') continue;
    if (zoom < 0.25) continue;
    if (Math.abs(fm.x - cx) > cullDist + fm.radius || Math.abs(fm.y - cy) > cullDist + fm.radius) continue;

    ctx.save();
    ctx.translate(fm.x, fm.y);
    const pulse = 0.65 + 0.35 * Math.sin(t * 2.8 + fm.pulse);
    const r = fm.radius;
    const ry = r * 0.72;

    // Ground Runic Formation Perimeter Ring
    ctx.strokeStyle = fm.color;
    ctx.globalAlpha = 0.32 + 0.16 * pulse;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.18 + 0.1 * pulse;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.88, ry * 0.88, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating Xianxia Rune Nodes on the Perimeter
    const nodeCount = fm.type === 'lightning_array' ? 4 : fm.type === 'healing_array' ? 6 : 8;
    const rot = fm.type === 'lightning_array' ? 0.35 : t * (fm.type === 'flame_ring' ? 0.32 : -0.22);
    for (let i = 0; i < nodeCount; i++) {
      const a = (i / nodeCount) * Math.PI * 2 + rot;
      const nx = Math.cos(a) * r;
      const ny = Math.sin(a) * ry;
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = fm.accent || fm.color;
      ctx.fillRect(Math.round(nx - 3), Math.round(ny - 3), 6, 6);
      if (fm.type === 'flame_ring') {
        ctx.fillStyle = '#ff5e2b';
        ctx.fillRect(Math.round(nx - 2), Math.round(ny - 7 - (Math.sin(t * 10 + i) > 0 ? 2 : 0)), 4, 5);
      } else if (fm.type === 'frost_ward') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(nx - 1), Math.round(ny - 6), 2, 12);
      }
    }
    ctx.restore();
  }
}

function drawFormationPillar(ctx, px, py, fm, idx) {
  const x = Math.round(px);
  const y = Math.round(py);
  const pulse = 0.6 + 0.4 * Math.sin(state.gameTime * 5 + idx * 1.4);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(x, y + 6, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Carved Runic Stone Pillar
  pxRect(ctx, x - 8, y - 4, 16, 10, '#32404a');
  pxRect(ctx, x - 6, y - 30, 12, 28, '#465a66');
  pxRect(ctx, x - 4, y - 26, 8, 22, '#5c7585');
  // Glowing vertical rune inlay
  pxRect(ctx, x - 1, y - 24, 2, 18, fm.color);
  // Floating energy crystal orb above pillar
  const orbY = y - 36 - Math.round(Math.sin(state.gameTime * 4 + idx) * 2.5);
  ctx.save();
  ctx.globalAlpha = 0.45 * pulse;
  ctx.fillStyle = fm.color;
  ctx.beginPath(); ctx.arc(x, orbY, 9, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  pxRect(ctx, x - 3, orbY - 3, 6, 6, '#ffffff');
  pxRect(ctx, x - 2, orbY - 2, 4, 4, fm.accent || fm.color);
  ctx.restore();
}

function drawFormationsOverlay(ctx, cx, cy, cullDist, zoom) {
  const t = state.gameTime;
  for (const fm of state.formations || []) {
    if (!fm.enabled || fm.type !== 'shield_dome') continue;
    const isRecharging = (fm.rechargeT || 0) > 0;
    if (zoom < 0.25) {
      // Subtle translucent protective dome halo around protected settlements on Tam Harita
      if (isRecharging) continue;
      ctx.save();
      ctx.strokeStyle = fm.color || '#56e3c2';
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 1.6 / zoom;
      ctx.beginPath();
      ctx.arc(fm.x, fm.y, Math.max(fm.radius, 18 / zoom), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    if (Math.abs(fm.x - cx) > cullDist + fm.radius || Math.abs(fm.y - cy) > cullDist + fm.radius) continue;

    ctx.save();
    ctx.translate(fm.x, fm.y);
    const r = fm.radius;
    const ry = r * 0.74;
    const pulse = 0.7 + 0.3 * Math.sin(t * 2.6 + fm.pulse);

    if (isRecharging) {
      ctx.strokeStyle = 'rgba(255, 190, 92, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.ellipse(0, 0, r, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      drawLevelBadge(ctx, 0, -ry - 8, `🛡️ Kalkan Şarj Oluyor (${Math.ceil(fm.rechargeT)}s)`, '#ffd166');
      ctx.restore();
      continue;
    }

    // Translucent Glowing Xianxia Energy Shield Dome (rim highlight, crystal-clear center so gameplay stays crisp!)
    const gr = ctx.createRadialGradient(0, 0, r * 0.62, 0, 0, r);
    gr.addColorStop(0, 'rgba(86, 227, 194, 0)');
    gr.addColorStop(0.78, 'rgba(86, 227, 194, 0.05)');
    gr.addColorStop(1, `rgba(86, 227, 194, ${(0.20 + 0.08 * pulse).toFixed(3)})`);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer barrier double ring + hex rune seals
    ctx.strokeStyle = fm.color;
    ctx.globalAlpha = 0.58 + 0.22 * pulse;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.28 * pulse;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, r - 4, ry - 3, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 8 rotating jade seal anchors along dome rim
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.14;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * ry;
      pxRect(ctx, sx - 3, sy - 3, 6, 6, fm.accent || '#9ef9e4');
    }

    // Show crisp shield integrity bar if damaged or if player is close to the rim
    if (fm.maxShieldHp > 0 && (fm.shieldHp < fm.maxShieldHp * 0.99 || fm.portable)) {
      const pct = Math.max(0, Math.min(1, fm.shieldHp / fm.maxShieldHp));
      pxRect(ctx, -34, -ry - 12, 68, 6, 'rgba(0,0,0,0.75)');
      pxRect(ctx, -33, -ry - 11, Math.round(66 * pct), 4, pct > 0.35 ? fm.color : '#ff6b6b');
    }
    ctx.restore();
  }
}

// ==================== REAL PIXEL-ART SPIRIT RELAY TOWERS (RUHSAL İLETİŞİM KULELERİ) ====================
function drawCommTower(ctx, tw, zoom) {
  const online = tw.status === 'online';
  const col = online ? (tw.color || '#56e3c2') : '#ff5e57';
  const t = state.gameTime;
  const ms = zoom < 0.25 ? (0.55 / zoom) : 1;

  // On zoomed-out Tam Harita: draw regional signal coverage or RED BLACKOUT zone!
  if (zoom < 0.25) {
    ctx.save();
    if (online) {
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1.6 / zoom;
      ctx.setLineDash([12 / zoom, 8 / zoom]);
      ctx.beginPath(); ctx.arc(tw.x, tw.y, tw.range, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = 'rgba(255, 65, 75, 0.08)';
      ctx.beginPath(); ctx.arc(tw.x, tw.y, tw.range, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 90, 90, 0.65)';
      ctx.lineWidth = 2.0 / zoom;
      ctx.setLineDash([10 / zoom, 7 / zoom]);
      ctx.beginPath(); ctx.arc(tw.x, tw.y, tw.range, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(tw.x, tw.y);
  ctx.scale(ms, ms);
  // Shadow & stone platform
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 12, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
  pxRect(ctx, -18, -2, 36, 14, '#2c3a44');
  pxRect(ctx, -14, -6, 28, 10, '#445866');

  if (online) {
    // Tall Tiered Jade-Gold Xianxia Relay Spire + Floating Signal Crystal + Expanding Wave Rings!
    pxRect(ctx, -10, -28, 20, 24, '#244a46');
    pxRect(ctx, -13, -18, 26, 4, '#f6c445');
    pxRect(ctx, -7, -46, 14, 20, '#326b62');
    pxRect(ctx, -11, -34, 22, 4, '#f6c445');
    pxRect(ctx, -4, -58, 8, 14, '#4ea394');
    // Vertical energy conduit
    pxRect(ctx, -1, -54, 2, 48, col);
    // Floating rotating jade crystal summit
    const fy = -68 - Math.round(Math.sin(t * 4 + tw.x) * 3);
    pxRect(ctx, -4, fy - 4, 8, 8, col);
    pxRect(ctx, -2, fy - 6, 4, 12, '#ffffff');
    // Expanding translucent spiritual radio waves
    const waveR = 14 + ((((t * 28 + Math.abs(tw.x) * 0.1) % 34) + 34) % 34);
    const waveA = Math.max(0, 1 - (waveR - 14) / 34) * 0.65;
    ctx.strokeStyle = col;
    ctx.globalAlpha = waveA;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, fy, waveR, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    // Destroyed / Cracked Dark Spire + Flickering Red Fault Spark + Smoke Puffs!
    pxRect(ctx, -10, -22, 20, 18, '#2b2d33');
    pxRect(ctx, -7, -30, 12, 10, '#383a42');
    // Broken fallen upper crystal segment
    ctx.save();
    ctx.translate(10, 4);
    ctx.rotate(0.65);
    pxRect(ctx, -6, -4, 14, 7, '#30343c');
    ctx.restore();
    // Rising dark smoke puffs
    const sy = -36 - ((t * 18) % 24);
    ctx.fillStyle = 'rgba(70, 72, 82, 0.62)';
    ctx.beginPath(); ctx.arc(-2 + Math.sin(t * 3) * 4, sy, 7, 0, Math.PI * 2); ctx.fill();
    if (Math.sin(t * 9) > 0) pxRect(ctx, -2, -31, 4, 4, '#ff4757');
  }
  ctx.restore();

  if (zoom < 0.25) {
    ctx.save();
    ctx.font = `bold ${Math.round(8.8 / zoom)}px "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = online ? col : '#ff6b6b';
    ctx.fillText(online ? `Kule: ${tw.regionName.split(' ')[0]}` : `SİNYAL KOPUK!`, tw.x, tw.y - 42 / zoom);
    ctx.restore();
  } else if (Math.hypot(state.player.x - tw.x, state.player.y - tw.y) < 420) {
    drawLevelBadge(
      ctx,
      Math.round(tw.x),
      Math.round(tw.y - 80),
      online ? `📡 ${tw.name} · Çevrimiçi` : `⚠️ ${tw.name} · YIKILDI (Onar!)`,
      online ? col : '#ff6b6b'
    );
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

  // Ground-level Living Village Economy plots (Tarla, Hayvan Çiftliği, Maden, Dokuma, Demirci) & Formation Runes!
  drawVillageWorksGround(ctx, cx, cy, cullDist, zoom);
  drawFormationsGround(ctx, cx, cy, cullDist, zoom);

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
  // Y-sorted Carved Lightning Pillars for every active Lightning Pillar Formation!
  if (zoom >= 0.25) {
    for (const fm of state.formations || []) {
      if (!fm.enabled || fm.type !== 'lightning_array') continue;
      if (Math.abs(fm.x - cx) > cullDist + fm.radius || Math.abs(fm.y - cy) > cullDist + fm.radius) continue;
      const pCount = fm.level >= 3 ? 6 : 4;
      for (let i = 0; i < pCount; i++) {
        const a = (i / pCount) * Math.PI * 2 + 0.35;
        const px = fm.x + Math.cos(a) * fm.radius;
        const py = fm.y + Math.sin(a) * (fm.radius * 0.72);
        drawList.push({ y: py, fn: () => drawFormationPillar(ctx, px, py, fm, i) });
      }
    }
    for (const tw of state.commTowers || []) {
      if (Math.abs(tw.x - cx) < cullDist + 90 && Math.abs(tw.y - cy) < cullDist + 90) {
        drawList.push({ y: tw.y, fn: () => drawCommTower(ctx, tw, zoom) });
      }
    }
  }
  for (const b of state.buildings || []) {
    if (Math.abs(b.x - cx) < cullDist && Math.abs(b.y - cy) < cullDist) drawList.push({ y: b.y, fn: () => drawBuilding(ctx, b) });
  }
  for (const ru of state.ruins || []) {
    if (Math.abs(ru.x - cx) < cullDist && Math.abs(ru.y - cy) < cullDist) drawList.push({ y: ru.y, fn: () => drawRuin(ctx, ru) });
  }
  // Real living 64x64 pixel-art roaming squads & trade wagons on the playable map (NO circle/flag icons!)
  if (zoom >= 0.25) {
    for (const pt of state.parties || []) {
      if (pt.hp <= 0 || Math.abs(pt.x - cx) > cullDist || Math.abs(pt.y - cy) > cullDist) continue;
      const pCol = pt.color || '#ffe27a';
      const dx = (pt.tx != null ? pt.tx : pt.x + 1) - pt.x;
      const dy = (pt.ty != null ? pt.ty : pt.y) - pt.y;
      const ang = Math.atan2(dy, dx);
      const facing = dx >= 0 ? 1 : -1;
      const backX = -Math.cos(ang);
      const backY = -Math.sin(ang);
      const perpX = -backY;
      const perpY = backX;
      const partyRealm = pt.kind === 'border_patrol' ? 2 : pt.kind === 'expedition' ? 1 : pt.kind === 'bandit' ? 1 : 0;

      if (pt.kind === 'caravan') {
        // Real Covered Trade Wagon + Pack Beast + 2 Walking Escort Guards!
        drawList.push({
          y: pt.y,
          fn: () => {
            const wx = Math.round(pt.x);
            const wy = Math.round(pt.y + Math.sin(state.gameTime * 7 + pt.x * 0.05) * 1.4);
            ctx.fillStyle = 'rgba(0,0,0,0.38)';
            ctx.beginPath(); ctx.ellipse(wx, pt.y + 12, 28, 9, 0, 0, Math.PI * 2); ctx.fill();
            // Wooden wagon body & silk canopy
            pxRect(ctx, wx - 22, wy - 10, 44, 16, '#6e4522');
            pxRect(ctx, wx - 20, wy - 22, 40, 14, '#a83c3c');
            pxRect(ctx, wx - 22, wy - 24, 44, 4, '#f6c445');
            pxRect(ctx, wx - 16, wy + 4, 8, 8, '#241b13');
            pxRect(ctx, wx + 8, wy + 4, 8, 8, '#241b13');
            pxRect(ctx, wx - 14, wy + 6, 4, 4, '#7a5c3c');
            pxRect(ctx, wx + 10, wy + 6, 4, 4, '#7a5c3c');
            pxRect(ctx, wx - 4, wy - 16, 8, 6, '#ffe894');
            // Pack beast pulling in front
            const bx = wx + facing * 30;
            const by = wy + 1;
            pxRect(ctx, bx - 8, by - 6, 16, 11, '#b58d58');
            pxRect(ctx, bx + facing * 6 - 3, by - 11, 7, 7, '#cfa872');
            pxRect(ctx, bx - 6, by + 5, 3, 5, '#6e502d');
            pxRect(ctx, bx + 3, by + 5, 3, 5, '#6e502d');
            drawLevelBadge(ctx, wx, wy - 32, pt.name, '#ffe27a');
          }
        });
        for (const side of [-1, 1]) {
          const gx = pt.x + backX * 26 + perpX * side * 20;
          const gy = pt.y + backY * 26 + perpY * side * 16;
          drawList.push({
            y: gy,
            fn: () => drawCultivatorSprite(ctx, gx, gy, {
              realm: 1, facing, robe: '#8c6a38', trim: '#ffe27a', blade: '#d9ecff', aura: '#ffe27a',
              step: state.gameTime * 7 + side * 2, meditating: false, atkAnim: 0, hurt: 0, isPlayer: false, showBadge: false
            })
          });
        }
      } else {
        // Real 64x64 Animated Marching Warrior / Hunter / Bandit / Patrol / Refugee Squad!
        const visCount = Math.max(2, Math.min(4, pt.members || 3));
        const offsets = [
          [0, 0],
          [backX * 26 + perpX * 18, backY * 26 + perpY * 14],
          [backX * 26 - perpX * 18, backY * 26 - perpY * 14],
          [backX * 48, backY * 48]
        ];
        for (let i = 0; i < visCount; i++) {
          const mx = pt.x + offsets[i][0];
          const my = pt.y + offsets[i][1];
          const isLeader = i === 0;
          drawList.push({
            y: my,
            fn: () => {
              drawCultivatorSprite(ctx, mx, my, {
                realm: isLeader ? partyRealm + 1 : partyRealm,
                facing,
                robe: pCol,
                trim: isLeader ? '#ffe27a' : '#e6f2ec',
                blade: pt.kind === 'bandit' ? '#ff6b6b' : '#bfefff',
                aura: pCol,
                step: state.gameTime * 7.5 + i * 1.7 + pt.x * 0.02,
                meditating: false,
                atkAnim: 0,
                hurt: 0,
                isPlayer: false,
                showBadge: false
              });
              if (isLeader) {
                drawLevelBadge(ctx, mx, my - 46, `${pt.name} (${pt.members})`, pCol);
              }
            }
          });
        }
      }
    }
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
    if (!Array.isArray(l.pts) || !l.pts.length) continue;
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
    // Real pixel-art ground item (Spirit Sword, Herb Cluster, Alchemy Bottle, or Faceted Spirit Stone — NO emoji circle!)
    const lx = Math.round(drop.x);
    const ly = Math.round(drop.y - 6 - bob);
    if (drop.kind === 'weapon') {
      // Glowing miniature Spirit Blade tilted on ground
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(-0.6);
      pxRect(ctx, -10, -2, 16, 4, '#d9f2ff');
      pxRect(ctx, -8, -1, 13, 2, col);
      pxRect(ctx, -12, -5, 3, 10, '#f6c445');
      pxRect(ctx, -16, -2, 4, 4, '#5c3b20');
      ctx.restore();
    } else if (drop.kind === 'herb') {
      // Lush jade Spirit Herb leaf cluster
      pxRect(ctx, lx - 1, ly - 2, 2, 8, '#2d7a47');
      pxRect(ctx, lx - 6, ly - 5, 5, 4, '#56e38c');
      pxRect(ctx, lx + 1, ly - 6, 5, 4, '#7ef5aa');
      pxRect(ctx, lx - 2, ly - 8, 4, 4, '#b8ffd2');
    } else if (drop.kind === 'pill' || drop.kind === 'elixir' || drop.kind === 'item') {
      // Glowing jade/gold Alchemy Pill gourd bottle
      pxRect(ctx, lx - 5, ly - 3, 10, 8, '#234a45');
      pxRect(ctx, lx - 4, ly - 2, 8, 6, col);
      pxRect(ctx, lx - 2, ly - 7, 4, 4, '#f6c445');
      pxRect(ctx, lx - 2, ly - 1, 2, 2, '#ffffff');
    } else {
      // Faceted glowing Spirit Stone crystal
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 9);
      ctx.lineTo(lx + 6, ly - 1);
      ctx.lineTo(lx, ly + 6);
      ctx.lineTo(lx - 6, ly - 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(lx, ly - 7);
      ctx.lineTo(lx + 3, ly - 2);
      ctx.lineTo(lx, ly + 1);
      ctx.lineTo(lx - 2, ly - 2);
      ctx.closePath();
      ctx.fill();
    }
    if (drop.label && (drop.kind === 'weapon' || Math.hypot(p.x - drop.x, p.y - drop.y) < 130)) {
      ctx.textBaseline = 'alphabetic';
      drawLevelBadge(ctx, drop.x, drop.y - 20 - bob, drop.label, col);
    }
    ctx.restore();
  }

  // Self-Healing Ice Wall Cracks — REAL jagged glacial fissure at ALL zoom levels (NO circle icons!)
  for (const cr of state.iceCracks || []) {
    if (zoom >= 0.25 && (Math.abs(cr.x - state.camera.x) >= 1000 || Math.abs(cr.y - state.camera.y) >= 700)) continue;
    ctx.save();
    const isSiege = cr.kind === 'siege';
    const w = Math.max(4, cr.width || 14);
    const ms = zoom < 0.25 ? (0.52 / zoom) : 1;
    ctx.translate(cr.x, cr.y);
    ctx.scale(ms, ms);
    ctx.rotate(cr.angle + Math.PI / 2);
    // Outer frost/siege halo
    const fg = ctx.createRadialGradient(0, 0, w * 0.2, 0, 0, isSiege ? 62 : 48);
    fg.addColorStop(0, cr.phase === 'healing' ? 'rgba(126, 249, 255, 0.55)' : isSiege ? 'rgba(255, 95, 110, 0.55)' : 'rgba(155, 235, 255, 0.45)');
    fg.addColorStop(1, 'rgba(30, 80, 120, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(0, 0, isSiege ? 62 : 48, 0, Math.PI * 2); ctx.fill();
    // Jagged dark void crevice
    ctx.fillStyle = isSiege ? '#1a0a16' : '#081a28';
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
    ctx.strokeStyle = isSiege ? '#ff7c8a' : '#bfefff';
    ctx.lineWidth = 2.4;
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
    if (zoom < 0.25) {
      ctx.font = `bold ${Math.round(9.5 / zoom)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = cr.phase === 'healing' ? '#56e3c2' : (isSiege ? '#ff9ea8' : '#bfefff');
      ctx.fillText(cr.phase === 'healing' ? 'Duvar Onarılıyor' : (isSiege ? 'Kuşatma Kırığı' : 'Buz Kırığı'), cr.x, cr.y - 20 / zoom);
    } else {
      const statusTxt = cr.phase === 'cracking'
        ? (isSiege ? 'Dış Uzay Işını Duvarı Kırıyor!' : 'Buz Duvarı Çatlıyor…')
        : cr.phase === 'healing'
          ? `Duvar Kendini Onarıyor %${Math.round((cr.healProgress || 0) * 100)}`
          : (isSiege ? 'Kuşatma Kırığı · İstilacılar Sızıyor' : 'Ufak Kırık · Mülteciler Geçiyor');
      drawLevelBadge(ctx, cr.x, cr.y - 34, statusTxt, cr.phase === 'healing' ? '#56e3c2' : (isSiege ? '#ff8b94' : '#9cf5ff'));
    }
    ctx.restore();
  }

  // Visible Outer-Space Star-Ships / Void Galleons — REAL pixel-art ships at ALL zoom levels (NO circle/emoji icons!)
  for (const sh of state.invasionShips || []) {
    if (sh.life <= 0) continue;
    const col = sh.color || '#5ce8ff';
    const bob = Math.sin(state.gameTime * 5 + sh.x * 0.02) * 3;
    ctx.save();
    // Draw glowing Siege Breach Energy Beam from ship outside Ice Wall -> inner breach point during 'siege' phase!
    if (sh.phase === 'siege' && sh.breachX != null && sh.breachY != null && (sh.beamAlpha || 0) > 0.05) {
      const pulse = 0.75 + 0.25 * Math.sin(state.gameTime * 16);
      ctx.save();
      ctx.globalAlpha = Math.min(0.88, (sh.beamAlpha || 0.8) * pulse);
      ctx.strokeStyle = col;
      ctx.lineWidth = zoom < 0.25 ? (6 / zoom) : 20;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sh.x, sh.y - (zoom < 0.25 ? 0 : (sh.z || 60)));
      ctx.lineTo(sh.breachX, sh.breachY);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = zoom < 0.25 ? (2.2 / zoom) : 6;
      ctx.beginPath();
      ctx.moveTo(sh.x, sh.y - (zoom < 0.25 ? 0 : (sh.z || 60)));
      ctx.lineTo(sh.breachX, sh.breachY);
      ctx.stroke();
      ctx.restore();
    }
    if (zoom < 0.25) {
      // Subtle dashed flight trajectory on World Map
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.6 / zoom;
      ctx.setLineDash([8 / zoom, 7 / zoom]);
      ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.targetX, sh.targetY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    const ms = zoom < 0.25 ? (0.48 / zoom) : 1;
    ctx.translate(sh.x, sh.y);
    ctx.scale(ms, ms);
    const zLift = zoom < 0.25 ? 10 : (sh.z || 60);
    const hy = Math.round(-zLift + bob);
    // Ground shadow beneath the flying vessel
    const shScale = Math.max(0.4, 1 - zLift / 360);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 54 * shScale, 16 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deployment energy halo beneath the ship (close-up)
    if (zoom >= 0.25 && sh.beamAlpha > 0.05) {
      const bg = ctx.createLinearGradient(0, hy + 10, 0, 8);
      bg.addColorStop(0, col);
      bg.addColorStop(1, 'rgba(255,255,255,0.12)');
      ctx.globalAlpha = sh.beamAlpha * 0.45;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(-16, hy + 10);
      ctx.lineTo(16, hy + 10);
      ctx.lineTo(42, 8);
      ctx.lineTo(-42, 8);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Real Pixel-Art Flying Vessel
    if (sh.kind === 'star_ark') {
      pxRect(ctx, -52, hy - 8, 104, 14, '#2c3d4c');
      pxRect(ctx, -42, hy - 15, 84, 10, '#4d6a80');
      pxRect(ctx, -26, hy - 23, 52, 10, '#739bb5');
      pxRect(ctx, -14, hy - 28, 28, 6, '#5ce8ff');
      pxRect(ctx, -46, hy - 2, 92, 4, '#5ce8ff');
      const fl = 6 + Math.sin(state.gameTime * 18) * 3;
      pxRect(ctx, -48, hy + 5, 14, fl, '#5ce8ff');
      pxRect(ctx, 34, hy + 5, 14, fl, '#5ce8ff');
      pxRect(ctx, -8, hy + 6, 16, fl + 2, '#d6ffff');
    } else if (sh.kind === 'void_galleon') {
      pxRect(ctx, -46, hy - 6, 92, 16, '#261738');
      pxRect(ctx, -36, hy + 6, 72, 6, '#180d26');
      pxRect(ctx, -38, hy - 2, 76, 3, '#d866ff');
      pxRect(ctx, -2, hy - 44, 4, 40, '#6a4b8c');
      pxRect(ctx, -28, hy - 38, 24, 24, 'rgba(216,102,255,0.78)');
      pxRect(ctx, 4, hy - 38, 24, 24, 'rgba(175,80,255,0.78)');
      pxRect(ctx, -6, hy - 14, 12, 8, '#ff77f0');
    } else {
      pxRect(ctx, -48, hy - 8, 96, 16, '#2e4c61');
      pxRect(ctx, -38, hy - 18, 76, 12, '#5c93b5');
      pxRect(ctx, -22, hy - 28, 12, 14, '#9ef5ff');
      pxRect(ctx, 8, hy - 32, 14, 18, '#7ef9ff');
      pxRect(ctx, -44, hy + 2, 88, 4, '#b8f7ff');
    }
    if (sh.maxHp > 0) {
      const hpRatio = Math.max(0, Math.min(1, (sh.hp || 0) / sh.maxHp));
      pxRect(ctx, -36, hy - 40, 72, 6, 'rgba(0,0,0,0.78)');
      pxRect(ctx, -35, hy - 39, Math.round(70 * hpRatio), 4, sh.hurt > 0 ? '#ffffff' : col);
    }
    ctx.restore();
    if (zoom < 0.25) {
      ctx.save();
      ctx.font = `bold ${Math.round(9.5 / zoom)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillText(sh.name, sh.x + 1 / zoom, sh.y - 26 / zoom + 1 / zoom);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sh.name, sh.x, sh.y - 26 / zoom);
      ctx.restore();
    } else {
      drawLevelBadge(ctx, Math.round(sh.x), Math.round(sh.y - (sh.z || 60) + bob - 48), sh.name, col);
    }
  }

  // Scarce Ancient Ice-Wall Spirit Cannons — REAL pixel-art broken ruins & active rotating cannons at ALL zoom levels!
  for (const c of state.wallCannons || []) {
    if (zoom >= 0.25 && (Math.abs(c.x - state.camera.x) >= 1050 || Math.abs(c.y - state.camera.y) >= 760)) continue;
    const active = c.status === 'active';
    const col = !active ? '#9aa8b2' : (c.level >= 3 ? '#ffe27a' : c.level === 2 ? '#7ef9ff' : '#56e3c2');
    const ms = zoom < 0.25 ? (0.48 / zoom) : 1;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(ms, ms);
    // Ground shadow & octagonal carved stone bastion pedestal
    ctx.fillStyle = 'rgba(6, 14, 22, 0.45)';
    ctx.beginPath(); ctx.ellipse(0, 14, 34, 15, 0, 0, Math.PI * 2); ctx.fill();

    pxRect(ctx, -26, -12, 52, 26, '#2b3944');
    pxRect(ctx, -22, -16, 44, 24, active ? '#4a6273' : '#3d4852');
    pxRect(ctx, -18, -12, 36, 16, active ? '#638094' : '#4b555e');

    if (!active) {
      // BROKEN / SHATTERED ANCIENT CANNON RUIN: cracked pedestal + split fallen barrel + dim flickering rune spark
      pxRect(ctx, -14, -6, 3, 14, '#1b2329');
      pxRect(ctx, 6, -10, 2, 12, '#1b2329');
      ctx.save();
      ctx.translate(-8, -4);
      ctx.rotate(-0.42);
      pxRect(ctx, -14, -5, 22, 10, '#364d4b');
      pxRect(ctx, -12, -3, 18, 4, '#5a7874');
      ctx.restore();
      ctx.save();
      ctx.translate(12, 4);
      ctx.rotate(0.55);
      pxRect(ctx, -10, -4, 18, 8, '#2d403f');
      pxRect(ctx, -8, -2, 14, 3, '#4c6664');
      ctx.restore();
      pxRect(ctx, -20, 5, 16, 5, '#d6f1ff');
      pxRect(ctx, 6, 7, 14, 4, '#c4e8fb');
      if (Math.sin(state.gameTime * 7 + c.x) > 0.35) {
        pxRect(ctx, -2, -8, 4, 4, '#7ef9ff');
      }
    } else {
      // ACTIVE / REPAIRED ANCIENT SPIRIT CANNON: glowing rune circle + rotating jade-gold cannon barrel + recoil!
      const pulse = 0.72 + 0.28 * Math.sin(state.gameTime * 5 + c.x);
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.55 * pulse;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -2, 24, 14, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(0, -6);
      ctx.rotate(c.aimAngle || 0);
      const rec = (c.recoil || 0) * 8;
      pxRect(ctx, -14 - rec * 0.4, -10, 22, 20, '#274742');
      pxRect(ctx, -11 - rec * 0.4, -8, 16, 16, '#3d7066');
      pxRect(ctx, -6 - rec * 0.4, -5, 8, 10, '#f6c445');
      pxRect(ctx, 4 - rec, -7, 30, 14, '#1f3636');
      pxRect(ctx, 5 - rec, -5, 28, 10, '#468a7d');
      pxRect(ctx, 8 - rec, -2, 24, 4, col);
      pxRect(ctx, 12 - rec, -7, 3, 14, '#f6c445');
      pxRect(ctx, 24 - rec, -7, 3, 14, '#f6c445');
      if (c.muzzleFlash > 0) {
        const mf = c.muzzleFlash / 0.28;
        ctx.fillStyle = col;
        ctx.globalAlpha = mf * 0.85;
        ctx.beginPath(); ctx.arc(36 - rec, 0, 16 * mf, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(36 - rec, 0, 8 * mf, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    ctx.restore();
    if (zoom < 0.25) {
      ctx.save();
      ctx.font = `bold ${Math.round(8.8 / zoom)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = active ? col : '#cfd8df';
      ctx.fillText(active ? `Antik Top Sv.${c.level}` : 'Kırık Top', c.x, c.y - 14 / zoom);
      ctx.restore();
    } else {
      drawLevelBadge(ctx, Math.round(c.x), Math.round(c.y - 28), active ? `${c.name} · Sv.${c.level}` : `${c.name} (Kırık · Tamir Et)`, active ? col : '#ffd580');
    }
  }

  // Blazing Ancient Spirit Cannon Plasma Bolts (visible BOTH close-up AND flying across the Ice Wall on World Map!)
  for (const s of state.cannonShots || []) {
    ctx.save();
    const ang = Math.atan2(s.vy || 0, s.vx || 1);
    if (zoom < 0.25) {
      const sz = 6.5 / zoom;
      ctx.strokeStyle = s.color || '#56e3c2';
      ctx.lineWidth = 3.6 / zoom;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x - Math.cos(ang) * (24 / zoom), s.y - Math.sin(ang) * (24 / zoom));
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(s.x, s.y, sz * 0.65, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.translate(s.x, s.y);
      ctx.rotate(ang);
      const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(0.4, s.color || '#56e3c2');
      gr.addColorStop(1, 'rgba(86, 227, 194, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = s.color || '#56e3c2';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(6, 0); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(8, 0); ctx.stroke();
    }
    ctx.restore();
  }

  // Outer-Rim Bases BEYOND Cannon Range — REAL pixel-art HQs, Void Citadels & Campfire Tent Camps at ALL zoom levels!
  for (const b of state.outerBases || []) {
    if (zoom >= 0.25 && (Math.abs(b.x - state.camera.x) >= 1150 || Math.abs(b.y - state.camera.y) >= 820)) continue;
    const col = b.destroyed ? '#5e666e' : (b.color || '#78d6ff');
    const ms = zoom < 0.25 ? (0.48 / zoom) : 1;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(ms, ms);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath(); ctx.ellipse(0, 22, 64, 24, 0, 0, Math.PI * 2); ctx.fill();
    if (b.destroyed) {
      pxRect(ctx, -44, -10, 88, 28, '#282d33');
      pxRect(ctx, -30, -18, 24, 16, '#3a4047');
      pxRect(ctx, 12, -14, 22, 12, '#3a4047');
    } else if (b.kind === 'invader_hq') {
      // Metallic Off-World Star-Fleet Forward HQ Dome + glowing plasma towers
      pxRect(ctx, -52, -16, 104, 34, '#243544');
      pxRect(ctx, -42, -28, 84, 22, '#3b586e');
      pxRect(ctx, -24, -42, 48, 18, '#5882a0');
      pxRect(ctx, -12, -48, 24, 8, col);
      pxRect(ctx, -46, -4, 92, 5, col);
      pxRect(ctx, -56, -32, 10, 44, '#364f63');
      pxRect(ctx, 46, -32, 10, 44, '#364f63');
      pxRect(ctx, -54, -36, 6, 6, col);
      pxRect(ctx, 48, -36, 6, 6, col);
    } else if (b.kind === 'void_citadel') {
      // Obsidian Horned Void Demon Citadel with pulsing dark-purple rift core
      pxRect(ctx, -48, -18, 96, 36, '#1c102b');
      pxRect(ctx, -36, -36, 72, 24, '#311a4a');
      pxRect(ctx, -54, -46, 14, 54, '#2a1640');
      pxRect(ctx, 40, -46, 14, 54, '#2a1640');
      pxRect(ctx, -52, -54, 10, 10, '#d866ff');
      pxRect(ctx, 42, -54, 10, 10, '#d866ff');
      const vg = ctx.createRadialGradient(0, -16, 3, 0, -16, 22);
      vg.addColorStop(0, '#ffffff');
      vg.addColorStop(0.45, '#d866ff');
      vg.addColorStop(1, 'rgba(140,40,255,0)');
      ctx.fillStyle = vg;
      ctx.beginPath(); ctx.arc(0, -16, 22, 0, Math.PI * 2); ctx.fill();
    } else {
      // Outer-Rim Refugee Tent Camp with warm glowing campfire!
      const tents = [{ ox: -32, oy: -4, c: '#7fa8ba' }, { ox: 26, oy: -6, c: '#a8967c' }, { ox: -4, oy: -22, c: '#6e94a8' }];
      for (const t of tents) {
        ctx.fillStyle = t.c;
        ctx.beginPath();
        ctx.moveTo(t.ox, t.oy - 22);
        ctx.lineTo(t.ox - 20, t.oy + 6);
        ctx.lineTo(t.ox + 20, t.oy + 6);
        ctx.closePath();
        ctx.fill();
        pxRect(ctx, t.ox - 4, t.oy - 4, 8, 10, '#1e2730');
      }
      const fl = 14 + Math.sin(state.gameTime * 10) * 3;
      const fg = ctx.createRadialGradient(0, 6, 2, 0, 6, fl);
      fg.addColorStop(0, '#fff2a6');
      fg.addColorStop(0.5, 'rgba(255,148,56,0.75)');
      fg.addColorStop(1, 'rgba(255,100,30,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(0, 6, fl, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    const cleanName = String(b.name || '').replace(/^[^\wÇĞİÖŞÜçğıöşü]+/, '').trim();
    if (zoom < 0.25) {
      ctx.save();
      ctx.font = `bold ${Math.round(9.5 / zoom)}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillText(cleanName, b.x + 1 / zoom, b.y - 28 / zoom + 1 / zoom);
      ctx.fillStyle = b.destroyed ? '#909ba3' : '#ffffff';
      ctx.fillText(cleanName, b.x, b.y - 28 / zoom);
      const sub = b.destroyed
        ? 'Yıkıldı'
        : b.kind === 'refugee_camp'
          ? `${b.survivors || 0} Sığınmacı`
          : `Hazırlık %${Math.round(b.readiness || 0)}`;
      ctx.fillStyle = b.destroyed ? '#888' : col;
      ctx.fillText(sub, b.x, b.y + 20 / zoom);
      ctx.restore();
    } else {
      const sub = b.destroyed
        ? '(Yıkıldı)'
        : b.kind === 'refugee_camp'
          ? `· ${b.survivors || 0} Sığınmacı`
          : `· Hazırlık %${Math.round(b.readiness || 0)}`;
      drawLevelBadge(ctx, Math.round(b.x), Math.round(b.y - 56), `${cleanName} ${sub}`, col);
    }
  }

  // Translucent Xianxia Energy Shield Domes (close-up & subtle Tam Harita protection halos!)
  drawFormationsOverlay(ctx, cx, cy, cullDist, zoom);

  // Zoomed-out Spirit Relay Towers (real pixel-art pagoda spires + online/blackout coverage zones!)
  if (zoom < 0.25) {
    for (const tw of state.commTowers || []) {
      drawCommTower(ctx, tw, zoom);
    }
  }

  // Crisp Contextual NPC Speech Bubbles (only for nearby NPCs actively reacting to world/combat/weather!)
  if (zoom >= 0.45) {
    ctx.save();
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let drawnBubbles = 0;
    for (const e of state.entities || []) {
      if (!e.speech || !(e.speechT > 0) || e.hp <= 0) continue;
      if (drawnBubbles >= 6) break;
      if (Math.abs(e.x - state.camera.x) > 540 || Math.abs(e.y - state.camera.y) > 340) continue;
      drawnBubbles++;
      const alpha = Math.min(1, e.speechT / 0.65);
      const txt = e.speech.length > 48 ? e.speech.slice(0, 47) + '…' : e.speech;
      const tw = ctx.measureText(txt).width;
      const bw = tw + 14;
      const bh = 18;
      const bx = Math.round(e.x);
      const by = Math.round(e.y - (e.kind === 'boss' ? 76 : 56));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(10, 22, 20, 0.86)';
      ctx.strokeStyle = e.isBorderGuard ? '#78d6ff' : e.retreatHealing ? '#56e3c2' : 'rgba(246, 196, 69, 0.68)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 6);
      else ctx.rect(bx - bw / 2, by - bh / 2, bw, bh);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eef8f2';
      ctx.fillText(txt, bx, by + 0.5);
    }
    ctx.globalAlpha = 1;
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
    } else {
      // Gentle drifting cherry petals / sunlit golden spirit motes (atmospheric polish!)
      ctx.save();
      const t = state.gameTime;
      for (let i = 0; i < 18; i++) {
        const mx = ((i * 113.7 + t * (14 + (i % 4) * 4) + Math.sin(t * 1.1 + i) * 28) % (viewW + 20) + (viewW + 20)) % (viewW + 20) - 10;
        const my = ((i * 67.3 + t * (7 + (i % 3) * 3) + Math.cos(t * 0.9 + i) * 18) % (viewH + 20) + (viewH + 20)) % (viewH + 20) - 10;
        const alpha = 0.28 + 0.28 * Math.sin(t * 2.2 + i * 1.7);
        if (i % 3 === 0) {
          // Soft pink cherry blossom petal
          ctx.fillStyle = `rgba(255, 198, 216, ${alpha.toFixed(2)})`;
          ctx.fillRect(Math.round(mx), Math.round(my), 3, 2);
        } else {
          // Warm golden sunlit spirit mote / firefly
          ctx.fillStyle = `rgba(255, 236, 158, ${alpha.toFixed(2)})`;
          ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
        }
      }
      ctx.restore();
    }
    // Subtle warm cinematic corner vignette for depth
    const vg = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, Math.min(viewW, viewH) * 0.38, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(6, 12, 16, 0.26)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, viewW, viewH);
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

  // Waypoint Compass Pointer (replaces cheat teleports with immersive exploration!)
  if (state.waypoint && !state.spectator.active) {
    const wp = state.waypoint;
    const dx = wp.x - p.x;
    const dy = wp.y - p.y;
    const dist = Math.round(Math.hypot(dx, dy));
    if (dist > 60) {
      const ang = Math.atan2(dy, dx);
      const pxScr = viewW * 0.5 + (p.x - state.camera.x);
      const pyScr = viewH * 0.5 + (p.y - state.camera.y);
      const ax = pxScr + Math.cos(ang) * 58;
      const ay = pyScr + Math.sin(ang) * 58;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = wp.color || '#ffe27a';
      ctx.strokeStyle = '#071210';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-7, -6);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Compact route banner at bottom-center above quick dock
      const lbl = `🧭 ${wp.name} · ${dist}m`;
      ctx.save();
      ctx.font = 'bold 10.5px "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(lbl).width + 18;
      const bx = Math.round(viewW * 0.5 - tw * 0.5);
      const by = Math.round(viewH - 76);
      ctx.fillStyle = 'rgba(7, 16, 18, 0.84)';
      ctx.strokeStyle = wp.color || '#ffe27a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, tw, 20, 6);
      else ctx.rect(bx, by, tw, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = wp.color || '#ffe27a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, viewW * 0.5, by + 10.5);
      ctx.restore();
    }
  }

  // Active Murder/Crime Wanted Badge on screen
  if (state.social && state.social.bounty > 0 && !state.spectator.active) {
    const bTxt = `🚨 ARANIYOR · Kelle Ödülü: ${state.social.bounty}D`;
    ctx.save();
    ctx.font = 'bold 10px "Segoe UI", system-ui, sans-serif';
    const bw = ctx.measureText(bTxt).width + 16;
    const bx = Math.round(viewW * 0.5 - bw * 0.5);
    const by = 82;
    ctx.fillStyle = 'rgba(42, 8, 12, 0.86)';
    ctx.strokeStyle = '#ff4757';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bw, 19, 6);
    else ctx.rect(bx, by, bw, 19);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff8a94';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bTxt, viewW * 0.5, by + 10);
    ctx.restore();
  }

  if (!state.spectator.active) drawMinimap(ctx, viewW);
  else drawSpectatorLiveFeed(ctx, viewW, viewH);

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

// Live Strategic World Feed Overlay shown cleanly on the right edge while watching Tam Harita!
function drawSpectatorLiveFeed(ctx, viewW, viewH) {
  if (viewW < 540 || viewH < 260) return;
  const w = Math.min(248, Math.round(viewW * 0.23));
  const x = viewW - w - 10;
  const y = 52;
  const paused = !!(state.calendar && state.calendar.paused);
  const spd = Math.min(10, Math.max(1, (state.calendar && state.calendar.speed) || 1));

  const parties = (state.parties || []).filter(pt => pt.hp > 0);
  const ships = (state.invasionShips || []).filter(sh => sh.life > 0);
  const invaders = (state.entities || []).filter(e => e.hp > 0 && (e.isInvader || e.isVoidDemon));
  const activeCannons = (state.wallCannons || []).filter(c => c.status === 'active').length;
  const totalCannons = (state.wallCannons || []).length;
  const activeHqs = (state.outerBases || []).filter(b => !b.destroyed && b.kind !== 'refugee_camp').length;
  const onlineTowers = (state.commTowers || []).filter(t => t.status === 'online').length;
  const totalTowers = (state.commTowers || []).length;
  const activeForms = (state.formations || []).filter(f => f.enabled).length;

  // Pick up to 4 live world events from chronicle/logs
  const recentEvents = [];
  for (const ch of (state.chronicle || []).slice(0, 4)) {
    const txt = typeof ch === 'string' ? ch : (ch && ch.text) ? ch.text : '';
    if (txt) recentEvents.push(txt);
  }
  if (!recentEvents.length) {
    recentEvents.push('🌍 Tüm gruplar, karargahlar ve devriyeler canlı akıyor.');
  }

  // Show top 2 active roaming parties so the player sees concrete live activity!
  const sampleParties = parties.slice(0, 3).map(pt => {
    const ico = pt.kind === 'caravan' ? '🐪' : pt.kind === 'border_patrol' ? '🛡️' : pt.kind === 'bandit' ? '💀' : pt.kind === 'expedition' ? '🧭' : '🏹';
    return `${ico} ${pt.name.slice(0, 18)} → ${(pt.targetName || 'Sefer').split(' ')[0]}`;
  });

  const rows = 6 + sampleParties.length + Math.min(3, recentEvents.length);
  const h = Math.min(viewH - 120, 26 + rows * 14);

  ctx.save();
  ctx.fillStyle = 'rgba(7, 15, 19, 0.84)';
  ctx.strokeStyle = paused ? 'rgba(255, 180, 75, 0.65)' : 'rgba(86, 227, 194, 0.52)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, 8);
  else ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();

  let cy = y + 15;
  ctx.textAlign = 'left';
  ctx.font = 'bold 10.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = paused ? '#ffd166' : '#56e3c2';
  ctx.fillText(paused ? '⏸ ZAMAN DURAKLATILDI' : `📡 CANLI HARİTA AKIŞI · ▶ ${spd}×`, x + 9, cy);
  cy += 15;

  ctx.font = '10px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#d7ece5';
  ctx.fillText(`⚔️ Grup:${parties.length} · 🛸 Gemi:${ships.length} · 👹 İstilacı:${invaders.length}`, x + 9, cy);
  cy += 14;
  ctx.fillStyle = '#9fd8f0';
  ctx.fillText(`💠 Antik Top:${activeCannons}/${totalCannons} · 🌌 Dış Üs:${activeHqs}`, x + 9, cy);
  cy += 14;
  ctx.fillStyle = onlineTowers < totalTowers ? '#ffb870' : '#7ef5aa';
  ctx.fillText(`📡 Ruhsal Kule:${onlineTowers}/${totalTowers} · 🛡️ Formasyon:${activeForms}`, x + 9, cy);
  cy += 14;

  ctx.fillStyle = 'rgba(246, 196, 69, 0.85)';
  ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('— Hareket Halindeki Birlikler —', x + 9, cy);
  cy += 13;

  ctx.font = '9.5px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#cde3dc';
  for (const sp of sampleParties) {
    if (cy > y + h - 22) break;
    ctx.fillText(sp.length > 34 ? sp.slice(0, 33) + '…' : sp, x + 9, cy);
    cy += 13;
  }

  if (cy < y + h - 26) {
    ctx.fillStyle = 'rgba(126, 249, 255, 0.85)';
    ctx.font = 'bold 9.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('— Son Dünya Olayları —', x + 9, cy);
    cy += 13;
    ctx.font = '9.2px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#d8e4e0';
    for (const ev of recentEvents.slice(0, 3)) {
      if (cy > y + h - 18) break;
      const clean = ev.replace(/\s+/g, ' ').trim();
      ctx.fillText(clean.length > 35 ? clean.slice(0, 34) + '…' : clean, x + 9, cy);
      cy += 13;
    }
  }

  ctx.font = 'italic 9px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 226, 122, 0.82)';
  ctx.fillText('Dokun: Üs / Top / Grup / Şehir incele', x + 9, y + h - 7);
  ctx.restore();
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
  const scale = R / BARRIER_RADIUS;
  const w = getCurrentWorld();
  const p = state.player;
  const { sun, moon } = getSunAndMoon();
  ctx.save();
  ctx.globalAlpha = 0.94;
  ctx.fillStyle = 'rgba(5,10,18,0.88)';
  ctx.beginPath(); ctx.arc(cx, cy, R + 3, 0, Math.PI * 2); ctx.fill();
  // Outer starry rim + Thick 3200-unit Glacial Ice Wall ring on minimap!
  ctx.fillStyle = '#0a1220';
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8ad4ec';
  ctx.beginPath(); ctx.arc(cx, cy, ICE_WALL_OUTER * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d4f6ff';
  ctx.beginPath(); ctx.arc(cx, cy, (ICE_WALL_INNER + 1600) * scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = w.oceanDeep || '#0d3147';
  ctx.beginPath(); ctx.arc(cx, cy, ICE_WALL_INNER * scale, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, ICE_WALL_INNER * scale, 0, Math.PI * 2); ctx.clip();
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
  ctx.strokeStyle = 'rgba(159, 140, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

  // ALL Settlements + 6 Ice Wall Border Guard Outposts visible on minimap!
  for (const s of state.settlements || []) {
    const mx = cx + s.x * scale;
    const my = cy + s.y * scale;
    if (s.cont === 'ice_border') {
      ctx.fillStyle = '#78d6ff';
      ctx.fillRect(mx - 2, my - 2, 4, 4);
    } else if (s.type === 'city') {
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
  // Ancient Spirit Cannons along the Ice Wall on minimap (bright jade-gold = active, amber-gray = broken)
  for (const c of state.wallCannons || []) {
    const mx = cx + c.x * scale;
    const my = cy + c.y * scale;
    ctx.fillStyle = c.status === 'active' ? '#56e3c2' : '#8a99a3';
    ctx.fillRect(mx - 1.8, my - 1.8, 3.6, 3.6);
  }
  // Outer-Rim Bases BEYOND cannon range on minimap (Invader HQs, Void Citadels, Refugee Camps)
  for (const b of state.outerBases || []) {
    if (b.destroyed) continue;
    const bd = Math.hypot(b.x, b.y) || 1;
    const clampedR = Math.min(R - 2.2, bd * scale);
    const bx = cx + (b.x / bd) * clampedR;
    const by = cy + (b.y / bd) * clampedR;
    ctx.fillStyle = b.color || '#d866ff';
    ctx.beginPath(); ctx.arc(bx, by, b.kind === 'refugee_camp' ? 2.1 : 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Self-healing Ice Wall cracks & outer-space siege ships on minimap
  for (const cr of state.iceCracks || []) {
    const rp = 2.8 + Math.sin(state.gameTime * 6) * 0.9;
    ctx.strokeStyle = cr.phase === 'healing' ? '#56e3c2' : (cr.kind === 'siege' ? '#ff6b7a' : '#bfefff');
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx + cr.x * scale, cy + cr.y * scale, rp, 0, Math.PI * 2); ctx.stroke();
  }
  for (const sh of state.invasionShips || []) {
    if (sh.life <= 0) continue;
    const sp = 3.2 + Math.sin(state.gameTime * 8) * 1.0;
    const shDist = Math.hypot(sh.x, sh.y) || 1;
    const clampedR = Math.min(R - 2, shDist * scale);
    const shx = cx + (sh.x / shDist) * clampedR;
    const shy = cy + (sh.y / shDist) * clampedR;
    ctx.fillStyle = sh.color || '#5ce8ff';
    ctx.beginPath(); ctx.arc(shx, shy, sp, 0, Math.PI * 2); ctx.fill();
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
  if (state.waypoint) {
    const wx = cx + Math.max(-R + 2, Math.min(R - 2, state.waypoint.x * scale));
    const wy = cy + Math.max(-R + 2, Math.min(R - 2, state.waypoint.y * scale));
    ctx.strokeStyle = state.waypoint.color || '#ffe27a';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 2]);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(wx, wy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = state.waypoint.color || '#ffe27a';
    ctx.beginPath(); ctx.arc(wx, wy, 3 + Math.sin(state.gameTime * 7) * 0.8, 0, Math.PI * 2); ctx.fill();
  }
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
