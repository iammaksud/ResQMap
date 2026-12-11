import { normalizeDates } from "./contracts.js";
import axios from "axios";

const options = {
  timeout: 30000,
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  headers: { "X-ResQMap-Client": "web" },
};
export const sessionApi = axios.create(options);
const api = axios.create(options);
let accessToken = "";
let pendingRefresh;
export function setSession(result) {
  accessToken = result?.access_token || "";
  window.dispatchEvent(new CustomEvent("resqmap-session", { detail: result?.user || null }));
}
export function refresh() {
  const rotate = async () => {
    try {
      const { data } = await sessionApi.post("/auth/refresh");
      setSession(data);
      return data;
    } catch (error) {
      if ([401, 403].includes(error.response?.status)) setSession(null);
      throw error;
    }
  };
  if (!pendingRefresh) {
    const operation = navigator.locks ? navigator.locks.request("resqmap-refresh", rotate) : rotate();
    pendingRefresh = operation.finally(() => { pendingRefresh = null; });
  }
  return pendingRefresh;
}
api.interceptors.request.use(config => {
  if (accessToken) config.headers.Authorization = "Bearer " + accessToken;
  return config;
});
function normalizedResponse(response) { response.data = normalizeDates(response.data); return response; }
sessionApi.interceptors.response.use(normalizedResponse);
api.interceptors.response.use(normalizedResponse, async error => {
  const request = error.config;
  if (error.response?.status === 403 && error.response?.data?.detail === "Account suspended") setSession(null);
  if (error.response?.status !== 401 || !request || request.retried || request.signal?.aborted) throw error;
  request.retried = true;
  await refresh();
  return api(request);
});
export function message(error) {
  const detail = error.response?.data?.detail;
  if (Array.isArray(detail)) return detail.map(item => item.msg).join(". ");
  if (typeof detail === "string") return detail;
  if (typeof error.response?.data?.message === "string") return error.response.data.message;
  if (!error.response && error.message && error.name === "Error") return error.message;
  return error.response ? `Request failed (${error.response.status}). Please try again.` : "Unable to reach ResQMap. Please try again.";
}
export default api;
