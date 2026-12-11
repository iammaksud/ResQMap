import api from "./axiosClient.js";
import { fetchAll, getData } from "./paging.js";
export const getAllHazards = (signal, params) => fetchAll("/admin/hazards", params, signal);
export const getOutdatedHazards = signal => fetchAll("/admin/hazards/outdated", {}, signal);
export const getAdminHazard = (id, signal) => getData(`/admin/hazards/${id}`, undefined, signal);
export const getHazardActivity = (id, signal) => getData(`/admin/hazards/${id}/activity`, undefined, signal);
export const changeHazardStatus = async (id, status, reason = null) =>
  (await api.patch(`/admin/hazards/${id}/status`, { status, reason })).data;
