import { useState } from "react";
import Icon from "../common/Icon.jsx";

/* ==========================================================================
   Map legend  (Redesign R6)
   Small key in the bottom-left corner of the map. It can be folded away so
   it never hides the map; on large screens it starts open.

   Props:
     title  - heading, e.g. "Resources"
     groups - [{ title?, items: [{ key, label, className, shape, icon? }] }]
              shape = "resource" (round swatch) | "hazard" (diamond) | "user"
              | "status" (dot) | "faded" (grey diamond) | "cluster"
   ========================================================================== */

const startsOpen = () =>
  typeof window === "undefined" || !window.matchMedia
    ? true
    : window.matchMedia("(min-width: 64rem)").matches;

function Swatch({ item }) {
  if (item.shape === "status") {
    return <span className={`mx-dot ${item.className || ""}`} aria-hidden="true" />;
  }
  if (item.shape === "user") {
    return <span className="mx-legend-user" aria-hidden="true" />;
  }
  if (item.shape === "cluster") {
    return <span className={`mx-legend-cluster ${item.className || ""}`} aria-hidden="true" />;
  }
  return (
    <span
      className={`mx-legend-swatch mx-legend-${item.shape || "resource"} ${item.className || ""}`}
      aria-hidden="true"
    >
      {item.icon && <Icon name={item.icon} size="xs" strokeWidth={2} />}
    </span>
  );
}

function MapLegend({ title = "Legend", groups = [] }) {
  const [open, setOpen] = useState(startsOpen);

  return (
    <section className={`mx-legend ${open ? "is-open" : ""}`} aria-label={`${title} legend`}>
      <button
        type="button"
        className="mx-legend-toggle"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="t-label">{open ? title : "Legend"}</span>
        <Icon name={open ? "chevron-down" : "chevron-up"} size="xs" />
      </button>

      {open && (
        <div className="mx-legend-body">
          {groups.map((group, index) => (
            <div key={group.title || index} className="mx-legend-group">
              {group.title && <p className="mx-legend-group-title">{group.title}</p>}
              <ul className="mx-legend-list" role="list">
                {group.items.map((item) => (
                  <li key={item.key} className="mx-legend-item">
                    <Swatch item={item} />
                    {item.label}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default MapLegend;