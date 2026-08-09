import { api } from "./client";

export const listFintechs = () => api.get("/fintechs/");
export const listConsents = () => api.get("/consents/");
export const getConsent = (id) => api.get(`/consents/${id}/`);
export const grantConsent = (payload) => api.post("/consents/", payload);
export const revokeConsent = (id) => api.post(`/consents/${id}/revoke/`);
