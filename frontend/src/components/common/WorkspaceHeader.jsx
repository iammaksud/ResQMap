import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import Icon from "./Icon.jsx";

// Title block at the top of every signed-in user page (the "workspace"):
// an optional back link, a small mono label, the serif page title, one line of
// explanation and the page's main buttons on the right (below on phones).
// It follows the same type as the public pages (R4), on a quieter scale.
// Styles: .ws-head* in styles/user.css.
//
// Usage:
//   <WorkspaceHeader
//     kicker="Workspace"
//     title="My reports"
//     lead="Everything you have reported."
//     actions={<RouterLink to="/report-hazard" className="btn btn-primary">Report a hazard</RouterLink>}
//   />
//
// Props:
//   kicker   - small mono label above the title
//   title    - the page's h1
//   titleId  - id of the h1, so the page can point to it with aria-labelledby
//   lead     - grey line under the title (text or elements)
//   actions  - buttons or links next to the title
//   back     - optional { to, label } link shown above everything
//   children - optional extra content under the lead (e.g. a summary line)
function WorkspaceHeader({ kicker = "", title, titleId, lead = null, actions = null, back = null, children = null }) {
  return (
    <header className="ws-head">
      {back && (
        <RouterLink to={back.to} className="ws-back">
          <Icon name="arrow-left" size="xs" />
          {back.label}
        </RouterLink>
      )}

      <div className="ws-head-row">
        <div className="ws-head-text">
          {kicker && <p className="ws-kicker">{kicker}</p>}
          <h1 id={titleId} className="ws-title">
            {title}
          </h1>
          {lead && <p className="ws-lead">{lead}</p>}
          {children}
        </div>
        {actions && <div className="ws-head-actions">{actions}</div>}
      </div>
    </header>
  );
}

export default WorkspaceHeader;