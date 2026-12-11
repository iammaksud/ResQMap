import api from "../../api/axiosClient.js";
import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import useAuth from "../../hooks/useAuth.js";
import { PATHS } from "../../routes/paths.js";
import {
  ACCOUNT_STATUS,
  ACCOUNT_STATUS_BADGES,
  ACCOUNT_STATUS_LABELS,
  USER_ROLE,
  USER_ROLE_BADGES,
  USER_ROLE_LABELS,
} from "../../utils/constants.js";
import { formatMonthYear } from "../../utils/formatters.js";
import { FULL_NAME_MAX_LENGTH, validateFullName } from "../../utils/validators.js";
import { STATUS_GROUPS, countInGroup } from "../../utils/statusHelp.js";
import Icon from "../../components/common/Icon.jsx";
import Badge from "../../components/common/Badge.jsx";
import FormInput from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import Alert from "../../components/common/Alert.jsx";
import WorkspaceHeader from "../../components/common/WorkspaceHeader.jsx";



// The report groups shown under "Your contribution".
const CONTRIBUTION_GROUPS = ["waiting", "verified", "closed"];

function ProfilePage() {
  const { user, isAdmin, updateProfile } = useAuth();
  const role = isAdmin ? USER_ROLE.ADMIN : USER_ROLE.USER;
  const email = user.email;

  const [savedName, setSavedName] = useState(user.full_name);
  const [fullName, setFullName] = useState(savedName);
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState("idle"); // "idle" | "saving" | "saved"

  const error = validateFullName(fullName);
  const changed = fullName.trim() !== savedName;

  const [myReports, setReports] = useState([]);
  useEffect(() => {
    api.get("/users/me/contributions").then(({ data }) => setReports(data)).catch(() => setStatus("load-error"));
  }, []);
  const contribution = STATUS_GROUPS.filter((group) => CONTRIBUTION_GROUPS.includes(group.key)).map((group) => ({
    ...group,
    count: countInGroup(myReports, group),
  }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setTouched(true);
    if (error || !changed) return;
    setStatus("saving");
    try { await updateProfile(fullName.trim()); } catch { setStatus("error"); return; }
    setSavedName(fullName.trim());
    setStatus("saved");
  };

  const handleCancel = () => {
    setFullName(savedName);
    setTouched(false);
  };

  return (
    <div className="page profile">
      <WorkspaceHeader
        titleId="profile-title"
        kicker="My account"
        title="Profile"
        lead="Your name, sign-in email and a summary of what you have reported."
      />

      <div className="profile-grid">
        {/* Identity card */}
        <aside className="profile-id" aria-label="Account summary">
          <span className="profile-id-avatar" aria-hidden="true">
            {savedName.charAt(0).toUpperCase()}
          </span>
          <p className="profile-id-name">{savedName}</p>
          <p className="profile-id-email">{email}</p>
          <div className="profile-id-badges">
            <Badge className={USER_ROLE_BADGES[role]}>{USER_ROLE_LABELS[role]}</Badge>
            <Badge className={ACCOUNT_STATUS_BADGES[ACCOUNT_STATUS.ACTIVE]}>
              {ACCOUNT_STATUS_LABELS[ACCOUNT_STATUS.ACTIVE]}
            </Badge>
          </div>
          <p className="profile-id-since">
            <Icon name="calendar" size="xs" />
            Member since {formatMonthYear(user.created_at)}
          </p>

          <div className="profile-contribution">
            <p className="profile-contribution-title">Your contribution</p>
            <dl className="profile-contribution-list">
              <div>
                <dt>Reports submitted</dt>
                <dd>{myReports.length}</dd>
              </div>
              {contribution.map((group) => (
                <div key={group.key}>
                  <dt>
                    <span className={`status-dot tone-${group.tone}`} aria-hidden="true" />
                    {group.label}
                  </dt>
                  <dd>{group.count}</dd>
                </div>
              ))}
            </dl>
            <RouterLink to={PATHS.MY_REPORTS} className="ws-section-link">
              View my reports
              <Icon name="arrow-right" size="xs" />
            </RouterLink>
          </div>
        </aside>

        <div className="profile-main">
          {/* Personal details: the only part that can be edited */}
          <section className="profile-section" aria-labelledby="profile-edit-title">
            <div className="profile-section-head">
              <h2 id="profile-edit-title" className="profile-section-title">
                Personal details
              </h2>
              <p className="profile-section-text">Your name is shown on the hazards you report and the updates you add.</p>
            </div>

            <form className="form profile-form" onSubmit={handleSubmit} noValidate>
              <div aria-live="polite">
                {status === "load-error" && <Alert variant="danger">Could not load contribution counts.</Alert>}
                {status === "error" && <Alert variant="danger">Profile update failed. Please try again.</Alert>}
                {status === "saved" && !changed && (
                  <Alert variant="success" title="Profile updated">
                    Your name has been changed.
                  </Alert>
                )}
              </div>

              <FormInput
                label="Full name"
                name="full_name"
                icon="user"
                autoComplete="name"
                required
                maxLength={FULL_NAME_MAX_LENGTH}
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  if (status === "saved") setStatus("idle");
                }}
                onBlur={() => setTouched(true)}
                help={`Up to ${FULL_NAME_MAX_LENGTH} characters.`}
                error={touched ? error : ""}
              />
              <FormInput
                label="Email address"
                name="email"
                type="email"
                icon="mail"
                value={email}
                readOnly
                help="Used to sign in. It can't be changed."
              />

              <div className="profile-form-bar">
                <p className={`profile-form-state ${changed ? "is-changed" : ""}`} aria-live="polite">
                  {changed ? "You have unsaved changes." : "No changes."}
                </p>
                <div className="profile-form-buttons">
                  <Button variant="secondary" disabled={!changed || status === "saving"} onClick={handleCancel}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={status === "saving"} loadingText="Saving..." disabled={!changed}>
                    Save changes
                  </Button>
                </div>
              </div>
            </form>
          </section>

          {/* Account: read only */}
          <section className="profile-section" aria-labelledby="profile-account-title">
            <div className="profile-section-head">
              <h2 id="profile-account-title" className="profile-section-title">
                Account
              </h2>
              <p className="profile-section-text">Set by ResQMap. Ask an administrator if something looks wrong.</p>
            </div>
            <dl className="profile-facts">
              <div>
                <dt>Role</dt>
                <dd>{USER_ROLE_LABELS[role]}</dd>
              </div>
              <div>
                <dt>Account status</dt>
                <dd>{ACCOUNT_STATUS_LABELS[ACCOUNT_STATUS.ACTIVE]}</dd>
              </div>
              <div>
                <dt>Sign-in email</dt>
                <dd className="profile-facts-data">{email}</dd>
              </div>
              <div>
                <dt>Member since</dt>
                <dd>{formatMonthYear(user.created_at)}</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;