import Icon from "./Icon.jsx";
import Brand from "../navigation/Brand.jsx";

// Dark wine side panel of the Login and Register pages: the logo, one sentence about
// why the account matters, a few short points and the safety note.
// Hidden on phones and tablets, where the form is shown on its own.
//
// Props:
//   title  - the sentence in large serif type
//   points - [{ icon, text }] short lines with an icon from Icon.jsx
function AuthAside({ title, points = [] }) {
  return (
    <aside className="auth-aside" aria-label="About ResQMap accounts">
      <Brand inverse />

      <div className="auth-aside-body">
        <p className="auth-aside-kicker">Your ResQMap account</p>
        <p className="auth-aside-title">{title}</p>

        <ul className="auth-aside-points" role="list">
          {points.map((point) => (
            <li key={point.text}>
              <span className="auth-aside-icon">
                <Icon name={point.icon} />
              </span>
              {point.text}
            </li>
          ))}
        </ul>
      </div>

      <p className="auth-aside-note">
        <Icon name="alert" />
        <span>In a life-threatening emergency, always contact your local emergency services first.</span>
      </p>
    </aside>
  );
}

export default AuthAside;