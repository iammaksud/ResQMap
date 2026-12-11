import { useEffect, useRef } from "react";
import Icon from "../common/Icon.jsx";

/* ==========================================================================
   Map side panel / bottom sheet  (Redesign R6)

   Large screens: a panel docked beside the map (left or right). The map
   keeps its own space and is never covered.
   Phones (under 768px): a sheet at the bottom of the map with three heights.
     peek - only the header (search) shows, the map is almost fully visible
     half - about half the screen
     full - nearly the whole screen, for long lists and details
   The handle at the top moves between the heights.

   Props:
     id        - id of the panel (for aria-controls)
     label     - name read out by screen readers, e.g. "Resource search and results"
     side      - "left" | "right" (large screens only)
     snap      - "peek" | "half" | "full" (phones only)
     onSnap    - called with the new height
     header    - content that is always visible (search, mode switch)
     title     - short text beside the handle on phones when there is no header
                 (e.g. the open report's type), so a folded sheet still says what it holds
     contentKey- changes when the content changes (list <-> details); the
                 panel then scrolls back to the top
     children  - scrolling content (list or details)
   ========================================================================== */

const NEXT_SNAP = { peek: "half", half: "full", full: "peek" };
const SNAP_LABELS = {
  peek: "Show more of the panel",
  half: "Expand the panel",
  full: "Shrink the panel to show the map",
};

function MapSheet({
  id,
  label,
  side = "left",
  snap = "half",
  onSnap,
  header = null,
  title = "",
  contentKey = "",
  children,
}) {
  const bodyRef = useRef(null);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [contentKey]);

  return (
    <aside id={id} className={`mx-sheet mx-sheet-${side}`} data-snap={snap} aria-label={label}>
      {/* Only visible on phones */}
      <button
        type="button"
        className="mx-sheet-handle"
        onClick={() => onSnap(NEXT_SNAP[snap] || "half")}
        aria-controls={id}
        aria-expanded={snap !== "peek"}
        aria-label={SNAP_LABELS[snap]}
        title={SNAP_LABELS[snap]}
      >
        <span className="mx-sheet-grip" aria-hidden="true" />
        {!header && title && <span className="mx-sheet-title">{title}</span>}
        <Icon name={snap === "full" ? "chevron-down" : "chevron-up"} size="xs" />
      </button>

      {header && <div className="mx-sheet-head">{header}</div>}
      <div className="mx-sheet-body" ref={bodyRef}>
        {children}
      </div>
    </aside>
  );
}

export default MapSheet;