import React from "react";
import { GeneratedPanel } from "@/shared/types";
import {
  formatDisplayEpisodeLabel,
  getSortedEpisodeGroups,
} from "@/features/workspace/imported-assets/components/ImportedAssetsDeck";
import { groupPanelsByEpisode } from "@/features/workspace/storyboard/utils/panelGrouping";

type EpisodeGroupRecord = {
  episodeLabel: string;
  startIndex: number;
  count: number;
};

interface StoryboardSidebarProps {
  episodeGroups: EpisodeGroupRecord[];
  panels: GeneratedPanel[];
  selectedTimelineEp: number | "all";
  setSelectedTimelineEp: React.Dispatch<React.SetStateAction<number | "all">>;
  setCurrentPanelIndex: (idx: number) => void;
  timelineEpSearchQuery: string;
  setTimelineEpSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  timelineEpSortAscending: boolean;
  setTimelineEpSortAscending: React.Dispatch<React.SetStateAction<boolean>>;
  addNotification?: (message: string, type: any) => void;
  hoveredTimelineEpIdx: number | null;
  setHoveredTimelineEpIdx: React.Dispatch<React.SetStateAction<number | null>>;
  isCollapsed?: boolean;
  setIsCollapsed?: (v: boolean) => void;
}

const StoryboardSidebar = ({
  episodeGroups,
  panels,
  selectedTimelineEp,
  setSelectedTimelineEp,
  setCurrentPanelIndex,
  timelineEpSearchQuery,
  setTimelineEpSearchQuery,
  timelineEpSortAscending,
  setTimelineEpSortAscending,
  addNotification,
  hoveredTimelineEpIdx,
  setHoveredTimelineEpIdx,
  isCollapsed = false,
}: StoryboardSidebarProps) => {
  const safeEpisodeGroups = episodeGroups.length > 0 ? episodeGroups : [];

  if (isCollapsed) {
    return null;
  }

  return (
    <aside className="relative w-full lg:w-64 xl:w-[272px] lg:h-full lg:max-h-full bg-[#141414] border border-[#2F2F2F] rounded-2xl p-3 shrink-0 shadow-xl flex flex-col gap-2.5 overflow-hidden transition-all duration-300">
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#3B82F6] via-[#60A5FA] to-[#3B82F6] opacity-80 pointer-events-none" />
      <div className="relative flex items-center justify-between gap-2 border-b border-[#2F2F2F] pb-2.5 pt-0.5 shrink-0">
        <div className="min-w-0 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#3B82F6] shrink-0" />
          <div className="min-w-0 flex items-baseline gap-2">
            <h4 className="text-xs font-black text-white uppercase tracking-wider font-mono truncate">
              Sequences
            </h4>
            <span className="text-[10px] text-neutral-400 font-mono shrink-0">
              {safeEpisodeGroups.length} loaded
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {safeEpisodeGroups.length > 0 && (
            <button
              type="button"
              onClick={() => setTimelineEpSortAscending((prev) => !prev)}
              title="Toggle Sort Order (Ascending / Descending)"
              className="px-2 py-0.5 text-[9px] font-mono font-bold bg-[#1A1A1A] hover:bg-[#242424] text-[#60A5FA] border border-[#2F2F2F] rounded-lg transition-colors duration-75 active:scale-95 active:duration-75 [touch-action:manipulation] cursor-pointer"
            >
              {timelineEpSortAscending ? "1→N" : "N→1"}
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative shrink-0">
        <input
          type="text"
          value={timelineEpSearchQuery}
          onChange={(e) => setTimelineEpSearchQuery(e.target.value)}
          placeholder="Search sequences..."
          className="w-full bg-[#0E0E0E] border border-[#2F2F2F] rounded-xl px-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#3B82F6]/60 font-mono transition-all"
        />
        {timelineEpSearchQuery && (
          <button
            type="button"
            onClick={() => setTimelineEpSearchQuery("")}
            className="absolute right-2.5 top-1.5 text-neutral-400 hover:text-white text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      {/* Sequence Scroll List */}
      <div className="flex-1 min-h-0 max-h-[320px] lg:max-h-none overflow-y-auto overflow-x-hidden pr-0.5 space-y-1.5 custom-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedTimelineEp("all")}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-mono font-bold transition-all text-left cursor-pointer border ${
            selectedTimelineEp === "all"
              ? "bg-[#1A2438] border-[#3B82F6]/60 text-white"
              : "bg-[#181818] border-[#2F2F2F] text-neutral-300 hover:text-white hover:bg-[#202020]"
          }`}
        >
          <span className="truncate">All Scenes</span>
          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-[#0E0E0E] text-[#60A5FA] border border-[#2F2F2F] shrink-0">
            {panels.length}p
          </span>
        </button>

        {safeEpisodeGroups.length > 0 ? (
          (() => {
            const groupedBuckets = groupPanelsByEpisode(panels, safeEpisodeGroups);
            const rawSorted = getSortedEpisodeGroups(safeEpisodeGroups);
            const sorted = timelineEpSortAscending
              ? rawSorted
              : [...rawSorted].reverse();
            const filtered = sorted.filter(({ grp }) => {
              if (!timelineEpSearchQuery.trim()) return true;
              return formatDisplayEpisodeLabel(grp.episodeLabel)
                .toLowerCase()
                .includes(timelineEpSearchQuery.toLowerCase());
            });

            return filtered.map(({ grp, originalIdx }) => {
              const isSelected = selectedTimelineEp === originalIdx;
              const epPanels = groupedBuckets.get(originalIdx) || [];
              const totalSec = Math.round(
                epPanels.reduce((acc, p) => acc + (p.duration || 4), 0)
              );
              const durationStr = `${totalSec}s`;

              return (
                <button
                  key={`timeline-ep-wrapper-${originalIdx}`}
                  type="button"
                  title={`${formatDisplayEpisodeLabel(
                    grp.episodeLabel
                  )} — ${epPanels.length} panels (${grp.count} frames)`}
                  onClick={() => {
                    setSelectedTimelineEp(originalIdx);
                    if (epPanels.length > 0) {
                      const firstIdx = panels.indexOf(epPanels[0]);
                      if (firstIdx !== -1) {
                        setCurrentPanelIndex(firstIdx);
                      }
                    }
                  }}
                  onMouseEnter={() => setHoveredTimelineEpIdx(originalIdx)}
                  onMouseLeave={() => setHoveredTimelineEpIdx(null)}
                  className={`w-full flex flex-col gap-1.5 p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                    isSelected
                      ? "bg-[#181E2E] border-[#3B82F6]/70 shadow-sm"
                      : "bg-[#181818]/80 border-[#262626] hover:border-[#3A3A3A] hover:bg-[#1E1E1E]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span
                      className={`text-[11px] font-bold font-mono truncate transition-colors ${
                        isSelected ? "text-[#60A5FA]" : "text-neutral-200"
                      }`}
                    >
                      {formatDisplayEpisodeLabel(grp.episodeLabel)}
                    </span>
                    <span
                      className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border shrink-0 ${
                        epPanels.length > 0
                          ? "bg-[#3B82F6]/15 border-[#3B82F6]/40 text-[#60A5FA]"
                          : "bg-[#101010] border-[#2F2F2F] text-neutral-400"
                      }`}
                    >
                      {epPanels.length}p
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="text-neutral-400">
                      {grp.count} frames
                    </span>
                    <span
                      className={
                        epPanels.length > 0
                          ? "text-[#60A5FA] font-bold"
                          : "text-neutral-500"
                      }
                    >
                      {epPanels.length > 0 ? durationStr : "Empty"}
                    </span>
                  </div>
                </button>
              );
            });
          })()
        ) : (
          <div className="rounded-xl border border-dashed border-[#2F2F2F] bg-[#0E0E0E]/60 p-3 text-[10px] text-neutral-400 font-mono">
            No episode sequence loaded yet.
          </div>
        )}
      </div>
    </aside>
  );
};

export default StoryboardSidebar;
