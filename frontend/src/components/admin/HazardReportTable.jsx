import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { adminHazardReviewPath } from "../../routes/paths.js";

import { formatAge, formatShortDate, formatTime } from "../../utils/adminHelpers.js";
import { getHazardMarkerStyle, hazardCategoryClass } from "../../utils/mapIcons.js";
import HazardStatusBadge from "../hazards/HazardStatusBadge.jsx";
import Icon from "../common/Icon.jsx";

// Table of hazard reports for the admin console (Redesign R7).
// Desktop (1024px and wider): a ruled table. Phones and tablets: each row becomes a
// compact block with labelled values (.con-table rules in styles/admin.css).
//
// Props:
//   reports       - reports from the API (with reporter)
//   caption       - short description of the table for screen readers
//   variant       - "review" (default): reporter and community votes
//                   "outdated": time since the last update, with a small age bar
//   hideReporter  - true on a user's own page, where every report has the same reporter
//   renderActions - optional function (report) => buttons. Default: a "Review" link.
//   hoursSince    - for variant "outdated": function (report) => hours since the last update
function HazardReportTable({
  reports,
  caption = "Hazard reports",
  variant = "review",
  hideReporter = false,
  renderActions,
  hoursSince = () => 0,
}) {
  const outdated = variant === "outdated";

  const defaultActions = (report) => (
    <RouterLink
      to={adminHazardReviewPath(report.report_id)}
      className="btn btn-outline btn-sm"
      aria-label={`Review ${report.category_name} report ${report.report_id}`}
    >
      Review
      <Icon name="arrow-right" size="xs" />
    </RouterLink>
  );

  return (
    <div className="table-wrapper con-table-wrap">
      <table className="table con-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Report</th>
            {!outdated && !hideReporter && <th scope="col">Reporter</th>}
            <th scope="col">Reported</th>
            {outdated ? (
              <th scope="col">Without an update</th>
            ) : (
              <th scope="col">Community</th>
            )}
            <th scope="col">Status</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => {
            const style = getHazardMarkerStyle(report.marker_icon);
            const disputed = report.flag_count > 0 && report.confirm_count > 0;
            const hours = outdated ? hoursSince(report) : 0;
            // The age bar is full at three times the outdated limit.
            const ageShare = Math.min(100, Math.round((hours / (216)) * 100));

            return (
              <tr key={report.report_id}>
                <td className="con-cell-title con-cell-wide">
                  <span className="con-entity">
                    <span
                      className={`mx-swatch-diamond con-swatch ${hazardCategoryClass(report.marker_icon)}`}
                      aria-hidden="true"
                    >
                      <Icon name={style.icon} size="xs" strokeWidth={2} />
                    </span>
                    <span className="con-entity-text">
                      <RouterLink to={adminHazardReviewPath(report.report_id)} className="con-entity-name">
                        {report.category_name}
                        <span className="con-entity-id">#{report.report_id}</span>
                      </RouterLink>
                      <span className="con-entity-desc">{report.description}</span>
                    </span>
                  </span>
                </td>

                {!outdated && !hideReporter && <td data-label="Reporter">{report.reporter.full_name}</td>}

                <td data-label="Reported">
                  <span className="con-stack">
                    <time dateTime={report.reported_at} className="con-data con-nowrap">
                      {formatShortDate(report.reported_at)}
                    </time>
                    <span className="con-data con-muted">{formatTime(report.reported_at)}</span>
                  </span>
                </td>

                {outdated ? (
                  <td data-label="Without an update">
                    <span className="con-age">
                      <span className="con-age-value con-data">{formatAge(hours)}</span>
                      <span className="con-age-bar" aria-hidden="true">
                        <span style={{ width: `${ageShare}%` }} />
                      </span>
                      <span className="con-muted con-age-since">
                        since {formatShortDate(report.last_updated_at)}
                      </span>
                    </span>
                  </td>
                ) : (
                  <td data-label="Community">
                    <span className="con-votes">
                      <span title="Confirmations">
                        <Icon name="check" size="xs" />
                        {report.confirm_count}
                        <span className="sr-only"> confirmations</span>
                      </span>
                      <span title="Flags" className={report.flag_count > 0 ? "is-flagged" : ""}>
                        <Icon name="flag" size="xs" />
                        {report.flag_count}
                        <span className="sr-only"> flags</span>
                      </span>
                      {disputed && <span className="con-disputed">Disputed</span>}
                    </span>
                  </td>
                )}

                <td data-label="Status">
                  <HazardStatusBadge status={report.status} />
                </td>

                <td className="con-cell-actions">
                  <div className="con-actions">{(renderActions || defaultActions)(report)}</div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default HazardReportTable;