import Icon from "./Icon.jsx";

// Small label built on the .badge classes in styles/components.css.
// Status tones (success, warning, danger, info, neutral) show a small coloured dot
// before the text; "primary" (roles, labels) has no dot.
//
// Usage:
//   <Badge tone="success">Active</Badge>
//   <Badge className="badge-primary">Administrator</Badge>
//   <Badge tone="neutral" icon="clock">Outdated</Badge>
//
// Props:
//   tone      - "primary" | "success" | "warning" | "danger" | "info" | "neutral"
//   icon      - optional icon name from Icon.jsx (replaces the dot)
//   className - extra classes, e.g. a badge-* class picked from utils/constants.js
function Badge({ tone = "neutral", icon = "", className = "", children }) {
  const colour = className.includes("badge-") ? "" : `badge-${tone}`;
  const classes = ["badge", colour, icon ? "badge-plain" : "", className].filter(Boolean).join(" ");

  return (
    <span className={classes}>
      {icon && <Icon name={icon} size="xs" />}
      {children}
    </span>
  );
}

export default Badge;