import { useState } from "react";
import { Outlet } from "react-router-dom";
import AppTopbar from "../components/navigation/AppTopbar.jsx";
import AdminSidebar from "../components/navigation/AdminSidebar.jsx";
import { PATHS } from "../routes/paths.js";

const NAV_ID = "console-navigation";
const TOGGLE_ID = "console-navigation-toggle";

// Layout for administrator pages: the "console".
// A dark wine side navigation on the left, and on the right a top bar (breadcrumbs and
// account menu) above the page. Pages use the compact console density (smaller controls,
// tighter table rows). Tablets get an icon-only side navigation; phones get a drawer.
// Class names (app-frame, app-topbar, l-console, ...) are defined in styles/navigation.css
// and styles/layout.css.
function AdminLayout() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="app-frame app-frame-console">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <AdminSidebar id={NAV_ID} toggleId={TOGGLE_ID} open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="app-frame-body">
        <AppTopbar
          area="Console"
          homePath={PATHS.ADMIN_DASHBOARD}
          navId={NAV_ID}
          toggleId={TOGGLE_ID}
          navOpen={navOpen}
          onMenu={() => setNavOpen(true)}
        />
        <main id="main-content" className="app-frame-main l-console" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;