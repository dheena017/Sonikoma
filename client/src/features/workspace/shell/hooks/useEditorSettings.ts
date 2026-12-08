import { useState, useEffect, useRef } from "react";
import {
  DEFAULT_VIDEO_SETTINGS,
  DEFAULT_AUDIO_SETTINGS,
  DEFAULT_AUTOCROP_SETTINGS,
} from "@/features/workspace/shell/types/settings";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";

const readFloat = (key: string, fallback: number): number => {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;
  const num = parseFloat(raw);
  return Number.isFinite(num) ? num : fallback;
};

const readInt = (key: string, fallback: number): number => {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;
  const num = parseInt(raw, 10);
  return Number.isFinite(num) ? num : fallback;
};

const normalizeOverlapThreshold = (value: number): number =>
  value > 1 ? Number((value / 100).toFixed(2)) : value;

const notifySettingsUpdated = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("studio-settings-updated"));
  }
};

export function useAppEditorSettings() {
  const activeProject = useProjectStore(
    (s) => s.activeProjectData?.project
  );
  const hydratedProjectIdRef = useRef<string | null>(null);

  const [activeTheme, _setActiveTheme] = useState<string>(
    () =>
      localStorage.getItem("ai_comic_theme") ||
      DEFAULT_VIDEO_SETTINGS.activeTheme ||
      "obsidian"
  );

  const setActiveTheme = (theme: string) => {
    _setActiveTheme(theme);
    if (typeof window !== "undefined") {
      localStorage.setItem("ai_comic_theme", theme);
      document.documentElement.setAttribute("data-theme", theme);
      window.dispatchEvent(
        new CustomEvent("studio-theme-changed", { detail: { theme } })
      );
    }
  };

  useEffect(() => {
    const onThemeChanged = (e: Event) => {
      const next = (e as CustomEvent<{ theme?: string }>).detail?.theme;
      if (next && next !== activeTheme) {
        _setActiveTheme(next);
      }
    };
    window.addEventListener("studio-theme-changed", onThemeChanged);
    return () =>
      window.removeEventListener("studio-theme-changed", onThemeChanged);
  }, [activeTheme]);
  const [voiceActor, setVoiceActor] = useState<string>(() => {
    try {
      const raw = localStorage.getItem("global_audio_settings");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed.voiceActor &&
          parsed.voiceActor !== "en_narrator_1" &&
          parsed.voiceActor !== "Epic Trailer Narrator"
        ) {
          return parsed.voiceActor;
        }
      }
    } catch {}
    const direct =
      localStorage.getItem("ai_comic_voice") ||
      localStorage.getItem("ai_comic_voice_actor") ||
      localStorage.getItem("ai_comic_narrator_voice");
    if (
      direct &&
      direct !== "en_narrator_1" &&
      direct !== "Epic Trailer Narrator"
    ) {
      return direct;
    }
    return DEFAULT_AUDIO_SETTINGS.voiceActor || "en-US-ChristopherNeural";
  });

  const [musicTheme, setMusicTheme] = useState<string>(
    () =>
      localStorage.getItem("ai_comic_music") ||
      DEFAULT_AUDIO_SETTINGS.musicTheme ||
      ""
  );
  const [aspectRatio, setAspectRatio] = useState<"auto" | "9:16" | "16:9">(
    () =>
      (localStorage.getItem("ai_comic_aspectRatio") as
        | "auto"
        | "9:16"
        | "16:9") ||
      (DEFAULT_VIDEO_SETTINGS.aspectRatio as any) ||
      "16:9"
  );
  const [selectedModel, setSelectedModel] = useState<string>(() => {
    const isInvalid = (m: string | null | undefined) =>
      !m || m.includes("live-translate") || m.includes("live-preview");

    const direct = localStorage.getItem("ai_comic_model");
    if (direct && !isInvalid(direct)) return direct;
    try {
      const customRouting = localStorage.getItem("sonikoma_ai_routing_custom");
      if (customRouting) {
        const parsed = JSON.parse(customRouting);
        if (Array.isArray(parsed)) {
          const panelRoute = parsed.find(
            (r: any) =>
              (r.task === "batch_panel_analysis" ||
                r.task === "panel_analysis" ||
                r.task === "storyboard_narrative") &&
              !isInvalid(r.primary_model)
          );
          if (panelRoute?.primary_model) return panelRoute.primary_model;
        }
      }
    } catch {}
    return "gemini-2.5-flash";
  });

  useEffect(() => {
    const handleModelChanged = (e: any) => {
      if (e.detail?.model) {
        setSelectedModel(e.detail.model);
      }
    };
    window.addEventListener("ai-model-changed", handleModelChanged);
    return () =>
      window.removeEventListener("ai-model-changed", handleModelChanged);
  }, []);
  const [selectedSource, setSelectedSource] = useState<string>(
    () => localStorage.getItem("ai_comic_source") || "webtoons"
  );
  const [frameRate, setFrameRate] = useState<number>(() =>
    parseInt(
      localStorage.getItem("ai_comic_fps") ||
        String(DEFAULT_VIDEO_SETTINGS.frameRate || 30),
      10
    )
  );
  const [volume, setVolume] = useState<number>(() =>
    parseInt(
      localStorage.getItem("ai_comic_volume") ||
        String(DEFAULT_AUDIO_SETTINGS.volume || 80),
      10
    )
  );
  const [isMuted, setIsMuted] = useState<boolean>(
    () => localStorage.getItem("ai_comic_muted") === "true"
  );
  const [sfxVolume, setSfxVolume] = useState<number>(() =>
    parseInt(
      localStorage.getItem("ai_comic_sfx_volume") ||
        String(DEFAULT_AUDIO_SETTINGS.sfxVolume || 70),
      10
    )
  );
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(
    () => localStorage.getItem("ai_comic_sfx_enabled") !== "false"
  );
  const [autoPlayAudio, setAutoPlayAudio] = useState<boolean>(
    () => localStorage.getItem("app-autoplay-audio") === "true"
  );
  const [narrationVolume, setNarrationVolume] = useState<number>(() =>
    parseInt(
      localStorage.getItem("ai_comic_narration_volume") ||
        String(DEFAULT_AUDIO_SETTINGS.narrationVolume || 100),
      10
    )
  );
  const [bgmVolume, setBgmVolume] = useState<number>(() =>
    parseInt(
      localStorage.getItem("ai_comic_bgm_volume") ||
        String(DEFAULT_AUDIO_SETTINGS.bgmVolume || 35),
      10
    )
  );
  const [audioDucking, setAudioDucking] = useState<boolean>(
    () => localStorage.getItem("ai_comic_audio_ducking") !== "false"
  );
  const [speechRate, setSpeechRate] = useState<number>(() =>
    parseFloat(
      localStorage.getItem("ai_comic_speech_rate") ||
        String(DEFAULT_AUDIO_SETTINGS.speechRate || 1.0)
    )
  );
  const [speechPitch, setSpeechPitch] = useState<number>(() =>
    parseFloat(
      localStorage.getItem("ai_comic_speech_pitch") ||
        String(DEFAULT_AUDIO_SETTINGS.speechPitch ?? 0)
    )
  );
  const [enableDialogueAudio, _setEnableDialogueAudio] = useState<boolean>(
    () => {
      const storedNarr = localStorage.getItem("ai_comic_enable_narrative_audio");
      const storedDiag = localStorage.getItem("ai_comic_enable_dialogue_audio");
      // Default: Dialogue OFF, Narrative ON
      if (storedDiag === "true" && storedNarr === "false") return true;
      return false;
    }
  );
  const [enableNarrativeAudio, _setEnableNarrativeAudio] = useState<boolean>(
    () => {
      const storedNarr = localStorage.getItem("ai_comic_enable_narrative_audio");
      const storedDiag = localStorage.getItem("ai_comic_enable_dialogue_audio");
      if (storedDiag === "true" && storedNarr === "false") return false;
      return true; // Default: Narrative ON
    }
  );

  const setEnableDialogueAudio = (val: boolean) => {
    _setEnableDialogueAudio(val);
    _setEnableNarrativeAudio(!val);
    localStorage.setItem("ai_comic_enable_dialogue_audio", String(val));
    localStorage.setItem("ai_comic_enable_narrative_audio", String(!val));
  };

  const setEnableNarrativeAudio = (val: boolean) => {
    _setEnableNarrativeAudio(val);
    _setEnableDialogueAudio(!val);
    localStorage.setItem("ai_comic_enable_narrative_audio", String(val));
    localStorage.setItem("ai_comic_enable_dialogue_audio", String(!val));
  };

  useEffect(() => {
    localStorage.setItem(
      "ai_comic_enable_dialogue_audio",
      String(enableDialogueAudio)
    );
    localStorage.setItem(
      "ai_comic_enable_narrative_audio",
      String(enableNarrativeAudio)
    );
  }, [enableDialogueAudio, enableNarrativeAudio]);
  const [audioReactiveShake, setAudioReactiveShake] = useState<boolean>(() =>
    localStorage.getItem("ai_video_shake") !== null
      ? localStorage.getItem("ai_video_shake") === "true"
      : Boolean(DEFAULT_VIDEO_SETTINGS.audioReactiveShake)
  );
  const [shakeIntensity, setShakeIntensity] = useState<
    "low" | "medium" | "high" | "extreme"
  >(
    () => (localStorage.getItem("ai_video_shake_intensity") as any) || "medium"
  );
  const [videoFormat, setVideoFormat] = useState<"mp4" | "webm" | "mkv">(
    () =>
      (localStorage.getItem("ai_video_format") as any) ||
      DEFAULT_VIDEO_SETTINGS.videoFormat ||
      "mp4"
  );
  const [backgroundStyle, setBackgroundStyle] = useState<
    "black" | "white" | "transparent" | "blurred"
  >(() => (localStorage.getItem("ai_video_bg_style") as any) || "black");
  const [subtitlesStyle, setSubtitlesStyle] = useState<
    "none" | "burn-in" | "soft"
  >(
    () => (localStorage.getItem("ai_video_subtitles_style") as any) || "burn-in"
  );
  const [narrationStyle, setNarrationStyle] = useState<string>(
    () => localStorage.getItem("ai_comic_narration_style") || "long"
  );
  const [smartSlice, setSmartSlice] = useState<boolean>(
    () => localStorage.getItem("ai_comic_smart_slice") !== "false"
  );

  // Auto-Crop & Panel Segmentation configuration
  const [cropSensitivity, setCropSensitivity] = useState<number>(() =>
    readInt("ai_crop_sensitivity", DEFAULT_AUTOCROP_SETTINGS.sensitivity)
  );
  const [cropPaddingPx, setCropPaddingPx] = useState<number>(() =>
    readInt("ai_crop_padding", DEFAULT_AUTOCROP_SETTINGS.padding)
  );
  const [cropBackgroundMode, setCropBackgroundMode] = useState<string>(
    () =>
      localStorage.getItem("ai_crop_bg_mode") ||
      DEFAULT_AUTOCROP_SETTINGS.backgroundColorMode
  );
  const [autoSplitTallStrips, setAutoSplitTallStrips] = useState<boolean>(() =>
    localStorage.getItem("ai_crop_auto_split") !== null
      ? localStorage.getItem("ai_crop_auto_split") === "true"
      : DEFAULT_AUTOCROP_SETTINGS.autoSplitTallStrips
  );
  const [aspectRatioLock, setAspectRatioLock] = useState<string>(
    () =>
      localStorage.getItem("ai_crop_aspect_lock") ||
      DEFAULT_AUTOCROP_SETTINGS.aspectRatioLock
  );
  const [minPanelAreaPct, setMinPanelAreaPct] = useState<number>(() =>
    readFloat("ai_crop_min_area_pct", DEFAULT_AUTOCROP_SETTINGS.minPanelAreaPct)
  );
  const [overlapMergeThreshold, setOverlapMergeThreshold] = useState<number>(
    () =>
      normalizeOverlapThreshold(
        readFloat(
          "ai_crop_overlap_merge",
          DEFAULT_AUTOCROP_SETTINGS.overlapMergeThreshold
        )
      )
  );
  const [useLocalCV, setUseLocalCV] = useState<boolean>(() =>
    localStorage.getItem("ai_crop_use_local_cv") !== null
      ? localStorage.getItem("ai_crop_use_local_cv") === "true"
      : DEFAULT_AUTOCROP_SETTINGS.useLocalCV
  );
  const [cropModel, setCropModel] = useState<string>(
    () =>
      localStorage.getItem("ai_crop_model") ||
      DEFAULT_AUTOCROP_SETTINGS.cropModel
  );
  const [cropMinHeightPx, setCropMinHeightPx] = useState<number>(() =>
    readInt("ai_crop_min_height", DEFAULT_AUTOCROP_SETTINGS.cropMinHeightPx)
  );
  const [cropCannyLow, setCropCannyLow] = useState<number>(() =>
    readInt("ai_crop_canny_low", DEFAULT_AUTOCROP_SETTINGS.cropCannyLow)
  );
  const [cropCannyHigh, setCropCannyHigh] = useState<number>(() =>
    readInt("ai_crop_canny_high", DEFAULT_AUTOCROP_SETTINGS.cropCannyHigh)
  );
  const [cropCloseKernelSize, setCropCloseKernelSize] = useState<number>(() =>
    readInt(
      "ai_crop_close_kernel",
      DEFAULT_AUTOCROP_SETTINGS.cropCloseKernelSize
    )
  );
  const [activeAutoCropTab, setActiveAutoCropTab] = useState<string>(
    () => localStorage.getItem("ai_crop_active_tab") || "smart"
  );
  const [cropGuidance, setCropGuidance] = useState<string>(
    () => localStorage.getItem("ai_crop_guidance") || ""
  );
  const [cropFocusMode, setCropFocusMode] = useState<string>(
    () => localStorage.getItem("ai_crop_focus_mode") || "standard"
  );

  // Speech Bubble Cleaner configuration
  const [bubbleDetectionStyle, setBubbleDetectionStyle] = useState<string>(
    () => localStorage.getItem("ai_bubble_detection_style") || "hybrid"
  );
  const [bubbleEraseMethod, setBubbleEraseMethod] = useState<string>(
    () => localStorage.getItem("ai_bubble_erase_method") || "telea"
  );
  const [bubbleSensitivity, setBubbleSensitivity] = useState<number>(() =>
    readInt("ai_bubble_sensitivity", 50)
  );
  const [bubbleDilation, setBubbleDilation] = useState<number>(() =>
    readInt("ai_bubble_dilation", 5)
  );
  const [bubbleInpaintRadius, setBubbleInpaintRadius] = useState<number>(() =>
    readInt("ai_bubble_inpaint_radius", 3)
  );

  // Hydrate Studio Settings once per opened project from persisted project settings
  useEffect(() => {
    const projectId = activeProject?.project_id || null;
    if (!projectId || hydratedProjectIdRef.current === projectId) return;
    hydratedProjectIdRef.current = projectId;

    const vs = activeProject?.video_settings;
    if (vs && typeof vs === "object") {
      if (vs.aspectRatio) setAspectRatio(vs.aspectRatio as any);
      if (typeof vs.frameRate === "number") setFrameRate(vs.frameRate);
      if (typeof vs.audioReactiveShake === "boolean")
        setAudioReactiveShake(vs.audioReactiveShake);
      if (vs.shakeIntensity) setShakeIntensity(vs.shakeIntensity as any);
      if (vs.videoFormat) setVideoFormat(vs.videoFormat as any);
      if (vs.backgroundStyle) setBackgroundStyle(vs.backgroundStyle as any);
      if (vs.subtitlesStyle) setSubtitlesStyle(vs.subtitlesStyle as any);
      if (vs.activeTheme) setActiveTheme(vs.activeTheme);
      if (typeof vs.narrationStyle === "string") setNarrationStyle(vs.narrationStyle);
      if (typeof vs.smartSlice === "boolean") setSmartSlice(vs.smartSlice);
    }

    const as = activeProject?.audio_settings;
    if (as && typeof as === "object") {
      const resolvedVoice = as.voiceActor || as.narratorVoice;
      if (
        resolvedVoice &&
        resolvedVoice !== "en_narrator_1" &&
        resolvedVoice !== "Epic Trailer Narrator"
      ) {
        setVoiceActor(resolvedVoice);
      }
      if (typeof as.musicTheme === "string") setMusicTheme(as.musicTheme);
      if (typeof as.volume === "number") setVolume(as.volume);
      if (typeof as.isMuted === "boolean") setIsMuted(as.isMuted);
      if (typeof as.narrationVolume === "number")
        setNarrationVolume(as.narrationVolume);
      if (typeof as.bgmVolume === "number") setBgmVolume(as.bgmVolume);
      if (typeof as.sfxVolume === "number") setSfxVolume(as.sfxVolume);
      if (typeof as.sfxEnabled === "boolean") setSfxEnabled(as.sfxEnabled);
      if (typeof as.speechRate === "number") setSpeechRate(as.speechRate);
      if (typeof as.speechPitch === "number") setSpeechPitch(as.speechPitch);
      if (typeof as.audioDucking === "boolean")
        setAudioDucking(as.audioDucking);
      if (typeof as.narrationStyle === "string" && !vs?.narrationStyle)
        setNarrationStyle(as.narrationStyle);
      if (typeof as.enableDialogueAudio === "boolean") {
        _setEnableDialogueAudio(as.enableDialogueAudio);
        if (typeof as.enableNarrativeAudio !== "boolean") {
          _setEnableNarrativeAudio(!as.enableDialogueAudio);
        }
      }
      if (typeof as.enableNarrativeAudio === "boolean") {
        _setEnableNarrativeAudio(as.enableNarrativeAudio);
      }
    }

    const cs = activeProject?.autocrop_settings;
    if (cs && typeof cs === "object") {
      if (typeof cs.sensitivity === "number")
        setCropSensitivity(cs.sensitivity);
      if (typeof cs.padding === "number") setCropPaddingPx(cs.padding);
      if (cs.backgroundColorMode)
        setCropBackgroundMode(cs.backgroundColorMode);
      if (typeof cs.autoSplitTallStrips === "boolean")
        setAutoSplitTallStrips(cs.autoSplitTallStrips);
      if (cs.aspectRatioLock) setAspectRatioLock(cs.aspectRatioLock);
      if (typeof cs.minPanelAreaPct === "number")
        setMinPanelAreaPct(cs.minPanelAreaPct);
      if (typeof cs.overlapMergeThreshold === "number")
        setOverlapMergeThreshold(
          normalizeOverlapThreshold(cs.overlapMergeThreshold)
        );
      if (typeof cs.useLocalCV === "boolean") setUseLocalCV(cs.useLocalCV);
      if (cs.cropModel) setCropModel(cs.cropModel);
      if (typeof cs.cropMinHeightPx === "number")
        setCropMinHeightPx(cs.cropMinHeightPx);
      if (typeof cs.cropCannyLow === "number") setCropCannyLow(cs.cropCannyLow);
      if (typeof cs.cropCannyHigh === "number")
        setCropCannyHigh(cs.cropCannyHigh);
      if (typeof cs.cropCloseKernelSize === "number")
        setCropCloseKernelSize(cs.cropCloseKernelSize);
      if (cs.cropFocusMode) setCropFocusMode(cs.cropFocusMode);
      if (typeof cs.cropGuidance === "string") setCropGuidance(cs.cropGuidance);
      if (typeof cs.bubbleSensitivity === "number")
        setBubbleSensitivity(cs.bubbleSensitivity);
      if (typeof cs.bubbleDilation === "number")
        setBubbleDilation(cs.bubbleDilation);
      if (typeof cs.bubbleInpaintRadius === "number")
        setBubbleInpaintRadius(cs.bubbleInpaintRadius);
      if (cs.bubbleEraseMethod) setBubbleEraseMethod(cs.bubbleEraseMethod);
      if (cs.bubbleDetectionStyle)
        setBubbleDetectionStyle(cs.bubbleDetectionStyle);
    }
  }, [activeProject?.project_id]);

  // Auto-persist unified Audio, Video, and Auto-Crop configuration + broadcast live updates
  useEffect(() => {
    if (voiceActor) {
      localStorage.setItem("ai_comic_voice", voiceActor);
      localStorage.setItem("ai_comic_voice_actor", voiceActor);
      localStorage.setItem("ai_comic_narrator_voice", voiceActor);
    }
    localStorage.setItem("ai_comic_music", musicTheme);
    localStorage.setItem("ai_comic_music_theme", musicTheme);
    localStorage.setItem("ai_comic_volume", String(volume));
    localStorage.setItem("ai_comic_muted", String(isMuted));
    localStorage.setItem("ai_comic_narration_volume", String(narrationVolume));
    localStorage.setItem("ai_comic_bgm_volume", String(bgmVolume));
    localStorage.setItem("ai_comic_sfx_volume", String(sfxVolume));
    localStorage.setItem("ai_comic_sfx_enabled", String(sfxEnabled));
    localStorage.setItem("app-autoplay-audio", String(autoPlayAudio));
    localStorage.setItem("ai_comic_speech_rate", String(speechRate));
    localStorage.setItem("ai_comic_speech_pitch", String(speechPitch));
    localStorage.setItem("ai_comic_audio_ducking", String(audioDucking));

    try {
      const raw = localStorage.getItem("global_audio_settings");
      const parsed = raw ? JSON.parse(raw) : {};
      Object.assign(parsed, {
        voiceActor,
        narratorVoice: voiceActor,
        musicTheme,
        volume,
        masterVolume: volume,
        isMuted,
        narrationVolume,
        bgmVolume,
        sfxVolume,
        sfxEnabled,
        autoPlayAudio,
        speechRate,
        speechPitch,
        audioDucking,
        enableDialogueAudio,
        enableNarrativeAudio,
      });
      localStorage.setItem("global_audio_settings", JSON.stringify(parsed));
    } catch {}
    notifySettingsUpdated();
  }, [
    voiceActor,
    musicTheme,
    volume,
    isMuted,
    narrationVolume,
    bgmVolume,
    sfxVolume,
    sfxEnabled,
    autoPlayAudio,
    speechRate,
    speechPitch,
    audioDucking,
    enableDialogueAudio,
    enableNarrativeAudio,
  ]);

  useEffect(() => {
    localStorage.setItem("ai_comic_aspectRatio", aspectRatio);
    localStorage.setItem("ai_comic_fps", String(frameRate));
    localStorage.setItem("ai_video_format", videoFormat);
    localStorage.setItem("ai_video_bg_style", backgroundStyle);
    localStorage.setItem("ai_video_subtitles_style", subtitlesStyle);
    localStorage.setItem("ai_video_shake", String(audioReactiveShake));
    localStorage.setItem("ai_video_shake_intensity", String(shakeIntensity));
    localStorage.setItem("ai_comic_narration_style", narrationStyle);
    localStorage.setItem("ai_comic_smart_slice", String(smartSlice));
    localStorage.setItem("ai_comic_model", selectedModel);
    localStorage.setItem("ai_comic_source", selectedSource);
    try {
      localStorage.setItem(
        "global_video_settings",
        JSON.stringify({
          aspectRatio,
          frameRate,
          videoFormat,
          backgroundStyle,
          subtitlesStyle,
          audioReactiveShake,
          shakeIntensity,
          narrationStyle,
          smartSlice,
          activeTheme,
        })
      );
    } catch {}
    notifySettingsUpdated();
  }, [
    aspectRatio,
    frameRate,
    videoFormat,
    backgroundStyle,
    subtitlesStyle,
    audioReactiveShake,
    shakeIntensity,
    narrationStyle,
    smartSlice,
    selectedModel,
    selectedSource,
    activeTheme,
  ]);

  useEffect(() => {
    localStorage.setItem("ai_crop_sensitivity", String(cropSensitivity));
    localStorage.setItem("ai_crop_padding", String(cropPaddingPx));
    localStorage.setItem("ai_crop_bg_mode", cropBackgroundMode);
    localStorage.setItem("ai_crop_auto_split", String(autoSplitTallStrips));
    localStorage.setItem("ai_crop_aspect_lock", aspectRatioLock);
    localStorage.setItem("ai_crop_min_area_pct", String(minPanelAreaPct));
    localStorage.setItem(
      "ai_crop_overlap_merge",
      String(overlapMergeThreshold)
    );
    localStorage.setItem("ai_crop_use_local_cv", String(useLocalCV));
    localStorage.setItem("ai_crop_model", cropModel);
    localStorage.setItem("ai_crop_min_height", String(cropMinHeightPx));
    localStorage.setItem("ai_crop_canny_low", String(cropCannyLow));
    localStorage.setItem("ai_crop_canny_high", String(cropCannyHigh));
    localStorage.setItem(
      "ai_crop_close_kernel",
      String(cropCloseKernelSize)
    );
    localStorage.setItem("ai_crop_active_tab", activeAutoCropTab);
    localStorage.setItem("ai_crop_guidance", cropGuidance);
    localStorage.setItem("ai_crop_focus_mode", cropFocusMode);
    localStorage.setItem("ai_bubble_detection_style", bubbleDetectionStyle);
    localStorage.setItem("ai_bubble_erase_method", bubbleEraseMethod);
    localStorage.setItem("ai_bubble_sensitivity", String(bubbleSensitivity));
    localStorage.setItem("ai_bubble_dilation", String(bubbleDilation));
    localStorage.setItem(
      "ai_bubble_inpaint_radius",
      String(bubbleInpaintRadius)
    );
    try {
      localStorage.setItem(
        "global_autocrop_settings",
        JSON.stringify({
          sensitivity: cropSensitivity,
          padding: cropPaddingPx,
          backgroundColorMode: cropBackgroundMode,
          autoSplitTallStrips,
          aspectRatioLock,
          minPanelAreaPct,
          overlapMergeThreshold,
          useLocalCV,
          cropModel,
          cropMinHeightPx,
          cropCannyLow,
          cropCannyHigh,
          cropCloseKernelSize,
          cropGuidance,
          cropFocusMode,
          bubbleDetectionStyle,
          bubbleEraseMethod,
          bubbleSensitivity,
          bubbleDilation,
          bubbleInpaintRadius,
        })
      );
    } catch {}
    notifySettingsUpdated();
  }, [
    cropSensitivity,
    cropPaddingPx,
    cropBackgroundMode,
    autoSplitTallStrips,
    aspectRatioLock,
    minPanelAreaPct,
    overlapMergeThreshold,
    useLocalCV,
    cropModel,
    cropMinHeightPx,
    cropCannyLow,
    cropCannyHigh,
    cropCloseKernelSize,
    activeAutoCropTab,
    cropGuidance,
    cropFocusMode,
    bubbleDetectionStyle,
    bubbleEraseMethod,
    bubbleSensitivity,
    bubbleDilation,
    bubbleInpaintRadius,
  ]);

  return {
    activeTheme,
    setActiveTheme,
    voiceActor,
    setVoiceActor,
    musicTheme,
    setMusicTheme,
    aspectRatio,
    setAspectRatio,
    selectedModel,
    setSelectedModel,
    selectedSource,
    setSelectedSource,
    frameRate,
    setFrameRate,
    volume,
    setVolume,
    isMuted,
    setIsMuted,
    sfxVolume,
    setSfxVolume,
    sfxEnabled,
    setSfxEnabled,
    autoPlayAudio,
    setAutoPlayAudio,
    narrationVolume,
    setNarrationVolume,
    bgmVolume,
    setBgmVolume,
    audioDucking,
    setAudioDucking,
    speechRate,
    setSpeechRate,
    speechPitch,
    setSpeechPitch,
    enableDialogueAudio,
    setEnableDialogueAudio,
    enableNarrativeAudio,
    setEnableNarrativeAudio,
    audioReactiveShake,
    setAudioReactiveShake,
    shakeIntensity,
    setShakeIntensity,
    videoFormat,
    setVideoFormat,
    backgroundStyle,
    setBackgroundStyle,
    subtitlesStyle,
    setSubtitlesStyle,
    narrationStyle,
    setNarrationStyle,
    smartSlice,
    setSmartSlice,
    cropSensitivity,
    setCropSensitivity,
    cropPaddingPx,
    setCropPaddingPx,
    cropBackgroundMode,
    setCropBackgroundMode,
    autoSplitTallStrips,
    setAutoSplitTallStrips,
    aspectRatioLock,
    setAspectRatioLock,
    minPanelAreaPct,
    setMinPanelAreaPct,
    overlapMergeThreshold,
    setOverlapMergeThreshold,
    useLocalCV,
    setUseLocalCV,
    cropModel,
    setCropModel,
    cropMinHeightPx,
    setCropMinHeightPx,
    cropCannyLow,
    setCropCannyLow,
    cropCannyHigh,
    setCropCannyHigh,
    cropCloseKernelSize,
    setCropCloseKernelSize,
    activeAutoCropTab,
    setActiveAutoCropTab,
    cropGuidance,
    setCropGuidance,
    cropFocusMode,
    setCropFocusMode,
    bubbleDetectionStyle,
    setBubbleDetectionStyle,
    bubbleEraseMethod,
    setBubbleEraseMethod,
    bubbleSensitivity,
    setBubbleSensitivity,
    bubbleDilation,
    setBubbleDilation,
    bubbleInpaintRadius,
    setBubbleInpaintRadius,
  };
}

export { useAppEditorSettings as useEditorSettings };
