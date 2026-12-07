import { useCallback, useEffect, useMemo } from "react";
import { createFetchWithInterceptor } from "@/shared/api/client/fetchWithInterceptor";
import * as api from "@/shared/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useNotifications } from "@/features/platform/notifications/hooks/useNotifications";
type AuthState = ReturnType<typeof useAuth>;
type NotificationState = ReturnType<typeof useNotifications>;

export function useApplicationAuth(auth: AuthState, notifs: NotificationState) {
  const {
    setUser,
    setIsAuthenticated,
    setAuthLoading,
    setIsInitializing,
    handleLogout,
  } = auth;

  const fetchWithInterceptor = useMemo(
    () =>
      createFetchWithInterceptor({
        addNotification: notifs.addNotification,
        setErrorPopup: notifs.setErrorModalDetail,
        onUnauthorized: handleLogout,
      }),
    [notifs.addNotification, notifs.setErrorModalDetail, handleLogout]
  );

  const checkAuth = useCallback(async () => {
    try {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const urlToken = params.get("token");
        if (urlToken) {
          localStorage.setItem("sonikoma_token", urlToken);
          window.history.replaceState({}, "", window.location.pathname);
        }
      }

      const hasToken = Boolean(
        typeof window !== "undefined" &&
          (localStorage.getItem("sonikoma_token") ||
            sessionStorage.getItem("sonikoma_token"))
      );

      if (!hasToken) {
        setUser(null);
        setIsAuthenticated(false);
        return;
      }

      const res = await api.getCurrentUser(fetchWithInterceptor);
      const user =
        (res as any)?.user ||
        (res as any)?.data?.user ||
        (res as any)?.data ||
        res;
      if (user && (user.email || user.user_id || user.id)) {
        setUser(user);
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch {
      const hasLocalToken = Boolean(
        typeof window !== "undefined" &&
          (localStorage.getItem("sonikoma_token") ||
            sessionStorage.getItem("sonikoma_token"))
      );
      if (!hasLocalToken) {
        setUser(null);
        setIsAuthenticated(false);
      }
    } finally {
      setAuthLoading(false);
      setIsInitializing(false);
    }
  }, [
    setUser,
    setIsAuthenticated,
    setAuthLoading,
    setIsInitializing,
    fetchWithInterceptor,
  ]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = useCallback(
    async (credentials: any) => {
      auth.setAuthLoading(true);
      try {
        const res = await api.login(fetchWithInterceptor, credentials);
        const token =
          (res as any)?.access_token ||
          (res as any)?.token ||
          (res as any)?.data?.access_token ||
          (res as any)?.data?.token;
        const user =
          (res as any)?.user || (res as any)?.data?.user || (res as any)?.data;
        if (token) {
          auth.handleLoginSuccess(token, user);
          notifs.addNotification("Successfully logged in!", "success");
          return res;
        }
        throw new Error(
          (res as any)?.message ||
            (res as any)?.detail ||
            "Invalid email or password. Please try again."
        );
      } catch (err: any) {
        notifs.addNotification(err?.message || "Login failed", "error");
        throw err;
      } finally {
        auth.setAuthLoading(false);
      }
    },
    [auth, notifs, fetchWithInterceptor]
  );

  const register = useCallback(
    async (data: any) => {
      auth.setAuthLoading(true);
      try {
        const res = await api.register(fetchWithInterceptor, data);
        const token =
          (res as any)?.access_token ||
          (res as any)?.token ||
          (res as any)?.data?.access_token ||
          (res as any)?.data?.token;
        const user =
          (res as any)?.user || (res as any)?.data?.user || (res as any)?.data;
        if (token) {
          auth.handleLoginSuccess(token, user);
          notifs.addNotification("Account created successfully!", "success");
          return res;
        }
        throw new Error(
          (res as any)?.message ||
            (res as any)?.detail ||
            "Registration failed. Please try again."
        );
      } catch (err: any) {
        notifs.addNotification(err?.message || "Registration failed", "error");
        throw err;
      } finally {
        auth.setAuthLoading(false);
      }
    },
    [auth, notifs, fetchWithInterceptor]
  );

  const logout = useCallback(async () => {
    auth.handleLogout();
    notifs.addNotification("Logged out", "info");
  }, [auth, notifs]);

  const forgotPassword = useCallback(
    async (email: string) => {
      try {
        const res = await api.forgotPassword(fetchWithInterceptor, email);
        notifs.addNotification("Password reset email sent", "info");
        return res;
      } catch (err: any) {
        notifs.addNotification(
          err?.message || "Password reset failed",
          "error"
        );
        throw err;
      }
    },
    [notifs, fetchWithInterceptor]
  );

  return {
    fetchWithInterceptor,
    checkAuth,
    login,
    register,
    logout,
    forgotPassword,
  };
}
