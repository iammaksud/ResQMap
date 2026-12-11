import { useState } from "react";
import { UPDATE_NOTE_MAX_LENGTH, UPDATE_NOTE_MIN_LENGTH, validateUpdateNote } from "../../utils/validators.js";
import Button from "../common/Button.jsx";
import FormTextArea from "../common/TextArea.jsx";
import Alert from "../common/Alert.jsx";
import Icon from "../common/Icon.jsx";

// Form for adding new information to an existing hazard report (Update Hazard page).
// Styles: .upd-form* in styles/user.css.

//
// Props:
//   onSubmit(note) - async; called with the trimmed note. Throw an Error to show a message.
//   disabled       - true when the report can no longer be updated
//   disabledReason - text shown instead of the form when disabled
function HazardUpdateForm({ onSubmit, disabled = false, disabledReason = "" }) {
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState("idle"); // "idle" | "submitting" | "success" | "error"
  const [serverError, setServerError] = useState("");

  const error = validateUpdateNote(note);
  const shownError = touched ? error : "";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setTouched(true);
    if (error) {
      event.currentTarget.elements.update_note?.focus();
      return;
    }

    setStatus("submitting");
    setServerError("");
    try {
      await onSubmit(note.trim());
      setNote("");
      setTouched(false);
      setStatus("success");
    } catch (submitError) {
      setServerError(submitError.message || "The update could not be saved. Please try again.");
      setStatus("error");
    }
  };

  if (disabled) {
    return (
      <section className="upd-form" aria-labelledby="update-form-title">
        <h2 id="update-form-title" className="upd-form-title">
          Add an update
        </h2>
        <Alert variant="info">{disabledReason}</Alert>
      </section>
    );
  }

  return (
    <section className="upd-form" aria-labelledby="update-form-title">
      <div className="upd-form-head">
        <h2 id="update-form-title" className="upd-form-title">
          What has changed?
        </h2>
        <p className="upd-form-intro">
          For example the water level, whether the road is open again, or if the hazard has gone.
        </p>
      </div>

      <form className="form upd-form-body" onSubmit={handleSubmit} noValidate>
        <div aria-live="polite">
          {status === "success" && (
            <Alert variant="success" title="Update added">
              Your update now appears at the top of the update history.
            </Alert>
          )}
          {status === "error" && <Alert variant="danger">{serverError}</Alert>}
        </div>

        <FormTextArea
          id="update-note"
          label="Your update"
          name="update_note"
          required
          rows={5}
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            if (status === "success") setStatus("idle");
          }}
          onBlur={() => setTouched(true)}
          placeholder="e.g. Water has gone down. The road is now usable for motorbikes and rickshaws."
          minLength={UPDATE_NOTE_MIN_LENGTH}
          maxLength={UPDATE_NOTE_MAX_LENGTH}
          showCount
          help={`Between ${UPDATE_NOTE_MIN_LENGTH} and ${UPDATE_NOTE_MAX_LENGTH} characters.`}
          error={shownError}
          disabled={status === "submitting"}
        />

        <div className="upd-form-foot">
          <p className="upd-form-note">
            <Icon name="info" size="xs" />
            Your update is added to the report timeline. Only an administrator can change its status.
          </p>
          <Button type="submit" icon="message" loading={status === "submitting"} loadingText="Adding update...">
            Add update
          </Button>
        </div>
      </form>
    </section>
  );
}

export default HazardUpdateForm;