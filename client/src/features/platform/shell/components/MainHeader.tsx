import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Film,
  PanelLeft,
  PanelLeftClose,
  Bell,
  BellOff,
  X,
  Search,
  Activity,
  ChevronDown,
  Loader2,
  Sparkles,
  HelpCircle,
  FileText,
  Cloud,
  Zap,
  Cpu,
  FolderOpen,
  FolderSync,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { GeneratedPanel } from "@/shared/types";
import NotificationDropdown from "@/features/platform/notifications/components/NotificationDropdown";
import { Notification } from "@/features/platform/notifications";
import {
  getUserAvatarUrl,
  getUserDisplayName,
  DEFAULT_USER_AVATAR_DATA_URI,
} from "@/shared/utils/avatar";
import { getProjects } from "@/features/platform/projects/api/projects";
import { AIModelSelector } from "@/features/intelligence/core";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import { SonikomaLogo } from "@/shared/ui/branding";
import GlobalSearchBar from "./GlobalSearchBar";

interface HeaderProps {
  isProcessing: boolean;
  panels: GeneratedPanel[];
  totalCalculatedDuration: number;
  currentPath: string;
  editingImageIdx: number | null;
  lastEditorPath: string;
  isBatchCropping: boolean;
  isCleaningBubbles: boolean;
  cleanProgress?: { current: number; total: number } | null;
  batchProgress?: { current: number; total: number } | null;
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  backendStatus?: "online" | "offline" | "checking";
  selectedModel?: string;
  setSelectedModel?: (model: string) => void;
  volume?: number;
  setVolume?: (vol: number) => void;
  isMuted?: boolean;
  setIsMuted?: (muted: boolean) => void;
  user?: any;
  notifications: Notification[];
  markNotificationAsRead: (id: number) => void;
  markAllNotificationsAsRead: () => void;
  deleteNotification: (id: number) => void;
  clearAllNotifications: () => void;
  projectId?: string | null;
  saveStatus?: string;
  isDirty?: boolean;
  onSave?: () => void;
  navigateTo?: (path: string) => void;
  notificationsMuted?: boolean;
  setNotificationsMuted?: (muted: boolean) => void;
  fetchWithInterceptor?: any;
  addNotification?: (message: string, type?: string) => void;
}

/** Format seconds into a readable "Xm Ys" string */
function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.round(totalSeconds % 60);
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}m`;
  return `${mins}m ${secs}s`;
}

const HeaderInner = ({
  isProcessing,
  panels,
  totalCalculatedDuration,
  currentPath,
  editingImageIdx,
  lastEditorPath,
  isBatchCropping,
  isCleaningBubbles,
  cleanProgress,
  batchProgress,
  onToggleSidebar,
  isSidebarOpen = false,
  selectedModel = "",
  setSelectedModel,
  volume = 0.8,
  setVolume,
  isMuted = false,
  setIsMuted,
  user,
  notifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
  projectId = null,
  saveStatus = "idle",
  isDirty = false,
  onSave,
  navigateTo: routerNavigateTo,
  notificationsMuted = false,
  setNotificationsMuted,
  fetchWithInterceptor,
  addNotification,
}: HeaderProps) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const {
    activeProjectId,
    activeProjectData,
    projectState,
    missingProjectInfo,
    setDrawerOpen,
    clearActiveProject,
  } = useProjectStore();

  const notificationsRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Search & Navigation Palette states
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // Keyboard shortcut for Command Palette focus (Ctrl/Cmd + K or /)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setShowSearchDropdown(true);
      } else if (
        (event.ctrlKey || event.metaKey) &&
        event.key === "s" &&
        !event.shiftKey &&
        !event.altKey
      ) {
        // Ctrl+S / Cmd+S: save the project
        event.preventDefault();
        if (onSave && saveStatus !== "saving") {
          onSave();
        }
      } else if (
        event.key === "/" &&
        document.activeElement !== searchInputRef.current
      ) {
        if (
          document.activeElement?.tagName !== "INPUT" &&
          document.activeElement?.tagName !== "TEXTAREA"
        ) {
          event.preventDefault();
          searchInputRef.current?.focus();
          setShowSearchDropdown(true);
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Click outside listener for all custom dropdowns
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(target)
      ) {
        setShowNotifications(false);
      }
      if (statsRef.current && !statsRef.current.contains(target)) {
        setShowStats(false);
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setShowSearchDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navigateTo = async (path: string) => {
    if (routerNavigateTo) {
      routerNavigateTo(path);
    } else if ((window as any).navigateTo) {
      (window as any).navigateTo(path);
    } else {
      if (isDirty) {
        const confirm = (window as any).confirmAsync || window.confirm;
        const confirmed = await confirm(
          "You have unsaved changes. Are you sure you want to navigate away? Your changes will be lost."
        );
        if (!confirmed) {
          return;
        }
      }
      window.history.pushState({}, "", path);
      window.dispatchEvent(new Event("popstate"));
    }
  };

  // Metrics details calculations
  const totalWithSpeech = panels.filter(
    (p) => p.speech_text && p.speech_text.trim()
  ).length;
  const totalWithAudio = panels.filter((p) => p.audio_url).length;
  const progressPercent =
    panels.length > 0
      ? Math.round(
          ((totalWithSpeech + totalWithAudio) / (panels.length * 2)) * 100
        )
      : 0;

  // Dynamically computed quality scores — derived from real panel properties
  const audienceRetentionPct =
    panels.length === 0
      ? 0
      : Math.min(
          100,
          Math.round(40 + progressPercent * 0.55 + (totalWithAudio > 0 ? 5 : 0))
        );
  const audienceRetentionLabel =
    audienceRetentionPct >= 75
      ? "High"
      : audienceRetentionPct >= 50
      ? "Medium"
      : audienceRetentionPct > 0
      ? "Low"
      : "—";

  const avgWordsPerPanel =
    totalWithSpeech > 0
      ? panels.reduce((sum, p) => {
          const words = p.speech_text
            ? p.speech_text.trim().split(/\s+/).length
            : 0;
          return sum + words;
        }, 0) / totalWithSpeech
      : 0;
  const ctrScore =
    panels.length === 0
      ? 0
      : Math.min(
          10,
          parseFloat(
            (
              3 +
              Math.min(avgWordsPerPanel / 8, 1) * 5 +
              (progressPercent / 100) * 2
            ).toFixed(1)
          )
        );

  const lastPanel = panels.length > 0 ? panels[panels.length - 1] : null;
  const cliffhangerScore = (() => {
    if (!lastPanel) return "—";
    const hasText =
      lastPanel.speech_text && lastPanel.speech_text.trim().length > 10;
    const hasSfx = lastPanel.sfx && lastPanel.sfx.trim().length > 0;
    const dynamicMotion = [
      "zoom_in",
      "zoom_out",
      "pan_left",
      "pan_right",
    ].includes(lastPanel.motion_type);
    const score =
      (hasText ? 1 : 0) + (hasSfx ? 1 : 0) + (dynamicMotion ? 1 : 0);
    if (score === 3) return "Strong";
    if (score === 2) return "Moderate";
    if (score === 1) return "Weak";
    return panels.length > 0 ? "Weak" : "—";
  })();
  const cliffhangerColor =
    cliffhangerScore === "Strong"
      ? "text-emerald-400"
      : cliffhangerScore === "Moderate"
      ? "text-amber-400"
      : cliffhangerScore === "—"
      ? "text-neutral-500"
      : "text-rose-400";

  // Real Live Search Data
  const [allProjects, setAllProjects] = useState<any[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (
      fetchWithInterceptor &&
      searchQuery.trim().length > 0 &&
      allProjects.length === 0
    ) {
      setIsLoadingProjects(true);
      getProjects(fetchWithInterceptor)
        .then((res: any) => {
          if (isMounted && res?.data) {
            setAllProjects(Array.isArray(res.data) ? res.data : []);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (isMounted) setIsLoadingProjects(false);
        });
    }
    return () => {
      isMounted = false;
    };
  }, [fetchWithInterceptor, searchQuery, allProjects.length]);

  const q = searchQuery.trim().toLowerCase();

  const matchedProjects = q
    ? allProjects
        .filter((p) => {
          const title = (p.title || p.name || "").toLowerCase();
          const genre = (p.genre || "").toLowerCase();
          const synopsis = (p.synopsis || p.description || "").toLowerCase();
          const author = (p.author || "").toLowerCase();
          return (
            title.includes(q) ||
            genre.includes(q) ||
            synopsis.includes(q) ||
            author.includes(q)
          );
        })
        .slice(0, 5)
    : [];

  const matchedPanels = q
    ? panels
        .filter((panel, idx) => {
          const idxStr = String(idx + 1);
          const idStr = String(panel.id || "");
          const speech = (panel.speech_text || "").toLowerCase();
          const narrative = (panel.narrative || "").toLowerCase();
          const sfx = (panel.sfx || "").toLowerCase();
          return (
            idxStr === q ||
            idStr.includes(q) ||
            speech.includes(q) ||
            narrative.includes(q) ||
            sfx.includes(q)
          );
        })
        .slice(0, 5)
    : [];

  const hasAnyResults = matchedProjects.length > 0 || matchedPanels.length > 0;

  return (
    <header
      id="header_pane"
      className="w-full h-14 shrink-0 bg-[#121212] z-30 pl-2.5 pr-3 sm:pr-4 flex items-center justify-between gap-2 sm:gap-4 select-none"
    >
      {/* Left side: Sidebar toggle + Brand */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 h-full">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={isSidebarOpen ? "Hide navigation sidebar" : "Show navigation sidebar"}
          aria-expanded={isSidebarOpen}
          title={isSidebarOpen ? "Hide sidebar (Ctrl+B)" : "Show sidebar (Ctrl+B)"}
          className={`h-9 w-9 flex items-center justify-center rounded-xl border transition-all shadow-sm cursor-pointer active:scale-95 shrink-0 ${
            isSidebarOpen
              ? "bg-[#3B82F6]/15 border-[#3B82F6]/40 text-[#60A5FA] hover:bg-[#3B82F6]/25"
              : "bg-[#141414] hover:bg-[#2A2A2A] border-[#2F2F2F] hover:border-neutral-500 text-neutral-200 hover:text-white"
          }`}
        >
          {isSidebarOpen ? (
            <PanelLeftClose className="h-4 w-4" />
          ) : (
            <PanelLeft className="h-4 w-4" />
          )}
        </button>

        <SonikomaLogo size="sm" onClick={() => navigateTo("/dashboard")} />
      </div>

      {/* Center Side: Global Search Trigger */}
      <GlobalSearchBar className="lg:flex-1 lg:max-w-xs xl:max-w-sm lg:mx-4" />

      {/* Right side: Volume, Notifications, Stats, Profile */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0 shrink-0 ml-auto">
        {/* 🤖 Global AI Model Selector */}
        <AIModelSelector compact className="flex" />

        {/* 🧼 Speech Bubble Cleaning Processing Pill */}
        {isCleaningBubbles && (
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2A2A2A] border border-[#3B82F6]/50 text-[10px] font-bold font-sans text-[#60A5FA] animate-pulse select-none">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#3B82F6] shrink-0" />
            <span>
              {cleanProgress
                ? `Cleaning Bubbles (${cleanProgress.current}/${cleanProgress.total})`
                : "Cleaning Bubbles..."}
            </span>
          </div>
        )}

        {/* ✂️ Auto-Cropping Panels Processing Pill */}
        {isBatchCropping && (
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-950/80 border border-amber-500/50 text-[10px] font-bold font-sans text-amber-300 animate-pulse select-none">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400 shrink-0" />
            <span>
              {batchProgress
                ? `Cropping Panels (${batchProgress.current}/${batchProgress.total})`
                : "Cropping Panels..."}
            </span>
          </div>
        )}

        {/* Notifications Bell */}
        <div className="relative" ref={notificationsRef}>
          <Tooltip text="Notifications" placement="bottom">
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowStats(false);
              }}
              className={`h-9 w-9 flex items-center justify-center rounded-xl bg-[#141414] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-500 text-white transition-all shadow-sm cursor-pointer active:scale-95 shrink-0 relative ${
                showNotifications
                  ? "border-blue-500 bg-[#2A2A2A]"
                  : ""
              }`}
              aria-label="Notifications"
            >
              {notificationsMuted ? (
                <BellOff className="h-4 w-4 text-rose-400" />
              ) : (
                <Bell className="h-4 w-4" />
              )}
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-[#3B82F6] text-[10px] font-bold text-white ring-2 ring-[#121212] tabular-nums">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
          </Tooltip>

          {showNotifications && (
            <NotificationDropdown
              notifications={notifications}
              onClose={() => setShowNotifications(false)}
              onMarkAsRead={markNotificationAsRead}
              onMarkAllAsRead={markAllNotificationsAsRead}
              onDelete={deleteNotification}
              onClearAll={clearAllNotifications}
              onNavigateToAll={() => {
                setShowNotifications(false);
                navigateTo("/notifications");
              }}
              notificationsMuted={notificationsMuted}
              onToggleMute={() =>
                setNotificationsMuted &&
                setNotificationsMuted(!notificationsMuted)
              }
            />
          )}
        </div>

        {/* Active Project Selector Button */}
        <div className="relative">
          <Tooltip
            text={
              projectState === "missing"
                ? `Project Unavailable: ${
                    missingProjectInfo?.missingId || activeProjectId
                  }`
                : projectState === "loading"
                ? "Loading project workspace..."
                : projectState === "active"
                ? `Active Project: ${
                    activeProjectData?.project?.title || "Active"
                  }`
                : "Select Active Project"
            }
            placement="bottom"
          >
            <button
              onClick={() => setDrawerOpen(true)}
              className={`h-9 flex items-center gap-2 px-2.5 lg:px-3 rounded-xl border transition-all shadow-sm cursor-pointer active:scale-95 shrink-0 relative group ${
                projectState === "active"
                  ? "bg-[#3B82F6]/10 border-[#3B82F6]/35 text-white hover:bg-[#3B82F6]/20"
                  : projectState === "missing"
                  ? "text-rose-400 border-rose-500/40 bg-rose-500/10"
                  : "bg-[#141414] border-[#2F2F2F] hover:bg-[#2A2A2A] hover:border-neutral-500 text-neutral-300 hover:text-white"
              }`}
              aria-label="Select Project"
            >
              {projectState === "missing" ? (
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
              ) : projectState === "loading" ? (
                <Loader2 className="h-4 w-4 text-[#60A5FA] animate-spin shrink-0" />
              ) : (
                <FolderSync
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    projectState === "active"
                      ? "text-[#60A5FA]"
                      : "text-neutral-300 group-hover:text-white"
                  }`}
                />
              )}

              <span className="hidden lg:inline max-w-[120px] truncate text-xs font-semibold">
                {projectState === "missing"
                  ? "Missing Project"
                  : projectState === "loading"
                  ? "Loading..."
                  : projectState === "active"
                  ? activeProjectData?.project?.title || "Active Project"
                  : "Select Project"}
              </span>
            </button>
          </Tooltip>
        </div>

        {/* User Profile Pill at Far Right End */}
        <Tooltip text="View Profile & Settings" placement="bottom">
          <button
            onClick={() => navigateTo && navigateTo("/profile")}
            className="group flex items-center gap-2 h-9 px-2 sm:px-2.5 rounded-xl border border-[#2F2F2F] bg-[#141414] hover:border-neutral-500 hover:bg-[#2A2A2A] transition-all duration-150 cursor-pointer select-none shrink-0 shadow-sm active:scale-95 focus-visible:outline-none"
            data-no-transform
            aria-label="Open User profile"
          >
            <span className="hidden sm:inline max-w-[120px] truncate text-xs font-semibold text-neutral-200 transition-colors group-hover:text-white">
              {getUserDisplayName(user)}
            </span>
            <div className="relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#181818]">
              <img
                key={user?.avatar_url || user?.full_name || "avatar"}
                src={getUserAvatarUrl(user)}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                alt="User Avatar"
              />
            </div>
          </button>
        </Tooltip>
      </div>
    </header>
  );
};

const Header = React.memo(HeaderInner);
export default Header;
