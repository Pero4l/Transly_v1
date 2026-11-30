/**
 * Location helpers shared by every address / map flow.
 * Google Maps is used when it loaded; OpenStreetMap (Nominatim) is the fallback so
 * customers can still place orders if the Maps key, quota or network fails.
 */

export type LatLng = { lat: number; lng: number };
export type Place = LatLng & { address: string };

export const JOS_CENTER: LatLng = { lat: 9.8965, lng: 8.8583 };
/** Greater Jos — used to bias (not restrict) search results towards where we operate. */
export const JOS_BOUNDS = { south: 9.7, west: 8.7, north: 10.1, east: 9.05 };

export const googleReady = () => typeof window !== "undefined" && !!window.google?.maps?.Geocoder;

export function haversineKm(a: LatLng, b: LatLng) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Parses "9.8965, 8.8583" style input. */
export function parseLatLng(text: string): LatLng | null {
  const m = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

export const coordsLabel = ({ lat, lng }: LatLng) => `Pinned location (${lat.toFixed(5)}, ${lng.toFixed(5)})`;

/* ------------------------------------------------------------------ */
/* Current position                                                     */
/* ------------------------------------------------------------------ */

export class LocationError extends Error {}

function locate(options: PositionOptions) {
  return new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));
}

/**
 * The device's position. Tries GPS first, then falls back to a quicker network fix
 * (desktop browsers often time out on high accuracy). Throws LocationError with a message fit for a toast.
 */
export async function getCurrentPosition(): Promise<LatLng & { accuracy: number }> {
  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    throw new LocationError("Your browser doesn't support location detection. Type your address instead.");
  }
  if (!window.isSecureContext) {
    throw new LocationError("Location only works on a secure (https) connection. Type your address instead.");
  }

  let pos: GeolocationPosition;
  try {
    pos = await locate({ enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  } catch (err) {
    const e = err as GeolocationPositionError;
    if (e.code === e.PERMISSION_DENIED) {
      throw new LocationError("Location access is blocked. Allow it in your browser's site settings, or type your address.");
    }
    try {
      pos = await locate({ enableHighAccuracy: false, timeout: 15000, maximumAge: 120000 });
    } catch (err2) {
      const e2 = err2 as GeolocationPositionError;
      throw new LocationError(
        e2.code === e2.TIMEOUT
          ? "Finding your location took too long. Try again outdoors or type your address."
          : "We couldn't find your location. Turn on location services or type your address.",
      );
    }
  }
  return { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
}

/* ------------------------------------------------------------------ */
/* Geocoding                                                            */
/* ------------------------------------------------------------------ */

const NOMINATIM = "https://nominatim.openstreetmap.org";

type NominatimResult = { lat: string; lon: string; display_name: string };

async function nominatim<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${NOMINATIM}${path}`, { headers: { Accept: "application/json", "Accept-Language": "en" } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Human-readable address for a point, or null. */
export async function reverseGeocode(p: LatLng): Promise<string | null> {
  if (googleReady()) {
    try {
      const { results } = await new google.maps.Geocoder().geocode({ location: p });
      // Prefer a street-level result over plus codes / area names
      const best = results.find((r) => !r.types.includes("plus_code")) || results[0];
      if (best?.formatted_address) return best.formatted_address;
    } catch {
      /* fall through to OSM */
    }
  }
  const data = await nominatim<{ display_name?: string }>(`/reverse?format=jsonv2&zoom=18&lat=${p.lat}&lon=${p.lng}`);
  return data?.display_name || null;
}

/** Coordinates for typed text (an address or "lat, lng"), or null if nothing matched. */
export async function geocodeAddress(address: string): Promise<Place | null> {
  const text = address.trim();
  if (!text) return null;
  const typed = parseLatLng(text);
  if (typed) return { ...typed, address: text };

  if (googleReady()) {
    try {
      const { results } = await new google.maps.Geocoder().geocode({
        address: text,
        bounds: JOS_BOUNDS,
        componentRestrictions: { country: "NG" },
      });
      const loc = results[0]?.geometry.location;
      if (loc) return { lat: loc.lat(), lng: loc.lng(), address: results[0].formatted_address || text };
    } catch {
      /* fall through to OSM */
    }
  }
  const { south, west, north, east } = JOS_BOUNDS;
  const data = await nominatim<NominatimResult[]>(
    `/search?format=jsonv2&limit=1&countrycodes=ng&viewbox=${west},${north},${east},${south}&q=${encodeURIComponent(text)}`,
  );
  const hit = data?.[0];
  return hit ? { lat: Number(hit.lat), lng: Number(hit.lon), address: hit.display_name } : null;
}

/* ------------------------------------------------------------------ */
/* Distance                                                             */
/* ------------------------------------------------------------------ */

export type RouteInfo = { km: number; road: boolean; directions: google.maps.DirectionsResult | null };

/**
 * Driving distance in km (what a rider actually covers), plus the route to draw. Falls back to
 * straight-line distance × 1.3 — a typical road-network factor — when the Directions service isn't available.
 */
export async function routeBetween(from: LatLng, to: LatLng): Promise<RouteInfo> {
  if (googleReady() && google.maps.DirectionsService) {
    try {
      const res = await new google.maps.DirectionsService().route({ origin: from, destination: to, travelMode: google.maps.TravelMode.DRIVING });
      const meters = res.routes[0]?.legs.reduce((sum, leg) => sum + (leg.distance?.value || 0), 0);
      if (meters) return { km: meters / 1000, road: true, directions: res };
    } catch {
      /* fall through */
    }
  }
  return { km: haversineKm(from, to) * 1.3, road: false, directions: null };
}

export const pointKey = (p: LatLng | null) => (p ? `${p.lat.toFixed(6)},${p.lng.toFixed(6)}` : "");

/** Round up to 0.1 km so quotes are stable and never under-charge. */
export const roundKm = (km: number) => Math.ceil(km * 10) / 10;
