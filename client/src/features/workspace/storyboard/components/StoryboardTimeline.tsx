import React, { useState, useCallback } from "react";
import { GeneratedPanel } from "@/shared/types";
import { useStoryboardOperations } from "@/features/workspace/storyboard/hooks/useStoryboardOperations";
import { processWithConcurrency, chunkArray } from "@/shared/utils/batchUtils";
import * as api from "@/shared/api";
import { updateSelection } from "@/shared/utils/selection";

import StoryboardEmptyState from "@/features/workspace/storyboard/components/StoryboardEmptyState";
import StoryboardLoadingState from "@/features/workspace/storyboard/components/StoryboardLoadingState";
import StoryboardHeader from "@/features/workspace/storyboard/components/StoryboardHeader";
import StoryboardBulkOps from "@/features/workspace/storyboard/components/StoryboardBulkOps";
import StoryboardCard from "@/features/workspace/storyboard/components/StoryboardCard";
import StoryboardSidebar from "@/features/workspace/storyboard/components/StoryboardSidebar";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import StoryboardChapterGroup from "@/features/workspace/storyboard/components/StoryboardChapterGroup";
import DeleteConfirmModal from "@/shared/ui/modal/DeleteConfirmModal";
import StoryboardAnalysisBanner from "./StoryboardAnalysisBanner";

const AutoCropPreviewPage = React.lazy(
  () => import("@/features/workspace/auto-crop/pages/AutoCropPreviewPage")
);

type EpisodeGroupRecord = {
  episodeLabel: string;
  startIndex: number;
  count: number;
};

interface StoryboardTimelineProps {
  isLoading?: boolean;
  panels: GeneratedPanel[];
  setPanels: React.Dispatch<React.SetStateAction<GeneratedPanel[]>>;
  currentPanelIndex: number;
  setCurrentPanelIndex: (idx: number) => void;
  activePreviewTab: "video" | "timeline";
  setActivePreviewTab: (tab: "video" | "timeline") => void;
  setPlaybackTime: (time: number) => void;
  hasScrapedImages?: boolean;
  setVideoUrl?: React.Dispatch<React.SetStateAction<string>>;
  addNotification?: (message: string, type: any) => void;
  targetUrl?: string;
  fetchWithInterceptor?: typeof fetch;
  selectedModel?: string;
  setConsoleLogs?: React.Dispatch<React.SetStateAction<any[]>>;
  voiceActor?: string;
  musicTheme?: string;
  speechRate?: number;
  speechPitch?: number;
  narrationStyle?: string;
  bubbleSensitivity?: number;
  bubbleDetectionStyle?: string;
  bubbleEraseMethod?: string;
  bubbleDilation?: number;
  bubbleInpaintRadius?: number;
  cropSensitivity?: number;
  cropPaddingPx?: number;
  cropBackgroundMode?: string;
  aspectRatioLock?: string;
  minPanelAreaPct?: number;
  overlapMergeThreshold?: number;
  useLocalCV?: boolean;
  cropModel?: string;
  cropMinHeightPx?: number;
  cropCannyLow?: number;
  cropCannyHigh?: number;
  cropCloseKernelSize?: number;
  autoSplitTallStrips?: boolean;
  cropGuidance?: string;
  cropFocusMode?: string;
  playStoryboardAudio?: (idx: number, forcePlay?: boolean) => void;
  autoPlayAudio?: boolean;
  saveProject?: (customPanels?: GeneratedPanel[]) => Promise<boolean>;
  handleCancelBatch?: () => void;
  audioFeedback?: any;
  showAutoCropModal?: boolean;
  setShowAutoCropModal?: (show: boolean) => void;
  selectedPanelIds?: Set<number>;
  setSelectedPanelIds?: React.Dispatch<React.SetStateAction<Set<number>>>;
  enableDialogueAudio?: boolean;
  enableNarrativeAudio?: boolean;
  isAISeries?: boolean;
  onSynthesizeScenes?: () => void;
  isSynthesizingScenes?: boolean;
}

const StoryboardTimeline = React.memo(
  ({
    isLoading = false,
    isAISeries = false,
    onSynthesizeScenes,
    isSynthesizingScenes = false,
    panels,
    setPanels,
    currentPanelIndex,
    setCurrentPanelIndex,
    activePreviewTab,
    setActivePreviewTab,
    setPlaybackTime,
    hasScrapedImages = false,
    setVideoUrl,
    addNotification,
    targetUrl,
    fetchWithInterceptor,
    selectedModel,
    setConsoleLogs,
    voiceActor,
    musicTheme,
    speechRate = 1.0,
    speechPitch = 1.0,
    narrationStyle = "long",
    bubbleSensitivity = 50,
    bubbleDetectionStyle = "all",
    bubbleEraseMethod = "auto",
    bubbleDilation = -1,
    bubbleInpaintRadius = 3,
    cropSensitivity = 30,
    cropPaddingPx = 10,
    cropBackgroundMode = "auto",
    aspectRatioLock = "free",
    minPanelAreaPct = 2,
    overlapMergeThreshold = 20,
    useLocalCV = true,
    cropModel = "",
    cropMinHeightPx = 60,
    cropCannyLow = 20,
    cropCannyHigh = 100,
    cropCloseKernelSize = 15,
    autoSplitTallStrips = true,
    cropGuidance = "",
    cropFocusMode = "standard",
    playStoryboardAudio,
    autoPlayAudio,
    saveProject,
    handleCancelBatch,
    audioFeedback,
    showAutoCropModal,
    setShowAutoCropModal,
    selectedPanelIds: propSelectedPanelIds,
    setSelectedPanelIds: propSetSelectedPanelIds,
    enableDialogueAudio,
    enableNarrativeAudio,
  }: StoryboardTimelineProps) => {
    // ── Panel selection state ────────────────────────────────────────────────
    const [localSelectedPanelIds, setLocalSelectedPanelIds] = useState<
      Set<number>
    >(new Set());
    const selectedPanelIds = propSelectedPanelIds ?? localSelectedPanelIds;
    const setSelectedPanelIds =
      propSetSelectedPanelIds ?? setLocalSelectedPanelIds;

    const [lastSelectedIndex, setLastSelectedIndex] = useState<number | null>(
      null
    );
    const [selectedStoryboardEp, setSelectedStoryboardEp] = useState<
      number | "all"
    >("all");
    const [storyboardEpSearchQuery, setStoryboardEpSearchQuery] = useState("");
    const [storyboardEpSortAscending, setStoryboardEpSortAscending] =
      useState(true);
    const [hoveredStoryboardEpIdx, setHoveredStoryboardEpIdx] = useState<
      number | null
    >(null);
    const [storyboardViewLayout, setStoryboardViewLayout] = useState<
      "scroll" | "grid"
    >("scroll");
    const [selectedTimelineEp, setSelectedTimelineEp] = useState<
      number | "all"
    >("all");
    const [hoveredTimelineEpIdx, setHoveredTimelineEpIdx] = useState<
      number | null
    >(null);
    const [timelineEpSearchQuery, setTimelineEpSearchQuery] = useState("");
    const [timelineEpSortAscending, setTimelineEpSortAscending] =
      useState(true);
    const [isTimelineEpCollapsed, setIsTimelineEpCollapsed] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");

    const filteredPanels = React.useMemo(() => {
      return panels.filter((panel, idx) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchSpeech = panel.speech_text?.toLowerCase().includes(q);
          const matchNarrative = panel.narrative?.toLowerCase().includes(q);
          const matchVisual = panel.visual_description
            ?.toLowerCase()
            .includes(q);
          const matchSfx = panel.sfx?.toLowerCase().includes(q);
          const matchIndex = `#${idx + 1}`.includes(q) || `${idx + 1}` === q;
          if (
            !matchSpeech &&
            !matchNarrative &&
            !matchVisual &&
            !matchSfx &&
            !matchIndex
          ) {
            return false;
          }
        }

        if (filterStatus === "selected") {
          return selectedPanelIds.has(panel.id);
        }
        if (filterStatus === "unselected" || filterStatus === "not_selected") {
          return !selectedPanelIds.has(panel.id);
        }
        if (filterStatus === "with_speech") {
          return Boolean(panel.speech_text?.trim());
        }
        if (filterStatus === "without_speech") {
          return !panel.speech_text?.trim();
        }
        if (
          filterStatus === "with_narration" ||
          filterStatus === "with_narrative"
        ) {
          return Boolean(panel.narrative?.trim());
        }
        if (
          filterStatus === "without_narration" ||
          filterStatus === "without_narrative"
        ) {
          return !panel.narrative?.trim();
        }
        if (filterStatus === "with_motion") {
          return Boolean(
            panel.motion_type &&
              panel.motion_type !== "none" &&
              panel.motion_type !== "static"
          );
        }
        if (filterStatus === "without_motion") {
          return (
            !panel.motion_type ||
            panel.motion_type === "none" ||
            panel.motion_type === "static"
          );
        }
        if (filterStatus === "with_sfx") {
          return Boolean(panel.sfx?.trim());
        }
        if (filterStatus === "without_sfx") {
          return !panel.sfx?.trim();
        }
        if (filterStatus === "with_audio") {
          return Boolean(
            (panel as any).audio_url ||
              (panel as any).dialogue_audio_url ||
              (panel as any).narrative_audio_url
          );
        }
        if (filterStatus === "without_audio") {
          return !(
            (panel as any).audio_url ||
            (panel as any).dialogue_audio_url ||
            (panel as any).narrative_audio_url
          );
        }

        return true;
      });
    }, [panels, searchQuery, filterStatus, selectedPanelIds]);

    const filterCounts = React.useMemo(() => {
      let speech = 0;
      let narration = 0;
      let motion = 0;
      let sfx = 0;
      let audio = 0;
      for (const p of panels) {
        if (p.speech_text?.trim()) speech++;
        if (p.narrative?.trim()) narration++;
        if (
          p.motion_type &&
          p.motion_type !== "none" &&
          p.motion_type !== "static"
        )
          motion++;
        if (p.sfx?.trim()) sfx++;
        if (
          (p as any).audio_url ||
          (p as any).dialogue_audio_url ||
          (p as any).narrative_audio_url
        )
          audio++;
      }
      const total = panels.length;
      return {
        speech,
        withoutSpeech: Math.max(0, total - speech),
        narration,
        withoutNarration: Math.max(0, total - narration),
        motion,
        withoutMotion: Math.max(0, total - motion),
        sfx,
        withoutSfx: Math.max(0, total - sfx),
        audio,
        withoutAudio: Math.max(0, total - audio),
      };
    }, [panels]);

    const handlePanelClick = useCallback(
      (
        idx: number,
        panelId: number,
        shiftKey: boolean,
        ctrlOrMeta: boolean
      ) => {
        if (shiftKey && lastSelectedIndex !== null) {
          const lo = Math.min(lastSelectedIndex, idx);
          const hi = Math.max(lastSelectedIndex, idx);
          const rangeIds = panels.slice(lo, hi + 1).map((p) => p.id);
          setSelectedPanelIds(
            (prev) =>
              updateSelection(prev, {
                type: "range",
                items: rangeIds,
              }) as Set<number>
          );
        } else if (ctrlOrMeta) {
          setSelectedPanelIds(
            (prev) =>
              updateSelection(prev, {
                type: "toggle",
                item: panelId,
              }) as Set<number>
          );
          setLastSelectedIndex(idx);
        } else {
          // Single-click (no modifiers): jump the monitor to this panel in Storyboard Live view
          setLastSelectedIndex(idx);
          setCurrentPanelIndex(idx);
          setActivePreviewTab("timeline");
        }
      },
      [
        lastSelectedIndex,
        panels,
        setSelectedPanelIds,
        setCurrentPanelIndex,
        setActivePreviewTab,
      ]
    );

    const handlePanelDoubleClick = useCallback(
      (idx: number, panelId: number) => {
        setSelectedPanelIds(
          (prev) =>
            updateSelection(prev, {
              type: "double",
              item: panelId,
            }) as Set<number>
        );
        setLastSelectedIndex(idx);
      },
      [setSelectedPanelIds]
    );

    const [isBatchCropping, setIsBatchCropping] = useState(false);
    const [isCleaningBubbles, setIsCleaningBubbles] = useState(false);
    const [isBatchMerging, setIsBatchMerging] = useState(false);

    const [isBatchMagicProcessing, setIsBatchMagicProcessing] = useState(false);
    const [batchMagicProgress, setBatchMagicProgress] = useState<{
      current: number;
      total: number;
    } | null>(null);

    const handleBatchMagicMotion = async () => {
      if (selectedPanelIds.size === 0) {
        addNotification?.(
          "Please select at least one panel to apply Batch Magic Motion.",
          "info"
        );
        return;
      }

      const selectedIds = Array.from(selectedPanelIds);
      const targetPanels = panels.filter((p) => selectedPanelIds.has(p.id));

      const missingText = targetPanels.some((p) => !p.speech_text?.trim());
      if (missingText) {
        addNotification?.(
          "Some selected panels are missing Dialogue Subtitle text. All panels must have text to align audio sync.",
          "warning"
        );
        return;
      }

      setIsBatchMagicProcessing(true);
      setBatchMagicProgress({ current: 0, total: targetPanels.length });
      addNotification?.(
        `Starting Batch Magic Motion on ${selectedIds.length} panels...`,
        "info"
      );

      let completed = 0;
      const chunks = chunkArray(targetPanels, 3); // process in chunks of 3 max to prevent rate-limiting or memory issues
      const activeFetch = fetchWithInterceptor || fetch;

      try {
        for (const chunk of chunks) {
          await Promise.all(
            chunk.map(async (panel) => {
              try {
                // 1. Separate Layers
                const layerRes = await activeFetch(
                  `/api/v1/images/process-layers/${panel.id}`,
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ url: panel.image_url }),
                  }
                );
                const layerData = await layerRes.json();
                let layersObj = null;
                if (layerData.success && layerData.layers) {
                  layersObj = {
                    background_url: layerData.layers.background_url,
                    character_url: layerData.layers.character_url,
                    text_url: layerData.layers.text_url,
                    bg_visible: true,
                    char_visible: true,
                    text_visible: true,
                  };
                }

                // 2. Generate Audio TTS
                const ttsRes = await api.generateTts(activeFetch, {
                  panel_id: panel.id,
                  text: panel.speech_text,
                  dialogue_list: [panel.speech_text],
                  target_duration:
                    panel.duration && panel.duration > 0
                      ? panel.duration
                      : undefined,
                  voice: voiceActor || undefined,
                  speech_rate: speechRate,
                  speech_pitch: speechPitch,
                });
                let audioUrl = null;
                if (ttsRes && ttsRes.success && ttsRes.audio_url) {
                  audioUrl = ttsRes.audio_url;
                } else if (ttsRes && ttsRes.success && ttsRes.audio_base64) {
                  audioUrl = `data:${ttsRes.mime_type || "audio/mpeg"};base64,${
                    ttsRes.audio_base64
                  }`;
                }

                // Capture actual audio duration for precise timing sync
                const audioDuration: number =
                  ttsRes &&
                  ttsRes.duration_actual_s &&
                  ttsRes.duration_actual_s > 0
                    ? Math.round(ttsRes.duration_actual_s * 10) / 10
                    : 0;

                // 3. Dialogue Sync Alignment
                let syncMapObj = null;
                if (audioUrl) {
                  const ocr_texts = panel.speech_text
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const alignData = await api.alignDialogue(
                    activeFetch,
                    String(panel.id),
                    {
                      audio_url: audioUrl,
                      ocr_texts:
                        ocr_texts.length > 0 ? ocr_texts : [panel.speech_text],
                    }
                  );
                  if (alignData.success && alignData.dialogue_map) {
                    syncMapObj = {
                      dialogue_map: alignData.dialogue_map,
                      audio_peaks: alignData.audio_peaks || [],
                      peaks_fps: alignData.peaks_fps,
                    };
                  }
                }

                // Update this panel state incrementally.
                // - TIMING: sync to actual audio duration (never estimate).
                // - CAM MOTION: preserve the AI-decided motion from "Analyze Image".
                //   Only fall back to "zoom_in" when the panel has no motion set yet.
                setPanels((prev) =>
                  prev.map((p) =>
                    p.id === panel.id
                      ? {
                          ...p,
                          // Preserve AI-decided motion; only default if completely unset
                          motion_type:
                            p.motion_type && p.motion_type.trim().length > 0
                              ? p.motion_type
                              : "",
                          // Sync timing to actual audio length
                          duration:
                            audioDuration > 0 ? audioDuration : p.duration,
                          audio_url: audioUrl || p.audio_url,
                          layers: layersObj || p.layers,
                          syncMap: syncMapObj || p.syncMap,
                        }
                      : p
                  )
                );
              } catch (err) {
                console.error(
                  `[Batch Magic] Failed for panel #${panel.id}:`,
                  err
                );
              } finally {
                completed++;
                setBatchMagicProgress({
                  current: completed,
                  total: targetPanels.length,
                });
              }
            })
          );
        }

        addNotification?.(
          `Batch Magic Motion successfully completed on ${targetPanels.length} panels!`,
          "success"
        );
      } catch (err: any) {
        console.error("[Batch Magic] Critical error:", err);
      } finally {
        setIsBatchMagicProcessing(false);
        setBatchMagicProgress(null);
        clearSelection();
      }
    };

    const [cropProgress, setCropProgress] = useState<{
      current: number;
      total: number;
    } | null>(null);
    const [cleanProgress, setCleanProgress] = useState<{
      current: number;
      total: number;
    } | null>(null);

    const togglePanelSelection = useCallback(
      (id: number) => {
        setSelectedPanelIds((prev) => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id);
          else next.add(id);
          return next;
        });
      },
      [setSelectedPanelIds]
    );

    const isFilterActive =
      Boolean(searchQuery?.trim()) ||
      (filterStatus !== "all" && filterStatus !== "");

    const areAllFilteredSelected = React.useMemo(() => {
      const target = isFilterActive ? filteredPanels : panels;
      if (target.length === 0) return false;
      return target.every((p) => selectedPanelIds.has(p.id));
    }, [isFilterActive, filteredPanels, panels, selectedPanelIds]);

    const selectAllPanels = useCallback(() => {
      const target = isFilterActive ? filteredPanels : panels;
      if (target.length === 0) return;

      if (areAllFilteredSelected) {
        setSelectedPanelIds((prev) => {
          const next = new Set(prev);
          target.forEach((p) => next.delete(p.id));
          return next;
        });
      } else {
        setSelectedPanelIds((prev) => {
          const next = new Set(prev);
          target.forEach((p) => next.add(p.id));
          return next;
        });
      }
    }, [
      isFilterActive,
      filteredPanels,
      panels,
      areAllFilteredSelected,
      setSelectedPanelIds,
    ]);

    const clearSelection = useCallback(() => {
      setSelectedPanelIds(new Set());
    }, []);

    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    React.useEffect(() => {
      const container = document.getElementById("main-scroll-container");
      if (showDeleteConfirm) {
        document.body.style.overflow = "hidden";
        if (container) container.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
        if (container) container.style.overflow = "";
      }
      return () => {
        document.body.style.overflow = "";
        if (container) container.style.overflow = "";
      };
    }, [showDeleteConfirm]);

    const executeDeleteSelected = async () => {
      const remainingPanels = panels.filter((p) => !selectedPanelIds.has(p.id));
      setPanels(remainingPanels);
      clearSelection();
      addNotification?.(
        `Deleted ${selectedPanelIds.size} selected panel(s). Unsaved changes — click "Save Project" to save.`,
        "warning"
      );
    };

    const handleDeleteSelected = () => {
      if (selectedPanelIds.size === 0) return;
      setShowDeleteConfirm(true);
    };

    const handleBulkModifyDuration = (val: number) => {
      if (selectedPanelIds.size === 0) return;
      setPanels((prev) =>
        prev.map((p) =>
          selectedPanelIds.has(p.id) ? { ...p, duration: val } : p
        )
      );
      addNotification?.(
        `Set duration of selected panels to ${val}s`,
        "success"
      );
    };

    const handleBulkModifyMotion = (val: string) => {
      if (selectedPanelIds.size === 0) return;
      setPanels((prev) =>
        prev.map((p) =>
          selectedPanelIds.has(p.id) ? { ...p, motion_type: val } : p
        )
      );
      addNotification?.(
        `Set motion style of selected panels to '${val}'`,
        "success"
      );
    };

    const handleCleanBubblesSelected = async () => {
      if (selectedPanelIds.size === 0) return;
      const selectedIds = Array.from(selectedPanelIds);
      const targetPanels = panels.filter((p) => selectedPanelIds.has(p.id));

      setIsCleaningBubbles(true);
      setCleanProgress({ current: 0, total: targetPanels.length });
      setConsoleLogs?.((prev) => [
        `[Speech Bubbles] Starting clean bubbles on ${selectedIds.length} timeline panels...`,
        ...prev,
      ]);

      let successCount = 0;
      let errorCount = 0;
      const activeFetch = fetchWithInterceptor || fetch;

      try {
        const chunks = chunkArray(targetPanels, 8);
        let completed = 0;

        await processWithConcurrency(chunks, 4, async (chunkPanels) => {
          try {
            const data = await api.removeSpeechBubblesBatch(activeFetch, {
              urls: chunkPanels.map((p) => p.image_url),
              method: bubbleEraseMethod,
              sensitivity: bubbleSensitivity,
              detection_style: bubbleDetectionStyle,
              dilation: bubbleDilation,
              inpaint_radius: bubbleInpaintRadius,
            });

            if (data.success && data.results) {
              setPanels((prev) =>
                prev.map((p) => {
                  const updatedResult = data.results.find(
                    (r: any) => r.url === p.image_url
                  );
                  if (
                    updatedResult &&
                    updatedResult.success &&
                    updatedResult.new_url
                  ) {
                    return { ...p, image_url: updatedResult.new_url };
                  }
                  return p;
                })
              );
              successCount += data.results.filter((r: any) => r.success).length;
              errorCount += data.results.filter((r: any) => !r.success).length;
            } else {
              throw new Error(data.message || "Removal failed");
            }
          } catch (err: any) {
            console.error(`[Speech Bubbles] Error for chunk:`, err);
            errorCount += chunkPanels.length;
          } finally {
            completed += chunkPanels.length;
            setCleanProgress({
              current: completed,
              total: targetPanels.length,
            });
          }
        });

        if (successCount > 0) {
          addNotification?.(
            `Cleaned speech bubbles for ${successCount} panel(s).`,
            "success"
          );
          setConsoleLogs?.((prev) => [
            `[Speech Bubbles] Completed cleaning speech bubbles. Success: ${successCount}, Errors: ${errorCount}`,
            ...prev,
          ]);
        } else {
          addNotification?.(
            "Failed to clean speech bubbles for selected panels.",
            "error"
          );
        }
      } catch (err: any) {
        console.error("[Speech Bubbles] Critical error:", err);
      } finally {
        setIsCleaningBubbles(false);
        setCleanProgress(null);
        clearSelection();
      }
    };

    // ── Interactive Auto-Crop Preview & Confirmation ─────────────────────────
    const [showAutoCropPreview, setShowAutoCropPreview] = useState(false);

    const handleAutoCropSelected = () => {
      if (selectedPanelIds.size === 0) {
        addNotification?.(
          "Please select storyboard panels to auto-crop.",
          "info"
        );
        return;
      }
      setShowAutoCropPreview(true);
    };

    const handleConfirmTimelineAutoCrop = (
      confirmedMap?: Record<string, string[]>
    ) => {
      setShowAutoCropPreview(false);
      if (confirmedMap && Object.keys(confirmedMap).length > 0) {
        let nextId = Math.max(...panels.map((p) => Number(p.id) || 0), 0) + 1;
        const updatedPanels = panels.flatMap((p) => {
          if (!selectedPanelIds.has(p.id)) return [p];
          const slices = confirmedMap[p.image_url];
          if (slices && slices.length > 0) {
            return slices.map((sliceUrl) => ({
              ...p,
              id: nextId++,
              image_url: sliceUrl,
            }));
          }
          return [p];
        });
        setPanels(updatedPanels);
        clearSelection();
        addNotification?.(
          "Successfully auto-cropped storyboard panels!",
          "success"
        );
        audioFeedback?.playSuccess?.();
      } else {
        void handleDirectTimelineAutoCrop();
      }
    };

    const handleDirectTimelineAutoCrop = async () => {
      if (selectedPanelIds.size === 0) return;
      const selectedIds = Array.from(selectedPanelIds);
      const targetPanels = panels.filter((p) => selectedPanelIds.has(p.id));

      setIsBatchCropping(true);
      setCropProgress({ current: 0, total: targetPanels.length });
      setConsoleLogs?.((prev) => [
        `[Auto Cropper] Starting auto-crop on ${selectedIds.length} timeline panels...`,
        ...prev,
      ]);

      const activeFetch = fetchWithInterceptor || fetch;
      let nextId = Math.max(...panels.map((p) => Number(p.id) || 0), 0) + 1;

      try {
        let successCount = 0;
        let completed = 0;
        const errors: string[] = [];

        const chunks = chunkArray(targetPanels, 8);

        const results = await processWithConcurrency(
          chunks,
          4,
          async (chunkPanels) => {
            const chunkMap = new Map<number, GeneratedPanel[]>();
            try {
              const data = await api.detectPanelsBatch(activeFetch, {
                urls: chunkPanels.map((p) => p.image_url),
                sensitivity: cropSensitivity,
                backgroundColorMode: cropBackgroundMode,
                aspectRatio: aspectRatioLock,
                minAreaPct: minPanelAreaPct / 100.0,
                mergeThreshold: overlapMergeThreshold,
                strategy: useLocalCV ? "local-cv" : "balanced",
                model: cropModel,
                cannyLow: cropCannyLow,
                cannyHigh: cropCannyHigh,
                closeKernelSize: cropCloseKernelSize,
                minHeightPx: cropMinHeightPx,
                autoSplit: autoSplitTallStrips,
                guidanceInstructions: cropGuidance,
                focusMode: cropFocusMode,
              });

              if (data.success && data.results) {
                for (const result of data.results) {
                  const originalPanel = chunkPanels.find(
                    (p) => p.image_url === result.url
                  );
                  if (!originalPanel) continue;

                  const newSubPanels: GeneratedPanel[] = [];
                  if (
                    result.success &&
                    Array.isArray(result.data?.panels) &&
                    result.data.panels.length > 0
                  ) {
                    const rawBoxes = result.data.panels;
                    let sliceUrls: string[] = [];

                    try {
                      const sliceRes = await api.cropLongPanels(activeFetch, {
                        url: originalPanel.image_url,
                        panels: rawBoxes,
                        bleed_guard_px: 5,
                        background_mode: cropBackgroundMode || "auto",
                        output_format: "webp",
                        quality: 90,
                      });

                      if (
                        sliceRes &&
                        sliceRes.success &&
                        Array.isArray(sliceRes.slices) &&
                        sliceRes.slices.length > 0
                      ) {
                        sliceUrls = sliceRes.slices
                          .sort((a: any, b: any) => a.index - b.index)
                          .map((s: any) => s.url);
                      }
                    } catch (sliceErr) {
                      console.warn(
                        "[Auto Cropper Timeline] Batch slicing fallback:",
                        sliceErr
                      );
                    }

                    if (sliceUrls.length === 0) {
                      sliceUrls = rawBoxes.map(
                        (b: any) => b.croppedUrl || originalPanel.image_url
                      );
                    }

                    for (let i = 0; i < sliceUrls.length; i++) {
                      newSubPanels.push({
                        ...originalPanel,
                        id: nextId++,
                        image_url: sliceUrls[i],
                      });
                    }
                    successCount++;
                  } else {
                    newSubPanels.push(originalPanel);
                  }
                  chunkMap.set(originalPanel.id, newSubPanels);
                }
              } else {
                chunkPanels.forEach((p) => chunkMap.set(p.id, [p]));
              }
            } catch (err: any) {
              console.error(`[Auto Cropper] Failed for chunk:`, err);
              chunkPanels.forEach((p) => chunkMap.set(p.id, [p]));
              errors.push(err.message || "Failed to process chunk");
            } finally {
              completed += chunkPanels.length;
              setCropProgress({
                current: completed,
                total: targetPanels.length,
              });
            }
            return chunkMap;
          }
        );

        const updatedPanelsMap = new Map<number, GeneratedPanel[]>();
        for (const chunkMap of results) {
          if (!chunkMap) continue; // skip failed chunks
          for (const [id, newPanelsList] of chunkMap.entries()) {
            updatedPanelsMap.set(id, newPanelsList);
          }
        }

        const updatedPanels = panels.flatMap((p) => {
          if (!selectedPanelIds.has(p.id)) return [p];
          return updatedPanelsMap.get(p.id) || [p];
        });

        setPanels(updatedPanels);

        if (errors.length > 0) {
          addNotification?.(
            `Auto-crop completed with ${errors.length} error(s). Check console.`,
            "error"
          );
          setConsoleLogs?.((prev) => [
            `[Auto Cropper] Finished auto-cropping with errors.`,
            ...prev,
          ]);
        } else {
          addNotification?.(
            `Auto-cropped selected timeline panels!`,
            "success"
          );
          setConsoleLogs?.((prev) => [
            `[Auto Cropper] Finished auto-cropping panels. Slices replaced.`,
            ...prev,
          ]);
        }
      } catch (err: any) {
        console.error("[Auto Cropper] Critical error:", err);
        addNotification?.(
          `Critical error during auto-crop: ${err.message}`,
          "error"
        );
      } finally {
        setIsBatchCropping(false);
        setCropProgress(null);
        clearSelection();
      }
    };

    const handleBatchMergeSelected = async () => {
      if (selectedPanelIds.size < 2) {
        addNotification?.(
          "Select at least 2 panels to stitch together",
          "info"
        );
        return;
      }

      const selectedIds = Array.from(selectedPanelIds);
      const sortedSelectedPanels = panels.filter((p) =>
        selectedPanelIds.has(p.id)
      );
      const urls = sortedSelectedPanels.map((p) => p.image_url);

      setIsBatchMerging(true);
      setConsoleLogs?.((prev) => [
        `[Stitch Generator] Merging ${urls.length} timeline panels vertically...`,
        ...prev,
      ]);

      const activeFetch = fetchWithInterceptor || fetch;

      try {
        const data = await api.mergeImages(activeFetch, {
          urls: urls,
          layout: "vertical",
          spacing: 0,
          spacingColor: "white",
          scaleToFit: true,
          alignMode: "center",
          padding: 0,
        });

        if (data.url) {
          const firstPanelIdx = panels.findIndex((p) =>
            selectedPanelIds.has(p.id)
          );
          const firstPanel = panels[firstPanelIdx];

          const nextId = Math.max(...panels.map((p) => Number(p.id) || 0), 0) + 1;
          const stitchedPanel: GeneratedPanel = {
            ...firstPanel,
            id: nextId,
            image_url: data.url,
            speech_text: sortedSelectedPanels
              .map((p) => p.speech_text)
              .filter(Boolean)
              .join(" \n "),
            sfx: sortedSelectedPanels
              .map((p) => p.sfx)
              .filter(Boolean)
              .join(" | "),
            duration: sortedSelectedPanels.reduce(
              (sum, p) => sum + (p.duration ?? 0),
              0
            ),
          };

          setPanels((prev) => {
            const filtered = prev.filter((p) => !selectedPanelIds.has(p.id));
            filtered.splice(
              firstPanelIdx === -1 ? 0 : firstPanelIdx,
              0,
              stitchedPanel
            );
            return filtered;
          });

          setConsoleLogs?.((prev) => [
            `[Stitch Generator] ✓ Timeline stitching completed! URL: ${data.url}`,
            ...prev,
          ]);
          addNotification?.(
            "Stitched selected timeline panels successfully!",
            "success"
          );
        }
      } catch (err: any) {
        console.error("[Stitch Generator] Stitch failed:", err);
        addNotification?.(`Merge failed: ${err.message}`, "error");
      } finally {
        setIsBatchMerging(false);
        clearSelection();
      }
    };

    // ────────────────────────────────────────────────────────────────────────

    const {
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
      isAnalyzingAll,
      isAnalyzingSelected,
      isGeneratingAudio,
      handleCancelAnalysis,
    } = useStoryboardOperations({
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
      narrationStyle,
      audioFeedback,
      enableDialogueAudio,
      enableNarrativeAudio,
    });

    if (panels.length === 0) {
      const activeScraped =
        useProjectStore.getState().activeProjectData?.scrapedImages || [];
      const handleAddAllScraped = () => {
        if (activeScraped.length === 0) return;
        const initialPanels = activeScraped.map(
          (imgUrl: string, idx: number) => ({
            id: idx + 1,
            panel_index: idx,
            image_url: imgUrl,
            original_url: imgUrl,
            prompt: `Scene ${idx + 1}`,
            speech_text: "",
            narrative: "",
            sfx: "",
            duration: 0,
            motion_type: "",
          })
        );
        setPanels(initialPanels as any);
        addNotification?.(
          `Added ${activeScraped.length} scene(s) to timeline!`,
          "success"
        );
      };

      return (
        <div
          id="panels_timeline_section"
          className="w-full min-w-0 min-h-[160px] lg:flex-1 lg:min-h-0 rounded-2xl border border-[#2F2F2F] bg-[#121212] p-2.5 sm:p-3 space-y-2.5 shadow-xl flex flex-col relative overflow-hidden text-left"
        >
          <StoryboardHeader
            panelsLength={0}
            viewLayout={storyboardViewLayout}
            setViewLayout={setStoryboardViewLayout}
          />
          {isLoading ? (
            <StoryboardLoadingState />
          ) : (
            <StoryboardEmptyState
              hasScrapedImages={hasScrapedImages || activeScraped.length > 0}
              scrapedCount={activeScraped.length}
              onAddAllToStoryboard={
                activeScraped.length > 0 ? handleAddAllScraped : undefined
              }
              isAISeries={isAISeries}
              onSynthesizeScenes={onSynthesizeScenes}
              isSynthesizingScenes={isSynthesizingScenes}
            />
          )}
        </div>
      );
    }

    const selectedCount = selectedPanelIds.size;

    return (
      <div
        id="panels_timeline_section"
        className="w-full min-w-0 min-h-[160px] lg:flex-1 lg:min-h-0 rounded-2xl border border-[#2F2F2F] bg-[#121212] p-2.5 sm:p-3 space-y-2 transition-all relative shadow-xl flex flex-col overflow-hidden text-left"
      >
        <StoryboardAnalysisBanner
          isAnalyzingAll={isAnalyzingAll}
          handleCancelAnalysis={handleCancelAnalysis}
        />
        <StoryboardHeader
          showBulkOps={showBulkOps}
          setShowBulkOps={setShowBulkOps}
          isZipping={isZipping}
          panelsLength={panels.length}
          filteredCount={filteredPanels.length}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filterStatus={filterStatus}
          setFilterStatus={setFilterStatus}
          viewLayout={storyboardViewLayout}
          setViewLayout={setStoryboardViewLayout}
          selectedCount={selectedCount}
          totalCount={panels.length}
          filterCounts={filterCounts}
          handleDownloadZip={handleDownloadZip}
          isAnalyzingAll={isAnalyzingAll || isAnalyzingSelected}
          handleAnalyzeAllPanels={handleAnalyzeAllPanels}
          handleAnalyzeSelected={() => {
            handleAnalyzeSelectedPanels(Array.from(selectedPanelIds));
          }}
          isGeneratingAudio={isGeneratingAudio}
          handleGenerateAllAudio={handleGenerateAllAudio}
          selectAllPanels={selectAllPanels}
          clearSelection={clearSelection}
          handleDeleteSelected={handleDeleteSelected}
          handleAutoCropSelected={handleAutoCropSelected}
          handleCleanBubblesSelected={handleCleanBubblesSelected}
          handleBatchMergeSelected={handleBatchMergeSelected}
          cleanProgress={cleanProgress}
          isBatchCropping={isBatchCropping}
          isCleaningBubbles={isCleaningBubbles}
          isBatchMerging={isBatchMerging}
          handleCancelBatch={handleCancelBatch}
          handleCancelAnalysis={handleCancelAnalysis}
        />

        {/* Bulk Operations Menu */}
        {showBulkOps && (
          <StoryboardBulkOps
            bulkDuration={bulkDuration}
            setBulkDuration={setBulkDuration}
            handleBulkSetDuration={handleBulkSetDuration}
            bulkMotion={bulkMotion}
            setBulkMotion={setBulkMotion}
            handleBulkSetMotion={handleBulkSetMotion}
            bulkPreset={bulkPreset}
            setBulkPreset={setBulkPreset}
            handleBulkSetPreset={handleBulkSetPreset}
            handleClearTimeline={handleClearTimeline}
            selectedCount={selectedCount}
            isBatchMagicProcessing={isBatchMagicProcessing}
            batchMagicProgress={batchMagicProgress}
            handleBatchMagicMotion={handleBatchMagicMotion}
          />
        )}

        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto custom-scrollbar">
          {filteredPanels.length === 0 && panels.length > 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center space-y-3 font-mono">
            <p className="text-neutral-400 text-xs">
              No scenes match your search or filter
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setFilterStatus("all");
              }}
              className="px-3 py-1.5 rounded-xl bg-[#2A2A2A] hover:bg-[#333333] border border-[#3B82F6]/40 text-[#60A5FA] text-xs font-bold hover:bg-[#3B82F6]/20 transition-colors duration-75 active:scale-95 active:duration-75 [touch-action:manipulation] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          (() => {
            const episodeGroups =
              ((window as any).__scrapeEpisodeGroups as EpisodeGroupRecord[]) ||
              [];

            if (episodeGroups.length === 0) {
              return (
                <div className="w-full min-w-0">
                  <StoryboardChapterGroup
                    episodeGroups={[]}
                    selectedTimelineEp={selectedTimelineEp}
                    panels={filteredPanels}
                    currentPanelIndex={currentPanelIndex}
                    activePreviewTab={activePreviewTab}
                    setCurrentPanelIndex={setCurrentPanelIndex}
                    setActivePreviewTab={setActivePreviewTab}
                    setPlaybackTime={setPlaybackTime}
                    isAnalyzingAll={isAnalyzingAll}
                    analyzingPanelId={analyzingPanelId}
                    selectedPanelIds={selectedPanelIds}
                    togglePanelSelection={togglePanelSelection}
                    handlePanelClick={handlePanelClick}
                    handlePanelDoubleClick={handlePanelDoubleClick}
                    handleShiftPanel={handleShiftPanel}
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
                    playStoryboardAudio={playStoryboardAudio}
                    autoPlayAudio={autoPlayAudio}
                    addNotification={addNotification}
                    setPanels={setPanels}
                    fetchWithInterceptor={fetchWithInterceptor}
                    voiceActor={voiceActor}
                    speechRate={speechRate}
                    speechPitch={speechPitch}
                    storyboardViewLayout={storyboardViewLayout}
                  />
                </div>
              );
            }

            return (
              <div className="flex flex-col lg:flex-row gap-3 w-full items-stretch flex-1 min-h-0">
                <StoryboardSidebar
                  episodeGroups={episodeGroups}
                  panels={panels}
                  selectedTimelineEp={selectedTimelineEp}
                  setSelectedTimelineEp={setSelectedTimelineEp}
                  setCurrentPanelIndex={setCurrentPanelIndex}
                  timelineEpSearchQuery={timelineEpSearchQuery}
                  setTimelineEpSearchQuery={setTimelineEpSearchQuery}
                  timelineEpSortAscending={timelineEpSortAscending}
                  setTimelineEpSortAscending={setTimelineEpSortAscending}
                  addNotification={addNotification}
                  hoveredTimelineEpIdx={hoveredTimelineEpIdx}
                  setHoveredTimelineEpIdx={setHoveredTimelineEpIdx}
                  isCollapsed={isTimelineEpCollapsed}
                  setIsCollapsed={setIsTimelineEpCollapsed}
                />

                <div className="flex-1 w-full min-w-0">
                  <StoryboardChapterGroup
                    episodeGroups={episodeGroups}
                    selectedTimelineEp={selectedTimelineEp}
                    panels={filteredPanels}
                    currentPanelIndex={currentPanelIndex}
                    activePreviewTab={activePreviewTab}
                    setCurrentPanelIndex={setCurrentPanelIndex}
                    setActivePreviewTab={setActivePreviewTab}
                    setPlaybackTime={setPlaybackTime}
                    isAnalyzingAll={isAnalyzingAll}
                    analyzingPanelId={analyzingPanelId}
                    selectedPanelIds={selectedPanelIds}
                    togglePanelSelection={togglePanelSelection}
                    handlePanelClick={handlePanelClick}
                    handlePanelDoubleClick={handlePanelDoubleClick}
                    handleShiftPanel={handleShiftPanel}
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
                    playStoryboardAudio={playStoryboardAudio}
                    autoPlayAudio={autoPlayAudio}
                    addNotification={addNotification}
                    setPanels={setPanels}
                    fetchWithInterceptor={fetchWithInterceptor}
                    voiceActor={voiceActor}
                    speechRate={speechRate}
                    speechPitch={speechPitch}
                    storyboardViewLayout={storyboardViewLayout}
                  />
                </div>
              </div>
            );
          })()
        )}
        </div>

        {showDeleteConfirm && (
          <DeleteConfirmModal
            title="Delete Selected Panels?"
            message={`Are you sure you want to delete the ${selectedPanelIds.size} selected panel(s) from your storyboard?`}
            confirmText="Confirm & Delete"
            onConfirm={async () => {
              setShowDeleteConfirm(false);
              await executeDeleteSelected();
            }}
            onCancel={() => setShowDeleteConfirm(false)}
          />
        )}

        {/* ✂️ Interactive Auto-Crop Preview & Panel Type Confirmation Modal */}
        {showAutoCropPreview && (
          <React.Suspense fallback={null}>
            <AutoCropPreviewPage
              isModal={true}
              onClose={() => setShowAutoCropPreview(false)}
              onConfirm={handleConfirmTimelineAutoCrop}
              scrapedImages={panels
                .filter((p) => selectedPanelIds.has(p.id))
                .map((p) => p.image_url)}
              selectedScraped={panels
                .filter((p) => selectedPanelIds.has(p.id))
                .map((p) => p.image_url)}
              fetchWithInterceptor={fetchWithInterceptor}
              addNotification={addNotification}
              sensitivity={cropSensitivity}
              padding={cropPaddingPx}
              backgroundColorMode={cropBackgroundMode}
              autoSplitTallStrips={autoSplitTallStrips}
              aspectRatioLock={aspectRatioLock}
              overlapMergeThreshold={overlapMergeThreshold}
              minPanelHeightPx={cropMinHeightPx}
              isApplying={isBatchCropping}
            />
          </React.Suspense>
        )}
      </div>
    );
  }
);

export { StoryboardTimeline };
export default StoryboardTimeline;
