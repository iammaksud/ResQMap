import { useLiveData } from "../../context/LiveDataContext.jsx";
import { useMemo, useState } from "react";
import { ACTIVITY_ACTION_LABELS, ACTIVITY_TARGET_LABELS, ACTIVITY_TARGET_TYPE } from "../../utils/constants.js";
import { formatDateTime } from "../../utils/formatters.js";
import { clampPage, countBy, matchesSearch, paginate } from "../../utils/adminHelpers.js";
import ConsoleHeader from "../../components/admin/ConsoleHeader.jsx";
import AdminToolbar from "../../components/admin/AdminToolbar.jsx";
import FilterTabs from "../../components/admin/FilterTabs.jsx";
import ActivityLogTable from "../../components/admin/ActivityLogTable.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormSelect from "../../components/common/Select.jsx";
import Pagination from "../../components/common/Pagination.jsx";



const PAGE_SIZE = 12;

function ActivityLogPage() {
  const { activity: logs } = useLiveData();
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");
  const [targetType, setTargetType] = useState("");
  const [actionType, setActionType] = useState("");
  const [adminName, setAdminName] = useState("");
  const [page, setPage] = useState(1);

  const admins = [...new Set(logs.map((log) => log.admin_name))].sort();
  const byArea = countBy(logs, "target_type");

  const visible = logs.filter(
    (log) =>
      matchesSearch(search, [log.target_name, log.admin_name, log.target_id]) &&
      (targetType === "" || log.target_type === targetType) &&
      (actionType === "" || log.action_type === actionType) &&
      (adminName === "" || log.admin_name === adminName) &&
      (!dateFrom || new Date(log.action_time) >= new Date(dateFrom + "T00:00:00")) &&
      (!dateTo || new Date(log.action_time) < new Date(new Date(dateTo + "T00:00:00").getTime() + 86400000)),
  );
  const filtersActive = search.trim() !== "" || targetType !== "" || actionType !== "" || adminName !== "" || Boolean(dateFrom || dateTo);
  const currentPage = clampPage(page, visible.length, PAGE_SIZE);
  const pageRows = paginate(visible, currentPage, PAGE_SIZE);

  const filterWith = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setTargetType("");
    setActionType("");
    setAdminName("");
    setDateFrom(""); setDateTo("");
    setPage(1);
  };

  return (
    <div className="page con-page">
      <ConsoleHeader
        section="Records"
        titleId="activity-log-title"
        title="Activity log"
        lead="What administrators have changed: resources, hazard report decisions and user accounts. Newest first."
        meta={[
          { label: "Entries", value: logs.length },
          { label: "Administrators", value: admins.length },
          { label: "Latest", value: logs[0] ? formatDateTime(logs[0].action_time) : "None" },
        ]}
      />

      <FilterTabs
        label="Filter by area"
        value={targetType}
        onChange={filterWith(setTargetType)}
        options={[
          { value: "", label: "Everything", count: logs.length },
          ...Object.values(ACTIVITY_TARGET_TYPE).map((value) => ({
            value,
            label: ACTIVITY_TARGET_LABELS[value],
            count: byArea[value] || 0,
          })),
        ]}
      />

      <div className="live-date-range"><label>From <input type="date" value={dateFrom} onChange={event => {setDateFrom(event.target.value);setPage(1);}}/></label><label>Through <input type="date" value={dateTo} min={dateFrom || undefined} onChange={event => {setDateTo(event.target.value);setPage(1);}}/></label></div>
      <AdminToolbar
        label="Search and filter activity"
        searchId="activity-search"
        searchLabel="Search activity"
        searchPlaceholder="Search by item, administrator or ID"
        search={search}
        onSearch={filterWith(setSearch)}
        shown={visible.length}
        total={logs.length}
        itemLabel="entries"
        canReset={filtersActive}
        onReset={resetFilters}
      >
        <FormSelect
          id="activity-action-filter"
          label="Action"
          placeholder="All actions"
          options={[...new Set(logs.map(log => log.action_type))].sort().map(value => ({ value, label: ACTIVITY_ACTION_LABELS[value] || value.replaceAll("_", " ") }))}
          value={actionType}
          onChange={(event) => filterWith(setActionType)(event.target.value)}
        />
        <FormSelect
          id="activity-admin-filter"
          label="Administrator"
          placeholder="All administrators"
          options={admins.map((name) => ({ value: name, label: name }))}
          value={adminName}
          onChange={(event) => filterWith(setAdminName)(event.target.value)}
        />
      </AdminToolbar>

      {visible.length > 0 ? (
        <div className="con-panel con-log-panel">
          <ActivityLogTable logs={pageRows} caption="Administrator activity, newest first" grouped />
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            totalItems={visible.length}
            itemLabel="entries"
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState
          icon="activity"
          title="No activity matches these filters"
          message="Try another area, action or administrator, or clear the filters."
          action={
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Clear filters
            </button>
          }
        />
      )}

      <p className="con-footnote">
        These records are generated by actual administrative operations and retained in the database.
      </p>
    </div>
  );
}

export default ActivityLogPage;