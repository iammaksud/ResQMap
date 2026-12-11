// Legacy module path retained for compatibility; all administrative data is live.
export { getUsers, getUserById, changeUserStatus } from "../api/adminUserApi.js";
export { getActivityLogs, getDashboardStats } from "../api/adminDashboardApi.js";
export { changeHazardStatus, getOutdatedHazards } from "../api/adminHazardApi.js";
export { addResource, editResource, removeResource } from "../api/adminResourceApi.js";
export { hoursSinceUpdate, isPotentiallyOutdated } from "./hazardRules.js";
