import api from "./axiosClient.js";

export const getProfile = () => api.get("/users/me");
export const saveProfile = full_name => api.put("/users/me", { full_name });
export const changePassword = (current_password, new_password) =>
  api.post("/users/me/password", { current_password, new_password });
