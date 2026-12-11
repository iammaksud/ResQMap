import { useState } from "react";
import { Outlet } from "react-router-dom";
import AppTopbar from "../components/navigation/AppTopbar.jsx";
import UserSidebar from "../components/navigation/UserSidebar.jsx";
import { PATHS } from "../routes/paths.js";

const NAV_ID = "workspace-navigation";
const TOGGLE_ID = "workspace-navigation-toggle";

// Layout for registered user pages: the "workspace".
// A light side navigation on the left, and on the right a top bar (breadcrumbs and
// account menu) above the page. Tablets get an icon-only side navigation; phones get
// a drawer opened from the top bar.
// Class names (app-frame, app-topbar, l-workspace, ...) are defined in styles/navigation.css
// and styles/layout.css.
function UserLayout() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="app-frame app-frame-workspace">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <UserSidebar id={NAV_ID} toggleId={TOGGLE_ID} open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="app-frame-body">
        <AppTopbar
          area="Workspace"
          homePath={PATHS.DASHBOARD}
          navId={NAV_ID}
          toggleId={TOGGLE_ID}
          navOpen={navOpen}
          onMenu={() => setNavOpen(true)}
        />
        <main id="main-content" className="app-frame-main l-workspace" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default UserLayout;