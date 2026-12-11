import { createElement } from "react";
import Icon from "../common/Icon.jsx";

// Text search for resources (by name or location).
// Uses the shared search field style (.input-affix in styles/components.css):
// a search icon on the left and a clear button on the right.
// The box itself is made with React's createElement("input", ...) instead of a JSX tag.
// The result on screen is exactly the same.
//
// Props:
//   value       - current search text
//   onChange    - called with the new text
//   id          - id of the text box (default "resource-search")
//   label       - label text (default "Search")
//   placeholder - hint inside the empty box
//   hideLabel   - true keeps the label for screen readers only (the map panel uses this)
function ResourceSearchBar({
  value,
  onChange,
  id = "resource-search",
  label = "Search",
  placeholder = "Name or area, e.g. Mirpur",
  hideLabel = false,
}) {
  return (
    <div className="form-group">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "form-label"}>
        {label}
      </label>
      <div className={`input-affix ${value ? "input-affix-has-action" : ""}`}>
        <span className="input-affix-icon">
          <Icon name="search" />
        </span>
        {createElement("input", {
          id,
          type: "search",
          className: "form-input",
          placeholder,
          autoComplete: "off",
          value,
          onChange: (event) => onChange(event.target.value),
        })}
        {value && (
          <button
            type="button"
            className="input-affix-action"
            onClick={() => onChange("")}
            aria-label="Clear search"
            title="Clear search"
          >
            <Icon name="close" />
          </button>
        )}
      </div>
    </div>
  );
}

export default ResourceSearchBar;