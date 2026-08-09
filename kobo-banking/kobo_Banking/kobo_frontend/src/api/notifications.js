import { api } from "./client";

export const listNotifications = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return api.get(`/notifications/${query ? `?${query}` : ""}`);
};
export const markAsRead = (id) => api.post(`/notifications/${id}/read/`);
