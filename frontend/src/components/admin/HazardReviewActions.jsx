import { useState } from "react";
import { HAZARD_STATUS } from "../../utils/constants.js";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import Icon from "../common/Icon.jsx";
import FormTextArea from "../common/TextArea.jsx";
import HazardStatusBadge from "../hazards/HazardStatusBadge.jsx";

// The admin actions on a hazard report (architecture doc: Verify / Under review / Archive / Remove).
// "Reject" means Remove: the report is soft-deleted (status "removed") and hidden from the public,
// but the record stays for the activity log.
// Exported so the Manage Hazards list can offer the same Verify and Reject buttons.
export const HAZARD_REVIEW_ACTIONS = {
  [HAZARD_STATUS.VERIFIED]: {
    button: "Verify",
    icon: "check-circle",
    title: "Verify this report?",
    message: "The report is marked as Verified and shown to everyone as confirmed information.",
    confirmLabel: "Verify report",
    loadingText: "Verifying...",
    variant: "success",
    help: "The hazard is real and the details are correct.",
  },
  [HAZARD_STATUS.UNDER_REVIEW]: {
    button: "Mark under review",
    icon: "eye",
    title: "Mark this report as under review?",
    message: "The report stays on the map with an Under review badge while you check it.",
    confirmLabel: "Mark under review",
    loadingText: "Saving...",
    variant: "primary",
    help: "You need more information before deciding.",
  },
  [HAZARD_STATUS.ARCHIVED]: {
    button: "Archive (resolved)",
    icon: "archive",
    title: "Archive this report?",
    message:
      "Use this when the hazard is over, for example the water has gone down. The report is hidden from the public map and counts as resolved.",
    confirmLabel: "Archive report",
    loadingText: "Archiving...",
    variant: "secondary",
    help: "The hazard is no longer active.",
  },
  [HAZARD_STATUS.FLAGGED]: {
    button: "Mark as disputed", icon: "flag", title: "Mark this report flagged?",
    message: "Use this if the report is disputed and requires further checking.", confirmLabel: "Mark flagged",
    loadingText: "Saving…", variant: "secondary", help: "The report may be inaccurate.",
  },
  [HAZARD_STATUS.OUTDATED]: {
    button: "Mark outdated", icon: "clock", title: "Mark this report outdated?",
    message: "The report will remain visible with an outdated status.", confirmLabel: "Mark outdated",
    loadingText: "Saving…", variant: "secondary", help: "Current conditions are uncertain.",
  },
  [HAZARD_STATUS.REMOVED]: {
    button: "Reject and remove",
    icon: "x-circle",
    title: "Reject and remove this report?",
    message:
      "Use this for false, duplicate or inappropriate reports. The report is hidden from everyone except administrators. The record is kept, so this is logged and can be checked later.",
    confirmLabel: "Remove report",
    loadingText: "Removing...",
    variant: "danger",
    help: "The report is false or inappropriate.",
  },
};

const ACTION_ORDER = [
  HAZARD_STATUS.VERIFIED,
  HAZARD_STATUS.UNDER_REVIEW,
  HAZARD_STATUS.FLAGGED,
  HAZARD_STATUS.OUTDATED,
  HAZARD_STATUS.ARCHIVED,
  HAZARD_STATUS.REMOVED,
];

// The "Decision" panel on the admin Review page (Redesign R7): the current status,
// then one row per action with a short note on when to use it. Every action asks for
// confirmation first. Only the transitions the backend supports are offered:
// PATCH .../status (verified, under_review, archived) and DELETE (removed).
//
// Props:
//   status   - the report's current status
//   onChange - async function (newStatus) that saves the change
function HazardReviewActions({ status, onChange }) {
  const [pending, setPending] = useState(null); // the status waiting for confirmation
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState("");
  const removed = status === HAZARD_STATUS.REMOVED;
  const action = pending ? HAZARD_REVIEW_ACTIONS[pending] : null;

  const confirm = async () => {
    setSaving(true);
    try { await onChange(pending, reason.trim() || null); } finally { setSaving(false); setPending(null); setReason(""); }
  };

  return (
    <section className="con-panel con-decision" aria-labelledby="review-actions-title">
      <div className="con-panel-head">
        <h2 id="review-actions-title" className="con-panel-title">
          Decision
        </h2>
        <HazardStatusBadge status={status} />
      </div>

      {removed ? (
        <p className="con-panel-empty">
          This report has been removed. It is kept only for the record, so no further actions are
          available.
        </p>
      ) : (
        <ul className="con-decision-list">
          {ACTION_ORDER.filter(value => status !== HAZARD_STATUS.ARCHIVED || [HAZARD_STATUS.VERIFIED, HAZARD_STATUS.UNDER_REVIEW, HAZARD_STATUS.REMOVED].includes(value)).map((value) => {
            const item = HAZARD_REVIEW_ACTIONS[value];
            const isCurrent = status === value;
            return (
              <li key={value}>
                <button
                  type="button"
                  className={`con-decision-option is-${item.variant}`}
                  onClick={() => {setReason(""); setPending(value);}}
                  disabled={isCurrent}
                  aria-describedby={`decision-help-${value}`}
                >
                  <span className="con-decision-icon" aria-hidden="true">
                    <Icon name={item.icon} size="sm" />
                  </span>
                  <span className="con-decision-text">
                    <span className="con-decision-label">{item.button}</span>
                    <span id={`decision-help-${value}`} className="con-decision-help">
                      {isCurrent ? "This is the current status." : item.help}
                    </span>
                  </span>
                  {!isCurrent && <Icon name="chevron-right" size="xs" className="con-decision-go" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={action !== null}
        title={action?.title}
        message={action?.message}
        confirmLabel={action?.confirmLabel}
        loadingText={action?.loadingText}
        variant={action?.variant}
        loading={saving}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      ><FormTextArea id="moderation-reason" label="Private moderation reason (optional)" value={reason} maxLength={255} rows={3} onChange={event => setReason(event.target.value)} disabled={saving}/></ConfirmDialog>
    </section>
  );
}

export default HazardReviewActions;