import fallbackData from '../data/indianCities.json';

const allCities = Object.keys(fallbackData);

/**
 * Search Indian cities (Local starts-with + contains, then OSM Nominatim API)
 */
export async function searchCities(query) {
  if (!query || !query.trim()) return [];
  const q = query.trim().toLowerCase();

  // Local matching: starts-with prioritized over contains
  const startsWith = allCities.filter((c) => c.toLowerCase().startsWith(q));
  const contains = allCities.filter((c) => !c.toLowerCase().startsWith(q) && c.toLowerCase().includes(q));
  const localResults = [...startsWith, ...contains].slice(0, 10);

  if (localResults.length > 0) return localResults;

  // Query OpenStreetMap Nominatim for any Indian city
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&city=${encodeURIComponent(q)}&limit=10&addressdetails=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    if (!res.ok) return localResults;
    const data = await res.json();
    const cities = new Set();
    data.forEach((item) => {
      const name = item.address?.city || item.address?.town || item.address?.municipality || item.name;
      if (name) cities.add(name);
    });
    const results = Array.from(cities).slice(0, 10);
    return results.length > 0 ? results : localResults;
  } catch {
    return localResults;
  }
}

/**
 * Get or search places within a selected city
 */
export async function searchPlaces(cityName, query = '') {
  if (!cityName) return [];
  const q = query.trim().toLowerCase();
  const localList = fallbackData[cityName] || [];

  if (localList.length > 0) {
    if (!q) return localList.slice(0, 10);
    const startsWith = localList.filter((p) => p.toLowerCase().startsWith(q));
    const contains = localList.filter((p) => !p.toLowerCase().startsWith(q) && p.toLowerCase().includes(q));
    const matched = [...startsWith, ...contains].slice(0, 10);
    if (matched.length > 0) return matched;
  }

  // Query OpenStreetMap Nominatim for localities/places in this city
  try {
    const searchTarget = query ? `${query}, ${cityName}` : cityName;
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&q=${encodeURIComponent(searchTarget)}&limit=10&addressdetails=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    if (!res.ok) return localList.slice(0, 10);
    const data = await res.json();
    const places = new Set(localList);
    data.forEach((item) => {
      const name = item.address?.suburb || item.address?.neighbourhood || item.address?.road || item.name;
      if (name && name.toLowerCase() !== cityName.toLowerCase()) {
        places.add(name);
      }
    });
    const list = Array.from(places);
    if (!q) return list.slice(0, 10);
    return list.filter((p) => p.toLowerCase().includes(q)).slice(0, 10);
  } catch {
    return localList.slice(0, 10);
  }
}
