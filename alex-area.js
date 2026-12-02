// Service area check for social-media seller enquiries (Stu, 2 Dec 2026)
// Our service area is about 20 km (straight line) around central Ballarat. checkServiceArea(address) returns
//   { inside: true|false, km, place, how }  or  null when it can't tell (then the lead is handled as normal).
// 1. A known place in the suburb/town part of the address (built-in map, no internet needed)
// 2. Otherwise OpenStreetMap (Nominatim) looks up the town, then the postcode. Results are cached.
const RADIUS_KM = Number(process.env.SERVICE_AREA_KM || 20);
const CENTRE = [-37.561, 143.852]; // Ballarat Central

// Approximate coordinates (same map as the buyer search-area automation, plus nearby towns outside the area)
const PLACES = {
  'Alfredton': [-37.555, 143.805], 'Bakery Hill': [-37.565, 143.865], 'Ballarat Central': [-37.561, 143.852], 'Ballarat East': [-37.567, 143.875],
  'Ballarat North': [-37.545, 143.865], 'Black Hill': [-37.553, 143.870], 'Bonshaw': [-37.605, 143.825], 'Brown Hill': [-37.545, 143.905],
  'Buninyong': [-37.651, 143.884], 'Canadian': [-37.585, 143.875], 'Cardigan': [-37.537, 143.737], 'Cardigan Village': [-37.508, 143.710],
  'Clunes': [-37.295, 143.787], 'Creswick': [-37.425, 143.894], 'Delacombe': [-37.590, 143.810], 'Enfield': [-37.735, 143.784],
  'Golden Point': [-37.575, 143.865], 'Haddon': [-37.585, 143.715], 'Invermay': [-37.525, 143.870], 'Invermay Park': [-37.533, 143.860],
  'Lake Gardens': [-37.548, 143.815], 'Lake Wendouree': [-37.555, 143.833], 'Learmonth': [-37.420, 143.715], 'Lucas': [-37.552, 143.775],
  'Magpie': [-37.610, 143.855], 'Miners Rest': [-37.483, 143.800], 'Mitchell Park': [-37.500, 143.785], 'Mount Clear': [-37.605, 143.880],
  'Mount Helen': [-37.625, 143.875], 'Mount Pleasant': [-37.585, 143.860], 'Napoleons': [-37.668, 143.835], 'Nerrina': [-37.530, 143.880],
  'Newington': [-37.565, 143.835], 'Redan': [-37.575, 143.835], 'Scotsburn': [-37.665, 143.950], 'Sebastopol': [-37.595, 143.840],
  'Smythes Creek': [-37.625, 143.780], 'Smythesdale': [-37.640, 143.680], 'Soldiers Hill': [-37.550, 143.855], 'Warrenheip': [-37.565, 143.935],
  'Wendouree': [-37.535, 143.825], 'Winter Valley': [-37.580, 143.785], 'Ross Creek': [-37.645, 143.755], 'Cambrian Hill': [-37.635, 143.820],
  'Durham Lead': [-37.700, 143.880], 'Garibaldi': [-37.715, 143.860], 'Clarendon': [-37.705, 143.980], 'Elaine': [-37.770, 143.910],
  'Grenville': [-37.765, 143.880], 'Lal Lal': [-37.685, 144.015], 'Navigators': [-37.625, 143.985], 'Dunnstown': [-37.600, 143.990],
  'Yendon': [-37.630, 144.010], 'Bunkers Hill': [-37.548, 143.737], 'Mount Rowan': [-37.495, 143.835], 'Glen Park': [-37.490, 143.920],
  'Bullarook': [-37.515, 144.000], 'Ascot': [-37.400, 143.800], 'Dereel': [-37.815, 143.770], 'Snake Valley': [-37.610, 143.590],
  'Gordon': [-37.585, 144.100], 'Kingston': [-37.375, 143.950], 'Allendale': [-37.370, 143.935], 'Waubra': [-37.360, 143.640],
  'Addington': [-37.380, 143.680], 'Blowhard': [-37.455, 143.700], 'Weatherboard': [-37.470, 143.620], 'Scarsdale': [-37.675, 143.640],
  'Linton': [-37.690, 143.560], 'Eureka': [-37.560, 143.880], 'Coghills Creek': [-37.383, 143.762], 'Sulky': [-37.470, 143.760],
  'Newlyn': [-37.420, 144.000], 'Dean': [-37.460, 144.010], 'Smeaton': [-37.320, 143.950], 'Mount Egerton': [-37.635, 144.090],
  'Mount Mercer': [-37.810, 143.880], 'Ballan': [-37.600, 144.225], 'Bacchus Marsh': [-37.675, 144.437], 'Daylesford': [-37.342, 144.143],
  'Hepburn Springs': [-37.317, 144.135], 'Beaufort': [-37.430, 143.383], 'Maryborough': [-37.050, 143.737], 'Ararat': [-37.283, 142.928],
  'Bendigo': [-36.757, 144.280], 'Castlemaine': [-37.064, 144.217], 'Geelong': [-38.148, 144.360], 'Melbourne': [-37.814, 144.963],
  'Meredith': [-37.843, 144.077], 'Rokewood': [-37.903, 143.718], 'Bannockburn': [-38.047, 144.170], 'Skipton': [-37.684, 143.362],
  'Kyneton': [-37.247, 144.452], 'Trentham': [-37.388, 144.322], 'Avoca': [-37.089, 143.474], 'Talbot': [-37.171, 143.703],
  'Ballarat': [-37.561, 143.852],
  // south-west corridor towns (Stu, 2 Dec)
  'Rokewood Junction': [-37.800, 143.715], 'Cape Clear': [-37.763, 143.618], 'Corindhap': [-37.895, 143.715], 'Berringa': [-37.773, 143.675],
  'Staffordshire Reef': [-37.770, 143.705], 'Illabarook': [-37.830, 143.645], 'Piggoreet': [-37.705, 143.615], 'Nintingbool': [-37.660, 143.750],
  'Pitfield': [-37.810, 143.585], 'Happy Valley': [-37.688, 143.580], 'Mount Doran': [-37.760, 143.945]
};
// Our area also takes in the towns south-west of Ballarat out to Linton, Snake Valley, Cape Clear, Rokewood, Dereel,
// Enfield, Mount Mercer and Elaine, even where they're more than 20 km away (Stu, 2 Dec). Anywhere inside this outline counts.
const SW_CORRIDOR = [[-37.585, 143.545], [-37.700, 143.520], [-37.840, 143.545], [-37.935, 143.680], [-37.935, 143.770],
  [-37.830, 143.925], [-37.745, 143.960], [-37.650, 143.885], [-37.600, 143.700]];
function inCorridor([lat, lng]) {
  let inside = false;
  for (let i = 0, j = SW_CORRIDOR.length - 1; i < SW_CORRIDOR.length; j = i++) {
    const [yi, xi] = SW_CORRIDOR[i], [yj, xj] = SW_CORRIDOR[j];
    if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const ALIASES = [[/\bmt\.?\s+/gi, 'Mount '], [/\bnth\b/gi, 'North'], [/\bsth\b/gi, 'South'], [/\bbuningyong\b/gi, 'Buninyong'], [/\bsebas\b/gi, 'Sebastopol']];
const STREET_WORDS = /\b(road|rd|street|st|court|ct|crt|drive|dr|avenue|ave|av|place|pl|crescent|cres|cr|terrace|tce|parade|pde|highway|hwy|lane|ln|boulevard|bvd|blvd|close|cl|grove|gr|way|wy|rise|circuit|cct|track|trk|square|sq|walk|mews|chase|esplanade|esp)\b\.?/gi;

function km(a, b) {
  const R = 6371, t = x => x * Math.PI / 180;
  const dLat = t(b[0] - a[0]), dLng = t(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(t(a[0])) * Math.cos(t(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function tidy(s) { let a = ' ' + String(s || '').replace(/\s+/g, ' ') + ' '; for (const [re, rep] of ALIASES) a = a.replace(re, rep); return a; }
// The suburb / town part of an address: after the first comma, otherwise after the last street word
// ("12 Ballarat Road, Ardeer" must not count as Ballarat)
function localityPart(address) {
  const a = tidy(address).trim();
  const parts = a.split(',').map(s => s.trim()).filter(Boolean);
  if (parts.length > 1) return ' ' + parts.slice(1).join(' ') + ' ';
  let last = -1, m; STREET_WORDS.lastIndex = 0;
  while ((m = STREET_WORDS.exec(a))) last = m.index + m[0].length;
  return ' ' + (last >= 0 ? a.slice(last) : a) + ' ';
}
function cleanTown(loc) {
  return String(loc || '').replace(/\b(vic|victoria|australia|aus)\b\.?/gi, ' ').replace(/\b\d{4}\b/g, ' ').replace(/[^A-Za-z' -]/g, ' ').replace(/\s+/g, ' ').trim();
}
function knownPlace(loc) {
  const lower = loc.toLowerCase();
  const hits = Object.keys(PLACES).filter(p => new RegExp('(^|[^a-z])' + p.toLowerCase().replace(/ /g, '\\s+') + '([^a-z]|$)').test(lower));
  return hits.sort((x, y) => y.length - x.length)[0] || '';
}
function result(coords, place, how) {
  const d = Math.round(km(CENTRE, coords) * 10) / 10;
  return { inside: d <= RADIUS_KM || inCorridor(coords), km: d, place, how };
}

const cache = new Map();
let lastCall = 0;
async function nominatim(params) {
  const key = JSON.stringify(params);
  if (cache.has(key)) return cache.get(key);
  const wait = 1100 - (Date.now() - lastCall); // Nominatim allows 1 request a second
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastCall = Date.now();
  const qs = new URLSearchParams(Object.assign({ format: 'json', limit: '1', countrycodes: 'au', addressdetails: '1' }, params)).toString();
  let out = null;
  try {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch('https://nominatim.openstreetmap.org/search?' + qs, {
      headers: { 'User-Agent': 'StoneBallaratAlex/1.0 (' + (process.env.NOMINATIM_EMAIL || 'admin@stonerealestate.com.au') + ')', 'Accept-Language': 'en-AU' }, signal: ctl.signal });
    clearTimeout(to);
    if (res.ok) { const rows = await res.json(); if (rows && rows[0]) out = rows[0]; }
  } catch (e) { console.error('Alex area: map lookup failed', e.message); return null; } // don't cache failures
  cache.set(key, out);
  return out;
}

async function checkServiceArea(address) {
  if (!address || !String(address).trim()) return null;
  const loc = localityPart(address);
  const place = knownPlace(loc);
  if (place) return result(PLACES[place], place, 'map');
  const town = cleanTown(loc);
  if (town && town.length >= 3 && !/\d/.test(town)) {
    const hit = await nominatim({ q: town + ', Victoria, Australia', featuretype: 'settlement' }) || await nominatim({ q: town + ', Australia' });
    const kind = hit && (hit.addresstype || hit.type || '');
    const name = hit && ((hit.address && (hit.address.suburb || hit.address.town || hit.address.city || hit.address.village || hit.address.hamlet || hit.address.locality)) || hit.name || '');
    // Only trust a match on the town itself (not some street that happens to share a word)
    if (hit && /suburb|town|city|village|hamlet|locality|municipality|neighbourhood|quarter|county|state_district/.test(kind) &&
        name && town.toLowerCase().includes(String(name).toLowerCase().split(' ')[0])) {
      return result([Number(hit.lat), Number(hit.lon)], name, 'OpenStreetMap');
    }
  }
  const pc = (String(address).match(/\b([0-9]{4})\b(?!.*\b[0-9]{4}\b)/) || [])[1];
  if (pc && /^[3-9]/.test(pc)) {
    const hit = await nominatim({ postalcode: pc, country: 'Australia' });
    if (hit) return result([Number(hit.lat), Number(hit.lon)], 'postcode ' + pc, 'OpenStreetMap');
  }
  return null;
}

module.exports = { checkServiceArea, RADIUS_KM, _t: { localityPart, knownPlace, cleanTown, km, PLACES, CENTRE, inCorridor } };
