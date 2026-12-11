// Small helpers that turn raw data into text for the screen.

// "2026-12-04T09:30:00" -> "4 Dec 2026, 09:30"
export function formatDateTime(value) {
  if (!value) return "Unknown date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// "2026-03-15" -> "March 2026"
export function formatMonthYear(value) {
  if (!value) return "Unknown";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

// (23.7808, 90.4074) -> "23.7808° N, 90.4074° E"
export function formatCoordinates(latitude, longitude) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return "Unknown location";
  const latText = `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}`;
  const lngText = `${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? "E" : "W"}`;
  return `${latText}, ${lngText}`;
}

// Distance in kilometres -> short text.
// 0.24 -> "240 m", 1.234 -> "1.2 km", 12.6 -> "13 km"
export function formatDistance(distanceKm) {
  const km = Number(distanceKm);
  if (distanceKm === null || distanceKm === undefined || Number.isNaN(km)) return "";
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

// File size in bytes -> short text. 2_400_000 -> "2.3 MB", 52_000 -> "51 KB"
export function formatFileSize(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size < 0) return "";
  if (size < 1024) return `${size} bytes`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

// Date -> value for a datetime-local field, in the user's own time zone.
// new Date(2026, 11, 6, 9, 5) -> "2026-12-06T09:05"
export function toDateTimeInputValue(date = new Date()) {
  const pad = (number) => String(number).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}