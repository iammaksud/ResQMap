import { createElement } from "react";
import { getHazardMarkerStyle, hazardCategoryClass } from "../../utils/mapIcons.js";
import Icon from "../common/Icon.jsx";

/* Filter bar of the hazard map  (Redesign R6)
   Search, hazard type toggles (each with its map colour and symbol) and a
   status menu. On phones the types and status fold away behind "Filters".
   The layout of the bar is in styles/map.css (section 8).

   The search box is made with React's createElement("input", ...) instead of
   a JSX tag. The result on screen is exactly the same.

   Props:
     query, onQueryChange  - search text (description, type or report number)
     categories            - [{ hazard_category_id, category_name, marker_icon }]
     typeIds, onToggleType - hazard_category_id values switched on (none = all)
     typeCounts            - { [hazard_category_id]: count }
     status, onStatusChange- one of STATUS_FILTERS[].value
     statusCounts          - { [value]: count }
     filtersActive, onReset- show "Clear" and reset everything
     open, onOpenChange    - phones: whether the type and status row is shown */
export const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active (not outdated)" },
  { value: "verified", label: "Verified" },
  { value: "pending", label: "Waiting for confirmation" },
  { value: "review", label: "Flagged or under review" },
  { value: "outdated", label: "Outdated" },
];

function HazardMapFilters({
  query,
  onQueryChange,
  categories,
  typeIds,
  onToggleType,
  typeCounts = {},
  status,
  onStatusChange,
  statusCounts = {},
  filtersActive,
  onReset,
  open,
  onOpenChange,
  radiusKm, onRadiusChange, hasLocation,
}) {
  const activeFilterCount = typeIds.length + (status === "all" ? 0 : 1) + (radiusKm ? 1 : 0);

  return (
    <div className="mx-hfilters" role="search" aria-label="Filter hazard reports">
      <div className="mx-hfilters-search">
        <label htmlFor="hazard-search" className="sr-only">
          Search hazard reports
        </label>
        <div className={`input-affix ${query ? "input-affix-has-action" : ""}`}>
          <span className="input-affix-icon">
            <Icon name="search" />
          </span>
          {createElement("input", {
            id: "hazard-search",
            type: "search",
            className: "form-input",
            placeholder: "Search reports or #101",
            autoComplete: "off",
            value: query,
            onChange: (event) => onQueryChange(event.target.value),
          })}
          {query && (
            <button
              type="button"
              className="input-affix-action"
              onClick={() => onQueryChange("")}
              aria-label="Clear search"
              title="Clear search"
            >
              <Icon name="close" />
            </button>
          )}
        </div>

        {/* Phones only */}
        <button
          type="button"
          className={`btn btn-secondary mx-hfilters-toggle ${activeFilterCount ? "is-active" : ""}`}
          aria-expanded={open}
          aria-controls="mx-hfilters-more"
          onClick={() => onOpenChange(!open)}
        >
          <Icon name="sliders" />
          Filters
          {activeFilterCount > 0 && <span className="mx-hfilters-badge">{activeFilterCount}</span>}
        </button>
      </div>

      <div id="mx-hfilters-more" className={`mx-hfilters-more ${open ? "is-open" : ""}`}>
        <div className="mx-hfilters-types" role="group" aria-label="Hazard types">
          {categories.map((category) => {
            const active = typeIds.includes(category.hazard_category_id);
            const style = getHazardMarkerStyle(category.marker_icon);
            return (
              <button
                key={category.hazard_category_id}
                type="button"
                className={`chip mx-type ${hazardCategoryClass(category.marker_icon)}`}
                aria-pressed={active}
                onClick={() => onToggleType(category.hazard_category_id)}
              >
                <span className="mx-type-swatch" aria-hidden="true">
                  <Icon name={style.icon} size="xs" strokeWidth={2} />
                </span>
                {style.label}
                <span className="chip-count">{typeCounts[category.hazard_category_id] ?? 0}</span>
              </button>
            );
          })}
        </div>

        <div className="mx-hfilters-status">
          <label htmlFor="hazard-status" className="sr-only">
            Status
          </label>
          <select
            id="hazard-status"
            className="form-select"
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
          >
            {STATUS_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label} ({statusCounts[option.value] ?? 0})
              </option>
            ))}
          </select>

          <div className="live-radius"><label htmlFor="hazard-radius" className="sr-only">Nearby radius</label><select id="hazard-radius" className="form-select" value={radiusKm} disabled={!hasLocation} onChange={event => onRadiusChange(event.target.value)} title={hasLocation ? "Nearby radius" : "Locate yourself to enable nearby filtering"}><option value="">All distances</option>{[1, 3, 5, 10, 25].map(km => <option key={km} value={km}>{km} km</option>)}</select></div>
          {filtersActive && (
            <button type="button" className="btn btn-ghost mx-hfilters-reset" onClick={onReset}>
              <Icon name="refresh" />
              Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default HazardMapFilters;