import { useLiveData } from "../../context/LiveDataContext.jsx";
import { message } from "../../api/axiosClient.js";
import { submitVerification } from "../../api/verificationApi.js";
import { isClosedReport } from "../../utils/hazardRules.js";
import { useState } from "react";
import { Link as RouterLink, useLocation, useNavigate, useParams } from "react-router-dom"; // RouterLink = React Router's Link
import useAuth from "../../hooks/useAuth.js";
import { PATHS, updateHazardPath } from "../../routes/paths.js";
import { VERIFICATION_TYPE } from "../../utils/constants.js";
import { formatCoordinates, formatDateTime } from "../../utils/formatters.js";
import Icon from "../../components/common/Icon.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Alert from "../../components/common/Alert.jsx";
import MapView from "../../components/map/MapView.jsx";
import HazardMarker from "../../components/map/HazardMarker.jsx";
import HazardDetailsPanel from "../../components/hazards/HazardDetailsPanel.jsx";
import HazardStatusBadge from "../../components/hazards/HazardStatusBadge.jsx";
import ReliabilityBadge from "../../components/hazards/ReliabilityBadge.jsx";
import VerificationButtons from "../../components/hazards/VerificationButtons.jsx";
import ReportUpdateTimeline from "../../components/hazards/ReportUpdateTimeline.jsx";

// Same link as the Navbar's "Reported Hazards".
const REPORTED_HAZARDS_LINK = `${PATHS.MAP}?view=hazards`;



function HazardDetailsPage() {
  const { hazardId } = useParams(); // the ":hazardId" part of the URL
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  // The page is given a fresh report whenever the id in the URL changes (key below).
  const { report } = useLiveData();

  if (!report) {
    return (
      <div className="detail">
        <div className="container detail-missing">
          <RouterLink to={REPORTED_HAZARDS_LINK} className="detail-back">
            <Icon name="arrow-left" size="xs" />
            Reported hazards
          </RouterLink>
          <EmptyState
            icon="hazard"
            title="Hazard report not found"
            message={`There is no hazard report with the number "${hazardId}". It may have been removed.`}
            action={
              <RouterLink to={REPORTED_HAZARDS_LINK} className="btn btn-primary">
                See all reported hazards
              </RouterLink>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <HazardDetailsContent
      key={report.report_id}
      report={report}
      isAuthenticated={isAuthenticated}
      onLoginRequired={() => navigate(PATHS.LOGIN, { state: { from: location } })}
    />
  );
}

function HazardDetailsContent({ report, isAuthenticated, onLoginRequired }) {
  const [counts, setCounts] = useState({
    confirm_count: report.confirm_count,
    flag_count: report.flag_count,
  });
  const [userVote, setUserVote] = useState(report.user_vote || null); // "confirm" | "flag" | null
  const [pendingVote, setPendingVote] = useState(null);

  const { user, isAdmin } = useAuth();
  const [voteError, setVoteError] = useState("");
  const [reliability, setReliability] = useState(report.reliability_level);
  const isOwnReport = isAuthenticated && report.user_id === user?.user_id;
  const closed = isClosedReport(report);


  let blockedReason = "";
  if (closed) blockedReason = "This report is closed, so it can no longer be confirmed or flagged.";
  else if (isOwnReport) blockedReason = "You reported this hazard, so you can't confirm or flag it yourself.";

  const vote = async (type, comment = null) => {
    setPendingVote(type);
    setVoteError("");
    try {
      const result = await submitVerification(report.report_id, type, comment || null);
      setCounts({ confirm_count: result.confirm_count, flag_count: result.flag_count });
      setUserVote(result.user_vote || type);
      setReliability(result.reliability_level);
    } catch (error) { setVoteError(message(error)); }
    finally { setPendingVote(null); }
  };

  return (
    <article className="detail" aria-labelledby="hazard-page-title">
      {/* Page header: what it is, its status, where and when */}
      <header className="detail-head">
        <div className="container detail-head-inner">
          <RouterLink to={REPORTED_HAZARDS_LINK} className="detail-back">
            <Icon name="arrow-left" size="xs" />
            Reported hazards
          </RouterLink>

          <div className="detail-title-row">
            <span className="detail-icon detail-icon-hazard" aria-hidden="true">
              <Icon name={report.marker_icon || "hazard"} size="lg" />
            </span>
            <div className="detail-title-text">
              <p className="detail-kicker">Hazard report · #{report.report_id}</p>
              <h1 id="hazard-page-title" className="detail-title">
                {report.category_name}
              </h1>
            </div>
            {!closed && (isOwnReport || isAdmin) && (
              <div className="detail-actions">
                <RouterLink to={updateHazardPath(report.report_id)} className="btn btn-primary">
                  <Icon name="plus" />
                  Add an update
                </RouterLink>
              </div>
            )}
          </div>

          <dl className="detail-meta">
            <div>
              <dt>Status</dt>
              <dd>
                <HazardStatusBadge status={report.status} />
              </dd>
            </div>
            <div>
              <dt>Reliability</dt>
              <dd>
                <ReliabilityBadge level={reliability} />
              </dd>
            </div>
            <div>
              <dt>Reported</dt>
              <dd>
                <time dateTime={report.reported_at}>{formatDateTime(report.reported_at)}</time>
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd className="detail-meta-data">{formatCoordinates(report.latitude, report.longitude)}</dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="container detail-body">
        <div className="detail-main">
          
          <HazardDetailsPanel report={report} reliability={reliability} isOwnReport={isOwnReport} hideHeader />
          <ReportUpdateTimeline updates={report.updates} />
        </div>

        <aside className="detail-side" aria-label="Map and verification">
          <section className="card detail-map-card" aria-labelledby="hazard-map-title">
            <div className="card-header">
              <h2 id="hazard-map-title" className="card-title">
                Location on map
              </h2>
              <span className="detail-meta-data">{formatCoordinates(report.latitude, report.longitude)}</span>
            </div>
            <MapView
              center={[report.latitude, report.longitude]}
              zoom={15}
              label={`Map showing the location of this ${report.category_name.toLowerCase()}`}
              className="detail-map"
            >
              <HazardMarker report={report} selected />
            </MapView>
          </section>

          {voteError && <Alert variant="danger">{voteError}</Alert>}
          <VerificationButtons
            confirmCount={counts.confirm_count}
            flagCount={counts.flag_count}
            userVote={userVote}
            pendingVote={pendingVote}
            isGuest={!isAuthenticated}
            blockedReason={blockedReason}
            onConfirm={() => vote(VERIFICATION_TYPE.CONFIRM)}
            onFlag={comment => vote(VERIFICATION_TYPE.FLAG, comment)}
            onLoginRequired={onLoginRequired}
          />
        </aside>
      </div>
    </article>
  );
}

export default HazardDetailsPage;