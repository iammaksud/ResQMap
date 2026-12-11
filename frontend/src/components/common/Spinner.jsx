// Loading indicator built on the .spinner / .loading-state classes in index.css.
//
// Usage:
//   <Spinner />                          -> small spinner only
//   <Spinner size="lg" label="Loading map..." />   -> centred spinner with text
//   <Spinner fullScreen />               -> centred in the page (used by route guards)
//
// size: "sm" | "md" | "lg"
function Spinner({ size = "md", label = "", fullScreen = false, className = "" }) {
  const sizeClass = size === "sm" ? "spinner-sm" : size === "lg" ? "spinner-lg" : "";
  const ring = <span className={`spinner ${sizeClass}`} aria-hidden="true" />;

  // Spinner alone (for example inside a button)
  if (!label && !fullScreen) {
    return (
      <span role="status" className={`inline-flex ${className}`}>
        {ring}
        <span className="sr-only">Loading</span>
      </span>
    );
  }

  // Spinner with a message, centred in its area
  return (
    <div
      role="status"
      aria-live="polite"
      className={`loading-state ${fullScreen ? "loading-screen" : ""} ${className}`}
    >
      {ring}
      <span>{label || "Loading..."}</span>
    </div>
  );
}

export default Spinner;