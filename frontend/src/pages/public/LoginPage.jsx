import { message } from "../../api/axiosClient.js";
import { createElement, useRef, useState } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import useAuth from "../../hooks/useAuth.js";
import { hasErrors, validateLoginForm } from "../../utils/validators.js";
import FormInput from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import Alert from "../../components/common/Alert.jsx";
import Icon from "../../components/common/Icon.jsx";
import AuthAside from "../../components/common/AuthAside.jsx";


const REMEMBERED_EMAIL_KEY = "resqmap_remembered_email";

const REDIRECT_DELAY_MS = 1000; // how long the success message shows before moving on



function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [failure, setFailure] = useState("");
  const formRef = useRef(null);

  // Email to pre-fill: from the Register page, or a remembered one.
  const registeredEmail = location.state?.registeredEmail || "";
  const [rememberedEmail] = useState(() => localStorage.getItem(REMEMBERED_EMAIL_KEY) || "");

  const [values, setValues] = useState({
    email: registeredEmail || rememberedEmail,
    password: "",
    remember: Boolean(rememberedEmail),
  });
  const [touched, setTouched] = useState({}); // fields the user has left at least once
  const [submitted, setSubmitted] = useState(false); // true after the first click on Login
  const [status, setStatus] = useState("idle"); // "idle" | "submitting" | "success"

  // Errors are recalculated on every change, but only shown for fields the user has
  // already left, or for every field after the first submit.
  const errors = validateLoginForm(values);
  const fieldError = (name) => (touched[name] || submitted ? errors[name] || "" : "");

  // If the user was sent here from a protected page, go back there after login.
  const from = location.state?.from;
  const handleChange = (event) => {
    const { name, type, value, checked } = event.target;
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const handleBlur = (event) => {
    const { name } = event.target;
    setTouched((current) => ({ ...current, [name]: true }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitted(true);

    if (hasErrors(errors)) {
      // Put the cursor in the first field that needs fixing.
      const firstInvalid = Object.keys(errors)[0];
      formRef.current?.elements[firstInvalid]?.focus();
      return;
    }

    setStatus("submitting");
    setFailure("");
    try {
      const user = await signIn(values.email.trim(), values.password);
      navigate(from?.pathname ? from.pathname + (from.search || "") : user.role === "admin" ? PATHS.ADMIN_DASHBOARD : PATHS.DASHBOARD, { replace: true });
    } catch (error) { setFailure(message(error)); setStatus("idle"); return; }

    const email = values.email.trim();
    if (values.remember) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    }

    setStatus("success");
  };

  const busy = status !== "idle";

  return (
    <div className="auth">
      <AuthAside
        title="Welcome back to the map your neighbours keep up to date."
        points={[
          { icon: "hazard", text: "Report hazards with a location, a description and a photo." },
          { icon: "shield-check", text: "Confirm or flag reports you can see for yourself." },
          { icon: "reports", text: "Follow your own reports and add updates as things change." },
        ]}
      />

      <div className="auth-main">
        <section className="auth-panel" aria-labelledby="login-title">
          <RouterLink to={PATHS.HOME} className="auth-back">
            <Icon name="arrow-left" size="xs" />
            Back to home
          </RouterLink>

          <header className="auth-header">
            <p className="auth-kicker">Account</p>
            <h1 id="login-title" className="auth-title">
              Log in to ResQMap
            </h1>
            <p className="auth-subtitle">Log in to report hazards and keep track of your reports.</p>
          </header>

          <div className="auth-messages" aria-live="polite">
            {registeredEmail && status === "idle" && (
              <Alert variant="success" title="Account created">
                Log in with your new email address and password.
              </Alert>
            )}
            {from && status === "idle" && !registeredEmail && (
              <Alert variant="info">Please log in to continue to that page.</Alert>
            )}
            {status === "success" && (
              <Alert variant="success" title="Login successful">
                {from ? "Taking you back to the page you asked for..." : "Taking you to your dashboard..."}
              </Alert>
            )}
          </div>

          {failure && <Alert variant="danger">{failure}</Alert>}
          <form ref={formRef} onSubmit={handleSubmit} noValidate>
            <fieldset className="form auth-fieldset" disabled={busy}>
              <legend className="sr-only">Login details</legend>

              <FormInput
                label="Email address"
                name="email"
                type="email"
                icon="mail"
                autoComplete="email"
                placeholder="name@example.com"
                required
                value={values.email}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldError("email")}
              />

              <FormInput
                label="Password"
                name="password"
                type="password"
                icon="lock"
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                showToggle
                value={values.password}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldError("password")}
              />

              <label className="form-check">
                {/* A plain checkbox, made with createElement (same result as a JSX tag) */}
                {createElement("input", {
                  type: "checkbox",
                  name: "remember",
                  checked: values.remember,
                  onChange: handleChange,
                })}
                Remember my email on this device
              </label>

              <Button
                type="submit"
                size="lg"
                block
                loading={busy}
                loadingText={status === "success" ? "Redirecting..." : "Logging in..."}
              >
                Log in
              </Button>
            </fieldset>
          </form>

          <p className="auth-switch">
            New to ResQMap?{" "}
            <RouterLink to={PATHS.REGISTER} className="auth-switch-link">
              Create a free account
            </RouterLink>
          </p>
        </section>
      </div>
    </div>
  );
}

export default LoginPage;