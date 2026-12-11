import api from "./axiosClient.js";
import { getData } from "./paging.js";
export const getReportUpdates = (id, signal) => getData(`/hazards/${id}/updates`, undefined, signal);
export const addReportUpdate = async (id, update_note) => (await api.post(`/hazards/${id}/updates`, { update_note })).data;
