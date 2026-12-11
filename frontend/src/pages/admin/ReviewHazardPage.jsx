import { useLiveData } from "../../context/LiveDataContext.jsx";
import { message } from "../../api/axiosClient.js";
import { changeHazardStatus, getHazardActivity } from "../../api/adminHazardApi.js";
import { isPotentiallyOutdated } from "../../utils/hazardRules.js";
import ActivityLogTable from "../../components/admin/ActivityLogTable.jsx";
import ReportImageManager from "../../components/hazards/ReportImageManager.jsx";
import { useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS, adminUserDetailsPath, hazardDetailsPath } from "../../routes/paths.js";
import { HAZARD_STATUS, HAZARD_STATUS_LABELS, PUBLIC_HAZARD_STATUSES } from "../../utils/constants.js";
import { formatDateTime } from "../../utils/formatters.js";
import ConsoleHeader from "../../components/admin/ConsoleHeader.jsx";
import HazardReviewActions from "../../components/admin/HazardReviewActions.jsx";
import VerificationTable from "../../components/admin/VerificationTable.jsx";
import Alert from "../../components/common/Alert.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Icon from "../../components/common/Icon.jsx";
import MapView from "../../components/map/MapView.jsx";
import HazardMarker from "../../components/map/HazardMarker.jsx";
import HazardDetailsPanel from "../../components/hazards/HazardDetailsPanel.jsx";
import HazardStatusBadge from "../../components/hazards/HazardStatusBadge.jsx";
import ReliabilityBadge from "../../components/hazards/ReliabilityBadge.jsx";
import ReportUpdateTimeline from "../../components/hazards/ReportUpdateTimeline.jsx";



const BACK = { to: PATHS.ADMIN_HAZARDS, label: "Hazard reports" };

function ReviewHazardPage() {
  const { hazardId } = useParams();
  // The key gives the page a fresh start when moving from one report to another.
  return <ReviewHazardContent key={hazardId} hazardId={hazardId} />;
}

function ReviewHazardContent({ hazardId }) {
  const { report: initial, activity: initialActivity } = useLiveData();
  const [report, setReport] = useState(initial);
  const [activity, setActivity] = useState(initialActivity);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  if (!report) {
    return (
      <div className="page con-page">
        <ConsoleHeader section="Review" title="Report not found" back={BACK} />
        <EmptyState
          icon="hazard"
          title="This hazard report does not exist"
          message={`There is no hazard report with the number "${hazardId}".`}
          action={
            <RouterLink to={PATHS.ADMIN_HAZARDS} className="btn btn-primary">
              See all hazard reports
            </RouterLink>
          }
        />
      </div>
    );
  }

  const handleStatusChange = async (status, reason) => {
    setActionError("");
    try {
      const updated = await changeHazardStatus(report.report_id, status, reason);
      setReport(updated);
      setNotice(`Status changed to ${HAZARD_STATUS_LABELS[updated.status]}. The change is recorded in the activity log.`);
      try { setActivity(await getHazardActivity(report.report_id)); }
      catch { setActionError("Status saved, but the activity history could not be refreshed. Reload this page."); }
    } catch (error) { setActionError(message(error)); }
  };

  const isPublic = PUBLIC_HAZARD_STATUSES.includes(report.status);
  const verifications = report.verifications || [];

  return (
    <div className="page con-page">
      <ConsoleHeader
        section={`Review · Report #${report.report_id}`}
        titleId="review-hazard-title"
        title={report.category_name}
        back={BACK}
        actions={
          isPublic && (
            <>
              <RouterLink
                to={`${PATHS.MAP}?view=hazards&report=${report.report_id}`}
                className="btn btn-outline"
              >
                <Icon name="map" />
                Open on map
              </RouterLink>
              <RouterLink to={hazardDetailsPath(report.report_id)} className="btn btn-ghost">
                <Icon name="external" />
                Public page
              </RouterLink>
            </>
          )
        }
      >
        <div className="con-case-badges">
          <HazardStatusBadge status={report.status} />
          <ReliabilityBadge level={report.reliability_level} />
        </div>
        <p className="con-case-meta">
          Reported by{" "}
          <RouterLink to={adminUserDetailsPath(report.user_id)}>{report.reporter.full_name}</RouterLink> on{" "}
          <time dateTime={report.reported_at}>{formatDateTime(report.reported_at)}</time>
          <span aria-hidden="true"> · </span>
          last update <time dateTime={report.last_updated_at}>{formatDateTime(report.last_updated_at)}</time>
        </p>
      </ConsoleHeader>

      {notice && <Alert variant="success">{notice}</Alert>}
      {actionError && <Alert variant="danger">{actionError}</Alert>}
      {!notice && report.status === HAZARD_STATUS.FLAGGED && (
        <Alert variant="warning" title="Flagged by the community">
          {report.flag_count} {report.flag_count === 1 ? "person has" : "people have"} flagged this report.
          Read their comments under Community verification before deciding.
        </Alert>
      )}
      {!notice && report.status !== HAZARD_STATUS.FLAGGED && isPotentiallyOutdated(report) && (
        <Alert variant="info" title="Possibly outdated">
          This report has had no update for a long time. Keep it, archive it or remove it from{" "}
          <RouterLink to={PATHS.ADMIN_HAZARDS_OUTDATED}>Outdated reports</RouterLink>, or decide here.
        </Alert>
      )}

      <div className="con-case">
        <div className="con-case-main">
          <HazardDetailsPanel report={report} reliability={report.reliability_level} hideHeader />
          <VerificationTable verifications={verifications} report={report} />
          <ReportUpdateTimeline updates={report.updates} title="Update history" />
          <ReportImageManager report={report} allowUpload={!(["archived", "removed"].includes(report.status))} allowDelete onImagesChange={images => setReport(current => ({...current, images}))} />
          <section className="con-panel"><div className="con-panel-head"><h2 className="con-panel-title">Moderation activity</h2></div>{activity.length ? <ActivityLogTable logs={activity} /> : <p className="con-panel-empty">No administrative activity yet.</p>}</section>
        </div>

        <aside className="con-case-side" aria-label="Decision and location">
          <HazardReviewActions status={report.status} onChange={handleStatusChange} />

          <section className="con-panel" aria-labelledby="review-map-title">
            <div className="con-panel-head">
              <h2 id="review-map-title" className="con-panel-title">
                Location
              </h2>
            </div>
            <MapView
              center={[report.latitude, report.longitude]}
              zoom={15}
              label={`Map showing the location of this ${report.category_name.toLowerCase()} report`}
              className="con-case-map"
            >
              <HazardMarker report={report} selected />
            </MapView>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default ReviewHazardPage;