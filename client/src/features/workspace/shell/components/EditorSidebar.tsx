import React from"react";
import { resolveWorkspaceReturnPath } from"@/shared/utils/workspaceNavigation";
import {
  Layout,
  Layers,
  Settings,
  ArrowLeft,
  Languages,
  Headphones,
  Type,
  type LucideIcon,
} from "lucide-react";
import CollapsibleSidebarFrame, {
  type SidebarNavGroupConfig,
} from "@/shared/ui/common/CollapsibleSidebar";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";

interface EditorSidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (v: boolean) => void;
  currentSection: string;
  setCurrentSection: (section: string) => void;
  onBackToApp?: () => void;
  scrapedCount: number;
  panelsCount: number;
  isBatchCropping: boolean;
  isCleaningBubbles: boolean;
  navigateTo?: (path: string) => void;
  projectId?: string | null;
  locationSearch?: string;
  seriesSlug?: string | null;
  chapterSlug?: string | null;
}

interface SidebarMenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
  isProcessing?: boolean;
  type:"section" |"tool" |"link";
}

interface SidebarGroup {
  title: string;
  items: SidebarMenuItem[];
}

const EditorSidebar = ({
  isCollapsed,
  setIsCollapsed,
  currentSection,
  setCurrentSection,
  onBackToApp,
  scrapedCount,
  panelsCount,
  navigateTo,
  projectId,
  locationSearch,
}: EditorSidebarProps) => {
  const isOpen = !isCollapsed;

  const menuGroups: SidebarGroup[] = [
    {
      title:"Main",
      items: [
        {
          id:"assets",
          label:"Imported Assets",
          icon: Layout,
          badge: scrapedCount > 0 ? scrapedCount : undefined,
          type:"section",
        },
        {
          id:"storyboard",
          label:"Storyboard",
          icon: Layers,
          badge: panelsCount > 0 ? panelsCount : undefined,
          type:"section",
        },
        {
          id:"translation",
          label:"Translation",
          icon: Languages,
          type:"link",
        },
        {
          id:"text-studio",
          label:"Text Studio",
          icon: Type,
          type:"link",
        },
        {
          id:"audio-studio",
          label:"Audio Studio",
          icon: Headphones,
          type:"link",
        },
      ],
    },
    {
      title:"Preferences",
      items: [
        {
          id:"settings",
          label:"Studio Settings",
          icon: Settings,
          type:"link",
        },
      ],
    },
  ];

  const handleReturnToWorkspace = () => {
    if (onBackToApp) {
      onBackToApp();
      setIsCollapsed(true);
      return;
    }
    const path = resolveWorkspaceReturnPath({
      projectId,
      searchParams: window.location.search,
    });

    if (navigateTo) {
      navigateTo(path);
    } else {
      window.history.pushState({},"", path);
      window.dispatchEvent(new Event("popstate"));
    }
    setIsCollapsed(true);
  };

  const navGroups: SidebarNavGroupConfig[] = menuGroups.map((group) => ({
    title: group.title,
    items: group.items.map((item) => {
      const params = new URLSearchParams(
        locationSearch || window.location.search
      );
      const activeTab = params.get("tab");
      const isQueryTab =
        item.id === "settings" ||
        item.id === "translation" ||
        item.id === "text-studio" ||
        item.id === "audio-studio";
      const isSettingsTabActive =
        activeTab === "settings" ||
        activeTab === "video-settings" ||
        activeTab === "audio-settings" ||
        activeTab === "autocrop-settings";
      const isActive =
        item.id === "settings"
          ? isSettingsTabActive
          : isQueryTab
          ? activeTab === item.id
          : !activeTab && currentSection === item.id;

      return {
        id: item.id,
        label: item.label,
        icon: item.icon,
        badge: item.badge,
        isProcessing: item.isProcessing,
        active: isActive,
        onClick: () => {
          if (!isQueryTab) {
            const p = new URLSearchParams(window.location.search);
            if (p.has("tab") || p.has("idx") || p.has("section")) {
              p.delete("tab");
              p.delete("idx");
              p.delete("section");
              const searchStr = p.toString();
              const newPath = `${window.location.pathname}${
                searchStr ? "?" + searchStr : ""
              }`;
              if (navigateTo) {
                navigateTo(newPath);
              } else {
                window.history.pushState({}, "", newPath);
                window.dispatchEvent(new Event("popstate"));
              }
              window.dispatchEvent(new Event("locationchange"));
            }
          }

          if (isQueryTab) {
            const p = new URLSearchParams(window.location.search);
            p.set("tab", item.id);
            if (item.id !== "translation") {
              p.delete("idx");
            }
            if (item.id !== "settings") {
              p.delete("section");
            }
            const newPath = `${window.location.pathname}?${p.toString()}`;
            if (navigateTo) {
              navigateTo(newPath);
            } else {
              window.history.pushState({}, "", newPath);
              window.dispatchEvent(new Event("popstate"));
            }
            window.dispatchEvent(new Event("locationchange"));
          } else {
            setCurrentSection(item.id);
            requestAnimationFrame(() => {
              setTimeout(() => {
                const targetMap: Record<string, string[]> = {
                  storyboard: [
                    "section-storyboard",
                    "section-timeline",
                    "panels_timeline_section",
                  ],
                  timeline: [
                    "section-storyboard",
                    "section-timeline",
                    "panels_timeline_section",
                  ],
                  assets: ["section-assets", "section-raw-images"],
                  autocrop: [
                    "section-storyboard",
                    "section-timeline",
                    "panels_timeline_section",
                  ],
                };
                const candidateIds = targetMap[item.id] || [
                  `section-${item.id}`,
                  item.id,
                ];
                for (const id of candidateIds) {
                  const el = document.getElementById(id);
                  if (el) {
                    el.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                    break;
                  }
                }
              }, 60);
            });
          }

          if (typeof window !== "undefined" && window.innerWidth < 768) {
            setIsCollapsed(true);
          }
        },
      };
    }),
  }));

  const footer = isOpen ? (
    <button
      type="button"
      onClick={handleReturnToWorkspace}
      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#141414] hover:bg-[#3B82F6]/15 text-neutral-200 hover:text-[#93C5FD] border border-[#2F2F2F] hover:border-[#3B82F6]/40 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer font-sans whitespace-nowrap"
      title="Return to Workspace"
    >
      <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
      <span>Return to Workspace</span>
    </button>
  ) : (
    <Tooltip text="Return to Workspace" placement="right">
      <button
        type="button"
        onClick={handleReturnToWorkspace}
        aria-label="Return to Workspace"
        className="w-9 h-9 rounded-xl bg-[#141414] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-500 text-neutral-300 hover:text-white transition-all flex items-center justify-center cursor-pointer active:scale-95 shadow-sm"
      >
        <ArrowLeft className="w-4 h-4 shrink-0" />
      </button>
    </Tooltip>
  );

  return (
    <CollapsibleSidebarFrame
      isOpen={isOpen}
      onClose={() => setIsCollapsed(true)}
      desktopBreakpoint="lg"
      groups={navGroups}
      footer={footer}
    />
  );
};

export default EditorSidebar;
