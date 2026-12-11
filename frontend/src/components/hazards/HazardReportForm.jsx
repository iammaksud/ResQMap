import { createElement, useState } from "react";
import { Link as RouterLink } from "react-router-dom"; // RouterLink = React Router's Link
import { PATHS } from "../../routes/paths.js";
import { formatCoordinates, formatDateTime, toDateTimeInputValue } from "../../utils/formatters.js";
import {
  HAZARD_DESCRIPTION_MAX_LENGTH,
  HAZARD_DESCRIPTION_MIN_LENGTH,
  hasErrors,
  validateHazardReportForm,
  validateImageFile,
} from "../../utils/validators.js";
import FormInput from "../common/Input.jsx";
import FormTextArea from "../common/TextArea.jsx";
import Button from "../common/Button.jsx";
import Alert from "../common/Alert.jsx";
import Icon from "../common/Icon.jsx";
import LocationPicker from "../map/LocationPicker.jsx";
import ImageUploadField from "./ImageUploadField.jsx";

// Where the cursor goes for each field when it needs fixing (same order as on screen).
const FIELD_IDS = {
  hazard_category_id: "hazard-type",
  reported_at: "hazard-reported-at",
  location: "hazard-location",
  description: "hazard-description",
  image: "hazard-image",
};

// Short names for the error summary at the top of the form.
const FIELD_NAMES = {
  hazard_category_id: "Hazard type",
  reported_at: "Date and time",
  location: "Location",
  description: "Description",
  image: "Photo",
};

const emptyForm = () => ({
  hazard_category_id: "",
  reported_at: toDateTimeInputValue(new Date()), // defaults to "now"
  location: null, // { latitude, longitude }
  description: "",
  image: null, // File
});

// One numbered step of the form: number, title and a short hint, then the fields.
function FormStep({ number, title, hint, optional = false, children }) {
  const titleId = `report-step-${number}`;
  return (
    <section className="rf-step" aria-labelledby={titleId}>
      <div className="rf-step-head">
        <span className="rf-step-no" aria-hidden="true">
          {String(number).padStart(2, "0")}
        </span>
        <div>
          <h2 id={titleId} className="rf-step-title">
            {title}
            {optional && <span className="rf-step-optional">Optional</span>}
          </h2>
          {hint && <p className="rf-step-hint">{hint}</p>}
        </div>
      </div>
      <div className="rf-step-body">{children}</div>
    </section>
  );
}

// The Report Hazard form, in four steps: what and when, where, description, photo.
// A summary on the right (below the form on phones) shows what is filled in and what
// happens after sending. The page decides what happens on submit

//
// Note: the hazard type buttons are radio inputs made with createElement(...) instead of
// JSX tags. The result on screen is exactly the same.
//
// Props:
//   categories - [{ hazard_category_id, category_name, marker_icon }]
//   onSubmit(values) - async; values = { hazard_category_id, category_name, reported_at, latitude,
//                      longitude, description, image }. Throw an Error to show a message on the form.
function HazardReportForm({ categories, onSubmit }) {
  const [values, setValues] = useState(emptyForm);
  const [touched, setTouched] = useState({}); // fields the user has left at least once
  const [submitted, setSubmitted] = useState(false); // true after the first click on Submit
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [imageProblem, setImageProblem] = useState(""); // message about a rejected photo

  // Errors are recalculated on every change, but only shown for fields the user has
  // already left, or for every field after the first submit.
  const errors = validateHazardReportForm(values);
  const fieldError = (name) => (touched[name] || submitted ? errors[name] || "" : "");
  const errorKeys = Object.keys(errors);

  const chosenCategory = categories.find(
    (category) => String(category.hazard_category_id) === values.hazard_category_id
  );

  const setField = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
  };

  const markTouched = (name) => {
    setTouched((current) => ({ ...current, [name]: true }));
  };

  const handleChange = (event) => setField(event.target.name, event.target.value);
  const handleBlur = (event) => markTouched(event.target.name);

  const handleTypeChange = (event) => {
    setField("hazard_category_id", event.target.value);
    markTouched("hazard_category_id");
  };

  const handleLocationChange = (location) => {
    setField("location", location);
    markTouched("location");
  };

  // The photo is checked as soon as it is picked. A wrong file is not kept:
  // the field goes back to empty and the message explains why.
  // (The photo is optional, so the form can still be sent without one.)
  const handleImageSelect = (file) => {
    const problem = validateImageFile(file);
    setImageProblem(problem);
    setField("image", problem ? null : file);
  };

  const focusField = (name) => {
    document.getElementById(FIELD_IDS[name])?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    setServerError("");

    if (hasErrors(errors)) {
      // Put the cursor in the first field that needs fixing.
      focusField(errorKeys[0]);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        hazard_category_id: Number(values.hazard_category_id),
        category_name: chosenCategory?.category_name || "",
        reported_at: values.reported_at,
        latitude: values.location.latitude,
        longitude: values.location.longitude,
        description: values.description.trim(),
        image: values.image,
      });
    } catch (submitError) {
      setServerError(submitError.message || "Your report could not be sent. Please try again.");
      setSubmitting(false);
    }
  };

  const typeError = fieldError("hazard_category_id");
  const descriptionLength = values.description.trim().length;

  // What the summary column shows for each step.
  const checklist = [
    {
      key: "hazard_category_id",
      label: "Hazard type",
      done: !errors.hazard_category_id,
      value: chosenCategory?.category_name || "Not chosen yet",
    },
    {
      key: "reported_at",
      label: "Date and time",
      done: !errors.reported_at,
      value: errors.reported_at ? "Needs a valid time" : formatDateTime(values.reported_at),
    },
    {
      key: "location",
      label: "Location",
      done: !errors.location,
      value: values.location
        ? formatCoordinates(values.location.latitude, values.location.longitude)
        : "Not chosen yet",
      data: Boolean(values.location),
    },
    {
      key: "description",
      label: "Description",
      done: !errors.description,
      value:
        descriptionLength >= HAZARD_DESCRIPTION_MIN_LENGTH
          ? `${descriptionLength} characters`
          : `${descriptionLength} of at least ${HAZARD_DESCRIPTION_MIN_LENGTH} characters`,
    },
    {
      key: "image",
      label: "Photo",
      done: Boolean(values.image),
      optional: true,
      value: values.image ? values.image.name : "Optional",
    },
  ];
  const requiredDone = checklist.filter((item) => !item.optional && item.done).length;
  const requiredTotal = checklist.filter((item) => !item.optional).length;

  return (
    <form className="rf" onSubmit={handleSubmit} noValidate aria-labelledby="report-hazard-title">
      <div className="rf-main">
        {submitted && errorKeys.length > 0 && (
          <Alert variant="danger" title="Please check the form">
            <p className="rf-errors-intro">
              {errorKeys.length === 1 ? "1 field needs" : `${errorKeys.length} fields need`} your attention:
            </p>
            <ul className="rf-errors">
              {errorKeys.map((key) => (
                <li key={key}>
                  <button type="button" className="rf-errors-link" onClick={() => focusField(key)}>
                    {FIELD_NAMES[key]}
                  </button>
                </li>
              ))}
            </ul>
          </Alert>
        )}
        {serverError && <Alert variant="danger">{serverError}</Alert>}

        <fieldset className="rf-fieldset" disabled={submitting}>
          <legend className="sr-only">Hazard report</legend>

          {/* 1. What and when */}
          <FormStep number={1} title="What did you see?" hint="Choose the closest match.">
            <div
              id={FIELD_IDS.hazard_category_id}
              className={`rf-types ${typeError ? "is-invalid" : ""}`}
              role="radiogroup"
              aria-label="Hazard type"
              aria-required="true"
              aria-describedby={typeError ? "hazard-type-error" : undefined}
              tabIndex={-1}
            >
              {categories.map((category) => {
                const value = String(category.hazard_category_id);
                const checked = values.hazard_category_id === value;
                return (
                  <label key={value} className={`rf-type ${checked ? "is-checked" : ""}`}>
                    {createElement("input", {
                      type: "radio",
                      name: "hazard_category_id",
                      value,
                      checked,
                      onChange: handleTypeChange,
                      className: "rf-type-input",
                    })}
                    <span className="rf-type-icon" aria-hidden="true">
                      <Icon name={category.marker_icon || "hazard"} size="md" />
                    </span>
                    <span className="rf-type-name">{category.category_name}</span>
                    <Icon name="check-circle" size="xs" className="rf-type-check" />
                  </label>
                );
              })}
            </div>
            {typeError && (
              <p id="hazard-type-error" className="form-error">
                {typeError}
              </p>
            )}

            <div className="rf-when">
              <FormInput
                id={FIELD_IDS.reported_at}
                label="Date and time"
                name="reported_at"
                type="datetime-local"
                icon="clock"
                required
                max={toDateTimeInputValue(new Date())}
                value={values.reported_at}
                onChange={handleChange}
                onBlur={handleBlur}
                help="When you saw the hazard. It starts at the current time."
                error={fieldError("reported_at")}
              />
              <button
                type="button"
                className="btn btn-secondary rf-now"
                onClick={() => setField("reported_at", toDateTimeInputValue(new Date()))}
              >
                Set to now
              </button>
            </div>
          </FormStep>

          {/* 2. Where */}
          <FormStep
            number={2}
            title="Where is it?"
            hint="Tap the map where the hazard is, or use your current location."
          >
            <LocationPicker
              id={FIELD_IDS.location}
              label="Hazard location"
              required
              value={values.location}
              onChange={handleLocationChange}
              markerIcon={chosenCategory?.marker_icon || ""}
              helpText="You can drag the pin to adjust it."
              error={fieldError("location")}
              disabled={submitting}
            />
          </FormStep>

          {/* 3. Description */}
          <FormStep number={3} title="Describe it" hint="What you saw, and how it affects people passing by.">
            <FormTextArea
              id={FIELD_IDS.description}
              label="Description"
              name="description"
              required
              rows={5}
              value={values.description}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="e.g. Water is knee-deep across both lanes near the bus stop. Cars are turning back."
              minLength={HAZARD_DESCRIPTION_MIN_LENGTH}
              maxLength={HAZARD_DESCRIPTION_MAX_LENGTH}
              showCount
              help={`Between ${HAZARD_DESCRIPTION_MIN_LENGTH} and ${HAZARD_DESCRIPTION_MAX_LENGTH} characters.`}
              error={fieldError("description")}
            />
          </FormStep>

          {/* 4. Photo */}
          <FormStep number={4} title="Add a photo" hint="A clear photo helps others confirm the hazard." optional>
            <ImageUploadField
              id={FIELD_IDS.image}
              label="Photo"
              file={values.image}
              onSelect={handleImageSelect}
              error={imageProblem || fieldError("image")}
              disabled={submitting}
            />
          </FormStep>
        </fieldset>

        <div className="rf-actions">
          <RouterLink to={PATHS.DASHBOARD} className="btn btn-ghost">
            Cancel
          </RouterLink>
          <Button type="submit" size="lg" icon="check" loading={submitting} loadingText="Sending report...">
            Submit report
          </Button>
        </div>
      </div>

      {/* Summary column: progress, what happens next */}
      <aside className="rf-aside" aria-label="Report summary">
        <div className="rf-summary">
          <div className="rf-summary-head">
            <h2 className="rf-summary-title">Your report</h2>
            <span className="rf-summary-progress">
              {requiredDone} of {requiredTotal} required
            </span>
          </div>
          <ul className="rf-checklist" role="list">
            {checklist.map((item) => (
              <li key={item.key} className={item.done ? "is-done" : ""}>
                <Icon
                  name={item.done ? "check-circle" : "pending"}
                  size="sm"
                  className="rf-checklist-icon"
                />
                <span className="rf-checklist-text">
                  <span className="rf-checklist-label">
                    {item.label}
                    <span className="sr-only">{item.done ? " (done)" : " (not done yet)"}</span>
                  </span>
                  <span className={`rf-checklist-value ${item.data ? "is-data" : ""}`}>{item.value}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rf-next">
          <h2 className="rf-next-title">What happens next</h2>
          <ol className="rf-next-list" role="list">
            <li>Your report appears on the map straight away, marked as pending.</li>
            <li>People nearby confirm it, or flag it if it looks wrong.</li>
            <li>Community votes inform administrators; only an administrator can verify a report. You can add updates to open reports.</li>
          </ol>
        </div>

        <p className="rf-note">
          <Icon name="shield-check" size="xs" />
          Only report what you have seen yourself. Your name is shown on the report.
        </p>
      </aside>
    </form>
  );
}

export default HazardReportForm;