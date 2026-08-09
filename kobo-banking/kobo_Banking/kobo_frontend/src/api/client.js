// Thin fetch wrapper around the Kobo Django API.
// Handles: base URL, auth header injection, automatic access-token
// refresh on 401, and normalising errors into a consistent shape.

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

const TOKEN_KEY = "kobo_tokens"; // { access, refresh }

export function getTokens() {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setTokens(tokens) {
  if (!tokens) {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
}

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name  = "ApiError";
    this.status  = status;
    this.details = details;
  }
}

async function refreshAccessToken() {
  const tokens = getTokens();
  if (!tokens?.refresh) return null;

  try {
    const res = await fetch(`${BASE_URL}/auth/refresh/`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ refresh: tokens.refresh }),
    });
    if (!res.ok) { setTokens(null); return null; }
    const data = await res.json();
    const next = { access: data.access, refresh: data.refresh || tokens.refresh };
    setTokens(next);
    return next;
  } catch {
    setTokens(null);
    return null;
  }
}

/**
 * request("/accounts/")                       → GET
 * request("/transactions/deposit/", { method: "POST", body: {...} })
 * request(..., { skipAuth: true })            → no token attached (login, register)
 */
export async function request(
  path,
  { method = "GET", body, skipAuth = false, isRetry = false } = {}
) {
  const headers = { "Content-Type": "application/json" };

  if (!skipAuth) {
    const tokens = getTokens();
    if (tokens?.access) headers["Authorization"] = `Bearer ${tokens.access}`;
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Couldn't reach the server. Make sure the backend is running and try again.",
      0,
      null
    );
  }

  // Access token expired → refresh once, then retry the original request.
  if (res.status === 401 && !skipAuth && !isRetry) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return request(path, { method, body, skipAuth, isRetry: true });
    }
    // Refresh also failed — clear tokens so the app shows the login screen.
    setTokens(null);
    throw new ApiError("Your session has expired. Please sign in again.", 401, null);
  }

  // Parse the body (may be empty on 204 No Content).
  let data = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = null; }
  }

  if (!res.ok) {
    // The backend always returns { error: { message, status_code } } thanks
    // to apps/common/exception_handlers.py. Fall back gracefully if not.
    const raw = data?.error?.message;
    let message;

    if (typeof raw === "string") {
      message = raw;
    } else if (raw && typeof raw === "object") {
      // Should not happen after the backend fix, but handle defensively.
      message = flattenFieldErrors(raw);
    } else if (data && typeof data === "object" && !data.error) {
      // Pre-fix shape — field errors at the top level.
      message = flattenFieldErrors(data);
    } else {
      message = "Something went wrong. Please try again.";
    }

    throw new ApiError(message, res.status, data?.error ?? null);
  }

  return data;
}

// Turns DRF field-error objects like { amount: ["must be positive"] }
// into a single readable sentence for toasts / inline banners.
function flattenFieldErrors(errObj) {
  if (!errObj || typeof errObj !== "object") {
    return "Something went wrong. Please try again.";
  }
  const parts = [];
  for (const [field, msgs] of Object.entries(errObj)) {
    const msg = Array.isArray(msgs) ? msgs.join(" ") : String(msgs);
    if (field === "non_field_errors" || field === "detail") {
      parts.push(msg);
    } else {
      const label = field.length <= 4
        ? field.toUpperCase()
        : field.replace(/_/g, " ").replace(/^\w/, c => c.toUpperCase());
      parts.push(`${label}: ${msg}`);
    }
  }
  return parts.join("  ") || "Something went wrong. Please try again.";
}

export const api = {
  get:   (path)        => request(path),
  post:  (path, body, opts = {}) => request(path, { method: "POST",  body, ...opts }),
  patch: (path, body)  => request(path, { method: "PATCH",  body }),
  put:   (path, body)  => request(path, { method: "PUT",    body }),
  del:   (path)        => request(path, { method: "DELETE" }),
};
