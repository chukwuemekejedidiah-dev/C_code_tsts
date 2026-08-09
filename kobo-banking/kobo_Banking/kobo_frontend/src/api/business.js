import { api } from "./client";

export const listBusinesses = () => api.get("/business/");
export const registerBusiness = (payload) => api.post("/business/", payload);
export const getBusiness = (businessId) => api.get(`/business/${businessId}/`);
export const getDashboard = (businessId) => api.get(`/business/${businessId}/dashboard/`);

export const listBusinessAccounts = (businessId) => api.get(`/business/${businessId}/accounts/`);
export const getBusinessAccount = (businessId, accountNumber) =>
  api.get(`/business/${businessId}/accounts/${accountNumber}/`);
export const getBusinessHistory = (businessId, accountNumber, params = {}) => {
  const query = new URLSearchParams(params).toString();
  return api.get(`/business/${businessId}/accounts/${accountNumber}/history/${query ? `?${query}` : ""}`);
};

export const businessDeposit = (businessId, accountNumber, amount, description) =>
  api.post(`/business/${businessId}/deposit/`, { account_number: accountNumber, amount, description });
export const businessWithdraw = (businessId, accountNumber, amount, description) =>
  api.post(`/business/${businessId}/withdraw/`, { account_number: accountNumber, amount, description });
export const businessTransfer = (businessId, sourceAccount, destinationAccount, amount, description) =>
  api.post(`/business/${businessId}/transfer/`, {
    source_account: sourceAccount, destination_account: destinationAccount, amount, description,
  });

export const listEmployees = (businessId, params = {}) => {
  const query = new URLSearchParams(params).toString();
  return api.get(`/business/${businessId}/employees/${query ? `?${query}` : ""}`);
};
export const createEmployee = (businessId, payload) => api.post(`/business/${businessId}/employees/`, payload);
export const updateEmployee = (businessId, employeeId, payload) =>
  api.patch(`/business/${businessId}/employees/${employeeId}/`, payload);
export const deleteEmployee = (businessId, employeeId) =>
  api.del(`/business/${businessId}/employees/${employeeId}/`);

export const listPayrollRuns = (businessId) => api.get(`/business/${businessId}/payroll/`);
export const createPayrollRun = (businessId, payload) => api.post(`/business/${businessId}/payroll/`, payload);
export const getPayrollRun = (businessId, runId) => api.get(`/business/${businessId}/payroll/${runId}/`);
export const processPayrollRun = (businessId, runId) => api.post(`/business/${businessId}/payroll/${runId}/process/`);

export const listTaxPensionRecords = (businessId) => api.get(`/business/${businessId}/tax-pension/`);
export const createTaxPensionRecord = (businessId, payload) =>
  api.post(`/business/${businessId}/tax-pension/`, payload);
export const remitTaxPensionRecord = (businessId, recordId) =>
  api.post(`/business/${businessId}/tax-pension/${recordId}/remit/`);

export const listContracts = (businessId) => api.get(`/business/${businessId}/contracts/`);
export const createContract = (businessId, payload) => api.post(`/business/${businessId}/contracts/`, payload);
export const updateContract = (businessId, contractId, payload) =>
  api.patch(`/business/${businessId}/contracts/${contractId}/`, payload);

export const listBusinessBeneficiaries = (businessId, params = {}) => {
  const query = new URLSearchParams(params).toString();
  return api.get(`/business/${businessId}/beneficiaries/${query ? `?${query}` : ""}`);
};
export const createBusinessBeneficiary = (businessId, payload) =>
  api.post(`/business/${businessId}/beneficiaries/`, payload);
export const updateBusinessBeneficiary = (businessId, beneficiaryId, payload) =>
  api.patch(`/business/${businessId}/beneficiaries/${beneficiaryId}/`, payload);
export const deleteBusinessBeneficiary = (businessId, beneficiaryId) =>
  api.del(`/business/${businessId}/beneficiaries/${beneficiaryId}/`);
