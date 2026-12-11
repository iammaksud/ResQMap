// Shared values that must match the backend exactly (architecture doc, enums.py and .env).

// Hazard report statuses, spelled exactly as the backend stores them.
export const HAZARD_STATUS = {
  PENDING: "pending",
  VERIFIED: "verified",
  FLAGGED: "flagged",
  UNDER_REVIEW: "under_review",
  OUTDATED: "outdated",
  ARCHIVED: "archived",
  REMOVED: "removed",
};

// Text shown to people for each status.
export const HAZARD_STATUS_LABELS = {
  [HAZARD_STATUS.PENDING]: "Pending",
  [HAZARD_STATUS.VERIFIED]: "Verified",
  [HAZARD_STATUS.FLAGGED]: "Flagged",
  [HAZARD_STATUS.UNDER_REVIEW]: "Under review",
  [HAZARD_STATUS.OUTDATED]: "Outdated",
  [HAZARD_STATUS.ARCHIVED]: "Archived",
  [HAZARD_STATUS.REMOVED]: "Removed",
};

// Badge colour for each status (badge-* classes from index.css).
export const HAZARD_STATUS_BADGES = {
  [HAZARD_STATUS.PENDING]: "badge-warning",
  [HAZARD_STATUS.VERIFIED]: "badge-success",
  [HAZARD_STATUS.FLAGGED]: "badge-danger",
  [HAZARD_STATUS.UNDER_REVIEW]: "badge-info",
  [HAZARD_STATUS.OUTDATED]: "badge-neutral",
  [HAZARD_STATUS.ARCHIVED]: "badge-neutral",
  [HAZARD_STATUS.REMOVED]: "badge-danger",
};

// Statuses the public can see. Archived and removed reports are hidden from public lists
// (architecture doc: GET /api/hazards never returns them).
export const PUBLIC_HAZARD_STATUSES = [
  HAZARD_STATUS.PENDING,
  HAZARD_STATUS.VERIFIED,
  HAZARD_STATUS.FLAGGED,
  HAZARD_STATUS.UNDER_REVIEW,
  HAZARD_STATUS.OUTDATED,
];

// Statuses that can no longer receive updates or votes.
export const CLOSED_HAZARD_STATUSES = [HAZARD_STATUS.ARCHIVED, HAZARD_STATUS.REMOVED];

// Reliability of a hazard report, worked out from its confirm count.
export const RELIABILITY_LEVEL = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
};

export const RELIABILITY_LABELS = {
  [RELIABILITY_LEVEL.LOW]: "Low reliability",
  [RELIABILITY_LEVEL.MEDIUM]: "Medium reliability",
  [RELIABILITY_LEVEL.HIGH]: "High reliability",
};

export const RELIABILITY_BADGES = {
  [RELIABILITY_LEVEL.LOW]: "badge-neutral",
  [RELIABILITY_LEVEL.MEDIUM]: "badge-info",
  [RELIABILITY_LEVEL.HIGH]: "badge-success",
};

// Community verification vote types (verifications.verification_type).
export const VERIFICATION_TYPE = {
  CONFIRM: "confirm",
  FLAG: "flag",
};

// Hazard image upload rules. They match MAX_IMAGE_SIZE_MB and ALLOWED_IMAGE_TYPES
// in the backend's .env, so the browser rejects a bad file before it is sent.
export const IMAGE_MAX_SIZE_MB = 5;
export const IMAGE_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_ALLOWED_LABEL = "JPG, PNG or WebP";

/* --------------------------------------------------------------------------
   Administration (Phase 2.9)
   -------------------------------------------------------------------------- */

// Statuses the administrator can set directly (PATCH /api/admin/hazards/{id}/status).
// "removed" is set by its own Remove action (DELETE /api/admin/hazards/{id}), a soft delete.
export const ADMIN_SETTABLE_HAZARD_STATUSES = [
  HAZARD_STATUS.VERIFIED,
  HAZARD_STATUS.UNDER_REVIEW,
  HAZARD_STATUS.ARCHIVED,
];

// Every status, in the order used by the admin filters.
export const ALL_HAZARD_STATUSES = Object.values(HAZARD_STATUS);

// users.role
export const USER_ROLE = {
  USER: "user",
  ADMIN: "admin",
};

export const USER_ROLE_LABELS = {
  [USER_ROLE.USER]: "User",
  [USER_ROLE.ADMIN]: "Administrator",
};

export const USER_ROLE_BADGES = {
  [USER_ROLE.USER]: "badge-neutral",
  [USER_ROLE.ADMIN]: "badge-primary",
};

// users.account_status (users are suspended, never deleted)
export const ACCOUNT_STATUS = {
  ACTIVE: "active",
  SUSPENDED: "suspended",
};

export const ACCOUNT_STATUS_LABELS = {
  [ACCOUNT_STATUS.ACTIVE]: "Active",
  [ACCOUNT_STATUS.SUSPENDED]: "Suspended",
};

export const ACCOUNT_STATUS_BADGES = {
  [ACCOUNT_STATUS.ACTIVE]: "badge-success",
  [ACCOUNT_STATUS.SUSPENDED]: "badge-danger",
};

// emergency_resources.status
export const RESOURCE_STATUS = {
  AVAILABLE: "available",
  UNAVAILABLE: "unavailable",
};

export const RESOURCE_STATUS_LABELS = {
  [RESOURCE_STATUS.AVAILABLE]: "Available",
  [RESOURCE_STATUS.UNAVAILABLE]: "Unavailable",
};

export const RESOURCE_STATUS_BADGES = {
  [RESOURCE_STATUS.AVAILABLE]: "badge-success",
  [RESOURCE_STATUS.UNAVAILABLE]: "badge-neutral",
};

// activity_logs.target_type
export const ACTIVITY_TARGET_TYPE = {
  RESOURCE: "resource",
  HAZARD_REPORT: "hazard_report",
  USER: "user",
};

export const ACTIVITY_TARGET_LABELS = {
  [ACTIVITY_TARGET_TYPE.RESOURCE]: "Resource",
  [ACTIVITY_TARGET_TYPE.HAZARD_REPORT]: "Hazard report",
  [ACTIVITY_TARGET_TYPE.USER]: "User",
};

// activity_logs.action_type values written by the admin services (architecture doc, table 9).
export const ACTIVITY_ACTION = {
  CREATE_RESOURCE: "create_resource",
  UPDATE_RESOURCE: "update_resource",
  DELETE_RESOURCE: "delete_resource",
  VERIFY_REPORT: "verify_report",
  REVIEW_REPORT: "review_report",
  ARCHIVE_REPORT: "archive_report",
  REMOVE_REPORT: "remove_report",
  SUSPEND_USER: "suspend_user",
  ACTIVATE_USER: "activate_user",
};

export const ACTIVITY_ACTION_LABELS = {
  [ACTIVITY_ACTION.CREATE_RESOURCE]: "Created resource",
  [ACTIVITY_ACTION.UPDATE_RESOURCE]: "Updated resource",
  [ACTIVITY_ACTION.DELETE_RESOURCE]: "Deleted resource",
  [ACTIVITY_ACTION.VERIFY_REPORT]: "Verified report",
  [ACTIVITY_ACTION.REVIEW_REPORT]: "Marked report under review",
  [ACTIVITY_ACTION.ARCHIVE_REPORT]: "Archived report",
  [ACTIVITY_ACTION.REMOVE_REPORT]: "Removed report",
  [ACTIVITY_ACTION.SUSPEND_USER]: "Suspended user",
  [ACTIVITY_ACTION.ACTIVATE_USER]: "Activated user",
};

// Badge colour for each action, so the log is easy to scan.
export const ACTIVITY_ACTION_BADGES = {
  [ACTIVITY_ACTION.CREATE_RESOURCE]: "badge-success",
  [ACTIVITY_ACTION.UPDATE_RESOURCE]: "badge-info",
  [ACTIVITY_ACTION.DELETE_RESOURCE]: "badge-danger",
  [ACTIVITY_ACTION.VERIFY_REPORT]: "badge-success",
  [ACTIVITY_ACTION.REVIEW_REPORT]: "badge-info",
  [ACTIVITY_ACTION.ARCHIVE_REPORT]: "badge-neutral",
  [ACTIVITY_ACTION.REMOVE_REPORT]: "badge-danger",
  [ACTIVITY_ACTION.SUSPEND_USER]: "badge-warning",
  [ACTIVITY_ACTION.ACTIVATE_USER]: "badge-success",
};