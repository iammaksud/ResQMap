import { useState } from "react";
import { VERIFICATION_TYPE } from "../../utils/constants.js";
import { FLAG_COMMENT_MAX_LENGTH, validateFlagComment } from "../../utils/validators.js";
import Button from "../common/Button.jsx";
import FormTextArea from "../common/TextArea.jsx";
import Alert from "../common/Alert.jsx";

// Community verification: confirm a hazard report, or flag it as possibly incorrect,
// with the current confirmation and flag counts.

//
// Props:
//   confirmCount, flagCount - current totals
//   userVote      - "confirm" | "flag" | null (one vote per user per report)
//   pendingVote   - "confirm" | "flag" | null while a vote is being sent
//   isGuest       - true when nobody is logged in (buttons then lead to the login page)
//   blockedReason - text explaining why voting is not possible (own or closed report), or ""
//   onConfirm()   - called when the user confirms
//   onFlag(comment) - called with the optional reason when the user flags
//   onLoginRequired() - called when a guest presses a button
function VerificationButtons({
  confirmCount,
  flagCount,
  userVote = null,
  pendingVote = null,
  isGuest = false,
  blockedReason = "",
  onConfirm,
  onFlag,
  onLoginRequired,
}) {
  const [flagFormOpen, setFlagFormOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [commentError, setCommentError] = useState("");

  const busy = pendingVote !== null;
  const canVote = !isGuest && !blockedReason && !userVote;

  const handleConfirm = () => {
    if (isGuest) {
      onLoginRequired();
      return;
    }
    onConfirm();
  };

  const handleFlagClick = () => {
    if (isGuest) {
      onLoginRequired();
      return;
    }
    setFlagFormOpen(true);
  };

  const submitFlag = (event) => {
    event.preventDefault();
    const message = validateFlagComment(comment);
    setCommentError(message);
    if (message) return;
    onFlag(comment.trim());
  };

  const cancelFlag = () => {
    setFlagFormOpen(false);
    setComment("");
    setCommentError("");
  };

  return (
    <section className="card verification" aria-labelledby="verification-title">
      <div className="card-header">
        <h2 id="verification-title" className="card-title">
          Community verification
        </h2>
      </div>

      <div className="card-body verification-body">
        <p className="text-small text-muted verification-intro">
          Have you seen this hazard? Confirm it if it is accurate, or flag it if it looks wrong.
        </p>

        <dl className="verification-counts" aria-live="polite">
          <div className="verification-count verification-count-confirm">
            <dt>Confirmations</dt>
            <dd>{confirmCount}</dd>
          </div>
          <div className="verification-count verification-count-flag">
            <dt>Flags</dt>
            <dd>{flagCount}</dd>
          </div>
        </dl>

        {userVote === VERIFICATION_TYPE.CONFIRM && (
          <Alert variant="success" title="You confirmed this report">
            Thank you. Your confirmation helps others trust this information.
          </Alert>
        )}
        {userVote === VERIFICATION_TYPE.FLAG && (
          <Alert variant="warning" title="You flagged this report">
            Thank you. Reports with several flags are checked by an administrator.
          </Alert>
        )}
        {!userVote && blockedReason && <p className="verification-note">{blockedReason}</p>}

        {!userVote && !blockedReason && !flagFormOpen && (
          <div className="verification-actions">
            <Button
              variant="success"
              onClick={handleConfirm}
              loading={pendingVote === VERIFICATION_TYPE.CONFIRM}
              loadingText="Confirming..."
              disabled={busy}
            >
              <span aria-hidden="true">✓</span> Confirm hazard
            </Button>
            <Button variant="secondary" onClick={handleFlagClick} disabled={busy}>
              <span aria-hidden="true">⚑</span> Flag as incorrect
            </Button>
          </div>
        )}

        {canVote && flagFormOpen && (
          <form className="verification-flag-form" onSubmit={submitFlag} noValidate>
            <FormTextArea
              id="flag-comment"
              label="Why does this report look incorrect? (optional)"
              name="comment"
              rows={3}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="e.g. I passed here an hour ago and the road was clear."
              maxLength={FLAG_COMMENT_MAX_LENGTH}
              showCount
              error={commentError}
              disabled={busy}
            />
            <div className="btn-group">
              <Button
                type="submit"
                variant="danger"
                size="sm"
                loading={pendingVote === VERIFICATION_TYPE.FLAG}
                loadingText="Sending flag..."
              >
                Submit flag
              </Button>
              <Button variant="ghost" size="sm" onClick={cancelFlag} disabled={busy}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        {isGuest && (
          <p className="verification-note">You need to log in to confirm or flag a report.</p>
        )}
        {!isGuest && !userVote && !blockedReason && (
          <p className="verification-note">You can vote once on each report.</p>
        )}
      </div>
    </section>
  );
}

export default VerificationButtons;