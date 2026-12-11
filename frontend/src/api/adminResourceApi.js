import api from "./axiosClient.js";
import { fetchAll, getData } from "./paging.js";
export const getAllResources = (signal, params) => fetchAll("/admin/resources", params, signal);
export const getAdminResource = (id, signal) => getData(`/admin/resources/${id}`, undefined, signal);
export const addResource = async data => (await api.post("/admin/resources", data)).data;
export const editResource = async (id, data) => (await api.patch(`/admin/resources/${id}`, data)).data;
export const removeResource = id => api.delete(`/admin/resources/${id}`);
export const changeResourceActivation = async (id, is_active) => (await api.patch(`/admin/resources/${id}/activation`, { is_active })).data;
export const changeResourceAvailability = async (id, status) => (await api.patch(`/admin/resources/${id}/availability`, { status })).data;
