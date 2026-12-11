import { useLiveData } from "../../context/LiveDataContext.jsx";
import { Link as RouterLink, useParams } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import { RESOURCE_STATUS, RESOURCE_STATUS_BADGES, RESOURCE_STATUS_LABELS } from "../../utils/constants.js";
import { formatCoordinates } from "../../utils/formatters.js";
import Badge from "../../components/common/Badge.jsx";
import Icon from "../../components/common/Icon.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Alert from "../../components/common/Alert.jsx";
import MapView from "../../components/map/MapView.jsx";
import ResourceMarker from "../../components/map/ResourceMarker.jsx";
import ResourceDetailsPanel from "../../components/resources/ResourceDetailsPanel.jsx";


function ResourceDetailsPage() {
  const { resourceId } = useParams(); // the ":resourceId" part of the URL
  const { resource } = useLiveData();

  // The public site only shows available resources, like the public API.
  if (!resource || resource.status !== RESOURCE_STATUS.AVAILABLE) {
    return (
      <div className="detail">
        <div className="container detail-missing">
          <RouterLink to={PATHS.MAP} className="detail-back">
            <Icon name="arrow-left" size="xs" />
            Emergency map
          </RouterLink>
          <EmptyState
            icon="pin"
            title="Resource not found"
            message={`There is no available resource with the number "${resourceId}". It may have been removed.`}
            action={
              <RouterLink to={PATHS.MAP} className="btn btn-primary">
                Open the emergency map
              </RouterLink>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <article className="detail" aria-labelledby="resource-page-title">
      {/* Page header: what it is and where */}
      <header className="detail-head">
        <div className="container detail-head-inner">
          <RouterLink to={PATHS.MAP} className="detail-back">
            <Icon name="arrow-left" size="xs" />
            Emergency map
          </RouterLink>

          <div className="detail-title-row">
            <span className="detail-icon" aria-hidden="true">
              <Icon name={resource.marker_icon || "pin"} size="lg" />
            </span>
            <div className="detail-title-text">
              <p className="detail-kicker">
                {resource.category_name} · #{resource.resource_id}
              </p>
              <h1 id="resource-page-title" className="detail-title">
                {resource.name}
              </h1>
            </div>
            <div className="detail-actions">
              <RouterLink to={PATHS.MAP} className="btn btn-secondary">
                <Icon name="map" />
                See it with others on the map
              </RouterLink>
            </div>
          </div>

          <dl className="detail-meta">
            <div>
              <dt>Status</dt>
              <dd>
                <Badge className={RESOURCE_STATUS_BADGES[resource.status]}>
                  {RESOURCE_STATUS_LABELS[resource.status]}
                </Badge>
              </dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{resource.address || "Address not available"}</dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="container detail-body">
        <div className="detail-main">
          <ResourceDetailsPanel resource={resource} hasLocation={false} hideDetailsLink hideHeader />
          <section className="detail-advice" aria-labelledby="resource-advice-title">
            <h2 id="resource-advice-title" className="detail-advice-title">
              Before you go
            </h2>
            <ul className="detail-advice-list">
              <li>Check with the facility before you travel. Opening hours and capacity can change quickly.</li>
              <li>Look at the reported hazards on the map for blocked or flooded roads on the way.</li>
              <li>In a life-threatening emergency, contact your local emergency services first.</li>
            </ul>
          </section>
        </div>

        <aside className="detail-side" aria-label="Map">
          <section className="card detail-map-card" aria-labelledby="resource-map-title">
            <div className="card-header">
              <h2 id="resource-map-title" className="card-title">
                Location on map
              </h2>
              <span className="detail-meta-data">{formatCoordinates(resource.latitude, resource.longitude)}</span>
            </div>
            <MapView
              center={[resource.latitude, resource.longitude]}
              zoom={15}
              label={`Map showing the location of ${resource.name}`}
              className="detail-map"
            >
              <ResourceMarker resource={resource} selected />
            </MapView>
          </section>
        </aside>
      </div>
    </article>
  );
}

export default ResourceDetailsPage;