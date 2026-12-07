import React from "react";
import {
  Columns2,
  PanelTop,
  Maximize2,
  Rows3,
  Layers,
  Layout,
  Film,
  type LucideIcon,
} from "lucide-react";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";

export type EditorLayoutMode = "split" | "tabbed" | "focus" | "stacked";

export const EDITOR_LAYOUT_STORAGE_KEY = "sonikoma_editor_layout_mode";

export interface EditorLayoutOption {
  id: EditorLayoutMode;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const EDITOR_LAYOUT_OPTIONS: EditorLayoutOption[] = [
  {
    id: "split",
    label: "Split",
    description: "Split Studio: Preview left + Storyboard & Assets tabs right",
    icon: Columns2,
  },
  {
    id: "tabbed",
    label: "Tabbed",
    description: "Top Preview + Tabbed Bottom Workspace",
    icon: PanelTop,
  },
  {
    id: "focus",
    label: "Focus",
    description: "Focus Tabs: Show one full-height workspace at a time",
    icon: Maximize2,
  },
  {
    id: "stacked",
    label: "Stacked",
    description: "Classic Stacked: Show Preview, Storyboard & Assets one by one",
    icon: Rows3,
  },
];

const VALID_LAYOUTS = new Set<EditorLayoutMode>([
  "split",
  "tabbed",
  "focus",
  "stacked",
]);

/** Load persisted desktop editor workspace layout mode, defaulting to split studio. */
export function loadSavedEditorLayout(): EditorLayoutMode {
  try {
    const raw = window.localStorage.getItem(
      EDITOR_LAYOUT_STORAGE_KEY
    ) as EditorLayoutMode | null;
    if (raw && VALID_LAYOUTS.has(raw)) {
      return raw;
    }
  } catch {
    // Ignore storage read restrictions
  }
  return "split";
}

interface EditorLayoutSwitcherProps {
  value: EditorLayoutMode;
  onChange: (mode: EditorLayoutMode) => void;
}

/** Compact header segmented switcher for the four desktop editor workspace layouts. */
export const EditorLayoutSwitcher: React.FC<EditorLayoutSwitcherProps> = ({
  value,
  onChange,
}) => {
  return (
    <div
      className="hidden lg:flex items-center p-0.5 rounded-xl bg-[#141414] border border-[#2F2F2F] gap-0.5 shrink-0 select-none"
      role="group"
      aria-label="Workspace layout style"
    >
      {EDITOR_LAYOUT_OPTIONS.map((option) => {
        const Icon = option.icon;
        const isActive = value === option.id;
        return (
          <Tooltip key={option.id} text={option.description} placement="bottom">
            <button
              type="button"
              onClick={() => onChange(option.id)}
              aria-pressed={isActive}
              aria-label={option.description}
              className={`h-8 px-2 xl:px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
                isActive
                  ? "bg-[#3B82F6] text-white shadow-sm border border-blue-400/40"
                  : "text-neutral-400 hover:text-white hover:bg-[#222222] border border-transparent"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className={isActive ? "inline" : "hidden xl:inline"}>
                {option.label}
              </span>
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
};

export interface WorkspaceTabItem {
  id: "storyboard" | "assets" | "monitor";
  label: string;
  count?: number;
}

interface WorkspaceSectionTabsProps {
  activeTab: "storyboard" | "assets" | "monitor";
  onSelectTab: (tab: "storyboard" | "assets" | "monitor") => void;
  panelsCount: number;
  scrapedCount: number;
  includeMonitor?: boolean;
  rightSlot?: React.ReactNode;
}

const TAB_ICONS: Record<WorkspaceTabItem["id"], LucideIcon> = {
  storyboard: Layers,
  assets: Layout,
  monitor: Film,
};

/** Shared obsidian-blue workspace tab strip for Split, Tabbed, and Focus layouts. */
export const WorkspaceSectionTabs: React.FC<WorkspaceSectionTabsProps> = ({
  activeTab,
  onSelectTab,
  panelsCount,
  scrapedCount,
  includeMonitor = false,
  rightSlot,
}) => {
  const tabs: WorkspaceTabItem[] = [
    { id: "storyboard", label: "Storyboard", count: panelsCount },
    { id: "assets", label: "Imported Assets", count: scrapedCount },
    ...(includeMonitor
      ? [{ id: "monitor" as const, label: "Video Preview" }]
      : []),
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
