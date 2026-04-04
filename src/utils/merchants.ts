import { MerchantType, NearbyMerchant } from '../types';

// ── Overpass mirrors (tried in order until one succeeds) ──────────────────
const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const TIMEOUT_MS   = 20_000; // 20 s per mirror attempt
const SEARCH_RADIUS = 1000;  // metres

// ── Haversine distance (metres) ──────────────────────────────────────────
function distanceM(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const R  = 6_371_000;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;
  const a  = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── OSM tag → MerchantType ────────────────────────────────────────────────
function classify(tags: Record<string, string>): MerchantType | null {
  const a = tags.amenity  || '';
  const s = tags.shop     || '';
  const t = tags.tourism  || '';
  const l = tags.leisure  || '';

  if (['restaurant','cafe','fast_food','bar','pub',
       'food_court','ice_cream','bakery','biergarten'].includes(a)) return 'dining';

  if (['supermarket','grocery'].includes(s)) return 'grocery';
  if (s === 'convenience')                  return 'grocery';

  if (a === 'fuel' || s === 'gas' || s === 'petrol') return 'gas';

  if (a === 'pharmacy' || s === 'pharmacy' || s === 'chemist') return 'pharmacy';

  if (['hotel','motel','hostel','guest_house','resort'].includes(t) ||
      a === 'hotel') return 'hotel';

  if (['cinema','theatre','nightclub','casino','arts_centre'].includes(a) ||
      ['stadium','sports_centre','bowling_alley'].includes(l)) return 'entertainment';

  if (['department_store','mall','clothes','fashion','shoes',
       'electronics','jewelry','furniture','sports',
       'books','toys','gift'].includes(s)) return 'shopping';

  if (['bus_station','train_station','ferry_terminal'].includes(a) ||
      tags.railway === 'station' ||
      tags.public_transport === 'station') return 'transit';

  if (tags.aeroway === 'aerodrome' ||
      a === 'travel_agency' || s === 'travel_agency') return 'travel';

  return null;
}

// ── Overpass fetch with timeout + mirror fallback ─────────────────────────
async function overpassFetch(query: string): Promise<unknown> {
  let lastErr: Error = new Error('All Overpass mirrors failed');
  for (const url of MIRRORS) {
    const ctrl  = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body:    `data=${encodeURIComponent(query)}`,
        signal:  ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e: any) {
      clearTimeout(timer);
      lastErr = e?.name === 'AbortError'
        ? new Error(`Overpass timed out after ${TIMEOUT_MS / 1000}s`)
        : e;
    }
  }
  throw lastErr;
}

// ── Main export ───────────────────────────────────────────────────────────
export async function fetchNearbyMerchants(
  lat: number,
  lon: number,
): Promise<NearbyMerchant[]> {
  const r = SEARCH_RADIUS;

  const query = `
[out:json][timeout:18];
(
  node["amenity"~"^(restaurant|cafe|fast_food|bar|pub|food_court|ice_cream|bakery|biergarten|fuel|pharmacy|hotel|cinema|theatre|nightclub|casino|arts_centre|bus_station|train_station|ferry_terminal|travel_agency)$"](around:${r},${lat},${lon});
  node["shop"~"^(supermarket|grocery|convenience|gas|petrol|pharmacy|chemist|department_store|mall|clothes|fashion|shoes|electronics|jewelry|furniture|sports|books|toys|gift|travel_agency)$"](around:${r},${lat},${lon});
  node["tourism"~"^(hotel|motel|hostel|guest_house|resort)$"](around:${r},${lat},${lon});
  node["leisure"~"^(stadium|sports_centre|bowling_alley)$"](around:${r},${lat},${lon});
  node["railway"="station"](around:${r},${lat},${lon});
  node["public_transport"="station"](around:${r},${lat},${lon});
  node["aeroway"="aerodrome"](around:${r},${lat},${lon});
);
out 100;
`.trim();

  const json = (await overpassFetch(query)) as { elements?: any[] };

  const results: NearbyMerchant[] = [];
  const seen = new Set<string>();

  for (const el of json.elements ?? []) {
    const tags: Record<string, string> = el.tags ?? {};
    const type = classify(tags);
    if (!type) continue;

    const name = (tags.name || tags.brand || tags.operator || '').trim();
    if (!name) continue; // skip unnamed nodes — not useful to the user

    // Deduplicate by name+type within the result list
    const key = `${name.toLowerCase()}|${type}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const distance = Math.round(distanceM(lat, lon, el.lat ?? lat, el.lon ?? lon));
    results.push({ name, type, distance });
  }

  // Sort nearest first
  results.sort((a, b) => a.distance - b.distance);

  return results.slice(0, 60); // cap at 60 for performance
}

// ── Category display metadata (used by UI) ────────────────────────────────
export const MERCHANT_META: Record<MerchantType, { label: string; emoji: string }> = {
  dining:        { label: 'Dining',        emoji: '🍽️' },
  grocery:       { label: 'Grocery',       emoji: '🛒' },
  gas:           { label: 'Gas',           emoji: '⛽' },
  hotel:         { label: 'Hotel',         emoji: '🏨' },
  travel:        { label: 'Travel',        emoji: '✈️' },
  entertainment: { label: 'Entertainment', emoji: '🎭' },
  shopping:      { label: 'Shopping',      emoji: '🛍️' },
  pharmacy:      { label: 'Pharmacy',      emoji: '💊' },
  transit:       { label: 'Transit',       emoji: '🚇' },
  streaming:     { label: 'Streaming',     emoji: '📺' },
};
