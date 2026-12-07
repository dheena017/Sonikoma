import React from "react";

// --- Shell, Processing & Feedback Components ---
import PageNotFound from "@/shared/ui/feedback/PageNotFound";
import RouteLoadingFallback from "@/shared/ui/feedback/RouteLoadingFallback";
import WorkspaceShellRouter from "./WorkspaceShellRouter";
import {
  isGuestAccessibleRoute,
  isKnownRoute,
  normalizeRoutePath,
} from "./routeConfig";
import type { AppRouterProps } from "./AppRouter.types";
// --- Authentication & Landing Views (Direct Imports for Instant Rendering) ---
import LandingPage from "@/features/landing/pages/LandingPage";
import LoginPage from "@/features/auth/pages/LoginPage";
import RegisterPage from "@/features/auth/pages/RegisterPage";
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage";
import AuthSuccessPage from "@/features/auth/pages/AuthSuccessPage";

export default function AppRouter(props: AppRouterProps) {
  return (
    <div className="h-screen max-h-screen w-full flex flex-col overflow-hidden bg-[#07080c]">
      <AppRouterInner {...props} />
    </div>
  );
}

function AppRouterInner(props: AppRouterProps) {
  const {
    currentPath,
    navigateTo,
    isAuthenticated,
    authLoading,
    isInitializing,
    user,
    themeMode,
    toggleThemeMode,
    login,
    register,
    forgotPassword,
    checkAuth,
    setTargetUrl,
    addNotification,
    scrapeImages,
    isStartingBackend,
    startBackendError,
    startBackend,
    recheckBackend,
    backendStatus,
    backendLatency,
  } = props;

  const cleanPath = normalizeRoutePath(currentPath);

  const hasSavedToken = Boolean(
    typeof window !== "undefined" &&
      (localStorage.getItem("sonikoma_token") ||
        sessionStorage.getItem("sonikoma_token"))
  );

  const shouldRedirectLegacyLauncher = cleanPath === "/launcher";
  const isRootOrLandingRoute = cleanPath === "/" || cleanPath === "/index.html";
  const isLoginRoute = cleanPath === "/login";
  const isRegisterRoute = cleanPath === "/register";
  const isForgotPasswordRoute = cleanPath === "/forgot-password";
  const isOAuthCallbackRoute = cleanPath === "/auth-success";
  const isUnknownUnauthRoute =
    !isKnownRoute(cleanPath) &&
    !isAuthenticated &&
    !authLoading &&
    !isInitializing;
  const isWaitingForAuth = (authLoading || isInitializing) && hasSavedToken;

  const isDirectPublicScreen =
    shouldRedirectLegacyLauncher ||
    isRootOrLandingRoute ||
    isLoginRoute ||
    isRegisterRoute ||
    isForgotPasswordRoute ||
    isOAuthCallbackRoute ||
    isUnknownUnauthRoute ||
    isWaitingForAuth;

  const shouldRedirectUnauthenticated =
    !isDirectPublicScreen &&
    !isAuthenticated &&
    !authLoading &&
    !isInitializing &&
    !hasSavedToken &&
    !isGuestAccessibleRoute(cleanPath);

  // Side-effect redirects stay inside useEffect so hook execution order never varies
  React.useEffect(() => {
    if (shouldRedirectLegacyLauncher) {
      navigateTo(isAuthenticated ? "/dashboard" : "/");
      return;
    }
    if (shouldRedirectUnauthenticated) {
      navigateTo("/");
    }
  }, [
    shouldRedirectLegacyLauncher,
    shouldRedirectUnauthenticated,
    isAuthenticated,
    navigateTo,
  ]);

  if (shouldRedirectLegacyLauncher) {
    return <RouteLoadingFallback />;
  }

  // --- Guard: Website Landing Page ---
  if (isRootOrLandingRoute) {
    return (
      <LandingPage
        onGetStarted={() => navigateTo("/register")}
        onLogin={() => navigateTo("/login")}
        themeMode={themeMode}
        toggleThemeMode={toggleThemeMode}
      />
    );
  }

  // --- Guard: Authentication Screens ---
  if (isLoginRoute) {
    return (
      <LoginPage
        onLogin={login}
        onNavigateToRegister={() => navigateTo("/register")}
        onNavigateToForgotPassword={() => navigateTo("/forgot-password")}
        onNavigateHome={() => navigateTo("/")}
      />
    );
  }

  if (isRegisterRoute) {
    return (
      <RegisterPage
        onRegister={register}
        onNavigateToLogin={() => navigateTo("/login")}
        onNavigateHome={() => navigateTo("/")}
      />
    );
  }

  if (isForgotPasswordRoute) {
    return (
      <ForgotPasswordPage
        onForgotPassword={forgotPassword}
        onNavigateToLogin={() => navigateTo("/login")}
        onNavigateHome={() => navigateTo("/")}
      />
    );
  }

  // --- Guard: OAuth Callback Screen ---
  if (isOAuthCallbackRoute) {
    return <AuthSuccessPage navigateTo={navigateTo} checkAuth={checkAuth} />;
  }

  // --- Guard: Route Not Found (404) for Public / Unauthenticated Visitors ---
  if (isUnknownUnauthRoute) {
    return (
      <div className="flex-1 min-h-0 w-full flex items-center justify-center bg-[#07090e] p-4">
        <PageNotFound onNavigateHome={() => navigateTo("/")} />
      </div>
    );
  }

  // --- Guard: Wait for Auth Resolution or Pending Redirect ---
  if (isWaitingForAuth || shouldRedirectUnauthenticated) {
    return <RouteLoadingFallback />;
  }

  return <WorkspaceShellRouter {...props} cleanPath={cleanPath} />;
}
