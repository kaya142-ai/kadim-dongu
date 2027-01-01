import { state, admin, WORLD_RADIUS } from './state.js';

// Advanced Polar Azimuthal Equidistant (UN Map) Flat-Earth Astronomy
// Center (0,0) = North Pole (Dao Axis)
// Tropic of Cancer (Inner Summer): r = 5400
// Equator (Spring / Autumn):       r = 8800
// Tropic of Capricorn (Outer Summer / Inner Winter): r = 12200
export const TROPIC_INNER_R = 5400;
export const EQUATOR_R = 8800;
export const TROPIC_OUTER_R = 12200;

export const DAYS_PER_SEASON = 25;
export const DAYS_PER_YEAR = 100;

export function getDayOfYear() {
  const c = state.calendar || { seasonIdx: 0, day: 1 };
  return (c.seasonIdx || 0) * DAYS_PER_SEASON + ((c.day || 1) - 1); // 0..99
}

export function getSunAndMoon() {
  const dayOfYear = getDayOfYear();
  // Seasonal spiral radius between Tropic of Cancer and Tropic of Capricorn (100-day year)
  const seasonPhase = (2 * Math.PI * (dayOfYear - 37.5)) / DAYS_PER_YEAR;
  const sunR = EQUATOR_R - 3400 * Math.cos(seasonPhase);
  const sunAng = (state.worldTime || 0.25) * Math.PI * 2;
  const sunX = Math.cos(sunAng) * sunR;
  const sunY = Math.sin(sunAng) * sunR;

  // Moon lags Sun -> 25-day lunar cycle (4 lunar months per 100-day year)
  const lunarPhase = ((dayOfYear % DAYS_PER_SEASON) / DAYS_PER_SEASON); // 0 = New Moon, 0.5 = Full Moon
  const moonAng = sunAng + Math.PI + lunarPhase * Math.PI * 2;
  const moonR = EQUATOR_R + 2200 * Math.cos(seasonPhase);
  const moonX = Math.cos(moonAng) * moonR;
  const moonY = Math.sin(moonAng) * moonR;
  const moonIllum = 1 - Math.abs(lunarPhase - 0.5) * 2; // 0..1 (1 = Full Moon)

  return {
    sunX, sunY, sunR, sunAng,
    moonX, moonY, moonR, moonAng,
    lunarPhase, moonIllum,
    sun: { x: sunX, y: sunY, r: sunR, ang: sunAng },
    moon: { x: moonX, y: moonY, r: moonR, ang: moonAng }
  };
}

// Local Sunlight Intensity at (x, y):
// Inside spotlight (< 6800 px): Full Daylight (1.0)
// Twilight band (6800..11800 px): Smooth sunset/sunrise falloff
// Beyond 11800 px: True Night Darkness! (0.08 base + slight moonlight if Moon is overhead)
export function getSunlightAt(x, y) {
  if (admin.nightMode) {
    return { light: 0.08, twilight: 0, isNight: true, distSun: 16000, icon: '🌙', phaseLabel: 'Gece' };
  }
  const astro = getSunAndMoon();
  const distSun = Math.hypot(x - astro.sunX, y - astro.sunY);
  const distMoon = Math.hypot(x - astro.moonX, y - astro.moonY);

  let light = 1.0;
  let twilight = 0;
  if (distSun <= 6800) {
    light = 1.0;
  } else if (distSun < 11800) {
    const t = (distSun - 6800) / 5000;
    light = 1.0 - t * 0.92;
    twilight = Math.sin(t * Math.PI); // peaks in mid-twilight for warm orange sunset tint
  } else {
    light = 0.08;
  }

  // Moonlight softens darkness slightly when Moon is overhead
  if (light < 0.35 && distMoon < 7500) {
    const mBoost = (1 - distMoon / 7500) * 0.14 * (0.4 + astro.moonIllum * 0.6);
    light = Math.min(0.35, light + mBoost);
  }

  const isNight = light < 0.35;
  const icon = isNight ? '🌙' : twilight > 0.25 ? '🌅' : '☀️';
  const phaseLabel = isNight ? 'Gece' : twilight > 0.25 ? 'Şafak / Günbatımı' : 'Gündüz';
  return { light, twilight, isNight, distSun, distMoon, astro, icon, phaseLabel };
}

export function getLocalSeasonLabel(x, y) {
  const r = Math.hypot(x, y);
  const astro = getSunAndMoon();
  const delta = Math.abs(r - astro.sunR);
  if (r < 2400) return astro.sunR < 7200 ? 'Kutup Yazı' : 'Kutup Kışı';
  if (r > 16800) return 'Ebedi Buzul';
  if (delta < 2800) return 'Sıcak / Yaz';
  if (delta > 5600) return 'Soğuk / Kış';
  return 'Ilıman';
}
