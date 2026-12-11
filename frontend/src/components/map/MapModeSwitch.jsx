import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import Icon from "../common/Icon.jsx";

/* Switch between the two maps on /map  (Redesign R6)
   Resources = /map, Hazards = /map?view=hazards (the "Reported Hazards" link).

   Props:
     current - "resources" | "hazards" */
function MapModeSwitch({ current }) {
  return (
    <nav className="segmented mx-mode" aria-label="Choose a map">
      <RouterLink
        to={PATHS.MAP}
        className="segmented-option"
        aria-current={current === "resources" ? "page" : undefined}
      >
        <Icon name="pin" size="xs" />
        Resources
      </RouterLink>
      <RouterLink
        to={`${PATHS.MAP}?view=hazards`}
        className="segmented-option"
        aria-current={current === "hazards" ? "page" : undefined}
      >
        <Icon name="hazard" size="xs" />
        Hazards
      </RouterLink>
    </nav>
  );
}

export default MapModeSwitch;