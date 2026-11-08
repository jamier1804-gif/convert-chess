// Builds src/lib/review/worldMap.json: one SVG path per country, keyed by
// ISO 3166-1 alpha-2 code, for the Geography view of Review your games.
//
//   mkdir /tmp/geo && cd /tmp/geo && npm i world-atlas topojson-client i18n-iso-countries
//   node scripts/build_world_map.mjs /tmp/geo
//
// The shapes are Natural Earth (public domain) via world-atlas (ISC). They are
// drawn once here, with a Miller cylindrical projection, so the app ships plain
// path strings and no mapping library. The 110m set leaves out the smallest
// countries; the list view in the app covers those.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const dir = resolve(process.argv[2] ?? '.');
const require = createRequire(`${dir}/`);
const topojson = require('topojson-client');
const countries = require('i18n-iso-countries');
const topology = JSON.parse(readFileSync(`${dir}/node_modules/world-atlas/countries-110m.json`, 'utf8'));

const W = 1000;
const LAT_MIN = -56; // Antarctica is left off: it is empty and takes a fifth of the map
const LAT_MAX = 84;
const rad = (deg) => (deg * Math.PI) / 180;
const miller = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * rad(lat)));
const yTop = miller(LAT_MAX);
const yBottom = miller(LAT_MIN);
const scale = W / (2 * Math.PI);
const H = Math.round((yTop - yBottom) * scale);
const project = ([lon, lat]) => [((lon + 180) / 360) * W, (yTop - miller(Math.max(LAT_MIN, Math.min(LAT_MAX, lat)))) * scale];

const round = (n) => Math.round(n * 10) / 10;

/**
 * One ring as path text. A ring that crosses the antimeridian (Russia's
 * Chukotka, Alaska's Aleutians, Fiji) would otherwise be drawn as a streak
 * across the whole map, so its longitudes are made continuous and the ring is
 * drawn again a full turn to either side: whichever copy lands in view is
 * the piece that belongs there, and the viewBox clips the rest.
 */
function ringPath(ring) {
  const unwrapped = [];
  let shift = 0;
  for (let i = 0; i < ring.length; i++) {
    if (i > 0) {
      const jump = ring[i][0] - ring[i - 1][0];
      if (jump > 180) shift -= 360;
      else if (jump < -180) shift += 360;
    }
    unwrapped.push([ring[i][0] + shift, ring[i][1]]);
  }
  const lons = unwrapped.map(([lon]) => lon);
  const lo = Math.min(...lons);
  const hi = Math.max(...lons);
  let text = '';
  for (const turn of [-360, 0, 360]) {
    if (hi + turn < -180 || lo + turn > 180) continue; // this copy is entirely off the map
    let last = '';
    const parts = [];
    for (const [lon, lat] of unwrapped) {
      const [x, y] = project([lon + turn, lat]);
      const here = `${round(x)} ${round(y)}`;
      if (here === last) continue; // drop points that round onto the previous one
      parts.push(`${parts.length ? 'L' : 'M'}${here}`);
      last = here;
    }
    if (parts.length > 2) text += `${parts.join('')}Z`;
  }
  return text;
}

const out = {};
let skipped = [];
for (const feature of topojson.feature(topology, topology.objects.countries).features) {
  const alpha2 = countries.numericToAlpha2(String(feature.id).padStart(3, '0'));
  if (!alpha2 || alpha2 === 'AQ') { skipped.push(feature.properties.name); continue; }
  const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  const d = polygons.flatMap((polygon) => polygon.map(ringPath)).join('');
  if (d) out[alpha2] = d;
}

writeFileSync(new URL('../src/lib/review/worldMap.json', import.meta.url), JSON.stringify({ width: W, height: H, paths: out }));
console.log(`${Object.keys(out).length} countries, ${W}x${H}, skipped: ${skipped.join(', ') || 'none'}`);
