import { sessionApi } from "./axiosClient.js";

export const registerUser = ({ full_name, email, password }) =>
  sessionApi.post("/auth/register", { full_name, email, password });

export const loginUser = (email, password) => sessionApi.post("/auth/login", { email, password });

export const logoutUser = () => sessionApi.post("/auth/logout");
