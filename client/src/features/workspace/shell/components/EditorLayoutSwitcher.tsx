import React from "react";
import { Layers, Layout, Languages, Headphones, Type, type LucideIcon } from "lucide-react";

export type WorkspaceTabId = "assets" | "storyboard" | "translation" | "text-studio" | "audio-studio";

export interface WorkspaceTabItem {
  id: WorkspaceTabId;
  label: string;
  count?: number;
}

interface WorkspaceSectionTabsProps {
  activeTab: WorkspaceTabId;
  onSelectTab: (tab: WorkspaceTabId) => void;
  panelsCount: number;
  scrapedCount: number;
  rightSlot?: React.ReactNode;
}

const TAB_ICONS: Record<WorkspaceTabItem["id"], LucideIcon> = {
  assets: Layout,
  storyboard: Layers,
  translation: Languages,
  "text-studio": Type,
  "audio-studio": Headphones,
};

/** Obsidian-blue workspace tab strip for the Split editor right pane. */
export const WorkspaceSectionTabs: React.FC<WorkspaceSectionTabsProps> = ({
  activeTab,
  onSelectTab,
  panelsCount,
  scrapedCount,
  rightSlot,
}) => {
  const tabs: WorkspaceTabItem[] = [
    { id: "assets", label: "Imported Assets", count: scrapedCount },
    { id: "storyboard", label: "Storyboard", count: panelsCount },
    { id: "translation", label: "Translate" },
    { id: "text-studio", label: "Text Studio" },
    { id: "audio-studio", label: "Audio Studio" },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#2F2F2F] bg-[#121212] px-3 py-2 shadow-sm">
      <div className="flex items-center gap-1.5 p-0.5 rounded-xl bg-[#0A0A0A] border border-[#262626]">
        {tabs.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                isActive
                  ? "bg-[#3B82F6] text-white shadow-sm border border-blue-400/40"
                  : "text-neutral-400 hover:text-white hover:bg-[#1E1E1E] border border-transparent"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold tabular-nums ${
                    isActive
                      ? "bg-black/30 text-white"
                      : "bg-[#1A1A1A] text-[#60A5FA] border border-[#2F2F2F]"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {rightSlot && (
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          {rightSlot}
        </div>
      )}
    </div>
  );
};
