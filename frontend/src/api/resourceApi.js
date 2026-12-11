import { fetchAll, getData } from "./paging.js";
export const getPublicResources = (signal, params) => fetchAll("/resources", params, signal);
export const getResourceById = (id, signal) => getData(`/resources/${id}`, undefined, signal);
export const getNearbyResources = (latitude, longitude, radius_km, signal) =>
  fetchAll("/resources/nearby", { latitude, longitude, radius_km }, signal);
