import { createElement, useEffect, useRef, useState } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import Icon from "../common/Icon.jsx";
import LocateMeButton from "./LocateMeButton.jsx";

/* ==========================================================================
   Map controls  (Redesign R6)
   One compact column in the top-right corner of the map:
     zoom in / zoom out, locate me, show everything, and (optional) map layers.
   Rendered inside MapView, so it can talk to the Leaflet map directly.

   Props:
     geoStatus  - GEO_STATUS from useGeolocation (for the locate button)
     onLocate   - called when "Locate me" is pressed
     fitPoints  - [[lat, lng], ...] that "Show all" zooms out to (usually the visible markers)
     layers     - optional [{ id, label, checked, onChange(checked), hint }] extra layers

   The checkbox in the layers menu is made with React's createElement("input", ...)
   instead of a JSX tag. The result on screen is exactly the same.
   ========================================================================== */

// Stops a click or scroll on the controls from also moving the map underneath.
function useLeafletIsolation(ref) {
  useEffect(() => {
    if (!ref.current) return;
    L.DomEvent.disableClickPropagation(ref.current);
    L.DomEvent.disableScrollPropagation(ref.current);
  }, [ref]);
}

function LayersMenu({ layers }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  // Close the menu with Escape or a click anywhere else.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointer = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const activeCount = layers.filter((layer) => layer.checked).length;

  return (
    <div className="mx-layers" ref={wrapperRef}>
      <button
        type="button"
        className={`mx-ctl ${activeCount ? "is-active" : ""}`}
        aria-expanded={open}
        aria-controls="mx-layers-menu"
        aria-label="Map layers"
        title="Map layers"
        onClick={() => setOpen((current) => !current)}
      >
        <Icon name="layers" />
      </button>

      {open && (
        <div id="mx-layers-menu" className="mx-layers-menu" role="group" aria-label="Map layers">
          <p className="t-label">Also show on this map</p>
          {layers.map((layer) => (
            <label key={layer.id} className="form-check mx-layers-option">
              {createElement("input", {
                type: "checkbox",
                checked: layer.checked,
                onChange: (event) => layer.onChange(event.target.checked),
              })}
              <span>
                <span className="mx-layers-name">{layer.label}</span>
                {layer.hint && <span className="mx-layers-hint">{layer.hint}</span>}
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function MapControls({ geoStatus, onLocate, fitPoints = [], layers = [] }) {
  const map = useMap();
  const ref = useRef(null);
  useLeafletIsolation(ref);

  const showAll = () => {
    if (fitPoints.length === 0) return;
    if (fitPoints.length === 1) {
      map.flyTo(fitPoints[0], 15, { duration: 0.6 });
      return;
    }
    map.flyToBounds(L.latLngBounds(fitPoints), { padding: [48, 48], maxZoom: 15, duration: 0.6 });
  };

  return (
    <div className="mx-controls" ref={ref}>
      <div className="mx-ctl-group" role="group" aria-label="Zoom">
        <button
          type="button"
          className="mx-ctl"
          onClick={() => map.zoomIn()}
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Icon name="plus" />
        </button>
        <button
          type="button"
          className="mx-ctl"
          onClick={() => map.zoomOut()}
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Icon name="minus" />
        </button>
      </div>

      <div className="mx-ctl-group">
        <LocateMeButton status={geoStatus} onLocate={onLocate} />
        <button
          type="button"
          className="mx-ctl"
          onClick={showAll}
          disabled={fitPoints.length === 0}
          aria-label="Show all results on the map"
          title="Show all results"
        >
          <Icon name="map" />
        </button>
      </div>

      {layers.length > 0 && <LayersMenu layers={layers} />}
    </div>
  );
}

export default MapControls;