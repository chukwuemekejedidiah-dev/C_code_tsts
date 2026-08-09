import { api } from "./client";

export const deposit = (accountNumber, amount, description) =>
  api.post("/transactions/deposit/", { account_number: accountNumber, amount, description });

export const withdraw = (accountNumber, amount, description) =>
  api.post("/transactions/withdraw/", { account_number: accountNumber, amount, description });

export const transfer = (sourceAccount, destinationAccount, amount, description, pin) =>
  api.post("/transactions/transfer/", {
    source_account: sourceAccount,
    destination_account: destinationAccount,
    amount,
    description,
    pin,
  });

export function getHistory(accountNumber, params = {}) {
  const query = new URLSearchParams(params).toString();
  return api.get(`/transactions/history/${accountNumber}/${query ? `?${query}` : ""}`);
}
