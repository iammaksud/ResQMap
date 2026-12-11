import { fetchAll, getData } from "./paging.js";
export const getDashboardStats = signal => getData("/admin/dashboard", { recent_limit: 6 }, signal);
export const getActivityLogs = (signal, params) => fetchAll("/admin/activity-logs", params, signal);
export const getActivityLog = (id, signal) => getData(`/admin/activity-logs/${id}`, undefined, signal);
