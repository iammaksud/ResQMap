import { HAZARD_STATUS_LABELS } from "../../utils/constants.js";
import FormSelect from "../common/Select.jsx";

// Filters for a list of hazard reports: hazard type and status.
// Used by the Reported Hazards list and the My Reports page.
//
// Props:
//   idPrefix        - makes the field ids unique on the page, e.g. "my-reports"
//   categories      - [{ hazard_category_id, category_name }]
//   statuses        - status values that can be picked, e.g. ["pending", "verified"]
//   categoryId      - chosen hazard_category_id as a string ("" = all types)
//   status          - chosen status ("" = all statuses)
//   onCategoryChange, onStatusChange - called with the new value
//   onReset         - clears both filters
//   shownCount, totalCount - for the "Showing 4 of 12 reports" line
function HazardFilterPanel({
  idPrefix = "hazard-filter",
  categories,
  statuses,
  categoryId,
  status,
  onCategoryChange,
  onStatusChange,
  onReset,
  shownCount,
  totalCount,
}) {
  const filtersActive = categoryId !== "" || status !== "";

  return (
    <section className="panel hazard-filter" aria-label="Filter hazard reports">
      <div className="hazard-filter-fields">
        <FormSelect
          id={`${idPrefix}-type`}
          label="Hazard type"
          value={categoryId}
          onChange={(event) => onCategoryChange(event.target.value)}
          placeholder="All hazard types"
          options={categories.map((category) => ({
            value: String(category.hazard_category_id),
            label: category.category_name,
          }))}
        />
        <FormSelect
          id={`${idPrefix}-status`}
          label="Status"
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          placeholder="All statuses"
          options={statuses.map((value) => ({ value, label: HAZARD_STATUS_LABELS[value] || value }))}
        />
        <div className="hazard-filter-reset">
          <button type="button" className="btn btn-ghost" onClick={onReset} disabled={!filtersActive}>
            Reset filters
          </button>
        </div>
      </div>

      <p className="hazard-filter-count" aria-live="polite">
        Showing <strong>{shownCount}</strong> of {totalCount} {totalCount === 1 ? "report" : "reports"}
      </p>
    </section>
  );
}

export default HazardFilterPanel;