import {
  LayoutDashboard,
  Globe,
  X,
  Bell,
  FolderOpen,
  FolderSync,
  Zap,
  Sparkles,
  Brain,
  User,
} from "lucide-react";

import { useThemeMode } from"@/shared/hooks/useThemeMode";
import { GeneratedPanel } from"@/shared/types";
import { Notification } from"@/features/platform/notifications";
import { useProjectStore } from"@/features/platform/projects/store/useProjectStore";
import CollapsibleSidebarFrame, {
  type SidebarNavGroupConfig,
} from "@/shared/ui/common/CollapsibleSidebar";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";
import { useMemo } from"react";
import React from"react";

interface SidebarProps {
  isProcessing: boolean;
  panels: GeneratedPanel[];
  scrapedImages: string[];
  totalCalculatedDuration: number;
  currentPath: string;
  editingImageIdx: number | null;
  lastEditorPath: string;
  isBatchCropping: boolean;
  isCleaningBubbles: boolean;
  isOpen: boolean;
  onClose: () => void;
  projectId?: string | null;
  isDirty?: boolean;
  navigateTo?: (path: string) => void;
  notifications?: Notification[];
  seriesSlug?: string | null;
  chapterSlug?: string | null;
  user?: any;
}

export const ActiveProjectSidebarWidget: React.FC<{
  setDrawerOpen?: (open: boolean) => void;
  compact?: boolean;
}> = ({ setDrawerOpen: setDrawerOpenProp, compact = false }) => {
  const { activeProjectId, activeProjectData, setDrawerOpen: storeSetDrawerOpen } =
    useProjectStore();
  const setDrawerOpen = setDrawerOpenProp || storeSetDrawerOpen;
  const [imgError, setImgError] = React.useState(false);

  const coverUrl =
    activeProjectData?.project?.cover_image ||
    activeProjectData?.panels?.[0]?.image_url;

  React.useEffect(() => {
    setImgError(false);
  }, [coverUrl]);

  if (compact) {
    const label =
      activeProjectId && activeProjectData
        ? `${activeProjectData.project?.title || "Active Project"} — Switch`
        : "Select Active Project";

    return (
      <Tooltip text={label} placement="right">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label={label}
          className="relative w-9 h-9 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-neutral-400 hover:text-[#60A5FA] transition-all flex items-center justify-center cursor-pointer active:scale-95"
        >
          {activeProjectId ? (
            <>
              <FolderSync className="w-4 h-4 text-[#60A5FA]" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-[#0B0C11]" />
            </>
          ) : (
            <FolderOpen className="w-4 h-4 text-[#3B82F6]" />
          )}
        </button>
      </Tooltip>
    );
  }

  return (
    <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider flex items-center gap-1.5">
          <Zap className="w-3 h-3 text-[#3B82F6]" /> Active Project
        </span>
        {activeProjectId ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-emerald-400 font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Active
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                useProjectStore.getState().clearActiveProject();
              }}
              title="Clear active project"
              aria-label="Clear active project"
              className="p-1 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : null}
      </div>

      {activeProjectId && activeProjectData ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 p-2 rounded-lg bg-black/40 border border-white/[0.06] hover:border-white/[0.12] transition-colors">
            <div className="w-8 h-8 rounded-lg overflow-hidden bg-neutral-900 border border-white/10 shrink-0 flex items-center justify-center">
              {coverUrl && !imgError ? (
                <img
                  src={
                    coverUrl.startsWith("http")
                      ?`/api/v1/proxy/image?url=${encodeURIComponent(
                          coverUrl
                        )}`
                      : coverUrl
                  }
                  alt={activeProjectData.project?.title ||"Project Cover"}
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full bg-[#3B82F6]/15 flex items-center justify-center text-[#60A5FA] font-bold text-xs">
                  {activeProjectData.project?.title?.charAt(0).toUpperCase() ||"P"}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="font-semibold text-xs text-neutral-100 truncate leading-tight">
                {activeProjectData.project?.title ||"Untitled Project"}
              </h4>
              <span className="text-[10px] text-neutral-400 truncate font-mono">
                {activeProjectData.panels?.length || 0} panel
                {activeProjectData.panels?.length !== 1 ?"s" :""}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="w-full py-1.5 px-3 rounded-lg bg-white/[0.05] hover:bg-[#3B82F6]/15 text-neutral-200 hover:text-[#60A5FA] border border-white/[0.08] hover:border-[#3B82F6]/35 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <FolderSync className="w-3.5 h-3.5" />
            <span>Switch Project</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-[11px] text-neutral-400 leading-snug">
            No active project selected.
          </p>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="w-full py-1.5 px-3 rounded-lg bg-white/[0.05] hover:bg-[#3B82F6]/15 text-neutral-200 hover:text-[#60A5FA] border border-white/[0.08] hover:border-[#3B82F6]/35 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Select Project</span>
          </button>
        </div>
      )}
    </div>
  );
};

const SidebarInner = ({
  isProcessing,
  panels,
  scrapedImages,
  totalCalculatedDuration,
  currentPath,
  editingImageIdx,
  lastEditorPath,
  isBatchCropping,
  isCleaningBubbles,
  isOpen,
  onClose,
  projectId = null,
  isDirty = false,
  navigateTo: routerNavigateTo,
  notifications = [],
  seriesSlug = null,
  chapterSlug = null,
  user = null,
}: SidebarProps) => {
  const { themeMode } = useThemeMode();
  const setDrawerOpen = useProjectStore((s) => s.setDrawerOpen);
  const isScraper =
    currentPath === "/scraper" ||
    currentPath === "/scraper/" ||
    (currentPath.startsWith("/scraper") &&
      !currentPath.startsWith("/scraper/editor"));
  const isDashboardOverview = currentPath === "/dashboard";
  const isProjects =
    currentPath === "/projects" || currentPath.startsWith("/projects/");

  const activeProjectId = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("id") || params.get("project_id") || projectId;
  }, [currentPath, projectId]);

  const navigateTo = async (path: string) => {
    if (routerNavigateTo) {
      routerNavigateTo(path);
    } else {
      if (isDirty) {
        const confirm = (window as any).confirmAsync || window.confirm;
        const confirmed = await confirm("You have unsaved changes. Are you sure you want to navigate away? Your changes will be lost."
        );
        if (!confirmed) {
          return;
        }
      }
      window.history.pushState({},"", path);
      window.dispatchEvent(new Event("popstate"));
    }
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      onClose(); // Close mobile drawer when navigating
    }
  };


  const handleNavigateToDashboardOverview = () => {
    navigateTo("/dashboard");
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navGroups: SidebarNavGroupConfig[] = [
    {
      title: "Main Workspace",
      items: [
        {
          id: "dashboard",
          label: "Dashboard",
          icon: LayoutDashboard,
          active: isDashboardOverview,
          onClick: handleNavigateToDashboardOverview,
          onMouseEnter: () => (window as any).prefetchRoute?.("/dashboard"),
        },
        {
          id: "projects",
          label: "Projects",
          icon: FolderOpen,
          active: isProjects,
          onClick: () => navigateTo("/projects"),
          onMouseEnter: () => (window as any).prefetchRoute?.("/projects"),
        },
        {
          id: "scraper",
          label: "Scraper",
          icon: Globe,
          active: isScraper,
          onClick: () => navigateTo("/scraper"),
          onMouseEnter: () => (window as any).prefetchRoute?.("/scraper"),
        },
      ],
    },
    {
      title: "Creative Studio",
      items: [
        {
          id: "creative-suite",
          label: "Creative Suite",
          icon: Sparkles,
          active:
            currentPath === "/creative-suite" ||
            currentPath.startsWith("/creative-suite/"),
          onClick: () => navigateTo("/creative-suite"),
          onMouseEnter: () =>
            (window as any).prefetchRoute?.("/creative-suite"),
        },
        {
          id: "ai-core",
          label: "AI Core & Multi-Engine",
          icon: Brain,
          active:
            currentPath === "/ai-core" || currentPath.startsWith("/ai-core/"),
          onClick: () => navigateTo("/ai-core"),
          onMouseEnter: () => (window as any).prefetchRoute?.("/ai-core"),
        },
      ],
    },
    {
      title: "Account & Alerts",
      items: [
        {
          id: "notifications",
          label: "Notifications",
          icon: Bell,
          active: currentPath === "/notifications",
          onClick: () => navigateTo("/notifications"),
          onMouseEnter: () =>
            (window as any).prefetchRoute?.("/notifications"),
          badge: unreadCount > 0 ? unreadCount : undefined,
          highlightBadge: true,
        },
        {
          id: "profile",
          label: "Profile",
          icon: User,
          active: currentPath === "/profile",
          onClick: () => navigateTo("/profile"),
          onMouseEnter: () => (window as any).prefetchRoute?.("/profile"),
        },
      ],
    },
  ];

  const handleOpenProjectDrawer = (open: boolean) => {
    window.dispatchEvent(
      new CustomEvent("toggle-project-drawer", {
        detail: { open },
      })
    );
  };

  const footer = (
    <>
      <ActiveProjectSidebarWidget
        compact={!isOpen}
        setDrawerOpen={handleOpenProjectDrawer}
      />

      {isOpen && panels.length > 0 && (
        <div className="px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.06] text-neutral-400 text-xs font-sans flex items-center justify-between whitespace-nowrap">
          <span className="text-neutral-400 text-[11px]">Video Duration</span>
          <span className="font-bold text-[#60A5FA] text-xs font-mono">
            {totalCalculatedDuration.toFixed(1)}s
          </span>
        </div>
      )}
    </>
  );

  return (
    <CollapsibleSidebarFrame
      isOpen={isOpen}
      onClose={onClose}
      desktopBreakpoint="lg"
      groups={navGroups}
      footer={footer}
    />
  );
};

const Sidebar = React.memo(SidebarInner);
export default Sidebar;
