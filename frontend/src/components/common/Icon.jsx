import { createElement } from "react";

/* ==========================================================================
   ResQMap icon set  (Redesign R1)

   One set of line icons for the whole app, drawn on a 24 x 24 grid with a
   1.5 stroke, round caps and joins. They take the text colour of their
   parent (currentColor), so they always match the text beside them.

   This replaces the separate icon functions inside HomePage, DashboardPage
   and AdminDashboardPage, and the emoji symbols on map pins. Those pages
   switch to this component in their own redesign stage.

   Usage:
     import Icon from "../common/Icon.jsx";
     <Icon name="map" />                    decorative, hidden from screen readers
     <Icon name="map" size="md" />          xs 14, sm 16 (default), md 18, lg 20, xl 24 px
     <Icon name="flag" title="Flagged" />   has meaning on its own, so it is read aloud

   Written with createElement instead of SVG tags; the result is the same.
   ========================================================================== */

// A circle drawn as a path, so every icon is a list of path strings.
const circle = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

const RING = circle(12, 12, 9);

export const ICONS = {
  /* ---------- Brand ---------- */
  logo: ["M12 21.5s7-6.1 7-11.8a7 7 0 1 0-14 0c0 5.7 7 11.8 7 11.8z", "M12 6.5v6.4", "M8.8 9.7h6.4"],

  /* ---------- Navigation ---------- */
  home: ["M3.5 10.5 12 3.5l8.5 7", "M5.5 9v11h13V9", "M10 20v-5.5h4V20"],
  dashboard: ["M4 4h7v8H4z", "M13 4h7v5h-7z", "M13 11h7v9h-7z", "M4 14h7v6H4z"],
  map: ["M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2-6-2z", "M9 4.5v13", "M15 6.5v13"],
  layers: ["M12 3.5 2.5 8.5 12 13.5l9.5-5-9.5-5z", "M2.5 12.5 12 17.5l9.5-5", "M2.5 16.5 12 21.5l9.5-5"],
  hazard: [
    "M10.3 4.3 2.7 17.6a2 2 0 0 0 1.7 2.9h15.2a2 2 0 0 0 1.7-2.9L13.7 4.3a2 2 0 0 0-3.4 0z",
    "M12 9.5v4.5",
    "M12 17.25h.01",
  ],
  reports: ["M14 3.5H6.5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V8z", "M14 3.5V8h4.5", "M9 12.5h6", "M9 16h4"],
  list: ["M9 6h11", "M9 12h11", "M9 18h11", "M4.5 6h.01", "M4.5 12h.01", "M4.5 18h.01"],
  user: [circle(12, 8, 4), "M4.5 20.5a7.5 7.5 0 0 1 15 0"],
  users: [circle(9.5, 8, 3.5), "M3 20a6.5 6.5 0 0 1 13 0", "M15.5 4.7a3.5 3.5 0 0 1 0 6.6", "M18 13.8a6.5 6.5 0 0 1 3 6.2"],
  activity: ["M3 12h4l2.5-7 5 14 2.5-7h4"],
  archive: ["M3.5 4.5h17v4h-17z", "M5 8.5v11h14v-11", "M10 12.5h4"],
  clock: [RING, "M12 7.5V12l3 2"],
  logout: ["M9 4H5.5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1H9", "M16 16.5 20.5 12 16 7.5", "M20.5 12H9"],
  login: ["M15 4h3.5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H15", "M10 16.5 14.5 12 10 7.5", "M14.5 12H3.5"],
  menu: ["M4 6.5h16", "M4 12h16", "M4 17.5h16"],
  "sidebar-collapse": ["M4 4.5h16v15H4z", "M9.5 4.5v15", "M15.5 10 13.5 12l2 2"],

  /* ---------- Actions ---------- */
  plus: ["M12 5v14", "M5 12h14"],
  minus: ["M5 12h14"],
  close: ["M6 6l12 12", "M18 6 6 18"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  search: [circle(11, 11, 6.5), "M20 20l-4.4-4.4"],
  filter: ["M4 6h16", "M7 12h10", "M10 18h4"],
  sliders: ["M4 7h9", "M17 7h3", "M15 5v4", "M4 17h3", "M11 17h9", "M9 15v4"],
  edit: ["M4.5 19.5h3.8L19 8.8a2.7 2.7 0 0 0-3.8-3.8L4.5 15.7z", "M13.8 6.4l3.8 3.8"],
  trash: ["M4.5 7h15", "M9.5 3.5h5", "M6.5 7l.9 12.6a1 1 0 0 0 1 .9h7.2a1 1 0 0 0 1-.9L17.5 7", "M10 11v6", "M14 11v6"],
  upload: ["M12 15V4.5", "M7.5 9 12 4.5 16.5 9", "M4.5 15v4a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4"],
  download: ["M12 4.5V15", "M7.5 10.5 12 15l4.5-4.5", "M4.5 19.5h15"],
  refresh: ["M19.5 10.5A7.5 7.5 0 0 0 5.6 7.5", "M5 3.5v4h4", "M4.5 13.5a7.5 7.5 0 0 0 13.9 3", "M19 20.5v-4h-4"],
  external: ["M14 4.5h5.5V10", "M19.5 4.5 11 13", "M17.5 14v4.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1H10"],
  more: [circle(5.5, 12, 0.9), circle(12, 12, 0.9), circle(18.5, 12, 0.9)],
  eye: ["M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z", circle(12, 12, 2.75)],
  "eye-off": [
    "M3.5 3.5l17 17",
    "M10.5 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16.6 16.6 0 0 1-2.8 3.6",
    "M6.6 6.6A16 16 0 0 0 2.5 12s3.5 6.5 9.5 6.5a9 9 0 0 0 4.9-1.4",
    "M10 10a2.8 2.8 0 0 0 4 4",
  ],
  lock: ["M5.5 10.5h13v10h-13z", "M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"],
  mail: ["M3.5 5.5h17v13h-17z", "M3.5 6.5 12 13l8.5-6.5"],
  calendar: ["M4.5 5.5h15v15h-15z", "M4.5 10h15", "M8.5 3.5v4", "M15.5 3.5v4"],
  image: ["M4.5 4.5h15v15h-15z", "M4.5 16l4.5-4.5 4 4 2-2 4.5 4.5", "M14.5 9h.01"],
  message: ["M4.5 5h15v11H10l-5.5 4z"],
  "thumbs-up": [
    "M7.5 10.5v10h-3v-10z",
    "M7.5 10.5 11 3.5a2 2 0 0 1 2 2v4h5.3a2 2 0 0 1 2 2.3l-1.1 7a2 2 0 0 1-2 1.7H7.5",
  ],

  /* ---------- Direction ---------- */
  "chevron-down": ["M6.5 9.5 12 15l5.5-5.5"],
  "chevron-up": ["M6.5 14.5 12 9l5.5 5.5"],
  "chevron-left": ["M14.5 6.5 9 12l5.5 5.5"],
  "chevron-right": ["M9.5 6.5 15 12l-5.5 5.5"],
  "chevrons-up-down": ["M8 9.5l4-4 4 4", "M8 14.5l4 4 4-4"],
  "arrow-right": ["M5 12h14", "M13.5 6.5 19 12l-5.5 5.5"],
  "arrow-left": ["M19 12H5", "M10.5 6.5 5 12l5.5 5.5"],
  "arrow-up-right": ["M7 17 17 7", "M8.5 7H17v8.5"],

  /* ---------- Status ---------- */
  info: [RING, "M12 11v5.5", "M12 7.75h.01"],
  alert: [RING, "M12 7.5v5.5", "M12 16.25h.01"],
  "check-circle": [RING, "M8.5 12.5l2.4 2.4 4.6-5"],
  "x-circle": [RING, "M9.2 9.2l5.6 5.6", "M14.8 9.2l-5.6 5.6"],
  "shield-check": ["M12 3.5l7.5 3v5.6c0 4.3-3.2 7.8-7.5 8.4-4.3-.6-7.5-4.1-7.5-8.4V6.5z", "M9 12l2.2 2.2L15.5 10"],
  flag: ["M5.5 21V3.5", "M5.5 4.5h13l-3 4.25 3 4.25h-13"],
  pending: [RING, "M8 12h.01", "M12 12h.01", "M16 12h.01"],

  /* ---------- Map ---------- */
  pin: ["M12 21.5s-7-6.1-7-11.8a7 7 0 1 1 14 0c0 5.7-7 11.8-7 11.8z", circle(12, 9.7, 2.5)],
  locate: [circle(12, 12, 7.5), circle(12, 12, 2.5), "M12 2v2.5", "M12 19.5V22", "M2 12h2.5", "M19.5 12H22"],
  navigation: ["M3.5 10.8 20.5 3.5l-7.3 17-2.2-7.9z"],
  route: [circle(6, 18, 2.5), circle(18, 6, 2.5), "M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"],
  distance: ["M3.5 17.5h17", "M3.5 14.5v6", "M20.5 14.5v6", "M8 17.5v-1.5", "M12 17.5v-2.5", "M16 17.5v-1.5"],

  /* ---------- Resource categories (marker_icon values) ---------- */
  shelter: ["M3 11 12 4l9 7", "M5.5 9.2V20h13V9.2", "M10 20v-5h4v5"],
  medical: ["M9.25 3.5h5.5v5.75h5.75v5.5h-5.75v5.75h-5.5v-5.75H3.5v-5.5h5.75z"],
  water: ["M12 3.5c3.5 4.3 6 7.6 6 10.9a6 6 0 0 1-12 0c0-3.3 2.5-6.6 6-10.9z", "M9 14.5a3 3 0 0 0 3 3"],
  food: ["M3.5 11.5h17a8.5 8.5 0 0 1-17 0z", "M8.5 8V5", "M12 8V3.5", "M15.5 8V5"],
  charging: ["M13 2.5 4.5 13.5h7l-1 8 8.5-11h-7z"],
  evacuation: ["M14 3.5h4.5a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H14", "M9.5 16.5 14 12 9.5 7.5", "M14 12H3.5"],

  /* ---------- Hazard categories (marker_icon values) ---------- */
  "flooded-road": [
    "M2.5 7c1.6 0 3.2-1.5 4.75-1.5S10.4 7 12 7s3.2-1.5 4.75-1.5S19.9 7 21.5 7",
    "M2.5 12c1.6 0 3.2-1.5 4.75-1.5S10.4 12 12 12s3.2-1.5 4.75-1.5S19.9 12 21.5 12",
    "M2.5 17c1.6 0 3.2-1.5 4.75-1.5S10.4 17 12 17s3.2-1.5 4.75-1.5S19.9 17 21.5 17",
  ],
  "blocked-route": [RING, "M5.6 5.6l12.8 12.8"],
  "damaged-bridge": ["M2.5 9h19", "M5 9v11", "M19 9v11", "M5 15.5a7 7 0 0 1 6-3.4", "M13 12.1a7 7 0 0 1 6 3.4"],
  fire: [
    "M12 3c.9 3.3 5 5.3 5 10.2a5 5 0 0 1-10 0c0-2.4 1.4-3.9 2.4-4.9.3 1.6 1 2.6 2.4 2.9-.6-2.9 0-5.4.2-8.2z",
  ],
  "unsafe-area": ["M8.3 3.5h7.4l4.8 4.8v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3z", "M12 8v4.5", "M12 15.75h.01"],
};

export const ICON_NAMES = Object.keys(ICONS);

const SIZE_CLASS = {
  xs: "icon icon-xs",
  sm: "icon",
  md: "icon icon-md",
  lg: "icon icon-lg",
  xl: "icon icon-xl",
};

/**
 * Line icon.
 * name      key of ICONS (unknown names draw nothing, so a typo never crashes a page)
 * size      "xs" | "sm" | "md" | "lg" | "xl"  (default "sm", 16px)
 * title     text for screen readers when the icon has meaning on its own
 * className extra classes
 * strokeWidth optional line weight, e.g. 2 for a small bold icon
 */
export default function Icon({ name, size = "sm", title, className = "", strokeWidth }) {
  const paths = ICONS[name] || [];
  const labelled = Boolean(title);

  const children = paths.map((d, index) => createElement("path", { key: index, d }));
  if (labelled) children.unshift(createElement("title", { key: "title" }, title));

  return createElement(
    "svg",
    {
      className: `${SIZE_CLASS[size] || SIZE_CLASS.sm} ${className}`.trim(),
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.5,
      style: strokeWidth ? { strokeWidth } : undefined,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      focusable: "false",
      role: labelled ? "img" : undefined,
      "aria-hidden": labelled ? undefined : "true",
      "aria-label": labelled ? title : undefined,
    },
    children
  );
}