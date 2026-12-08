import React from "react";
import { GeneratedPanel } from "@/shared/types";
import StoryboardCard from "@/features/workspace/storyboard/components/StoryboardCard";
import {
  formatDisplayEpisodeLabel,
  getSortedEpisodeGroups,
  HorizontalScrollContainer,
} from "@/features/workspace/imported-assets/components/ImportedAssetsDeck";
import { groupPanelsByEpisode } from "@/features/workspace/storyboard/utils/panelGrouping";

type ChapterGroupRecord = {
  episodeLabel: string;
  startIndex: number;
  count: number;
};

interface StoryboardChapterGroupProps {
  episodeGroups: ChapterGroupRecord[];
  selectedTimelineEp: number | "all";
  panels: GeneratedPanel[];
  allPanels?: GeneratedPanel[];
  currentPanelIndex: number;
  activePreviewTab: "video" | "timeline";
  setCurrentPanelIndex: (idx: number) => void;
  setActivePreviewTab: (tab: "video" | "timeline") => void;
  setPlaybackTime: (time: number) => void;
  isAnalyzingAll: boolean;
  analyzingPanelId: number | string | null;
  selectedPanelIds: Set<any>;
  togglePanelSelection: (id: any) => void;
  handlePanelClick: (
    idx: number,
    panelId: any,
    shiftKey: boolean,
    ctrlOrMeta: boolean
  ) => void;
  handlePanelDoubleClick: (idx: number, panelId: any) => void;
  handleShiftPanel: (idx: number, direction: "left" | "right") => void;
  handleModifySpeechText: (idx: any, value: string) => void;
  handleModifyMotion: (idx: any, value: string) => void;
  handleModifyDuration: (idx: any, value: number) => void;
  handleModifySFX: (idx: any, value: string) => void;
  handleModifyVisualDescription: (idx: any, value: string) => void;
  handleModifyNarrative: (idx: any, value: string) => void;
  handleAnalyzePanel: (panelId: any, imageUrl: string, panelIndex?: number) => void;
  handleCancelAnalysis?: () => void;
  playStoryboardAudio?: (idx: number, forcePlay?: boolean) => void;
  autoPlayAudio?: boolean;
  addNotification?: (message: string, type: any) => void;
  setPanels: React.Dispatch<React.SetStateAction<GeneratedPanel[]>>;
  fetchWithInterceptor?: typeof fetch;
  voiceActor?: string;
  speechRate?: number;
  speechPitch?: number;
  storyboardViewLayout: "scroll" | "grid";
}

export const StoryboardChapterGroup = ({
  episodeGroups,
  selectedTimelineEp,
  panels,
  allPanels,
  currentPanelIndex,
  activePreviewTab,
  setCurrentPanelIndex,
  setActivePreviewTab,
  setPlaybackTime,
  isAnalyzingAll,
  analyzingPanelId,
  selectedPanelIds,
  togglePanelSelection,
  handlePanelClick,
  handlePanelDoubleClick,
  handleShiftPanel,
  handleModifySpeechText,
  handleModifyMotion,
  handleModifyDuration,
  handleModifySFX,
  handleModifyVisualDescription,
  handleModifyNarrative,
  handleAnalyzePanel,
  handleCancelAnalysis,
  playStoryboardAudio,
  autoPlayAudio,
  addNotification,
  setPanels,
  fetchWithInterceptor,
  voiceActor,
  speechRate,
  speechPitch,
  storyboardViewLayout,
}: StoryboardChapterGroupProps) => {
  if (episodeGroups.length === 0) {
    return (
      <div className="w-full flex-1 min-h-0 flex flex-col min-w-0">
        {storyboardViewLayout === "scroll" ? (
          <HorizontalScrollContainer>
            {panels.map((panel, idx) => (
              <StoryboardCard
                key={`${panel.id}-${idx}`}
                panel={panel}
                idx={idx}
                currentPanelIndex={currentPanelIndex}
                activePreviewTab={activePreviewTab}
                setCurrentPanelIndex={setCurrentPanelIndex}
                setActivePreviewTab={setActivePreviewTab}
                setPlaybackTime={setPlaybackTime}
                analyzingPanelId={analyzingPanelId}
                isAnalyzingAll={isAnalyzingAll}
                handleShiftPanel={handleShiftPanel}
                panelsLength={panels.length}
                handleModifySpeechText={handleModifySpeechText}
                handleModifyMotion={handleModifyMotion}
                handleModifyDuration={handleModifyDuration}
                handleModifySFX={handleModifySFX}
                handleModifyVisualDescription={handleModifyVisualDescription}
                handleModifyNarrative={handleModifyNarrative}
                handleAnalyzePanel={handleAnalyzePanel}
                handleCancelAnalysis={handleCancelAnalysis}
                isSelected={selectedPanelIds.has(panel.id)}
                onToggleSelect={() => togglePanelSelection(panel.id)}
                onPanelClick={handlePanelClick}
                onPanelDoubleClick={handlePanelDoubleClick}
                playStoryboardAudio={playStoryboardAudio}
                autoPlayAudio={autoPlayAudio}
                addNotification={addNotification}
                setPanels={setPanels}
                fetchWithInterceptor={fetchWithInterceptor}
                voiceActor={voiceActor}
                speechRate={speechRate}
                speechPitch={speechPitch}
                viewLayout="scroll"
              />
            ))}
          </HorizontalScrollContainer>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(256px,1fr))] gap-3 w-full rounded-xl border border-[#2F2F2F]/80 bg-[#0E0E0E]/60 p-2.5 sm:p-3 shadow-lg">
            {panels.map((panel, idx) => (
              <StoryboardCard
                key={`${panel.id}-${idx}`}
                panel={panel}
                idx={idx}
                currentPanelIndex={currentPanelIndex}
                activePreviewTab={activePreviewTab}
                setCurrentPanelIndex={setCurrentPanelIndex}
                setActivePreviewTab={setActivePreviewTab}
                setPlaybackTime={setPlaybackTime}
                analyzingPanelId={analyzingPanelId}
                isAnalyzingAll={isAnalyzingAll}
                handleShiftPanel={handleShiftPanel}
                panelsLength={panels.length}
                handleModifySpeechText={handleModifySpeechText}
                handleModifyMotion={handleModifyMotion}
                handleModifyDuration={handleModifyDuration}
                handleModifySFX={handleModifySFX}
                handleModifyVisualDescription={handleModifyVisualDescription}
                handleModifyNarrative={handleModifyNarrative}
                handleAnalyzePanel={handleAnalyzePanel}
                handleCancelAnalysis={handleCancelAnalysis}
                isSelected={selectedPanelIds.has(panel.id)}
                onToggleSelect={() => togglePanelSelection(panel.id)}
                onPanelClick={handlePanelClick}
                onPanelDoubleClick={handlePanelDoubleClick}
                playStoryboardAudio={playStoryboardAudio}
                autoPlayAudio={autoPlayAudio}
                addNotification={addNotification}
                setPanels={setPanels}
                fetchWithInterceptor={fetchWithInterceptor}
                voiceActor={voiceActor}
                speechRate={speechRate}
                speechPitch={speechPitch}
                viewLayout="grid"
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const sortedGroups = getSortedEpisodeGroups(episodeGroups);
  const visibleGroups =
    selectedTimelineEp === "all"
      ? sortedGroups.map(({ grp, originalIdx }) => ({ grp, gIdx: originalIdx }))
      : episodeGroups[selectedTimelineEp]
      ? [
          {
            grp: episodeGroups[selectedTimelineEp],
            gIdx: selectedTimelineEp as number,
          },
        ]
      : sortedGroups.map(({ grp, originalIdx }) => ({
          grp,
          gIdx: originalIdx,
        }));

  const basePanelsList = allPanels ?? panels;
  const groupedBuckets = React.useMemo(
    () => groupPanelsByEpisode(panels, episodeGroups),
    [panels, episodeGroups]
  );

  const resolveGlobalIndex = (panel: GeneratedPanel, fallbackIdx: number) => {
    const exactIdx = basePanelsList.indexOf(panel);
    if (exactIdx !== -1) return exactIdx;
    const idIdx = basePanelsList.findIndex((p) => p.id === panel.id);
    return idIdx !== -1 ? idIdx : fallbackIdx;
  };

  return (
    <div
      className={`flex-1 w-full min-w-0 flex flex-col gap-2.5 min-h-0 ${
        visibleGroups.length > 1 || storyboardViewLayout === "grid"
          ? "lg:overflow-y-auto lg:pr-1 custom-scrollbar"
          : ""
      }`}
    >
      {visibleGroups.map(({ grp, gIdx }) => {
        const grpPanels = groupedBuckets.get(gIdx) || [];

        return (
          <div
            key={`timeline-ep-${gIdx}`}
            className={`bg-[#141414] border border-[#2F2F2F] rounded-xl p-2 space-y-2 shadow-xl flex flex-col ${
              visibleGroups.length === 1 && storyboardViewLayout === "scroll"
                ? "flex-1 min-h-0"
                : "shrink-0"
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#2F2F2F] pb-2 shrink-0">
              <div className="flex items-center gap-2">
                <div className="px-2.5 py-1 rounded-xl bg-[#3B82F6]/10 border border-[#3B82F6]/30 text-[#60A5FA] font-mono text-xs font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
                  {formatDisplayEpisodeLabel(grp.episodeLabel)}
                </div>
                <span className="text-[10px] font-mono font-bold bg-[#1A1A1A] text-neutral-300 px-2 py-0.5 rounded-lg border border-[#2F2F2F]">
                  {grpPanels.length} {grpPanels.length === 1 ? "PANEL" : "PANELS"}
                </span>
              </div>
              {isAnalyzingAll && (
                <div className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-400 text-[10px] font-bold font-mono tracking-wide animate-pulse">
                  ANALYZING ALL...
                </div>
              )}
            </div>

            {grpPanels.length === 0 ? (
              <div className="px-3 py-2.5 rounded-xl border border-dashed border-[#2F2F2F] bg-[#0E0E0E]/60 text-[11px] font-mono text-neutral-500 text-center">
                No panels added from this chapter yet — select frames in Imported Assets.
              </div>
            ) : storyboardViewLayout === "scroll" ? (
              <HorizontalScrollContainer
                className={
                  visibleGroups.length > 1 ? "h-[400px] sm:h-[415px] shrink-0" : ""
                }
              >
                {grpPanels.map((panel, localIdx) => {
                  const globalIdx = resolveGlobalIndex(panel, localIdx);
                  return (
                    <StoryboardCard
                      key={`${panel.id}-${globalIdx}`}
                      panel={panel}
                      idx={globalIdx}
                      currentPanelIndex={currentPanelIndex}
                      activePreviewTab={activePreviewTab}
                      setCurrentPanelIndex={setCurrentPanelIndex}
                      setActivePreviewTab={setActivePreviewTab}
                      setPlaybackTime={setPlaybackTime}
                      analyzingPanelId={analyzingPanelId}
                      isAnalyzingAll={isAnalyzingAll}
                      handleShiftPanel={handleShiftPanel}
                      panelsLength={panels.length}
                      handleModifySpeechText={handleModifySpeechText}
                      handleModifyMotion={handleModifyMotion}
                      handleModifyDuration={handleModifyDuration}
                      handleModifySFX={handleModifySFX}
                      handleModifyVisualDescription={
                        handleModifyVisualDescription
                      }
                      handleModifyNarrative={handleModifyNarrative}
                      handleAnalyzePanel={handleAnalyzePanel}
                      handleCancelAnalysis={handleCancelAnalysis}
                      isSelected={selectedPanelIds.has(panel.id)}
                      onToggleSelect={() => togglePanelSelection(panel.id)}
                      onPanelClick={handlePanelClick}
                      onPanelDoubleClick={handlePanelDoubleClick}
                      playStoryboardAudio={playStoryboardAudio}
                      autoPlayAudio={autoPlayAudio}
                      addNotification={addNotification}
                      setPanels={setPanels}
                      fetchWithInterceptor={fetchWithInterceptor}
                      voiceActor={voiceActor}
                      speechRate={speechRate}
                      speechPitch={speechPitch}
                      viewLayout="scroll"
                    />
                  );
                })}
              </HorizontalScrollContainer>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(256px,1fr))] gap-3 w-full rounded-xl border border-[#2F2F2F]/80 bg-[#0E0E0E]/60 p-2.5 sm:p-3 shadow-lg">
                {grpPanels.map((panel, localIdx) => {
                  const globalIdx = resolveGlobalIndex(panel, localIdx);
                  return (
                    <StoryboardCard
                      key={`${panel.id}-${globalIdx}`}
                      panel={panel}
                      idx={globalIdx}
                      currentPanelIndex={currentPanelIndex}
                      activePreviewTab={activePreviewTab}
                      setCurrentPanelIndex={setCurrentPanelIndex}
                      setActivePreviewTab={setActivePreviewTab}
                      setPlaybackTime={setPlaybackTime}
                      analyzingPanelId={analyzingPanelId}
                      isAnalyzingAll={isAnalyzingAll}
                      handleShiftPanel={handleShiftPanel}
                      panelsLength={panels.length}
                      handleModifySpeechText={handleModifySpeechText}
                      handleModifyMotion={handleModifyMotion}
                      handleModifyDuration={handleModifyDuration}
                      handleModifySFX={handleModifySFX}
                      handleModifyVisualDescription={
                        handleModifyVisualDescription
                      }
                      handleModifyNarrative={handleModifyNarrative}
                      handleAnalyzePanel={handleAnalyzePanel}
                      handleCancelAnalysis={handleCancelAnalysis}
                      isSelected={selectedPanelIds.has(panel.id)}
                      onToggleSelect={() => togglePanelSelection(panel.id)}
                      onPanelClick={handlePanelClick}
                      onPanelDoubleClick={handlePanelDoubleClick}
                      playStoryboardAudio={playStoryboardAudio}
                      autoPlayAudio={autoPlayAudio}
                      addNotification={addNotification}
                      setPanels={setPanels}
                      fetchWithInterceptor={fetchWithInterceptor}
                      voiceActor={voiceActor}
                      speechRate={speechRate}
                      speechPitch={speechPitch}
                      viewLayout="grid"
                    />
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const StoryboardEpisodeGroup = StoryboardChapterGroup;
export default StoryboardChapterGroup;
