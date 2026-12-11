import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import Icon from "../common/Icon.jsx";

// The ResQMap logo: a small wine square with the location-cross mark, then the name.
// Used by the Navbar, the app sidebars and the Footer, so the logo is drawn in one place.
//
// Props:
//   to        - where the logo links to (default: the home page)
//   context   - optional small label after the name, e.g. "Console" in the admin sidebar
//   inverse   - true on dark wine backgrounds (white text)
//   compact   - true shows only the square mark (icon-only sidebar on tablets)
//   className - extra classes
function Brand({ to = PATHS.HOME, context = "", inverse = false, compact = false, className = "" }) {
  const classes = ["brand", inverse ? "brand-inverse" : "", compact ? "brand-compact" : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <RouterLink to={to} className={classes} aria-label={context ? `ResQMap ${context}` : "ResQMap home"}>
      <span className="brand-mark" aria-hidden="true">
        <Icon name="logo" />
      </span>
      <span className="brand-name" aria-hidden="true">
        ResQ<span className="brand-name-accent">Map</span>
      </span>
      {context && (
        <span className="brand-context" aria-hidden="true">
          {context}
        </span>
      )}
    </RouterLink>
  );
}

export default Brand;