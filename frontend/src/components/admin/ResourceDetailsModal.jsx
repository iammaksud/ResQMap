import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { Marker } from "react-leaflet";
import { PATHS, adminResourceEditPath } from "../../routes/paths.js";
import { RESOURCE_STATUS, RESOURCE_STATUS_BADGES, RESOURCE_STATUS_LABELS } from "../../utils/constants.js";
import { formatCoordinates, formatDateTime } from "../../utils/formatters.js";
import { getResourceIcon, getResourceMarkerStyle, resourceCategoryClass } from "../../utils/mapIcons.js";
import Modal from "../common/Modal.jsx";
import Badge from "../common/Badge.jsx";
import Icon from "../common/Icon.jsx";
import MapView from "../map/MapView.jsx";

// Read-only details of one emergency resource, opened from the resource table (Redesign R7).
// Shows every stored field, a small map of the location and links to edit it or
// see it on the public map.
//
// Props:
//   resource - the resource to show, or null (closed)
//   onClose  - closes the window
//   onDelete - called with the resource when "Delete" is pressed
function ResourceDetailsModal({ resource, onClose, onDelete }) {
  const open = resource !== null;
  const style = resource ? getResourceMarkerStyle(resource.marker_icon) : null;
  const available = resource?.is_active && resource?.status === RESOURCE_STATUS.AVAILABLE;

  return (
    <Modal
      open={open}
      size="md"
      title={resource ? resource.name : ""}
      onClose={onClose}
      footer={
        resource && (
          <>
            <button
              type="button"
              className="btn btn-danger-ghost con-modal-left"
              onClick={() => onDelete(resource)}
            >
              <Icon name="trash" />
              Delete
            </button>
            {available && (
              <RouterLink
                to={`${PATHS.MAP}?resource=${resource.resource_id}`}
                className="btn btn-secondary"
              >
                <Icon name="map" />
                Open on map
              </RouterLink>
            )}
            <RouterLink to={adminResourceEditPath(resource.resource_id)} className="btn btn-primary">
              <Icon name="edit" />
              Edit resource
            </RouterLink>
          </>
        )
      }
    >
      {resource && (
        <div className="con-detail">
          <div className="con-detail-head">
            <span
              className={`mx-swatch-round con-swatch-lg ${resourceCategoryClass(resource.marker_icon)}`}
              aria-hidden="true"
            >
              <Icon name={style.icon} size="sm" strokeWidth={2} />
            </span>
            <div className="con-detail-head-text">
              <p className="con-detail-kicker">{resource.category_name}</p>
              <Badge className={RESOURCE_STATUS_BADGES[resource.status]}>
                {RESOURCE_STATUS_LABELS[resource.status] || resource.status}
              </Badge>
            </div>
          </div>

          {!available && (
            <p className="con-detail-note">
              <Icon name="eye-off" size="xs" />
              Inactive or unavailable resources are hidden from the public map.
            </p>
          )}

          <MapView
            center={[resource.latitude, resource.longitude]}
            zoom={15}
            zoomControl={false}
            label={`Map showing where ${resource.name} is`}
            className="con-detail-map"
          >
            <Marker
              position={[resource.latitude, resource.longitude]}
              icon={getResourceIcon(resource.marker_icon, true)}
              interactive={false}
              keyboard={false}
            />
          </MapView>

          <dl className="dl con-detail-list">
            <div>
              <dt>Address</dt>
              <dd>{resource.address}</dd>
            </div>
            <div>
              <dt>Coordinates</dt>
              <dd className="con-data">{formatCoordinates(resource.latitude, resource.longitude)}</dd>
            </div>
            <div>
              <dt>Contact</dt>
              <dd>{resource.contact_info || <span className="con-muted">Not provided</span>}</dd>
            </div>
            <div>
              <dt>Description</dt>
              <dd>{resource.description || <span className="con-muted">No description</span>}</dd>
            </div>
            <div>
              <dt>Resource ID</dt>
              <dd className="con-data">{resource.resource_id}</dd>
            </div>
            <div><dt>Activation</dt><dd>{resource.is_active ? "Active" : "Inactive"}</dd></div>
            <div><dt>Created by</dt><dd>Account #{resource.created_by}</dd></div>
            <div><dt>Updated by</dt><dd>Account #{resource.updated_by}</dd></div>
            <div>
              <dt>Added</dt>
              <dd>
                <time dateTime={resource.created_at}>{formatDateTime(resource.created_at)}</time>
              </dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>
                <time dateTime={resource.updated_at}>{formatDateTime(resource.updated_at)}</time>
              </dd>
            </div>
          </dl>
        </div>
      )}
    </Modal>
  );
}

export default ResourceDetailsModal;