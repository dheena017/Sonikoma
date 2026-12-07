import React, { useState, useEffect, useRef } from "react";
import {
  Bell,
  BellOff,
  PanelLeft,
  PanelLeftClose,
  FolderSync,
  User,
  LogOut,
  CreditCard,
  ShieldCheck,
  BarChart3,
} from "lucide-react";
import {
  getUserAvatarUrl,
  getUserDisplayName,
  DEFAULT_USER_AVATAR_DATA_URI,
} from "@/shared/utils/avatar";
import NotificationDropdown from "@/features/platform/notifications/components/NotificationDropdown";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import { AIModelSelector } from "@/features/intelligence/core";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";
import { SonikomaLogo } from "@/shared/ui/branding";
import GlobalSearchBar from "@/features/platform/shell/components/GlobalSearchBar";

export interface CreativeSuiteHeaderProps {
  currentPath: string;
  navigateTo: (path: string) => void;
  fetchWithInterceptor: any;
  onToggleSidebar?: () => void;
  notifications?: any[];
  markNotificationAsRead?: (id: number) => void;
  markAllNotificationsAsRead?: () => void;
  deleteNotification?: (id: number) => void;
  clearAllNotifications?: () => void;
  notificationsMuted?: boolean;
  setNotificationsMuted?: (muted: boolean) => void;
  isSidebarOpen?: boolean;
  user?: any;
  addNotification?: (message: string, type?: string) => void;
}

const CreativeSuiteHeader: React.FC<CreativeSuiteHeaderProps> = ({
  currentPath,
  navigateTo,
  fetchWithInterceptor,
  onToggleSidebar,
  notifications = [],
  markNotificationAsRead = () => {},
  markAllNotificationsAsRead = () => {},
  deleteNotification = () => {},
  clearAllNotifications = () => {},
  notificationsMuted = false,
  setNotificationsMuted,
  isSidebarOpen = false,
  user,
  addNotification,
}) => {
  // Resolve live user from prop or LocalStorage session cache
  const activeUser = React.useMemo(() => {
    if (user && Object.keys(user).length > 0) return user;
    try {
      const stored =
        localStorage.getItem("sonikoma_user") ||
        localStorage.getItem("user") ||
        sessionStorage.getItem("sonikoma_user");
      if (stored) return JSON.parse(stored);
    } catch {}
    return null;
  }, [user]);

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);

  const { activeProjectId, activeProjectData, setDrawerOpen } =
    useProjectStore();

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(target)
      ) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setShowProfileDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <header
      id="creative_header_pane"
      className="relative w-full min-w-0 h-14 shrink-0 bg-[#121212] z-30 pl-2.5 pr-3 sm:pr-4 flex items-center justify-between gap-2 sm:gap-4 select-none overflow-visible"
    >
      {/* Left side: Sidebar toggle and Brand */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 min-w-0 h-full">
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

        <SonikomaLogo
          size="sm"
          badge="Creative"
          onClick={() => navigateTo("/creative-suite")}
        />
      </div>

      {/* Center Side: Global Search Trigger */}
      <GlobalSearchBar
        className="lg:flex-1 lg:max-w-xs xl:max-w-sm lg:mx-4"
        onSelectRoute={navigateTo}
      />

      {/* Right side: Standardized Controls Suite */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0 shrink-0 ml-auto overflow-visible">
        {/* Global AI Model Selector */}
        <AIModelSelector compact className="flex shrink-0" />

        {/* Notifications Bell */}
        <div className="relative" ref={notificationsRef}>
          <Tooltip text="Creative Notifications" placement="bottom">
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowProfileDropdown(false);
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
              activeProjectId && activeProjectData
                ? `Active Project: ${
                    activeProjectData.project?.title || "Active"
                  }`
                : "Select Active Project"
            }
            placement="bottom"
          >
            <button
              onClick={() => setDrawerOpen(true)}
              className={`h-9 flex items-center gap-2 px-2.5 lg:px-3 rounded-xl border transition-all shadow-sm cursor-pointer active:scale-95 shrink-0 relative group ${
                activeProjectId && activeProjectData
                  ? "bg-[#3B82F6]/10 border-[#3B82F6]/35 text-white hover:bg-[#3B82F6]/20"
                  : "bg-[#141414] border-[#2F2F2F] hover:bg-[#2A2A2A] hover:border-neutral-500 text-neutral-300 hover:text-white"
              }`}
              aria-label="Select Project"
            >
              <FolderSync
                className={`h-4 w-4 shrink-0 transition-colors ${
                  activeProjectId && activeProjectData
                    ? "text-[#60A5FA]"
                    : "text-neutral-300 group-hover:text-white"
                }`}
              />
              <span className="hidden lg:inline max-w-[120px] truncate text-xs font-semibold">
                {activeProjectId && activeProjectData
                  ? activeProjectData.project?.title || "Active Project"
                  : "Select Project"}
              </span>
            </button>
          </Tooltip>
        </div>

        {/* User Profile Pill & Dropdown at Far Right End */}
        <div className="relative" ref={profileRef}>
          <Tooltip text="User Profile & Settings" placement="bottom">
              <button
                onClick={() => {
                  setShowProfileDropdown(!showProfileDropdown);
                  setShowNotifications(false);
                }}
                className={`group flex items-center gap-2 h-9 px-2 sm:px-2.5 rounded-xl bg-[#141414] border hover:border-neutral-500 hover:bg-[#2A2A2A] transition-all duration-150 cursor-pointer select-none shrink-0 shadow-sm active:scale-95 focus-visible:outline-none ${
                  showProfileDropdown
                    ? "border-neutral-500 bg-[#2A2A2A]"
                    : "border-[#2F2F2F]"
                }`}
                aria-label="Open User Profile Menu"
              >
                <span className="hidden sm:inline max-w-[120px] truncate text-xs font-semibold text-neutral-200 transition-colors group-hover:text-white">
                  {getUserDisplayName(activeUser)}
                </span>
                <div className="relative w-6 h-6 rounded-lg overflow-hidden border border-white/10 bg-[#181818] shrink-0 flex items-center justify-center">
                <img
                  key={
                    activeUser?.avatar_url || activeUser?.full_name || "avatar"
                  }
                  src={getUserAvatarUrl(activeUser)}
                  referrerPolicy="no-referrer"
                  onLoad={(e) => {
                    e.currentTarget.classList.remove("opacity-0");
                    e.currentTarget.classList.add("opacity-100");
                  }}
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    target.onerror = null;
                    target.src = DEFAULT_USER_AVATAR_DATA_URI;
                    target.classList.remove("opacity-0");
                    target.classList.add("opacity-100");
                  }}
                  alt="User Avatar"
                  className="w-full h-full object-cover opacity-0 transition-opacity duration-300"
                />
              </div>
            </button>
          </Tooltip>

          {showProfileDropdown && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-[#161616] border border-neutral-800 rounded-2xl shadow-2xl p-3 z-[9999] animate-in fade-in zoom-in-95 duration-150 text-left">
              {/* User Identity Header */}
              <div className="p-2.5 bg-neutral-900/80 rounded-xl border border-neutral-800/80 mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#8b5cf6]/50 bg-neutral-950 shrink-0">
                    <img
                      src={getUserAvatarUrl(activeUser)}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          DEFAULT_USER_AVATAR_DATA_URI;
                      }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white truncate">
                      {getUserDisplayName(activeUser)}
                    </p>
                    <p className="text-[11px] text-neutral-400 font-mono truncate">
                      {activeUser?.email || "creator@sonikoma.ai"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Navigation Items */}
              <div className="space-y-1">
                <button
                  onClick={() => {
                    setShowProfileDropdown(false);
                    navigateTo("/profile");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-neutral-300 hover:text-white hover:bg-neutral-850 transition-colors cursor-pointer text-left"
                >
                  <User className="w-4 h-4 text-[#3B82F6]" />
                  <span>Account & Profile</span>
                </button>

                <button
                  onClick={() => {
                    setShowProfileDropdown(false);
                    navigateTo("/settings/account");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-neutral-300 hover:text-white hover:bg-neutral-850 transition-colors cursor-pointer text-left"
                >
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  <span>Account Settings</span>
                </button>

                <button
                  onClick={() => {
                    setShowProfileDropdown(false);
                    navigateTo("/dashboard");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-neutral-300 hover:text-white hover:bg-neutral-850 transition-colors cursor-pointer text-left"
                >
                  <BarChart3 className="w-4 h-4 text-[#3B82F6]" />
                  <span>Dashboard &amp; Analytics</span>
                </button>

                <button
                  onClick={() => {
                    setShowProfileDropdown(false);
                    navigateTo("/profile?tab=security");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-neutral-300 hover:text-white hover:bg-neutral-850 transition-colors cursor-pointer text-left"
                >
                  <ShieldCheck className="w-4 h-4 text-blue-400" />
                  <span>Security & Sessions</span>
                </button>
              </div>

              {/* Divider & Sign Out */}
              <div className="mt-2 pt-2 border-t border-neutral-800">
                <button
                  onClick={() => {
                    setShowProfileDropdown(false);
                    navigateTo("/profile");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer text-left"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default CreativeSuiteHeader;
