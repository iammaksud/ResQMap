import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import useAuth from "../../hooks/useAuth.js";
import { PATHS } from "../../routes/paths.js";
import Icon from "../../components/common/Icon.jsx";

// Shown when a logged-in user without the admin role opens an /admin page.
function UnauthorizedPage() {
  const { isAuthenticated } = useAuth();

  const suggestions = isAuthenticated
    ? [
        { to: PATHS.DASHBOARD, icon: "dashboard", label: "My dashboard", text: "Your reports and quick actions" },
        { to: PATHS.MY_REPORTS, icon: "reports", label: "My reports", text: "Everything you have reported" },
        { to: PATHS.MAP, icon: "map", label: "Emergency map", text: "Shelters, medical help, water and more" },
      ]
    : [
        { to: PATHS.LOGIN, icon: "login", label: "Log in", text: "Use an account with the right access" },
        { to: PATHS.MAP, icon: "map", label: "Emergency map", text: "Open to everyone, no account needed" },
        { to: PATHS.HOME, icon: "home", label: "Home", text: "What ResQMap is and how it works" },
      ];

  return (
    <section className="status-screen" aria-labelledby="unauthorized-title">
      <div className="container status-screen-inner">
        <div className="status-screen-text">
          <p className="status-screen-code">
            <Icon name="lock" size="xs" />
            Error 403
          </p>
          <h1 id="unauthorized-title" className="status-screen-title">
            You don&apos;t have access to this page.
          </h1>
          <p className="status-screen-message">
            Administrator pages are only available to accounts with the admin role. If you think you
            should have access, ask the ResQMap administrator.
          </p>
          <div className="status-screen-actions">
            <RouterLink to={isAuthenticated ? PATHS.DASHBOARD : PATHS.LOGIN} className="btn btn-primary">
              {isAuthenticated ? "Go to my dashboard" : "Log in"}
            </RouterLink>
            <RouterLink to={PATHS.HOME} className="btn btn-secondary">
              Back to home
            </RouterLink>
          </div>
        </div>

        <nav className="status-screen-links" aria-label="Suggested pages">
          <p className="status-screen-links-title">Where to go instead</p>
          <ul role="list">
            {suggestions.map((item) => (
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

export default UnauthorizedPage;