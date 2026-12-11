import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { getClusterIcon } from "../../utils/mapIcons.js";

/* ==========================================================================
   Marker clustering  (Redesign R6)
   Groups markers that would overlap on screen into one numbered circle.
   Pressing a circle zooms in until its markers separate.

   Written here (about 80 lines) instead of adding a clustering library:
   the maps hold tens of points, so a simple pass over the list is enough.
   When the backend returns thousands of points, swap this for
   leaflet.markercluster; the props can stay the same.

   Props:
     items         - the list of resources or hazard reports
     getKey        - item => unique id
     renderMarker  - item => the normal marker element for one item
     kind          - "resource" | "hazard" (cluster colour)
     keepSeparate  - id that is never put in a cluster (the selected item)
     radius        - markers closer than this many screen pixels are grouped
     maxClusterZoom- from this zoom level on, nothing is grouped
   ========================================================================== */

function buildClusters(map, items, getKey, keepSeparate, radius) {
  const zoom = map.getZoom();
  const clusters = [];

  items.forEach((item) => {
    const key = getKey(item);
    const point = map.project([item.latitude, item.longitude], zoom);

    if (key === keepSeparate) {
      clusters.push({ id: `single-${key}`, items: [item], point });
      return;
    }

    // Join the first group whose first point is close enough.
    const near = clusters.find(
      (cluster) =>
        cluster.groupable && cluster.point.distanceTo(point) <= radius
    );
    if (near) {
      near.items.push(item);
    } else {
      clusters.push({ id: `group-${key}`, items: [item], point, groupable: true });
    }
  });

  return clusters;
}

function ClusterMarker({ cluster, kind }) {
  const map = useMap();
  const count = cluster.items.length;
  const bounds = L.latLngBounds(cluster.items.map((item) => [item.latitude, item.longitude]));
  const center = bounds.getCenter();
  const noun = kind === "hazard" ? "hazard reports" : "resources";

  const zoomIn = () => {
    // All points on the same spot: zooming further would never split them.
    if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
      map.flyTo(center, Math.min(map.getZoom() + 3, 19), { duration: 0.6 });
      return;
    }
    map.flyToBounds(bounds, { padding: [64, 64], duration: 0.6 });
  };

  return (
    <Marker
      position={center}
      icon={getClusterIcon(count, kind)}
      title={`${count} ${noun} here. Select to zoom in.`}
      alt={`${count} ${noun}`}
      keyboard
      eventHandlers={{
        click: zoomIn,
        keypress: (event) => {
          if (event.originalEvent?.key === "Enter") zoomIn();
        },
      }}
    />
  );
}

function MarkerClusterLayer({
  items,
  getKey,
  renderMarker,
  kind = "resource",
  keepSeparate = null,
  radius = 44,
  maxClusterZoom = 16,
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());

  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
  });

  const clusters = useMemo(() => {
    if (zoom >= maxClusterZoom) return null;
    return buildClusters(map, items, getKey, keepSeparate, radius);
  }, [map, zoom, items, getKey, keepSeparate, radius, maxClusterZoom]);

  if (!clusters) return items.map((item) => renderMarker(item));

  return clusters.map((cluster) =>
    cluster.items.length === 1 ? (
      renderMarker(cluster.items[0])
    ) : (
      <ClusterMarker key={cluster.id} cluster={cluster} kind={kind} />
    )
  );
}

export default MarkerClusterLayer;