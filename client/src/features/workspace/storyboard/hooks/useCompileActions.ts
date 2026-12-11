import { normalizeLog } from "@/shared/utils/logNormalizer";
import React, { useState } from "react";
import { GeneratedPanel } from "@/shared/types";
import { processWithConcurrency, chunkArray } from "@/shared/utils/batchUtils";
import * as api from "@/shared/api";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import { saveAs } from "file-saver";
import { buildZipBlobFromUrls } from "@/features/platform/scraper/hooks/useLiveScraperZip";

interface UseCompileActionsProps {
  panels: GeneratedPanel[];
  setPanels: React.Dispatch<React.SetStateAction<GeneratedPanel[]>>;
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
  speechRate?: number;
  speechPitch?: number;
  audioFeedback?: any;
  enableDialogueAudio?: boolean;
  enableNarrativeAudio?: boolean;
}

export function useCompileActions({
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
  narrationStyle = "long",
  speechRate = 1.0,
  speechPitch = 1.0,
  audioFeedback,
  enableDialogueAudio,
  enableNarrativeAudio,
}: UseCompileActionsProps) {
  const activeFetch = fetchWithInterceptor || fetch;
  const [analyzingPanelId, setAnalyzingPanelId] = useState<
    number | string | null
  >(null);
  const [isAnalyzingAll, setIsAnalyzingAll] = useState<boolean>(false);
  const [isAnalyzingSelected, setIsAnalyzingSelected] =
    useState<boolean>(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState<boolean>(false);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const abortSignalRef = React.useRef({ aborted: false });
  const abortControllerRef = React.useRef<AbortController | null>(null);
  const isAnalyzingRef = React.useRef(false); // Sync guard to prevent double-fire

  const getAudioFlags = () => {
    const genDiag =
      enableDialogueAudio !== undefined
        ? enableDialogueAudio
        : typeof window !== "undefined"
        ? localStorage.getItem("ai_comic_enable_dialogue_audio") === "true"
        : false;
    const genNarr =
      enableNarrativeAudio !== undefined
        ? enableNarrativeAudio
        : typeof window !== "undefined"
        ? localStorage.getItem("ai_comic_enable_narrative_audio") !== "false"
        : true;
    return {
      generate_audio: genDiag || genNarr,
      generate_dialogue_audio: genDiag,
      generate_narrative_audio: genNarr,
      enableDialogueAudio: genDiag,
      enableNarrativeAudio: genNarr,
    };
  };

  const handleCancelAnalysis = () => {
    abortSignalRef.current.aborted = true;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (addNotification) {
      addNotification("Cancelling analysis...", "info");
    }
  };

  const handleDownloadZip = async () => {
    if (panels.length === 0) return;
    setIsZipping(true);
    console.log(
      "[Timeline] Starting ZIP download for",
      panels.length,
      "panels"
    );

    const proj = useProjectStore.getState().activeProjectData?.project;
    const seriesTitle = proj?.title || "";
    const chapterNumber = proj?.episode || "";
    const effectiveTargetUrl = targetUrl || proj?.url || "";

    const panelItems = panels.map((p, idx) => ({
      index: idx + 1,
      imageUrl: p.image_url,
      audioUrl: p.speech_audio_url || p.audio_url || p.narrative_audio_url,
      speechText: p.speech_text,
      sfx: p.sfx,
      visualPrompt: p.prompt || p.visual_description,
      duration: p.duration,
      motionType: p.motion_type,
      episodeLabel: p.episode_label,
      characterName: p.speaker_name || p.character_name,
      emotion: p.emotion,
    }));

    const totalDuration = panels.reduce(
      (acc, p) => acc + (Number(p.duration) || 0),
      0
    );

    try {
      const { blob, zipFilename } = await buildZipBlobFromUrls(
        panelItems,
        activeFetch,
        {
          seriesTitle,
          chapterNumber,
          targetUrl: effectiveTargetUrl,
          totalDuration,
        }
      );
      saveAs(blob, zipFilename);
      console.log(
        `[Timeline] ZIP archive download triggered successfully (${zipFilename})`
      );
      if (addNotification) {
        addNotification(
          `ZIP archive (${zipFilename}) downloaded successfully!`,
          "success"
        );
        audioFeedback?.playSuccess();
      }
    } catch (err: any) {
      console.warn(
        "[Timeline] Client ZIP generation failed, falling back to API:",
        err
      );
      try {
        const urls = panels.map((p) => p.image_url);
        const zipBlob = await api.downloadZipBlob(activeFetch, {
          urls,
          url: effectiveTargetUrl,
        });
        if (!zipBlob || zipBlob.size === 0) {
          throw new Error("Server returned an empty ZIP archive.");
        }
        const fallbackFilename = `${seriesTitle ? seriesTitle.replace(/[^\w\s-]/g, "").replace(/\s+/g, "_") : "comic_panels"}_archive.zip`;
        saveAs(zipBlob, fallbackFilename);
        addNotification?.("ZIP archive downloaded successfully via server!", "success");
        audioFeedback?.playSuccess();
      } catch (fallbackErr: any) {
        console.error(
          "[Timeline] ZIP download failed completely:",
          fallbackErr
        );
        if (addNotification) {
          addNotification(
            fallbackErr.message || "Failed to compile ZIP archive.",
            "error"
          );
        }
      }
    } finally {
      setIsZipping(false);
      console.log("[Timeline] ZIP download operation completed");
    }
  };

  const handleAnalyzePanel = async (
    panelId: number | string,
    imageUrl: string,
    panelIndex?: number
  ) => {
    const isValidId = (id: any) =>
      id !== null &&
      id !== undefined &&
      id !== "" &&
      id !== "undefined" &&
      id !== "NaN" &&
      !Number.isNaN(id);

    const resolvedIndex =
      typeof panelIndex === "number" && panelIndex >= 0
        ? panelIndex
        : panels.findIndex((p) =>
            isValidId(panelId) ? String(p.id) === String(panelId) : false
          );

    const targetPanel =
      resolvedIndex >= 0
        ? panels[resolvedIndex]
        : panels.find((p) => isValidId(panelId) && String(p.id) === String(panelId));

    const targetId =
      targetPanel?.id ?? (isValidId(panelId) ? panelId : (resolvedIndex >= 0 ? resolvedIndex + 1 : 1));
    const targetUrl = imageUrl || targetPanel?.image_url || "";

    const isTarget = (p: GeneratedPanel, i: number) => {
      if (resolvedIndex >= 0) return i === resolvedIndex;
      if (isValidId(targetId)) return String(p.id) === String(targetId);
      return false;
    };

    setAnalyzingPanelId(targetId);
    setPanels((prev) =>
      prev.map((p, i) =>
        isTarget(p, i) ? { ...p, isAnalyzing: true } : p
      )
    );
    const activeModel = selectedModel || "gemini-2.5-flash";
    const originalText = targetPanel ? targetPanel.speech_text : "";
    const originalMotion = targetPanel ? targetPanel.motion_type : "";

    let selectedRouteModel = activeModel;
    try {
      const stored = localStorage.getItem("sonikoma_ai_routing_custom");
      if (stored) {
        const routes = JSON.parse(stored);
        const match = Array.isArray(routes)
          ? routes.find((r: any) => r.task === "panel_analysis")
          : routes?.panel_analysis;
        if (match) {
          selectedRouteModel =
            match.primary_model || match.model || selectedRouteModel;
        }
      }
    } catch {}

    console.log(
      `[Smart Scanner] Analyzing Panel #${targetId} using model: ${selectedRouteModel}...`
    );

    if (addNotification) {
      addNotification(`Starting AI Scanner for Panel #${targetId}...`, "info");
    }

    if (setConsoleLogs) {
      setConsoleLogs((prev) => [
        `[Smart Auto-Analysis] Initiated analysis on Panel #${targetId} (Model: ${
          activeModel || "gemini-2.5-flash"
        })`,
        `[Smart Auto-Analysis]   - Sent Dialogue: "${originalText || "None"}"`,
        ...prev,
      ]);
    }

    try {
      abortControllerRef.current = new AbortController();

      const currentMemory =
        useProjectStore.getState().activeProjectData?.story_memory;
      let precedingContext = "";
      if (resolvedIndex > 0) {
        const prevPanel = panels[resolvedIndex - 1];
        const prevSpeech = prevPanel?.speech_text
          ? `Previous speech: "${prevPanel.speech_text}"`
          : "";
        const prevNarrative = prevPanel?.narrative
          ? `Previous scene recap: "${prevPanel.narrative}"`
          : "";
        precedingContext = [prevSpeech, prevNarrative]
          .filter(Boolean)
          .join(" | ");
      }

      const data = await api.analyzeSingleImage(
        activeFetch,
        {
          url: targetUrl,
          model: activeModel,
          narrationStyle,
          voice: voiceActor,
          story_memory: currentMemory || undefined,
          story_context: precedingContext || undefined,
          generate_audio: false,
          generate_dialogue_audio: false,
          generate_narrative_audio: false,
          enableDialogueAudio: false,
          enableNarrativeAudio: false,
        },
        { signal: abortControllerRef.current.signal }
      );

      if (data.story_memory) {
        useProjectStore.getState().updateStoryMemory(data.story_memory);
      }

      const analysis = data.analysis || data;
      if (
        data.success &&
        (data.analysis ||
          analysis.speech_text !== undefined ||
          analysis.visual_description !== undefined)
      ) {
        const aiDuration = Number(analysis.duration);
        const aiMotion = String(analysis.motion_type || "").trim();
        const usedModel =
          (data as any).model || activeModel || "gemini-2.5-flash";
        const latMs = (data as any).latency_ms
          ? ` (${(data as any).latency_ms}ms)`
          : "";
        const speech =
          analysis.speech_text !== undefined
            ? analysis.speech_text
            : targetPanel?.speech_text;
        const sfx =
          analysis.sfx !== undefined ? analysis.sfx : targetPanel?.sfx;
        const visual =
          analysis.visual_description !== undefined
            ? analysis.visual_description
            : targetPanel?.visual_description;
        const narrative =
          data.narrative ||
          data.narrativeText ||
          analysis.narrative ||
          analysis.narrativeText ||
          targetPanel?.narrative;
        const narrativeAudioUrl =
          data.narrative_audio_url ||
          analysis.narrative_audio_url ||
          targetPanel?.narrative_audio_url;

        setPanels((prev) =>
          prev.map((p, i) =>
            isTarget(p, i)
              ? {
                  ...p,
                  speech_text: speech,
                  dialogueSubtitleText: speech,
                  sfx: sfx,
                  soundEffectSfx: sfx,
                  duration: aiDuration > 0 ? aiDuration : p.duration,
                  timingSec: aiDuration > 0 ? aiDuration : p.duration,
                  motion_type: aiMotion.length > 0 ? aiMotion : p.motion_type,
                  camMotion: aiMotion.length > 0 ? aiMotion : p.motion_type,
                  visual_description: visual,
                  visual_scene_description: visual,
                  audio_url: data.audio_url || p.audio_url,
                  narrative,
                  narrative_audio_url: narrativeAudioUrl,
                  isAnalyzing: false,
                }
              : p
          )
        );

        console.log(
          `[AI Execution Completed] Panel #${targetId} Analysis finished (${usedModel})${latMs}`
        );

        if (setConsoleLogs) {
          setConsoleLogs((prev) => [
            `[Smart Auto-Analysis] [SUCCESS] Panel #${targetId} analyzed (${usedModel})${latMs}!`,
            `[Smart Auto-Analysis]   - Dialogue: "${speech}"`,
            `[Smart Auto-Analysis]   - Motion: "${aiMotion}" | Duration: ${aiDuration}s | SFX: "${sfx}"`,
            ...prev,
          ]);
        }

        if (addNotification) {
          addNotification(
            `Smart Scanner analysis completed for Panel #${targetId}!`,
            "success"
          );
          audioFeedback?.playSuccess();
        }
      } else {
        throw new Error(
          data.error || "System Model Analysis returned unsuccessful status"
        );
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        console.log("[Timeline] Panel analysis was cancelled.");
        if (addNotification) {
          addNotification("Panel analysis was cancelled.", "info");
        }
        return;
      }
      console.error("[Timeline] Panel analysis failed:", err);
      if (setConsoleLogs) {
        setConsoleLogs((prev) => [
          `[Smart Auto-Analysis] [ERROR] Analysis failed for Panel #${targetId}: ${
            err.message || "Unknown error"
          }`,
          ...prev,
        ]);
      }
      if (addNotification) {
        addNotification(
          `Smart Scanner analysis failed for Panel #${targetId}: ${
            err.message || "Please try again."
          }`,
          "error"
        );
      }
    } finally {
      setAnalyzingPanelId(null);
      setPanels((prev) =>
        prev.map((p, i) =>
          isTarget(p, i) ? { ...p, isAnalyzing: false } : p
        )
      );
    }
  };

  const handleAnalyzeSelectedPanels = async (
    selectedIds: (number | string)[]
  ) => {
    if (selectedIds.length === 0) return;
    if (isAnalyzingRef.current) return; // Sync guard: prevent double-fire before state update
    isAnalyzingRef.current = true;
    setIsAnalyzingSelected(true);
    const activeModel = selectedModel || undefined;
    const modelDisplay = activeModel
      ? `Model: ${activeModel}`
      : "AI Core Routing (Dynamic)";
    const selectedIdsSet = new Set(selectedIds.map(String));

    if (addNotification) {
      addNotification(
        `Starting Sequence Analysis for ${selectedIds.length} selected panel(s) (${modelDisplay})...`,
        "info"
      );
    }

    if (setConsoleLogs) {
      setConsoleLogs((prev) => [
        `[Sequence Analysis] Initiating analysis for ${selectedIds.length} selected panel(s) (${modelDisplay})`,
        ...prev,
      ]);
    }

    // Set ONLY selected panels to analyzing state
    setPanels((prev) =>
      prev.map((p) =>
        selectedIdsSet.has(String(p.id)) ? { ...p, isAnalyzing: true } : p
      )
    );

    try {
      const targetPanels = panels.filter((p) =>
        selectedIdsSet.has(String(p.id))
      );
      abortControllerRef.current = new AbortController();

      let totalSuccess = 0;
      let lastModelUsed = activeModel || "Dynamic AI Model";

      if (setConsoleLogs) {
        setConsoleLogs((prev) => [
          `[Sequence Analysis] Sending all ${targetPanels.length} selected panels in a single request (${modelDisplay})...`,
          ...prev,
        ]);
      }

      const currentMemory =
        useProjectStore.getState().activeProjectData?.story_memory;

      const data = await api.analyzeSelectedPanels(
        activeFetch,
        {
          urls: targetPanels.map((p) => p.image_url),
          model: activeModel,
          narrationStyle,
          voice: voiceActor,
          story_memory: currentMemory || undefined,
          generate_audio: false,
          generate_dialogue_audio: false,
          generate_narrative_audio: false,
          enableDialogueAudio: false,
          enableNarrativeAudio: false,
        },
        { signal: abortControllerRef.current.signal }
      );

      if (data.story_memory) {
        useProjectStore.getState().updateStoryMemory(data.story_memory);
      }

      if (data.success && Array.isArray(data.results)) {
        lastModelUsed =
          (data as any).model ||
          (data.results?.[0] as any)?.model ||
          lastModelUsed;

        // Map results back to selected panels by order of targetPanels
        setPanels((prev) => {
          let targetIdx = 0;
          return prev.map((p) => {
            if (!selectedIdsSet.has(String(p.id))) return p;

            const result = data.results[targetIdx++];
            const analysis = result?.analysis || result;

            if (
              result &&
              (result.analysis ||
                analysis?.speech_text !== undefined ||
                analysis?.visual_description !== undefined)
            ) {
              totalSuccess++;
              const aiDuration = Number(analysis.duration);
              const aiMotion = String(analysis.motion_type || "").trim();
              const speech =
                analysis.speech_text !== undefined
                  ? analysis.speech_text
                  : p.speech_text;
              const sfx = analysis.sfx !== undefined ? analysis.sfx : p.sfx;
              const visual =
                analysis.visual_description !== undefined
                  ? analysis.visual_description
                  : p.visual_description;
              const narrative =
                result.narrative ||
                result.narrativeText ||
                result.analysis?.narrative ||
                result.analysis?.narrativeText ||
                p.narrative;
              const narrativeAudioUrl =
                result.narrative_audio_url ||
                result.analysis?.narrative_audio_url ||
                p.narrative_audio_url;

              return {
                ...p,
                speech_text: speech,
                sfx: sfx,
                soundEffectSfx: sfx,
                duration: aiDuration > 0 ? aiDuration : p.duration,
                timingSec: aiDuration > 0 ? aiDuration : p.duration,
                motion_type: aiMotion.length > 0 ? aiMotion : p.motion_type,
                camMotion: aiMotion.length > 0 ? aiMotion : p.motion_type,
                visual_description: visual,
                visual_scene_description: visual,
                audio_url: result.audio_url || p.audio_url,
                narrative,
                narrative_audio_url: narrativeAudioUrl,
                isAnalyzing: false,
              };
            }
            return { ...p, isAnalyzing: false };
          });
        });
      }

      if (setConsoleLogs) {
        setConsoleLogs((prev) => [
          `[Sequence Analysis] [SUCCESS] Model: ${lastModelUsed} | Completed analysis for ${totalSuccess}/${targetPanels.length} frame(s)!`,
          ...prev,
        ]);
      }

      if (!abortSignalRef.current.aborted && addNotification) {
        addNotification(
          `Sequence analysis completed for ${totalSuccess} panel(s)!`,
          "success"
        );
        audioFeedback?.playSuccess();
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        console.log("[useCompileActions] Sequence analysis cancelled.");
        if (addNotification) {
          addNotification("Sequence analysis was cancelled.", "info");
        }
      } else {
        console.error(
          "[useCompileActions] Selected panel analysis failed:",
          err
        );
        if (addNotification) {
          addNotification(
            `Sequence analysis failed: ${err.message || "Unknown error"}`,
            "error"
          );
        }
      }
      setPanels((prev) =>
        prev.map((p) =>
          selectedIdsSet.has(String(p.id)) ? { ...p, isAnalyzing: false } : p
        )
      );
    } finally {
      isAnalyzingRef.current = false; // Release sync guard
      setIsAnalyzingSelected(false);
      setPanels((prev) =>
        prev.map((p) =>
          selectedIdsSet.has(String(p.id)) ? { ...p, isAnalyzing: false } : p
        )
      );
    }
  };

  const handleAnalyzeAllPanels = async () => {
    if (panels.length === 0) return;
    if (isAnalyzingRef.current) return; // Sync guard: prevent double-fire before state update
    isAnalyzingRef.current = true;
    setIsAnalyzingAll(true);
    abortSignalRef.current.aborted = false;
    const activeModel = selectedModel || undefined;
    const modelDisplay = activeModel
      ? `Model: ${activeModel}`
      : "AI Core Routing (Dynamic)";

    if (addNotification) {
      addNotification(
        `Analyzing Sequence... (Phase 1: Character Dialogue, Sound Effects & Timing | ${modelDisplay})`,
        "info"
      );
    }

    if (setConsoleLogs) {
      setConsoleLogs((prev) => [
        `[Sequence Analysis] Initiating multimodal context-aware sequential analysis for all ${panels.length} panels (${modelDisplay})...`,
        ...prev,
      ]);
    }

    // Set all panels to analyzing state
    setPanels((prev) => prev.map((p) => ({ ...p, isAnalyzing: true })));

    try {
      abortControllerRef.current = new AbortController();

      let totalSuccess = 0;
      let lastModelUsed = activeModel || "Dynamic AI Model";

      if (setConsoleLogs) {
        setConsoleLogs((prev) => [
          `[Sequence Analysis] Sending all ${panels.length} panels in a single request (${modelDisplay})...`,
          ...prev,
        ]);
      }

      const currentMemory =
        useProjectStore.getState().activeProjectData?.story_memory;

      const data = await api.analyzeAllPanels(
        activeFetch,
        {
          urls: panels.map((p) => p.image_url),
          model: activeModel,
          narrationStyle,
          voice: voiceActor,
          story_memory: currentMemory || undefined,
          generate_audio: false,
          generate_dialogue_audio: false,
          generate_narrative_audio: false,
          enableDialogueAudio: false,
          enableNarrativeAudio: false,
        },
        { signal: abortControllerRef.current.signal }
      );

      if (data.story_memory) {
        useProjectStore.getState().updateStoryMemory(data.story_memory);
      }

      if (data.success && Array.isArray(data.results)) {
        lastModelUsed =
          (data as any).model ||
          (data.results?.[0] as any)?.model ||
          lastModelUsed;

        // Map results back to panels by index
        setPanels((prev) =>
          prev.map((p, idx) => {
            const result = data.results[idx];
            const analysis = result?.analysis || result;

            if (
              result &&
              (result.analysis ||
                analysis?.speech_text !== undefined ||
                analysis?.visual_description !== undefined)
            ) {
              totalSuccess++;
              const aiDuration = Number(analysis.duration);
              const aiMotion = String(analysis.motion_type || "").trim();
              const speech =
                analysis.speech_text !== undefined
                  ? analysis.speech_text
                  : p.speech_text;
              const sfx = analysis.sfx !== undefined ? analysis.sfx : p.sfx;
              const visual =
                analysis.visual_description !== undefined
                  ? analysis.visual_description
                  : p.visual_description;
              const narrative =
                result.narrative ||
                result.narrativeText ||
                result.analysis?.narrative ||
                result.analysis?.narrativeText ||
                p.narrative;
              const narrativeAudioUrl =
                result.narrative_audio_url ||
                result.analysis?.narrative_audio_url ||
                p.narrative_audio_url;

              return {
                ...p,
                speech_text: speech,
                sfx: sfx,
                soundEffectSfx: sfx,
                duration: aiDuration > 0 ? aiDuration : p.duration,
                timingSec: aiDuration > 0 ? aiDuration : p.duration,
                motion_type: aiMotion.length > 0 ? aiMotion : p.motion_type,
                camMotion: aiMotion.length > 0 ? aiMotion : p.motion_type,
                visual_description: visual,
                visual_scene_description: visual,
                audio_url: result.audio_url || p.audio_url,
                narrative,
                narrative_audio_url: narrativeAudioUrl,
                isAnalyzing: false,
              };
            }
            return { ...p, isAnalyzing: false };
          })
        );
      }

      if (setConsoleLogs) {
        setConsoleLogs((prev) => [
          `[Sequence Analysis] [SUCCESS] Model: ${lastModelUsed} | Completed full sequence analysis for ${totalSuccess}/${panels.length} frames!`,
          ...prev,
        ]);
      }

      if (!abortSignalRef.current.aborted && addNotification) {
        addNotification(
          `Sequence analysis completed for ${totalSuccess} panel(s)!`,
          "success"
        );
        audioFeedback?.playSuccess();
      }
    } catch (err: any) {
      if (err.name === "AbortError" || abortSignalRef.current.aborted) {
        console.log("[useCompileActions] Sequence analysis cancelled.");
        if (addNotification) {
          addNotification("Sequence analysis was cancelled.", "info");
        }
      } else {
        console.error("[useCompileActions] Sequence analysis failed:", err);
        if (addNotification) {
          addNotification(
            err?.message || "Sequence analysis encountered an error.",
            "error"
          );
        }
      }
    } finally {
      isAnalyzingRef.current = false; // Release sync guard
      setIsAnalyzingAll(false);
      setPanels((prev) => {
        if (!prev.some((p) => p.isAnalyzing)) return prev;
        return prev.map((p) =>
          p.isAnalyzing ? { ...p, isAnalyzing: false } : p
        );
      });
    }
  };

  const handleGenerateAllAudio = async () => {
    if (panels.length === 0) return;

    const targetPanels = panels.filter(
      (p) =>
        (p.speech_text && p.speech_text.trim()) ||
        ((p as any).dialogueSubtitleText &&
          (p as any).dialogueSubtitleText.trim()) ||
        (p.narrative && p.narrative.trim())
    );

    if (targetPanels.length === 0) {
      if (addNotification) {
        addNotification(
          "No dialogue or narrative text found to generate audio. Run 'Analyze Sequence' first or enter speech text.",
          "warning"
        );
      }
      return;
    }

    setIsGeneratingAudio(true);
    const voiceToUse = voiceActor || "en-US-GuyNeural";

    if (addNotification) {
      addNotification(
        `Generating Voice & Narration Audio for ${targetPanels.length} panel(s) (${voiceToUse})...`,
        "info"
      );
    }

    if (setConsoleLogs) {
      setConsoleLogs((prev) => [
        `[Audio Generation] Synthesizing speech for ${targetPanels.length} panels with voice '${voiceToUse}' (Rate: ${speechRate}x, Pitch: ${speechPitch}x)...`,
        ...prev,
      ]);
    }

    const flags = getAudioFlags();
    // Enforce strictly one mode: Narrative ON (default) or Dialogue ON (never both)
    const useNarrative = flags.generate_narrative_audio !== false;
    const useDialogue = !useNarrative && Boolean(flags.generate_dialogue_audio);

    try {
      const batchPayload = {
        voice: voiceToUse,
        speed: speechRate || 1.0,
        speech_rate: speechRate,
        speech_pitch: speechPitch,
        pacing_mode: "auto",
        auto_master: true,
        mastering_preset: "studio_host",
        generate_dialogue: useDialogue,
        generate_narrative: useNarrative,
        generate_dialogue_audio: useDialogue,
        generate_narrative_audio: useNarrative,
        panels: targetPanels.map((p, idx) => ({
          id: p.id,
          panel_index: idx + 1,
          image_url: p.image_url || (p as any).url || "",
          speech_text: (p.speech_text || (p as any).dialogueSubtitleText || "").trim(),
          dialogue: (p.speech_text || (p as any).dialogueSubtitleText || "").trim(),
          text: (p.speech_text || (p as any).dialogueSubtitleText || "").trim(),
          narrative: (p.narrative || "").trim(),
          emotion: (p as any).emotion || "normal",
          voice: (p as any).voice || voiceToUse,
          speed: speechRate || 1.0,
          target_duration: Number(p.duration) > 0 ? Number(p.duration) : 4.0,
          audio_url: p.audio_url || null,
          narrative_audio_url: p.narrative_audio_url || null,
        })),
      };

      if (setConsoleLogs) {
        setConsoleLogs((prev) => [
          `[Audio Endpoint] POST /api/v1/audio/voice/batch -> Sending ${targetPanels.length} panels...`,
          ...prev,
        ]);
      }

      const res = await (api as any).batchGenerateAudio(
        activeFetch,
        batchPayload
      );

      const batchItems = Array.isArray(res?.results)
        ? res.results
        : Array.isArray(res?.panels)
          ? res.panels
          : null;

      if (res && res.success && batchItems) {
        const resultMap = new Map<string, any>(
          batchItems.map((r: any) => [String(r.id), r])
        );
        let updatedCount = 0;

        let updatedPanelsList: any[] = [];
        setPanels((prev) => {
          updatedPanelsList = prev.map((p) => {
            const match = resultMap.get(String(p.id));
            if (!match) return p;

            updatedCount++;
            const newAudioUrl = match.audio_url || p.audio_url;
            const newNarrAudioUrl =
              match.narrative_audio_url || p.narrative_audio_url;
            const actualDur = match.duration ? Number(match.duration) : 0;

            return {
              ...p,
              audio_url: newAudioUrl,
              narrative_audio_url: newNarrAudioUrl,
              duration: actualDur > 0 ? actualDur : p.duration,
              timingSec: actualDur > 0 ? actualDur : p.duration,
            };
          });
          return updatedPanelsList;
        });

        // Sync with active project store so audio URLs persist into project state
        useProjectStore.setState((state) => {
          if (state.activeProjectData) {
            return {
              ...state,
              activeProjectData: {
                ...state.activeProjectData,
                panels: updatedPanelsList,
              },
            };
          }
          return state;
        });

        if (setConsoleLogs) {
          setConsoleLogs((prev) => [
            `[Audio Generation] [SUCCESS] Successfully generated and attached audio for ${updatedCount} panels!`,
            ...prev,
          ]);
        }

        if (addNotification) {
          addNotification(
            `Audio generated successfully for ${updatedCount} panel(s)!`,
            "success"
          );
          audioFeedback?.playSuccess();
        }
      } else {
        throw new Error(res?.error || "Failed to generate audio batch");
      }
    } catch (err: any) {
      console.error("[useCompileActions] Audio generation failed:", err);
      if (addNotification) {
        addNotification(
          err?.message || "Audio generation encountered an error.",
          "error"
        );
      }
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const handleGenerateAudioForPanel = async (panelId: number | string) => {
    const target = panels.find((p) => String(p.id) === String(panelId));
    if (!target) return;

    const textToSay = (
      target.speech_text ||
      (target as any).dialogueSubtitleText ||
      target.narrative ||
      ""
    ).trim();
    if (!textToSay) {
      addNotification?.(
        "Please enter dialogue or narrative text for this panel first.",
        "warning"
      );
      return;
    }

    try {
      const voiceToUse =
        (target as any).voice || voiceActor || "en-US-GuyNeural";
      addNotification?.(`Generating audio for panel #${panelId}...`, "info");

      const res = await (api as any).generateAudio(activeFetch, {
        text: textToSay,
        voice: voiceToUse,
        speed: speechRate || 1.0,
        emotion: (target as any).emotion || "normal",
        pacing_mode: "auto",
        auto_master: true,
        panel_id: panelId,
      });

      if (res && (res.audio_url || res.audio_base64)) {
        const audioUrl =
          res.audio_url || `data:audio/wav;base64,${res.audio_base64}`;
        const actualDur = Number(
          res.duration || res.duration_actual_s || 0
        ) || target.duration;

        setPanels((prev) =>
          prev.map((p) =>
            String(p.id) === String(panelId)
              ? {
                  ...p,
                  audio_url: audioUrl,
                  duration: actualDur > 0 ? actualDur : p.duration,
                  timingSec: actualDur > 0 ? actualDur : p.duration,
                }
              : p
          )
        );
        addNotification?.(`Audio generated for panel #${panelId}!`, "success");
        audioFeedback?.playSuccess();
      }
    } catch (err: any) {
      addNotification?.(`Panel audio failed: ${err.message}`, "error");
    }
  };

  return {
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
  };
}
