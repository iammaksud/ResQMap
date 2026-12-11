import api, { message } from "./axiosClient.js";
import { fetchAll, getData } from "./paging.js";
export const getUsers = (signal, params) => fetchAll("/admin/users/paginated", params, signal);
export const getUserPage = (params, signal) => getData("/admin/users/paginated", params, signal);
export const getUserById = (id, signal) => getData(`/admin/users/${id}`, undefined, signal);
export async function changeUserStatus(id, account_status) {
  try {
    const { data } = await api.patch(`/admin/users/${id}/status`, { account_status });
    return { user: data };
  } catch (error) { return { error: message(error) }; }
}
export async function changeUserRole(id, role) {
  try {
    const { data } = await api.patch(`/admin/users/${id}/role`, { role });
    return { user: data };
  } catch (error) { return { error: message(error) }; }
}
