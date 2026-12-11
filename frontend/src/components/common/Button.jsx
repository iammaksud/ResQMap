import Icon from "./Icon.jsx";

// Button built on the .btn classes in styles/components.css.
//
// Usage:
//   <Button type="submit" loading={isSubmitting} loadingText="Logging in..." block>Login</Button>
//   <Button variant="secondary" onClick={...}>Cancel</Button>
//   <Button variant="ghost" icon="filter">Filters</Button>
//   <Button variant="ghost" icon="close" aria-label="Close panel" />   (icon only)
//
// Props:
//   variant     - "primary" | "secondary" | "outline" | "ghost" | "accent" | "danger"
//                 | "danger-ghost" | "success" | "inverse" | "link"
//   size        - "sm" | "md" | "lg"
//   block       - true = full width
//   icon        - name of an icon from Icon.jsx, shown before the text
//   iconRight   - name of an icon shown after the text (e.g. "arrow-right")
//   loading     - true = shows a spinner, swaps the text for loadingText and disables the button
//   any other prop (type, onClick, disabled, aria-label...) goes to the button itself
function Button({
  children,
  variant = "primary",
  size = "md",
  block = false,
  icon = "",
  iconRight = "",
  loading = false,
  loadingText = "",
  type = "button",
  disabled = false,
  className = "",
  ...buttonProps
}) {
  const sizeClass = size === "sm" ? "btn-sm" : size === "lg" ? "btn-lg" : "";
  const iconOnly = !children && Boolean(icon) && !loading;
  const label = loading && loadingText ? loadingText : children;

  const classes = [
    "btn",
    `btn-${variant}`,
    sizeClass,
    block ? "btn-block" : "",
    iconOnly ? "btn-icon" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...buttonProps}
    >
      {/* While loading, the spinner takes the place of the leading icon */}
      {loading ? (
        <span className="spinner spinner-sm" aria-hidden="true" />
      ) : (
        icon && <Icon name={icon} />
      )}
      {label}
      {!loading && iconRight && <Icon name={iconRight} />}
    </button>
  );
}

export default Button;