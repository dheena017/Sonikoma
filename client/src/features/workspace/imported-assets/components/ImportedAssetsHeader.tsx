import React from"react";
import {
  Save,
  PanelLeft,
  PanelLeftClose,
  CheckSquare,
  Square,
  Scissors,
  Sparkles,
  Link2,
  Plus,
  Trash2,
  X,
  RefreshCw,
  Images,
  Search,
  ArrowDownUp,
  CheckCircle2,
  Layers,
  CircleDashed,
  ChevronDown,
  Filter,
} from"lucide-react";
import EditorHeaderFrame from"@/features/workspace/shell/components/EditorHeaderFrame";
import ImportedAssetsFilterBar, {
  AssetFilterStatus,
  AssetSortOrder,
} from"./ImportedAssetsFilterBar";

export interface ImportedAssetsHeaderProps {
  scrapedImagesLength: number;
  selectedScrapedLength: number;
  viewLayout:"scroll" |"grid";
  setViewLayout: (layout:"scroll" |"grid") => void;
  handleSelectAllToggle: () => void;
  handleClearAll: () => void;
  handleSelectOdd?: () => void;
  handleSelectEven?: () => void;
  handleInvertSelection?: () => void;
  handleAddToStoryboard?: () => void;
  handleAutoCropSelected?: () => void;
  handleCleanBubblesSelected?: () => void;
  handleBatchMergeSelected?: () => void;
  handleDeleteSelected?: () => void;
  handleCancelBatch?: () => void;
  handleSaveAssets?: () => void;
  handleReloadAssets?: () => void;
  isBatchCropping?: boolean;
  batchProgress?: { current: number; total: number } | null;
  isCleaningBubbles?: boolean;
  cleanProgress?: { current: number; total: number } | null;
  isBatchMerging?: boolean;
  isEpisodeCollapsed?: boolean;
  setIsEpisodeCollapsed?: (collapsed: boolean) => void;
  hasMultipleEpisodes?: boolean;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  filterStatus?: AssetFilterStatus;
  setFilterStatus?: (status: AssetFilterStatus) => void;
  sortOrder?:"asc" |"desc";
  setSortOrder?: (order:"asc" |"desc") => void;
  filteredCount?: number;
  inStoryboardCount?: number;
}

export default function ImportedAssetsHeader({
  scrapedImagesLength,
  selectedScrapedLength,
  viewLayout,
  setViewLayout,
  handleSelectAllToggle,
  handleClearAll,
  handleSelectOdd,
  handleSelectEven,
  handleInvertSelection,
  handleAddToStoryboard,
  handleAutoCropSelected,
  handleCleanBubblesSelected,
  handleBatchMergeSelected,
  handleDeleteSelected,
  handleCancelBatch,
  handleSaveAssets,
  handleReloadAssets,
  isBatchCropping,
  batchProgress,
  isCleaningBubbles,
  cleanProgress,
  isBatchMerging,
  isEpisodeCollapsed,
  setIsEpisodeCollapsed,
  hasMultipleEpisodes = false,
  searchQuery ="",
  setSearchQuery,
  filterStatus ="all",
  setFilterStatus,
  sortOrder ="asc",
  setSortOrder,
  filteredCount,
  inStoryboardCount = 0,
}: ImportedAssetsHeaderProps) {
  const isAllSelected =
    selectedScrapedLength > 0 && selectedScrapedLength === scrapedImagesLength;
  const isBusy = isBatchCropping || isCleaningBubbles || isBatchMerging;
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsFilterDropdownOpen(false);
      }
    };
    if (isFilterDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isFilterDropdownOpen]);

  const centerBlock = (
    <ImportedAssetsFilterBar
      searchQuery={searchQuery || ""}
      setSearchQuery={setSearchQuery || (() => {})}
      filterStatus={(filterStatus as AssetFilterStatus) || "all"}
      setFilterStatus={(setFilterStatus as any) || (() => {})}
      sortOrder={sortOrder || "asc"}
      setSortOrder={setSortOrder || (() => {})}
      viewLayout={viewLayout}
      setViewLayout={setViewLayout}
      totalAssetsCount={scrapedImagesLength}
      filteredAssetsCount={filteredCount ?? scrapedImagesLength}
      selectedCount={selectedScrapedLength}
      inStoryboardCount={inStoryboardCount ?? 0}
    />
  );

  // ──────────────────────────────────────────────────────────────────────────
  // Contextual Selection Toolbar Mode (Single-Row Obsidian Layout)
  // ──────────────────────────────────────────────────────────────────────────
  if (selectedScrapedLength > 0) {
    return (
      <EditorHeaderFrame className="rounded-xl border-[#262626] bg-[#121212] !p-2 shadow-lg">
        <div className="flex w-full items-center justify-between gap-2 flex-nowrap overflow-x-auto no-scrollbar">
          {/* Left: Selection Counter + Quick Selectors */}
          <div className="flex items-center gap-2 shrink-0 flex-nowrap">
            <div className="h-8 flex items-center gap-2 bg-[#161616] border border-[#2F2F2F] rounded-xl px-2.5 shrink-0">
              <span className="h-5 min-w-5 px-1.5 rounded-md bg-[#3B82F6] flex items-center justify-center text-white text-[11px] font-mono font-bold shadow-sm shrink-0">
                {selectedScrapedLength}
              </span>
              <span className="text-[11px] font-mono font-semibold text-neutral-200 whitespace-nowrap">
                <span className="text-neutral-400 font-normal">
                  of {scrapedImagesLength}{" "}
                </span>
                Selected
              </span>
              <button
                type="button"
                onClick={handleClearAll}
                title="Clear Selection"
                className="p-0.5 rounded-md hover:bg-[#262626] text-neutral-400 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Bulk quick selectors */}
            <div className="h-8 flex items-center gap-0.5 bg-[#161616] p-0.5 rounded-xl border border-[#262626] text-[11px] font-mono shrink-0 flex-nowrap">
              <button
                type="button"
                onClick={handleSelectAllToggle}
                className="h-7 px-2.5 rounded-lg hover:bg-[#242424] text-neutral-200 hover:text-white transition-colors cursor-pointer font-semibold whitespace-nowrap"
              >
                {isAllSelected ? "Deselect" : "All"}
              </button>
              {handleSelectOdd && (
                <button
                  type="button"
                  onClick={handleSelectOdd}
                  className="h-7 px-2 rounded-lg hover:bg-[#242424] text-neutral-400 hover:text-neutral-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Odd
                </button>
              )}
              {handleSelectEven && (
                <button
                  type="button"
                  onClick={handleSelectEven}
                  className="h-7 px-2 rounded-lg hover:bg-[#242424] text-neutral-400 hover:text-neutral-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Even
                </button>
              )}
              {handleInvertSelection && (
                <button
                  type="button"
                  onClick={handleInvertSelection}
                  className="h-7 px-2 rounded-lg hover:bg-[#242424] text-neutral-400 hover:text-neutral-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Invert
                </button>
              )}
            </div>

            {/* Busy / Progress Indicator */}
            {isBusy && (
              <div className="h-8 flex items-center gap-1.5 px-2.5 rounded-xl bg-[#192130] border border-[#3B82F6]/40 text-[#93C5FD] text-[11px] font-mono animate-pulse shrink-0">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#3B82F6]" />
                <span className="whitespace-nowrap">
                  {isBatchCropping && batchProgress
                    ? `Cropping ${batchProgress.current}/${batchProgress.total}`
                    : isCleaningBubbles && cleanProgress
                    ? `Cleaning ${cleanProgress.current}/${cleanProgress.total}`
                    : isBatchMerging
                    ? "Stitching..."
                    : "Processing..."}
                </span>
              </div>
            )}
          </div>

          {/* Right: Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
            {/* Insert / Add to Timeline Primary CTA */}
            {handleAddToStoryboard && (
              <button
                type="button"
                onClick={handleAddToStoryboard}
                disabled={isBusy}
                className="h-8 px-3 rounded-xl font-semibold text-[11px] tracking-wide transition-all flex items-center gap-1.5 border border-[#60A5FA]/30 bg-[#3B82F6] hover:bg-[#2563EB] text-white cursor-pointer active:scale-95 disabled:opacity-50 shrink-0 shadow-sm whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Add to Timeline</span>
              </button>
            )}

            {/* Auto-Crop */}
            {handleAutoCropSelected &&
              (isBatchCropping ? (
                <button
                  type="button"
                  onClick={handleCancelBatch}
                  className="h-8 px-2.5 text-[11px] font-medium flex items-center gap-1.5 bg-rose-950/70 border border-rose-500/60 hover:bg-rose-900 text-white rounded-xl cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Stop Crop</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleAutoCropSelected}
                  disabled={isBusy}
                  className="h-8 px-2.5 text-[11px] font-medium flex items-center gap-1.5 bg-[#1E1E1E] border border-[#2F2F2F] hover:bg-[#262626] hover:border-[#3F3F3F] text-neutral-200 hover:text-white rounded-xl transition-all cursor-pointer disabled:opacity-40 shrink-0 whitespace-nowrap"
                >
                  <Scissors className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                  <span>Auto-Crop</span>
                </button>
              ))}

            {/* Clean Bubbles */}
            {handleCleanBubblesSelected &&
              (isCleaningBubbles ? (
                <button
                  type="button"
                  onClick={handleCancelBatch}
                  className="h-8 px-2.5 text-[11px] font-medium flex items-center gap-1.5 bg-rose-950/70 border border-rose-500/60 hover:bg-rose-900 text-white rounded-xl cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Stop Clean</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCleanBubblesSelected}
                  disabled={isBusy}
                  className="h-8 px-2.5 text-[11px] font-medium flex items-center gap-1.5 bg-[#1E1E1E] border border-[#2F2F2F] hover:bg-[#262626] hover:border-[#3F3F3F] text-neutral-200 hover:text-white rounded-xl transition-all cursor-pointer disabled:opacity-40 shrink-0 whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                  <span>Clean Bubbles</span>
                </button>
              ))}

            {/* Batch Stitch / Merge */}
            {handleBatchMergeSelected && (
              <button
                type="button"
                onClick={handleBatchMergeSelected}
                disabled={isBusy}
                className="h-8 px-2.5 text-[11px] font-medium rounded-xl border border-[#2F2F2F] bg-[#1E1E1E] hover:bg-[#262626] hover:border-[#3F3F3F] text-neutral-200 hover:text-white flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-40 shrink-0 whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                <span>Stitch</span>
              </button>
            )}

            {/* Delete */}
            {handleDeleteSelected && (
              <button
                type="button"
                onClick={handleDeleteSelected}
                disabled={isBusy}
                title="Delete Selected Assets"
                className="h-8 px-2.5 text-[11px] font-medium rounded-xl border border-rose-500/35 bg-[#1E1E1E] hover:bg-rose-950/60 hover:border-rose-500/60 text-rose-400 hover:text-rose-200 flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-40 shrink-0 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>
      </EditorHeaderFrame>
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  // Standard Deck Header Mode (Nothing Selected)
  // ──────────────────────────────────────────────────────────────────────────
  const titleBlock = (
    <div className="flex items-center gap-2 min-w-0 shrink-0">
      {hasMultipleEpisodes && setIsEpisodeCollapsed && (
        <>
          <button
            type="button"
            onClick={() => setIsEpisodeCollapsed(!isEpisodeCollapsed)}
            title={
              isEpisodeCollapsed
                ? "Show Episode Navigator"
                : "Hide Episode Navigator"
            }
            aria-label={
              isEpisodeCollapsed
                ? "Show Episode Navigator"
                : "Hide Episode Navigator"
            }
            aria-expanded={!isEpisodeCollapsed}
            className={`h-8 px-2.5 rounded-xl text-[11px] font-bold font-mono flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 whitespace-nowrap active:scale-95 ${
              !isEpisodeCollapsed
                ? "bg-[#3B82F6]/15 border-[#3B82F6]/40 text-[#60A5FA] hover:bg-[#3B82F6]/25"
                : "bg-[#161616] border-[#2F2F2F] text-neutral-300 hover:text-white hover:border-neutral-600"
            }`}
          >
            {isEpisodeCollapsed ? (
              <PanelLeft className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <PanelLeftClose className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden xl:inline">Episodes</span>
          </button>
          <div className="h-5 w-px bg-[#2F2F2F] shrink-0" />
        </>
      )}

      <div className="h-7 w-7 rounded-lg bg-[#3B82F6] shadow-md flex items-center justify-center shrink-0">
        <Images className="h-3.5 w-3.5 text-white" />
      </div>
      <div className="flex items-center gap-2 min-w-0">
        <h3 className="text-xs font-black text-white uppercase tracking-[0.14em] font-mono truncate">
          <span className="hidden sm:inline">Imported Assets</span>
          <span className="sm:hidden">Assets</span>
        </h3>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[10px] font-bold text-[#93C5FD] font-mono shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
          <span>
            {filteredCount !== undefined && filteredCount !== scrapedImagesLength
              ? `${filteredCount}/${scrapedImagesLength}`
              : scrapedImagesLength}
          </span>
          <span className="hidden 2xl:inline">
            {" "}{scrapedImagesLength === 1 ? "Asset" : "Assets"}
          </span>
        </span>
      </div>
    </div>
  );

  const rightBlock = (
    <div className="flex items-center justify-end gap-1.5 flex-wrap xl:flex-nowrap min-w-0">
      {/* Filters & View Layout */}
      {centerBlock}

      <div className="h-4 w-px bg-neutral-800 shrink-0 hidden sm:block" />

      {/* Select All Quick Action */}
      {scrapedImagesLength > 0 && (
        <button
          type="button"
          onClick={handleSelectAllToggle}
          title={`${isAllSelected ? "Deselect all assets" : "Select all assets"} (Hold Shift + click for range)`}
          className="h-8 text-[11px] font-mono font-bold border border-[#2F2F2F] bg-[#161616] hover:bg-[#222222] hover:border-neutral-600 text-neutral-300 hover:text-white rounded-xl px-2.5 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm shrink-0 whitespace-nowrap"
        >
          <CheckSquare className="w-3.5 h-3.5 text-[#3B82F6]" />
          <span className="hidden xl:inline">{isAllSelected ? "Deselect" : "Select All"}</span>
        </button>
      )}

      {scrapedImagesLength > 0 && handleReloadAssets && (
        <button
          type="button"
          onClick={handleReloadAssets}
          title="Reload all assets"
          className="h-8 px-2.5 rounded-xl text-[11px] font-bold font-mono flex items-center gap-1.5 border border-[#2F2F2F] bg-[#161616] hover:bg-[#222222] text-neutral-300 hover:text-white hover:border-neutral-600 transition-all cursor-pointer shrink-0 whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline">Reload</span>
        </button>
      )}

      {handleSaveAssets && scrapedImagesLength > 0 && (
        <button
          type="button"
          onClick={handleSaveAssets}
          className="h-8 px-3 rounded-xl font-bold text-[11px] font-mono transition-all flex items-center gap-1.5 border border-[#60A5FA]/40 bg-[#3B82F6] hover:bg-[#2563EB] text-white cursor-pointer shadow-sm active:scale-95 shrink-0 whitespace-nowrap"
        >
          <Save className="w-3.5 h-3.5 text-white" />
          <span className="hidden sm:inline">Save</span>
        </button>
      )}
    </div>
  );

  return (
    <EditorHeaderFrame
      left={titleBlock}
      right={rightBlock}
      className="items-center gap-2 !px-3 !py-2 !flex-wrap xl:!flex-nowrap !overflow-visible"
    />
  );
}
