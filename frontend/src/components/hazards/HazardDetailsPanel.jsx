import ReportImage from "./ReportImage.jsx";
import { hazardCategoryClass } from "../../utils/mapIcons.js";
import { formatCoordinates, formatDateTime, formatMonthYear } from "../../utils/formatters.js";
import HazardStatusBadge from "./HazardStatusBadge.jsx";
import ReliabilityBadge from "./ReliabilityBadge.jsx";
import Icon from "../common/Icon.jsx";

// Main information about one hazard report: type, status, location, date and time,
// reporter, description and photos.
// Used on the public Hazard Details page and the admin Review Hazard page.
//
// Props:
//   report      - report with reporter and images returned by the API
//   reliability - current reliability level (can change after a vote)
//   isOwnReport - true when the logged-in user reported it
//   hideHeader  - true when the page already shows the type, status and reliability
//                 in its own header (the public Hazard Details page)
function HazardDetailsPanel({ report, reliability, isOwnReport = false, hideHeader = false }) {
  return (
    <section
      className="card hazard-details"
      aria-labelledby={hideHeader ? undefined : "hazard-details-title"}
      aria-label={hideHeader ? "Report details" : undefined}
    >
      <div className="card-body hazard-details-body">
        {!hideHeader && (
          <div className="hazard-details-top">
            <span
              className={`resource-symbol resource-symbol-lg ${hazardCategoryClass(report.marker_icon)}`}
              aria-hidden="true"
            >
              <Icon name={report.marker_icon || "hazard"} size="md" />
            </span>
            <div className="hazard-details-heading">
              <p className="hazard-details-kicker">Hazard type</p>
              <h2 id="hazard-details-title" className="hazard-details-title">
                {report.category_name}
              </h2>
              <div className="hazard-details-badges">
                <HazardStatusBadge status={report.status} />
                <ReliabilityBadge level={reliability} />
              </div>
            </div>
          </div>
        )}

        <div className="hazard-details-section">
          <h3 className="hazard-details-subtitle">Description</h3>
          <p className="hazard-details-description">{report.description}</p>
        </div>

        <dl className="hazard-details-list">
          <div>
            <dt>Location</dt>
            <dd>{formatCoordinates(report.latitude, report.longitude)}</dd>
          </div>
          <div>
            <dt>Reported on</dt>
            <dd>
              <time dateTime={report.reported_at}>{formatDateTime(report.reported_at)}</time>
            </dd>
          </div>
          <div>
            <dt>Last updated</dt>
            <dd>
              <time dateTime={report.last_updated_at}>{formatDateTime(report.last_updated_at)}</time>
            </dd>
          </div>
          <div>
            <dt>Current status</dt>
            <dd>
              <HazardStatusBadge status={report.status} />
            </dd>
          </div>
          <div className="hazard-details-reporter">
            <dt>Reported by</dt>
            <dd>
              <span className="reporter">
                <span className="navbar-avatar" aria-hidden="true">
                  {report.reporter.full_name.charAt(0).toUpperCase()}
                </span>
                <span>
                  <span className="reporter-name">
                    {report.reporter.full_name}
                    {isOwnReport && " (you)"}
                  </span>
                  <span className="reporter-meta">
                    Registered user · member since {formatMonthYear(report.reporter.created_at)}
                  </span>
                </span>
              </span>
            </dd>
          </div>
        </dl>

        <div className="hazard-details-section">
          <h3 className="hazard-details-subtitle">Photos</h3>
          {report.images.length === 0 ? (
            <p className="text-small text-muted">No photos were uploaded with this report.</p>
          ) : (
            <ul className="hazard-gallery">
              {report.images.map((image) => (
                <li key={image.image_id}>
                  <figure className="hazard-gallery-item">
                    <ReportImage reportId={report.report_id} imageId={image.image_id}
                      alt={image.caption || `Photo of the ${report.category_name.toLowerCase()}`} />
                    {image.caption && <figcaption>{image.caption}</figcaption>}
                  </figure>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export default HazardDetailsPanel;