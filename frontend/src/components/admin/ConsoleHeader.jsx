import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import Icon from "../common/Icon.jsx";

// Title block at the top of every admin console page (Redesign R7).
// Quieter and denser than the user workspace header: a mono section label, a serif
// title on a smaller scale, one line of explanation, the page's main buttons, and an
// optional row of key figures ("meta") ruled off underneath.
// Styles: .con-head* in styles/admin.css.
//
// Usage:
//   <ConsoleHeader
//     section="Manage"
//     title="Emergency resources"
//     lead="Shelters, medical facilities and other places shown on the public map."
//     actions={<RouterLink to="..." className="btn btn-primary">Add resource</RouterLink>}
//     meta={[{ label: "Total", value: 16 }, { label: "Unavailable", value: 2, tone: "idle" }]}

//   />
//
// Props:
//   section  - small mono label above the title (e.g. "Manage", "Records")
//   title    - the page's h1
//   titleId  - id of the h1
//   lead     - grey line under the title
//   actions  - buttons or links on the right (below the title on phones)
//   back     - optional { to, label } link above everything
//   meta     - optional [{ label, value, tone }] key figures; tone = ok | warn | bad | info | idle

//   children - optional extra content under the lead (badges, a summary line)
function ConsoleHeader({
  section = "",
  title,
  titleId,
  lead = null,
  actions = null,
  back = null,
  meta = [],
  children = null,
}) {
  return (
    <header className="con-head">
      {back && (
        <RouterLink to={back.to} className="con-back">
          <Icon name="arrow-left" size="xs" />
          {back.label}
        </RouterLink>
      )}

      <div className="con-head-row">
        <div className="con-head-text">
          {section && (
            <div className="con-head-labels">
              {section && <p className="con-section">{section}</p>}
              
            </div>
          )}
          <h1 id={titleId} className="con-title">
            {title}
          </h1>
          {lead && <p className="con-lead">{lead}</p>}
          {children}
        </div>
        {actions && <div className="con-head-actions">{actions}</div>}
      </div>

      {meta.length > 0 && (
        <dl className="con-meta">
          {meta.map((item) => (
            <div key={item.label} className={item.tone ? `tone-${item.tone}` : ""}>
              <dt>
                {item.tone && <span className="status-dot" aria-hidden="true" />}
                {item.label}
              </dt>
              <dd>{typeof item.value === "number" ? item.value.toLocaleString("en-GB") : item.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

export default ConsoleHeader;