import { GEO_STATUS } from "../../hooks/useGeolocation.js";
import Icon from "../common/Icon.jsx";

/* "Near me" control for the resource map  (Redesign R6)
   Before the location is known: one button to use it.
   After: the list is sorted by distance and a distance limit can be chosen.

   Props:
     status        - GEO_STATUS from useGeolocation
     radiusKm      - current limit in km, or null for no limit
     onRadiusChange- called with a number or null
     onLocate      - asks the browser for the location
     error         - message from useGeolocation when locating failed */
export const RADIUS_OPTIONS = [null, 1, 2, 5, 10];

function NearbySearchControl({ status, radiusKm, onRadiusChange, onLocate, error = "" }) {
  const located = status === GEO_STATUS.SUCCESS;
  const locating = status === GEO_STATUS.LOCATING;
  const unsupported = status === GEO_STATUS.UNSUPPORTED;

  if (!located) {
    return (
      <div className="mx-near">
        <button
          type="button"
          className="mx-near-btn"
          onClick={onLocate}
          disabled={locating || unsupported}
          aria-busy={locating || undefined}
        >
          {locating ? (
            <span className="spinner spinner-sm" aria-hidden="true" />
          ) : (
            <Icon name="locate" />
          )}
          <span>
            <span className="mx-near-title">{locating ? "Finding your location..." : "Find places near me"}</span>
            <span className="mx-near-hint">
              {unsupported ? "Location is not supported by this browser" : "Sorts the list by distance"}
            </span>
          </span>
        </button>
        {error && !unsupported && (
          <p className="mx-near-error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-near is-located">
      <div className="mx-block-head">
        <p className="t-label" id="mx-radius-label">
          Distance from you
        </p>
        <span className="mx-near-on">
          <span className="mx-dot mx-tone-ok" aria-hidden="true" />
          Location on
        </span>
      </div>
      <div className="segmented mx-radius" role="group" aria-labelledby="mx-radius-label">
        {RADIUS_OPTIONS.map((option) => (
          <button
            key={option ?? "any"}
            type="button"
            className="segmented-option"
            aria-pressed={radiusKm === option}
            onClick={() => onRadiusChange(option)}
          >
            {option === null ? "Any" : `${option} km`}
          </button>
        ))}
      </div>
    </div>
  );
}

export default NearbySearchControl;