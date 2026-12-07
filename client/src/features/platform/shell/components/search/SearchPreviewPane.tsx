import React from "react";
import { ArrowRight, Compass, Star } from "lucide-react";
import { getProxiedImageUrl } from "@/shared/utils";
import HighlightMatch from "./HighlightMatch";
import { BADGE_CLASSES, SearchResultItem } from "./searchPanelData";

interface SearchPreviewPaneProps {
  item: SearchResultItem | null;
  query: string;
  failedImages: Record<string, boolean>;
  onImageError: (id: string) => void;
  onToggleFavorite?: (projectId: string) => void;
}

const METRIC_TONE_CLASSES: Record<
  "blue" | "emerald" | "amber" | "neutral",
  string
> = {
  blue: "text-[#60A5FA]",
  emerald: "text-[#34D399]",
  amber: "text-[#FCD34D]",
  neutral: "text-white",
};

/**
 * Clean, zero-clutter right-hand preview pane inside GlobalSearchPanel.
 * Designed to show key context, summary, and at most 2 distinct secondary shortcuts
 * alongside the main Open action without requiring vertical scrolling.
 */
export const SearchPreviewPane: React.FC<SearchPreviewPaneProps> = ({
  item,
  query,
  failedImages,
  onImageError,
  onToggleFavorite,
}) => {
  if (!item) {
    return (
      <div className="hidden lg:flex lg:w-[44%] flex-col items-center justify-center p-6 bg-[#141414] border-l border-[#2F2F2F] text-center">
        <div className="w-11 h-11 rounded-2xl bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center text-[#3B82F6] mb-3">
          <Compass className="w-5 h-5" />
        </div>
        <p className="text-sm font-bold text-white">Quick Preview</p>
        <p className="text-xs text-neutral-400 mt-1 max-w-xs leading-relaxed">
          Select or hover any item on the left to preview details and open it right away.
        </p>
      </div>
    );
  }

  const Icon = item.icon;
  const resolvedSrc =
    item.imageUrl && !failedImages[item.id]
      ? getProxiedImageUrl(item.imageUrl, item.sourceUrl)
      : null;
  const badgeCls =
    BADGE_CLASSES[item.badgeTone || "blue"] || BADGE_CLASSES.blue;
  const secondaryActions = (item.quickActions || []).slice(0, 2);

  return (
    <aside className="hidden lg:flex lg:w-[44%] flex-col justify-between bg-[#141414] border-l border-[#2F2F2F] min-h-0 overflow-hidden">
      {/* Main Preview Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5 custom-scrollbar [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-track]:bg-[#141414] [&::-webkit-scrollbar-thumb]:bg-[#3F3F46] [&::-webkit-scrollbar-thumb]:rounded-full">
        {/* Visual Preview Header: Image Cover OR Compact Icon Row */}
        {resolvedSrc ? (
          <div className="relative h-32 w-full rounded-xl overflow-hidden bg-[#0E0E0E] border border-[#2F2F2F]">
            <img
              src={resolvedSrc}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-xl opacity-30 scale-110"
            />
            <img
              src={resolvedSrc}
              alt={item.title}
              onError={() => onImageError(item.id)}
              className="relative z-10 w-full h-full object-contain object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121212]/80 via-transparent to-transparent z-10 pointer-events-none" />
            {item.isActiveContext && (
              <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-[10px] font-medium text-[#93C5FD] backdrop-blur-md">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] animate-pulse" />
                Active
              </div>
            )}
            {item.badge && (
              <span
                className={`absolute top-2.5 right-2.5 z-20 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase backdrop-blur-md ${badgeCls}`}
              >
                {item.badge}
              </span>
            )}
          </div>
        ) : null}

        {/* Title + Clean Friendly Subtitle + Status/Star */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-3 min-w-0">
            {!resolvedSrc && (
              <div className="w-10 h-10 rounded-xl bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center text-[#60A5FA] shrink-0 mt-0.5">
                <Icon className="w-4.5 h-4.5" />
              </div>
            )}
            <div className="min-w-0 space-y-0.5">
              <h3 className="text-sm sm:text-base font-bold text-white leading-snug break-words">
                <HighlightMatch text={item.title} query={query} />
              </h3>
              {item.previewSubtitle && (
                <p className="text-xs text-neutral-400 truncate">
                  {item.previewSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
            {!resolvedSrc && item.badge && (
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border uppercase ${badgeCls}`}
              >
                {item.badge}
              </span>
            )}

            {item.projectId && onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(item.projectId!)}
                title={
                  item.isFavorite ? "Remove from Favorites" : "Add to Favorites"
                }
                aria-label={
                  item.isFavorite ? "Remove from Favorites" : "Add to Favorites"
                }
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  item.isFavorite
                    ? "bg-[#F59E0B]/15 border-[#F59E0B]/40 text-[#FCD34D]"
                    : "bg-[#1E1E1E] border-[#2F2F2F] text-neutral-400 hover:text-white hover:bg-[#2A2A2A]"
                }`}
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    item.isFavorite ? "fill-[#FCD34D]" : ""
                  }`}
                />
              </button>
            )}
          </div>
        </div>

        {/* Key Details Grid (2x2) */}
        {item.previewMetrics.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {item.previewMetrics.slice(0, 4).map((metric, idx) => (
              <div
                key={`${metric.label}-${idx}`}
                className="bg-[#181818] border border-[#2A2A2A] rounded-xl px-3 py-2 min-w-0"
              >
                <p className="text-[10px] font-medium text-neutral-500 truncate">
                  {metric.label}
                </p>
                <p
                  className={`text-xs font-semibold mt-0.5 truncate ${
                    METRIC_TONE_CLASSES[metric.tone || "neutral"]
                  }`}
                >
                  {metric.value}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Friendly Summary / Dialogue Box */}
        {item.previewDescription && (
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-xl p-3 space-y-1">
            <p className="text-[10px] font-medium text-neutral-500">
              {item.previewKind === "panels"
                ? "Dialogue & Captions"
                : item.previewKind === "ai_series"
                ? "Story Premise"
                : "About"}
            </p>
            <p className="text-xs text-neutral-300 leading-relaxed line-clamp-3">
              <HighlightMatch text={item.previewDescription} query={query} />
            </p>
          </div>
        )}

        {/* Tags / Cast / Highlights */}
        {item.previewTags && item.previewTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {item.previewTags.slice(0, 6).map((tag, idx) => (
              <span
                key={`${tag}-${idx}`}
                className="px-2 py-0.5 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] text-[11px] text-neutral-300"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Symmetrical Action Dock */}
      <div className="p-3.5 border-t border-[#2F2F2F] bg-[#181818] shrink-0 space-y-2">
        <button
          type="button"
          onClick={item.onSelect}
          className="w-full h-9 px-3.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer shadow-sm"
        >
          <span className="truncate">{item.primaryActionLabel}</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>

        {secondaryActions.length > 0 && (
          <div
            className={`grid gap-2 ${
              secondaryActions.length === 1 ? "grid-cols-1" : "grid-cols-2"
            }`}
          >
            {secondaryActions.map((act) => {
              const ActIcon = act.icon;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={act.onClick}
                  className="h-8 px-2.5 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 text-[11px] font-medium text-neutral-300 hover:text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer truncate"
                >
                  {ActIcon && (
                    <ActIcon className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                  )}
                  <span className="truncate">{act.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};

export default SearchPreviewPane;
