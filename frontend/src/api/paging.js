import api from "./axiosClient.js";
import { readPages } from "./contracts.js";

export function fetchAll(path, params = {}, signal) {
  return readPages(async (query, abortSignal) => (await api.get(path, { params: query, signal: abortSignal })).data, params, signal);
}
export async function getData(path, params, signal) {
  return (await api.get(path, { params, signal })).data;
}
