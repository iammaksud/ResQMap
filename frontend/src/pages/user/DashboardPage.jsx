import { useLiveData } from "../../context/LiveDataContext.jsx";
import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import useAuth from "../../hooks/useAuth.js";
import { PATHS, hazardDetailsPath, updateHazardPath } from "../../routes/paths.js";
import { CLOSED_HAZARD_STATUSES, HAZARD_STATUS } from "../../utils/constants.js";
import { formatDateTime } from "../../utils/formatters.js";
import { ATTENTION_STATUSES, STATUS_GROUPS, STATUS_HELP, countInGroup } from "../../utils/statusHelp.js";
import Icon from "../../components/common/Icon.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import WorkspaceHeader from "../../components/common/WorkspaceHeader.jsx";
import HazardStatusBadge from "../../components/hazards/HazardStatusBadge.jsx";


const RECENT_REPORTS_LIMIT = 5;
const ACTIVITY_LIMIT = 6;
const ATTENTION_LIMIT = 3;
const COMMUNITY_LIMIT = 3;

const byNewest = (field) => (a, b) => new Date(b[field]) - new Date(a[field]);

// "Good morning" / "Good afternoon" / "Good evening" from the device's clock.
function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// One sentence that sums up what is going on with the user's reports.
function summarySentence(reports) {
  if (reports.length === 0) return "You haven't reported any hazards yet.";
  const waiting = reports.filter((report) => report.status === HAZARD_STATUS.PENDING).length;
  const inReview = reports.filter((report) =>
    [HAZARD_STATUS.FLAGGED, HAZARD_STATUS.UNDER_REVIEW].includes(report.status)
  ).length;
  const parts = [];
  if (waiting > 0) parts.push(`${waiting} ${waiting === 1 ? "report is" : "reports are"} awaiting administrative review`);
  if (inReview > 0) parts.push(`${inReview} ${inReview === 1 ? "is" : "are"} being reviewed`);
  if (parts.length === 0) return "None of your reports need attention right now.";
  return `${parts.join(" and ")}.`;
}

// Things that happened to the user's reports: the report itself, and every update on it.
function buildActivity(reports, userId) {
  const events = [];
  reports.forEach((report) => {
    events.push({
      key: `report-${report.report_id}`,
      at: report.reported_at,
      icon: "plus",
      text: (
        <>
          You reported <strong>{report.category_name}</strong>
        </>
      ),
      report,
    });
    (report.updates || []).forEach((update) => {
      const byYou = update.user_id === userId;
      events.push({
        key: `update-${update.update_id}`,
        at: update.updated_at,
        icon: "message",
        text: (
          <>
            {byYou ? "You" : update.user_name} added an update to <strong>{report.category_name}</strong>
          </>
        ),
        note: update.update_note,
        report,
      });
    });
  });
  return events.sort(byNewest("at")).slice(0, ACTIVITY_LIMIT);
}

// Shortcuts shown in the side column.
const QUICK_ACTIONS = [
  { to: PATHS.REPORT_HAZARD, icon: "hazard", title: "Report a hazard", text: "Pin a flooded road, fire or blocked route" },
  { to: PATHS.MAP, icon: "shelter", title: "Find emergency help", text: "Shelters, medical help, water and food" },
  { to: `${PATHS.MAP}?view=hazards`, icon: "route", title: "Check hazards nearby", text: "Before you travel" },
  { to: PATHS.PROFILE, icon: "user", title: "Profile", text: "Your name and account details" },
];

function DashboardPage() {
  const { user } = useAuth();
  const firstName = (user?.full_name || "").trim().split(" ")[0] || "there";

  const { myReports, hazards } = useLiveData();
  const recentReports = [...myReports].sort(byNewest("reported_at")).slice(0, RECENT_REPORTS_LIMIT);
  const activity = buildActivity(myReports, user?.user_id);

  // Reports the user may want to look at, most urgent status first.
  const attention = myReports
    .filter((report) => ATTENTION_STATUSES.includes(report.status))
    .sort((a, b) => ATTENTION_STATUSES.indexOf(a.status) - ATTENTION_STATUSES.indexOf(b.status))
    .slice(0, ATTENTION_LIMIT);

  // Latest reports from other people.
  const community = hazards
    .filter((report) => report.user_id !== user?.user_id)
    .sort(byNewest("reported_at"))
    .slice(0, COMMUNITY_LIMIT);

  const total = myReports.length;
  const groups = STATUS_GROUPS.map((group) => ({ ...group, count: countInGroup(myReports, group) }));

  return (
    <div className="page dash">
      <WorkspaceHeader
        titleId="dashboard-title"
        kicker="My dashboard"
        title={`${greeting()}, ${firstName}.`}
        lead={summarySentence(myReports)}
        actions={
          <>
            <RouterLink to={PATHS.MAP} className="btn btn-secondary">
              <Icon name="map" />
              Emergency map
            </RouterLink>
            <RouterLink to={PATHS.REPORT_HAZARD} className="btn btn-primary">
              <Icon name="plus" />
              Report a hazard
            </RouterLink>
          </>
        }
      />

      {/* 1. Report summary: one ruled strip with a bar showing the mix of statuses */}
      <section className="dash-summary" aria-labelledby="dash-summary-title">
        <div className="dash-summary-head">
          <h2 id="dash-summary-title" className="ws-section-title">
            Your reports
          </h2>
          <p className="ws-fineprint">Live counts from your submitted reports.</p>
        </div>

        <div className="dash-ledger">
          <RouterLink to={PATHS.MY_REPORTS} className="dash-ledger-total">
            <span className="dash-ledger-label">Total submitted</span>
            <span className="dash-ledger-value">{total}</span>
          </RouterLink>

          <ul className="dash-ledger-groups" role="list">
            {groups.map((group) => (
              <li key={group.key}>
                <RouterLink to={`${PATHS.MY_REPORTS}?status=${group.key}`} className="dash-ledger-cell">
                  <span className="dash-ledger-label">
                    <span className={`status-dot tone-${group.tone}`} aria-hidden="true" />
                    {group.label}
                  </span>
                  <span className="dash-ledger-value">{group.count}</span>
                </RouterLink>
              </li>
            ))}
          </ul>
        </div>

        {total > 0 && (
          <div className="dash-bar" aria-hidden="true">
            {groups
              .filter((group) => group.count > 0)
              .map((group) => (
                <span
                  key={group.key}
                  className={`dash-bar-part tone-${group.tone}`}
                  style={{ flexGrow: group.count }}
                  title={`${group.label}: ${group.count}`}
                />
              ))}
          </div>
        )}
      </section>

      <div className="dash-grid">
        {/* 2. Main column: recent reports and activity */}
        <div className="dash-main">
          <section className="ws-section" aria-labelledby="dash-recent-title">
            <div className="ws-section-head">
              <h2 id="dash-recent-title" className="ws-section-title">
                Recent reports
              </h2>
              {recentReports.length > 0 && (
                <RouterLink to={PATHS.MY_REPORTS} className="ws-section-link">
                  All my reports
                  <Icon name="arrow-right" size="xs" />
                </RouterLink>
              )}
            </div>

            {recentReports.length > 0 ? (
              <ul className="dash-reports" role="list">
                {recentReports.map((report) => (
                  <li key={report.report_id}>
                    <RouterLink to={hazardDetailsPath(report.report_id)} className="dash-report">
                      <span className="hazard-tile" aria-hidden="true">
                        <Icon name={report.marker_icon || "hazard"} />
                      </span>
                      <span className="dash-report-main">
                        <span className="dash-report-title">
                          {report.category_name}
                          <span className="dash-report-id">#{report.report_id}</span>
                        </span>
                        <span className="dash-report-text">{report.description}</span>
                      </span>
                      <span className="dash-report-meta">
                        <HazardStatusBadge status={report.status} />
                        <time dateTime={report.reported_at}>{formatDateTime(report.reported_at)}</time>
                      </span>
                    </RouterLink>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon="hazard"
                title="You haven't reported any hazards yet"
                message="When you report a hazard, it appears here with its status."
                action={
                  <RouterLink to={PATHS.REPORT_HAZARD} className="btn btn-primary">
                    Report a hazard
                  </RouterLink>
                }
              />
            )}
          </section>

          <section className="ws-section" aria-labelledby="dash-activity-title">
            <div className="ws-section-head">
              <h2 id="dash-activity-title" className="ws-section-title">
                Recent activity
              </h2>
              <p className="ws-fineprint">On your reports</p>
            </div>

            {activity.length > 0 ? (
              <ol className="dash-activity" role="list">
                {activity.map((event) => (
                  <li key={event.key} className="dash-activity-item">
                    <span className="dash-activity-icon" aria-hidden="true">
                      <Icon name={event.icon} size="xs" />
                    </span>
                    <div className="dash-activity-body">
                      <p className="dash-activity-text">
                        {event.text}{" "}
                        <RouterLink to={hazardDetailsPath(event.report.report_id)} className="dash-activity-link">
                          #{event.report.report_id}
                        </RouterLink>
                      </p>
                      {event.note && <p className="dash-activity-note">{event.note}</p>}
                      <time className="dash-activity-time" dateTime={event.at}>
                        {formatDateTime(event.at)}
                      </time>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="ws-empty-line">Nothing has happened on your reports yet.</p>
            )}
          </section>
        </div>

        {/* 3. Side column, top: what needs attention and emergency information.
              On phones and tablets this comes first, before the recent reports. */}
        <aside className="dash-side dash-side-top" aria-label="Attention and emergency information">
          <section className="ws-panel" aria-labelledby="dash-attention-title">
            <h2 id="dash-attention-title" className="ws-panel-title">
              Needs your attention
            </h2>
            {attention.length > 0 ? (
              <ul className="dash-attention" role="list">
                {attention.map((report) => {
                  const canUpdate = !CLOSED_HAZARD_STATUSES.includes(report.status);
                  return (
                    <li key={report.report_id} className="dash-attention-item">
                      <div className="dash-attention-top">
                        <RouterLink to={hazardDetailsPath(report.report_id)} className="dash-attention-name">
                          {report.category_name} <span>#{report.report_id}</span>
                        </RouterLink>
                        <HazardStatusBadge status={report.status} />
                      </div>
                      <p className="dash-attention-text">{STATUS_HELP[report.status]?.next}</p>
                      {canUpdate && (
                        <RouterLink to={updateHazardPath(report.report_id)} className="dash-attention-action">
                          Add an update
                          <Icon name="arrow-right" size="xs" />
                        </RouterLink>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="ws-empty-line">Nothing needs your attention right now.</p>
            )}
          </section>

          <section className="dash-emergency" aria-labelledby="dash-emergency-title">
            <p className="dash-emergency-kicker">
              <Icon name="alert" size="xs" />
              In an emergency
            </p>
            <h2 id="dash-emergency-title" className="dash-emergency-title">
              Call your local emergency services first.
            </h2>
            <p className="dash-emergency-text">
              ResQMap helps you find nearby help and avoid danger, but it does not alert emergency services.
            </p>
            <RouterLink to={PATHS.MAP} className="btn btn-inverse btn-sm">
              <Icon name="shelter" />
              Find shelters and medical help
            </RouterLink>
          </section>
        </aside>

        {/* 4. Side column, bottom: shortcuts and the latest community reports */}
        <aside className="dash-side dash-side-more" aria-label="Shortcuts and community">
          <section className="ws-panel" aria-labelledby="dash-quick-title">
            <h2 id="dash-quick-title" className="ws-panel-title">
              Quick actions
            </h2>
            <ul className="dash-quick" role="list">
              {QUICK_ACTIONS.map((action) => (
                <li key={action.title}>
                  <RouterLink to={action.to} className="dash-quick-link">
                    <Icon name={action.icon} />
                    <span>
                      <span className="dash-quick-title">{action.title}</span>
                      <span className="dash-quick-text">{action.text}</span>
                    </span>
                    <Icon name="chevron-right" size="xs" className="dash-quick-arrow" />
                  </RouterLink>
                </li>
              ))}
            </ul>
          </section>

          <section className="ws-panel" aria-labelledby="dash-community-title">
            <div className="ws-panel-head">
              <h2 id="dash-community-title" className="ws-panel-title">
                Latest from the community
              </h2>
              <RouterLink to={`${PATHS.MAP}?view=hazards`} className="ws-section-link">
                All
              </RouterLink>
            </div>
            <ul className="dash-community" role="list">
              {community.map((report) => (
                <li key={report.report_id}>
                  <RouterLink to={hazardDetailsPath(report.report_id)} className="dash-community-link">
                    <span className="hazard-tile hazard-tile-sm" aria-hidden="true">
                      <Icon name={report.marker_icon || "hazard"} size="xs" />
                    </span>
                    <span className="dash-community-main">
                      <span className="dash-community-title">{report.category_name}</span>
                      <time dateTime={report.reported_at}>{formatDateTime(report.reported_at)}</time>
                    </span>
                    <HazardStatusBadge status={report.status} />
                  </RouterLink>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default DashboardPage;