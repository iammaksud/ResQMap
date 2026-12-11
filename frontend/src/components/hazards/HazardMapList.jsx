import { HAZARD_STATUS_LABELS } from "../../utils/constants.js";
import { formatDistance } from "../../utils/formatters.js";
import { getHazardMarkerStyle, hazardCategoryClass, HAZARD_STATUS_TONES, isFadedStatus } from "../../utils/mapIcons.js";
import { timeAgo } from "../../utils/mapHelpers.js";
import EmptyState from "../common/EmptyState.jsx";
import Icon from "../common/Icon.jsx";

/* Report list beside the hazard map  (Redesign R6)
   Dense rows: hazard symbol (diamond), type, one line of the description,
   then status, age and confirmations. Outdated reports are greyed out.

   Props:
     reports   - reports to show (already filtered and sorted)
     selectedId- id of the open report
     onSelect  - called with a report
     loading   - placeholder rows while loading
     onReset   - optional "Clear filters" when nothing matches
     now       - the time used for "3 hours ago" */
function HazardMapList({ reports, selectedId = null, onSelect, loading = false, onReset = null, now }) {
  if (loading) {
    return (
      <ul className="mx-list" role="list" aria-busy="true" aria-label="Loading reports">
        {[0, 1, 2, 3, 4].map((index) => (
          <li key={index} className="mx-row-skeleton">
            <span />
            <span />
          </li>
        ))}
      </ul>
    );
  }

  if (reports.length === 0) {
    return (
      <EmptyState
        icon="search"
        title="No reports match"
        message="Try another word, switch on more hazard types or choose a different status."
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
      {reports.map((report) => {
        const style = getHazardMarkerStyle(report.marker_icon);
        const faded = isFadedStatus(report.status);
        const selected = report.report_id === selectedId;
        const distance = formatDistance(report.distance_km);

        return (
          <li key={report.report_id}>
            <button
              type="button"
              className={`mx-row mx-row-hazard ${hazardCategoryClass(report.marker_icon)} ${
                selected ? "is-selected" : ""
              } ${faded ? "is-faded" : ""}`}
              onClick={() => onSelect(report)}
              aria-current={selected ? "true" : undefined}
            >
              <span className="mx-row-icon mx-swatch-diamond" aria-hidden="true">
                <Icon name={style.icon} size="xs" strokeWidth={2} />
              </span>
              <span className="mx-row-text">
                <span className="mx-row-title">
                  {report.category_name}
                  <span className="mx-row-id t-data">#{report.report_id}</span>
                </span>
                <span className="mx-row-desc">{report.description}</span>
                <span className="mx-row-meta">
                  <span className="mx-row-status">
                    <span className={`mx-dot mx-tone-${HAZARD_STATUS_TONES[report.status] || "idle"}`} aria-hidden="true" />
                    {HAZARD_STATUS_LABELS[report.status] || report.status}
                  </span>
                  <span>{timeAgo(report.reported_at, now)}</span>
                  <span className="mx-row-confirm">
                    <Icon name="check" size="xs" />
                    {report.confirm_count}
                    <span className="sr-only"> confirmations</span>
                  </span>
                </span>
              </span>
              {distance && <span className="mx-row-aside t-data">{distance}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default HazardMapList;