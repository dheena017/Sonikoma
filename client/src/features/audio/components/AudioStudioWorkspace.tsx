import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Headphones,
  Layers,
  Loader2,
  Mic,
  Music,
  Play,
  Plus,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  Wand2,
} from "lucide-react";
import * as audioApi from "@/shared/api/client/audio";
import {
  BgmLibraryItem,
  MasteringPresetId,
  MasteringPresetInfo,
  MixExportFormat,
  SfxLibraryItem,
  StudioLayerTab,
  TimelineSfxCue,
} from "@/features/audio/types";

interface AudioStudioWorkspaceProps {
  panels?: any[];
  setPanels?: (panels: any) => void;
  projectId?: string | null;
  fetchWithInterceptor?: any;
  addNotification?: (
    msg: string,
    type?: "success" | "error" | "info" | "warning"
  ) => void;
  embedded?: boolean;
}

const LAYER_TABS: {
  id: StudioLayerTab;
  num: string;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: "voiceover", num: "1", label: "Voiceover", icon: Mic },
  { id: "acting", num: "2", label: "Acting & Pacing", icon: Sparkles },
  { id: "mastering", num: "3", label: "Mastering", icon: Sliders },
  { id: "sfx", num: "4", label: "SFX & Foley", icon: Volume2 },
  { id: "bgm", num: "5", label: "Music (BGM)", icon: Music },
  { id: "mix", num: "6", label: "Mix & Export", icon: Layers },
];

export default function AudioStudioWorkspace({
  panels = [],
  setPanels,
  projectId,
  fetchWithInterceptor,
  addNotification,
  embedded = false,
}: AudioStudioWorkspaceProps) {
  const fetcher = fetchWithInterceptor || fetch;
  const sfxFileRef = useRef<HTMLInputElement | null>(null);
  const bgmFileRef = useRef<HTMLInputElement | null>(null);

  const [activeLayer, setActiveLayer] = useState<StudioLayerTab>("voiceover");
  const [statusData, setStatusData] = useState<any>(null);
  const [downloadingModels, setDownloadingModels] = useState(false);

  // Layer 1 state
  const [voices, setVoices] = useState<audioApi.VoiceCatalogItem[]>([]);
  const [voiceEngine, setVoiceEngine] = useState<"auto" | "kokoro" | "edge_tts">("auto");
  const [selectedVoice, setSelectedVoice] = useState("af_heart");
  const [scriptText, setScriptText] = useState(
    "The gate opened slowly... [reveal] Stand back! [fight] Nobody crosses this threshold!"
  );
  const [voiceSpeed, setVoiceSpeed] = useState(1.0);
  const [synthesizing, setSynthesizing] = useState(false);
  const [batching, setBatching] = useState(false);
  const [voiceAudioUrl, setVoiceAudioUrl] = useState<string>("");
  const [voicePeaks, setVoicePeaks] = useState<number[]>([]);
  const [voiceDuration, setVoiceDuration] = useState<number>(0);

  // Layer 2 state
  const [defaultEmotion, setDefaultEmotion] = useState("normal");
  const [tensionSpeed, setTensionSpeed] = useState(0.88);
  const [fightSpeed, setFightSpeed] = useState(1.08);
  const [revealPauseSec, setRevealPauseSec] = useState(0.65);
  const [beatsPreview, setBeatsPreview] = useState<any[]>([]);
  const [cloudAdapter, setCloudAdapter] = useState<
    "step-audio-editx" | "qwen3-tts" | "fish-audio-drama-3"
  >("step-audio-editx");
  const [cloudEmotion, setCloudEmotion] = useState("serious");
  const [cloudRunning, setCloudRunning] = useState(false);

  // Layer 3 state
  const [presets, setPresets] = useState<MasteringPresetInfo[]>([]);
  const [masterPreset, setMasterPreset] = useState<MasteringPresetId>("studio_host");
  const [denoiseEnabled, setDenoiseEnabled] = useState(true);
  const [highpassHz, setHighpassHz] = useState(90);
  const [lowShelfDb, setLowShelfDb] = useState(2.5);
  const [presenceDb, setPresenceDb] = useState(3.0);
  const [limiterCeilingDb, setLimiterCeilingDb] = useState(-1.5);
  const [targetLufs, setTargetLufs] = useState(-14.0);
  const [mastering, setMastering] = useState(false);
  const [masteredUrl, setMasteredUrl] = useState("");
  const [loudnessStats, setLoudnessStats] = useState<any>(null);

  // Layer 4 state
  const [sfxLibrary, setSfxLibrary] = useState<SfxLibraryItem[]>([]);
  const [sfxQuery, setSfxQuery] = useState("sword clash");
  const [sfxCc0Only, setSfxCc0Only] = useState(true);
  const [sfxResults, setSfxResults] = useState<any[]>([]);
  const [pixabayLink, setPixabayLink] = useState(
    "https://pixabay.com/sound-effects/search/sword%20clash/"
  );
  const [sfxSearching, setSfxSearching] = useState(false);
  const [sfxPrompt, setSfxPrompt] = useState("dramatic sword impact");
  const [sfxCues, setSfxCues] = useState<TimelineSfxCue[]>([]);

  // Layer 5 state
  const [bgmLibrary, setBgmLibrary] = useState<BgmLibraryItem[]>([]);
  const [selectedBgmUrl, setSelectedBgmUrl] = useState("");
  const [selectedBgmSource, setSelectedBgmSource] = useState("elevenmusic");
  const [selectedBgmTitle, setSelectedBgmTitle] = useState("");
  const [bgmSourceUploadTag, setBgmSourceUploadTag] = useState("elevenmusic");
  const [cloudBgmPrompt, setCloudBgmPrompt] = useState(
    "dark tense orchestral anime boss battle instrumental"
  );
  const [cloudBgmEngine, setCloudBgmEngine] = useState<
    "ace-step-1.5" | "diffrhythm-2"
  >("ace-step-1.5");

  // Layer 6 state
  const [bgmLevelDb, setBgmLevelDb] = useState(-20);
  const [duckingEnabled, setDuckingEnabled] = useState(true);
  const [duckingDb, setDuckingDb] = useState(8);
  const [exportFormat, setExportFormat] = useState<MixExportFormat>("aac");
  const [mixing, setMixing] = useState(false);
  const [finalMixUrl, setFinalMixUrl] = useState("");
  const [mixLoudness, setMixLoudness] = useState<any>(null);
  const [attributionText, setAttributionText] = useState("");

  const refreshAll = async () => {
    try {
      const [st, vRes, pRes, sRes, bRes] = await Promise.all([
        audioApi.getAudioStatus(fetcher),
        audioApi.getAudioVoices(fetcher),
        audioApi.getMasteringPresets(fetcher),
        audioApi.getSfxLibrary(fetcher),
        audioApi.getBgmLibrary(fetcher),
      ]);
      if (st?.layers) setStatusData(st.layers);
      if (Array.isArray(vRes?.voices)) setVoices(vRes.voices);
      if (Array.isArray(pRes?.presets)) setPresets(pRes.presets);
      if (Array.isArray(sRes?.items)) setSfxLibrary(sRes.items);
      if (Array.isArray(bRes?.items)) {
        setBgmLibrary(bRes.items);
        if (!selectedBgmUrl && bRes.items[0]) {
          setSelectedBgmUrl(bRes.items[0].audio_url);
          setSelectedBgmSource(bRes.items[0].source);
          setSelectedBgmTitle(bRes.items[0].title);
        }
      }
    } catch {
      // keep initial empty
    }
  };

  useEffect(() => {
    refreshAll();
  }, []);

  const activeVoiceTrack = masteredUrl || voiceAudioUrl;
  const kokoroReady = Boolean(statusData?.layer_1_voiceover?.kokoro_ready);

  const handleDownloadKokoro = async () => {
    try {
      setDownloadingModels(true);
      addNotification?.(
        "Downloading Kokoro-82M int8 ONNX weights (~116 MB)...",
        "info"
      );
      await audioApi.downloadKokoroModels(fetcher, false);
      await refreshAll();
      addNotification?.("Kokoro-82M int8 ready locally on CPU!", "success");
    } catch (err: any) {
      addNotification?.(err?.message || "Kokoro download failed.", "error");
    } finally {
      setDownloadingModels(false);
    }
  };

  const handleSynthesizeVoice = async (withPacing = true) => {
    if (!scriptText.trim()) return;
    try {
      setSynthesizing(true);
      const res = await audioApi.synthesizeVoice(fetcher, {
        text: scriptText,
        voice: selectedVoice,
        engine: voiceEngine,
        speed: voiceSpeed,
        emotion: defaultEmotion,
        pacing_mode: withPacing ? "auto" : "none",
        reveal_pause_sec: revealPauseSec,
        auto_master: false,
      });
      if (res?.audio_url) {
        setVoiceAudioUrl(res.audio_url);
        setVoicePeaks(res.peaks || []);
        setVoiceDuration(res.duration || 0);
        setBeatsPreview(res.beats || []);
        setMasteredUrl("");
        addNotification?.(
          `Generated WAV (${res.duration}s via ${res.engine})`,
          "success"
        );
      }
    } catch (err: any) {
      addNotification?.(err?.message || "Voice synthesis failed.", "error");
    } finally {
      setSynthesizing(false);
    }
  };

  const handleBatchStoryboard = async () => {
    if (!panels.length) {
      addNotification?.("No storyboard panels loaded.", "warning");
      return;
    }
    try {
      setBatching(true);
      const res = await audioApi.batchSynthesizeVoice(fetcher, {
        project_id: projectId,
        panels: panels.map((p: any) => ({
          id: p.id,
          speech_text: p.speech_text || "",
          narrative: p.narrative || "",
          voice: p.voice || selectedVoice,
        })),
        voice: selectedVoice,
        engine: voiceEngine,
        speed: voiceSpeed,
        pacing_mode: "auto",
        auto_master: true,
        mastering_preset: masterPreset,
      });
      if (res?.success && Array.isArray(res.panels) && setPanels) {
        const byId = new Map(res.panels.map((x: any) => [x.id, x]));
        setPanels((prev: any[]) =>
          prev.map((p) => {
            const match: any = byId.get(p.id);
            if (!match) return p;
            return {
              ...p,
              audio_url: match.audio_url || p.audio_url,
              narrative_audio_url:
                match.narrative_audio_url || p.narrative_audio_url,
              duration:
                match.duration && match.duration > 0
                  ? Math.max(p.duration || 3.5, match.duration + 0.3)
                  : p.duration,
            };
          })
        );
        addNotification?.(
          `Synthesized & mastered ${res.count} panels cleanly.`,
          "success"
        );
      }
    } catch (err: any) {
      addNotification?.(err?.message || "Batch synthesis failed.", "error");
    } finally {
      setBatching(false);
    }
  };

  const handleApplyPacing = async () => {
    if (!scriptText.trim()) return;
    try {
      setSynthesizing(true);
      const res = await audioApi.paceAudioScript(fetcher, {
        text: scriptText,
        voice: selectedVoice,
        engine: voiceEngine,
        default_emotion: defaultEmotion,
        reveal_pause_sec: revealPauseSec,
        tension_speed: tensionSpeed,
        fight_speed: fightSpeed,
      });
      if (res?.audio_url) {
        setVoiceAudioUrl(res.audio_url);
        setVoiceDuration(res.duration || 0);
        setVoicePeaks(res.peaks || []);
        setBeatsPreview(res.beats || []);
        addNotification?.(
          `Applied ${res.beats?.length || 1} dramatic pacing beats (${res.duration}s).`,
          "success"
        );
      }
    } catch (err: any) {
      addNotification?.(err?.message || "Pacing synthesis failed.", "error");
    } finally {
      setSynthesizing(false);
    }
  };

  const handleCloudActing = async () => {
    try {
      setCloudRunning(true);
      const res = await audioApi.editCloudActing(fetcher, {
        adapter: cloudAdapter,
        source_audio_url: activeVoiceTrack || undefined,
        text: scriptText,
        emotion: cloudEmotion,
      });
      if (res?.audio_url) {
        setVoiceAudioUrl(res.audio_url);
        setVoicePeaks(res.peaks || []);
        addNotification?.(`Applied ${cloudAdapter} acting transform.`, "success");
      } else {
        addNotification?.(`Cloud adapter ${cloudAdapter} responded.`, "info");
      }
    } catch (err: any) {
      addNotification?.(
        err?.message || "Configure Cloud GPU URL in .env to run remote acting.",
        "warning"
      );
    } finally {
      setCloudRunning(false);
    }
  };

  const handleMasterAudio = async () => {
    if (!voiceAudioUrl) {
      addNotification?.("Synthesize or select a voice track first.", "warning");
      return;
    }
    try {
      setMastering(true);
      const res = await audioApi.masterAudioTrack(fetcher, {
        audio_url: voiceAudioUrl,
        preset: masterPreset,
        denoise: denoiseEnabled,
        highpass_hz: highpassHz,
        low_shelf_db: lowShelfDb,
        presence_db: presenceDb,
        limiter_ceiling_db: limiterCeilingDb,
        target_lufs: targetLufs,
        normalize_loudness: true,
      });
      if (res?.audio_url) {
        setMasteredUrl(res.audio_url);
        setLoudnessStats(res.loudness);
        setVoicePeaks(res.peaks || voicePeaks);
        addNotification?.(
          `Mastered (${res.mastering_engine}) at ${res.loudness?.output_lufs ?? targetLufs} LUFS.`,
          "success"
        );
      }
    } catch (err: any) {
      addNotification?.(err?.message || "Mastering failed.", "error");
    } finally {
      setMastering(false);
    }
  };

  const handlePresetClick = (p: MasteringPresetInfo) => {
    setMasterPreset(p.id);
    setHighpassHz(p.highpass_hz);
    setLowShelfDb(p.low_shelf_db);
    setPresenceDb(p.presence_db);
    setLimiterCeilingDb(p.limiter_ceiling_db);
  };

  const handleSearchSfx = async () => {
    if (!sfxQuery.trim()) return;
    try {
      setSfxSearching(true);
      const res = await audioApi.searchSfxSources(fetcher, {
        query: sfxQuery,
        cc0_only: sfxCc0Only,
      });
      setSfxResults(res?.results || []);
      if (res?.external_links?.pixabay_sfx_url) {
        setPixabayLink(res.external_links.pixabay_sfx_url);
      }
      if (res?.freesound_status === "missing_api_key") {
        addNotification?.(
          "Set FREESOUND_API_KEY in .env for direct Freesound API results, or use Pixabay / Procedural SFX.",
          "info"
        );
      }
    } catch (err: any) {
      addNotification?.(err?.message || "SFX search failed.", "error");
    } finally {
      setSfxSearching(false);
    }
  };

  const handleImportFreesound = async (row: any) => {
    if (!row?.preview_url) return;
    try {
      const res = await audioApi.importSfxFromUrl(fetcher, {
        name: row.name,
        url: row.preview_url,
        source: "freesound",
        license: row.license,
        author: row.author,
        tags: row.tags || [],
      });
      if (res?.item) {
        setSfxLibrary((prev) => [res.item, ...prev]);
        addNotification?.(`Imported SFX '${res.item.name}' as WAV.`, "success");
      }
    } catch (err: any) {
      addNotification?.(err?.message || "Failed to import SFX.", "error");
    }
  };

  const handleSynthProceduralSfx = async () => {
    try {
      const res = await audioApi.generateSfxClip(fetcher, {
        prompt: sfxPrompt,
        duration_sec: 2.0,
        engine: "local_procedural",
      });
      if (res?.item) {
        setSfxLibrary((prev) => [res.item, ...prev]);
        addNotification?.(`Synthesized '${res.item.name}' WAV.`, "success");
      }
    } catch (err: any) {
      addNotification?.(err?.message || "Procedural SFX failed.", "error");
    }
  };

  const handleUploadSfx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    try {
      const res = await audioApi.uploadSfxFile(fetcher, file, {
        name: file.name.replace(/\.[^/.]+$/, ""),
        source: "pixabay",
        license: "Pixabay Content License (No Attribution)",
      });
      if (res?.item) {
        setSfxLibrary((prev) => [res.item, ...prev]);
        addNotification?.(`Uploaded SFX '${res.item.name}' to library.`, "success");
      }
    } catch (err: any) {
      addNotification?.(err?.message || "SFX upload failed.", "error");
    }
  };

  const handleUploadBgm = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    try {
      const isEleven = bgmSourceUploadTag === "elevenmusic";
      const res = await audioApi.uploadBgmFile(fetcher, file, {
        title: file.name.replace(/\.[^/.]+$/, ""),
        source: bgmSourceUploadTag,
        license: isEleven
          ? "ElevenMusic Free Commercial (Credit Required)"
          : "Royalty-Free Custom",
        credit_text: isEleven ? "Music: Made with ElevenMusic" : "",
      });
      if (res?.item) {
        setBgmLibrary((prev) => [res.item, ...prev]);
        setSelectedBgmUrl(res.item.audio_url);
        setSelectedBgmSource(res.item.source);
        setSelectedBgmTitle(res.item.title);
        addNotification?.(
          isEleven
            ? "Uploaded ElevenMusic track & added description credit!"
            : "Uploaded BGM track cleanly.",
          "success"
        );
      }
    } catch (err: any) {
      addNotification?.(err?.message || "BGM upload failed.", "error");
    }
  };

  const handleGenerateCloudBgm = async () => {
    try {
      const res = await audioApi.generateCloudBgm(fetcher, {
        prompt: cloudBgmPrompt,
        duration_sec: 30,
        engine: cloudBgmEngine,
      });
      if (res?.item) {
        setBgmLibrary((prev) => [res.item, ...prev]);
        setSelectedBgmUrl(res.item.audio_url);
        setSelectedBgmSource(cloudBgmEngine);
        addNotification?.(`Generated BGM via ${cloudBgmEngine}.`, "success");
      }
    } catch (err: any) {
      addNotification?.(
        err?.message || "Set ACESTEP_URL or DIFFRHYTHM2_URL in .env for Cloud GPU BGM.",
        "warning"
      );
    }
  };

  const addCueToMix = (item: SfxLibraryItem) => {
    setSfxCues((prev) => [
      ...prev,
      {
        id: `${item.id}_${Date.now()}`,
        name: item.name,
        audio_url: item.audio_url,
        offset_ms: prev.length * 1200,
        gain_db: -9.0,
        license: item.license,
        author: item.author,
        source: item.source,
      },
    ]);
    addNotification?.(`Queued SFX '${item.name}' at -9 dB.`, "info");
  };

  const handleRenderFinalMix = async () => {
    if (!activeVoiceTrack) {
      addNotification?.("Synthesize or master a voice track first.", "warning");
      return;
    }
    try {
      setMixing(true);
      const res = await audioApi.mixAudioTracks(fetcher, {
        voice_url: activeVoiceTrack,
        sfx_cues: sfxCues,
        bgm_url: selectedBgmUrl || undefined,
        bgm_level_db: bgmLevelDb,
        ducking_enabled: duckingEnabled,
        ducking_db: duckingDb,
        normalize_lufs: true,
        target_lufs: targetLufs,
        export_format: exportFormat,
        project_id: projectId,
        bgm_source: selectedBgmSource,
        bgm_title: selectedBgmTitle,
      });
      if (res?.audio_url) {
        setFinalMixUrl(res.audio_url);
        setMixLoudness(res.loudness);
        setAttributionText(res.attribution_text || "");
        addNotification?.(
          `Mixed & exported ${exportFormat.toUpperCase()} (${res.loudness?.output_lufs ?? -14} LUFS)!`,
          "success"
        );
      }
    } catch (err: any) {
      addNotification?.(err?.message || "Multi-track mix failed.", "error");
    } finally {
      setMixing(false);
    }
  };

  const filteredVoices = useMemo(() => {
    if (voiceEngine === "auto") return voices;
    return voices.filter((v) => v.provider === voiceEngine);
  }, [voices, voiceEngine]);

  return (
    <div
      className={`w-full text-[#E5E5E5] flex flex-col gap-5 text-left ${
        embedded ? "p-3 sm:p-5" : "p-4 sm:p-6 max-w-7xl mx-auto"
      }`}
    >
      <input
        ref={sfxFileRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={handleUploadSfx}
      />
      <input
        ref={bgmFileRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={handleUploadBgm}
      />

      {/* Top Studio Header */}
      <div className="rounded-2xl border border-[#262626] bg-[#121212] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5 text-[#3B82F6]" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              6-Layer Commercial-Safe Audio Studio
            </h1>
            <p className="text-xs text-neutral-400 mt-0.5">
              Kokoro-82M int8 + Edge-TTS · Pacing · DeepFilterNet3 + Pedalboard · Freesound/Pixabay SFX · ElevenMusic/ACE-Step · FFmpeg sidechaincompress (-14 LUFS)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!kokoroReady && (
            <button
              type="button"
              onClick={handleDownloadKokoro}
              disabled={downloadingModels}
              className="h-9 px-3.5 rounded-xl bg-[#1E293B] hover:bg-[#26354D] border border-[#3B82F6]/40 text-xs font-semibold text-[#93C5FD] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {downloadingModels ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Download Kokoro-82M int8 (~116 MB)</span>
            </button>
          )}
          {kokoroReady && (
            <span className="h-8 px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Kokoro-82M int8 Ready
            </span>
          )}
          {panels.length > 0 && (
            <button
              type="button"
              onClick={handleBatchStoryboard}
              disabled={batching}
              className="h-9 px-4 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              {batching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              <span>Dub &amp; Master All {panels.length} Panels</span>
            </button>
          )}
        </div>
      </div>

      {/* 6-Layer Navigation Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {LAYER_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeLayer === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveLayer(tab.id)}
              className={`h-11 px-3 rounded-xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                active
                  ? "bg-[#3B82F6] border-[#3B82F6] text-white"
                  : "bg-[#121212] hover:bg-[#1A1A1A] border-[#262626] text-neutral-300"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md text-[10px] font-mono font-bold flex items-center justify-center shrink-0 ${
                  active ? "bg-white/20 text-white" : "bg-[#1E1E1E] text-[#3B82F6]"
                }`}
              >
                L{tab.num}
              </span>
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="text-xs font-semibold truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Layer Workspace */}
      <div className="rounded-2xl border border-[#262626] bg-[#121212] p-5 sm:p-6 space-y-5">
        {activeLayer === "voiceover" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase text-neutral-400">
                  TTS Engine Routing
                </label>
                <select
                  value={voiceEngine}
                  onChange={(e) => setVoiceEngine(e.target.value as any)}
                  className="w-full h-10 px-3 rounded-xl bg-[#0D0D0D] border border-[#2F2F2F] text-xs text-white"
                >
                  <option value="auto">Auto (Kokoro int8 EN + Edge-TTS Tamil)</option>
                  <option value="kokoro">Kokoro-82M int8 (Local CPU Apache 2.0)</option>
                  <option value="edge_tts">Edge-TTS (Tamil &amp; 100+ Languages)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase text-neutral-400">
                  Voice Profile ({filteredVoices.length})
                </label>
                <select
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#0D0D0D] border border-[#2F2F2F] text-xs text-white"
                >
                  {filteredVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {v.lang} ({v.provider_label})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase text-neutral-400">
                  Base Speed ({voiceSpeed.toFixed(2)}x)
                </label>
                <input
                  type="range"
                  min={0.75}
                  max={1.3}
                  step={0.05}
                  value={voiceSpeed}
                  onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))}
                  className="w-full accent-[#3B82F6] mt-2"
                />
              </div>
            </div>

            {panels.length > 0 && (
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[11px] font-mono text-neutral-400 mr-1">
                  Load Panel Line:
                </span>
                {panels.slice(0, 12).map((p: any, idx: number) => (
                  <button
                    key={p.id ?? idx}
                    type="button"
                    onClick={() =>
                      setScriptText(
                        p.speech_text || p.narrative || `Panel ${idx + 1} line`
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#1A1A1A] hover:bg-[#252525] border border-[#2F2F2F] text-[11px] font-mono text-neutral-300 cursor-pointer"
                  >
                    #{idx + 1}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[11px] font-mono uppercase text-neutral-400">
                Narration / Dialogue Script (supports [reveal], [fight], [tension], (whispers))
              </label>
              <textarea
                rows={4}
                value={scriptText}
                onChange={(e) => setScriptText(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#0D0D0D] border border-[#2F2F2F] focus:border-[#3B82F6] text-sm text-white outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleSynthesizeVoice(true)}
                disabled={synthesizing}
                className="h-10 px-5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
              >
                {synthesizing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>Synthesize WAV Intermediate</span>
              </button>

              {voiceAudioUrl && (
                <div className="flex items-center gap-3 flex-1 min-w-[240px] bg-[#0D0D0D] border border-[#262626] rounded-xl px-3 py-2">
                  <audio controls src={voiceAudioUrl} className="h-8 w-full" />
                  <span className="text-[11px] font-mono text-neutral-400 shrink-0">
                    {voiceDuration}s WAV
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {activeLayer === "acting" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-[#262626] bg-[#161616] p-4 space-y-4">
              <h3 className="text-sm font-bold text-white">
                Programmatic Beat Pacing (Local CPU)
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-neutral-400">
                    Tension Speed ({tensionSpeed}x)
                  </label>
                  <input
                    type="range"
                    min={0.8}
                    max={0.95}
                    step={0.01}
                    value={tensionSpeed}
                    onChange={(e) => setTensionSpeed(parseFloat(e.target.value))}
                    className="w-full accent-[#3B82F6]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-neutral-400">
                    Fight Speed ({fightSpeed}x)
                  </label>
                  <input
                    type="range"
                    min={1.02}
                    max={1.15}
                    step={0.01}
                    value={fightSpeed}
                    onChange={(e) => setFightSpeed(parseFloat(e.target.value))}
                    className="w-full accent-[#3B82F6]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-neutral-400">
                    Pre-Reveal Pause ({revealPauseSec}s)
                  </label>
                  <input
                    type="range"
                    min={0.3}
                    max={1.0}
                    step={0.05}
                    value={revealPauseSec}
                    onChange={(e) => setRevealPauseSec(parseFloat(e.target.value))}
                    className="w-full accent-[#3B82F6]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-neutral-400">
                    Default Scene Emotion
                  </label>
                  <select
                    value={defaultEmotion}
                    onChange={(e) => setDefaultEmotion(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg bg-[#0D0D0D] border border-[#2F2F2F] text-xs text-white"
                  >
                    <option value="normal">Normal (1.0x)</option>
                    <option value="tension">Tension (0.88x)</option>
                    <option value="whisper">Whisper (0.90x)</option>
                    <option value="fight">Fight / Action (1.08x)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleApplyPacing}
                disabled={synthesizing}
                className="h-9 px-4 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
              >
                Render Paced Beats WAV
              </button>

              {beatsPreview.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  {beatsPreview.map((b, i) => (
                    <div
                      key={i}
                      className="text-[11px] font-mono bg-[#0D0D0D] border border-[#262626] rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <span className="truncate text-neutral-200">{b.text}</span>
                      <span className="text-[#93C5FD] shrink-0">
                        {b.emotion} · {b.speed}x · +{b.pause_before_sec}s
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#262626] bg-[#161616] p-4 space-y-4">
              <h3 className="text-sm font-bold text-white">
                Cloud GPU Acting Adapters (Optional Remote Server)
              </h3>
              <p className="text-xs text-neutral-400">
                Requires endpoint URLs in `.env` (`STEP_AUDIO_EDITX_URL`, `QWEN3_TTS_URL`, `FISH_AUDIO_DRAMA3_URL`).
              </p>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={cloudAdapter}
                  onChange={(e) => setCloudAdapter(e.target.value as any)}
                  className="h-9 px-3 rounded-lg bg-[#0D0D0D] border border-[#2F2F2F] text-xs text-white"
                >
                  <option value="step-audio-editx">Step-Audio-EditX (WAV Edit)</option>
                  <option value="qwen3-tts">Qwen3-TTS (Emotion)</option>
                  <option value="fish-audio-drama-3">Fish Audio Drama 3 (16 Speakers)</option>
                </select>
                <select
                  value={cloudEmotion}
                  onChange={(e) => setCloudEmotion(e.target.value)}
                  className="h-9 px-3 rounded-lg bg-[#0D0D0D] border border-[#2F2F2F] text-xs text-white"
                >
                  <option value="serious">Serious</option>
                  <option value="angry">Angry</option>
                  <option value="fearful">Fearful</option>
                  <option value="sad">Sad</option>
                  <option value="whisper">Whisper</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleCloudActing}
                disabled={cloudRunning}
                className="h-9 px-4 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#353535] text-xs font-semibold text-white cursor-pointer"
              >
                {cloudRunning ? "Running Cloud GPU..." : "Dispatch Cloud GPU Edit"}
              </button>
            </div>
          </div>
        )}

        {activeLayer === "mastering" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePresetClick(p)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    masterPreset === p.id
                      ? "bg-[#192130] border-[#3B82F6] text-white"
                      : "bg-[#161616] border-[#262626] text-neutral-300"
                  }`}
                >
                  <div className="text-xs font-bold">{p.name}</div>
                  <div className="text-[10px] text-neutral-400 mt-1 line-clamp-2">
                    {p.description}
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-6 gap-4 bg-[#161616] border border-[#262626] rounded-xl p-4">
              <label className="flex items-center gap-2 text-xs text-white col-span-2 sm:col-span-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={denoiseEnabled}
                  onChange={(e) => setDenoiseEnabled(e.target.checked)}
                  className="accent-[#3B82F6]"
                />
                <span>DeepFilterNet3 Denoise</span>
              </label>
              <div>
                <div className="text-[11px] text-neutral-400">HPF ({highpassHz} Hz)</div>
                <input type="range" min={60} max={320} value={highpassHz} onChange={(e) => setHighpassHz(Number(e.target.value))} className="w-full accent-[#3B82F6]" />
              </div>
              <div>
                <div className="text-[11px] text-neutral-400">Warmth ({lowShelfDb} dB)</div>
                <input type="range" min={-4} max={6} step={0.5} value={lowShelfDb} onChange={(e) => setLowShelfDb(Number(e.target.value))} className="w-full accent-[#3B82F6]" />
              </div>
              <div>
                <div className="text-[11px] text-neutral-400">Presence ({presenceDb} dB)</div>
                <input type="range" min={-4} max={6} step={0.5} value={presenceDb} onChange={(e) => setPresenceDb(Number(e.target.value))} className="w-full accent-[#3B82F6]" />
              </div>
              <div>
                <div className="text-[11px] text-neutral-400">Limiter ({limiterCeilingDb} dB)</div>
                <input type="range" min={-4} max={-0.5} step={0.5} value={limiterCeilingDb} onChange={(e) => setLimiterCeilingDb(Number(e.target.value))} className="w-full accent-[#3B82F6]" />
              </div>
              <div>
                <div className="text-[11px] text-neutral-400">Target ({targetLufs} LUFS)</div>
                <input type="range" min={-18} max={-10} step={0.5} value={targetLufs} onChange={(e) => setTargetLufs(Number(e.target.value))} className="w-full accent-[#3B82F6]" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleMasterAudio}
                disabled={mastering || !voiceAudioUrl}
                className="h-10 px-5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
              >
                {mastering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sliders className="w-4 h-4" />}
                <span>Master with Pedalboard + -14 LUFS</span>
              </button>

              {masteredUrl && (
                <div className="flex items-center gap-3 flex-1 min-w-[260px] bg-[#0D0D0D] border border-emerald-500/30 rounded-xl px-3 py-2">
                  <audio controls src={masteredUrl} className="h-8 w-full" />
                  <span className="text-[11px] font-mono text-emerald-400 shrink-0">
                    {loudnessStats?.output_lufs ?? -14} LUFS · {loudnessStats?.output_tp_db ?? -1.5} dBTP
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {activeLayer === "sfx" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="h-10 flex-1 min-w-[200px] flex items-center gap-2 px-3 rounded-xl bg-[#0D0D0D] border border-[#2F2F2F]">
                <Search className="w-3.5 h-3.5 text-neutral-500" />
                <input
                  value={sfxQuery}
                  onChange={(e) => setSfxQuery(e.target.value)}
                  placeholder="Search Freesound / Pixabay SFX (e.g. sword clash, rain)..."
                  className="bg-transparent text-xs text-white outline-none w-full"
                />
              </div>
              <label className="flex items-center gap-1.5 text-xs text-neutral-300 px-2">
                <input type="checkbox" checked={sfxCc0Only} onChange={(e) => setSfxCc0Only(e.target.checked)} className="accent-[#3B82F6]" />
                <span>CC0 No-Attribution</span>
              </label>
              <button
                type="button"
                onClick={handleSearchSfx}
                disabled={sfxSearching}
                className="h-10 px-4 rounded-xl bg-[#3B82F6] text-xs font-semibold text-white cursor-pointer"
              >
                {sfxSearching ? "Searching..." : "Search Freesound"}
              </button>
              <a
                href={pixabayLink}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-3.5 rounded-xl bg-[#1E1E1E] border border-[#2F2F2F] text-xs font-semibold text-neutral-200 inline-flex items-center gap-1.5"
              >
                <span>Browse Pixabay SFX</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => sfxFileRef.current?.click()}
                className="h-10 px-3.5 rounded-xl bg-[#1E1E1E] border border-[#2F2F2F] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Upload Pixabay/Local WAV</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 bg-[#161616] border border-[#262626] rounded-xl p-3">
              <input
                value={sfxPrompt}
                onChange={(e) => setSfxPrompt(e.target.value)}
                className="flex-1 min-w-[200px] h-9 px-3 rounded-lg bg-[#0D0D0D] border border-[#2F2F2F] text-xs text-white"
                placeholder="Synthesize local offline CPU SFX (impact, whoosh, riser, sword_clash, rain)"
              />
              <button
                type="button"
                onClick={handleSynthProceduralSfx}
                className="h-9 px-4 rounded-lg bg-[#1E293B] border border-[#3B82F6]/40 text-xs font-semibold text-[#93C5FD] cursor-pointer"
              >
                Generate Offline CPU SFX
              </button>
            </div>

            {sfxResults.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {sfxResults.map((row) => (
                  <div
                    key={row.id}
                    className="p-3 rounded-xl bg-[#161616] border border-[#262626] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{row.name}</div>
                      <div className="text-[10px] font-mono text-neutral-400">
                        {row.license} · {row.duration}s
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleImportFreesound(row)}
                      className="px-3 py-1.5 rounded-lg bg-[#3B82F6] text-xs font-semibold text-white cursor-pointer shrink-0"
                    >
                      Import WAV
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-mono text-neutral-400 uppercase">
                Local SFX Library ({sfxLibrary.length}) — Click + Cue to layer into Mix
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {sfxLibrary.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#161616] border border-[#262626] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">{item.name}</div>
                      <div className="text-[10px] font-mono text-neutral-400 truncate">
                        {item.source} · {item.license} · {item.duration}s
                      </div>
                      <audio controls src={item.audio_url} className="h-7 w-full mt-1.5" />
                    </div>
                    <button
                      type="button"
                      onClick={() => addCueToMix(item)}
                      className="h-8 px-3 rounded-lg bg-[#1E1E1E] hover:bg-[#3B82F6] border border-[#2F2F2F] text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Cue</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeLayer === "bgm" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#161616] border border-[#262626] space-y-3">
                <h3 className="text-sm font-bold text-white">
                  Upload Background Music (ElevenMusic Lossless WAV / MP3)
                </h3>
                <p className="text-xs text-neutral-400">
                  Tracks tagged <strong className="text-white">ElevenMusic</strong> automatically append <code className="text-[#93C5FD]">Music: Made with ElevenMusic</code> to your project description export.
                </p>
                <div className="flex items-center gap-2">
                  <select
                    value={bgmSourceUploadTag}
                    onChange={(e) => setBgmSourceUploadTag(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#0D0D0D] border border-[#2F2F2F] text-xs text-white"
                  >
                    <option value="elevenmusic">ElevenMusic (Free Commercial w/ Credit)</option>
                    <option value="royalty_free">Custom Royalty-Free BGM</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => bgmFileRef.current?.click()}
                    className="h-9 px-4 rounded-lg bg-[#3B82F6] text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Track</span>
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#161616] border border-[#262626] space-y-3">
                <h3 className="text-sm font-bold text-white">
                  Cloud GPU Music Adapters (ACE-Step 1.5 MIT / DiffRhythm 2)
                </h3>
                <div className="flex items-center gap-2">
                  <select
                    value={cloudBgmEngine}
                    onChange={(e) => setCloudBgmEngine(e.target.value as any)}
                    className="h-9 px-3 rounded-lg bg-[#0D0D0D] border border-[#2F2F2F] text-xs text-white"
                  >
                    <option value="ace-step-1.5">ACE-Step 1.5 (MIT)</option>
                    <option value="diffrhythm-2">DiffRhythm 2 (Apache 2.0)</option>
                  </select>
                  <input
                    value={cloudBgmPrompt}
                    onChange={(e) => setCloudBgmPrompt(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-lg bg-[#0D0D0D] border border-[#2F2F2F] text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateCloudBgm}
                    className="h-9 px-3.5 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] text-xs font-semibold text-white cursor-pointer"
                  >
                    Generate
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {bgmLibrary.map((track) => {
                const isSelected = selectedBgmUrl === track.audio_url;
                return (
                  <div
                    key={track.id}
                    onClick={() => {
                      setSelectedBgmUrl(track.audio_url);
                      setSelectedBgmSource(track.source);
                      setSelectedBgmTitle(track.title);
                    }}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#192130] border-[#3B82F6]"
                        : "bg-[#161616] border-[#262626] hover:border-[#3A3A3A]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">
                        {track.title}
                      </span>
                      <span className="text-[10px] font-mono text-[#93C5FD]">
                        {track.license}
                      </span>
                    </div>
                    <audio controls src={track.audio_url} className="h-8 w-full mt-2" />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeLayer === "mix" && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-[#161616] border border-[#262626] rounded-xl p-4">
              <div>
                <div className="text-[11px] font-mono text-neutral-400">
                  Voiceover Lead Track
                </div>
                <div className="text-xs font-semibold text-white mt-1 truncate">
                  {activeVoiceTrack ? "Ready (-14 LUFS target)" : "Synthesize Layer 1 first"}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono text-neutral-400">
                  BGM Level ({bgmLevelDb} dB below voice)
                </div>
                <input
                  type="range"
                  min={-26}
                  max={-14}
                  step={1}
                  value={bgmLevelDb}
                  onChange={(e) => setBgmLevelDb(Number(e.target.value))}
                  className="w-full accent-[#3B82F6] mt-2"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={duckingEnabled}
                    onChange={(e) => setDuckingEnabled(e.target.checked)}
                    className="accent-[#3B82F6]"
                  />
                  <span>FFmpeg sidechaincompress ({duckingDb} dB dip)</span>
                </label>
                <input
                  type="range"
                  min={4}
                  max={12}
                  step={1}
                  value={duckingDb}
                  onChange={(e) => setDuckingDb(Number(e.target.value))}
                  className="w-full accent-[#3B82F6] mt-2"
                />
              </div>

              <div>
                <div className="text-[11px] font-mono text-neutral-400">
                  Export Codec
                </div>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value as MixExportFormat)}
                  className="w-full h-9 px-3 rounded-lg bg-[#0D0D0D] border border-[#2F2F2F] text-xs text-white mt-1"
                >
                  <option value="aac">.AAC (192 kbps · YouTube MP4)</option>
                  <option value="wav">.WAV (48 kHz Uncompressed PCM)</option>
                  <option value="mp3">.MP3 (192 kbps Web Preview)</option>
                  <option value="opus">.OPUS (128 kbps Low-Bandwidth)</option>
                </select>
              </div>
            </div>

            {sfxCues.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-mono text-neutral-400 uppercase">
                  Timed SFX Cues ({sfxCues.length})
                </div>
                {sfxCues.map((cue) => (
                  <div
                    key={cue.id}
                    className="flex flex-wrap items-center gap-3 p-2.5 rounded-xl bg-[#161616] border border-[#262626] text-xs"
                  >
                    <span className="font-semibold text-white min-w-[140px] truncate">
                      {cue.name}
                    </span>
                    <label className="text-neutral-400">
                      Offset (ms):
                      <input
                        type="number"
                        value={cue.offset_ms}
                        onChange={(e) =>
                          setSfxCues((prev) =>
                            prev.map((x) =>
                              x.id === cue.id
                                ? { ...x, offset_ms: Math.max(0, Number(e.target.value)) }
                                : x
                            )
                          )
                        }
                        className="ml-2 w-20 px-2 py-1 rounded bg-[#0D0D0D] border border-[#2F2F2F] text-white"
                      />
                    </label>
                    <label className="text-neutral-400">
                      Gain ({cue.gain_db} dB):
                      <input
                        type="range"
                        min={-16}
                        max={-3}
                        step={1}
                        value={cue.gain_db}
                        onChange={(e) =>
                          setSfxCues((prev) =>
                            prev.map((x) =>
                              x.id === cue.id
                                ? { ...x, gain_db: Number(e.target.value) }
                                : x
                            )
                          )
                        }
                        className="ml-2 accent-[#3B82F6]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSfxCues((prev) => prev.filter((x) => x.id !== cue.id))
                      }
                      className="ml-auto p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRenderFinalMix}
                disabled={mixing || !activeVoiceTrack}
                className="h-10 px-5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
              >
                {mixing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Layers className="w-4 h-4" />}
                <span>Mix, Duck &amp; Export ({exportFormat.toUpperCase()})</span>
              </button>

              {finalMixUrl && (
                <div className="flex items-center gap-3 flex-1 min-w-[260px] bg-[#0D0D0D] border border-emerald-500/30 rounded-xl px-3 py-2">
                  <audio controls src={finalMixUrl} className="h-8 w-full" />
                  <span className="text-[11px] font-mono text-emerald-400 shrink-0">
                    {mixLoudness?.output_lufs ?? -14} LUFS
                  </span>
                  <a
                    href={finalMixUrl}
                    download
                    className="h-8 px-3 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] text-xs font-semibold text-white inline-flex items-center gap-1 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </a>
                </div>
              )}
            </div>

            {attributionText && (
              <div className="p-4 rounded-xl bg-[#161616] border border-[#262626] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    Commercial Attribution Credits (Paste into YouTube Description)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(attributionText);
                      addNotification?.("Copied attribution credits!", "success");
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] text-[11px] text-[#93C5FD] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                </div>
                <pre className="text-xs font-mono text-neutral-300 whitespace-pre-wrap bg-[#0D0D0D] p-3 rounded-lg border border-[#262626]">
                  {attributionText}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
