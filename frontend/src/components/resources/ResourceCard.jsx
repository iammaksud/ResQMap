import { getResourceMarkerStyle, resourceCategoryClass } from "../../utils/mapIcons.js";
import { formatDistance } from "../../utils/formatters.js";
import Icon from "../common/Icon.jsx";

/* One row in the resource list on the map page  (Redesign R6)
   A dense row instead of a card: category icon, name, area, distance.
   The selected row gets a burgundy bar on the left.

   Props:
     resource - resource object (distance_km is shown when known)
     selected - true for the place open in the details view
     onSelect - called with the resource */
function ResourceCard({ resource, selected = false, onSelect }) {
  const style = getResourceMarkerStyle(resource.marker_icon);
  const distance = formatDistance(resource.distance_km);

  return (
    <button
      type="button"
      className={`mx-row ${resourceCategoryClass(resource.marker_icon)} ${selected ? "is-selected" : ""}`}
      onClick={() => onSelect(resource)}
      aria-current={selected ? "true" : undefined}
    >
      <span className="mx-row-icon mx-swatch-round" aria-hidden="true">
        <Icon name={style.icon} size="xs" strokeWidth={2} />
      </span>
      <span className="mx-row-text">
        <span className="mx-row-title">{resource.name}</span>
        <span className="mx-row-meta">
          {resource.category_name}
          {resource.address ? ` / ${resource.address}` : ""}
        </span>
      </span>
      {distance ? (
        <span className="mx-row-aside t-data">{distance}</span>
      ) : (
        <Icon name="chevron-right" size="xs" className="mx-row-chevron" />
      )}
    </button>
  );
}

export default ResourceCard;