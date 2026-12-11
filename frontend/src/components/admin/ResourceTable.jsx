import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { adminResourceEditPath } from "../../routes/paths.js";
import { RESOURCE_STATUS_BADGES, RESOURCE_STATUS_LABELS } from "../../utils/constants.js";
import { formatCoordinates } from "../../utils/formatters.js";
import { formatShortDate } from "../../utils/adminHelpers.js";
import { getResourceMarkerStyle, resourceCategoryClass } from "../../utils/mapIcons.js";
import Badge from "../common/Badge.jsx";
import Icon from "../common/Icon.jsx";

// Table of emergency resources for the admin "Emergency resources" page (Redesign R7).
// Desktop (1024px and wider): a ruled table. Phones and tablets: each row becomes a
// compact block with labelled values (the .con-table rules in styles/admin.css, which
// read each cell's data-label).
//
// Props:
//   resources - [{ resource_id, name, category_name, marker_icon, address, latitude, longitude,
//                  contact_info, status, updated_at }]
//   onView    - called with the resource when "Details" is pressed
//   onDelete  - called with the resource when "Delete" is pressed
function ResourceTable({ resources, onView, onDelete }) {
  return (
    <div className="table-wrapper con-table-wrap">
      <table className="table con-table">
        <caption className="sr-only">Emergency resources</caption>
        <thead>
          <tr>
            <th scope="col">Resource</th>
            <th scope="col">Address</th>
            <th scope="col">Contact</th>
            <th scope="col">Status</th>
            <th scope="col">Updated</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {resources.map((resource) => {
            const style = getResourceMarkerStyle(resource.marker_icon);
            return (
              <tr key={resource.resource_id}>
                <td className="con-cell-title">
                  <span className="con-entity">
                    <span
                      className={`mx-swatch-round con-swatch ${resourceCategoryClass(resource.marker_icon)}`}
                      aria-hidden="true"
                    >
                      <Icon name={style.icon} size="xs" strokeWidth={2} />
                    </span>
                    <span className="con-entity-text">
                      <button type="button" className="con-entity-name" onClick={() => onView(resource)}>
                        {resource.name}
                      </button>
                      <span className="con-entity-desc">
                        {resource.category_name}
                        <span className="con-entity-id"> · ID {resource.resource_id}</span>
                      </span>
                    </span>
                  </span>
                </td>
                <td data-label="Address" className="con-cell-wide">
                  <span className="con-stack">
                    <span>{resource.address}</span>
                    <span className="con-data con-muted">
                      {formatCoordinates(resource.latitude, resource.longitude)}
                    </span>
                  </span>
                </td>
                <td data-label="Contact">
                  {resource.contact_info || <span className="con-muted">Not provided</span>}
                </td>
                <td data-label="Status">
                  <Badge className={RESOURCE_STATUS_BADGES[resource.status]}>
                    {RESOURCE_STATUS_LABELS[resource.status] || resource.status}
                  </Badge>
                  {!resource.is_active && <span className="badge badge-neutral">Inactive</span>}
                </td>
                <td data-label="Updated" className="con-data con-nowrap">
                  <time dateTime={resource.updated_at}>{formatShortDate(resource.updated_at)}</time>
                </td>
                <td className="con-cell-actions">
                  <div className="con-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onView(resource)}
                      aria-label={`Details of ${resource.name}`}
                      title="Details"
                    >
                      <Icon name="eye" />
                      <span className="con-action-text">Details</span>
                    </button>
                    <RouterLink
                      to={adminResourceEditPath(resource.resource_id)}
                      className="btn btn-outline btn-sm"
                      aria-label={`Edit ${resource.name}`}
                      title="Edit"
                    >
                      <Icon name="edit" />
                      <span className="con-action-text">Edit</span>
                    </RouterLink>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      onClick={() => onDelete(resource)}
                      aria-label={`Delete ${resource.name}`}
                      title="Delete"
                    >
                      <Icon name="trash" />
                      <span className="con-action-text">Delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default ResourceTable;