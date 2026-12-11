import { useEffect } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";

/* ==========================================================================
   Base map  (Redesign R6)
   OpenStreetMap tiles through React Leaflet. Used by the resource map, the
   hazard map, both details pages and the location picker.

   Props:
     center      - [lat, lng] the map starts on (default: Dhaka, or the .env values)
     zoom        - starting zoom level
     focus       - { latitude, longitude, zoom?, offsetY? } fly here whenever it changes.
                   offsetY (pixels) moves the point up, so it stays visible above
                   a bottom sheet on phones.
     zoomControl - false hides Leaflet's own +/- buttons (the map pages draw their own)
     label       - name of the map read out by screen readers
     className   - size of the map comes from this class
     children    - markers, layers and controls
   ========================================================================== */

function coordinate(raw, limit, fallback) {
  const value = Number(raw);
  return raw != null && String(raw).trim() !== "" && Number.isFinite(value) && Math.abs(value) <= limit ? value : fallback;
}

export const DEFAULT_MAP_CENTER = [
  coordinate(import.meta.env.VITE_MAP_DEFAULT_LAT, 90, 23.7808),
  coordinate(import.meta.env.VITE_MAP_DEFAULT_LNG, 180, 90.3992),
];
export const DEFAULT_MAP_ZOOM = 12;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Moves the map when `focus` changes (a list item was picked, "Locate me" was pressed...).
function FocusController({ focus }) {
  const map = useMap();

  useEffect(() => {
    if (!focus) return;
    const zoom = Math.max(map.getZoom(), focus.zoom ?? 15);
    let target = [focus.latitude, focus.longitude];

    // Shift the target down by offsetY, so the point itself ends up offsetY pixels higher.
    if (focus.offsetY) {
      const point = map.project(target, zoom).add([0, focus.offsetY]);
      const shifted = map.unproject(point, zoom);
      target = [shifted.lat, shifted.lng];
    }

    if (prefersReducedMotion()) {
      map.setView(target, zoom, { animate: false });
    } else {
      map.flyTo(target, zoom, { duration: 0.8 });
    }
  }, [focus, map]);

  return null;
}

// Leaflet measures its box only once. When a side panel opens or the screen turns,
// the box changes size, so tell Leaflet to measure again.
function ResizeWatcher() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  return null;
}

function MapView({
  center = DEFAULT_MAP_CENTER,
  zoom = DEFAULT_MAP_ZOOM,
  focus = null,
  zoomControl = true,
  label = "Map",
  className = "",
  children,
}) {
  return (
    <div className={`map-view ${className}`} role="region" aria-label={label}>
      <MapContainer
        center={center}
        zoom={zoom}
        zoomControl={zoomControl}
        scrollWheelZoom
        className="map-view-canvas"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <FocusController focus={focus} />
        <ResizeWatcher />
        {children}
      </MapContainer>
    </div>
  );
}

export default MapView;