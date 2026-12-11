import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { hazardDetailsPath, updateHazardPath } from "../../routes/paths.js";
import { CLOSED_HAZARD_STATUSES, RELIABILITY_LABELS } from "../../utils/constants.js";
import { formatCoordinates, formatDateTime } from "../../utils/formatters.js";
import HazardStatusBadge from "./HazardStatusBadge.jsx";
import Icon from "../common/Icon.jsx";

// Table of the user's hazard reports (My Reports page).
//
// Desktop (1024px and wider): a ruled table. The first column holds the hazard type,
// the report number and the start of the description, so each row reads on its own.
// Phones and tablets: every row becomes a compact block (type and status on top,
// then date, location and votes, then the buttons). No sideways scrolling.
// Styles: .report-table* in styles/user.css.
//
// Props:
//   reports        - list of reports using the backend's snake_case field names:
//                    { report_id, category_name, marker_icon, description, latitude, longitude,
//                      status, reported_at, confirm_count, flag_count }
//   caption        - short description of the table for screen readers
//   showVotes      - true adds a "Community" column with confirmations, flags and reliability
//   showUpdateLink - true adds an "Add update" button (not for archived or removed reports)
function HazardList({ reports, caption = "Hazard reports", showVotes = false, showUpdateLink = false }) {
  return (
    <div className="report-table-wrap">
      <table className="report-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Report</th>
            <th scope="col">Submitted</th>
            <th scope="col">Location</th>
            <th scope="col">Status</th>
            {showVotes && <th scope="col">Community</th>}
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => {
            const canUpdate = showUpdateLink && !CLOSED_HAZARD_STATUSES.includes(report.status);
            const confirms = report.confirm_count ?? 0;
            const flags = report.flag_count ?? 0;
            return (
              <tr key={report.report_id}>
                <th scope="row" className="report-table-report">
                  <div className="report-table-report-inner">
                    <span className="hazard-tile" aria-hidden="true">
                      <Icon name={report.marker_icon || "hazard"} />
                    </span>
                    <span className="report-table-name">
                      <RouterLink to={hazardDetailsPath(report.report_id)} className="report-table-title">
                        {report.category_name}
                      </RouterLink>
                      <span className="report-table-id">#{report.report_id}</span>
                      {report.description && <span className="report-table-text">{report.description}</span>}
                    </span>
                  </div>
                </th>
                <td className="report-table-date">
                  <span className="report-table-label">Submitted</span>
                  <time dateTime={report.reported_at}>{formatDateTime(report.reported_at)}</time>
                </td>
                <td className="report-table-location">
                  <span className="report-table-label">Location</span>
                  <span className="report-table-data">{formatCoordinates(report.latitude, report.longitude)}</span>
                </td>
                <td className="report-table-status">
                  <HazardStatusBadge status={report.status} />
                </td>
                {showVotes && (
                  <td className="report-table-votes">
                    <span className="report-table-label">Community</span>
                    <span className="report-votes">
                      <span title="Confirmations">
                        <Icon name="check" size="xs" />
                        {confirms}
                        <span className="sr-only"> confirmations</span>
                      </span>
                      <span title="Flags">
                        <Icon name="flag" size="xs" />
                        {flags}
                        <span className="sr-only"> flags</span>
                      </span>
                    </span>
                    <span className="report-votes-level">
                      {RELIABILITY_LABELS[report.reliability_level || "low"]}
                    </span>
                  </td>
                )}
                <td className="report-table-actions">
                  <RouterLink
                    to={hazardDetailsPath(report.report_id)}
                    className="btn btn-secondary btn-sm"
                    aria-label={`View details of ${report.category_name} report ${report.report_id}`}
                  >
                    View
                  </RouterLink>
                  {canUpdate && (
                    <RouterLink
                      to={updateHazardPath(report.report_id)}
                      className="btn btn-ghost btn-sm"
                      aria-label={`Add an update to ${report.category_name} report ${report.report_id}`}
                    >
                      <Icon name="plus" />
                      Update
                    </RouterLink>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default HazardList;