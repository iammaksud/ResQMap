import Icon from "../common/Icon.jsx";

// One number tile, e.g. "Verified reports: 4".
// Used on the user dashboard, the profile page and the admin dashboard.
// Built on the .stat-card classes in styles/components.css.
//
// Usage:
//   <StatCard label="Verified reports" value={4} tone="success" icon="shield-check" description="..." />
//
// Props:
//   label       - what the number counts
//   value       - the number itself
//   description - optional short line under the number
//   icon        - optional icon: a name from Icon.jsx (e.g. "reports"),
//                 or an icon element. Shown small and grey in the top right.
//   tone        - colour of the small dot before the label:
//                 "primary" | "success" | "warning" | "danger" | "info" | "neutral"
//                 or "highlight": a dark wine card with white text.
//                 Use "highlight" on one card per row at most, for the most important number.
function StatCard({ label, value, description = "", icon = null, tone = "primary" }) {
  const shownValue = typeof value === "number" ? value.toLocaleString("en-GB") : value;
  const iconElement = typeof icon === "string" ? <Icon name={icon} /> : icon;

  return (
    <article className={`card stat-card stat-card-${tone}`}>
      <div className="stat-card-head">
        <p className="stat-card-label">
          <span className="stat-card-dot" aria-hidden="true" />
          {label}
        </p>
        {iconElement && (
          <span className="stat-card-icon" aria-hidden="true">
            {iconElement}
          </span>
        )}
      </div>
      <p className="stat-card-value">{shownValue}</p>
      {description && <p className="stat-card-description">{description}</p>}
    </article>
  );
}

export default StatCard;