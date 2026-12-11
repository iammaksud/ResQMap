import { GEO_STATUS } from "../../hooks/useGeolocation.js";
import Icon from "../common/Icon.jsx";

// "Locate me" button in the map's control column (components/map/MapControls.jsx).
// The parent asks the browser for the position (hooks/useGeolocation.js) and moves the map.
//
// Props:
//   status   - GEO_STATUS value from useGeolocation
//   onLocate - called when the button is pressed
function LocateMeButton({ status, onLocate }) {
  const locating = status === GEO_STATUS.LOCATING;
  const located = status === GEO_STATUS.SUCCESS;
  const unsupported = status === GEO_STATUS.UNSUPPORTED;

  const label = unsupported
    ? "Location is not supported by this browser"
    : locating
      ? "Finding your location"
      : located
        ? "Show my location"
        : "Use my location";

  return (
    <button
      type="button"
      className={`mx-ctl ${located ? "is-active" : ""}`}
      onClick={onLocate}
      disabled={locating || unsupported}
      aria-label={label}
      title={label}
      aria-busy={locating || undefined}
    >
      {locating ? <span className="spinner spinner-sm" aria-hidden="true" /> : <Icon name="locate" />}
    </button>
  );
}

export default LocateMeButton;