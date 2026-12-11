import { useLiveData } from "../../context/LiveDataContext.jsx";
import { message } from "../../api/axiosClient.js";
import { isClosedReport } from "../../utils/hazardRules.js";
import { getHazardById } from "../../api/hazardApi.js";
import { addReportUpdate } from "../../api/reportUpdateApi.js";
import ReportImageManager from "../../components/hazards/ReportImageManager.jsx";
import { useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom"; // RouterLink = React Router's Link
import useAuth from "../../hooks/useAuth.js";
import { PATHS, hazardDetailsPath } from "../../routes/paths.js";
import { HAZARD_STATUS } from "../../utils/constants.js";
import { formatCoordinates, formatDateTime } from "../../utils/formatters.js";
import { STATUS_HELP } from "../../utils/statusHelp.js";
import Icon from "../../components/common/Icon.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import WorkspaceHeader from "../../components/common/WorkspaceHeader.jsx";
import HazardStatusBadge from "../../components/hazards/HazardStatusBadge.jsx";
import HazardUpdateForm from "../../components/hazards/HazardUpdateForm.jsx";
import ReportUpdateTimeline from "../../components/hazards/ReportUpdateTimeline.jsx";


const BACK_LINK = { to: PATHS.MY_REPORTS, label: "My reports" };

function UpdateHazardPage() {
  const { hazardId } = useParams(); // the ":hazardId" part of the URL
  const { report } = useLiveData();

  if (!report) {
    return (
      <div className="page upd">
        <WorkspaceHeader kicker="Add an update" title="Report not found" back={BACK_LINK} />
        <EmptyState
          icon="hazard"
          title="Hazard report not found"
          message={`There is no hazard report with the number "${hazardId}".`}
          action={
            <RouterLink to={PATHS.MY_REPORTS} className="btn btn-primary">
              Go to My reports
            </RouterLink>
          }
        />
      </div>
    );
  }

  // A fresh page state for each report id.
  return <UpdateHazardContent key={report.report_id} report={report} />;
}

function UpdateHazardContent({ report }) {
  const { user } = useAuth();
  const [updates, setUpdates] = useState(report.updates);
  const [status, setStatus] = useState(report.status);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(report.last_updated_at);
  const [newUpdateId, setNewUpdateId] = useState(null);

  const isOwnReport = report.user_id === user?.user_id;
  const canEdit = isOwnReport || user?.role === "admin";
  const closed = isClosedReport({ status });

  const addUpdate = async (note) => {
    try {
      const update = await addReportUpdate(report.report_id, note);
      setUpdates(current => [update, ...current]);
      setNewUpdateId(update.update_id);
      setLastUpdatedAt(update.updated_at);
      // A new note does not automatically reset the administrative status.
      try {
        const latest = await getHazardById(report.report_id);
        setStatus(latest.status);
        setUpdates(latest.updates);
        setLastUpdatedAt(latest.last_updated_at);
      } catch { /* the note was saved; show the returned timeline record */ }
    } catch (error) { throw new Error(message(error)); }
  };

  return (
    <div className="page upd">
      <WorkspaceHeader
        titleId="update-hazard-title"
        kicker={`Report #${report.report_id} · ${report.category_name}`}
        title="Add an update"
        lead="Tell people nearby what the situation is now."
        back={BACK_LINK}
      />

      <div className="upd-grid">
        {/* Report being updated: shown first on phones so people know which one it is */}
        <aside className="upd-report" aria-labelledby="update-summary-title">
          <div className="upd-report-head">
            <span className="hazard-tile hazard-tile-lg" aria-hidden="true">
              <Icon name={report.marker_icon || "hazard"} size="md" />
            </span>
            <div>
              <p className="upd-report-kicker">Updating</p>
              <h2 id="update-summary-title" className="upd-report-title">
                {report.category_name}
              </h2>
            </div>
          </div>

          <p className="upd-report-description">{report.description}</p>

          <dl className="upd-report-facts">
            <div>
              <dt>Status</dt>
              <dd>
                <HazardStatusBadge status={status} />
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd className="upd-report-data">{formatCoordinates(report.latitude, report.longitude)}</dd>
            </div>
            <div>
              <dt>Reported</dt>
              <dd>{formatDateTime(report.reported_at)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDateTime(lastUpdatedAt)}</dd>
            </div>
            <div>
              <dt>Reported by</dt>
              <dd>
                {report.reporter.full_name}
                {isOwnReport && " (you)"}
              </dd>
            </div>
          </dl>

          {STATUS_HELP[status] && <p className="upd-report-help">{STATUS_HELP[status].meaning}</p>}

          <RouterLink to={hazardDetailsPath(report.report_id)} className="btn btn-secondary btn-block">
            View full report
            <Icon name="arrow-right" />
          </RouterLink>
        </aside>

        <div className="upd-main">
          <HazardUpdateForm
            onSubmit={addUpdate}
            disabled={closed || !canEdit}
            disabledReason={closed ? "This report is closed." : "Only the reporter or an administrator can add updates."}
          />
          {canEdit && !closed && <ReportImageManager report={report} />}
          <ReportUpdateTimeline updates={updates} highlightId={newUpdateId} title="Update history" />
        </div>
      </div>
    </div>
  );
}

export default UpdateHazardPage;