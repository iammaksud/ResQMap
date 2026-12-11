import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { hazardDetailsPath } from "../../routes/paths.js";
import { formatCoordinates, formatDateTime } from "../../utils/formatters.js";
import HazardStatusBadge from "./HazardStatusBadge.jsx";

// Summary card for one hazard report.
// Used on the Home page now, and later in hazard lists.
//
// The "report" prop uses the same snake_case field names as the backend:
//   { report_id, category_name, description, latitude, longitude, status, reported_at }
function HazardCard({ report }) {
  return (
    <article className="card card-interactive hazard-card">
      <div className="card-body hazard-card-body">
        <div className="hazard-card-top">
          <h3 className="hazard-card-title">{report.category_name}</h3>
          <HazardStatusBadge status={report.status} />
        </div>

        <p className="hazard-card-description">{report.description}</p>

        <dl className="hazard-card-meta">
          <div>
            <dt>Location</dt>
            <dd>{formatCoordinates(report.latitude, report.longitude)}</dd>
          </div>
          <div>
            <dt>Reported</dt>
            <dd>
              <time dateTime={report.reported_at}>{formatDateTime(report.reported_at)}</time>
            </dd>
          </div>
        </dl>
      </div>

      <div className="hazard-card-footer">
        <RouterLink to={hazardDetailsPath(report.report_id)} className="hazard-card-link">
          View details <span aria-hidden="true">→</span>
        </RouterLink>
      </div>
    </article>
  );
}

export default HazardCard;