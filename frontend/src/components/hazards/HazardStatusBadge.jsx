import { HAZARD_STATUS_BADGES, HAZARD_STATUS_LABELS } from "../../utils/constants.js";

// Coloured label for a hazard report status, e.g. <HazardStatusBadge status="verified" />.
// Colours and labels come from utils/constants.js so every page shows statuses the same way.
// data-status lets the admin console tell the grey and red statuses apart
// (outdated gets a dashed edge, removed is struck through: styles/admin.css).
function HazardStatusBadge({ status }) {
  const label = HAZARD_STATUS_LABELS[status] || "Unknown";
  const colour = HAZARD_STATUS_BADGES[status] || "badge-neutral";

  return (
    <span className={`badge ${colour}`} data-status={status}>
      {label}
    </span>
  );
}

export default HazardStatusBadge;