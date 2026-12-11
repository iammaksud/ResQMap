import { getResourceMarkerStyle, resourceCategoryClass } from "../../utils/mapIcons.js";
import Icon from "../common/Icon.jsx";

/* Category filter for the resource map  (Redesign R6)
   Six toggle buttons, one per category, each with its map colour and icon,
   so the filter doubles as a key to the pins. Nothing selected = all shown.

   Props:
     categories  - [{ category_id, category_name, marker_icon }]
     selectedIds - category ids that are switched on
     counts      - { [category_id]: number of matching places }
     onToggle    - called with a category id
     onClear     - called by "All" (switches every category off = show all) */
function ResourceFilterPanel({ categories, selectedIds, counts = {}, onToggle, onClear }) {
  const noneSelected = selectedIds.length === 0;

  return (
    <fieldset className="mx-cats">
      <div className="mx-block-head">
        <legend className="t-label">Categories</legend>
        <button
          type="button"
          className="mx-text-btn"
          onClick={onClear}
          aria-pressed={noneSelected}
          disabled={noneSelected}
        >
          {noneSelected ? "Showing all" : "Show all"}
        </button>
      </div>

      <div className="mx-cats-grid">
        {categories.map((category) => {
          const active = selectedIds.includes(category.category_id);
          const style = getResourceMarkerStyle(category.marker_icon);
          const count = counts[category.category_id] ?? 0;

          return (
            <button
              key={category.category_id}
              type="button"
              className={`mx-cat ${resourceCategoryClass(category.marker_icon)} ${
                active ? "is-active" : ""
              } ${count === 0 ? "is-empty" : ""}`}
              aria-pressed={active}
              onClick={() => onToggle(category.category_id)}
              title={category.category_name}
            >
              <span className="mx-cat-swatch" aria-hidden="true">
                <Icon name={style.icon} size="xs" strokeWidth={2} />
              </span>
              <span className="mx-cat-name">{style.label}</span>
              <span className="mx-cat-count t-data" aria-label={`${count} places`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export default ResourceFilterPanel;