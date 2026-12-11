import { useEffect, useRef } from "react";
import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { Marker, Popup, useMap } from "react-leaflet";
import { hazardDetailsPath } from "../../routes/paths.js";
import { HAZARD_STATUS_LABELS } from "../../utils/constants.js";
import { formatDateTime } from "../../utils/formatters.js";
import { getHazardIcon, HAZARD_STATUS_TONES } from "../../utils/mapIcons.js";

/* Map marker for one hazard report: a diamond in the hazard colour with a
   small status dot. Outdated reports are drawn grey and faded.
   Used on the hazard map, on the resource map (optional layer) and on the
   hazard details page.

   Props:
     report           - hazard report object
     selected         - true = bigger marker, drawn above the others
     openPopupRequest - a number that changes when the popup should open
     onSelect         - called with the report when the marker is pressed
     popupLink        - optional { to, label } to replace the "Open report" link */
function HazardMarker({ report, selected = false, openPopupRequest = 0, onSelect, popupLink = null }) {
  const map = useMap();
  const markerRef = useRef(null);
  const tone = HAZARD_STATUS_TONES[report.status] || "idle";
  const link = popupLink || { to: hazardDetailsPath(report.report_id), label: "Open report" };

  useEffect(() => {
    if (!openPopupRequest) return undefined;
    const open = () => markerRef.current?.openPopup();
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
      position={[report.latitude, report.longitude]}
      icon={getHazardIcon(report.marker_icon, selected, report.status)}
      title={`${report.category_name}, ${HAZARD_STATUS_LABELS[report.status] || report.status}`}
      alt={report.category_name}
      zIndexOffset={selected ? 900 : 100}
      eventHandlers={
        onSelect
          ? {
              click: () => onSelect(report),
              // Enter on a focused marker (keyboard users) selects it too
              keypress: (event) => {
                if (event.originalEvent?.key === "Enter") onSelect(report);
              },
            }
          : undefined
      }
    >
      <Popup className="mx-popup">
        <p className="mx-popup-kicker">Hazard report #{report.report_id}</p>
        <p className="mx-popup-title">{report.category_name}</p>
        <p className="mx-popup-status">
          <span className={`mx-dot mx-tone-${tone}`} aria-hidden="true" />
          {HAZARD_STATUS_LABELS[report.status] || report.status}
          <span className="mx-popup-sep" aria-hidden="true">
            /
          </span>
          {report.confirm_count} confirmed
        </p>
        <p className="mx-popup-meta">Reported {formatDateTime(report.reported_at)}</p>
        <RouterLink to={link.to} className="mx-popup-link">
          {link.label}
        </RouterLink>
      </Popup>
    </Marker>
  );
}

export default HazardMarker;