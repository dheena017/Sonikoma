import React, { useEffect } from "react";
import { Film, Layout, Layers, Languages } from "lucide-react";
import EditorSidebar from "@/features/workspace/shell/components/EditorSidebar";
import EditorPageHeader from "@/features/workspace/shell/components/EditorPageHeader";
import { useImageEditorStore } from "@/features/workspace/shell/hooks/useEditorState";

interface LayoutEditorPageProps {
  children: React.ReactNode;
  isSidebarCollapsed: boolean;
  setIsSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  currentSection: string;
  setCurrentSection: React.Dispatch<React.SetStateAction<string>>;
  onBackToApp: () => void;
  scrapedCount: number;
  panelsCount: number;
  isBatchCropping: boolean;
  isCleaningBubbles: boolean;
  title: string;
  subtitle?: string;
  seriesTitle?: string;
  chapterTitle?: string;
  chapterNumber?: number | string;
  onSave: () => void;
  isSaving: boolean;
  isDirty?: boolean;
  isFocusMode: boolean;
  setIsFocusMode: React.Dispatch<React.SetStateAction<boolean>>;
  navigateTo?: (path: string) => void;
  notifications?: any[];
  markNotificationAsRead?: (id: number) => void;
  markAllNotificationsAsRead?: () => void;
  deleteNotification?: (id: number) => void;
  clearAllNotifications?: () => void;
  notificationsMuted?: boolean;
  setNotificationsMuted?: (muted: boolean) => void;
  onNavigateToAll?: () => void;
  projectId?: string | null;
  seriesSlug?: string | null;
  chapterSlug?: string | null;
  fetchWithInterceptor?: any;
  locationSearch?: string;
  user?: any;
  lockDesktopScroll?: boolean;
}

const LayoutEditorPage: React.FC<LayoutEditorPageProps> = ({
  children,
  isSidebarCollapsed,
  setIsSidebarCollapsed,
  currentSection,
  setCurrentSection,
  onBackToApp,
  scrapedCount,
  panelsCount,
  isBatchCropping,
  isCleaningBubbles,
  title,
  subtitle,
  seriesTitle,
  chapterTitle,
  chapterNumber,
  onSave,
  isSaving,
  isDirty,
  isFocusMode,
  setIsFocusMode,
  navigateTo,
  notifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
  notificationsMuted,
  setNotificationsMuted,
  onNavigateToAll,
  projectId,
  seriesSlug,
  chapterSlug,
  fetchWithInterceptor,
  locationSearch,
  user,
  lockDesktopScroll = false,
}) => {
  const isSidebarOpen = !isSidebarCollapsed && !isFocusMode;

  const [liveSearch, setLiveSearch] = React.useState(() =>
    typeof window !== "undefined" ? window.location.search : locationSearch || ""
  );

  useEffect(() => {
    if (typeof locationSearch === "string") {
      setLiveSearch(locationSearch);
    }
  }, [locationSearch]);

  useEffect(() => {
    const syncSearch = () => setLiveSearch(window.location.search);
    window.addEventListener("popstate", syncSearch);
    window.addEventListener("locationchange", syncSearch);
    return () => {
      window.removeEventListener("popstate", syncSearch);
      window.removeEventListener("locationchange", syncSearch);
    };
  }, []);

  const activeUrlTab = React.useMemo(
    () => new URLSearchParams(liveSearch || "").get("tab") || "",
    [liveSearch]
  );

  const navigateUrlTab = React.useCallback(
    (nextTab: string | null) => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      if (nextTab) {
        params.set("tab", nextTab);
      } else {
        params.delete("tab");
        params.delete("idx");
      }
      const searchStr = params.toString();
      const nextUrl = `${window.location.pathname}${
        searchStr ? "?" + searchStr : ""
      }`;
      if (navigateTo) {
        navigateTo(nextUrl);
      } else {
        window.history.pushState({}, "", nextUrl);
        window.dispatchEvent(new Event("popstate"));
      }
      window.dispatchEvent(new Event("locationchange"));
    },
    [navigateTo]
  );

  // Ensure background page remains scrollable
  useEffect(() => {
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // Ctrl+B / Cmd+B shortcut to toggle editor sidebar
  useEffect(() => {
    if (isFocusMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable) {
          return;
        }
        e.preventDefault();
        setIsSidebarCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFocusMode, setIsSidebarCollapsed]);

  return (
    <div className="flex flex-col h-full max-h-full flex-1 min-h-0 overflow-hidden bg-[#0A0A0A] text-[#E5E5E5] relative">
      {/* Top Header (fixed full width above sidebar & page area) */}
      {!isFocusMode && (
        <EditorPageHeader
          title={title}
          subtitle={subtitle}
          seriesTitle={seriesTitle}
          chapterTitle={chapterTitle}
          chapterNumber={chapterNumber}
          onBackToApp={onBackToApp}
          onSave={onSave}
          isSaving={isSaving}
          isDirty={isDirty}
          isFocusMode={isFocusMode}
          setIsFocusMode={setIsFocusMode}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isSidebarCollapsed={isSidebarCollapsed}
          isSidebarOpen={isSidebarOpen}
          notifications={notifications}
          markNotificationAsRead={markNotificationAsRead}
          markAllNotificationsAsRead={markAllNotificationsAsRead}
          deleteNotification={deleteNotification}
          clearAllNotifications={clearAllNotifications}
          notificationsMuted={notificationsMuted}
          setNotificationsMuted={setNotificationsMuted}
          onNavigateToAll={onNavigateToAll}
          fetchWithInterceptor={fetchWithInterceptor}
          navigateTo={navigateTo}
          user={user}
        />
      )}

      {/* Body Row below Header: Pushed Sidebar + Scrollable Editor Content */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {!isFocusMode && (
          <EditorSidebar
            projectId={projectId}
            seriesSlug={seriesSlug}
            chapterSlug={chapterSlug}
            isCollapsed={isSidebarCollapsed}
            setIsCollapsed={setIsSidebarCollapsed}
            currentSection={currentSection}
            setCurrentSection={setCurrentSection}
            onBackToApp={onBackToApp}
            scrapedCount={scrapedCount}
            panelsCount={panelsCount}
            isBatchCropping={isBatchCropping}
            isCleaningBubbles={isCleaningBubbles}
            navigateTo={navigateTo}
            locationSearch={locationSearch}
          />
        )}

        <div
          id="main-scroll-container"
          className={`flex flex-1 flex-col min-w-0 min-h-0 custom-scrollbar overflow-x-hidden [contain:layout_style] ${
            lockDesktopScroll ? "overflow-y-auto lg:overflow-hidden" : "overflow-y-auto"
          }`}
        >
          <div className="relative flex-1 w-full min-w-0 min-h-0 flex flex-col">
            <div className="w-full flex flex-col flex-1 min-h-0 min-w-0">
              {children}
            </div>
          </div>
        </div>
      </div>

      {/* ── Mobile Viewport Bottom Section Navigation Bar (< 1024px) ────────── */}
      {!isFocusMode && (
        <div className="flex lg:hidden items-center justify-around bg-[#0B0C0E] border-t border-white/10 pt-2 pb-[max(1.1rem,env(safe-area-inset-bottom))] px-2 shrink-0 z-40 select-none shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={() => {
              navigateUrlTab(null);
              useImageEditorStore
                .getState()
                .setPlayerSettings({ isPlayerOpen: true });
              setCurrentSection("monitor");
              const container = document.getElementById(
                "main-scroll-container"
              );
              if (container) container.scrollTo({ top: 0, behavior: "smooth" });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-bold font-sans tracking-wide leading-none transition-all cursor-pointer min-w-[56px] ${
              !activeUrlTab && currentSection === "monitor"
                ? "text-[#3B82F6] bg-[#3B82F6]/15 border border-[#3B82F6]/30 shadow-xs"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            <Film className="w-4 h-4 shrink-0" />
            <span className="leading-none mt-0.5">Preview</span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigateUrlTab(null);
              setCurrentSection("assets");
              const container = document.getElementById(
                "main-scroll-container"
              );
              if (container) container.scrollTo({ top: 0, behavior: "smooth" });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-bold font-sans tracking-wide leading-none transition-all cursor-pointer min-w-[56px] ${
              !activeUrlTab &&
              (currentSection === "assets" || currentSection === "raw-images")
                ? "text-[#3B82F6] bg-[#3B82F6]/15 border border-[#3B82F6]/30 shadow-xs"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            <Layout className="w-4 h-4 shrink-0" />
            <span className="leading-none mt-0.5">Assets</span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigateUrlTab(null);
              setCurrentSection("storyboard");
              const container = document.getElementById(
                "main-scroll-container"
              );
              if (container) container.scrollTo({ top: 0, behavior: "smooth" });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-bold font-sans tracking-wide leading-none transition-all cursor-pointer min-w-[56px] ${
              !activeUrlTab &&
              (currentSection === "storyboard" ||
                currentSection === "timeline")
                ? "text-[#3B82F6] bg-[#3B82F6]/15 border border-[#3B82F6]/30 shadow-xs"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span className="leading-none mt-0.5">Storyboard</span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigateUrlTab("translation");
              const container = document.getElementById(
                "main-scroll-container"
              );
              if (container) container.scrollTo({ top: 0, behavior: "smooth" });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`flex min-h-11 flex-col items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-bold font-sans tracking-wide leading-none transition-all cursor-pointer min-w-[56px] ${
              activeUrlTab === "translation"
                ? "text-[#3B82F6] bg-[#3B82F6]/15 border border-[#3B82F6]/30 shadow-xs"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            <Languages className="w-4 h-4 shrink-0" />
            <span className="leading-none mt-0.5">Translate</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default React.memo(LayoutEditorPage);
