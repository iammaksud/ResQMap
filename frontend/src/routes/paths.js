// Every URL in the app, defined once.
// Use these constants in routes and links so a typo can never break navigation.

export const PATHS = {
  // Public pages (anyone)
  HOME: "/",
  MAP: "/map",
  RESOURCE_DETAILS: "/resources/:resourceId",
  HAZARD_DETAILS: "/hazards/:hazardId",
  LOGIN: "/login",
  REGISTER: "/register",
  UNAUTHORIZED: "/unauthorized",
  NOT_FOUND: "*",

  // Registered user pages (logged in)
  DASHBOARD: "/dashboard",
  REPORT_HAZARD: "/report-hazard",
  MY_REPORTS: "/my-reports",
  UPDATE_HAZARD: "/hazards/:hazardId/update",
  PROFILE: "/profile",

  // Administrator pages (role = "admin")
  ADMIN_DASHBOARD: "/admin",
  ADMIN_RESOURCES: "/admin/resources",
  ADMIN_RESOURCE_NEW: "/admin/resources/new",
  ADMIN_RESOURCE_EDIT: "/admin/resources/:resourceId/edit",
  ADMIN_HAZARDS: "/admin/hazards",
  ADMIN_HAZARDS_OUTDATED: "/admin/hazards/outdated",
  ADMIN_HAZARD_REVIEW: "/admin/hazards/:hazardId",
  ADMIN_USERS: "/admin/users",
  ADMIN_USER_DETAILS: "/admin/users/:userId",
  ADMIN_ACTIVITY: "/admin/activity",
};

// Helpers that fill in the ":id" part of dynamic paths, e.g. hazardDetailsPath(7) -> "/hazards/7"
export const resourceDetailsPath = (resourceId) => `/resources/${resourceId}`;
export const hazardDetailsPath = (hazardId) => `/hazards/${hazardId}`;
export const updateHazardPath = (hazardId) => `/hazards/${hazardId}/update`;
export const adminResourceEditPath = (resourceId) => `/admin/resources/${resourceId}/edit`;
export const adminHazardReviewPath = (hazardId) => `/admin/hazards/${hazardId}`;
export const adminUserDetailsPath = (userId) => `/admin/users/${userId}`;