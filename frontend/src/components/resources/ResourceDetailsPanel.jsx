import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { resourceDetailsPath } from "../../routes/paths.js";
import { resourceCategoryClass } from "../../utils/mapIcons.js";
import { formatCoordinates, formatDistance } from "../../utils/formatters.js";
import Icon from "../common/Icon.jsx";

// Full information about one resource.
// Used in the map page's side panel and on the resource details page.
//
// Props:
//   resource    - { name, category_name, marker_icon, address, description, contact_info,
//                   latitude, longitude, distance_km }
//   hasLocation - true when the user's location is known (so a distance can be shown)
//   onShowOnMap - optional: moves the map to the resource
//   onClose     - optional: closes the panel
//   hideDetailsLink - true on the resource details page itself (no link to the page you are on)
//   hideHeader  - true when the page already shows the name and category in its own header
function ResourceDetailsPanel({
  resource,
  hasLocation,
  onShowOnMap,
  onClose,
  hideDetailsLink = false,
  hideHeader = false,
}) {
  const distance = formatDistance(resource.distance_km);

  return (
    <article
      className={`card resource-details ${resourceCategoryClass(resource.marker_icon)}`}
      aria-labelledby={hideHeader ? undefined : "resource-details-title"}
      aria-label={hideHeader ? "Resource details" : undefined}
    >
      <div className="resource-details-top">
        <span className="badge badge-success">Available · live record</span>
        <div className="resource-details-actions">
          {!hideDetailsLink && (
            <RouterLink to={resourceDetailsPath(resource.resource_id)} className="btn btn-secondary btn-sm">
              Details page
            </RouterLink>
          )}
          {onShowOnMap && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onShowOnMap(resource)}
            >
              Show on map
            </button>
          )}
          {onClose && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              Close
              <Icon name="close" />
            </button>
          )}
        </div>
      </div>

      {!hideHeader && (
        <header className="resource-details-header">
          <span className="resource-symbol resource-symbol-lg" aria-hidden="true">
            <Icon name={resource.marker_icon || "pin"} size="md" />
          </span>
          <div>
            <p className="resource-details-category">{resource.category_name}</p>
            <h2 id="resource-details-title" className="resource-details-title">
              {resource.name}
            </h2>
          </div>
        </header>
      )}

      <p className="resource-details-description">
        {resource.description || "No description has been added for this resource."}
      </p>

      <dl className="resource-details-list">
        <div>
          <dt>Address</dt>
          <dd>{resource.address || "Address not available"}</dd>
        </div>
        <div>
          <dt>Coordinates</dt>
          <dd>{formatCoordinates(resource.latitude, resource.longitude)}</dd>
        </div>
        <div>
          <dt>Contact</dt>
          <dd>{resource.contact_info || "Not available"}</dd>
        </div>
        <div>
          <dt>Distance</dt>
          <dd>
            {hasLocation && distance
              ? `${distance} from your location`
              : "Share your location to see the distance"}
          </dd>
        </div>
      </dl>
    </article>
  );
}

export default ResourceDetailsPanel;