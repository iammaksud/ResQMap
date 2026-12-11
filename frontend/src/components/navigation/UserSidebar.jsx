import useAuth from "../../hooks/useAuth.js";
import { PATHS } from "../../routes/paths.js";
import SidebarNav from "./SidebarNav.jsx";

// Side navigation for registered user pages (used by UserLayout).
// A light column; the look, the tablet icon rail and the phone drawer come from SidebarNav.
const WORKSPACE_LINKS = [
  { to: PATHS.DASHBOARD, label: "Dashboard", icon: "dashboard" },
  { to: PATHS.REPORT_HAZARD, label: "Report a hazard", icon: "plus" },
  // The "Update hazard" page belongs to My reports, so that link stays highlighted there.
  { to: PATHS.MY_REPORTS, label: "My reports", icon: "reports", activePaths: [PATHS.UPDATE_HAZARD] },
  { to: PATHS.PROFILE, label: "Profile", icon: "user" },
];

const PUBLIC_LINKS = [
  { to: PATHS.MAP, label: "Emergency map", icon: "map", end: true },
  { to: `${PATHS.MAP}?view=hazards`, label: "Reported hazards", icon: "hazard", end: true },
  { to: PATHS.HOME, label: "Home page", icon: "home", end: true },
];

// Props (passed on by UserLayout): open, onClose, id, toggleId - see SidebarNav.
function UserSidebar(props) {
  const { isAdmin } = useAuth();

  const sections = [{ heading: "My account", items: WORKSPACE_LINKS }];
  if (isAdmin) {
    sections.push({
      heading: "Administration",
      items: [{ to: PATHS.ADMIN_DASHBOARD, label: "Admin console", icon: "shield-check" }],
    });
  }

  return (
    <SidebarNav
      title="Workspace"
      label="My account menu"
      homePath={PATHS.DASHBOARD}
      sections={sections}
      footerSections={[{ heading: "Public site", items: PUBLIC_LINKS }]}
      variant="light"
      {...props}
    />
  );
}

export default UserSidebar;