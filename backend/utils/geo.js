// Helpers for coordinates and distances sent by the client.

/** Accepts [lat, lng], {lat, lng} or a "lat,lng" string. Returns {lat, lng} or null if invalid. */
const parseCoords = (value) => {
  if (value == null) return null;
  let lat;
  let lng;
  if (Array.isArray(value)) [lat, lng] = value;
  else if (typeof value === 'object') ({ lat, lng } = value);
  else if (typeof value === 'string') {
    const m = value.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (!m) return null;
    [lat, lng] = [m[1], m[2]];
  } else return null;

  lat = Number(lat);
  lng = Number(lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
};

const MAX_DISTANCE_KM = 1000;

/** Distance in km from the client: a finite, non-negative number rounded to 0.1 km. */
const sanitizeDistance = (value) => {
  const d = Number(value);
  if (!Number.isFinite(d) || d < 0) return 0;
  return Math.round(Math.min(d, MAX_DISTANCE_KM) * 10) / 10;
};

module.exports = { parseCoords, sanitizeDistance };
