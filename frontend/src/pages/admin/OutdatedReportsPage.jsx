import { useLiveData } from "../../context/LiveDataContext.jsx";
import { message } from "../../api/axiosClient.js";
import { getOutdatedHazards, changeHazardStatus } from "../../api/adminHazardApi.js";
import { hoursSinceUpdate } from "../../utils/hazardRules.js";
import { useState } from "react";
import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS, adminHazardReviewPath } from "../../routes/paths.js";
import { HAZARD_STATUS } from "../../utils/constants.js";
import { formatDateTime } from "../../utils/formatters.js";
import { clampPage, formatAge, paginate } from "../../utils/adminHelpers.js";
import ConsoleHeader from "../../components/admin/ConsoleHeader.jsx";
import FilterTabs from "../../components/admin/FilterTabs.jsx";
import HazardReportTable from "../../components/admin/HazardReportTable.jsx";
import Alert from "../../components/common/Alert.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import Icon from "../../components/common/Icon.jsx";



const PAGE_SIZE = 10;

const OUTDATED_ACTIONS = {
  keep: {
    status: HAZARD_STATUS.VERIFIED,
    title: "Keep this report?",
    message:
      "The hazard is still there. The report is marked as Verified and its last update time is reset, so it leaves this list.",
    confirmLabel: "Keep report",
    loadingText: "Saving...",
    variant: "success",
    done: "kept and marked as verified",
  },
  review: {
    status: HAZARD_STATUS.UNDER_REVIEW,
    title: "Mark this report for review?",
    message:
      "Use this when you are not sure the hazard is still there. The report stays on the map with an Under review badge while you check it.",
    confirmLabel: "Mark under review",
    loadingText: "Saving...",
    variant: "primary",
    done: "marked as under review",
  },
  archive: {
    status: HAZARD_STATUS.ARCHIVED,
    title: "Archive this report?",
    message: "The hazard is over. The report is hidden from the public map and counts as resolved.",
    confirmLabel: "Archive report",
    loadingText: "Archiving...",
    variant: "secondary",
    done: "archived",
  },
  remove: {
    status: HAZARD_STATUS.REMOVED,
    title: "Remove this report?",
    message: "Use this for false or inappropriate reports. It is hidden from everyone except administrators.",
    confirmLabel: "Remove report",
    loadingText: "Removing...",
    variant: "danger",
    done: "removed",
  },
};

const VIEWS = {
  all: () => true,
  marked: (report) => report.status === HAZARD_STATUS.OUTDATED,
  quiet: (report) => report.status !== HAZARD_STATUS.OUTDATED,
};

function OutdatedReportsPage() {
  const { hazards: initial } = useLiveData();
  const [reports, setReports] = useState(initial);
  const [actionError, setActionError] = useState("");
  const [view, setView] = useState("all");
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState(null); // { report, key }
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const action = pending ? OUTDATED_ACTIONS[pending.key] : null;

  const visible = reports.filter(VIEWS[view]);
  const currentPage = clampPage(page, visible.length, PAGE_SIZE);
  const pageRows = paginate(visible, currentPage, PAGE_SIZE);
  const marked = reports.filter(VIEWS.marked).length;
  const oldest = reports.length > 0 ? formatAge(hoursSinceUpdate(reports[0])) : "None";

  const confirmAction = async () => {
    setSaving(true);
    setActionError("");
    try {
      const updated = await changeHazardStatus(pending.report.report_id, action.status);
      setReports(rows => rows.filter(row => row.report_id !== updated.report_id || updated.is_potentially_outdated).map(row => row.report_id === updated.report_id ? updated : row));
      setNotice(`${pending.report.category_name} report #${pending.report.report_id} was ${action.done}. The change is in the activity log.`);
      try { setReports(await getOutdatedHazards()); } catch { /* local state reflects the committed action */ }
    } catch (error) { setActionError(message(error)); }
    finally { setSaving(false); setPending(null); }
  };

  const renderActions = (report) => (
    <>
      <button
        type="button"
        className="btn btn-ghost btn-sm con-quick-ok"
        onClick={() => setPending({ report, key: "keep" })}
        aria-label={`Keep ${report.category_name} report ${report.report_id}`}
      >
        <Icon name="check-circle" />
        Keep
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => setPending({ report, key: "review" })}
        aria-label={`Mark ${report.category_name} report ${report.report_id} for review`}
        title="Mark under review"
      >
        <Icon name="eye" />
        <span className="con-action-text">Review later</span>
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => setPending({ report, key: "archive" })}
        aria-label={`Archive ${report.category_name} report ${report.report_id}`}
        title="Archive"
      >
        <Icon name="archive" />
        <span className="con-action-text">Archive</span>
      </button>
      <button
        type="button"
        className="btn btn-danger-ghost btn-sm"
        onClick={() => setPending({ report, key: "remove" })}
        aria-label={`Remove ${report.category_name} report ${report.report_id}`}
        title="Remove"
      >
        <Icon name="trash" />
        <span className="con-action-text">Remove</span>
      </button>
      <RouterLink
        to={adminHazardReviewPath(report.report_id)}
        className="btn btn-outline btn-sm"
        aria-label={`Open ${report.category_name} report ${report.report_id}`}
      >
        Open
      </RouterLink>
    </>
  );

  return (
    <div className="page con-page">
      <ConsoleHeader
        section="Manage"
        titleId="outdated-reports-title"
        title="Outdated reports"
        lead="Reports that may no longer be true. Keep the ones that are, archive hazards that are over and remove false reports."
        back={{ to: PATHS.ADMIN_HAZARDS, label: "Hazard reports" }}
        meta={[
          { label: "To check", value: reports.length, tone: "warn" },
          { label: "Marked outdated", value: marked, tone: "idle" },
          { label: "Past freshness window", value: reports.length - marked },
          { label: "Longest without an update", value: oldest },
        ]}
      />

      <div className="con-rule-band">
        <Icon name="clock" size="sm" />
        <p>
          A report appears here when its status is <strong>Outdated</strong>, or when a pending or verified
          report has passed the configured freshness window. Ages are calculated using the current time.
        </p>
      </div>

      {notice && <Alert variant="success">{notice}</Alert>}
      {actionError && <Alert variant="danger">{actionError}</Alert>}

      {reports.length > 0 ? (
        <>
          <FilterTabs
            label="Which outdated reports to show"
            value={view}
            onChange={(value) => {
              setView(value);
              setPage(1);
            }}
            options={[
              { value: "all", label: "All", count: reports.length },
              { value: "marked", label: "Marked outdated", count: marked, tone: "idle" },
              {
                value: "quiet",
                label: "Past freshness window",
                count: reports.length - marked,
                tone: "warn",
              },
            ]}
          />
          {visible.length > 0 ? (
            <div className="con-table-block">
              <HazardReportTable
                reports={pageRows}
                caption="Potentially outdated hazard reports, oldest update first"
                variant="outdated"
                hoursSince={hoursSinceUpdate}
                renderActions={renderActions}
              />
              <Pagination
                page={currentPage}
                pageSize={PAGE_SIZE}
                totalItems={visible.length}
                itemLabel="reports"
                onPageChange={setPage}
              />
            </div>
          ) : (
            <EmptyState icon="check-circle" title="Nothing in this group" message="Choose another tab above." />
          )}
        </>
      ) : (
        <EmptyState
          icon="check-circle"
          title="No outdated reports"
          message="Every active report has been updated recently."
          action={
            <RouterLink to={PATHS.ADMIN_HAZARDS} className="btn btn-secondary">
              See all hazard reports
            </RouterLink>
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
            <span>{formatAge(hoursSinceUpdate(pending.report))} without an update</span>
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

export default OutdatedReportsPage;