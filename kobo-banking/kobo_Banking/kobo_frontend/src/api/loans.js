import { api } from "./client";

export const listProducts = () => api.get("/loans/products/");

export const calculate = (loan_type, amount, tenor_months) =>
  api.post("/loans/calculate/", { loan_type, amount, tenor_months });

export const checkEligibility = (loan_type, amount, tenor_months) =>
  api.post("/loans/eligibility/", { loan_type, amount, tenor_months });

export const apply = (payload) => api.post("/loans/", payload);

export const listLoans = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return api.get(`/loans/${query ? `?${query}` : ""}`);
};

export const getCurrentLoan = () => api.get("/loans/current/");

export const getLoan = (loanId) => api.get(`/loans/${loanId}/`);

export const cancelLoan = (loanId) => api.post(`/loans/${loanId}/cancel/`, {});

export const getSchedule = (loanId) => api.get(`/loans/${loanId}/schedule/`);

export const getRepayments = (loanId) => api.get(`/loans/${loanId}/repayments/`);

export const repay = (loanId, account_id, amount) =>
  api.post(`/loans/${loanId}/repay/`, { account_id, amount });

// --------------------------------------------------------------------------
// Admin / back-office (ADMIN role only)
// --------------------------------------------------------------------------

export const adminListLoans = (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return api.get(`/loans/admin/${query ? `?${query}` : ""}`);
};

export const adminGetLoan = (loanId) => api.get(`/loans/admin/${loanId}/`);

export const adminApproveLoan = (loanId, approved_amount, note = "") =>
  api.post(`/loans/admin/${loanId}/approve/`, { approved_amount, note });

export const adminRejectLoan = (loanId, reason) =>
  api.post(`/loans/admin/${loanId}/reject/`, { reason });

export const adminDisburseLoan = (loanId) =>
  api.post(`/loans/admin/${loanId}/disburse/`, {});
