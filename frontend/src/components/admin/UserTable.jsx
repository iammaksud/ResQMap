import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { adminUserDetailsPath } from "../../routes/paths.js";
import {
  ACCOUNT_STATUS,
  ACCOUNT_STATUS_BADGES,
  ACCOUNT_STATUS_LABELS,
  USER_ROLE,
  USER_ROLE_LABELS,
} from "../../utils/constants.js";
import { formatShortDate, initials } from "../../utils/adminHelpers.js";
import Badge from "../common/Badge.jsx";
import Icon from "../common/Icon.jsx";

// Table of user accounts for the admin "Users" page (Redesign R7).
// Desktop (1024px and wider): a ruled table. Phones and tablets: each row becomes a
// compact block (.con-table rules in styles/admin.css).
// Users are suspended, never deleted, and roles can't be changed here: the backend only
// offers PATCH /api/admin/users/{user_id}/status.
//
// Props:
//   users          - [{ user_id, full_name, email, created_at, role, account_status, report_count }]
//   currentAdminId - the logged-in admin (they can't suspend themselves)
//   onToggleStatus - called with the user when Suspend or Activate is pressed
function UserTable({ users, currentAdminId, onToggleStatus }) {
  return (
    <div className="table-wrapper con-table-wrap">
      <table className="table con-table">
        <caption className="sr-only">User accounts</caption>
        <thead>
          <tr>
            <th scope="col">Account</th>
            <th scope="col">Role</th>
            <th scope="col">Status</th>
            <th scope="col" className="is-numeric">
              Reports
            </th>
            <th scope="col">Registered</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const isSelf = user.user_id === currentAdminId;
            const suspended = user.account_status === ACCOUNT_STATUS.SUSPENDED;
            const isAdmin = user.role === USER_ROLE.ADMIN;
            return (
              <tr key={user.user_id} className={suspended ? "is-muted" : ""}>
                <td className="con-cell-title con-cell-wide">
                  <span className="con-entity">
                    <span className={`con-avatar ${isAdmin ? "is-admin" : ""}`} aria-hidden="true">
                      {initials(user.full_name)}
                    </span>
                    <span className="con-entity-text">
                      <RouterLink to={adminUserDetailsPath(user.user_id)} className="con-entity-name">
                        {user.full_name}
                        {isSelf && <span className="con-you">You</span>}
                      </RouterLink>
                      <span className="con-entity-desc con-break">{user.email}</span>
                    </span>
                  </span>
                </td>
                <td data-label="Role">
                  {isAdmin ? (
                    <Badge className="badge-primary" icon="shield-check">
                      {USER_ROLE_LABELS[user.role]}
                    </Badge>
                  ) : (
                    <span className="con-role">{USER_ROLE_LABELS[user.role]}</span>
                  )}
                </td>
                <td data-label="Status">
                  <Badge className={ACCOUNT_STATUS_BADGES[user.account_status]}>
                    {ACCOUNT_STATUS_LABELS[user.account_status]}
                  </Badge>
                </td>
                <td data-label="Reports" className="is-numeric con-data">
                  {user.report_count}
                </td>
                <td data-label="Registered" className="con-data">
                  <time dateTime={user.created_at}>{formatShortDate(user.created_at)}</time>
                </td>
                <td className="con-cell-actions">
                  <div className="con-actions">
                    <RouterLink
                      to={adminUserDetailsPath(user.user_id)}
                      className="btn btn-outline btn-sm"
                      aria-label={`Open ${user.full_name}`}
                    >
                      Open
                    </RouterLink>
                    {!isSelf && (
                      <button
                        type="button"
                        className={`btn btn-sm ${suspended ? "btn-secondary" : "btn-danger-ghost"}`}
                        onClick={() => onToggleStatus(user)}
                        aria-label={`${suspended ? "Activate" : "Suspend"} ${user.full_name}`}
                      >
                        <Icon name={suspended ? "check-circle" : "lock"} />
                        {suspended ? "Activate" : "Suspend"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default UserTable;