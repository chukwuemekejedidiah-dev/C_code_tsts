import { api, setTokens, getTokens } from "./client";

export async function registerCustomer(payload) {
  const data = await api.post("/auth/register/customer/", payload, { skipAuth: true });
  setTokens(data.tokens);
  return data;
}

export async function login(email, password) {
  const data = await api.post("/auth/login/", { email, password }, { skipAuth: true });
  setTokens(data.tokens);
  return data;
}

export async function logout() {
  const tokens = getTokens();
  try {
    if (tokens?.refresh) {
      await api.post("/auth/logout/", { refresh: tokens.refresh });
    }
  } finally {
    setTokens(null);
  }
}

export function changePassword(oldPassword, newPassword, confirmPassword) {
  return api.post("/auth/change-password/", {
    old_password: oldPassword,
    new_password: newPassword,
    confirm_password: confirmPassword,
  });
}

export function getCurrentUser() {
  return api.get("/users/me/");
}

export function requestPasswordReset(email) {
  return api.post("/auth/password-reset/", { email }, { skipAuth: true });
}

export function confirmPasswordReset(uid, token, newPassword, confirmPassword) {
  return api.post("/auth/password-reset/confirm/", {
    uid, token, new_password: newPassword, confirm_password: confirmPassword,
  }, { skipAuth: true });
}

export function setTransactionPin(pin, confirmPin) {
  return api.post("/auth/pin/set/", { pin, confirm_pin: confirmPin });
}

export function changeTransactionPin(oldPin, newPin, confirmPin) {
  return api.post("/auth/pin/change/", { old_pin: oldPin, new_pin: newPin, confirm_pin: confirmPin });
}

export function listSessions() {
  return api.get("/auth/sessions/");
}

export function revokeSession(sessionId) {
  return api.post(`/auth/sessions/${sessionId}/revoke/`, {});
}
