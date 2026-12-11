import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ACCOUNT_STATUS, ACCOUNT_STATUS_LABELS, USER_ROLE, USER_ROLE_LABELS } from "../../utils/constants.js";
import { changeUserStatus, getUsers, getUserById } from "../../api/adminUserApi.js";
import useAuth from "../../hooks/useAuth.js";
import { clampPage, matchesSearch, paginate } from "../../utils/adminHelpers.js";
import ConsoleHeader from "../../components/admin/ConsoleHeader.jsx";
import AdminToolbar from "../../components/admin/AdminToolbar.jsx";
import UserTable from "../../components/admin/UserTable.jsx";
import Alert from "../../components/common/Alert.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormSelect from "../../components/common/Select.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import Pagination from "../../components/common/Pagination.jsx";


const PAGE_SIZE = 8;

const ROLE_OPTIONS = [
  { value: "", label: "Everyone" },
  { value: USER_ROLE.USER, label: "Users" },
  { value: USER_ROLE.ADMIN, label: "Administrators" },
];

function ManageUsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") || "";
  const role = Object.values(USER_ROLE).includes(searchParams.get("role")) ? searchParams.get("role") : "";
  const status = Object.values(ACCOUNT_STATUS).includes(searchParams.get("status"))
    ? searchParams.get("status")
    : "";

  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null); // user waiting for confirmation
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ variant: "", text: "" });

  const { user: actor } = useAuth();
  const [loadState, setLoadState] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoadState("loading");
    getUsers(controller.signal).then(rows => {
      if (!controller.signal.aborted) { setUsers(rows); setLoadState("ready"); }
    }).catch(() => {
      if (!controller.signal.aborted) setLoadState("error");
    });
    return () => controller.abort();
  }, [attempt]);
  const setFilter = (name, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next, { replace: true });
    setPage(1);
  };
  const resetFilters = () => {
    setSearchParams({}, { replace: true });
    setPage(1);
  };

  const visible = users.filter(
    (user) =>
      matchesSearch(search, [user.full_name, user.email, user.user_id]) &&
      (role === "" || user.role === role) &&
      (status === "" || user.account_status === status),
  );
  const filtersActive = search !== "" || role !== "" || status !== "";
  const currentPage = clampPage(page, visible.length, PAGE_SIZE);
  const pageRows = paginate(visible, currentPage, PAGE_SIZE);

  const admins = users.filter((user) => user.role === USER_ROLE.ADMIN).length;
  const suspendedCount = users.filter((user) => user.account_status === ACCOUNT_STATUS.SUSPENDED).length;

  const suspending = target?.account_status === ACCOUNT_STATUS.ACTIVE;

  const confirmChange = async () => {
    setSaving(true);
    
    const result = await changeUserStatus(target.user_id, suspending ? ACCOUNT_STATUS.SUSPENDED : ACCOUNT_STATUS.ACTIVE);
    if (result.error) {
      setNotice({ variant: "danger", text: result.error });
    } else {
      setUsers(rows => rows.map(row => row.user_id === result.user.user_id ? { ...row, ...result.user } : row));
      setNotice({
        variant: "success",
        text: `${result.user.full_name}'s account is now ${ACCOUNT_STATUS_LABELS[result.user.account_status].toLowerCase()}. The change is in the activity log.`,
      });
    }
    setSaving(false);
    setTarget(null);
  };

  if (loadState !== "ready") return (
    <section className="live-state" role={loadState === "error" ? "alert" : "status"}>
      <h1>{loadState === "error" ? "Unable to load accounts" : "Loading accounts…"}</h1>
      {loadState === "error" ? <button type="button" className="btn btn-primary" onClick={() => setAttempt(n => n + 1)}>Try again</button> : <span className="live-spinner" aria-hidden="true"/>}
    </section>
  );
  return (
    <div className="page con-page">
      <ConsoleHeader
        section="Manage"
        titleId="manage-users-title"
        title="Users"
        lead="Everyone registered on ResQMap. Suspend accounts that misuse the platform and activate them again when it is resolved."
        meta={[
          { label: "Accounts", value: users.length },
          { label: "Active", value: users.length - suspendedCount, tone: "ok" },
          { label: "Suspended", value: suspendedCount, tone: "bad" },
          { label: "Administrators", value: admins },
        ]}
      />

      {notice.text && <Alert variant={notice.variant}>{notice.text}</Alert>}

      <AdminToolbar
        label="Search and filter users"
        searchId="user-search"
        searchLabel="Search users"
        searchPlaceholder="Search by name, email or ID"
        search={search}
        onSearch={(value) => setFilter("q", value)}
        shown={visible.length}
        total={users.length}
        itemLabel="accounts"
        canReset={filtersActive}
        onReset={resetFilters}
      >
        <div className="segmented con-segmented" role="group" aria-label="Filter by role">
          {ROLE_OPTIONS.map((option) => (
            <button
              key={option.value || "all"}
              type="button"
              className="segmented-option"
              aria-pressed={role === option.value}
              onClick={() => setFilter("role", option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <FormSelect
          id="user-status-filter"
          label="Account status"
          placeholder="Any status"
          options={Object.values(ACCOUNT_STATUS).map((value) => ({
            value,
            label: ACCOUNT_STATUS_LABELS[value],
          }))}
          value={status}
          onChange={(event) => setFilter("status", event.target.value)}
        />
      </AdminToolbar>

      {visible.length > 0 ? (
        <div className="con-table-block">
          <UserTable users={pageRows} currentAdminId={actor.user_id} onToggleStatus={setTarget} />
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            totalItems={visible.length}
            itemLabel="accounts"
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState
          icon="users"
          title="No accounts match these filters"
          message="Try another name, email, role or status, or clear the filters."
          action={
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Clear filters
            </button>
          }
        />
      )}

      <p className="con-footnote">
        Roles: {USER_ROLE_LABELS[USER_ROLE.USER]} and {USER_ROLE_LABELS[USER_ROLE.ADMIN]}. Administrators can change eligible accounts' roles from their details page. Accounts are suspended, never deleted.
      </p>

      <ConfirmDialog
        open={target !== null}
        title={suspending ? "Suspend this account?" : "Activate this account?"}
        message={
          suspending
            ? "They will not be able to log in, report hazards or vote until the account is activated again. Their existing reports stay."
            : "They will be able to log in and use ResQMap again."
        }
        confirmLabel={suspending ? "Suspend account" : "Activate account"}
        loadingText="Saving..."
        variant={suspending ? "danger" : "success"}
        loading={saving}
        onConfirm={confirmChange}
        onCancel={() => setTarget(null)}
      >
        {target && (
          <p className="modal-summary">
            <strong>{target.full_name}</strong>
            <span>{target.email}</span>
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

export default ManageUsersPage;