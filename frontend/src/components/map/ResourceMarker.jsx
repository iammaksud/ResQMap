import { useEffect, useRef } from "react";
import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { Marker, Popup, useMap } from "react-leaflet";
import { resourceDetailsPath } from "../../routes/paths.js";
import { getResourceIcon, getResourceMarkerStyle } from "../../utils/mapIcons.js";
import { formatDistance } from "../../utils/formatters.js";

/* Map pin for one resource, with a short popup.
   Used on the resource map and on the resource details page.

   Props:
     resource         - resource object (needs latitude, longitude, name, marker_icon...)
     selected         - true = bigger pin with a burgundy ring, drawn above the others
     openPopupRequest - a number that changes when the popup should open
                        (after the map has finished flying to the pin)
     onSelect         - called with the resource when the pin is pressed */
function ResourceMarker({ resource, selected = false, openPopupRequest = 0, onSelect }) {
  const map = useMap();
  const markerRef = useRef(null);
  const style = getResourceMarkerStyle(resource.marker_icon);
  const distance = formatDistance(resource.distance_km);

  useEffect(() => {
    if (!openPopupRequest) return undefined;
    const open = () => markerRef.current?.openPopup();
    // Open once the fly animation ends; the timer covers a map that did not need to move.
    map.once("moveend", open);
    const timer = window.setTimeout(open, 1000);
    return () => {
      map.off("moveend", open);
      window.clearTimeout(timer);
    };
  }, [openPopupRequest, map]);

  return (
    <Marker
      ref={markerRef}
      position={[resource.latitude, resource.longitude]}
      icon={getResourceIcon(resource.marker_icon, selected)}
      title={`${resource.name} (${style.label})`}
      alt={resource.name}
      zIndexOffset={selected ? 800 : 0}
      eventHandlers={
        onSelect
          ? {
              click: () => onSelect(resource),
              // Enter on a focused marker (keyboard users) selects it too
              keypress: (event) => {
                if (event.originalEvent?.key === "Enter") onSelect(resource);
              },
            }
          : undefined
      }
    >
      <Popup className="mx-popup">
        <p className="mx-popup-kicker">{resource.category_name}</p>
        <p className="mx-popup-title">{resource.name}</p>
        {resource.address && <p className="mx-popup-meta">{resource.address}</p>}
        {distance && <p className="mx-popup-meta t-data">{distance} away</p>}
        <RouterLink to={resourceDetailsPath(resource.resource_id)} className="mx-popup-link">
          Full details
        </RouterLink>
      </Popup>
    </Marker>
  );
}

export default ResourceMarker;