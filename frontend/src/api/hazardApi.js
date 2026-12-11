import { hazardCreateBody } from "./contracts.js";
import api, { message } from "./axiosClient.js";
import { fetchAll, getData } from "./paging.js";
export const getPublicHazards = (signal, params) => fetchAll("/hazards", params, signal);
export const getMyHazards = signal => fetchAll("/hazards/mine", {}, signal);
export const getHazardById = (id, signal) => getData(`/hazards/${id}`, undefined, signal);
export const getNearbyHazards = (latitude, longitude, radius_km, signal) =>
  fetchAll("/hazards/nearby", { latitude, longitude, radius_km }, signal);
export async function createHazard(values) {
  try {
    return (await api.post("/hazards", hazardCreateBody(values))).data;
  } catch (error) { throw new Error(message(error)); }
}
export async function uploadImage(id, image) {
  const form = new FormData();
  form.append("image", image);
  return (await api.post(`/hazards/${id}/images`, form)).data;
}
export const deleteImage = (id, imageId) => api.delete(`/hazards/${id}/images/${imageId}`);
// Only request a backend-controlled path; never pass arbitrary external URLs to the bearer client.
export async function getImage(id, imageId, signal) {
  const { data } = await api.get(`/hazards/${id}/images/${imageId}`, { responseType: "blob", signal });
  return data;
}
export const updateHazard = async (id, data) => (await api.patch(`/hazards/${id}`, data)).data;
