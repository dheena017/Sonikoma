import React from"react";
import {
  Film,
  Sparkles,
  CheckSquare,
  Square,
  Scissors,
  Trash2,
  Link2,
  RefreshCw,
  Download,
  X,
  Volume2,
  PanelLeft,
  PanelLeftClose,
} from"lucide-react";
import EditorHeaderFrame from"@/features/workspace/shell/components/EditorHeaderFrame";
import StoryboardFilterBar, {
  StoryboardFilterCounts,
} from"./StoryboardFilterBar";

interface StoryboardHeaderProps {
  panelsLength: number;
  filteredCount?: number;
  selectedCount?: number;
  totalCount?: number;
  isZipping?: boolean;
  handleDownloadZip?: () => void;
  isAnalyzingAll?: boolean;
  handleAnalyzeAllPanels?: () => void;
  handleAnalyzeSelected?: () => void;
  isGeneratingAudio?: boolean;
  handleGenerateAllAudio?: () => void;
  selectAllPanels?: () => void;
  clearSelection?: () => void;
  handleSelectOdd?: () => void;
  handleSelectEven?: () => void;
  handleInvertSelection?: () => void;
  handleDeleteSelected?: () => void;
  handleAutoCropSelected?: () => void;
  handleCleanBubblesSelected?: () => void;
  handleBatchMergeSelected?: () => void;
  batchProgress?: { current: number; total: number } | null;
  cleanProgress?: { current: number; total: number } | null;
  isBatchCropping?: boolean;
  isCleaningBubbles?: boolean;
  isBatchMerging?: boolean;
  handleCancelBatch?: () => void;
  handleCancelAnalysis?: () => void;
  viewLayout?:"scroll" |"grid";
  setViewLayout?: (layout:"scroll" |"grid") => void;
  searchQuery?: string;
  setSearchQuery?: (q: string) => void;
  filterStatus?: string;
  setFilterStatus?: (status: string) => void;
  filterCounts?: StoryboardFilterCounts;
  hasEpisodeGroups?: boolean;
  isSidebarCollapsed?: boolean;
  setIsSidebarCollapsed?: (collapsed: boolean) => void;
}

export default function StoryboardHeader({
  panelsLength,
  selectedCount = 0,
  totalCount = 0,
  isZipping,
  handleDownloadZip,
  isAnalyzingAll,
  handleAnalyzeAllPanels,
  handleAnalyzeSelected,
  isGeneratingAudio,
  handleGenerateAllAudio,
  selectAllPanels,
  clearSelection,
  handleDeleteSelected,
  handleAutoCropSelected,
  handleCleanBubblesSelected,
  handleBatchMergeSelected,
  batchProgress,
  cleanProgress,
  isBatchCropping,
  isCleaningBubbles,
  isBatchMerging,
  handleCancelBatch,
  handleCancelAnalysis,
  viewLayout ="scroll",
  setViewLayout,
  filteredCount,
  searchQuery ="",
  setSearchQuery,
  filterStatus ="all",
  setFilterStatus,
  filterCounts,
  hasEpisodeGroups = false,
  isSidebarCollapsed = false,
  setIsSidebarCollapsed,
}: StoryboardHeaderProps) {
  const isFiltered =
    Boolean(searchQuery?.trim()) ||
    (filterStatus !=="all" && filterStatus !=="");
  const targetCount =
    isFiltered && filteredCount !== undefined
      ? filteredCount
      : totalCount || panelsLength;
  const isAllSelected = targetCount > 0 && selectedCount >= targetCount;
  const isBusy = isBatchCropping || isCleaningBubbles || isBatchMerging;

  const centerBlock = (
    <StoryboardFilterBar
      searchQuery={searchQuery ||""}
      setSearchQuery={setSearchQuery || (() => {})}
      filterStatus={filterStatus ||"all"}
      setFilterStatus={setFilterStatus || (() => {})}
      viewLayout={viewLayout}
      setViewLayout={setViewLayout}
      totalCount={totalCount || panelsLength}
      filteredCount={filteredCount}
      selectedCount={selectedCount}
      filterCounts={filterCounts}
    />
  );

  // When items are selected, render the unified header selection action bar
  if (selectedCount > 0) {
    const selectionLeftBlock = (
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 rounded-xl px-3 py-1.5 shadow-sm">
          <div className="h-5 w-5 rounded bg-blue-600 flex items-center justify-center text-white text-[10px] font-mono font-black shadow-sm">
            {selectedCount}
          </div>
          <span className="text-xs font-mono font-bold text-blue-300 whitespace-nowrap">
            {selectedCount} of {targetCount} {isFiltered ?"Filtered" :""}{""}
            Selected
          </span>
          {clearSelection && (
            <button
              type="button"
              onClick={clearSelection}
              title="Clear Selection"
              className="ml-1 p-0.5 rounded-md hover:bg-blue-500/20 text-blue-300 hover:text-white transition-colors duration-75 cursor-pointer [touch-action:manipulation]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Select / Deselect All */}
        <button
          type="button"
          onClick={isAllSelected ? clearSelection : selectAllPanels}
          className="px-3 py-1.5 text-[11px] font-mono font-bold rounded-xl border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 hover:border-neutral-700 text-neutral-300 hover:text-white flex items-center gap-1.5 transition-colors duration-75 cursor-pointer shadow-sm active:scale-95 active:duration-75 [touch-action:manipulation]"
        >
          {isAllSelected ? (
            <Square className="w-3.5 h-3.5 text-neutral-400" />
          ) : (
            <CheckSquare className="w-3.5 h-3.5 text-neutral-400" />
          )}
          <span>
            {isAllSelected
              ? "Deselect All"
              : isFiltered
              ? "Select All Filtered"
              : "Select All"}
          </span>
        </button>

        {/* Busy / Progress Indicator */}
        {isBusy && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-xl text-blue-300 text-xs font-mono">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
            <span>
              {isBatchCropping
                ? `Cropping ${batchProgress?.current || 0}/${
                    batchProgress?.total || selectedCount
                  }...`
                : isCleaningBubbles
                ? `Cleaning ${cleanProgress?.current || 0}/${
                    cleanProgress?.total || selectedCount
                  }...`
                : "Merging..."}
            </span>
          </div>
        )}
      </div>
    );

    const selectionRightBlock = (
      <div className="flex items-center gap-2 flex-wrap">
        {/* Analyze Selected */}
        {handleAnalyzeSelected && (
          <button
            type="button"
            onClick={handleAnalyzeSelected}
            disabled={isBusy}
            title="Analyze selected scenes"
            className="px-3 py-1.5 text-[11px] font-mono font-bold rounded-xl border border-neutral-700 bg-[#2A2A2A] hover:bg-[#333333] text-neutral-300 hover:text-white flex items-center gap-1.5 transition-colors duration-75 cursor-pointer shadow-sm active:scale-95 active:duration-75 disabled:opacity-40 [touch-action:manipulation]"
          >
            <Sparkles className="w-3.5 h-3.5 text-neutral-400" />
            <span>Analyze Selected</span>
          </button>
        )}

        {/* Auto-Crop Selected */}
        {handleAutoCropSelected && (
          <button
            type="button"
            onClick={handleAutoCropSelected}
            disabled={isBusy}
            title="Auto-crop selected scenes"
            className="px-3 py-1.5 text-[11px] font-mono font-bold rounded-xl border border-neutral-700 bg-[#2A2A2A] hover:bg-[#333333] text-neutral-300 hover:text-white flex items-center gap-1.5 transition-colors duration-75 cursor-pointer shadow-sm active:scale-95 active:duration-75 disabled:opacity-40 [touch-action:manipulation]"
          >
            <Scissors className="w-3.5 h-3.5 text-neutral-400" />
            <span>Auto Crop</span>
          </button>
        )}

        {/* Clean Bubbles */}
        {handleCleanBubblesSelected && (
          <button
            type="button"
            onClick={handleCleanBubblesSelected}
            disabled={isBusy}
            title="Clean text speech bubbles"
            className="px-3 py-1.5 text-[11px] font-mono font-bold rounded-xl border border-neutral-700 bg-[#2A2A2A] hover:bg-[#333333] text-neutral-300 hover:text-white flex items-center gap-1.5 transition-colors duration-75 cursor-pointer shadow-sm active:scale-95 active:duration-75 disabled:opacity-40 [touch-action:manipulation]"
          >
            <Sparkles className="w-3.5 h-3.5 text-neutral-400" />
            <span>Clean Bubbles</span>
          </button>
        )}

        {/* Batch Vertical Merge */}
        {handleBatchMergeSelected && selectedCount >= 2 && (
          <button
            type="button"
            onClick={handleBatchMergeSelected}
            disabled={isBusy}
            title="Stitch selected scenes vertically"
            className="px-3 py-1.5 text-[11px] font-mono font-bold rounded-xl border border-neutral-700 bg-[#2A2A2A] hover:bg-[#333333] text-neutral-300 hover:text-white flex items-center gap-1.5 transition-colors duration-75 cursor-pointer shadow-sm active:scale-95 active:duration-75 disabled:opacity-40 [touch-action:manipulation]"
          >
            <Link2 className="w-3.5 h-3.5 text-neutral-400" />
            <span>Merge ({selectedCount})</span>
          </button>
        )}

        {/* Cancel Batch Operation */}
        {isBusy && handleCancelBatch && (
          <button
            type="button"
            onClick={handleCancelBatch}
            title="Cancel Operation"
            className="px-3 py-1.5 text-[11px] font-mono font-bold rounded-xl border border-rose-500/40 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 hover:text-rose-100 flex items-center gap-1.5 transition-colors duration-75 cursor-pointer shadow-sm active:scale-95 active:duration-75 [touch-action:manipulation]"
          >
            <X className="w-3.5 h-3.5 text-rose-400" />
            <span>Cancel</span>
          </button>
        )}

        {/* Delete Selected */}
        {handleDeleteSelected && (
          <button
            type="button"
            onClick={handleDeleteSelected}
            disabled={isBusy}
            title="Delete Selected Scenes"
            className="px-3 py-1.5 text-[11px] font-mono font-bold rounded-xl border border-rose-500/40 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 hover:text-rose-100 flex items-center gap-1.5 transition-colors duration-75 cursor-pointer shadow-sm active:scale-95 active:duration-75 disabled:opacity-40 [touch-action:manipulation]"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>Delete</span>
          </button>
        )}
      </div>
    );

    return (
      <EditorHeaderFrame
        left={selectionLeftBlock}
        center={centerBlock}
        right={selectionRightBlock}
        centerClassName="order-3 w-full sm:order-none sm:w-auto sm:flex-1 sm:min-w-0 flex justify-center"
        className="!flex-wrap gap-2"
      />
    );
  }

  // Standard Mode Left Title Block
  const titleBlock = (
    <div className="flex items-center gap-2 min-w-0 shrink-0">
      {hasEpisodeGroups && setIsSidebarCollapsed && (
        <>
          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            title={
              isSidebarCollapsed
                ? "Show Sequence Navigator"
                : "Hide Sequence Navigator"
            }
            aria-label={
              isSidebarCollapsed
                ? "Show Sequence Navigator"
                : "Hide Sequence Navigator"
            }
            aria-expanded={!isSidebarCollapsed}
            className={`h-8 px-2.5 rounded-xl text-[11px] font-bold font-mono flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 whitespace-nowrap active:scale-95 ${
              !isSidebarCollapsed
                ? "bg-[#3B82F6]/15 border-[#3B82F6]/40 text-[#60A5FA] hover:bg-[#3B82F6]/25"
                : "bg-[#161616] border-[#2F2F2F] text-neutral-300 hover:text-white hover:border-neutral-600"
            }`}
          >
            {isSidebarCollapsed ? (
              <PanelLeft className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <PanelLeftClose className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden xl:inline">Sequences</span>
          </button>
          <div className="h-5 w-px bg-[#2F2F2F] shrink-0" />
        </>
      )}

      <div className="h-7 w-7 rounded-lg bg-[#3B82F6] flex items-center justify-center shrink-0 shadow-md">
        <Film className="h-3.5 w-3.5 text-white" />
      </div>
      <div className="flex items-center gap-2 min-w-0">
        <h3 className="text-xs font-black text-white uppercase tracking-[0.14em] font-mono truncate">
          Storyboard
        </h3>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[10px] font-bold text-[#93C5FD] font-mono shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
          {filteredCount !== undefined && filteredCount !== panelsLength
            ? `${filteredCount}/${panelsLength}`
            : panelsLength}{" "}
          <span className="hidden 2xl:inline">
            {panelsLength === 1 ? "Scene" : "Scenes"}
          </span>
        </span>
      </div>
    </div>
  );

  const rightBlock = (
    <div className="flex flex-wrap xl:flex-nowrap items-center justify-end gap-1.5 min-w-0">
      <div className="flex items-center shrink-0">
        {centerBlock}
      </div>

      <div className="h-4 w-px bg-neutral-800 shrink-0 hidden sm:block" />
      {/* Select All Quick Action */}
      {panelsLength > 0 && selectAllPanels && (
        <button
          type="button"
          onClick={isAllSelected ? clearSelection : selectAllPanels}
          title={
            isAllSelected
              ? "Deselect all scenes"
              : isFiltered
              ? "Select filtered scenes"
              : "Select all scenes"
          }
          className="h-8 text-[11px] font-mono font-bold border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 hover:border-neutral-700 text-neutral-300 hover:text-white rounded-xl px-2.5 flex items-center gap-1.5 transition-colors duration-75 active:scale-95 active:duration-75 cursor-pointer shadow-sm [touch-action:manipulation] whitespace-nowrap"
        >
          {isAllSelected ? (
            <Square className="w-3.5 h-3.5 text-neutral-400" />
          ) : (
            <CheckSquare className="w-3.5 h-3.5 text-neutral-400" />
          )}
          <span className="hidden xl:inline">
            {isAllSelected
              ? "Deselect"
              : isFiltered
              ? "Filtered"
              : "Select All"}
          </span>
        </button>
      )}

      {panelsLength > 0 && handleAnalyzeAllPanels && (
        <button
          type="button"
          onClick={handleAnalyzeAllPanels}
          disabled={isAnalyzingAll || isGeneratingAudio}
          title="Analyze full sequence (Vision & Script Extraction)"
          className="h-8 px-2.5 rounded-xl text-[11px] font-bold font-mono uppercase tracking-wide flex items-center gap-1.5 border border-blue-400/40 bg-[#3B82F6] hover:bg-[#2563EB] text-white shadow-md transition-colors duration-75 cursor-pointer active:scale-95 active:duration-75 disabled:opacity-50 disabled:cursor-not-allowed [touch-action:manipulation] whitespace-nowrap"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${
              isAnalyzingAll ? "animate-spin text-white" : ""
            }`}
          />
          <span className="hidden xl:inline">Analyze</span>
        </button>
      )}

      {panelsLength > 0 && handleGenerateAllAudio && (
        <button
          type="button"
          onClick={handleGenerateAllAudio}
          disabled={isGeneratingAudio || isAnalyzingAll}
          title="Generate voice narration & dialogue audio for all panels"
          className="h-8 px-2.5 rounded-xl text-[11px] font-bold font-mono uppercase tracking-wide flex items-center gap-1.5 border border-[#3B82F6]/45 bg-[#1E1E1E] hover:bg-[#2A2A2A] text-white shadow-sm transition-colors duration-75 cursor-pointer active:scale-95 active:duration-75 disabled:opacity-50 disabled:cursor-not-allowed [touch-action:manipulation] whitespace-nowrap"
        >
          <Volume2
            className={`w-3.5 h-3.5 text-[#60A5FA] ${
              isGeneratingAudio ? "animate-pulse" : ""
            }`}
          />
          <span className="hidden xl:inline">
            {isGeneratingAudio ? "Generating..." : "Audio"}
          </span>
        </button>
      )}

      {panelsLength > 0 && handleDownloadZip && (
        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={isZipping}
          title="Download ZIP"
          className="h-8 text-[11px] font-mono font-bold border border-neutral-700 bg-neutral-900/90 hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed text-neutral-300 hover:text-white rounded-xl px-2.5 flex items-center gap-1.5 transition-colors duration-75 shadow-sm active:scale-95 active:duration-75 cursor-pointer [touch-action:manipulation] whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-blue-400" />
          <span className="hidden sm:inline">
            {isZipping ? "Zipping..." : "ZIP"}
          </span>
        </button>
      )}
    </div>
  );

  return (
    <EditorHeaderFrame
      left={titleBlock}
      right={rightBlock}
      className="!flex-wrap xl:!flex-nowrap items-center gap-2 !px-3 !py-2 !overflow-visible"
    />
  );
}
