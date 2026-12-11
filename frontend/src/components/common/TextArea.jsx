import { useId } from "react";

// Multi-line text box with its label, a hint, an error message and an optional character counter.
// Built on the .form-group / .form-label / .form-textarea / .form-error classes in index.css.
//
// Usage:
//   <FormTextArea
//     label="Description"
//     name="description"
//     value={...}
//     onChange={...}
//     minLength={20}
//     maxLength={1000}
//     showCount
//   />
//
// Props:
//   label      - text shown above the box
//   error      - message shown in red under the box (also turns the border red)
//   help       - small grey hint under the box (hidden while there is an error)
//   required   - adds the red * after the label
//   minLength, maxLength - used for the counter only. The box does not stop typing at
//                maxLength, so the validation message can explain the limit instead.
//   showCount  - shows "120 / 1000" under the box (red when over the limit)
//   any other prop (name, value, onChange, onBlur, rows, placeholder...) goes to the textarea
function FormTextArea({
  label,
  id,
  error = "",
  help = "",
  required = false,
  minLength,
  maxLength,
  showCount = false,
  rows = 5,
  className = "",
  value = "",
  ...textareaProps
}) {
  const autoId = useId();
  const textareaId = id || autoId;
  const errorId = `${textareaId}-error`;
  const helpId = `${textareaId}-help`;
  const countId = `${textareaId}-count`;

  const length = String(value).trim().length;
  const overLimit = maxLength !== undefined && length > maxLength;
  const underMinimum = minLength !== undefined && length > 0 && length < minLength;

  const describedBy =
    [error ? errorId : help ? helpId : null, showCount ? countId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className={`form-group ${className}`}>
      {label && (
        <label htmlFor={textareaId} className={`form-label ${required ? "form-label-required" : ""}`}>
          {label}
        </label>
      )}

      <textarea
        id={textareaId}
        className="form-textarea"
        rows={rows}
        value={value}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        {...textareaProps}
      />

      <div className="form-textarea-footer">
        <div className="form-textarea-message">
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

        {showCount && (
          <p
            id={countId}
            className={`form-count ${overLimit ? "is-over" : ""} ${underMinimum ? "is-under" : ""}`}
          >
            {length}
            {maxLength !== undefined && ` / ${maxLength}`}
            <span className="sr-only"> characters</span>
          </p>
        )}
      </div>
    </div>
  );
}

export default FormTextArea;