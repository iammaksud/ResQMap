import { useEffect, useState } from "react";
import { Link as RouterLink, matchPath, useLocation } from "react-router-dom"; // RouterLink = React Router's Link
import useAuth from "../../hooks/useAuth.js";
import { PATHS } from "../../routes/paths.js";
import Icon from "../common/Icon.jsx";
import Brand from "./Brand.jsx";
import UserMenu from "./UserMenu.jsx";

// "Reported Hazards" has no page of its own in paths.js, so it opens the map in its
// hazards view (/map?view=hazards). MapPage reads this "view" value.
const HAZARDS_VIEW = "hazards";
const REPORTED_HAZARDS_LINK = `${PATHS.MAP}?view=${HAZARDS_VIEW}`;

// Top bar of the public pages (used by PublicLayout).
// Desktop (1024px and wider): logo, page links in the middle, account on the right.
//   The current page is marked by a thin burgundy line under its link.
// Phones and tablets: logo, the account menu and a menu button. The button opens a
//   panel under the bar with the same links (Escape or a tap outside closes it).
//
// Signed-in users get the account dropdown (UserMenu) and a button to their workspace:
// "Dashboard" for users, "Admin console" for administrators.
function Navbar() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { pathname, search } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the phone menu after moving to another page.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname, search]);

  // Close the phone menu with the Escape key.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  // Which link is highlighted. Worked out here (instead of NavLink) because
  // "Emergency map" and "Reported hazards" share the /map path and differ only by ?view=.
  const onMap = pathname === PATHS.MAP;
  const hazardsView = new URLSearchParams(search).get("view") === HAZARDS_VIEW;
  const links = [
    { key: "home", to: PATHS.HOME, label: "Home", icon: "home", active: pathname === PATHS.HOME },
    { key: "map", to: PATHS.MAP, label: "Emergency map", icon: "map", active: onMap && !hazardsView },
    {
      key: "hazards",
      to: REPORTED_HAZARDS_LINK,
      label: "Reported hazards",
      icon: "hazard",
      active: (onMap && hazardsView) || matchPath(PATHS.HAZARD_DETAILS, pathname) !== null,
    },
  ];

  const workspace = isAdmin
    ? { to: PATHS.ADMIN_DASHBOARD, label: "Admin console", icon: "shield-check" }
    : { to: PATHS.DASHBOARD, label: "Dashboard", icon: "dashboard" };

  const loginActive = pathname === PATHS.LOGIN;
  const registerActive = pathname === PATHS.REGISTER;

  return (
    <header className="site-header">
      <nav className="container site-header-inner" aria-label="Main navigation">
        <Brand />

        {/* Page links: desktop only (the phone menu below repeats them) */}
        <ul className="site-nav">
          {links.map((link) => (
            <li key={link.key}>
              <RouterLink
                to={link.to}
                className={`site-nav-link ${link.active ? "is-active" : ""}`}
                aria-current={link.active ? "page" : undefined}
              >
                {link.label}
              </RouterLink>
            </li>
          ))}
        </ul>

        <div className="site-header-actions">

          {isAuthenticated ? (
            <>
              <RouterLink to={workspace.to} className="btn btn-secondary btn-sm hide-below-lg">
                <Icon name={workspace.icon} />
                {workspace.label}
              </RouterLink>
              <UserMenu />
            </>
          ) : (
            <>
              <RouterLink
                to={PATHS.LOGIN}
                className={`btn btn-ghost btn-sm hide-below-md ${loginActive ? "is-active" : ""}`}
                aria-current={loginActive ? "page" : undefined}
              >
                Log in
              </RouterLink>
              <RouterLink
                to={PATHS.REGISTER}
                className="btn btn-primary btn-sm"
                aria-current={registerActive ? "page" : undefined}
              >
                Register
              </RouterLink>
            </>
          )}

          {/* Menu button: phones and tablets only */}
          <button
            type="button"
            className="btn btn-ghost btn-icon site-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name={menuOpen ? "close" : "menu"} size="md" />
          </button>
        </div>
      </nav>

      {/* Phone and tablet menu panel */}
      <div id="main-menu" className={`site-menu ${menuOpen ? "is-open" : ""}`}>
        <div className="container site-menu-inner">
          <p className="site-menu-heading">Explore</p>
          <ul className="site-menu-list">
            {links.map((link) => (
              <li key={link.key}>
                <RouterLink
                  to={link.to}
                  className={`site-menu-link ${link.active ? "is-active" : ""}`}
                  aria-current={link.active ? "page" : undefined}
                >
                  <Icon name={link.icon} size="md" />
                  {link.label}
                </RouterLink>
              </li>
            ))}
          </ul>

          <p className="site-menu-heading">Account</p>
          <ul className="site-menu-list">
            {isAuthenticated ? (
              <li>
                <RouterLink to={workspace.to} className="site-menu-link">
                  <Icon name={workspace.icon} size="md" />
                  {workspace.label}
                </RouterLink>
              </li>
            ) : (
              <>
                <li>
                  <RouterLink
                    to={PATHS.LOGIN}
                    className={`site-menu-link ${loginActive ? "is-active" : ""}`}
                    aria-current={loginActive ? "page" : undefined}
                  >
                    <Icon name="login" size="md" />
                    Log in
                  </RouterLink>
                </li>
                <li>
                  <RouterLink
                    to={PATHS.REGISTER}
                    className={`site-menu-link ${registerActive ? "is-active" : ""}`}
                    aria-current={registerActive ? "page" : undefined}
                  >
                    <Icon name="user" size="md" />
                    Create an account
                  </RouterLink>
                </li>
              </>
            )}
          </ul>

        </div>
      </div>
      {menuOpen && <div className="site-menu-backdrop" aria-hidden="true" onClick={() => setMenuOpen(false)} />}
    </header>
  );
}

export default Navbar;
