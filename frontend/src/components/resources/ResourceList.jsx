import ResourceCard from "./ResourceCard.jsx";
import EmptyState from "../common/EmptyState.jsx";

/* Results list on the resource map  (Redesign R6)

   Props:
     resources - places to show (already filtered and sorted)
     selectedId- id of the open place
     onSelect  - called with a resource
     loading   - true while the places are loading (shows placeholder rows)
     onReset   - optional; shown as "Clear filters" when nothing matches */
function ResourceList({ resources, selectedId = null, onSelect, loading = false, onReset = null }) {
  if (loading) {
    return (
      <ul className="mx-list" role="list" aria-busy="true" aria-label="Loading places">
        {[0, 1, 2, 3, 4].map((index) => (
          <li key={index} className="mx-row-skeleton">
            <span />
            <span />
          </li>
        ))}
      </ul>
    );
  }

  if (resources.length === 0) {
    return (
      <EmptyState
        icon="search"
        title="No places match"
        message="Try another name or area, switch on more categories, or widen the distance."
        className="empty-state-flush mx-empty"
        action={
          onReset ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onReset}>
              Clear filters
            </button>
          ) : null
        }
      />
    );
  }

  return (
    <ul className="mx-list" role="list">
      {resources.map((resource) => (
        <li key={resource.resource_id}>
          <ResourceCard
            resource={resource}
            selected={resource.resource_id === selectedId}
            onSelect={onSelect}
          />
        </li>
      ))}
    </ul>
  );
}

export default ResourceList;