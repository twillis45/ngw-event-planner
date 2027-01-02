// Finding a place on the map, on its own so the invite a guest opens loads this and not the whole weather engine (rain plans, the
// host's forecast words, the outdoor word lists). lib/weather re-exports it for the host side.

export const API_KEY = process.env.REACT_APP_OPENWEATHER_KEY;
// Sprint 52B — prefer the backend weather proxy (key stays server-side). Falls
// back to a direct REACT_APP_OPENWEATHER_KEY call for local dev.
export const PROXY = process.env.REACT_APP_API_BASE_URL;

/**
 * Get coordinates for a venue string using OpenWeather Geocoding API.
 * Returns { lat, lon } or null on failure.
 */
export async function geocodeVenue(venue) {
  if (!venue || (!API_KEY && !PROXY)) return null;
  try {
    if (PROXY) {
      // A "City, ST" (or "City, ST, US") query names its state, so the server
      // keeps only a match in that state (limit=1 put Abbeville, LA in Alabama).
      const m = /,\s*([A-Z]{2})\s*(,\s*US)?\s*$/.exec(String(venue));
      // "City,,CC" is outside the US (eventGeoQuery abroadQuery): its two letters are a country, never a state.
      const st = m && !/,,/.test(String(venue)) ? `&state=${m[1]}` : '';
      const res = await fetch(`${PROXY}/api/weather/geocode?q=${encodeURIComponent(venue)}${st}`);
      if (!res.ok) return null;
      const data = await res.json();
      return data?.result || null;
    }
    const res = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(venue)}&limit=1&appid=${API_KEY}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.length) return null;
    return { lat: data[0].lat, lon: data[0].lon, name: data[0].name };
  } catch {
    return null;
  }
}
