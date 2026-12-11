import { registerUser } from "../../api/authApi.js";
import { message } from "../../api/axiosClient.js";
import { useEffect, useRef, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import { PASSWORD_MIN_LENGTH, hasErrors, validateRegisterForm } from "../../utils/validators.js";
import FormInput from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import Alert from "../../components/common/Alert.jsx";
import Icon from "../../components/common/Icon.jsx";
import AuthAside from "../../components/common/AuthAside.jsx";



const REDIRECT_DELAY_MS = 1500; // how long the success message shows before moving on



const EMPTY_FORM = {
  full_name: "",
  email: "",
  password: "",
  confirm_password: "",
};

function RegisterPage() {
  const navigate = useNavigate();
  const [failure, setFailure] = useState("");
  const formRef = useRef(null);

  const [values, setValues] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState({}); // fields the user has left at least once
  const [submitted, setSubmitted] = useState(false); // true after the first click on Register
  const [status, setStatus] = useState("idle"); // "idle" | "submitting" | "success"

  // Errors are recalculated on every change, but only shown for fields the user has
  // already left, or for every field after the first submit.
  const errors = validateRegisterForm(values);
  const fieldError = (name) => (touched[name] || submitted ? errors[name] || "" : "");

  // After a successful registration: show the message, then open the Login page.
  useEffect(() => {
    if (status !== "success") return undefined;
    const timer = setTimeout(() => {
      navigate(PATHS.LOGIN, { replace: true, state: { registeredEmail: values.email.trim() } });
    }, REDIRECT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [status, navigate, values.email]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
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
      await registerUser(values);
    } catch (error) { setFailure(message(error)); setStatus("idle"); return; }
    setStatus("success");
  };

  const busy = status !== "idle";

  // Live password rules under the password fields (the same rules as validators.js).
  const passwordRules = [
    { met: values.password.length >= PASSWORD_MIN_LENGTH, text: `At least ${PASSWORD_MIN_LENGTH} characters` },
    {
      met: values.confirm_password.length > 0 && values.password === values.confirm_password,
      text: "Both passwords match",
    },
  ];

  return (
    <div className="auth">
      <AuthAside
        title="Join the people who keep their area's emergency map accurate."
        points={[
          { icon: "hazard", text: "Report flooded roads, fires and other hazards near you." },
          { icon: "shield-check", text: "Confirm or flag reports so others know what to trust." },
          { icon: "lock", text: "Free to use. Your email is only used to sign in." },
        ]}
      />

      <div className="auth-main">
        <section className="auth-panel" aria-labelledby="register-title">
          <RouterLink to={PATHS.HOME} className="auth-back">
            <Icon name="arrow-left" size="xs" />
            Back to home
          </RouterLink>

          <header className="auth-header">
            <p className="auth-kicker">New account</p>
            <h1 id="register-title" className="auth-title">
              Create your account
            </h1>
            <p className="auth-subtitle">
              Join ResQMap to report local hazards and help verify reports in your area.
            </p>
          </header>

          <div className="auth-messages" aria-live="polite">
            {status === "success" && (
              <Alert variant="success" title="Account created">
                Your account for {values.email.trim()} is ready. Taking you to the login page...
              </Alert>
            )}
          </div>

          {failure && <Alert variant="danger">{failure}</Alert>}
          <form ref={formRef} onSubmit={handleSubmit} noValidate>
            <fieldset className="form auth-fieldset" disabled={busy}>
              <legend className="sr-only">Account details</legend>

              <FormInput
                label="Full name"
                name="full_name"
                icon="user"
                autoComplete="name"
                placeholder="e.g. Rahim Ahmed"
                required
                value={values.full_name}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldError("full_name")}
              />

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

              <div className="form-row auth-password-row">
                <FormInput
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder={`${PASSWORD_MIN_LENGTH}+ characters`}
                  required
                  showToggle
                  value={values.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldError("password")}
                />

                <FormInput
                  label="Confirm password"
                  name="confirm_password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Type it again"
                  required
                  showToggle
                  value={values.confirm_password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldError("confirm_password")}
                />
              </div>

              <ul className="auth-rules" aria-label="Password rules">
                {passwordRules.map((rule) => (
                  <li key={rule.text} className={rule.met ? "is-met" : ""}>
                    <Icon name={rule.met ? "check-circle" : "minus"} size="xs" />
                    {rule.text}
                    <span className="sr-only">{rule.met ? " (done)" : " (not yet)"}</span>
                  </li>
                ))}
              </ul>

              <Button
                type="submit"
                size="lg"
                block
                loading={busy}
                loadingText={status === "success" ? "Redirecting..." : "Creating account..."}
              >
                Create account
              </Button>
            </fieldset>
          </form>

          <p className="auth-switch">
            Already have an account?{" "}
            <RouterLink to={PATHS.LOGIN} className="auth-switch-link">
              Log in
            </RouterLink>
          </p>
        </section>
      </div>
    </div>
  );
}

export default RegisterPage;