import { useState, useEffect, useCallback, useMemo } from "react";
import {
  updateProfile,
  updatePassword,
  getSessions,
  terminateSession,
  upgradePlan,
  saveCard,
  getApiKeys,
  createApiKey,
  deleteApiKey,
  updateMfa,
  redeemReward,
  deleteAccount,
  getInvoices,
  uploadAvatar,
  getCreatorAnalytics,
} from "@/features/auth/api/auth";
import {
  getProjects,
  deleteProject,
} from "@/features/platform/projects/api/projects";
import { getUserAvatarUrl } from "@/shared/utils/avatar";

export type ProfileTabId = "account" | "ai-models" | "security";

export interface ProfileUserFormState {
  fullName: string;
  email: string;
  avatarUrl: string;
  role: string;
  timezone: string;
  language: string;
}

export interface StudioDefaultsState {
  aspectRatio: "9:16" | "16:9" | "auto";
  resolution: "720p" | "1080p" | "4k";
  framerate: "24fps" | "30fps" | "60fps";
  audioFormat: "mp3" | "wav" | "aac" | "opus";
  narrationStyle: "concise" | "balanced" | "detailed";
}

export interface CreatorActivityItem {
  title: string;
  desc: string;
  time: string;
}

export interface CreatorAnalyticsSummary {
  videos_completed: number;
  total_duration_sec: number;
  activities: CreatorActivityItem[];
}

export interface UseProfileStateOptions {
  user?: any;
  projects?: any[];
  onLogout?: () => void;
  onRefreshUser?: () => void | Promise<void>;
  navigateTo?: (path: string) => void;
  addNotification?: (
    msg: string,
    type: "success" | "error" | "info" | "warning"
  ) => void;
  fetchWithInterceptor?: any;
  initialTab?: string;
}

const getInitialAspectRatio = (prefs: any): "9:16" | "16:9" | "auto" => {
  const fromPrefs = prefs?.aspectRatio;
  if (fromPrefs === "9:16" || fromPrefs === "16:9" || fromPrefs === "auto") {
    return fromPrefs;
  }
  try {
    const stored = localStorage.getItem("ai_comic_aspectRatio");
    if (stored === "9:16" || stored === "16:9" || stored === "auto") {
      return stored;
    }
  } catch {}
  return "16:9";
};

export function useProfileState({
  user,
  projects: initialProjects = [],
  onLogout,
  onRefreshUser,
  addNotification,
  fetchWithInterceptor,
  initialTab = "account",
}: UseProfileStateOptions) {
  const getInitialTab = (): ProfileTabId => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const tabParam = searchParams.get("tab")?.toLowerCase();
      if (tabParam === "ai-models" || tabParam === "models" || tabParam === "ai-core") {
        return "ai-models";
      }
      if (tabParam === "account" || tabParam === "security") {
        return tabParam;
      }
    } catch {}
    return initialTab === "security"
      ? "security"
      : initialTab === "ai-models"
      ? "ai-models"
      : "account";
  };

  const [activeTab, setActiveTab] = useState<ProfileTabId>(getInitialTab);

  const handleTabChange = useCallback((tab: ProfileTabId) => {
    setActiveTab(tab);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.toString());
    } catch {}
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const tabParam = searchParams.get("tab")?.toLowerCase();
      if (tabParam === "ai-models" || tabParam === "models" || tabParam === "ai-core") {
        setActiveTab("ai-models");
      } else if (tabParam === "account" || tabParam === "security") {
        setActiveTab(tabParam);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const buildProfileSnapshot = useCallback(
    (sourceUser: any): ProfileUserFormState => ({
      fullName: sourceUser?.full_name || sourceUser?.name || "",
      email: sourceUser?.email || "",
      avatarUrl: getUserAvatarUrl(sourceUser),
      role: sourceUser?.creator_role || "creator",
      timezone: sourceUser?.timezone || "UTC",
      language: sourceUser?.language || "en",
    }),
    []
  );

  const buildStudioDefaultsSnapshot = useCallback(
    (sourceUser: any): StudioDefaultsState => {
      const prefs = sourceUser?.preferences || {};
      const exp = prefs?.export || {};
      return {
        aspectRatio: getInitialAspectRatio(prefs),
        resolution:
          exp.resolution === "720p" ||
          exp.resolution === "1080p" ||
          exp.resolution === "4k"
            ? exp.resolution
            : "1080p",
        framerate:
          exp.framerate === "24fps" ||
          exp.framerate === "30fps" ||
          exp.framerate === "60fps"
            ? exp.framerate
            : "30fps",
        audioFormat:
          exp.audioFormat === "wav" ||
          exp.audioFormat === "aac" ||
          exp.audioFormat === "opus"
            ? exp.audioFormat
            : "mp3",
        narrationStyle:
          prefs.narrationStyle === "concise" ||
          prefs.narrationStyle === "detailed"
            ? prefs.narrationStyle
            : "balanced",
      };
    },
    []
  );

  // --- Real Account Identity State ---
  const [profileUser, setProfileUser] = useState<ProfileUserFormState>(() =>
    buildProfileSnapshot(user)
  );
  const [savedProfileBaseline, setSavedProfileBaseline] =
    useState<ProfileUserFormState>(() => buildProfileSnapshot(user));
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  // --- Studio Production Defaults State ---
  const [studioDefaults, setStudioDefaults] = useState<StudioDefaultsState>(
    () => buildStudioDefaultsSnapshot(user)
  );
  const [savedDefaultsBaseline, setSavedDefaultsBaseline] =
    useState<StudioDefaultsState>(() => buildStudioDefaultsSnapshot(user));
  const [savingDefaults, setSavingDefaults] = useState(false);
  const [defaultsSuccess, setDefaultsSuccess] = useState(false);

  // Legacy/aux fields kept compatible with backend calls
  const [connections, setConnections] = useState(
    user?.social_connections || { google: true, discord: false }
  );
  const [achievementPoints, setAchievementPoints] = useState<number>(
    user?.achievement_points ?? 0
  );
  const [unlockedRewards, setUnlockedRewards] = useState<string[]>(
    user?.unlocked_rewards || []
  );
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(
    user?.unlocked_achievements || []
  );
  const [portfolios, setPortfolios] = useState<
    { id: string; site: string; url: string }[]
  >(user?.portfolio_links || []);

  useEffect(() => {
    if (!user) return;
    const nextProfile = buildProfileSnapshot(user);
    setProfileUser(nextProfile);
    setSavedProfileBaseline(nextProfile);

    const nextDefaults = buildStudioDefaultsSnapshot(user);
    setStudioDefaults(nextDefaults);
    setSavedDefaultsBaseline(nextDefaults);

    if (typeof user.achievement_points === "number") {
      setAchievementPoints(user.achievement_points);
    }
    if (Array.isArray(user.unlocked_rewards)) {
      setUnlockedRewards(user.unlocked_rewards);
    }
    if (Array.isArray(user.unlocked_achievements)) {
      setUnlockedAchievements(user.unlocked_achievements);
    }
    if (Array.isArray(user.portfolio_links)) {
      setPortfolios(user.portfolio_links);
    }
    if (user.social_connections) {
      setConnections(user.social_connections);
    }
  }, [user, buildProfileSnapshot, buildStudioDefaultsSnapshot]);

  const isProfileDirty = useMemo(() => {
    return (
      profileUser.fullName.trim() !== savedProfileBaseline.fullName.trim() ||
      profileUser.role !== savedProfileBaseline.role ||
      profileUser.timezone !== savedProfileBaseline.timezone ||
      profileUser.language !== savedProfileBaseline.language
    );
  }, [profileUser, savedProfileBaseline]);

  const isDefaultsDirty = useMemo(() => {
    return (
      studioDefaults.aspectRatio !== savedDefaultsBaseline.aspectRatio ||
      studioDefaults.resolution !== savedDefaultsBaseline.resolution ||
      studioDefaults.framerate !== savedDefaultsBaseline.framerate ||
      studioDefaults.audioFormat !== savedDefaultsBaseline.audioFormat ||
      studioDefaults.narrationStyle !== savedDefaultsBaseline.narrationStyle
    );
  }, [studioDefaults, savedDefaultsBaseline]);

  const handleResetProfile = useCallback(() => {
    setProfileUser(savedProfileBaseline);
  }, [savedProfileBaseline]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileUser.fullName.trim()) {
      addNotification?.("Display name cannot be empty", "warning");
      return;
    }
    setSavingProfile(true);
    try {
      if (fetchWithInterceptor) {
        const payload = {
          full_name: profileUser.fullName.trim(),
          avatar_url: profileUser.avatarUrl,
          creator_role: profileUser.role,
          timezone: profileUser.timezone,
          language: profileUser.language,
        };
        const res = await updateProfile(fetchWithInterceptor, payload);
        if (res && (res.success || res.message)) {
          const synced = {
            ...profileUser,
            fullName: profileUser.fullName.trim(),
          };
          setProfileUser(synced);
          setSavedProfileBaseline(synced);
          setSaveSuccess(true);
          setTimeout(() => setSaveSuccess(false), 3000);
          addNotification?.("Profile updated successfully", "success");
          if (onRefreshUser) await onRefreshUser();
          return;
        }
      }
    } catch (err: any) {
      addNotification?.(err?.message || "Failed to update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveStudioDefaults = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSavingDefaults(true);
    try {
      try {
        localStorage.setItem("ai_comic_aspectRatio", studioDefaults.aspectRatio);
      } catch {}

      if (fetchWithInterceptor) {
        const res = await updateProfile(fetchWithInterceptor, {
          preferences: {
            aspectRatio: studioDefaults.aspectRatio,
            narrationStyle: studioDefaults.narrationStyle,
            export: {
              resolution: studioDefaults.resolution,
              framerate: studioDefaults.framerate,
              audioFormat: studioDefaults.audioFormat,
            },
          },
        });
        if (res && (res.success || res.message)) {
          setSavedDefaultsBaseline(studioDefaults);
          setDefaultsSuccess(true);
          setTimeout(() => setDefaultsSuccess(false), 3000);
          addNotification?.("Studio production defaults saved", "success");
          if (onRefreshUser) await onRefreshUser();
          return;
        }
      }
    } catch (err: any) {
      addNotification?.(
        err?.message || "Failed to save studio defaults",
        "error"
      );
    } finally {
      setSavingDefaults(false);
    }
  };

  const handleUploadAvatar = async (file: File) => {
    if (!file || !fetchWithInterceptor) return;
    if (!file.type.startsWith("image/")) {
      addNotification?.("Please select a valid image file", "warning");
      return;
    }
    setAvatarUploading(true);
    try {
      const res = await uploadAvatar(fetchWithInterceptor, file);
      if (res && res.success && res.avatar_url) {
        setProfileUser((prev) => ({ ...prev, avatarUrl: res.avatar_url! }));
        setSavedProfileBaseline((prev) => ({
          ...prev,
          avatarUrl: res.avatar_url!,
        }));
        addNotification?.("Profile photo updated", "success");
        if (onRefreshUser) await onRefreshUser();
      } else {
        addNotification?.("Failed to upload avatar image", "error");
      }
    } catch (err: any) {
      addNotification?.(err?.message || "Failed to upload avatar", "error");
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleRedeemReward = async (
    cost: number,
    type: string,
    value: string
  ): Promise<boolean> => {
    if (achievementPoints < cost) return false;
    try {
      if (fetchWithInterceptor) {
        const res = await redeemReward(fetchWithInterceptor, {
          points: cost,
          reward_type: type,
          reward_value: value,
        });
        if (res && res.success) {
          setAchievementPoints((prev) => prev - cost);
          setUnlockedRewards((prev) => [...prev, `${type}_${value}`]);
          if (onRefreshUser) await onRefreshUser();
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  };

  // --- Real Projects & Analytics Data ---
  const [projectsList, setProjectsList] = useState<any[]>(initialProjects);
  const [analytics, setAnalytics] = useState<CreatorAnalyticsSummary>({
    videos_completed: 0,
    total_duration_sec: 0,
    activities: [],
  });

  const fetchProjects = useCallback(async () => {
    if (!fetchWithInterceptor) return;
    try {
      const data = await getProjects(fetchWithInterceptor);
      if (Array.isArray(data)) {
        setProjectsList(data);
      } else if (data && Array.isArray((data as any).projects)) {
        setProjectsList((data as any).projects);
      }
    } catch {}
  }, [fetchWithInterceptor]);

  const fetchAnalytics = useCallback(async () => {
    if (!fetchWithInterceptor) return;
    try {
      const res = await getCreatorAnalytics(fetchWithInterceptor);
      if (res && res.success && res.analytics) {
        setAnalytics({
          videos_completed: res.analytics.videos_completed ?? 0,
          total_duration_sec: res.analytics.total_duration_sec ?? 0,
          activities: Array.isArray(res.analytics.activities)
            ? res.analytics.activities
            : [],
        });
      }
    } catch {}
  }, [fetchWithInterceptor]);

  useEffect(() => {
    fetchProjects();
    fetchAnalytics();
  }, [fetchProjects, fetchAnalytics]);

  const handleBatchDeleteProjects = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      if (fetchWithInterceptor) {
        await Promise.all(
          ids.map((id) => deleteProject(fetchWithInterceptor, id))
        );
        addNotification?.(
          `Successfully deleted ${ids.length} project(s)`,
          "success"
        );
        fetchProjects();
      }
    } catch {
      addNotification?.("Failed to delete selected projects", "error");
    }
  };

  // --- Billing/Aux State ---
  const [streakDays, setStreakDays] = useState<number>(user?.streak_days ?? 1);
  const [subscriptionTier, setSubscriptionTier] = useState<string>(
    user?.subscription_tier || "Free"
  );
  const [invoices, setInvoices] = useState<any[]>([]);
  const [cardInfo, setCardInfo] = useState({
    cardHolder: user?.full_name || "",
    cardNo: "",
    cardExpiry: "",
    cardCvv: "",
  });

  const fetchInvoicesList = useCallback(async () => {
    if (!fetchWithInterceptor) return;
    try {
      const res = await getInvoices(fetchWithInterceptor);
      if (res && res.success && Array.isArray(res.invoices)) {
        setInvoices(res.invoices);
      }
    } catch {}
  }, [fetchWithInterceptor]);

  useEffect(() => {
    fetchInvoicesList();
  }, [fetchInvoicesList]);

  useEffect(() => {
    if (user) {
      setStreakDays(user.streak_days ?? 1);
      setSubscriptionTier(user.subscription_tier || "Free");
    }
  }, [user]);

  const handleUpgradePlan = async () => {
    try {
      if (fetchWithInterceptor) {
        const res = await upgradePlan(fetchWithInterceptor);
        if (res && res.success) {
          setSubscriptionTier("Pro Creator");
          addNotification?.("Successfully upgraded plan!", "success");
          if (onRefreshUser) await onRefreshUser();
          return;
        }
      }
    } catch {
      addNotification?.("Failed to upgrade plan", "error");
    }
  };

  const handleUpdateCard = async (newCard: {
    cardHolder: string;
    cardNo: string;
    cardExpiry: string;
    cardCvv: string;
  }) => {
    try {
      if (fetchWithInterceptor) {
        await saveCard(fetchWithInterceptor, newCard);
      }
      setCardInfo(newCard);
      addNotification?.("Payment card details updated", "success");
    } catch {
      addNotification?.("Failed to save card info", "error");
    }
  };

  // --- Real Developer API Keys State ---
  const [apiTokens, setApiTokens] = useState<any[]>([]);
  const [newTokenName, setNewTokenName] = useState("");
  const [tokenToast, setTokenToast] = useState<string | null>(null);

  const fetchApiKeys = useCallback(async () => {
    if (!fetchWithInterceptor) return;
    try {
      const res = await getApiKeys(fetchWithInterceptor);
      if (res && res.success && Array.isArray(res.api_keys)) {
        setApiTokens(res.api_keys);
      }
    } catch {}
  }, [fetchWithInterceptor]);

  useEffect(() => {
    fetchApiKeys();
  }, [fetchApiKeys]);

  const handleGenerateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTokenName.trim()) return;
    try {
      if (fetchWithInterceptor) {
        const res = await createApiKey(fetchWithInterceptor, {
          name: newTokenName.trim(),
        });
        if (res && res.success && res.api_key) {
          const createdKey = res.api_key;
          setApiTokens((prev) => [...prev, createdKey]);
          setTokenToast(createdKey.raw_key || createdKey.key);
          setNewTokenName("");
          addNotification?.("Studio API key generated successfully", "success");
          return;
        }
      }
    } catch {
      addNotification?.("Failed to generate API Key", "error");
    }
  };

  const handleCopyToastKey = (key: string) => {
    navigator.clipboard.writeText(key);
    addNotification?.("Copied API Key to clipboard!", "success");
  };

  const handleDeleteToken = async (id: string) => {
    try {
      if (fetchWithInterceptor) {
        await deleteApiKey(fetchWithInterceptor, id);
      }
      setApiTokens((prev) => prev.filter((t) => t.id !== id));
      addNotification?.("API Key revoked", "info");
    } catch {
      addNotification?.("Failed to revoke API key", "error");
    }
  };

  // --- Real Security Tab Data ---
  const [passwordState, setPasswordState] = useState({
    current: "",
    new: "",
    confirm: "",
  });
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [is2faEnabled, setIs2faEnabled] = useState(
    user?.mfa_enabled === 1 || user?.mfa_enabled === true
  );

  useEffect(() => {
    setIs2faEnabled(user?.mfa_enabled === 1 || user?.mfa_enabled === true);
  }, [user?.mfa_enabled]);

  const detectCurrentSession = useCallback(() => {
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    const browser = ua.includes("Edg/")
      ? "Microsoft Edge"
      : ua.includes("Chrome/")
      ? "Google Chrome"
      : ua.includes("Firefox/")
      ? "Mozilla Firefox"
      : ua.includes("Safari/")
      ? "Apple Safari"
      : "Web Browser";
    const os = ua.includes("Windows")
      ? "Windows"
      : ua.includes("Mac")
      ? "macOS"
      : ua.includes("Linux")
      ? "Linux"
      : "Desktop";
    return {
      id: "current-session",
      session_id: "current-session",
      browser: `${browser} on ${os}`,
      ip: "127.0.0.1",
      location: user?.timezone || "Current Workspace",
      active: true,
    };
  }, [user?.timezone]);

  const fetchSessionsList = useCallback(async () => {
    if (!fetchWithInterceptor) return;
    try {
      const res = await getSessions(fetchWithInterceptor);
      if (res && res.success && Array.isArray(res.sessions)) {
        const mapped = res.sessions.map((s: any, idx: number) => ({
          id: String(s.session_id || s.id || `sess-${idx}`),
          session_id: String(s.session_id || s.id || `sess-${idx}`),
          browser: s.browser || "Web Browser",
          ip: s.ip || "127.0.0.1",
          location: s.location || user?.timezone || "Workspace",
          active: s.active === true || s.active === 1 || idx === 0,
        }));
        setSessions(mapped.length > 0 ? mapped : user ? [detectCurrentSession()] : []);
      } else if (user) {
        setSessions([detectCurrentSession()]);
      }
    } catch {
      if (user) {
        setSessions([detectCurrentSession()]);
      }
    }
  }, [fetchWithInterceptor, user, detectCurrentSession]);

  useEffect(() => {
    fetchSessionsList();
  }, [fetchSessionsList]);

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!passwordState.current) {
      setPasswordError("Please enter your current password");
      return;
    }
    if (passwordState.new.length < 8) {
      setPasswordError("New password must be at least 8 characters");
      return;
    }
    if (passwordState.new !== passwordState.confirm) {
      setPasswordError("New passwords do not match");
      return;
    }
    try {
      if (fetchWithInterceptor) {
        const res = await updatePassword(fetchWithInterceptor, {
          current_password: passwordState.current,
          new_password: passwordState.new,
        });
        if (res && (res.success || res.message)) {
          setPasswordSuccess(true);
          setPasswordState({ current: "", new: "", confirm: "" });
          setTimeout(() => setPasswordSuccess(false), 3000);
          addNotification?.("Password updated successfully!", "success");
          return;
        }
        setPasswordError(res?.detail || "Failed to update password");
      }
    } catch (err: any) {
      setPasswordError(err?.message || "Failed to update password");
      addNotification?.("Failed to update password", "error");
    }
  };

  const handleTerminateSession = async (id: string) => {
    if (id === "current-session") return;
    try {
      if (fetchWithInterceptor) {
        await terminateSession(fetchWithInterceptor, id);
      }
      setSessions((prev) =>
        prev.filter((s) => s.id !== id && s.session_id !== id)
      );
      addNotification?.("Session terminated", "info");
    } catch {
      addNotification?.("Failed to terminate session", "error");
    }
  };

  const handleToggleMfa = async (enabled: boolean): Promise<boolean> => {
    try {
      if (fetchWithInterceptor) {
        const res = await updateMfa(fetchWithInterceptor, enabled);
        if (res && res.success) {
          setIs2faEnabled(enabled);
          addNotification?.(
            `Two-Factor Authentication ${enabled ? "enabled" : "disabled"}`,
            "success"
          );
          return true;
        }
      }
      return false;
    } catch {
      addNotification?.("Failed to update 2FA status", "error");
      return false;
    }
  };

  const handleExportData = () => {
    const exportObject = {
      profile: profileUser,
      studioDefaults,
      projectsCount: projectsList.length,
      exportedAt: new Date().toISOString(),
    };
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(exportObject, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute(
      "download",
      `sonikoma_user_data_${Date.now()}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addNotification?.("Exported user data to JSON file", "success");
  };

  const handleDeleteAccountConfirm = async (skipConfirm = false) => {
    if (
      !skipConfirm &&
      !window.confirm(
        "Are you absolutely sure you want to delete your account? This action is permanent and irreversible."
      )
    ) {
      return;
    }
    try {
      if (fetchWithInterceptor) {
        await deleteAccount(fetchWithInterceptor);
      }
      addNotification?.("Account scheduled for deletion", "warning");
      if (onLogout) onLogout();
    } catch {
      addNotification?.("Failed to delete account", "error");
    }
  };

  return {
    activeTab,
    setActiveTab: handleTabChange,
    profileUser,
    setProfileUser,
    isProfileDirty,
    savingProfile,
    handleProfileSave,
    handleResetProfile,
    saveSuccess,
    avatarUploading,
    handleUploadAvatar,
    studioDefaults,
    setStudioDefaults,
    isDefaultsDirty,
    savingDefaults,
    defaultsSuccess,
    handleSaveStudioDefaults,
    analytics,
    connections,
    setConnections,
    achievementPoints,
    setAchievementPoints,
    unlockedRewards,
    setUnlockedRewards,
    unlockedAchievements,
    portfolios,
    setPortfolios,
    handleRedeemReward,
    projectsList,
    fetchProjects,
    handleBatchDeleteProjects,
    streakDays,
    subscriptionTier,
    invoices,
    cardInfo,
    handleUpgradePlan,
    handleUpdateCard,
    apiTokens,
    newTokenName,
    setNewTokenName,
    tokenToast,
    setTokenToast,
    handleGenerateToken,
    handleCopyToastKey,
    handleDeleteToken,
    passwordState,
    setPasswordState,
    handlePasswordSave,
    passwordSuccess,
    passwordError,
    sessions,
    handleTerminateSession,
    is2faEnabled,
    handleToggleMfa,
    handleExportData,
    handleDeleteAccountConfirm,
  };
}
