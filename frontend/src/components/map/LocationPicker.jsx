import { useState } from "react";
import { Marker, useMapEvents } from "react-leaflet";
import useGeolocation, { GEO_STATUS } from "../../hooks/useGeolocation.js";
import { getHazardIcon, getResourceIcon } from "../../utils/mapIcons.js";
import { formatCoordinates } from "../../utils/formatters.js";
import MapView from "./MapView.jsx";
import Icon from "../common/Icon.jsx";

// The database stores coordinates as DECIMAL(9,6), so we keep 6 decimal places.
const roundCoordinate = (value) => Math.round(value * 1e6) / 1e6;

const toLocation = (latitude, longitude) => ({
  latitude: roundCoordinate(latitude),
  longitude: roundCoordinate(longitude),
});

// Listens for clicks on the map and passes the clicked point up.
function ClickToPick({ disabled, onPick }) {
  useMapEvents({
    click(event) {
      if (!disabled) onPick(toLocation(event.latlng.lat, event.latlng.lng));
    },
  });
  return null;
}

// Map for choosing a location: click the map, drag the pin, or use the device's location.
// Used by the Report Hazard form and the admin resource form.
//
// Props:
//   id         - id of the outer element (the form moves focus here when the location is missing)
//   label      - heading shown above the map
//   value      - { latitude, longitude } or null when nothing is chosen yet
//   onChange   - called with { latitude, longitude } (6 decimal places) or null when cleared
//   markerIcon - marker_icon key, so the pin shows the chosen hazard type or resource category
//   pinType    - "hazard" (default) or "resource": which set of pins markerIcon belongs to
//   helpText   - optional hint under the label (the default one talks about hazards)
//   mapLabel   - name of the map read out by screen readers
//   error      - message shown in red under the map
//   required   - adds the red * after the label
//   disabled   - true while the form is submitting
function LocationPicker({
  id,
  label = "Location",
  value = null,
  onChange,
  markerIcon = "",
  pinType = "hazard",
  helpText = "Click the map where the hazard is, or use your current location. You can drag the pin to adjust it.",
  mapLabel = "Map for choosing the hazard location",
  error = "",
  required = false,
  disabled = false,
}) {
  const { status, error: geoError, requestLocation } = useGeolocation({ autoLocate: false });
  // Start on the chosen point when there already is one (e.g. editing a resource).
  const [focus, setFocus] = useState(() => (value ? { ...value, zoom: 15 } : null));
  const locating = status === GEO_STATUS.LOCATING;
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;

  const useMyLocation = async () => {
    const position = await requestLocation();
    if (position) {
      const location = toLocation(position.latitude, position.longitude);
      onChange(location);
      setFocus({ ...location, zoom: 16 });
    }
  };

  // The pin can be dragged to fine-tune the point.
  const markerEvents = {
    dragend(event) {
      const point = event.target.getLatLng();
      onChange(toLocation(point.lat, point.lng));
    },
  };

  return (
    <div
      id={id}
      className={`form-group location-picker ${error ? "is-invalid" : ""}`}
      tabIndex={-1}
      aria-describedby={error ? errorId : helpId}
    >
      <p className={`form-label ${required ? "form-label-required" : ""}`}>{label}</p>
      <p id={helpId} className="form-help">
        {helpText}
      </p>

      <div className="location-picker-frame">
        <MapView focus={focus} label={mapLabel} className="location-picker-map">
          <ClickToPick disabled={disabled} onPick={onChange} />
          {value && (
            <Marker
              position={[value.latitude, value.longitude]}
              icon={
                pinType === "resource" ? getResourceIcon(markerIcon, true) : getHazardIcon(markerIcon, true)
              }
              draggable={!disabled}
              eventHandlers={markerEvents}
              title="Chosen location"
              alt="Chosen location"
            />
          )}
        </MapView>
      </div>

      <div className="location-picker-bar">
        <p className={`location-picker-value ${value ? "is-set" : ""}`} aria-live="polite">
          <Icon name={value ? "pin" : "locate"} size="xs" className="location-picker-value-icon" />
          {value ? (
            <>
              <span className="location-picker-value-label">Selected</span>{" "}
              <span className="location-picker-coords">{formatCoordinates(value.latitude, value.longitude)}</span>
            </>
          ) : (
            "No location selected yet."
          )}
        </p>
        <div className="btn-group">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={useMyLocation}
            disabled={disabled || locating || status === GEO_STATUS.UNSUPPORTED}
            aria-busy={locating || undefined}
          >
            {locating ? <span className="spinner spinner-sm" aria-hidden="true" /> : <Icon name="locate" />}
            {locating ? "Finding you..." : "Use my current location"}
          </button>
          {value && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onChange(null)}
              disabled={disabled}
            >
              <Icon name="close" />
              Clear
            </button>
          )}
        </div>
      </div>

      {geoError && <p className="form-help location-picker-geo-error">{geoError}</p>}
      {error && (
        <p id={errorId} className="form-error">
          {error}
        </p>
      )}
    </div>
  );
}

export default LocationPicker;