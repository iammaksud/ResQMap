import Icon from "./Icon.jsx";

// Quiet message shown when a list has nothing in it yet.
// Built on the .empty-state classes in styles/components.css.
//
// Usage:
//   <EmptyState
//     icon="reports"
//     title="No reports yet"
//     message="Hazards you report will appear here."
//     action={<RouterLink to={PATHS.REPORT_HAZARD} className="btn btn-primary">Report a Hazard</RouterLink>}
//   />
//
// Props:
//   icon      - optional icon name from Icon.jsx, shown above the title
//   title     - one short line
//   message   - optional explanation
//   action    - optional button or link
//   className - extra classes ("empty-state-flush" removes the frame)
function EmptyState({ icon = "", title, message = "", action = null, className = "" }) {
  return (
    <div className={`empty-state ${className}`}>
      {icon && (
        <span className="empty-state-icon">
          <Icon name={icon} size="xl" />
        </span>
      )}
      <p className="empty-state-title">{title}</p>
      {message && <p className="empty-state-message">{message}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}

export default EmptyState;