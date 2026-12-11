// A row of filter tabs with counts, e.g. report statuses or user roles (Redesign R7).
// Each tab is a toggle button; the chosen one gets a burgundy underline. A small
// coloured dot (tone) makes each status easy to tell apart. On narrow screens the
// row scrolls sideways inside itself, so the page never overflows.
// Styles: .con-tabs* in styles/admin.css.
//
// Usage:
//   <FilterTabs
//     label="Filter by status"
//     value={status}
//     onChange={setStatus}
//     options={[
//       { value: "", label: "All", count: 15 },
//       { value: "pending", label: "Pending", count: 3, tone: "warn" },
//     ]}
//   />
//
// Props:
//   label    - name of the group for screen readers
//   value    - the chosen option's value
//   onChange - called with the new value
//   options  - [{ value, label, count, tone }]; tone = ok | warn | bad | info | idle | closed
function FilterTabs({ label, value, onChange, options }) {
  return (
    <div className="con-tabs" role="group" aria-label={label}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value || "all"}
            type="button"
            className={`con-tab ${option.tone ? `tone-${option.tone}` : ""}`}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
          >
            {option.tone && <span className="status-dot" aria-hidden="true" />}
            <span className="con-tab-label">{option.label}</span>
            {option.count !== undefined && <span className="con-tab-count">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export default FilterTabs;