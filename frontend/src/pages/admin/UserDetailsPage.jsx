import { useEffect, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import {
  ACCOUNT_STATUS,
  ACCOUNT_STATUS_BADGES,
  ACCOUNT_STATUS_LABELS,
  ACTIVITY_TARGET_TYPE,
  ALL_HAZARD_STATUSES,
  HAZARD_STATUS_LABELS,
  USER_ROLE,
  USER_ROLE_LABELS,
} from "../../utils/constants.js";
import { formatDateTime } from "../../utils/formatters.js";
import { changeUserStatus, changeUserRole, getUserById } from "../../api/adminUserApi.js";
import useAuth from "../../hooks/useAuth.js";
import { HAZARD_STATUS_TONE, countBy, initials } from "../../utils/adminHelpers.js";
import ConsoleHeader from "../../components/admin/ConsoleHeader.jsx";
import HazardReportTable from "../../components/admin/HazardReportTable.jsx";
import ActivityLogTable from "../../components/admin/ActivityLogTable.jsx";
import Alert from "../../components/common/Alert.jsx";
import Badge from "../../components/common/Badge.jsx";
import Button from "../../components/common/Button.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";



const BACK = { to: PATHS.ADMIN_USERS, label: "Users" };

function UserDetailsPage() {
  const { userId } = useParams();
  // The key gives the page a fresh start when moving from one user to another.
  return <UserDetailsContent key={userId} userId={userId} />;
}

function UserDetailsContent({ userId }) {
  const [user, setUser] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [roleConfirm, setRoleConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ variant: "", text: "" });

  const { user: actor } = useAuth();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    getUserById(userId).then(setUser).catch(() => setNotice({variant: "danger", text: "Unable to load this account."})).finally(() => setLoading(false));
  }, [userId]);
  if (loading) return <p>Loading account…</p>;
  if (!user && notice.text) return <Alert variant="danger">{notice.text}</Alert>;
  if (!user) {
    return (
      <div className="page con-page">
        <ConsoleHeader section="Users" title="User not found" back={BACK} />
        <EmptyState
          icon="users"
          title="This account does not exist"
          message={`There is no user with the ID "${userId}".`}
          action={
            <RouterLink to={PATHS.ADMIN_USERS} className="btn btn-primary">
              See all users
            </RouterLink>
          }
        />
      </div>
    );
  }

  const isSelf = user.user_id === actor.user_id;
  const isAdmin = user.role === USER_ROLE.ADMIN;
  const suspended = user.account_status === ACCOUNT_STATUS.SUSPENDED;
  const reports = user.reports || [];
  const byStatus = countBy(reports, "status");
  const accountLogs = user.activity_logs || [];

  const confirmChange = async () => {
    setSaving(true);
    
    const result = await changeUserStatus(user.user_id, suspended ? ACCOUNT_STATUS.ACTIVE : ACCOUNT_STATUS.SUSPENDED);
    if (result.error) {
      setNotice({ variant: "danger", text: result.error });
    } else {
      setUser(await getUserById(userId).catch(() => ({ ...user, ...result.user })));
      setNotice({
        variant: "success",
        text: `The account is now ${ACCOUNT_STATUS_LABELS[result.user.account_status].toLowerCase()}. The change is in the activity log.`,
      });
    }
    setSaving(false);
    setConfirming(false);
  };

  const confirmRole = async () => {
    setSaving(true);
    try {
      const result = await changeUserRole(user.user_id, roleConfirm);
      if (result.error) setNotice({variant:"danger",text:result.error});
      else {
        setUser(await getUserById(userId).catch(() => ({...user, ...result.user})));
        setNotice({variant:"success",text:"Role updated. Existing sessions were revoked."});
      }
    } finally {setSaving(false);setRoleConfirm(null);}
  };

  return (
    <div className="page con-page">
      <ConsoleHeader
        section={`Account ${user.user_id}`}
        titleId="user-details-title"
        title={user.full_name}
        back={BACK}
        actions={
          !isSelf && (
            <Button
              variant={suspended ? "success" : "danger-ghost"}
              icon={suspended ? "check-circle" : "lock"}
              onClick={() => setConfirming(true)}
            >
              {suspended ? "Activate account" : "Suspend account"}
            </Button>
          )
        }
      >
        <div className="con-case-badges">
          {isAdmin ? (
            <Badge className="badge-primary" icon="shield-check">
              {USER_ROLE_LABELS[user.role]}
            </Badge>
          ) : (
            <span className="con-role">{USER_ROLE_LABELS[user.role]}</span>
          )}
          <Badge className={ACCOUNT_STATUS_BADGES[user.account_status]}>
            {ACCOUNT_STATUS_LABELS[user.account_status]}
          </Badge>
          {isSelf && <span className="con-you">Your account</span>}
        </div>
      </ConsoleHeader>

      {notice.text && <Alert variant={notice.variant}>{notice.text}</Alert>}
      {isSelf && (
        <Alert variant="info">This is your own account. You can't suspend yourself.</Alert>
      )}

      {!isSelf && <section className="con-panel live-role-panel"><div className="con-panel-head"><h2 className="con-panel-title">Account permissions</h2></div><p>Changing a role revokes existing sessions. Only grant administrator access to trusted operators.</p><button type="button" className="btn btn-outline" disabled={saving || (suspended && !isAdmin)} onClick={() => setRoleConfirm(isAdmin ? "user" : "admin")}>{isAdmin ? "Change to regular user" : "Grant administrator role"}</button></section>}
      <ConfirmDialog open={Boolean(roleConfirm)} title="Confirm role change" message={`Change ${user.full_name}'s role to ${roleConfirm || ""}? Their sessions will be revoked.`} confirmLabel="Change role" loading={saving} onConfirm={confirmRole} onCancel={() => setRoleConfirm(null)} />
      <div className="con-profile">
        <aside className="con-profile-side" aria-label="Account details">
          <section className="con-panel" aria-labelledby="user-account-title">
            <div className="con-profile-id">
              <span className={`con-avatar con-avatar-lg ${isAdmin ? "is-admin" : ""}`} aria-hidden="true">
                {initials(user.full_name)}
              </span>
              <div>
                <h2 id="user-account-title" className="con-profile-name">
                  {user.full_name}
                </h2>
                <p className="con-profile-email con-break">{user.email}</p>
              </div>
            </div>
            <dl className="dl con-profile-list">
              <div>
                <dt>User ID</dt>
                <dd className="con-data">{user.user_id}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{user.phone || <span className="con-muted">Not provided</span>}</dd>
              </div>
              <div>
                <dt>Registered</dt>
                <dd>
                  <time dateTime={user.created_at}>{formatDateTime(user.created_at)}</time>
                </dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>{USER_ROLE_LABELS[user.role]}</dd>
              </div>
              <div>
                <dt>Account</dt>
                <dd>{ACCOUNT_STATUS_LABELS[user.account_status]}</dd>
              </div>
            </dl>
          </section>

          <section className="con-panel" aria-labelledby="user-reports-summary-title">
            <div className="con-panel-head">
              <h2 id="user-reports-summary-title" className="con-panel-title">
                Reports by status
              </h2>
              <span className="badge badge-count">{reports.length}</span>
            </div>
            {reports.length > 0 ? (
              <ul className="con-mini-legend">
                {ALL_HAZARD_STATUSES.filter((status) => byStatus[status]).map((status) => (
                  <li key={status} className={`tone-${HAZARD_STATUS_TONE[status]}`}>
                    <span className="status-dot" aria-hidden="true" />
                    <span>{HAZARD_STATUS_LABELS[status]}</span>
                    <span className="con-mini-legend-count">{byStatus[status]}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="con-panel-empty">No reports yet.</p>
            )}
          </section>
        </aside>

        <div className="con-profile-main">
          <section className="con-block" aria-labelledby="user-reports-title">
            <div className="con-block-head">
              <h2 id="user-reports-title" className="con-block-title">
                Hazard reports
              </h2>
              <p className="con-block-text">Every report this person has submitted, any status, newest first.</p>
            </div>
            {reports.length > 0 ? (
              <HazardReportTable
                reports={reports}
                caption={`Hazard reports by ${user.full_name}`}
                hideReporter
              />
            ) : (
              <EmptyState icon="reports" title="No reports" message="This person has not reported any hazards yet." />
            )}
          </section>

          <section className="con-panel" aria-labelledby="user-activity-title">
            <div className="con-panel-head">
              <h2 id="user-activity-title" className="con-panel-title">
                Account history
              </h2>
              <span className="con-panel-note">Suspensions and activations</span>
            </div>
            {accountLogs.length > 0 ? (
              <ActivityLogTable logs={accountLogs} caption={`Administrator actions on ${user.full_name}`} />
            ) : (
              <p className="con-panel-empty">No administrator has changed this account.</p>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        title={suspended ? "Activate this account?" : "Suspend this account?"}
        message={
          suspended
            ? "They will be able to log in and use ResQMap again."
            : "They will not be able to log in, report hazards or vote until the account is activated again. Their existing reports stay."
        }
        confirmLabel={suspended ? "Activate account" : "Suspend account"}
        loadingText="Saving..."
        variant={suspended ? "success" : "danger"}
        loading={saving}
        onConfirm={confirmChange}
        onCancel={() => setConfirming(false)}
      >
        <p className="modal-summary">
          <strong>{user.full_name}</strong>
          <span>{user.email}</span>
        </p>
      </ConfirmDialog>
    </div>
  );
}

export default UserDetailsPage;