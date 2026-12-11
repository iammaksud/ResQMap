import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { adminHazardReviewPath, adminResourceEditPath, adminUserDetailsPath } from "../../routes/paths.js";
import {
  ACTIVITY_ACTION,
  ACTIVITY_ACTION_LABELS,
  ACTIVITY_TARGET_LABELS,
  ACTIVITY_TARGET_TYPE,
} from "../../utils/constants.js";
import { dayKey, formatDayHeading, formatShortDate, formatTime } from "../../utils/adminHelpers.js";
import Icon from "../common/Icon.jsx";

// Icon and colour of each kind of action, so the log is easy to scan.
const ACTION_LOOK = {
  [ACTIVITY_ACTION.CREATE_RESOURCE]: { icon: "plus", tone: "ok" },
  [ACTIVITY_ACTION.UPDATE_RESOURCE]: { icon: "edit", tone: "info" },
  [ACTIVITY_ACTION.DELETE_RESOURCE]: { icon: "trash", tone: "bad" },
  [ACTIVITY_ACTION.VERIFY_REPORT]: { icon: "check-circle", tone: "ok" },
  [ACTIVITY_ACTION.REVIEW_REPORT]: { icon: "eye", tone: "info" },
  [ACTIVITY_ACTION.ARCHIVE_REPORT]: { icon: "archive", tone: "idle" },
  [ACTIVITY_ACTION.REMOVE_REPORT]: { icon: "x-circle", tone: "bad" },
  [ACTIVITY_ACTION.SUSPEND_USER]: { icon: "lock", tone: "warn" },
  [ACTIVITY_ACTION.ACTIVATE_USER]: { icon: "check", tone: "ok" },
};

// Where a log entry's target can be opened. Deleted resources have no page any more.
function targetLink(log) {
  if (log.target_type === ACTIVITY_TARGET_TYPE.HAZARD_REPORT) return adminHazardReviewPath(log.target_id);
  if (log.target_type === ACTIVITY_TARGET_TYPE.USER) return adminUserDetailsPath(log.target_id);
  if (log.action_type !== ACTIVITY_ACTION.DELETE_RESOURCE) return adminResourceEditPath(log.target_id);
  return null;
}

function Entry({ log, showDate }) {
  const look = ACTION_LOOK[log.action_type] || { icon: "activity", tone: "idle" };
  const link = targetLink(log);
  const name = log.target_name || `#${log.target_id}`;

  return (
    <li className="con-log-entry">
      <span className="con-log-time con-data">
        <time dateTime={log.action_time}>
          {showDate && <span className="con-log-date">{formatShortDate(log.action_time)}</span>}
          {formatTime(log.action_time)}
        </time>
      </span>
      <span className={`con-log-icon tone-${look.tone}`} aria-hidden="true">
        <Icon name={look.icon} size="xs" strokeWidth={2} />
      </span>
      <span className="con-log-text">
        <span className="con-log-line">
          <span className="con-log-action">{ACTIVITY_ACTION_LABELS[log.action_type] || log.action_type}</span>{" "}
          {link ? (
            <RouterLink to={link} className="con-log-target">
              {name}
            </RouterLink>
          ) : (
            <span className="con-log-target is-gone" title="This resource was deleted">
              {name}
            </span>
          )}
        </span>
        <span className="con-log-meta">
          <span>by {log.admin_name}</span>
          <span className="con-log-area">
            {ACTIVITY_TARGET_LABELS[log.target_type]} {log.target_id}
          </span>
        </span>
      </span>
      {(log.before_values || log.after_values) && <details className="live-audit-detail"><summary>Change details</summary>{["before_values", "after_values"].map(key => log[key] && <div key={key}><strong>{key === "before_values" ? "Before" : "After"}</strong><dl>{Object.entries(log[key]).map(([field, value]) => <div key={field}><dt>{field.replaceAll("_", " ")}</dt><dd>{value === null ? "—" : String(value)}</dd></div>)}</dl></div>)}</details>}
    </li>
  );
}

// Administrator actions (activity_logs), newest first, as a readable feed.
// Used on the Activity log page (grouped by day), the dashboard and a user's page.
// The file keeps its original name so every page that imports it keeps working.
//
// Props:
//   logs    - [{ log_id, admin_name, action_type, target_type, target_id, target_name, action_time }]
//   caption - name of the list for screen readers
//   grouped - true puts the entries under a heading for each day
function ActivityLogTable({ logs, caption = "Administrator activity", grouped = false }) {
  if (!grouped) {
    return (
      <ol className="con-log" aria-label={caption}>
        {logs.map((log) => (
          <Entry key={log.log_id} log={log} showDate />
        ))}
      </ol>
    );
  }

  // Group the (already sorted) entries by calendar day.
  const days = [];
  logs.forEach((log) => {
    const key = dayKey(log.action_time);
    const last = days[days.length - 1];
    if (last && last.key === key) last.logs.push(log);
    else days.push({ key, heading: formatDayHeading(log.action_time), logs: [log] });
  });

  return (
    <div className="con-log-days" aria-label={caption} role="region">
      {days.map((day) => (
        <section key={day.key} className="con-log-day" aria-label={day.heading}>
          <h3 className="con-log-day-title">
            {day.heading}
            <span className="con-log-day-count">
              {day.logs.length} {day.logs.length === 1 ? "action" : "actions"}
            </span>
          </h3>
          <ol className="con-log">
            {day.logs.map((log) => (
              <Entry key={log.log_id} log={log} showDate={false} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

export default ActivityLogTable;