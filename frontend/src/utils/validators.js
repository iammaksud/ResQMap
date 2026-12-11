// Form checks shared by every form in the app.
// Each check returns an error message (a string), or "" when the value is fine.
// The rules match the backend: full_name max 100 characters, email max 255 characters,
// verification comment max 255 characters, image type and size from the backend's .env,
// and the emergency_resources column sizes (name 150, address 255, contact_info 150).
import { IMAGE_ALLOWED_LABEL, IMAGE_ALLOWED_TYPES, IMAGE_MAX_SIZE_MB } from "./constants.js";
import { formatFileSize } from "./formatters.js";

export const PASSWORD_MIN_LENGTH = 8;
export const FULL_NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 255;

// Hazard reports and updates
export const HAZARD_DESCRIPTION_MIN_LENGTH = 20;
export const HAZARD_DESCRIPTION_MAX_LENGTH = 1000;
export const UPDATE_NOTE_MIN_LENGTH = 10;
export const UPDATE_NOTE_MAX_LENGTH = 1000;
export const FLAG_COMMENT_MAX_LENGTH = 255;

// Emergency resources (admin form)
export const RESOURCE_NAME_MAX_LENGTH = 150;
export const RESOURCE_ADDRESS_MAX_LENGTH = 255;
export const RESOURCE_CONTACT_MAX_LENGTH = 150;
export const RESOURCE_DESCRIPTION_MAX_LENGTH = 1000;

// Simple email pattern: something@something.something (no spaces).
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A report time a little ahead of "now" is allowed, in case the device clock is slightly off.
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

export function isBlank(value) {
  return String(value ?? "").trim() === "";
}

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value ?? "").trim());
}

/* ---------- Account forms (Phase 2.5) ---------- */

export function validateFullName(value) {
  const name = String(value ?? "").trim();
  if (name === "") return "Full name is required.";
  if (name.length < 2) return "Full name must be at least 2 characters.";
  if (name.length > FULL_NAME_MAX_LENGTH) {
    return `Full name must be ${FULL_NAME_MAX_LENGTH} characters or fewer.`;
  }
  return "";
}

export function validateEmail(value) {
  if (isBlank(value)) return "Email address is required.";
  if (String(value).trim().length > EMAIL_MAX_LENGTH) {
    return `Email address must be ${EMAIL_MAX_LENGTH} characters or fewer.`;
  }
  if (!isValidEmail(value)) return "Enter a valid email address, for example name@example.com.";
  return "";
}

// Login only checks that a password was typed (the length rule is for new passwords).
export function validateLoginPassword(value) {
  if (!value) return "Password is required.";
  return "";
}

export function validateNewPassword(value) {
  if (!value) return "Password is required.";
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  return "";
}

export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) return "Please confirm your password.";
  if (password !== confirmPassword) return "Passwords do not match.";
  return "";
}

/* ---------- Hazard forms (Phase 2.8) ---------- */

export function validateHazardCategory(value) {
  if (isBlank(value)) return "Choose the type of hazard.";
  return "";
}

// location = { latitude, longitude } or null
export function validateLocation(location) {
  const lat = Number(location?.latitude);
  const lng = Number(location?.longitude);
  if (!location || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return "Choose the hazard location: click the map, or use your current location.";
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return "That location is not valid. Click the map again to choose it.";
  }
  return "";
}

// Shared length check for longer text (descriptions and update notes).
function validateLongText(value, { name, min, max }) {
  const text = String(value ?? "").trim();
  if (text === "") return `${name} is required.`;
  if (text.length < min) {
    return `${name} is too short (${text.length} of at least ${min} characters). Add a little more detail.`;
  }
  if (text.length > max) {
    return `${name} is too long (${text.length} characters). Keep it to ${max} characters or fewer.`;
  }
  return "";
}

export function validateHazardDescription(value) {
  return validateLongText(value, {
    name: "Description",
    min: HAZARD_DESCRIPTION_MIN_LENGTH,
    max: HAZARD_DESCRIPTION_MAX_LENGTH,
  });
}

export function validateUpdateNote(value) {
  return validateLongText(value, {
    name: "Update",
    min: UPDATE_NOTE_MIN_LENGTH,
    max: UPDATE_NOTE_MAX_LENGTH,
  });
}

// value comes from a datetime-local field, e.g. "2026-12-06T09:05"
export function validateReportedAt(value) {
  if (isBlank(value)) return "Date and time are required.";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Enter a valid date and time.";
  if (date.getTime() > Date.now() + FUTURE_TOLERANCE_MS) {
    return "Date and time can't be in the future.";
  }
  return "";
}

// The image is optional, so no file is fine.
export function validateImageFile(file) {
  if (!file) return "";
  if (!IMAGE_ALLOWED_TYPES.includes(file.type)) {
    return `"${file.name}" is not a supported image. Choose a ${IMAGE_ALLOWED_LABEL} file.`;
  }
  if (file.size === 0) return `"${file.name}" is empty. Choose another image.`;
  if (file.size > IMAGE_MAX_SIZE_MB * 1024 * 1024) {
    return `"${file.name}" is ${formatFileSize(file.size)}. Images must be ${IMAGE_MAX_SIZE_MB} MB or smaller.`;
  }
  return "";
}

// Optional reason given when flagging a report.
export function validateFlagComment(value) {
  if (String(value ?? "").trim().length > FLAG_COMMENT_MAX_LENGTH) {
    return `Keep the reason to ${FLAG_COMMENT_MAX_LENGTH} characters or fewer.`;
  }
  return "";
}

/* ---------- Emergency resource fields (admin) ---------- */

// Shared check for a text field with a maximum length.
function validateText(value, { name, max, required = false }) {
  const text = String(value ?? "").trim();
  if (required && text === "") return `${name} is required.`;
  if (text.length > max) return `${name} must be ${max} characters or fewer.`;
  return "";
}

export function validateResourceLocation(location) {
  const lat = Number(location?.latitude);
  const lng = Number(location?.longitude);
  if (!location || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return "Choose the resource location: click the map, or use your current location.";
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return "That location is not valid. Click the map again to choose it.";
  }
  return "";
}

/* ---------- Whole-form checks ----------
   Each returns an object like { email: "message" } with only the fields that have a problem,
   so an empty object {} means the form is valid. */
function onlyErrors(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

export function validateLoginForm(values) {
  return onlyErrors({
    email: validateEmail(values.email),
    password: validateLoginPassword(values.password),
  });
}

export function validateRegisterForm(values) {
  return onlyErrors({
    full_name: validateFullName(values.full_name),
    email: validateEmail(values.email),
    password: validateNewPassword(values.password),
    confirm_password: validateConfirmPassword(values.password, values.confirm_password),
  });
}

// The keys are in the same order as the fields on the Report Hazard form,
// so the first key is always the first field that needs fixing.
export function validateHazardReportForm(values) {
  return onlyErrors({
    hazard_category_id: validateHazardCategory(values.hazard_category_id),
    reported_at: validateReportedAt(values.reported_at),
    location: validateLocation(values.location),
    description: validateHazardDescription(values.description),
    image: validateImageFile(values.image),
  });
}

// Admin resource form. The keys follow the order of the fields on the form.
export function validateResourceForm(values) {
  return onlyErrors({
    name: validateText(values.name, { name: "Name", max: RESOURCE_NAME_MAX_LENGTH, required: true }),
    category_id: isBlank(values.category_id) ? "Choose a category." : "",
    status: isBlank(values.status) ? "Choose a status." : "",
    address: validateText(values.address, {
      name: "Address",
      max: RESOURCE_ADDRESS_MAX_LENGTH,
      required: true,
    }),
    location: validateResourceLocation(values.location),
    contact_info: validateText(values.contact_info, {
      name: "Contact information",
      max: RESOURCE_CONTACT_MAX_LENGTH,
    }),
    description: validateText(values.description, {
      name: "Description",
      max: RESOURCE_DESCRIPTION_MAX_LENGTH,
    }),
  });
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}