import React from "react";
import {
  formatDisplayEpisodeLabel,
  getSortedEpisodeGroups,
} from "./ImportedAssetsDeck";
import { ChapterRatingDisplay } from "@/features/platform/scraper/chapter-scraper/components/ChapterRatingDisplay";
import type { EpisodeGroupRecord } from "@/features/platform/projects/store/projectStoreTypes";

export type { EpisodeGroupRecord };

export interface ImportedAssetsSidebarProps {
  episodeGroups: EpisodeGroupRecord[];
  scrapedImages: string[];
  selectedEpisodeIdx: number | "all";
  setSelectedEpisodeIdx: React.Dispatch<React.SetStateAction<number | "all">>;
  episodeSearchQuery: string;
  setEpisodeSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  episodeSortAscending: boolean;
  setEpisodeSortAscending: React.Dispatch<React.SetStateAction<boolean>>;
  isEpisodeCollapsed?: boolean;
  setIsEpisodeCollapsed?: (collapsed: boolean) => void;
  selectedScraped?: string[];
  setSelectedScraped?: React.Dispatch<React.SetStateAction<string[]>>;
  setConsoleLogs?: React.Dispatch<React.SetStateAction<string[]>>;
  setLastSelectedIndex?: (idx: number | null) => void;
}

export const ImportedAssetsSidebar: React.FC<ImportedAssetsSidebarProps> = ({
  episodeGroups,
  scrapedImages,
  selectedEpisodeIdx,
  setSelectedEpisodeIdx,
  episodeSearchQuery,
  setEpisodeSearchQuery,
  episodeSortAscending,
  setEpisodeSortAscending,
  isEpisodeCollapsed = false,
  selectedScraped = [],
  setSelectedScraped,
  setConsoleLogs,
  setLastSelectedIndex,
}) => {
  if (episodeGroups.length === 0) return null;

  const rawSortedGroups = getSortedEpisodeGroups(episodeGroups);
  const sortedGroups = episodeSortAscending
    ? rawSortedGroups
    : [...rawSortedGroups].reverse();

  const filteredGroups = sortedGroups.filter(({ grp }) => {
    if (!episodeSearchQuery.trim()) return true;
    const label = formatDisplayEpisodeLabel(grp.episodeLabel).toLowerCase();
    return label.includes(episodeSearchQuery.toLowerCase());
  });

  const totalScrapedFrames = episodeGroups.reduce((acc, g) => acc + g.count, 0);

  if (isEpisodeCollapsed) {
    return null;
  }

  return (
    <aside className="relative bg-[#141414] border border-[#2F2F2F] rounded-2xl shrink-0 shadow-xl transition-all duration-300 overflow-hidden w-full lg:w-64 xl:w-[272px] lg:h-full lg:max-h-full flex flex-col p-3 gap-2.5">
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#3B82F6] via-[#60A5FA] to-[#3B82F6] opacity-80 pointer-events-none" />

      {/* Header */}
      <div className="relative flex items-center justify-between gap-2 border-b border-[#2F2F2F] pb-2.5 pt-0.5 shrink-0">
        <div className="min-w-0 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#3B82F6] shrink-0" />
          <div className="min-w-0 flex items-baseline gap-2">
            <h4 className="text-xs font-black text-white uppercase tracking-wider font-mono truncate">
              Episodes
            </h4>
            <span className="text-[10px] text-neutral-400 font-mono shrink-0">
              {episodeGroups.length} loaded
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setEpisodeSortAscending((prev) => !prev)}
            title="Toggle Sort Order"
            className="px-2 py-0.5 text-[9px] font-mono font-bold bg-[#1A1A1A] hover:bg-[#242424] text-[#60A5FA] border border-[#2F2F2F] rounded-lg transition-all cursor-pointer"
          >
            {episodeSortAscending ? "1→N" : "N→1"}
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative shrink-0">
        <input
          type="text"
          value={episodeSearchQuery}
          onChange={(e) => setEpisodeSearchQuery(e.target.value)}
          placeholder="Search episodes..."
          className="w-full bg-[#0E0E0E] border border-[#2F2F2F] rounded-xl px-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#3B82F6]/60 font-mono transition-all"
        />
        {episodeSearchQuery && (
          <button
            type="button"
            onClick={() => setEpisodeSearchQuery("")}
            className="absolute right-2.5 top-1.5 text-neutral-400 hover:text-white text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      {/* Episode Scroll List */}
      <div className="flex-1 min-h-0 max-h-[300px] lg:max-h-none overflow-y-auto overflow-x-hidden pr-0.5 space-y-1.5 custom-scrollbar">
        {/* All Episodes Button */}
        <button
          type="button"
          title={`Show all episodes — ${totalScrapedFrames} frames total`}
          onClick={() => setSelectedEpisodeIdx("all")}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-mono font-bold transition-all text-left cursor-pointer border ${
            selectedEpisodeIdx === "all"
              ? "bg-[#1A2438] border-[#3B82F6]/60 text-white"
              : "bg-[#181818] border-[#2F2F2F] text-neutral-300 hover:text-white hover:bg-[#202020]"
          }`}
        >
          <span className="truncate">All Episodes</span>
          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-[#0E0E0E] text-[#60A5FA] border border-[#2F2F2F] shrink-0">
            {totalScrapedFrames}f
          </span>
        </button>

        {/* Filtered Episode Cards */}
        {filteredGroups.map(({ grp, originalIdx }) => {
          const isSelected = selectedEpisodeIdx === originalIdx;
          const grpImages = scrapedImages.slice(
            grp.startIndex,
            grp.startIndex + grp.count
          );
          const grpSelectedCount = grpImages.filter((img) =>
            selectedScraped.includes(img)
          ).length;

          return (
            <div
              key={`ep-sidebar-${originalIdx}`}
              className={`group/ep flex flex-col gap-1.5 p-2.5 rounded-xl border transition-all ${
                isSelected
                  ? "bg-[#181E2E] border-[#3B82F6]/70 shadow-sm"
                  : "bg-[#181818]/80 border-[#262626] hover:border-[#3A3A3A] hover:bg-[#1E1E1E]"
              }`}
            >
              {/* Row 1: Full Episode Title + All/None Toggle */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedEpisodeIdx(originalIdx)}
                  title={formatDisplayEpisodeLabel(grp.episodeLabel)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <span
                    className={`block text-[11px] font-bold font-mono truncate transition-colors ${
                      isSelected
                        ? "text-[#60A5FA]"
                        : "text-neutral-200 group-hover/ep:text-white"
                    }`}
                  >
                    {formatDisplayEpisodeLabel(grp.episodeLabel)}
                  </span>
                </button>

                {setSelectedScraped && (
                  <button
                    type="button"
                    title={
                      grpSelectedCount === grp.count
                        ? "Deselect episode frames"
                        : "Select all episode frames"
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      if (grpSelectedCount === grp.count) {
                        setSelectedScraped((prev) =>
                          prev.filter((img) => !grpImages.includes(img))
                        );
                        setLastSelectedIndex?.(null);
                      } else {
                        setSelectedScraped((prev) =>
                          Array.from(new Set([...prev, ...grpImages]))
                        );
                        setConsoleLogs?.((prev) => [
                          `[GUI] Selected episode ${grp.episodeLabel}`,
                          ...prev,
                        ]);
                      }
                    }}
                    className={`px-1.5 py-0.5 text-[9px] font-mono font-bold rounded border transition-all cursor-pointer shrink-0 ${
                      grpSelectedCount === grp.count
                        ? "bg-[#3B82F6] border-[#3B82F6] text-white"
                        : "bg-[#101010] border-[#2F2F2F] hover:bg-[#3B82F6] hover:border-[#3B82F6] text-neutral-300 hover:text-white"
                    }`}
                  >
                    {grpSelectedCount === grp.count ? "None" : "All"}
                  </button>
                )}
              </div>

              {/* Row 2: Frame count + Selected badge + Likes/Rating */}
              <button
                type="button"
                onClick={() => setSelectedEpisodeIdx(originalIdx)}
                className="flex items-center justify-between gap-2 w-full text-left cursor-pointer"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] text-neutral-400 font-mono whitespace-nowrap">
                    {grp.count} frames
                  </span>
                  {grpSelectedCount > 0 && (
                    <span className="text-[9px] text-[#60A5FA] font-mono font-bold bg-[#3B82F6]/15 border border-[#3B82F6]/30 px-1.5 py-0.2 rounded whitespace-nowrap">
                      {grpSelectedCount} sel
                    </span>
                  )}
                </div>

                <div className="shrink-0 opacity-90 group-hover/ep:opacity-100 transition-opacity">
                  <ChapterRatingDisplay
                    rating={(grp as any).rating}
                    likes={(grp as any).likes}
                    views={(grp as any).views}
                    compact
                  />
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
};

export default React.memo(ImportedAssetsSidebar);
