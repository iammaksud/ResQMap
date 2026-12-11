import { formatDateTime } from "../../utils/formatters.js";
import useAuth from "../../hooks/useAuth.js";

// History of updates added to a hazard report, newest first.
// Used on the Hazard Details page and the Update Hazard page.
//
// Props:
//   updates    - [{ update_id, user_id, user_name, update_note, updated_at }]
//   highlightId - optional update_id to mark as "New" (the one just added)
//   title      - heading text
function ReportUpdateTimeline({ updates, highlightId = null, title = "Updates" }) {
  const { user } = useAuth();
  return (
    <section className="card report-updates" aria-labelledby="report-updates-title">
      <div className="card-header">
        <h2 id="report-updates-title" className="card-title">
          {title}
        </h2>
        <span className="badge badge-count">{updates.length}</span>
      </div>

      <div className="card-body">
        {updates.length === 0 ? (
          <p className="report-updates-empty">
            No updates yet. Updates from people on the ground help keep this report accurate.
          </p>
        ) : (
          <ol className="timeline">
            {updates.map((update) => (
              <li
                key={update.update_id}
                className={`timeline-item ${update.update_id === highlightId ? "is-new" : ""}`}
              >
                <span className="timeline-dot" aria-hidden="true" />
                <div className="timeline-content">
                  <p className="timeline-meta">
                    <span className="timeline-author">
                      {update.user_name}
                      {update.user_id === user?.user_id && " (you)"}
                    </span>
                    <time dateTime={update.updated_at}>{formatDateTime(update.updated_at)}</time>
                    {update.update_id === highlightId && <span className="badge badge-success">New</span>}
                  </p>
                  <p className="timeline-note">{update.update_note}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

export default ReportUpdateTimeline;