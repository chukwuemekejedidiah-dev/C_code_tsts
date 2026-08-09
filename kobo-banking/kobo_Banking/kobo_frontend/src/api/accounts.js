import { api } from "./client";

export const listAccounts = () => api.get("/accounts/");
export const getAccount = (accountNumber) => api.get(`/accounts/${accountNumber}/`);
