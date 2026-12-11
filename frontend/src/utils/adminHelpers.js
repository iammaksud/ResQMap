import { HAZARD_STATUS } from "./constants.js";

// Small helpers shared by the admin console pages (Redesign R7).
// They only reshape data the pages already have; nothing here talks to the backend.

// Dot colour for each hazard status in the console (tabs, charts, legends).
// Every status gets its own look, so pending, verified, flagged and outdated
// can never be confused: ok | warn | bad | info | idle | closed | removed
// (.tone-* classes in styles/user.css and styles/admin.css).
export const HAZARD_STATUS_TONE = {
  [HAZARD_STATUS.PENDING]: "warn",
  [HAZARD_STATUS.VERIFIED]: "ok",
  [HAZARD_STATUS.FLAGGED]: "bad",
  [HAZARD_STATUS.UNDER_REVIEW]: "info",
  [HAZARD_STATUS.OUTDATED]: "idle",
  [HAZARD_STATUS.ARCHIVED]: "closed",
  [HAZARD_STATUS.REMOVED]: "removed",
};

// Statuses that still need an administrator's decision.
export const DECISION_STATUSES = [HAZARD_STATUS.PENDING, HAZARD_STATUS.FLAGGED, HAZARD_STATUS.UNDER_REVIEW];

// Rows shown on one page of a long list. Pages start at 1.
export function paginate(items, page, pageSize) {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

// Keeps the page number valid after a filter makes the list shorter.
export function clampPage(page, totalItems, pageSize) {
  const lastPage = Math.max(1, Math.ceil(totalItems / pageSize));
  return Math.min(Math.max(1, page), lastPage);
}

// { value: count } for one field, e.g. countBy(reports, "status") -> { pending: 3, verified: 4 }
export function countBy(items, field) {
  return items.reduce((counts, item) => {
    const key = item[field];
    counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {});
}

// True when the search text is empty or found in any of the given values (case-insensitive).
export function matchesSearch(text, values) {
  const query = text.trim().toLowerCase();
  if (query === "") return true;
  return values.some((value) => String(value ?? "").toLowerCase().includes(query));
}

// "Ayesha Rahman" -> "AR", "Test admin" -> "TA"
export function initials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return `${first}${last}`.toUpperCase();
}

// Hours -> "30 h", "4 d 6 h", "12 d"
export function formatAge(hours) {
  const whole = Math.max(0, Math.floor(hours));
  if (whole < 48) return `${whole} h`;
  const days = Math.floor(whole / 24);
  const rest = whole % 24;
  return days < 10 && rest > 0 ? `${days} d ${rest} h` : `${days} d`;
}

// Short date for dense tables: "4 Dec 2026"
export function formatShortDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// Time of day: "09:30"
export function formatTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

// Day heading for the activity log: "Friday 5 December 2026"
export function formatDayHeading(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// "2026-12-05" key, so entries from the same day can be grouped.
export function dayKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "unknown";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// Share of a total as a whole percentage (0 when the total is 0).
export function percent(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}