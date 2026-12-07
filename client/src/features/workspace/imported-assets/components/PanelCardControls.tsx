import React from "react";
import { Loader2, PlusCircle, Link2 } from "lucide-react";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";

interface PanelCardControlsProps {
  imgUrl: string;
  idx: number;
  scrapedImages: string[];
  mergingIndices: number[];
  handleMergeWithNext: (index: number) => Promise<void>;
  addPanelsToStoryboard: (
    urls: string[],
    currentScrapedList?: string[],
    shouldScroll?: boolean
  ) => void;
  hideMerge?: boolean;
  isInTimeline?: boolean;
}

export function PanelCardControls({
  imgUrl,
  idx,
  scrapedImages,
  mergingIndices,
  handleMergeWithNext,
  addPanelsToStoryboard,
  hideMerge = false,
  isInTimeline = false,
}: PanelCardControlsProps) {
  const isMerging = mergingIndices.includes(idx);
  const isLast = idx >= scrapedImages.length - 1;

  return (
    <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
      {/* Insert to Storyboard */}
      <Tooltip
        text={
          isInTimeline
            ? "Already in Storyboard — click to add another copy"
            : "Add this panel to your video timeline"
        }
        placement="top"
      >
        <button
          type="button"
          aria-label="Add this panel to your video timeline"
          onClick={() => {
            addPanelsToStoryboard([imgUrl]);
          }}
          className={`w-full flex items-center justify-center gap-1.5 text-xs h-8 rounded-xl font-sans font-semibold transition-all duration-150 cursor-pointer border active:scale-[0.98] ${
            isInTimeline
              ? "bg-[#181818] hover:bg-[#3B82F6] text-[#93C5FD] hover:text-white border-[#3B82F6]/35 hover:border-[#60A5FA]/50"
              : "bg-[#3B82F6] hover:bg-[#2563EB] active:bg-blue-700 text-white border-[#60A5FA]/40 shadow-sm shadow-[#3B82F6]/20"
          }`}
        >
          <PlusCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{isInTimeline ? "Add Again" : "Add to Timeline"}</span>
        </button>
      </Tooltip>

      {/* Optional standalone Merge button when hideMerge is false */}
      {!hideMerge && (
        <Tooltip
          text={
            isLast
              ? "This is the final panel in the chapter (no next frame to merge)"
              : "Stitch and merge this frame vertically with the next frame"
          }
          placement="top"
        >
          <button
            type="button"
            aria-label={
              isLast
                ? "Final panel in chapter"
                : "Stitch and merge with next frame"
            }
            onClick={() => {
              if (isLast) return;
              handleMergeWithNext(idx);
            }}
            disabled={isMerging || isLast}
            className={[
              "w-full flex items-center justify-center gap-2 text-[11px] h-8 rounded-xl font-mono font-medium tracking-wide transition-all duration-150 border",
              isLast
                ? "bg-neutral-900/30 border-neutral-800/40 text-neutral-600 cursor-not-allowed select-none opacity-40"
                : isMerging
                ? "bg-[#181818] border-[#2F2F2F] text-neutral-300 opacity-70 cursor-wait"
                : "bg-[#141414] hover:bg-[#2A2A2A] border-[#2F2F2F] hover:border-neutral-500 text-neutral-300 hover:text-white cursor-pointer active:scale-[0.98]",
            ].join(" ")}
          >
            {isMerging ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#60A5FA] shrink-0" />
            ) : (
              <Link2 className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
            )}
            <span>
              {isMerging
                ? "Merging…"
                : isLast
                ? "End of Chapter"
                : "Merge with Next"}
            </span>
          </button>
        </Tooltip>
      )}
    </div>
  );
}
