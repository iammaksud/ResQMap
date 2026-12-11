import { useId } from "react";

// Drop-down list with its label, an optional hint and an error message.
// Built on the .form-group / .form-label / .form-select / .form-error classes in index.css.
//
// Usage:
//   <FormSelect
//     label="Hazard type"
//     name="hazard_category_id"
//     value={...}
//     onChange={...}
//     placeholder="Choose a hazard type"
//     options={[{ value: "1", label: "Flooded Road" }, ...]}
//   />
//
// Props:
//   label       - text shown above the list
//   options     - [{ value, label }]
//   placeholder - optional first choice with an empty value (e.g. "All types")
//   error       - message shown in red under the list (also turns the border red)
//   help        - small grey hint under the list (hidden while there is an error)
//   required    - adds the red * after the label
//   any other prop (name, value, onChange, onBlur, disabled...) goes to the select itself
function FormSelect({
  label,
  id,
  options = [],
  placeholder = "",
  error = "",
  help = "",
  required = false,
  className = "",
  ...selectProps
}) {
  const autoId = useId();
  const selectId = id || autoId;
  const errorId = `${selectId}-error`;
  const helpId = `${selectId}-help`;
  const describedBy = error ? errorId : help ? helpId : undefined;

  return (
    <div className={`form-group ${className}`}>
      {label && (
        <label htmlFor={selectId} className={`form-label ${required ? "form-label-required" : ""}`}>
          {label}
        </label>
      )}

      <select
        id={selectId}
        className="form-select"
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        {...selectProps}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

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

export default FormSelect;