import { PATHS } from "../../routes/paths.js";
import SidebarNav from "./SidebarNav.jsx";

// Side navigation for administrator pages (used by AdminLayout).
// A dark wine column, so the console is never mistaken for the user workspace.
// The tablet icon rail and the phone drawer come from SidebarNav.
//
// Active link rules:
// - Dashboard uses `end` so it is not highlighted on every /admin/... page.
// - Resources also covers "Add resource" and "Edit resource" (they live under /admin/resources).
// - Hazard reports uses `end` so "Outdated reports" gets its own highlight,
//   and activePaths keeps it highlighted while reviewing a single report.
// - Users also covers the user details page (it lives under /admin/users).
const ADMIN_SECTIONS = [
  {
    heading: "Overview",
    items: [{ to: PATHS.ADMIN_DASHBOARD, label: "Dashboard", icon: "dashboard", end: true }],
  },
  {
    heading: "Manage",
    items: [
      { to: PATHS.ADMIN_RESOURCES, label: "Resources", icon: "layers" },
      {
        to: PATHS.ADMIN_HAZARDS,
        label: "Hazard reports",
        icon: "hazard",
        end: true,
        activePaths: [PATHS.ADMIN_HAZARD_REVIEW],
      },
      { to: PATHS.ADMIN_HAZARDS_OUTDATED, label: "Outdated reports", icon: "clock" },
      { to: PATHS.ADMIN_USERS, label: "Users", icon: "users" },
    ],
  },
  {
    heading: "Records",
    items: [{ to: PATHS.ADMIN_ACTIVITY, label: "Activity log", icon: "activity" }],
  },
];

const PUBLIC_LINKS = [
  { to: PATHS.MAP, label: "Emergency map", icon: "map", end: true },
  { to: PATHS.HOME, label: "Home page", icon: "home", end: true },
];

// Props (passed on by AdminLayout): open, onClose, id, toggleId - see SidebarNav.
function AdminSidebar(props) {
  return (
    <SidebarNav
      title="Console"
      label="Administration menu"
      homePath={PATHS.ADMIN_DASHBOARD}
      sections={ADMIN_SECTIONS}
      footerSections={[{ heading: "Public site", items: PUBLIC_LINKS }]}
      variant="brand"
      {...props}
    />
  );
}

export default AdminSidebar;