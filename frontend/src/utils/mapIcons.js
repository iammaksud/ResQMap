import L from "leaflet";
import { ICONS } from "../components/common/Icon.jsx";
import { HAZARD_STATUS } from "./constants.js";

/* ==========================================================================
   Map markers  (Redesign R6)

   Every marker is drawn from the R1 icon set (components/common/Icon.jsx),
   so the pins, the legend, the filters and the lists all show the same
   symbol. No emoji and no image files.

   Two shapes, so a resource can never be mistaken for a hazard:
   - Resources: a round-headed pin in the category colour with a white icon.
   - Hazards:   a diamond in the hazard colour with a white icon, a dark
                outline and a small status dot. Outdated reports are drawn
                faded and grey.
   Colours live in styles/map.css (.resource-cat-* and .hazard-cat-*).
   ========================================================================== */

/* ---------- Resource categories (marker_icon values from the database) ---------- */
// `symbol` is kept for older screens that print it. It is now empty: those spots draw the
// category icon with CSS instead (.resource-symbol in styles/map.css).
export const RESOURCE_MARKER_STYLES = {
  shelter: { icon: "shelter", label: "Shelters", symbol: "" },
  medical: { icon: "medical", label: "Medical", symbol: "" },
  water: { icon: "water", label: "Water", symbol: "" },
  food: { icon: "food", label: "Food", symbol: "" },
  charging: { icon: "charging", label: "Charging", symbol: "" },
  evacuation: { icon: "evacuation", label: "Evacuation", symbol: "" },
};

const FALLBACK_STYLE = { icon: "pin", label: "Resource", symbol: "" };

export function getResourceMarkerStyle(markerIcon) {
  return RESOURCE_MARKER_STYLES[markerIcon] || FALLBACK_STYLE;
}

// CSS class that gives an element its category colour, e.g. "resource-cat-water".
export function resourceCategoryClass(markerIcon) {
  return RESOURCE_MARKER_STYLES[markerIcon] ? `resource-cat-${markerIcon}` : "resource-cat-default";
}

/* ---------- Hazard categories ---------- */
export const HAZARD_MARKER_STYLES = {
  "flooded-road": { icon: "flooded-road", label: "Flooded road", symbol: "" },
  "blocked-route": { icon: "blocked-route", label: "Blocked route", symbol: "" },
  "damaged-bridge": { icon: "damaged-bridge", label: "Damaged bridge", symbol: "" },
  fire: { icon: "fire", label: "Fire", symbol: "" },
  "unsafe-area": { icon: "unsafe-area", label: "Unsafe area", symbol: "" },
};

const HAZARD_FALLBACK_STYLE = { icon: "hazard", label: "Hazard", symbol: "" };

export function getHazardMarkerStyle(markerIcon) {
  return HAZARD_MARKER_STYLES[markerIcon] || HAZARD_FALLBACK_STYLE;
}

// CSS class that gives an element its hazard colour, e.g. "hazard-cat-fire".
export function hazardCategoryClass(markerIcon) {
  return HAZARD_MARKER_STYLES[markerIcon] ? `hazard-cat-${markerIcon}` : "hazard-cat-default";
}

/* ---------- Status of a hazard report on the map ----------
   tone  = colour of the small status dot (styles/map.css .mx-tone-*)
   faded = drawn grey and see-through (the report may no longer be true) */
export const HAZARD_STATUS_TONES = {
  [HAZARD_STATUS.VERIFIED]: "ok",
  [HAZARD_STATUS.PENDING]: "warn",
  [HAZARD_STATUS.FLAGGED]: "bad",
  [HAZARD_STATUS.UNDER_REVIEW]: "info",
  [HAZARD_STATUS.OUTDATED]: "idle",
  [HAZARD_STATUS.ARCHIVED]: "idle",
  [HAZARD_STATUS.REMOVED]: "idle",
};

export function isFadedStatus(status) {
  return [HAZARD_STATUS.OUTDATED, HAZARD_STATUS.ARCHIVED, HAZARD_STATUS.REMOVED].includes(status);
}

/* ---------- Building the marker HTML ---------- */

// Writes one HTML or SVG tag as text, e.g. tag("path", { d: "M0 0" }) gives a path tag with that d.
// (Leaflet markers are plain HTML, not React, so the icon is written as text.)
function tag(name, attributes = {}, inner = "") {
  const attrs = Object.entries(attributes)
    .map(([key, value]) => ` ${key}="${value}"`)
    .join("");
  return `<${name}${attrs}>${inner}</${name}>`;
}

const SVG_ATTRIBUTES = { "aria-hidden": "true", focusable: "false" };

// The icon's lines from Icon.jsx as SVG text.
function iconSvg(name, className) {
  const paths = (ICONS[name] || ICONS.pin).map((d) => tag("path", { d })).join("");
  return tag(
    "svg",
    {
      class: className,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      ...SVG_ATTRIBUTES,
    },
    paths
  );
}

// Round-headed pin outline on a 32 x 40 grid; the tip is at the bottom centre.
const PIN_SHAPE = tag(
  "svg",
  { class: "mx-rpin-shape", viewBox: "0 0 32 40", ...SVG_ATTRIBUTES },
  tag("path", {
    d: "M16 39.2c-.5 0-1-.2-1.3-.6C10.6 33.9 2.5 24.6 2.5 15.9a13.5 13.5 0 0 1 27 0c0 8.7-8.1 18-12.2 22.7-.3.4-.8.6-1.3.6z",
  })
);

// Leaflet icons are created once and reused.
const iconCache = new Map();

function cached(key, build) {
  if (!iconCache.has(key)) iconCache.set(key, build());
  return iconCache.get(key);
}

// Map pin for a resource category. selected = bigger pin with a burgundy halo.
export function getResourceIcon(markerIcon, selected = false) {
  return cached(`resource-${markerIcon}-${selected}`, () => {
    const { icon } = getResourceMarkerStyle(markerIcon);
    const width = selected ? 40 : 32;
    const height = selected ? 50 : 40;

    return L.divIcon({
      className: "mx-marker", // replaces Leaflet's default white square
      html:
        `<span class="mx-rpin ${resourceCategoryClass(markerIcon)} ${selected ? "is-selected" : ""}">` +
        `${PIN_SHAPE}${iconSvg(icon, "mx-rpin-icon")}</span>`,
      iconSize: [width, height],
      iconAnchor: [width / 2, height - 1], // the tip of the pin points at the location
      popupAnchor: [0, -height + 6],
    });
  });
}

// Map marker for a hazard report: a diamond with the type's icon and a status dot.
// markerIcon can be empty ("type not chosen yet" on the report form).
// status is optional: without it the marker has no status dot (report form, details page).
export function getHazardIcon(markerIcon, selected = false, status = "") {
  return cached(`hazard-${markerIcon || "none"}-${selected}-${status || "none"}`, () => {
    const { icon } = getHazardMarkerStyle(markerIcon);
    const size = selected ? 42 : 34;
    const tone = HAZARD_STATUS_TONES[status];
    const classes = [
      "mx-hpin",
      hazardCategoryClass(markerIcon),
      selected ? "is-selected" : "",
      isFadedStatus(status) ? "is-faded" : "",
    ]
      .filter(Boolean)
      .join(" ");

    return L.divIcon({
      className: "mx-marker",
      html:
        `<span class="${classes}"><span class="mx-hpin-body"></span>${iconSvg(icon, "mx-hpin-icon")}` +
        `${tone ? `<span class="mx-hpin-status mx-tone-${tone}"></span>` : ""}</span>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2], // a hazard covers an area, so the diamond is centred on it
      popupAnchor: [0, -size / 2],
    });
  });
}

// Small ring in the category colour, for resources shown as context on the hazard map.
export function getContextIcon(kind, markerIcon) {
  return cached(`context-${kind}-${markerIcon}`, () => {
    const categoryClass = kind === "hazard" ? hazardCategoryClass(markerIcon) : resourceCategoryClass(markerIcon);
    return L.divIcon({
      className: "mx-marker",
      html: `<span class="mx-ctx mx-ctx-${kind} ${categoryClass}"></span>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
      popupAnchor: [0, -8],
    });
  });
}

// Cluster of nearby markers, with the number it holds. kind = "resource" | "hazard"
export function getClusterIcon(count, kind = "resource") {
  const size = count < 10 ? 36 : 42;
  return cached(`cluster-${kind}-${count}`, () =>
    L.divIcon({
      className: "mx-marker",
      html: `<span class="mx-cluster mx-cluster-${kind}"><span>${count}</span></span>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    })
  );
}

// "You are here": a burgundy dot with a soft ring.
export const userLocationIcon = L.divIcon({
  className: "mx-marker",
  html: '<span class="mx-user"><span class="mx-user-dot"></span></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
});