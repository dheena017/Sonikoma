import { normalizeLog } from "@/shared/utils/logNormalizer";
import React from "react";
import { GeneratedPanel } from "@/shared/types";
import { useBulkOperations } from "@/features/workspace/shell/hooks/useBulkImageOperations";
import { useSceneModifier } from "./useSceneModifier";
import { useCompileActions } from "./useCompileActions";

interface UseStoryboardOperationsProps {
  panels: GeneratedPanel[];
  setPanels: React.Dispatch<React.SetStateAction<GeneratedPanel[]>>;
  setCurrentPanelIndex: (idx: number) => void;
  setActivePreviewTab: (tab: "video" | "timeline") => void;
  setVideoUrl?: React.Dispatch<React.SetStateAction<string>>;
  addNotification?: (message: string, type: unknown) => void;
  targetUrl?: string;
  fetchWithInterceptor?: typeof fetch;
  selectedModel?: string;
  setConsoleLogs?: React.Dispatch<React.SetStateAction<any[]>>;
  voiceActor?: string;
  musicTheme?: string;
  narrationStyle?: string;
  audioFeedback?: any;
  enableDialogueAudio?: boolean;
  enableNarrativeAudio?: boolean;
}

export function useStoryboardOperations({
  panels,
  setPanels,
  setCurrentPanelIndex,
  setActivePreviewTab,
  setVideoUrl,
  addNotification,
  targetUrl,
  fetchWithInterceptor,
  selectedModel,
  setConsoleLogs,
  voiceActor,
  musicTheme,
  narrationStyle = "long",
  audioFeedback,
  enableDialogueAudio,
  enableNarrativeAudio,
}: UseStoryboardOperationsProps) {
  const {
    showBulkOps,
    setShowBulkOps,
    bulkDuration,
    setBulkDuration,
    bulkMotion,
    setBulkMotion,
    bulkPreset,
    setBulkPreset,
    handleBulkSetDuration,
    handleBulkSetMotion,
    handleBulkSetPreset,
  } = useBulkOperations({ setPanels, addNotification });

  const {
    handleModifySpeechText,
    handleModifyMotion,
    handleModifyDuration,
    handleShiftPanel,
    handleModifySFX,
    handleModifyVisualDescription,
    handleModifyNarrative,
  } = useSceneModifier({
    panels,
    setPanels,
    setCurrentPanelIndex,
    setConsoleLogs,
    addNotification,
    audioFeedback,
  });

  const {
    analyzingPanelId,
    isAnalyzingAll,
    isAnalyzingSelected,
    isGeneratingAudio,
    isZipping,
    handleDownloadZip,
    handleAnalyzePanel,
    handleAnalyzeAllPanels,
    handleAnalyzeSelectedPanels,
    handleGenerateAllAudio,
    handleGenerateAudioForPanel,
    handleCancelAnalysis,
  } = useCompileActions({
    panels,
    setPanels,
    setActivePreviewTab,
    setVideoUrl,
    addNotification,
    targetUrl,
    fetchWithInterceptor,
    selectedModel,
    setConsoleLogs,
    voiceActor,
    musicTheme,
    narrationStyle,
    audioFeedback,
    enableDialogueAudio,
    enableNarrativeAudio,
  });

  const handleClearTimeline = async () => {
    const confirm = (window as any).confirmAsync || window.confirm;
    const confirmClear = await confirm(
      "Are you sure you want to clear the entire timeline?",
      "Clear Timeline",
      "red"
    );
    if (confirmClear) {
      setPanels([]);
      addNotification?.("Timeline cleared", "info");
      audioFeedback?.playTick();
    }
  };

  return {
    analyzingPanelId,
    isZipping,
    showBulkOps,
    setShowBulkOps,
    bulkDuration,
    setBulkDuration,
    bulkMotion,
    setBulkMotion,
    bulkPreset,
    setBulkPreset,
    handleDownloadZip,
    handleModifySpeechText,
    handleModifyMotion,
    handleModifyDuration,
    handleShiftPanel,
    handleModifySFX,
    handleModifyVisualDescription,
    handleModifyNarrative,
    handleBulkSetDuration,
    handleBulkSetMotion,
    handleBulkSetPreset,
    handleClearTimeline,
    handleAnalyzePanel,
    handleAnalyzeAllPanels,
    handleAnalyzeSelectedPanels,
    handleGenerateAllAudio,
    handleGenerateAudioForPanel,
    isAnalyzingAll,
    isAnalyzingSelected,
    isGeneratingAudio,
    handleCancelAnalysis,
  };
}
