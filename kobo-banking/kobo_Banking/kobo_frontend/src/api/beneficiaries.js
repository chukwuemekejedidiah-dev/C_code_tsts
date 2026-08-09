import { api } from "./client";

export const listBeneficiaries = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return api.get(`/beneficiaries/${query ? `?${query}` : ""}`);
};
export const createBeneficiary = (payload) => api.post("/beneficiaries/", payload);
export const updateBeneficiary = (id, payload) => api.patch(`/beneficiaries/${id}/`, payload);
export const deleteBeneficiary = (id) => api.del(`/beneficiaries/${id}/delete/`);
