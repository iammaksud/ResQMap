import { Link as RouterLink, matchPath, useLocation } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import Icon from "../common/Icon.jsx";

// Where am I? A trail such as "Console / Hazard reports / Report #104", shown in the
// top bar of the user workspace and the admin console. Built from the route list below,
// so pages don't need to pass anything in.
//
// Each entry: { path, label, parent }
//   path   - route pattern from PATHS
//   label  - text, or a function that receives the URL parameters (e.g. the report id)
//   parent - path of the entry one level up (left out for the first level)
//
// "Outdated reports" is listed before the report review page on purpose:
// /admin/hazards/outdated would otherwise be read as a report called "outdated".
const CRUMBS = [
  // User workspace
  { path: PATHS.DASHBOARD, label: "Dashboard" },
  { path: PATHS.REPORT_HAZARD, label: "Report a hazard", parent: PATHS.DASHBOARD },
  { path: PATHS.MY_REPORTS, label: "My reports", parent: PATHS.DASHBOARD },
  {
    path: PATHS.UPDATE_HAZARD,
    label: (params) => `Update report #${params.hazardId}`,
    parent: PATHS.MY_REPORTS,
  },
  { path: PATHS.PROFILE, label: "Profile", parent: PATHS.DASHBOARD },

  // Admin console
  { path: PATHS.ADMIN_DASHBOARD, label: "Dashboard" },
  { path: PATHS.ADMIN_RESOURCES, label: "Resources", parent: PATHS.ADMIN_DASHBOARD },
  { path: PATHS.ADMIN_RESOURCE_NEW, label: "New resource", parent: PATHS.ADMIN_RESOURCES },
  {
    path: PATHS.ADMIN_RESOURCE_EDIT,
    label: (params) => `Edit resource #${params.resourceId}`,
    parent: PATHS.ADMIN_RESOURCES,
  },
  { path: PATHS.ADMIN_HAZARDS, label: "Hazard reports", parent: PATHS.ADMIN_DASHBOARD },
  { path: PATHS.ADMIN_HAZARDS_OUTDATED, label: "Outdated reports", parent: PATHS.ADMIN_HAZARDS },
  {
    path: PATHS.ADMIN_HAZARD_REVIEW,
    label: (params) => `Report #${params.hazardId}`,
    parent: PATHS.ADMIN_HAZARDS,
  },
  { path: PATHS.ADMIN_USERS, label: "Users", parent: PATHS.ADMIN_DASHBOARD },
  {
    path: PATHS.ADMIN_USER_DETAILS,
    label: (params) => `User #${params.userId}`,
    parent: PATHS.ADMIN_USERS,
  },
  { path: PATHS.ADMIN_ACTIVITY, label: "Activity log", parent: PATHS.ADMIN_DASHBOARD },
];

// The trail for a URL, first level first. Parent entries have no ":id" in their
// path, so they can be linked to directly.
function buildTrail(pathname) {
  let match = null;
  const entry = CRUMBS.find((crumb) => {
    match = matchPath({ path: crumb.path, end: true }, pathname);
    return match !== null;
  });
  if (!entry) return [];

  const trail = [];
  let current = entry;
  let params = match.params;
  while (current) {
    const text = typeof current.label === "function" ? current.label(params) : current.label;
    trail.unshift({ to: current.path, label: text });
    const parentPath = current.parent;
    current = parentPath ? CRUMBS.find((crumb) => crumb.path === parentPath) : null;
    params = {};
  }
  return trail;
}

// Props:
//   root - name of the area shown first, e.g. "Workspace" or "Console" (not a link)
function Breadcrumbs({ root }) {
  const { pathname } = useLocation();
  const trail = buildTrail(pathname);
  if (trail.length === 0) return null;

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol className="breadcrumbs-list">
        {root && (
          <li className="breadcrumbs-root">
            <span>{root}</span>
          </li>
        )}
        {trail.map((crumb, index) => {
          const last = index === trail.length - 1;
          return (
            <li key={crumb.to} className={last ? "breadcrumbs-current" : "breadcrumbs-parent"}>
              <Icon name="chevron-right" size="xs" className="breadcrumbs-separator" />
              {last ? (
                <span aria-current="page">{crumb.label}</span>
              ) : (
                <RouterLink to={crumb.to}>{crumb.label}</RouterLink>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumbs;