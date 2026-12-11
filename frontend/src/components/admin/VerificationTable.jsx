import { RELIABILITY_LABELS, VERIFICATION_TYPE } from "../../utils/constants.js";
import { formatDateTime } from "../../utils/formatters.js";
import { initials, percent } from "../../utils/adminHelpers.js";
import Icon from "../common/Icon.jsx";

// Community verification of one hazard report, for the admin Review page (Redesign R7):
// a confirm / flag balance bar, the reliability level with the rule behind it, and
// every vote with its comment, so the administrator can judge disputed reports.
// The rules themselves are not changed here: one vote per user, reliability from the
// confirmation count returned by the backend.
//
// Props:
//   verifications - [{ verification_id, user_name, verification_type, comment, verified_at }]
//   report        - the report (confirm_count, flag_count, reliability_level)
function VerificationTable({ verifications, report }) {
  const confirms = report.confirm_count;
  const flags = report.flag_count;
  const total = confirms + flags;
  const disputed = confirms > 0 && flags > 0;
  const flagShare = percent(flags, total);

  return (
    <section className="con-panel" aria-labelledby="verification-title">
      <div className="con-panel-head">
        <h2 id="verification-title" className="con-panel-title">
          Community verification
        </h2>
        {disputed && <span className="con-disputed">Disputed</span>}
      </div>

      <div className="con-verify-summary">
        <div className="con-verify-figures">
          <p className="con-verify-figure tone-ok">
            <span className="con-verify-number">{confirms}</span>
            <span className="con-verify-label">
              <Icon name="check" size="xs" />
              {confirms === 1 ? "confirmation" : "confirmations"}
            </span>
          </p>
          <p className="con-verify-figure tone-bad">
            <span className="con-verify-number">{flags}</span>
            <span className="con-verify-label">
              <Icon name="flag" size="xs" />
              {flags === 1 ? "flag" : "flags"}
            </span>
          </p>
          <p className="con-verify-figure">
            <span className="con-verify-number con-verify-level">
              {RELIABILITY_LABELS[report.reliability_level]?.replace(" reliability", "") || "Low"}
            </span>
            <span className="con-verify-label">reliability</span>
          </p>
        </div>

        <div
          className="con-balance"
          role="img"
          aria-label={
            total === 0 ? "No votes yet" : `${confirms} confirmations and ${flags} flags, ${flagShare}% flags`
          }
        >
          {total > 0 ? (
            <>
              <span className="con-balance-ok" style={{ width: `${100 - flagShare}%` }} />
              <span className="con-balance-bad" style={{ width: `${flagShare}%` }} />
            </>
          ) : (
            <span className="con-balance-empty" />
          )}
        </div>

        <p className="con-verify-rule">
          Reliability comes from confirmations: 2 or more is medium,{" "}
          5 or more is high. Each registered user can vote once per report.
        </p>
      </div>

      {verifications.length === 0 ? (
        <p className="con-panel-empty">Nobody has confirmed or flagged this report yet.</p>
      ) : (
        <ol className="con-votes-list" aria-label="Votes on this report, oldest first">
          {verifications.map((vote) => {
            const confirm = vote.verification_type === VERIFICATION_TYPE.CONFIRM;
            return (
              <li key={vote.verification_id} className={`con-vote ${confirm ? "tone-ok" : "tone-bad"}`}>
                <span className="con-avatar con-avatar-sm" aria-hidden="true">
                  {initials(vote.user_name)}
                </span>
                <div className="con-vote-text">
                  <p className="con-vote-line">
                    <span className="con-vote-name">{vote.user_name}</span>
                    <span className="con-vote-kind">
                      <Icon name={confirm ? "check" : "flag"} size="xs" />
                      {confirm ? "Confirmed" : "Flagged"}
                    </span>
                  </p>
                  {!confirm && (
                    <p className="con-vote-comment">
                      {vote.comment ? `"${vote.comment}"` : <span className="con-muted">No comment given</span>}
                    </p>
                  )}
                </div>
                <time dateTime={vote.verified_at} className="con-vote-time con-data">
                  {formatDateTime(vote.verified_at)}
                </time>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default VerificationTable;