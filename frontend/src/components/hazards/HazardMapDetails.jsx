import ReportImage from "./ReportImage.jsx";
import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { hazardDetailsPath } from "../../routes/paths.js";
import { HAZARD_STATUS } from "../../utils/constants.js";
import { formatCoordinates, formatDateTime, formatDistance } from "../../utils/formatters.js";
import { getHazardMarkerStyle, hazardCategoryClass } from "../../utils/mapIcons.js";
import { openStreetMapUrl, timeAgo } from "../../utils/mapHelpers.js";
import HazardStatusBadge from "./HazardStatusBadge.jsx";
import ReliabilityBadge from "./ReliabilityBadge.jsx";
import Icon from "../common/Icon.jsx";

/* Details of the selected report, shown beside the hazard map  (Redesign R6)
   Everything comes from the report itself; there is no severity field, so
   none is shown. Confirming and flagging happen on the full report page,
   where the signed-in checks already live.

   Photos are drawn with React's createElement("img", ...) instead of a JSX
   tag. The result on screen is exactly the same.

   Props:
     report   - the selected report (distance_km when the location is known)
     onBack   - back to the list
     onCentre - moves the map to the report again
     now      - the time used for "3 hours ago" */
function HazardMapDetails({ report, onBack, onCentre, now }) {
  const style = getHazardMarkerStyle(report.marker_icon);
  const outdated = report.status === HAZARD_STATUS.OUTDATED;
  const distance = formatDistance(report.distance_km);
  const reliability = report.reliability_level || "low";
  const votes = report.confirm_count + report.flag_count;
  const confirmShare = votes > 0 ? Math.round((report.confirm_count / votes) * 100) : 0;
  const latestUpdate = [...(report.updates || [])].sort(
    (a, b) => new Date(b.updated_at) - new Date(a.updated_at)
  )[0];
  const images = report.images || [];

  return (
    <article
      className={`mx-detail mx-detail-hazard ${hazardCategoryClass(report.marker_icon)} ${
        outdated ? "is-faded" : ""
      }`}
      aria-labelledby="mx-hazard-title"
    >
      <div className="mx-detail-bar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
          <Icon name="arrow-left" />
          All reports
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCentre}>
          <Icon name="locate" />
          Centre on map
        </button>
      </div>

      <header className="mx-detail-head">
        <span className="mx-detail-icon mx-swatch-diamond" aria-hidden="true">
          <Icon name={style.icon} size="md" strokeWidth={2} />
        </span>
        <div className="mx-detail-heading">
          <p className="mx-detail-kicker">Hazard report #{report.report_id}</p>
          <h2 id="mx-hazard-title" className="mx-detail-title">
            {report.category_name}
          </h2>
          <div className="mx-detail-badges">
            <HazardStatusBadge status={report.status} />
            <ReliabilityBadge level={reliability} />
          </div>
        </div>
      </header>

      {outdated && (
        <p className="mx-detail-warning" role="note">
          <Icon name="clock" />
          This report is outdated. The hazard may have been cleared, so check before you rely on it.
        </p>
      )}

      <p className="mx-detail-text">{report.description}</p>

      <dl className="dl mx-detail-dl">
        <div>
          <dt>Reported</dt>
          <dd>
            {formatDateTime(report.reported_at)}
            <span className="mx-detail-sub">{timeAgo(report.reported_at, now)}</span>
          </dd>
        </div>
        {report.last_updated_at && report.last_updated_at !== report.reported_at && (
          <div>
            <dt>Last updated</dt>
            <dd>{formatDateTime(report.last_updated_at)}</dd>
          </div>
        )}
        {report.reporter?.full_name && (
          <div>
            <dt>Reported by</dt>
            <dd>{report.reporter.full_name}</dd>
          </div>
        )}
        <div>
          <dt>Location</dt>
          <dd>
            <span className="t-data">{formatCoordinates(report.latitude, report.longitude)}</span>
            {distance && <span className="mx-detail-sub">{distance} from you</span>}
          </dd>
        </div>
      </dl>

      <section className="mx-detail-section" aria-labelledby="mx-hazard-votes">
        <h3 id="mx-hazard-votes" className="t-label">
          Community check
        </h3>
        <div className="mx-votes">
          <div
            className="mx-votes-bar"
            role="img"
            aria-label={`${report.confirm_count} people confirmed, ${report.flag_count} flagged it`}
          >
            {votes > 0 && <span className="mx-votes-fill" style={{ width: `${confirmShare}%` }} />}
          </div>
          <p className="mx-votes-text">
            <span>
              <Icon name="check-circle" size="xs" />
              <strong>{report.confirm_count}</strong> confirmed
            </span>
            <span>
              <Icon name="flag" size="xs" />
              <strong>{report.flag_count}</strong> flagged
            </span>
          </p>
        </div>
      </section>

      {images.length > 0 && (
        <section className="mx-detail-section" aria-labelledby="mx-hazard-photos">
          <h3 id="mx-hazard-photos" className="t-label">
            Photos ({images.length})
          </h3>
          <ul className="mx-photos" role="list">
            {images.map((image) => (
              <li key={image.image_id}>
                <figure className="mx-photo">
                  <ReportImage reportId={report.report_id} imageId={image.image_id} alt={`Photo of the ${report.category_name.toLowerCase()}`} className="mx-photo-image" />
                  {image.caption && <figcaption>{image.caption}</figcaption>}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}

      {latestUpdate && (
        <section className="mx-detail-section" aria-labelledby="mx-hazard-update">
          <h3 id="mx-hazard-update" className="t-label">
            Latest update
          </h3>
          <blockquote className="mx-update">
            <p>{latestUpdate.update_note}</p>
            <footer>
              {latestUpdate.user_name || "Community member"} / {timeAgo(latestUpdate.updated_at, now)}
            </footer>
          </blockquote>
        </section>
      )}

      <div className="mx-detail-actions">
        <RouterLink to={hazardDetailsPath(report.report_id)} className="btn btn-primary btn-sm">
          Open full report
          <Icon name="arrow-right" />
        </RouterLink>
        <a
          href={openStreetMapUrl(report.latitude, report.longitude)}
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
        Confirm or flag this report on the full report page.
      </p>
    </article>
  );
}

export default HazardMapDetails;