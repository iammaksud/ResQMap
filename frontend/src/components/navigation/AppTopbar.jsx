import Icon from "../common/Icon.jsx";
import Brand from "./Brand.jsx";
import Breadcrumbs from "./Breadcrumbs.jsx";
import UserMenu from "./UserMenu.jsx";

// Top bar of the user workspace and the admin console (used by UserLayout and AdminLayout).
// Left: where you are (breadcrumbs). Right: the account menu.
// Phones: a menu button and the logo come first; the button opens the side navigation drawer.
//
// Props:
//   area      - name of the area, first item of the breadcrumbs ("Workspace" or "Console")
//   homePath  - where the logo goes on phones
//   navId     - id of the side navigation (for aria-controls)
//   toggleId  - id given to the menu button, so the drawer can return focus to it
//   navOpen   - true while the phone drawer is open
//   onMenu    - called when the menu button is pressed
function AppTopbar({ area, homePath, navId, toggleId, navOpen, onMenu }) {
  return (
    <header className="app-topbar">
      <button
        id={toggleId}
        type="button"
        className="btn btn-ghost btn-icon app-topbar-menu"
        aria-controls={navId}
        aria-expanded={navOpen}
        aria-label="Open menu"
        onClick={onMenu}
      >
        <Icon name="menu" size="md" />
      </button>

      <Brand to={homePath} compact className="app-topbar-brand" />

      <div className="app-topbar-trail">
        <Breadcrumbs root={area} />
      </div>

      <div className="app-topbar-actions">
        <span className="workspace-label">{area === "Console" ? "Administration" : "Field workspace"}</span>
        <UserMenu />
      </div>
    </header>
  );
}

export default AppTopbar;
