import FormInput from "../common/Input.jsx";
import Button from "../common/Button.jsx";

// Search and filter bar above an admin table (Redesign R7).
// One ruled band: the search field grows, the filters sit next to it, and a
// result line with "Clear filters" runs underneath. On phones everything stacks.
// Styles: .con-toolbar* in styles/admin.css.
//
// Usage:
//   <AdminToolbar
//     label="Search and filter resources"
//     searchId="resource-search"
//     searchLabel="Search resources"
//     searchPlaceholder="Name, address or contact"
//     search={search}
//     onSearch={setSearch}
//     shown={12}
//     total={16}
//     itemLabel="resources"
//     canReset={filtersActive}
//     onReset={resetFilters}
//   >
//     <FormSelect ... />            (any filter controls)
//   </AdminToolbar>
//
// Props:
//   label             - name of the region for screen readers
//   searchId          - id of the search field (leave out to hide the search field)
//   searchLabel       - label of the search field (visually hidden, the placeholder explains it)
//   searchPlaceholder - hint inside the field
//   search, onSearch  - the search text and the function that changes it
//   children          - the filter controls
//   shown, total      - "Showing 12 of 16 resources"
//   itemLabel         - word for the items
//   canReset          - true when a filter or search is active
//   onReset           - clears every filter
//   after             - optional content under the bar (e.g. category chips)
function AdminToolbar({
  label,
  searchId = "",
  searchLabel = "Search",
  searchPlaceholder = "",
  search = "",
  onSearch,
  children = null,
  shown,
  total,
  itemLabel = "items",
  canReset = false,
  onReset,
  after = null,
}) {
  return (
    <section className="con-toolbar" aria-label={label}>
      <div className="con-toolbar-row">
        {searchId && (
          <div className="con-toolbar-search">
            <FormInput
              id={searchId}
              label={searchLabel}
              type="search"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              className="con-toolbar-field"
            />
          </div>
        )}
        {children && <div className="con-toolbar-filters">{children}</div>}
      </div>

      {after}

      <div className="con-toolbar-foot">
        <p className="con-toolbar-count" aria-live="polite">
          Showing <strong>{shown}</strong> of {total} {itemLabel}
        </p>
        {canReset && (
          <Button variant="link" size="sm" icon="close" onClick={onReset}>
            Clear filters
          </Button>
        )}
      </div>
    </section>
  );
}

export default AdminToolbar;