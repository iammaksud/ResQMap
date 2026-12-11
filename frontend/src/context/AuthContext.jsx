import { loginUser, logoutUser } from "../api/authApi.js";
import { saveProfile } from "../api/userApi.js";
import { createContext, useEffect, useState } from "react";
import { refresh, setSession } from "../api/axiosClient.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const update = event => setUser(event.detail);
    window.addEventListener("resqmap-session", update);
    refresh().catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; window.removeEventListener("resqmap-session", update); };
  }, []);
  async function signIn(email, password) {
    const { data } = await loginUser(email, password);
    setSession(data);
    return data.user;
  }
  async function signOut() {
    try { await logoutUser(); }
    catch (error) { if (error.response?.status !== 401) throw error; }
    setSession(null);
  }
  async function updateProfile(full_name) {
    const { data } = await saveProfile(full_name);
    setUser(data);
  }
  return <AuthContext.Provider value={{ user, loading, signIn, signOut, updateProfile,
    isAuthenticated: Boolean(user), isAdmin: user?.role === "admin" }}>{children}</AuthContext.Provider>;
}
