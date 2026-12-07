import React from "react";
import {
  LayoutGrid,
  Globe,
  Youtube,
  ArrowLeft,
  Bot,
  Image as ImageIcon,
  Film,
} from "lucide-react";
import { useThemeMode } from "@/shared/hooks/useThemeMode";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import { ActiveProjectSidebarWidget } from "@/features/platform/shell/components/MainSidebar";
import CollapsibleSidebarFrame, {
  type SidebarNavGroupConfig,
} from "@/shared/ui/common/CollapsibleSidebar";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";

interface CreativeSuiteSidebarProps {
  currentPath: string;
  navigateTo: (path: string) => void;
  isOpen: boolean;
  onClose: () => void;
  panels?: any[];
}

const CreativeSuiteSidebar: React.FC<CreativeSuiteSidebarProps> = ({
  currentPath,
  navigateTo,
  isOpen,
  onClose,
}) => {
  useThemeMode();

  const groups = [
    {
      name: "Hub",
      items: [
        {
          id: "dashboard",
          label: "Creative Hub",
          icon: LayoutGrid,
          path: "/creative-suite",
          requiresPanels: false,
        },
      ],
    },
    {
      name: "Autonomous Agent",
      items: [
        {
          id: "agent",
          label: "Autonomous Webtoon Agent",
          icon: Bot,
          path: "/creative-suite/agent",
          requiresPanels: false,
        },
      ],
    },
    {
      name: "Visuals & Series",
      items: [
        {
          id: "ai-series",
          label: "AI Series Studio",
          icon: Film,
          path: "/creative-suite/ai-series",
          requiresPanels: false,
        },
        {
          id: "thumbnails",
          label: "Thumbnail Studio",
          icon: ImageIcon,
          path: "/creative-suite/thumbnails",
          requiresPanels: false,
        },
        {
          id: "translation",
          label: "Translation",
          icon: Globe,
          path: "/creative-suite/translation",
          requiresPanels: true,
        },
      ],
    },
    {
      name: "Distribution & Marketing",
      items: [
        {
          id: "youtube",
          label: "Multi-Platform Publisher",
          icon: Youtube,
          path: "/creative-suite/youtube",
          requiresPanels: false,
        },
      ],
    },
  ];

  const isActive = (path: string) => {
    if (path === "/creative-suite") {
      return (
        currentPath === "/creative-suite" ||
        currentPath === "/creative-suite/"
      );
    }
    return (
      currentPath === path ||
      currentPath.startsWith(path + "?") ||
      currentPath.startsWith(path + "/")
    );
  };

  const handleNavClick = (path: string) => {
    navigateTo(path);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      onClose();
    }
  };

  const navGroups: SidebarNavGroupConfig[] = groups.map((group) => ({
    title: group.name,
    items: group.items.map((item) => ({
      id: item.id,
      label: item.label,
      icon: item.icon,
      active: isActive(item.path),
      onClick: () => handleNavClick(item.path),
    })),
  }));

  const footer = (
    <>
      <ActiveProjectSidebarWidget
        compact={!isOpen}
        setDrawerOpen={(open) => useProjectStore.getState().setDrawerOpen(open)}
      />

      {isOpen ? (
        <button
          type="button"
          onClick={() => handleNavClick("/dashboard")}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-[#3B82F6]/15 text-neutral-200 hover:text-[#60A5FA] text-xs font-semibold transition-all active:scale-[0.98] border border-white/[0.08] hover:border-[#3B82F6]/35 cursor-pointer font-sans whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>Back to Dashboard</span>
        </button>
      ) : (
        <Tooltip text="Back to Dashboard" placement="right">
          <button
            type="button"
            onClick={() => handleNavClick("/dashboard")}
            aria-label="Back to Dashboard"
            className="w-9 h-9 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-neutral-400 hover:text-[#60A5FA] transition-all flex items-center justify-center cursor-pointer active:scale-95"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
        </Tooltip>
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

export default CreativeSuiteSidebar;
