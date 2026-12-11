import Alert from "../common/Alert.jsx";
import { useState } from "react";
import { RESOURCE_STATUS, RESOURCE_STATUS_BADGES, RESOURCE_STATUS_LABELS } from "../../utils/constants.js";
import {
  RESOURCE_ADDRESS_MAX_LENGTH,
  RESOURCE_CONTACT_MAX_LENGTH,
  RESOURCE_DESCRIPTION_MAX_LENGTH,
  RESOURCE_NAME_MAX_LENGTH,
  hasErrors,
  validateResourceForm,
} from "../../utils/validators.js";
import { formatCoordinates } from "../../utils/formatters.js";
import { getResourceMarkerStyle, resourceCategoryClass } from "../../utils/mapIcons.js";
import FormInput from "../common/Input.jsx";
import FormSelect from "../common/Select.jsx";
import FormTextArea from "../common/TextArea.jsx";
import Button from "../common/Button.jsx";
import Badge from "../common/Badge.jsx";
import Icon from "../common/Icon.jsx";
import LocationPicker from "../map/LocationPicker.jsx";

// Ids of the fields, so the cursor can jump to the first one that needs fixing.
const FIELD_IDS = {
  name: "resource-name",
  category_id: "resource-category",
  status: "resource-status",
  address: "resource-address",
  location: "resource-location",
  contact_info: "resource-contact",
  description: "resource-description",
};

// Turns a saved resource (or nothing) into the values the form fields hold.
function toFormValues(resource) {
  return {
    name: resource?.name || "",
    category_id: resource ? String(resource.category_id) : "",
    status: resource?.status || RESOURCE_STATUS.AVAILABLE,
    is_active: resource?.is_active ?? true,
    address: resource?.address || "",
    location: resource ? { latitude: resource.latitude, longitude: resource.longitude } : null,
    contact_info: resource?.contact_info || "",
    description: resource?.description || "",
  };
}

// Add / edit form for an emergency resource (admin). Redesign R7: three numbered
// sections (details, location, contact) and, on wide screens, a live preview of the
// map entry beside the form. Validation and the saved fields are unchanged.
// Field names match the backend's ResourceCreate / ResourceUpdate schemas.
//
// Props:
//   resource    - the resource being edited, or null to add a new one
//   categories  - [{ category_id, category_name, marker_icon }]
//   submitLabel - text of the save button
//   onSubmit    - async function (data) that saves; data uses the backend field names
//   onCancel    - called by the Cancel button
function ResourceForm({ resource = null, categories, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(resource));
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");

  const errors = validateResourceForm(values);
  const fieldError = (name) => (touched[name] || submitted ? errors[name] || "" : "");
  const category = categories.find((item) => String(item.category_id) === values.category_id);

  const setField = (name, value) => setValues((current) => ({ ...current, [name]: value }));
  const handleChange = (event) => setField(event.target.name, event.target.value);
  const handleBlur = (event) => setTouched((current) => ({ ...current, [event.target.name]: true }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitted(true);

    if (hasErrors(errors)) {
      const firstInvalid = Object.keys(errors)[0];
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }

    setSaving(true);
    const optional = (text) => (text.trim() === "" ? null : text.trim());
    setServerError("");
    try { await onSubmit({
      name: values.name.trim(),
      category_id: Number(values.category_id),
      status: values.status,
      is_active: values.is_active,
      address: values.address.trim(),
      latitude: values.location.latitude,
      longitude: values.location.longitude,
      contact_info: optional(values.contact_info),
      description: optional(values.description),
    }); } catch (error) { setServerError(error.message); } finally { setSaving(false); }
  };

  const style = getResourceMarkerStyle(category?.marker_icon);
  const previewName = values.name.trim() || "Resource name";
  const previewAddress = values.address.trim() || "Address not entered yet";

  return (
    <div className="con-form-layout">
      <form className="con-form" onSubmit={handleSubmit} noValidate>
        {serverError && <Alert variant="danger">{serverError}</Alert>}
        <fieldset className="con-form-fieldset" disabled={saving}>
          <legend className="sr-only">Resource details</legend>

          <section className="con-form-section" aria-labelledby="resource-form-details">
            <header className="con-form-section-head">
              <span className="con-form-step">01</span>
              <div>
                <h2 id="resource-form-details" className="con-form-section-title">
                  Details
                </h2>
                <p className="con-form-section-text">What the resource is and whether people can use it.</p>
              </div>
            </header>
            <div className="form">
              <FormInput
                id={FIELD_IDS.name}
                label="Resource name"
                name="name"
                required
                placeholder="e.g. Sample Shelter E (Mirpur)"
                help={`Up to ${RESOURCE_NAME_MAX_LENGTH} characters.`}
                value={values.name}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldError("name")}
              />

              <div className="form-row">
                <FormSelect
                  id={FIELD_IDS.category_id}
                  label="Category"
                  name="category_id"
                  required
                  placeholder="Choose a category"
                  options={categories.map((item) => ({
                    value: String(item.category_id),
                    label: item.category_name,
                  }))}
                  value={values.category_id}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldError("category_id")}
                />
                <FormSelect
                  id={FIELD_IDS.status}
                  label="Status"
                  name="status"
                  required
                  options={Object.values(RESOURCE_STATUS).map((value) => ({
                    value,
                    label: RESOURCE_STATUS_LABELS[value],
                  }))}
                  help="Unavailable resources are hidden from the public map."
                  value={values.status}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={fieldError("status")}
                />
                <label className="live-checkbox"><input type="checkbox" checked={values.is_active} onChange={event => setField("is_active", event.target.checked)} /> Active on platform (deactivate to hide)</label>
              </div>
            </div>
          </section>

          <section className="con-form-section" aria-labelledby="resource-form-location">
            <header className="con-form-section-head">
              <span className="con-form-step">02</span>
              <div>
                <h2 id="resource-form-location" className="con-form-section-title">
                  Location
                </h2>
                <p className="con-form-section-text">The address people read and the exact point on the map.</p>
              </div>
            </header>
            <div className="form">
              <FormInput
                id={FIELD_IDS.address}
                label="Address"
                name="address"
                required
                placeholder="Street, area and city"
                value={values.address}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldError("address")}
                help={`Up to ${RESOURCE_ADDRESS_MAX_LENGTH} characters.`}
              />

              <LocationPicker
                id={FIELD_IDS.location}
                label="Point on the map"
                required
                pinType="resource"
                markerIcon={category?.marker_icon || ""}
                helpText="Click the map where the resource is, or use your current location. You can drag the pin to adjust it."
                mapLabel="Map for choosing the resource location"
                value={values.location}
                onChange={(location) => {
                  setField("location", location);
                  setTouched((current) => ({ ...current, location: true }));
                }}
                error={fieldError("location")}
                disabled={saving}
              />
            </div>
          </section>

          <section className="con-form-section" aria-labelledby="resource-form-contact">
            <header className="con-form-section-head">
              <span className="con-form-step">03</span>
              <div>
                <h2 id="resource-form-contact" className="con-form-section-title">
                  Contact and description
                </h2>
                <p className="con-form-section-text">Optional details shown in the resource panel.</p>
              </div>
            </header>
            <div className="form">
              <FormInput
                id={FIELD_IDS.contact_info}
                label="Contact information"
                name="contact_info"
                placeholder="Phone number or contact person (optional)"
                value={values.contact_info}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldError("contact_info")}
                help={`Optional. Up to ${RESOURCE_CONTACT_MAX_LENGTH} characters.`}
              />

              <FormTextArea
                id={FIELD_IDS.description}
                label="Description"
                name="description"
                rows={4}
                placeholder="What is available here, opening times, capacity... (optional)"
                maxLength={RESOURCE_DESCRIPTION_MAX_LENGTH}
                showCount
                value={values.description}
                onChange={handleChange}
                onBlur={handleBlur}
                error={fieldError("description")}
              />
            </div>
          </section>

          <div className="con-form-bar">
            <p className="con-form-bar-note">Fields marked * are required.</p>
            <div className="con-form-bar-buttons">
              <Button variant="secondary" onClick={onCancel}>
                Cancel
              </Button>
              <Button type="submit" loading={saving} loadingText="Saving...">
                {submitLabel}
              </Button>
            </div>
          </div>
        </fieldset>
      </form>

      <aside className="con-form-aside" aria-label="Preview of the map entry">
        <div className="con-preview">
          <p className="con-preview-kicker">Preview</p>
          <div className="con-preview-entry">
            <span
              className={`mx-swatch-round con-swatch-lg ${resourceCategoryClass(category?.marker_icon)}`}
              aria-hidden="true"
            >
              <Icon name={style.icon} size="sm" strokeWidth={2} />
            </span>
            <div className="con-preview-text">
              <p className={`con-preview-name ${values.name.trim() ? "" : "is-placeholder"}`}>{previewName}</p>
              <p className="con-preview-category">{category?.category_name || "No category chosen"}</p>
            </div>
          </div>
          <dl className="dl con-preview-list">
            <div>
              <dt>Status</dt>
              <dd>
                <Badge className={RESOURCE_STATUS_BADGES[values.status]}>
                  {RESOURCE_STATUS_LABELS[values.status]}
                </Badge>
              </dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd className={values.address.trim() ? "" : "con-muted"}>{previewAddress}</dd>
            </div>
            <div>
              <dt>Point</dt>
              <dd className={values.location ? "con-data" : "con-muted"}>
                {values.location
                  ? formatCoordinates(values.location.latitude, values.location.longitude)
                  : "Not chosen"}
              </dd>
            </div>
            <div>
              <dt>Contact</dt>
              <dd className={values.contact_info.trim() ? "" : "con-muted"}>
                {values.contact_info.trim() || "Not provided"}
              </dd>
            </div>
          </dl>
          <p className="con-preview-note">
            <Icon name={values.is_active && values.status === RESOURCE_STATUS.AVAILABLE ? "eye" : "eye-off"} size="xs" />
            {values.is_active && values.status === RESOURCE_STATUS.AVAILABLE
              ? "Shown on the public emergency map once saved."
              : "Hidden from the public map while inactive or unavailable."}
          </p>
        </div>
      </aside>
    </div>
  );
}

export default ResourceForm;