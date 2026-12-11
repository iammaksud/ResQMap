import { useCallback, useEffect, useState } from "react";

// Possible states of the location request.
export const GEO_STATUS = {
  IDLE: "idle", // not asked yet
  LOCATING: "locating", // waiting for the browser
  SUCCESS: "success", // we have a position
  DENIED: "denied", // the user (or the browser) blocked location access
  UNAVAILABLE: "unavailable", // the device could not work out a position
  TIMEOUT: "timeout", // it took too long
  UNSUPPORTED: "unsupported", // this browser has no location feature
};

const GEO_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 10000, // give up after 10 seconds
  maximumAge: 60000, // a position up to 1 minute old is fine
};

const isSupported = () => typeof navigator !== "undefined" && "geolocation" in navigator;

// Turns a browser error into a status and a friendly message.
function describeError(error) {
  if (error.code === 1) {
    // Browsers only allow location on https:// pages or on localhost.
    if (typeof window !== "undefined" && window.isSecureContext === false) {
      return {
        status: GEO_STATUS.DENIED,
        message:
          "Your browser only shares location on secure pages (https) or on localhost, so it was blocked here.",
      };
    }
    return {
      status: GEO_STATUS.DENIED,
      message:
        "Location permission was denied. The map still works, but distances are hidden. To use your location, allow it in your browser's site settings and press Locate me again.",
    };
  }
  if (error.code === 3) {
    return {
      status: GEO_STATUS.TIMEOUT,
      message: "Finding your location took too long. Check that location is turned on and try again.",
    };
  }
  return {
    status: GEO_STATUS.UNAVAILABLE,
    message: "Your location could not be found right now. Please try again in a moment.",
  };
}

// Gets the user's current position from the browser.
//
// Usage:
//   const { status, position, error, requestLocation } = useGeolocation();
//   position = { latitude, longitude, accuracy } once status is "success", otherwise null.
//   requestLocation() asks the browser (this shows the permission prompt the first time)
//   and returns a Promise with the new position, or null if it failed.
//
// autoLocate: if true and the user ALREADY allowed location for this site,
// the position is fetched straight away. We never show the permission prompt
// on page load; only when the user presses a button.
function useGeolocation({ autoLocate = true } = {}) {
  const [state, setState] = useState(() => ({
    status: isSupported() ? GEO_STATUS.IDLE : GEO_STATUS.UNSUPPORTED,
    position: null,
    error: isSupported() ? "" : "Your browser does not support location, so distances cannot be shown.",
  }));

  const requestLocation = useCallback(() => {
    if (!isSupported()) return Promise.resolve(null);

    // Keep the old position (if any) on screen while a new one is found.
    setState((current) => ({ ...current, status: GEO_STATUS.LOCATING, error: "" }));

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (result) => {
          const position = {
            latitude: result.coords.latitude,
            longitude: result.coords.longitude,
            accuracy: result.coords.accuracy, // metres
          };
          setState({ status: GEO_STATUS.SUCCESS, position, error: "" });
          resolve(position);
        },
        (error) => {
          const { status, message } = describeError(error);
          setState({ status, position: null, error: message });
          resolve(null);
        },
        GEO_OPTIONS
      );
    });
  }, []);

  // Only locate automatically when permission was already granted earlier.
  useEffect(() => {
    if (!autoLocate || !isSupported() || !navigator.permissions?.query) return undefined;
    let cancelled = false;

    navigator.permissions
      .query({ name: "geolocation" })
      .then((permission) => {
        if (!cancelled && permission.state === "granted") requestLocation();
      })
      .catch(() => {
        // Some browsers cannot answer this question. The Locate me button still works.
      });

    return () => {
      cancelled = true;
    };
  }, [autoLocate, requestLocation]);

  return { ...state, requestLocation };
}

export default useGeolocation;