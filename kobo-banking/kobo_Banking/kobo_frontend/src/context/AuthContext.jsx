import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { getTokens, setTokens as persistTokens, ApiError } from "../api/client";
import * as authApi from "../api/auth";
import * as customersApi from "../api/customers";
import * as accountsApi from "../api/accounts";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);           // /users/me/
  const [customer, setCustomer] = useState(null);    // /customers/me/
  const [accounts, setAccounts] = useState([]);      // personal Kobo accounts
  const [bootstrapping, setBootstrapping] = useState(true);

  const refreshAccounts = useCallback(async () => {
    try {
      const data = await accountsApi.listAccounts();
      setAccounts(data.results || []);
    } catch {
      // Non-fatal - dashboard shows an empty state instead.
    }
  }, []);

  const refreshCustomer = useCallback(async () => {
    const data = await customersApi.getMyProfile();
    setCustomer(data);
    return data;
  }, []);

  // ADMIN (back-office) users have no Customer profile or personal
  // accounts - those endpoints are CUSTOMER-only, so skip them entirely
  // for admins instead of letting them 404/500 the whole session load.
  const loadProfileForUser = useCallback(async (me) => {
    if (me.role === "ADMIN") {
      return null;
    }
    const profile = await customersApi.getMyProfile();
    await refreshAccounts();
    return profile;
  }, [refreshAccounts]);

  const loadSession = useCallback(async () => {
    const tokens = getTokens();
    if (!tokens?.access) {
      setBootstrapping(false);
      return;
    }
    try {
      const me = await authApi.getCurrentUser();
      const profile = await loadProfileForUser(me);
      setUser(me);
      setCustomer(profile);
    } catch (err) {
      // Token invalid/expired beyond refresh - clear session quietly.
      persistTokens(null);
      setUser(null);
      setCustomer(null);
    } finally {
      setBootstrapping(false);
    }
  }, [loadProfileForUser]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = useCallback(async (email, password) => {
    const data = await authApi.login(email, password);
    const me = await authApi.getCurrentUser();
    const profile = await loadProfileForUser(me);
    setUser(me);
    setCustomer(profile);
    return { user: me, customer: profile };
  }, [loadProfileForUser]);

  const register = useCallback(async (payload) => {
    const data = await authApi.registerCustomer(payload);
    const [me, profile] = await Promise.all([authApi.getCurrentUser(), customersApi.getMyProfile()]);
    setUser(me);
    setCustomer(profile);
    await refreshAccounts();
    return { user: me, customer: profile };
  }, [refreshAccounts]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setCustomer(null);
      setAccounts([]);
    }
  }, []);

  const value = {
    user,
    customer,
    accounts,
    isAuthenticated: !!user,
    isAdmin: user?.role === "ADMIN",
    bootstrapping,
    login,
    register,
    logout,
    refreshAccounts,
    refreshCustomer,
    setCustomer,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { ApiError };
