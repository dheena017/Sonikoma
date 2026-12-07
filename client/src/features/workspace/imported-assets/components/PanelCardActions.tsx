import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Trash2, X, Edit2, Link2, Loader2 } from "lucide-react";
import { NotificationType } from "@/features/platform/notifications";
import { useImageEditorStore } from "@/features/workspace/shell/hooks/useEditorState";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import { getImageEditorPath } from "@/shared/utils/workspaceNavigation";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";

interface PanelCardActionsProps {
  idx: number;
  imgUrl: string;
  /** Raw URL matching scrapedImages entries, used for selection state updates */
  rawImgUrl: string;
  scrapedImages?: string[];
  mergingIndices?: number[];
  handleMergeWithNext?: (index: number) => Promise<void>;
  setScrapedImages: React.Dispatch<React.SetStateAction<string[]>>;
  setSelectedScraped: React.Dispatch<React.SetStateAction<string[]>>;
  setConsoleLogs: React.Dispatch<React.SetStateAction<any[]>>;
  addNotification: (message: string, type: NotificationType) => void;
}

export function PanelCardActions({
  idx,
  imgUrl,
  rawImgUrl,
  scrapedImages,
  mergingIndices = [],
  handleMergeWithNext,
  setScrapedImages,
  setSelectedScraped,
  setConsoleLogs,
  addNotification,
}: PanelCardActionsProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const isMerging = mergingIndices.includes(idx);
  const isLast = scrapedImages ? idx >= scrapedImages.length - 1 : true;
  const showMerge = Boolean(handleMergeWithNext);

  // Safely open the editor with proper project-scoped route
  const handleEditClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    // 1. Tell the store which image to edit
    useImageEditorStore.setState({
      editingImageIdx: idx,
      activeTool: "adjust",
    });

    const store = useProjectStore.getState();
    const proj = store.activeProjectData?.project;
    const targetPath = getImageEditorPath({
      seriesSlug: proj?.series_slug,
      chapterSlug: proj?.chapter_slug,
      seriesTitle: proj?.title,
      chapterNumber: proj?.episode,
      projectId: store.activeProjectId,
      idx,
    });

    if ((window as any).navigateTo) {
      (window as any).navigateTo(targetPath);
    } else {
      window.history.pushState({}, "", targetPath);
      window.dispatchEvent(new Event("popstate"));
      window.dispatchEvent(new Event("locationchange"));
    }
  };

  const handleDeleteClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setShowDeleteConfirm(true);
  };

  const executeDelete = () => {
    setScrapedImages((prev) => prev.filter((_, i) => i !== idx));
    // Use rawImgUrl so we match the raw URL stored in selectedScraped
    setSelectedScraped((prev) => prev.filter((img) => img !== rawImgUrl));
    setConsoleLogs((prev) => [
      `[GUI] Deleted image #${idx + 1} from deck.`,
      ...prev,
    ]);
    addNotification(`Deleted image #${idx + 1} from deck.`, "success");
    setShowDeleteConfirm(false);
  };

  return (
    <>
      <div
        className={`grid gap-1.5 items-center w-full ${
          showMerge ? "grid-cols-3" : "grid-cols-2"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {showMerge && handleMergeWithNext && (
          <Tooltip
            text={
              isLast
                ? "Final panel in chapter (no next frame to merge)"
                : "Merge vertically with the next panel"
            }
            placement="top"
          >
            <button
              type="button"
              onClick={() => {
                if (isLast) return;
                void handleMergeWithNext(idx);
              }}
              disabled={isMerging || isLast}
              aria-label="Merge with next panel"
              className={`flex items-center justify-center gap-1 h-7.5 rounded-lg border text-[10px] font-mono font-semibold transition-all duration-150 ${
                isLast
                  ? "bg-[#141414]/40 border-[#2F2F2F]/50 text-neutral-600 cursor-not-allowed opacity-50"
                  : isMerging
                  ? "bg-[#181818] border-[#2F2F2F] text-neutral-300 cursor-wait opacity-70"
                  : "border-[#2F2F2F] bg-[#141414] hover:bg-[#2A2A2A] hover:border-neutral-500 text-neutral-300 hover:text-white active:scale-[0.98] cursor-pointer"
              }`}
            >
              {isMerging ? (
                <Loader2 className="h-3 w-3 animate-spin text-[#60A5FA] shrink-0" />
              ) : (
                <Link2 className="h-3 w-3 shrink-0 text-neutral-400" />
              )}
              <span>{isMerging ? "Wait" : "Merge"}</span>
            </button>
          </Tooltip>
        )}

        {/* NEW SAFELY WIRED EDIT BUTTON */}
        <Tooltip text="Open in Image Editor canvas" placement="top">
          <button
            type="button"
            onClick={handleEditClick}
            aria-label="Open Image Editor"
            className="flex items-center justify-center gap-1 h-7.5 rounded-lg border border-[#2F2F2F] bg-[#141414] text-[10px] font-mono font-semibold text-neutral-300 transition-all duration-150 hover:bg-[#2A2A2A] hover:text-[#60A5FA] hover:border-neutral-500 active:scale-[0.98] cursor-pointer"
          >
            <Edit2 className="h-3 w-3 shrink-0" />
            <span>Edit</span>
          </button>
        </Tooltip>

        {/* Delete button */}
        <Tooltip text="Remove panel from deck" placement="top">
          <button
            type="button"
            onClick={handleDeleteClick}
            aria-label="Remove panel from deck"
            className="flex items-center justify-center gap-1 h-7.5 rounded-lg border border-[#2F2F2F] bg-[#141414] text-[10px] font-mono font-semibold text-neutral-400 transition-all duration-150 hover:bg-rose-950/60 hover:text-rose-300 hover:border-rose-500/40 active:scale-[0.98] cursor-pointer"
          >
            <Trash2 className="h-3 w-3 shrink-0" />
            <span>Delete</span>
          </button>
        </Tooltip>
      </div>

      {showDeleteConfirm &&
        createPortal(
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
              onClick={() => setShowDeleteConfirm(false)}
            />
            <div className="relative w-full max-w-md bg-[#121212] border border-[#2F2F2F] rounded-2xl shadow-2xl overflow-hidden z-10 flex flex-col">
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#2F2F2F] bg-[#181818]">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-rose-500/10 rounded-xl text-rose-400 border border-rose-500/20">
                    <Trash2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-neutral-100 tracking-tight">
                      Delete Image?
                    </h2>
                  </div>
                </div>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="text-neutral-400 hover:text-neutral-100 bg-[#141414] hover:bg-[#2A2A2A] border border-[#2F2F2F] p-2 rounded-full cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-6 text-left">
                <p className="text-xs text-neutral-300 font-sans">
                  Are you sure you want to delete image{" "}
                  <strong>#{idx + 1}</strong>?
                </p>
              </div>
              <div className="px-6 py-4 bg-[#181818] border-t border-[#2F2F2F] flex justify-end gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-5 py-2 bg-[#141414] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-neutral-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={executeDelete}
                  className="px-6 py-2 bg-rose-600 hover:bg-rose-500 border border-rose-500/40 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  Confirm & Delete
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
