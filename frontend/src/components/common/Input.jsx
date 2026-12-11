import { createElement, useId, useState } from "react";
import Icon from "./Icon.jsx";

// Text input with its label, an optional hint and an error message.
// Built on the .form-group / .form-label / .form-input / .form-error classes
// in styles/components.css.
//
// Import it under the name FormInput, then use it like this:
//   <FormInput label="Email address" name="email" type="email" value={...} onChange={...} error={...} />
//   <FormInput label="Password" name="password" type="password" showToggle ... />
//   <FormInput label="Search" type="search" ... />          (gets a search icon automatically)
//   <FormInput label="Area" icon="pin" ... />                (any icon from Icon.jsx)
//
// Note: the field itself is made with React's createElement("input", ...) instead of a JSX tag.
// The result on screen is exactly the same.
//
// Props:
//   label       - text shown above the field
//   error       - message shown in red under the field (also turns the border red)
//   help        - small grey hint under the field (hidden while there is an error)
//   required    - adds the red * after the label
//   showToggle  - for type="password": adds a show / hide button inside the field
//   icon        - optional icon name shown inside the field on the left
//                 (type="search" uses "search" when no icon is given)
//   any other prop (name, value, onChange, onBlur, autoComplete...) goes to the input itself
function FormInput({
  label,
  id,
  type = "text",
  error = "",
  help = "",
  required = false,
  showToggle = false,
  icon = "",
  className = "",
  ...inputProps
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const errorId = `${inputId}-error`;
  const helpId = `${inputId}-help`;
  const [visible, setVisible] = useState(false);

  const isPassword = type === "password";
  const hasToggle = isPassword && showToggle;
  const inputType = hasToggle && visible ? "text" : type;
  const leadingIcon = icon || (type === "search" ? "search" : "");

  // Tells screen readers which message belongs to this field.
  const describedBy = error ? errorId : help ? helpId : undefined;

  const input = createElement("input", {
    id: inputId,
    type: inputType,
    className: `form-input ${hasToggle ? "form-input-with-toggle" : ""}`,
    "aria-invalid": error ? "true" : undefined,
    "aria-describedby": describedBy,
    "aria-required": required || undefined,
    ...inputProps,
  });

  const wrapped = leadingIcon || hasToggle;
  const wrapperClass = [
    "input-affix",
    hasToggle ? "password-field input-affix-has-action" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`form-group ${className}`}>
      {label && (
        <label htmlFor={inputId} className={`form-label ${required ? "form-label-required" : ""}`}>
          {label}
        </label>
      )}

      {wrapped ? (
        <div className={wrapperClass}>
          {leadingIcon && (
            <span className="input-affix-icon">
              <Icon name={leadingIcon} />
            </span>
          )}
          {input}
          {hasToggle && (
            <button
              type="button"
              className="input-affix-action"
              onClick={() => setVisible((value) => !value)}
              disabled={inputProps.disabled}
              aria-controls={inputId}
              aria-pressed={visible}
              aria-label={visible ? `Hide ${label || "password"}` : `Show ${label || "password"}`}
              title={visible ? "Hide password" : "Show password"}
            >
              <Icon name={visible ? "eye-off" : "eye"} />
            </button>
          )}
        </div>
      ) : (
        input
      )}

      {error ? (
        <p id={errorId} className="form-error">
          {error}
        </p>
      ) : (
        help && (
          <p id={helpId} className="form-help">
            {help}
          </p>
        )
      )}
    </div>
  );
}

export default FormInput;