import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import useAuth from "../../hooks/useAuth.js";
import { PATHS } from "../../routes/paths.js";
import Icon from "../common/Icon.jsx";
import Brand from "./Brand.jsx";

// Same link as the Navbar's "Reported hazards" (the map in its hazards view).
const REPORTED_HAZARDS_LINK = `${PATHS.MAP}?view=hazards`;

const EXPLORE_LINKS = [
  { to: PATHS.HOME, label: "Home" },
  { to: PATHS.MAP, label: "Emergency map" },
  { to: REPORTED_HAZARDS_LINK, label: "Reported hazards" },
  { to: PATHS.REPORT_HAZARD, label: "Report a hazard" },
];

// Account links change with the visitor: guests see Log in / Register,
// signed-in people see their own pages (and administrators the console).
const GUEST_LINKS = [
  { to: PATHS.LOGIN, label: "Log in" },
  { to: PATHS.REGISTER, label: "Register" },
  { to: PATHS.DASHBOARD, label: "My dashboard" },
];

const MEMBER_LINKS = [
  { to: PATHS.DASHBOARD, label: "My dashboard" },
  { to: PATHS.MY_REPORTS, label: "My reports" },
  { to: PATHS.PROFILE, label: "Profile" },
];

// Footer of the public pages (used by PublicLayout): a dark wine band that closes the page.
// Desktop: the logo and safety note on the left, three link columns on the right.
// Tablet: two columns. Phone: one column.
function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();
  const accountLinks = isAuthenticated ? [...MEMBER_LINKS] : GUEST_LINKS;
  if (isAdmin) accountLinks.push({ to: PATHS.ADMIN_DASHBOARD, label: "Admin console" });

  return (
    <footer className="site-footer">
      <div className="container site-footer-main">
        {/* Logo, one line about the project and the safety note */}
        <div className="site-footer-brand">
          <Brand inverse />
          <p className="site-footer-text">
            A community platform for finding nearby emergency resources and reporting local hazards
            during disasters.
          </p>
          <p className="site-footer-notice">
            <Icon name="alert" />
            <span>In a life-threatening emergency, always contact your local emergency services first.</span>
          </p>
        </div>

        <nav className="site-footer-column" aria-label="Explore">
          <h2 className="site-footer-heading">Explore</h2>
          <ul className="site-footer-links">
            {EXPLORE_LINKS.map((link) => (
              <li key={link.label}>
                <RouterLink to={link.to} className="site-footer-link">
                  {link.label}
                </RouterLink>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="site-footer-column" aria-label="Account">
          <h2 className="site-footer-heading">Account</h2>
          <ul className="site-footer-links">
            {accountLinks.map((link) => (
              <li key={link.label}>
                <RouterLink to={link.to} className="site-footer-link">
                  {link.label}
                </RouterLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="site-footer-column">
          <h2 className="site-footer-heading">About the project</h2>
          <ul className="site-footer-links site-footer-info">
            <li>Final-year university project</li>
            <li>Built with React, FastAPI and MySQL</li>
            <li>Maps from OpenStreetMap</li>
          </ul>
        </div>
      </div>

      <div className="container">
        <div className="site-footer-bottom">
          <p>© {new Date().getFullYear()} ResQMap. All rights reserved.</p>
          <p className="site-footer-meta">Map data © OpenStreetMap contributors</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;