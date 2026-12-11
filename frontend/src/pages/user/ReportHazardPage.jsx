import { useLiveData } from "../../context/LiveDataContext.jsx";
import { createHazard } from "../../api/hazardApi.js";
import { useState } from "react";
import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import { HAZARD_STATUS } from "../../utils/constants.js";
import { formatCoordinates, formatDateTime, formatFileSize } from "../../utils/formatters.js";
import Icon from "../../components/common/Icon.jsx";
import Alert from "../../components/common/Alert.jsx";
import WorkspaceHeader from "../../components/common/WorkspaceHeader.jsx";
import HazardReportForm from "../../components/hazards/HazardReportForm.jsx";
import HazardStatusBadge from "../../components/hazards/HazardStatusBadge.jsx";



function ReportHazardPage() {
  const { hazardCategories } = useLiveData();
  const [submittedReport, setSubmittedReport] = useState(null);
  const [formKey, setFormKey] = useState(0); // changing the key gives a fresh, empty form

  const handleSubmit = async (report) => {
    setSubmittedReport(await createHazard(report));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const reportAnother = () => {
    setSubmittedReport(null);
    setFormKey((key) => key + 1);
  };

  if (submittedReport) {
    return (
      <div className="page report-page">
        <section className="rs" aria-labelledby="report-success-title" aria-live="polite">
          <div className="rs-head">
            <span className="rs-icon" aria-hidden="true">
              <Icon name="check" size="lg" />
            </span>
            <p className="ws-kicker">Report submitted</p>
            <h1 id="report-success-title" className="ws-title">
              Thank you. Your report has been sent.
            </h1>
            <p className="ws-lead">
              New reports are pending until an administrator verifies them. You can add updates later from My reports.
            </p>
          </div>

          <dl className="rs-facts">
            <div>
              <dt>Hazard type</dt>
              <dd>{submittedReport.category_name}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <HazardStatusBadge status={submittedReport.status} />
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd className="rs-data">{formatCoordinates(submittedReport.latitude, submittedReport.longitude)}</dd>
            </div>
            <div>
              <dt>Date and time</dt>
              <dd>{formatDateTime(submittedReport.reported_at)}</dd>
            </div>
            <div>
              <dt>Photo</dt>
              <dd>
                {submittedReport.images.length ? `${submittedReport.images.length} photo uploaded` : "No photo"}
              </dd>
            </div>
          </dl>

          <blockquote className="rs-quote">{submittedReport.description}</blockquote>

          <Alert variant="info">Your report is saved and available in My reports.</Alert>

          <div className="rs-actions">
            <RouterLink to={PATHS.MY_REPORTS} className="btn btn-primary">
              <Icon name="reports" />
              Go to My reports
            </RouterLink>
            <button type="button" className="btn btn-secondary" onClick={reportAnother}>
              <Icon name="plus" />
              Report another hazard
            </button>
            <RouterLink to={`${PATHS.MAP}?view=hazards`} className="btn btn-ghost">
              See hazards on the map
            </RouterLink>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page report-page">
      <WorkspaceHeader
        titleId="report-hazard-title"
        kicker="Report a hazard"
        title="Tell people nearby what you saw."
        lead="Four short steps. Fields marked * are required."
      />

      <p className="report-safety">
        <Icon name="alert" size="sm" />
        <span>
          <strong>In a life-threatening emergency, contact your local emergency services first.</strong> ResQMap
          does not alert them.
        </span>
      </p>

      <HazardReportForm key={formKey} categories={hazardCategories} onSubmit={handleSubmit} />
    </div>
  );
}

export default ReportHazardPage;