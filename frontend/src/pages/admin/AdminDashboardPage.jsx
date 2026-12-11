import { useLiveData } from "../../context/LiveDataContext.jsx";
import { useMemo } from "react";
import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS, adminHazardReviewPath } from "../../routes/paths.js";
import {
  ACCOUNT_STATUS,
  ALL_HAZARD_STATUSES,
  HAZARD_STATUS,
  HAZARD_STATUS_LABELS,
  PUBLIC_HAZARD_STATUSES,
  RESOURCE_STATUS,
  USER_ROLE,
} from "../../utils/constants.js";
import { HAZARD_STATUS_TONE, countBy, formatShortDate, formatTime, percent } from "../../utils/adminHelpers.js";
import {
  getHazardMarkerStyle,
  getResourceMarkerStyle,
  hazardCategoryClass,
  resourceCategoryClass,
} from "../../utils/mapIcons.js";
import ConsoleHeader from "../../components/admin/ConsoleHeader.jsx";
import ActivityLogTable from "../../components/admin/ActivityLogTable.jsx";
import HazardStatusBadge from "../../components/hazards/HazardStatusBadge.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Icon from "../../components/common/Icon.jsx";



const RECENT_REPORTS_LIMIT = 5;
const RECENT_ACTIVITY_LIMIT = 6;

const statusLink = (status) => `${PATHS.ADMIN_HAZARDS}?status=${status}`;

function AdminDashboardPage() {
  const { stats } = useLiveData();
  const activity = stats.recent_activity.slice(0, RECENT_ACTIVITY_LIMIT);
  const byStatus = stats.reports_by_status;
  const byHazardType = Object.fromEntries(stats.hazards_by_category.map(category => [category.category_id, category.count]));
  const hazardCategories = stats.hazards_by_category.map(category => ({ ...category, hazard_category_id: category.category_id }));
  const RESOURCE_CATEGORIES = stats.resources_by_category;
  const onPublicMap = stats.public_reports;
  const available = stats.available_resources;
  const admins = stats.admin_users;
  const suspended = stats.suspended_users;
  const decisions = stats.pending_reports + stats.flagged_reports + stats.under_review_reports;
  const busiestType = Math.max(1, ...Object.values(byHazardType));

  // The six headline figures. Each one opens the matching list.
  const figures = [
    {
      key: "reports",
      label: "Hazard reports",
      value: stats.total_reports,
      sub: `${onPublicMap} on the public map`,
      to: PATHS.ADMIN_HAZARDS,
    },
    {
      key: "pending",
      label: "Pending",
      value: stats.pending_reports,
      sub: "Awaiting administrative review",
      to: statusLink(HAZARD_STATUS.PENDING),
      tone: "warn",
    },
    {
      key: "verified",
      label: "Verified",
      value: stats.verified_reports,
      sub: "Confirmed hazards",
      to: statusLink(HAZARD_STATUS.VERIFIED),
      tone: "ok",
    },
    {
      key: "flagged",
      label: "Flagged",
      value: stats.flagged_reports,
      sub: "Disputed by the community",
      to: statusLink(HAZARD_STATUS.FLAGGED),
      tone: "bad",
    },
    {
      key: "resources",
      label: "Emergency resources",
      value: stats.total_resources,
      sub: `${available} available, ${stats.total_resources - available} unavailable`,
      to: PATHS.ADMIN_RESOURCES,
    },
    {
      key: "users",
      label: "Registered users",
      value: stats.total_users,
      sub: `${admins} administrators, ${suspended} suspended`,
      to: PATHS.ADMIN_USERS,
    },
  ];

  // The review queue: everything that is waiting for an administrator.
  const queue = [
    {
      key: "flagged",
      label: "Flagged reports",
      text: "Marked as disputed by an administrator.",
      count: stats.flagged_reports,
      to: statusLink(HAZARD_STATUS.FLAGGED),
      tone: "bad",
    },
    {
      key: "under_review",
      label: "Under review",
      text: "Reports you are still checking.",
      count: stats.under_review_reports,
      to: statusLink(HAZARD_STATUS.UNDER_REVIEW),
      tone: "info",
    },
    {
      key: "pending",
      label: "Pending",
      text: "New reports awaiting administrative review.",
      count: stats.pending_reports,
      to: statusLink(HAZARD_STATUS.PENDING),
      tone: "warn",
    },
    {
      key: "outdated",
      label: "Potentially outdated",
      text: "Past the configured freshness window.",
      count: stats.outdated_reports,
      to: PATHS.ADMIN_HAZARDS_OUTDATED,
      tone: "idle",
    },
  ];

  const recentReports = stats.recent_reports.slice(0, RECENT_REPORTS_LIMIT);

  return (
    <div className="page con-page con-dashboard">
      <ConsoleHeader
        section="Overview"
        titleId="admin-dashboard-title"
        title="Operations overview"
        lead="The state of hazard reports, emergency resources and accounts on ResQMap, and what needs a decision."
        actions={
          <>
            <RouterLink to={PATHS.ADMIN_HAZARDS} className="btn btn-outline">
              <Icon name="hazard" />
              Review reports
            </RouterLink>
            <RouterLink to={PATHS.ADMIN_RESOURCE_NEW} className="btn btn-primary">
              <Icon name="plus" />
              Add resource
            </RouterLink>
          </>
        }
      />

      {/* Headline figures */}
      <section aria-labelledby="dash-figures-title">
        <h2 id="dash-figures-title" className="sr-only">
          Platform figures
        </h2>
        <ul className="con-figures">
          {figures.map((figure) => (
            <li key={figure.key}>
              <RouterLink
                to={figure.to}
                className={`con-figure ${figure.tone ? `tone-${figure.tone}` : ""}`}
              >
                <span className="con-figure-label">
                  {figure.tone && <span className="status-dot" aria-hidden="true" />}
                  {figure.label}
                </span>
                <span className="con-figure-value">{figure.value.toLocaleString("en-GB")}</span>
                <span className="con-figure-sub">{figure.sub}</span>
              </RouterLink>
            </li>
          ))}
        </ul>
      </section>

      <div className="con-dash-grid">
        {/* Report status distribution and hazard types */}
        <section className="con-panel con-dash-status" aria-labelledby="dash-status-title">
          <div className="con-panel-head">
            <h2 id="dash-status-title" className="con-panel-title">
              Reports by status
            </h2>
            <span className="con-panel-note">{stats.total_reports} reports in total</span>
          </div>

          <div
            className="con-stack-bar"
            role="img"
            aria-label={ALL_HAZARD_STATUSES.map(
              (status) => `${HAZARD_STATUS_LABELS[status]} ${byStatus[status] || 0}`,
            ).join(", ")}
          >
            {ALL_HAZARD_STATUSES.filter((status) => byStatus[status]).map((status) => (
              <span
                key={status}
                className={`tone-${HAZARD_STATUS_TONE[status]}`}
                style={{ flexGrow: byStatus[status] }}
              />
            ))}
          </div>

          <ul className="con-status-legend">
            {ALL_HAZARD_STATUSES.map((status) => (
              <li key={status}>
                <RouterLink to={statusLink(status)} className={`tone-${HAZARD_STATUS_TONE[status]}`}>
                  <span className="status-dot" aria-hidden="true" />
                  <span className="con-status-legend-label">{HAZARD_STATUS_LABELS[status]}</span>
                  <span className="con-status-legend-count">{byStatus[status] || 0}</span>
                  <span className="con-status-legend-share">
                    {percent(byStatus[status] || 0, stats.total_reports)}%
                  </span>
                </RouterLink>
              </li>
            ))}
          </ul>

          <h3 className="con-subhead">By hazard type</h3>
          <ul className="con-bars">
            {hazardCategories.map((category) => {
              const count = byHazardType[category.hazard_category_id] || 0;
              const style = getHazardMarkerStyle(category.marker_icon);
              return (
                <li key={category.hazard_category_id} className={hazardCategoryClass(category.marker_icon)}>
                  <RouterLink
                    to={`${PATHS.ADMIN_HAZARDS}?type=${category.hazard_category_id}`}
                    className="con-bar-row"
                  >
                    <span className="mx-swatch-diamond con-swatch-sm" aria-hidden="true">
                      <Icon name={style.icon} size="xs" strokeWidth={2} />
                    </span>
                    <span className="con-bar-label">{category.category_name}</span>
                    <span className="con-bar-track" aria-hidden="true">
                      <span style={{ width: `${percent(count, busiestType)}%` }} />
                    </span>
                    <span className="con-bar-value">{count}</span>
                  </RouterLink>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Review queue and quick actions: the one dark panel on the page */}
        <section className="con-queue" aria-labelledby="dash-queue-title">
          <div className="con-queue-head">
            <h2 id="dash-queue-title" className="con-queue-title">
              Review queue
            </h2>
            <p className="con-queue-total">
              <span className="con-queue-number">{decisions}</span>
              {decisions === 1 ? "report needs a decision" : "reports need a decision"}
            </p>
          </div>

          <ul className="con-queue-list">
            {queue.map((item) => (
              <li key={item.key}>
                <RouterLink to={item.to} className={`con-queue-item tone-${item.tone}`}>
                  <span className="status-dot" aria-hidden="true" />
                  <span className="con-queue-text">
                    <span className="con-queue-label">{item.label}</span>
                    <span className="con-queue-help">{item.text}</span>
                  </span>
                  <span className="con-queue-count">{item.count}</span>
                </RouterLink>
              </li>
            ))}
          </ul>

          <h3 className="con-queue-subhead">Quick actions</h3>
          <ul className="con-quick">
            <li>
              <RouterLink to={PATHS.ADMIN_RESOURCE_NEW}>
                <Icon name="plus" size="xs" />
                Add an emergency resource
              </RouterLink>
            </li>
            <li>
              <RouterLink to={PATHS.ADMIN_HAZARDS_OUTDATED}>
                <Icon name="clock" size="xs" />
                Check outdated reports
              </RouterLink>
            </li>
            <li>
              <RouterLink to={`${PATHS.ADMIN_USERS}?status=${ACCOUNT_STATUS.SUSPENDED}`}>
                <Icon name="lock" size="xs" />
                See suspended accounts
              </RouterLink>
            </li>
            <li>
              <RouterLink to={PATHS.ADMIN_ACTIVITY}>
                <Icon name="activity" size="xs" />
                Open the activity log
              </RouterLink>
            </li>
          </ul>
        </section>

        {/* Latest reports */}
        <section className="con-panel con-dash-recent" aria-labelledby="dash-recent-title">
          <div className="con-panel-head">
            <h2 id="dash-recent-title" className="con-panel-title">
              Latest hazard reports
            </h2>
            <RouterLink to={PATHS.ADMIN_HAZARDS} className="con-panel-link">
              All reports
              <Icon name="arrow-right" size="xs" />
            </RouterLink>
          </div>
          {recentReports.length > 0 ? (
            <ul className="con-recent">
              {recentReports.map((report) => {
                const style = getHazardMarkerStyle(report.marker_icon);
                return (
                  <li key={report.report_id}>
                    <RouterLink to={adminHazardReviewPath(report.report_id)} className="con-recent-row">
                      <span
                        className={`mx-swatch-diamond con-swatch ${hazardCategoryClass(report.marker_icon)}`}
                        aria-hidden="true"
                      >
                        <Icon name={style.icon} size="xs" strokeWidth={2} />
                      </span>
                      <span className="con-recent-text">
                        <span className="con-recent-title">
                          {report.category_name}
                          <span className="con-entity-id">#{report.report_id}</span>
                        </span>
                        <span className="con-recent-meta">
                          {report.reporter_name}
                          <span aria-hidden="true"> · </span>
                          <time dateTime={report.reported_at}>
                            {formatShortDate(report.reported_at)}, {formatTime(report.reported_at)}
                          </time>
                        </span>
                      </span>
                      <HazardStatusBadge status={report.status} />
                    </RouterLink>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="con-panel-empty">No hazard reports yet.</p>
          )}
        </section>

        {/* Resources by category */}
        <section className="con-panel con-dash-resources" aria-labelledby="dash-resources-title">
          <div className="con-panel-head">
            <h2 id="dash-resources-title" className="con-panel-title">
              Resources by category
            </h2>
            <RouterLink to={PATHS.ADMIN_RESOURCES} className="con-panel-link">
              Manage
              <Icon name="arrow-right" size="xs" />
            </RouterLink>
          </div>
          <ul className="con-res-list">
            {RESOURCE_CATEGORIES.map((category) => {

              const style = getResourceMarkerStyle(category.marker_icon);
              return (
                <li key={category.category_id} className="con-res-row">
                  <span
                    className={`mx-swatch-round con-swatch-sm ${resourceCategoryClass(category.marker_icon)}`}
                    aria-hidden="true"
                  >
                    <Icon name={style.icon} size="xs" strokeWidth={2} />
                  </span>
                  <span className="con-res-name">{category.category_name}</span>
                  <span className="con-res-count">
                    <strong>{category.count}</strong>
                    <span className="sr-only"> total resources</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="con-panel-foot">Total nondeleted resources per category.</p>
        </section>
      </div>

      {/* Activity */}
      <section className="con-panel" aria-labelledby="dash-registrations-title">
        <div className="con-panel-head"><h2 id="dash-registrations-title" className="con-panel-title">Recent registrations</h2><RouterLink to={PATHS.ADMIN_USERS} className="con-panel-link">All users</RouterLink></div>
        {stats.recent_users.length ? <ul className="live-recent-users">{stats.recent_users.map(user => <li key={user.user_id}><RouterLink to={`/admin/users/${user.user_id}`}><strong>{user.full_name}</strong><span>{user.role} · {user.account_status}</span><time dateTime={user.created_at}>{formatShortDate(user.created_at)}</time></RouterLink></li>)}</ul> : <p className="con-panel-empty">No registered accounts.</p>}
      </section>
      <section className="con-panel" aria-labelledby="dash-activity-title">
        <div className="con-panel-head">
          <h2 id="dash-activity-title" className="con-panel-title">
            Recent administrative activity
          </h2>
          <RouterLink to={PATHS.ADMIN_ACTIVITY} className="con-panel-link">
            Activity log
            <Icon name="arrow-right" size="xs" />
          </RouterLink>
        </div>
        {activity.length > 0 ? (
          <ActivityLogTable logs={activity} caption="Latest administrator actions" />
        ) : (
          <EmptyState
            icon="activity"
            title="No activity yet"
            message="Administrator actions will appear here."
            className="empty-state-flush"
          />
        )}
      </section>
    </div>
  );
}

export default AdminDashboardPage;