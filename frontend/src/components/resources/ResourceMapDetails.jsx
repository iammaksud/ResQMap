import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { resourceDetailsPath } from "../../routes/paths.js";
import { RESOURCE_STATUS_BADGES, RESOURCE_STATUS_LABELS } from "../../utils/constants.js";
import { formatCoordinates, formatDistance } from "../../utils/formatters.js";
import { getResourceMarkerStyle, resourceCategoryClass } from "../../utils/mapIcons.js";
import { openStreetMapUrl } from "../../utils/mapHelpers.js";
import Badge from "../common/Badge.jsx";
import Icon from "../common/Icon.jsx";

/* Details of the selected place, shown in the map panel  (Redesign R6)
   Only fields that exist in the resources table are shown. A missing contact
   says "Not provided" instead of inventing one. Directions are not part of the
   project, so "Open in OpenStreetMap" hands over to openstreetmap.org instead.

   Props:
     resource - the selected resource (distance_km when the location is known)
     onBack   - back to the results list
     onCentre - moves the map to the place again */
function ResourceMapDetails({ resource, onBack, onCentre }) {
  const style = getResourceMarkerStyle(resource.marker_icon);
  const distance = formatDistance(resource.distance_km);

  return (
    <article
      className={`mx-detail ${resourceCategoryClass(resource.marker_icon)}`}
      aria-labelledby="mx-resource-title"
    >
      <div className="mx-detail-bar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
          <Icon name="arrow-left" />
          All results
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCentre}>
          <Icon name="locate" />
          Centre on map
        </button>
      </div>

      <header className="mx-detail-head">
        <span className="mx-detail-icon mx-swatch-round" aria-hidden="true">
          <Icon name={style.icon} size="md" strokeWidth={2} />
        </span>
        <div className="mx-detail-heading">
          <p className="mx-detail-kicker">{resource.category_name}</p>
          <h2 id="mx-resource-title" className="mx-detail-title">
            {resource.name}
          </h2>
          <div className="mx-detail-badges">
            {resource.status && (
              <Badge className={RESOURCE_STATUS_BADGES[resource.status]}>
                {RESOURCE_STATUS_LABELS[resource.status] || resource.status}
              </Badge>
            )}
            {distance && (
              <span className="mx-detail-distance t-data">
                <Icon name="distance" size="xs" />
                {distance} away
              </span>
            )}
          </div>
        </div>
      </header>

      {resource.description && <p className="mx-detail-text">{resource.description}</p>}

      <dl className="dl mx-detail-dl">
        <div>
          <dt>Address</dt>
          <dd>{resource.address || "Not provided"}</dd>
        </div>
        <div>
          <dt>Contact</dt>
          <dd>{resource.contact_info || <span className="mx-muted">Not provided</span>}</dd>
        </div>
        <div>
          <dt>Coordinates</dt>
          <dd className="t-data">{formatCoordinates(resource.latitude, resource.longitude)}</dd>
        </div>
        {distance && (
          <div>
            <dt>Distance</dt>
            <dd>
              <span className="t-data">{distance}</span> in a straight line
            </dd>
          </div>
        )}
      </dl>

      <div className="mx-detail-actions">
        <RouterLink to={resourceDetailsPath(resource.resource_id)} className="btn btn-primary btn-sm">
          Full details
          <Icon name="arrow-right" />
        </RouterLink>
        <a
          href={openStreetMapUrl(resource.latitude, resource.longitude)}
          className="btn btn-secondary btn-sm"
          target="_blank"
          rel="noreferrer"
        >
          Open in OpenStreetMap
          <Icon name="external" />
        </a>
      </div>

      <p className="mx-detail-note">
        <Icon name="info" size="xs" />
        Conditions change quickly in an emergency. Check with local authorities before you travel.
      </p>
    </article>
  );
}

export default ResourceMapDetails;