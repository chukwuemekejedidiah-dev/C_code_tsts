import { api } from "./client";

export const getMyProfile = () => api.get("/customers/me/");
export const updateMyProfile = (payload) => api.patch("/customers/update/", payload);
