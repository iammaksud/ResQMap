/* ==========================================================================
   Small helpers shared by the resource map and the hazard map  (Redesign R6)
   ========================================================================== */

// Straight-line distance in km between two points (Haversine formula).
// The map filters its already-loaded real records locally; the API also supports nearby queries.
export function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(Math.min(1, Math.max(0, a))));
}

// Adds distance_km to every item when the user's position is known (null otherwise).
export function withDistance(items, position) {
  return items.map((item) => ({
    ...item,
    distance_km: position
      ? distanceKm(position.latitude, position.longitude, item.latitude, item.longitude)
      : null,
  }));
}

// "2026-12-04T09:30:00" -> "3 days ago", "5 hours ago", "just now"
export function timeAgo(value, now = new Date()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const minutes = Math.round((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.round(hours / 24);
  if (days < 31) return `${days} ${days === 1 ? "day" : "days"} ago`;
  const months = Math.round(days / 30);
  return `${months} ${months === 1 ? "month" : "months"} ago`;
}

// Link that opens the point on openstreetmap.org (a plain link: no routing service is used).
export function openStreetMapUrl(latitude, longitude, zoom = 17) {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=${zoom}/${latitude}/${longitude}`;
}

// Screens below this width show the map panels as a bottom sheet (use with hooks/useMediaQuery.js).
export const PHONE_QUERY = "(max-width: 47.99rem)";

// How far to move a point up on phones, so it is not hidden behind the half-open sheet.
export function sheetOffset(isPhone) {
  if (!isPhone || typeof window === "undefined") return 0;
  return Math.round(window.innerHeight * 0.22);
}