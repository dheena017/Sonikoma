import {
  LayoutDashboard,
  Globe,
  Bell,
  FolderOpen,
  Sparkles,
  Brain,
  User,
} from "lucide-react";

import { useThemeMode } from"@/shared/hooks/useThemeMode";
import { GeneratedPanel } from"@/shared/types";
import { Notification } from"@/features/platform/notifications";
import CollapsibleSidebarFrame, {
  type SidebarNavGroupConfig,
} from "@/shared/ui/common/CollapsibleSidebar";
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

  const footer = (
    <>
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
