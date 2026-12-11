import Icon from "./Icon.jsx";

// Message box built on the .alert classes in styles/components.css.
//
// Usage:
//   <Alert variant="success" title="Account created">You can now log in.</Alert>
//   <Alert variant="danger">Please fix the highlighted fields.</Alert>
//
// variant: "info" | "success" | "warning" | "danger"
// Error and warning messages are announced straight away by screen readers (role="alert");
// info and success messages are announced politely (role="status").
const ALERT_ICONS = {
  info: "info",
  success: "check-circle",
  warning: "alert",
  danger: "alert",
};

function Alert({ variant = "info", title = "", children, className = "" }) {
  const urgent = variant === "danger" || variant === "warning";

  return (
    <div className={`alert alert-${variant} ${className}`} role={urgent ? "alert" : "status"}>
      <span className="alert-icon">
        <Icon name={ALERT_ICONS[variant] || "info"} />
      </span>
      <div className="alert-content">
        {title && <p className="alert-title">{title}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

export default Alert;