import { Link as RouterLink, useLocation } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import Icon from "../../components/common/Icon.jsx";

// Places worth going to instead, shown under the message.
const SUGGESTIONS = [
  { to: PATHS.HOME, icon: "home", label: "Home", text: "What ResQMap is and how it works" },
  { to: PATHS.MAP, icon: "map", label: "Emergency map", text: "Shelters, medical help, water and more" },
  {
    to: `${PATHS.MAP}?view=hazards`,
    icon: "hazard",
    label: "Reported hazards",
    text: "Flooded roads, blocked routes and other dangers",
  },
];

// Shown for any URL that does not match a route.
function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <section className="status-screen" aria-labelledby="not-found-title">
      <div className="container status-screen-inner">
        <div className="status-screen-text">
          <p className="status-screen-code">Error 404</p>
          <h1 id="not-found-title" className="status-screen-title">
            This page doesn&apos;t exist.
          </h1>
          <p className="status-screen-message">
            There is no page at <code className="status-screen-path">{pathname}</code>. Check the address,
            or go to one of the places below.
          </p>
          <div className="status-screen-actions">
            <RouterLink to={PATHS.HOME} className="btn btn-primary">
              Back to home
            </RouterLink>
            <RouterLink to={PATHS.MAP} className="btn btn-secondary">
              Open the emergency map
            </RouterLink>
          </div>
        </div>

        <nav className="status-screen-links" aria-label="Suggested pages">
          <p className="status-screen-links-title">Where to go instead</p>
          <ul role="list">
            {SUGGESTIONS.map((item) => (
              <li key={item.label}>
                <RouterLink to={item.to} className="status-screen-link">
                  <Icon name={item.icon} size="md" />
                  <span>
                    <span className="status-screen-link-label">{item.label}</span>
                    <span className="status-screen-link-text">{item.text}</span>
                  </span>
                  <Icon name="arrow-right" size="xs" className="status-screen-link-arrow" />
                </RouterLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}

export default NotFoundPage;