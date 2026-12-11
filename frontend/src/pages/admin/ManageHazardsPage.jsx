import { useLiveData } from "../../context/LiveDataContext.jsx";
import { message } from "../../api/axiosClient.js";
import { changeHazardStatus } from "../../api/adminHazardApi.js";
import { useState } from "react";
import { Link as RouterLink, useSearchParams } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS, adminHazardReviewPath } from "../../routes/paths.js";
import { ALL_HAZARD_STATUSES, HAZARD_STATUS, HAZARD_STATUS_LABELS } from "../../utils/constants.js";
import {
  DECISION_STATUSES,
  HAZARD_STATUS_TONE,
  clampPage,
  countBy,
  matchesSearch,
  paginate,
} from "../../utils/adminHelpers.js";
import ConsoleHeader from "../../components/admin/ConsoleHeader.jsx";
import AdminToolbar from "../../components/admin/AdminToolbar.jsx";
import FilterTabs from "../../components/admin/FilterTabs.jsx";
import HazardReportTable from "../../components/admin/HazardReportTable.jsx";
import { HAZARD_REVIEW_ACTIONS } from "../../components/admin/HazardReviewActions.jsx";
import Alert from "../../components/common/Alert.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import FormSelect from "../../components/common/Select.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import Icon from "../../components/common/Icon.jsx";



const PAGE_SIZE = 10;

function ManageHazardsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = ALL_HAZARD_STATUSES.includes(searchParams.get("status")) ? searchParams.get("status") : "";
  const categoryId = searchParams.get("type") || "";
  const search = searchParams.get("q") || "";
  const flaggedOnly = searchParams.get("flags") === "1";

  const { hazards: initial, hazardCategories } = useLiveData();
  const [reports, setReports] = useState(initial);
  const [actionError, setActionError] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState(null); // { report, status } waiting for confirmation
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const setFilter = (name, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next, { replace: true });
    setPage(1);
  };
  const resetFilters = () => {
    setSearchParams({}, { replace: true });
    setDateFrom(""); setDateTo("");
    setPage(1);
  };

  // Everything except the status, so each status tab can show how many reports it holds.
  const matching = reports.filter(
    (report) =>
      matchesSearch(search, [
        report.description,
        report.category_name,
        report.reporter.full_name,
        report.report_id,
      ]) &&
      (categoryId === "" || String(report.hazard_category_id) === categoryId) &&
      (!flaggedOnly || report.flag_count > 0) &&
      (!dateFrom || new Date(report.reported_at) >= new Date(dateFrom + "T00:00:00")) &&
      (!dateTo || new Date(report.reported_at) < new Date(new Date(dateTo + "T00:00:00").getTime() + 86400000)),
  );
  const visible = matching.filter((report) => status === "" || report.status === status);
  const byStatus = countBy(matching, "status");
  const currentPage = clampPage(page, visible.length, PAGE_SIZE);
  const pageRows = paginate(visible, currentPage, PAGE_SIZE);
  const filtersActive = status !== "" || categoryId !== "" || search !== "" || flaggedOnly || Boolean(dateFrom || dateTo);

  const needDecision = reports.filter((report) => DECISION_STATUSES.includes(report.status)).length;
  const withFlags = reports.filter((report) => report.flag_count > 0).length;

  const confirmAction = async () => {
    setSaving(true);
    setActionError("");
    try {
      const updated = await changeHazardStatus(pending.report.report_id, pending.status);
      setReports(rows => rows.map(row => row.report_id === updated.report_id ? updated : row));
      setNotice(`${updated.category_name} report #${updated.report_id} is now ${HAZARD_STATUS_LABELS[updated.status].toLowerCase()}. The change is in the activity log.`);
    } catch (error) { setActionError(message(error)); }
    finally { setSaving(false); setPending(null); }
  };

  // Reports that still need a decision get quick Verify / Remove buttons next to Review.
  const renderActions = (report) => (
    <>
      {DECISION_STATUSES.includes(report.status) && (
        <>
          <button
            type="button"
            className="btn btn-ghost btn-sm con-quick-ok"
            onClick={() => setPending({ report, status: HAZARD_STATUS.VERIFIED })}
            aria-label={`Verify ${report.category_name} report ${report.report_id}`}
            title="Verify"
          >
            <Icon name="check-circle" />
            <span className="con-action-text">Verify</span>
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm"
            onClick={() => setPending({ report, status: HAZARD_STATUS.REMOVED })}
            aria-label={`Reject and remove ${report.category_name} report ${report.report_id}`}
            title="Reject and remove"
          >
            <Icon name="x-circle" />
            <span className="con-action-text">Remove</span>
          </button>
        </>
      )}
      <RouterLink
        to={adminHazardReviewPath(report.report_id)}
        className="btn btn-outline btn-sm"
        aria-label={`Review ${report.category_name} report ${report.report_id}`}
      >
        Review
      </RouterLink>
    </>
  );

  const action = pending ? HAZARD_REVIEW_ACTIONS[pending.status] : null;

  const statusTabs = [
    { value: "", label: "All", count: matching.length },
    ...ALL_HAZARD_STATUSES.map((value) => ({
      value,
      label: HAZARD_STATUS_LABELS[value],
      count: byStatus[value] || 0,
      tone: HAZARD_STATUS_TONE[value],
    })),
  ];

  return (
    <div className="page con-page">
      <ConsoleHeader
        section="Manage"
        titleId="manage-hazards-title"
        title="Hazard reports"
        lead="Review what the community reports. Verify real hazards, keep an eye on disputed ones, and remove false or inappropriate reports."
        meta={[
          { label: "All reports", value: reports.length },
          { label: "Need a decision", value: needDecision, tone: "warn" },
          { label: "With community flags", value: withFlags, tone: "bad" },
        ]}
        actions={
          <RouterLink to={PATHS.ADMIN_HAZARDS_OUTDATED} className="btn btn-outline">
            <Icon name="clock" />
            Outdated reports
          </RouterLink>
        }
      />

      {notice && <Alert variant="success">{notice}</Alert>}
      {actionError && <Alert variant="danger">{actionError}</Alert>}

      <FilterTabs
        label="Filter by status"
        value={status}
        onChange={(value) => setFilter("status", value)}
        options={statusTabs}
      />

      <div className="live-date-range"><label>Reported from <input type="date" value={dateFrom} onChange={event => {setDateFrom(event.target.value);setPage(1);}}/></label><label>Reported through <input type="date" value={dateTo} min={dateFrom || undefined} onChange={event => {setDateTo(event.target.value);setPage(1);}}/></label></div>
      <AdminToolbar
        label="Search and filter hazard reports"
        searchId="hazard-search"
        searchLabel="Search reports"
        searchPlaceholder="Search description, reporter or report number"
        search={search}
        onSearch={(value) => setFilter("q", value)}
        shown={visible.length}
        total={reports.length}
        itemLabel="reports"
        canReset={filtersActive}
        onReset={resetFilters}
      >
        <FormSelect
          id="hazard-type-filter"
          label="Hazard type"
          placeholder="All hazard types"
          options={hazardCategories.map((category) => ({
            value: String(category.hazard_category_id),
            label: category.category_name,
          }))}
          value={categoryId}
          onChange={(event) => setFilter("type", event.target.value)}
        />
        <button
          type="button"
          className="chip con-toolbar-chip"
          aria-pressed={flaggedOnly}
          onClick={() => setFilter("flags", flaggedOnly ? "" : "1")}
        >
          <Icon name="flag" size="xs" />
          Has community flags
          <span className="chip-count">{withFlags}</span>
        </button>
      </AdminToolbar>

      {visible.length > 0 ? (
        <div className="con-table-block">
          <HazardReportTable reports={pageRows} caption="Hazard reports" renderActions={renderActions} />
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            totalItems={visible.length}
            itemLabel="reports"
            onPageChange={setPage}
          />
        </div>
      ) : (
        <EmptyState
          icon="hazard"
          title="No reports match these filters"
          message="Try another status, hazard type or search, or clear the filters to see every report."
          action={
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Clear filters
            </button>
          }
        />
      )}

      <ConfirmDialog
        open={pending !== null}
        title={action?.title}
        message={action?.message}
        confirmLabel={action?.confirmLabel}
        loadingText={action?.loadingText}
        variant={action?.variant}
        loading={saving}
        onConfirm={confirmAction}
        onCancel={() => setPending(null)}
      >
        {pending && (
          <p className="modal-summary">
            <strong>
              {pending.report.category_name} · Report #{pending.report.report_id}
            </strong>
            <span>{pending.report.description}</span>
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

export default ManageHazardsPage;