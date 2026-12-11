import api from "./axiosClient.js";
import { getData } from "./paging.js";
export const getVerifications = (id, signal) => getData(`/hazards/${id}/verifications`, undefined, signal);
export const submitVerification = async (id, verification_type, comment = null) =>
  (await api.post(`/hazards/${id}/verifications`, { verification_type, comment })).data;
