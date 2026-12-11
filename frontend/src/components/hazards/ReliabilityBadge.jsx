import { RELIABILITY_BADGES, RELIABILITY_LABELS } from "../../utils/constants.js";

// Coloured label for a report's reliability level, e.g. <ReliabilityBadge level="high" />.
// The level comes from the number of community confirmations (worked out by the backend).
function ReliabilityBadge({ level }) {
  const label = RELIABILITY_LABELS[level] || "Reliability unknown";
  const colour = RELIABILITY_BADGES[level] || "badge-neutral";

  return <span className={`badge ${colour}`}>{label}</span>;
}

export default ReliabilityBadge;