import React from "react";
import {
  Sliders,
  Save,
  X,
  RotateCcw,
  Clapperboard,
  Mic,
  Scissors,
  Palette,
  Tv,
  Layout,
  Disc,
  Video,
  Zap,
  Paintbrush,
  Subtitles,
  Music,
  Volume2,
  VolumeX,
  Sparkles,
  ScanLine,
  MessageSquare,
  Copy,
  Check,
  Trash2,
  Swords,
  Wind,
  Radio,
  Waves,
  Play,
  Square,
  Activity,
} from "lucide-react";
import { AIModelSelector } from "@/features/intelligence/core";
import {
  DEFAULT_VIDEO_SETTINGS,
  DEFAULT_AUDIO_SETTINGS,
  DEFAULT_AUTOCROP_SETTINGS,
  DEFAULT_TTS_VOICES,
  MUSIC_THEMES_CATALOG,
} from "@/features/workspace/shell/types/settings";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";

export type StudioSettingsSection = "video" | "audio" | "crop" | "presets";

interface WorkspacePreset {
  name: string;
  voiceActor: string;
  musicTheme: string;
  aspectRatio: "auto" | "9:16" | "16:9";
  frameRate: number;
  activeTheme: string;
  audioReactiveShake?: boolean;
  shakeIntensity?: "low" | "medium" | "high" | "extreme";
  videoFormat?: "mp4" | "webm" | "mkv";
  backgroundStyle?: "black" | "white" | "transparent" | "blurred";
  subtitlesStyle?: "none" | "burn-in" | "soft";
  cropSensitivity?: number;
  cropPaddingPx?: number;
  cropFocusMode?: string;
  cropModel?: string;
  bubbleSensitivity?: number;
  bubbleDilation?: number;
  bubbleEraseMethod?: string;
  bubbleDetectionStyle?: string;
}

export interface StudioSettingsPanelProps {
  appLogic: any;
  projectId?: string | null;
  fetchWithInterceptor?: any;
  addNotification?: (
    msg: string,
    type: "success" | "info" | "warning" | "error"
  ) => void;
  onClose: () => void;
  initialSection?: StudioSettingsSection;
}

const BGM_ICON_MAP: Record<string, React.ElementType> = {
  orchestral_battle: Swords,
  mysterious_ambience: Wind,
  scifi_synth: Radio,
  calm_acoustic: Music,
  no_music: VolumeX,
};

function SectionCardHeader({
  icon: Icon,
  title,
  subtitle,
  rightSlot,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#222222]">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 text-[#3B82F6]" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-white leading-tight">{title}</h3>
          <p className="text-[11px] text-neutral-400 mt-0.5 truncate">
            {subtitle}
          </p>
        </div>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}

function RangeControl({
  label,
  value,
  displayValue,
  min,
  max,
  step,
  onChange,
  quickMarks,
}: {
  label: string;
  value: number;
  displayValue: string;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  quickMarks?: { label: string; value: number }[];
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-neutral-300">{label}</span>
        <div className="flex items-center gap-1.5">
          {quickMarks && (
            <div className="hidden sm:flex items-center gap-1">
              {quickMarks.map((m) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => onChange(m.value)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                    Math.abs(value - m.value) < 0.01
                      ? "bg-[#192130] border-[#3B82F6] text-white"
                      : "bg-[#161616] hover:bg-[#1E1E1E] border-[#262626] text-neutral-400"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
          <span className="text-[11px] font-mono text-[#93C5FD] bg-[#161616] border border-[#262626] px-2 py-0.5 rounded-md tabular-nums">
            {displayValue}
          </span>
        </div>
      </div>
      <div className="relative h-1.5 bg-[#222222] rounded-full flex items-center group">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[#3B82F6] pointer-events-none"
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute w-3 h-3 rounded-full bg-white border-2 border-[#3B82F6] shadow-sm pointer-events-none -translate-x-1/2 group-hover:scale-110 transition-transform"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="relative z-10 w-full h-4 opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
  icon: Icon,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  icon?: React.ElementType;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#161616] hover:bg-[#1B1B1B] border border-[#262626] transition-colors cursor-pointer text-left"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {Icon && <Icon className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />}
        <div className="min-w-0">
          <div className="text-xs font-medium text-white truncate">{label}</div>
          {hint && (
            <div className="text-[10px] text-neutral-400 truncate mt-0.5">
              {hint}
            </div>
          )}
        </div>
      </div>
      <div
        className={`relative inline-flex h-5 w-9 rounded-full border transition-colors shrink-0 items-center ${
          checked
            ? "bg-[#3B82F6] border-[#3B82F6]"
            : "bg-[#1E1E1E] border-[#2F2F2F]"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
            checked ? "translate-x-4" : "translate-x-0.5"
          }`}
        />
      </div>
    </button>
  );
}

/* ── Live Visual Preview Widgets ─────────────────────────────────────────── */

function VideoCanvasPreview({
  aspectRatio,
  backgroundStyle,
  subtitlesStyle,
  frameRate,
  videoFormat,
  audioReactiveShake,
  shakeIntensity,
}: {
  aspectRatio: "auto" | "9:16" | "16:9";
  backgroundStyle: "black" | "white" | "transparent" | "blurred";
  subtitlesStyle: "none" | "burn-in" | "soft";
  frameRate: number;
  videoFormat: "mp4" | "webm" | "mkv";
  audioReactiveShake: boolean;
  shakeIntensity: string;
}) {
  const frameDimensions =
    aspectRatio === "9:16"
      ? "w-[74px] h-[128px]"
      : aspectRatio === "auto"
      ? "w-[116px] h-[106px]"
      : "w-[186px] h-[104px]";

  const bgSurfaceStyle: React.CSSProperties =
    backgroundStyle === "white"
      ? { backgroundColor: "#E5E5E5" }
      : backgroundStyle === "transparent"
      ? {
          backgroundImage:
            "linear-gradient(45deg, #1f1f1f 25%, transparent 25%), linear-gradient(-45deg, #1f1f1f 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1f1f1f 75%), linear-gradient(-45deg, transparent 75%, #1f1f1f 75%)",
          backgroundSize: "10px 10px",
          backgroundPosition: "0 0, 0 5px, 5px -5px, -5px 0px",
          backgroundColor: "#141414",
        }
      : backgroundStyle === "blurred"
      ? {
          background:
            "radial-gradient(circle at 50% 45%, rgba(59,130,246,0.28), rgba(22,22,22,0.95) 70%)",
        }
      : { backgroundColor: "#050505" };

  return (
    <div className="rounded-xl border border-[#242424] bg-[#0D0D0D] p-3.5 flex items-center justify-between gap-4">
      <div className="flex-1 flex items-center justify-center min-h-[136px] bg-[#090909] rounded-lg border border-[#1E1E1E] p-3 overflow-hidden">
        <div
          className={`relative rounded-lg border border-[#3B82F6]/60 shadow-lg flex items-center justify-center transition-all duration-300 overflow-hidden ${frameDimensions}`}
          style={bgSurfaceStyle}
        >
          {/* Scaled simulated manga/webtoon artwork block */}
          <div className="w-[74%] h-[78%] rounded bg-gradient-to-b from-[#1E293B] via-[#171E2E] to-[#0F172A] border border-white/10 flex flex-col justify-between p-1.5 relative">
            <div className="flex items-center justify-between">
              <span className="w-2 h-2 rounded-full bg-[#3B82F6]/80" />
              {audioReactiveShake && (
                <span className="text-[8px] font-mono text-[#93C5FD] bg-black/50 px-1 rounded">
                  SHAKE:{shakeIntensity.toUpperCase()}
                </span>
              )}
            </div>
            <div className="space-y-1 opacity-70">
              <div className="h-1 w-3/4 rounded bg-neutral-400/40" />
              <div className="h-1 w-1/2 rounded bg-neutral-400/30" />
            </div>
          </div>

          {/* Subtitle preview overlay */}
          {subtitlesStyle !== "none" && (
            <div
              className={`absolute bottom-1.5 inset-x-2 text-center px-1.5 py-0.5 rounded text-[8px] font-semibold tracking-tight truncate ${
                subtitlesStyle === "burn-in"
                  ? "bg-black/85 text-white border border-white/15"
                  : "bg-transparent text-[#93C5FD] drop-shadow"
              }`}
            >
              “Look out above!”
            </div>
          )}
        </div>
      </div>

      {/* Output spec telemetry legend */}
      <div className="hidden sm:flex flex-col gap-2 w-40 shrink-0 text-[11px]">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
          Live Frame Spec
        </div>
        <div className="bg-[#141414] border border-[#242424] rounded-lg px-2.5 py-1.5 flex justify-between">
          <span className="text-neutral-400">Canvas</span>
          <span className="font-mono text-white font-semibold">{aspectRatio}</span>
        </div>
        <div className="bg-[#141414] border border-[#242424] rounded-lg px-2.5 py-1.5 flex justify-between">
          <span className="text-neutral-400">Rate</span>
          <span className="font-mono text-white font-semibold">{frameRate} FPS</span>
        </div>
        <div className="bg-[#141414] border border-[#242424] rounded-lg px-2.5 py-1.5 flex justify-between">
          <span className="text-neutral-400">Codec</span>
          <span className="font-mono text-[#93C5FD] font-semibold uppercase">
            {videoFormat}
          </span>
        </div>
      </div>
    </div>
  );
}

function AudioChannelMeter({
  masterVolume,
  narrationVolume,
  bgmVolume,
  sfxVolume,
  audioDucking,
  isMuted,
}: {
  masterVolume: number;
  narrationVolume: number;
  bgmVolume: number;
  sfxVolume: number;
  audioDucking: boolean;
  isMuted: boolean;
}) {
  const effectiveScale = isMuted ? 0 : masterVolume / 100;
  const effectiveBgm = audioDucking
    ? Math.round(bgmVolume * 0.55 * effectiveScale)
    : Math.round(bgmVolume * effectiveScale);

  const channels = [
    { label: "Master", raw: isMuted ? 0 : masterVolume, active: !isMuted },
    {
      label: "Voice",
      raw: Math.round(narrationVolume * effectiveScale),
      active: !isMuted,
    },
    {
      label: audioDucking ? "BGM (Ducked)" : "BGM",
      raw: effectiveBgm,
      active: !isMuted,
    },
    {
      label: "SFX",
      raw: Math.round(sfxVolume * effectiveScale),
      active: !isMuted,
    },
  ];

  return (
    <div className="rounded-xl border border-[#242424] bg-[#0D0D0D] p-3 space-y-2.5">
      <div className="flex items-center justify-between text-[10px]">
        <span className="font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
          <Activity className="w-3 h-3 text-[#3B82F6]" />
          <span>Live Output Balance</span>
        </span>
        <span className="font-mono text-neutral-400">
          {isMuted
            ? "MUTED"
            : audioDucking
            ? "Ducking Active (-45% BGM on speech)"
            : "Linear Mix"}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {channels.map((ch) => (
          <div key={ch.label} className="space-y-1">
            <div className="h-1.5 bg-[#1E1E1E] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-[#3B82F6] transition-all duration-200"
                style={{ width: `${Math.min(100, Math.max(0, ch.raw))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-neutral-400 truncate">{ch.label}</span>
              <span className="font-mono text-neutral-300 tabular-nums">
                {ch.raw}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CropFramingVisualizer({
  cropSensitivity,
  cropPaddingPx,
  cropFocusMode,
  cropBackgroundMode,
  aspectRatioLock,
  autoSplitTallStrips,
}: {
  cropSensitivity: number;
  cropPaddingPx: number;
  cropFocusMode: string;
  cropBackgroundMode: string;
  aspectRatioLock: string;
  autoSplitTallStrips: boolean;
}) {
  const padInsetPx = Math.min(16, Math.round((cropPaddingPx / 50) * 16));
  const gutterBg =
    cropBackgroundMode === "white"
      ? "bg-neutral-200"
      : cropBackgroundMode === "black"
      ? "bg-black"
      : "bg-[#111111]";

  return (
    <div className="rounded-xl border border-[#242424] bg-[#0D0D0D] p-3 flex items-center gap-4">
      {/* Mini webtoon strip visualizer */}
      <div
        className={`w-24 h-24 rounded-lg border border-[#2A2A2A] ${gutterBg} p-1.5 flex flex-col gap-1.5 shrink-0 relative overflow-hidden`}
      >
        {/* Top panel box */}
        <div className="flex-1 rounded bg-[#1D2533] border border-[#3B82F6]/60 relative flex items-center justify-center">
          <div
            className="w-full h-full border border-dashed border-[#60A5FA]/80 rounded flex items-center justify-center transition-all"
            style={{ margin: `${Math.max(1, Math.round(padInsetPx / 4))}px` }}
          >
            <span className="text-[8px] font-mono text-[#93C5FD] uppercase">
              {cropFocusMode === "face"
                ? "Portrait"
                : cropFocusMode === "tight"
                ? "Tight"
                : "Panel 1"}
            </span>
          </div>
        </div>

        {/* Auto-Split scissor guide */}
        {autoSplitTallStrips && (
          <div className="w-full border-t border-dashed border-[#3B82F6] flex justify-center">
            <span className="-mt-2 px-1 bg-[#0D0D0D] text-[7px] font-mono text-[#60A5FA]">
              AUTO SPLIT
            </span>
          </div>
        )}

        {/* Bottom panel box */}
        <div className="flex-1 rounded bg-[#18202C] border border-[#3B82F6]/40 flex items-center justify-center">
          <span className="text-[8px] font-mono text-neutral-400">Panel 2</span>
        </div>
      </div>

      {/* Live Threshold Telemetry */}
      <div className="flex-1 grid grid-cols-2 gap-2 text-[11px]">
        <div className="bg-[#141414] border border-[#242424] rounded-lg px-2.5 py-2">
          <div className="text-[10px] text-neutral-500">Edge Threshold</div>
          <div className="font-mono font-semibold text-white mt-0.5">
            {cropSensitivity}% · {cropPaddingPx}px pad
          </div>
        </div>
        <div className="bg-[#141414] border border-[#242424] rounded-lg px-2.5 py-2">
          <div className="text-[10px] text-neutral-500">Focus & Lock</div>
          <div className="font-mono font-semibold text-[#93C5FD] mt-0.5 capitalize">
            {cropFocusMode} · {aspectRatioLock}
          </div>
        </div>
      </div>
    </div>
  );
}

const optionCardClass = (active: boolean) =>
  active
    ? "bg-[#192130] border-[#3B82F6] text-white"
    : "bg-[#181818] hover:bg-[#222222] border-[#2A2A2A] hover:border-neutral-600 text-neutral-300 hover:text-white";

const SECTION_TABS: {
  id: StudioSettingsSection;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: "video", label: "Video & Render", icon: Clapperboard },
  { id: "audio", label: "Audio & Voice", icon: Mic },
  { id: "crop", label: "Auto-Crop & AI", icon: Scissors },
  { id: "presets", label: "Presets & Theme", icon: Palette },
];

export const StudioSettingsPanel: React.FC<StudioSettingsPanelProps> = ({
  appLogic,
  projectId,
  fetchWithInterceptor,
  addNotification,
  onClose,
  initialSection = "video",
}) => {
  const [section, setSection] =
    React.useState<StudioSettingsSection>(initialSection);
  const [isSaving, setIsSaving] = React.useState(false);
  const [presetName, setPresetName] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  const [isAuditioning, setIsAuditioning] = React.useState(false);

  React.useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const storedProject = useProjectStore((s) => s.activeProjectData?.project);
  const storedAudio = storedProject?.audio_settings;
  const storedCrop = storedProject?.autocrop_settings;

  const aspectRatio: "auto" | "9:16" | "16:9" = appLogic?.aspectRatio || "16:9";
  const frameRate: number = appLogic?.frameRate || 30;
  const videoFormat: "mp4" | "webm" | "mkv" = appLogic?.videoFormat || "mp4";
  const audioReactiveShake = Boolean(appLogic?.audioReactiveShake);
  const shakeIntensity: "low" | "medium" | "high" | "extreme" =
    appLogic?.shakeIntensity || "medium";
  const backgroundStyle: "black" | "white" | "transparent" | "blurred" =
    appLogic?.backgroundStyle || "black";
  const subtitlesStyle: "none" | "burn-in" | "soft" =
    appLogic?.subtitlesStyle || "burn-in";
  const activeTheme: string = appLogic?.activeTheme || "obsidian";

  const voiceActor: string =
    appLogic?.voiceActor ??
    storedAudio?.voiceActor ??
    DEFAULT_AUDIO_SETTINGS.voiceActor;
  const musicTheme: string =
    appLogic?.musicTheme ??
    storedAudio?.musicTheme ??
    DEFAULT_AUDIO_SETTINGS.musicTheme;

  const rawVol =
    typeof appLogic?.volume === "number"
      ? appLogic.volume
      : storedAudio?.volume ?? DEFAULT_AUDIO_SETTINGS.volume;
  const masterVolume = Math.round(
    rawVol > 0 && rawVol <= 1 ? rawVol * 100 : rawVol
  );
  const isMuted = Boolean(appLogic?.isMuted);

  const narrationVolume: number =
    appLogic?.narrationVolume ??
    storedAudio?.narrationVolume ??
    DEFAULT_AUDIO_SETTINGS.narrationVolume;
  const bgmVolume: number =
    appLogic?.bgmVolume ??
    storedAudio?.bgmVolume ??
    DEFAULT_AUDIO_SETTINGS.bgmVolume;
  const sfxVolume: number =
    appLogic?.sfxVolume ??
    storedAudio?.sfxVolume ??
    DEFAULT_AUDIO_SETTINGS.sfxVolume;
  const speechRate: number =
    appLogic?.speechRate ??
    storedAudio?.speechRate ??
    DEFAULT_AUDIO_SETTINGS.speechRate;
  const speechPitch: number =
    appLogic?.speechPitch ??
    storedAudio?.speechPitch ??
    DEFAULT_AUDIO_SETTINGS.speechPitch;
  const audioDucking: boolean =
    appLogic?.audioDucking ??
    storedAudio?.audioDucking ??
    DEFAULT_AUDIO_SETTINGS.audioDucking;
  const enableDialogueAudio: boolean =
    appLogic?.enableDialogueAudio ??
    storedAudio?.enableDialogueAudio ??
    DEFAULT_AUDIO_SETTINGS.enableDialogueAudio;
  const enableNarrativeAudio: boolean =
    appLogic?.enableNarrativeAudio ??
    storedAudio?.enableNarrativeAudio ??
    DEFAULT_AUDIO_SETTINGS.enableNarrativeAudio;

  const cropSensitivity: number =
    appLogic?.cropSensitivity ??
    storedCrop?.sensitivity ??
    DEFAULT_AUTOCROP_SETTINGS.sensitivity;
  const cropPaddingPx: number =
    appLogic?.cropPaddingPx ??
    storedCrop?.padding ??
    DEFAULT_AUTOCROP_SETTINGS.padding;
  const cropFocusMode: string = appLogic?.cropFocusMode || "standard";
  const cropModel: string =
    appLogic?.cropModel ??
    storedCrop?.cropModel ??
    DEFAULT_AUTOCROP_SETTINGS.cropModel;
  const cropBackgroundMode: string =
    appLogic?.cropBackgroundMode ??
    storedCrop?.backgroundColorMode ??
    DEFAULT_AUTOCROP_SETTINGS.backgroundColorMode;
  const aspectRatioLock: string =
    appLogic?.aspectRatioLock ??
    storedCrop?.aspectRatioLock ??
    DEFAULT_AUTOCROP_SETTINGS.aspectRatioLock;
  const minPanelAreaPct: number =
    appLogic?.minPanelAreaPct ??
    storedCrop?.minPanelAreaPct ??
    DEFAULT_AUTOCROP_SETTINGS.minPanelAreaPct;
  const overlapMergeThreshold: number =
    appLogic?.overlapMergeThreshold ??
    storedCrop?.overlapMergeThreshold ??
    DEFAULT_AUTOCROP_SETTINGS.overlapMergeThreshold;
  const autoSplitTallStrips: boolean =
    appLogic?.autoSplitTallStrips ??
    storedCrop?.autoSplitTallStrips ??
    DEFAULT_AUTOCROP_SETTINGS.autoSplitTallStrips;
  const useLocalCV: boolean =
    appLogic?.useLocalCV ??
    storedCrop?.useLocalCV ??
    DEFAULT_AUTOCROP_SETTINGS.useLocalCV;

  const bubbleDetectionStyle: string =
    appLogic?.bubbleDetectionStyle || "hybrid";
  const bubbleSensitivity: number = appLogic?.bubbleSensitivity ?? 50;
  const bubbleDilation: number = appLogic?.bubbleDilation ?? 5;
  const bubbleEraseMethod: string = appLogic?.bubbleEraseMethod || "telea";

  const [presets, setPresets] = React.useState<WorkspacePreset[]>(() => {
    try {
      const stored = localStorage.getItem("ai_comic_presets");
      if (stored) return JSON.parse(stored);
    } catch {}
    return [
      {
        name: "Action Comic",
        voiceActor: DEFAULT_TTS_VOICES[0]?.code || "af_heart",
        musicTheme: MUSIC_THEMES_CATALOG[0]?.id || "orchestral_battle",
        aspectRatio: "16:9",
        frameRate: 30,
        activeTheme: "obsidian",
        audioReactiveShake: true,
        shakeIntensity: "high",
        videoFormat: "mp4",
        backgroundStyle: "black",
        subtitlesStyle: "burn-in",
        cropSensitivity: DEFAULT_AUTOCROP_SETTINGS.sensitivity,
        cropPaddingPx: DEFAULT_AUTOCROP_SETTINGS.padding,
        cropFocusMode: "standard",
        cropModel: DEFAULT_AUTOCROP_SETTINGS.cropModel,
        bubbleSensitivity: 50,
        bubbleDilation: 5,
        bubbleEraseMethod: "telea",
        bubbleDetectionStyle: "hybrid",
      },
      {
        name: "B&W Manga Shorts",
        voiceActor: DEFAULT_TTS_VOICES[1]?.code || "af_bella",
        musicTheme: MUSIC_THEMES_CATALOG[1]?.id || "mysterious_ambience",
        aspectRatio: "9:16",
        frameRate: 24,
        activeTheme: "slate",
        audioReactiveShake: false,
        shakeIntensity: "medium",
        videoFormat: "mp4",
        backgroundStyle: "white",
        subtitlesStyle: "none",
        cropSensitivity: DEFAULT_AUTOCROP_SETTINGS.sensitivity,
        cropPaddingPx: DEFAULT_AUTOCROP_SETTINGS.padding,
        cropFocusMode: "face",
        cropModel: DEFAULT_AUTOCROP_SETTINGS.cropModel,
        bubbleSensitivity: 60,
        bubbleDilation: 3,
        bubbleEraseMethod: "ns",
        bubbleDetectionStyle: "yolo",
      },
    ];
  });

  const handleToggleVoiceSample = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      addNotification?.("Voice audition preview is unavailable in this browser.", "info");
      return;
    }
    if (isAuditioning) {
      window.speechSynthesis.cancel();
      setIsAuditioning(false);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(
        "The portal opened above the city skyline as the hero stepped forward."
      );
      utter.rate = Math.min(2, Math.max(0.5, Number(speechRate) || 1));
      utter.pitch = Math.min(2, Math.max(0.5, 1 + (speechPitch || 0) / 25));
      utter.volume = isMuted ? 0 : Math.min(1, masterVolume / 100);
      utter.onend = () => setIsAuditioning(false);
      utter.onerror = () => setIsAuditioning(false);
      setIsAuditioning(true);
      window.speechSynthesis.speak(utter);
    } catch {
      setIsAuditioning(false);
    }
  };

  React.useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSaveAll = async () => {
    if (!projectId) {
      addNotification?.("Studio settings applied to current session.", "info");
      return;
    }
    setIsSaving(true);
    try {
      const store = useProjectStore.getState();
      const [videoOk, audioOk, cropOk] = await Promise.all([
        store.updateVideoSettings(
          {
            aspectRatio,
            frameRate,
            activeTheme,
            audioReactiveShake,
            shakeIntensity,
            videoFormat,
            backgroundStyle,
            subtitlesStyle,
            voiceActor,
            musicTheme,
          },
          fetchWithInterceptor
        ),
        store.updateAudioSettings(
          {
            volume: masterVolume,
            isMuted,
            narrationVolume,
            bgmVolume,
            sfxVolume,
            speechRate,
            speechPitch,
            voiceActor,
            musicTheme,
            audioDucking,
            enableDialogueAudio,
            enableNarrativeAudio,
          },
          fetchWithInterceptor
        ),
        store.updateAutoCropSettings(
          {
            sensitivity: cropSensitivity,
            padding: cropPaddingPx,
            backgroundColorMode: cropBackgroundMode,
            autoSplitTallStrips,
            aspectRatioLock,
            minPanelAreaPct,
            overlapMergeThreshold,
            useLocalCV,
            cropModel,
            cropFocusMode,
            cropGuidance: appLogic?.cropGuidance ?? "",
            bubbleSensitivity,
            bubbleDilation,
            bubbleEraseMethod,
            bubbleDetectionStyle,
            bubbleInpaintRadius:
              appLogic?.bubbleInpaintRadius ??
              storedCrop?.bubbleInpaintRadius ??
              3,
            cropMinHeightPx:
              appLogic?.cropMinHeightPx ??
              storedCrop?.cropMinHeightPx ??
              DEFAULT_AUTOCROP_SETTINGS.cropMinHeightPx,
            cropCannyLow:
              appLogic?.cropCannyLow ??
              storedCrop?.cropCannyLow ??
              DEFAULT_AUTOCROP_SETTINGS.cropCannyLow,
            cropCannyHigh:
              appLogic?.cropCannyHigh ??
              storedCrop?.cropCannyHigh ??
              DEFAULT_AUTOCROP_SETTINGS.cropCannyHigh,
            cropCloseKernelSize:
              appLogic?.cropCloseKernelSize ??
              storedCrop?.cropCloseKernelSize ??
              DEFAULT_AUTOCROP_SETTINGS.cropCloseKernelSize,
          },
          fetchWithInterceptor
        ),
      ]);

      if (videoOk && audioOk && cropOk) {
        addNotification?.("All studio settings saved to project.", "success");
      } else {
        addNotification?.(
          "Some settings failed to sync with server.",
          "warning"
        );
      }
    } catch {
      addNotification?.("Failed to save studio settings", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = () => {
    appLogic?.setAspectRatio?.("16:9");
    appLogic?.setFrameRate?.(DEFAULT_VIDEO_SETTINGS.frameRate);
    appLogic?.setVideoFormat?.("mp4");
    appLogic?.setAudioReactiveShake?.(true);
    appLogic?.setShakeIntensity?.("medium");
    appLogic?.setBackgroundStyle?.("black");
    appLogic?.setSubtitlesStyle?.("burn-in");

    appLogic?.setVolume?.(DEFAULT_AUDIO_SETTINGS.volume);
    appLogic?.setNarrationVolume?.(DEFAULT_AUDIO_SETTINGS.narrationVolume);
    appLogic?.setBgmVolume?.(DEFAULT_AUDIO_SETTINGS.bgmVolume);
    appLogic?.setSfxVolume?.(DEFAULT_AUDIO_SETTINGS.sfxVolume);
    appLogic?.setSpeechRate?.(DEFAULT_AUDIO_SETTINGS.speechRate);
    appLogic?.setSpeechPitch?.(0);
    appLogic?.setAudioDucking?.(true);
    appLogic?.setEnableNarrativeAudio?.(true);

    appLogic?.setCropSensitivity?.(DEFAULT_AUTOCROP_SETTINGS.sensitivity);
    appLogic?.setCropPaddingPx?.(DEFAULT_AUTOCROP_SETTINGS.padding);
    appLogic?.setCropFocusMode?.("standard");
    appLogic?.setCropBackgroundMode?.(
      DEFAULT_AUTOCROP_SETTINGS.backgroundColorMode
    );
    appLogic?.setAspectRatioLock?.(DEFAULT_AUTOCROP_SETTINGS.aspectRatioLock);
    appLogic?.setMinPanelAreaPct?.(DEFAULT_AUTOCROP_SETTINGS.minPanelAreaPct);
    appLogic?.setOverlapMergeThreshold?.(
      DEFAULT_AUTOCROP_SETTINGS.overlapMergeThreshold
    );
    appLogic?.setAutoSplitTallStrips?.(
      DEFAULT_AUTOCROP_SETTINGS.autoSplitTallStrips
    );
    appLogic?.setUseLocalCV?.(DEFAULT_AUTOCROP_SETTINGS.useLocalCV);

    appLogic?.setBubbleSensitivity?.(50);
    appLogic?.setBubbleDilation?.(5);
    appLogic?.setBubbleEraseMethod?.("telea");
    appLogic?.setBubbleDetectionStyle?.("hybrid");

    addNotification?.("Restored default studio configuration.", "info");
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    const newPreset: WorkspacePreset = {
      name: presetName.trim(),
      voiceActor,
      musicTheme,
      aspectRatio,
      frameRate,
      activeTheme,
      audioReactiveShake,
      shakeIntensity,
      videoFormat,
      backgroundStyle,
      subtitlesStyle,
      cropSensitivity,
      cropPaddingPx,
      cropFocusMode,
      cropModel,
      bubbleSensitivity,
      bubbleDilation,
      bubbleEraseMethod,
      bubbleDetectionStyle,
    };
    const updated = [
      ...presets.filter((p) => p.name !== newPreset.name),
      newPreset,
    ];
    setPresets(updated);
    localStorage.setItem("ai_comic_presets", JSON.stringify(updated));
    setPresetName("");
    addNotification?.(`Saved preset "${newPreset.name}"`, "success");
  };

  const handleLoadPreset = (name: string) => {
    const p = presets.find((x) => x.name === name);
    if (!p) return;
    appLogic?.setVoiceActor?.(p.voiceActor);
    appLogic?.setMusicTheme?.(p.musicTheme);
    appLogic?.setAspectRatio?.(p.aspectRatio);
    appLogic?.setFrameRate?.(p.frameRate);
    appLogic?.setActiveTheme?.(p.activeTheme);
    if (p.audioReactiveShake !== undefined)
      appLogic?.setAudioReactiveShake?.(p.audioReactiveShake);
    if (p.shakeIntensity !== undefined)
      appLogic?.setShakeIntensity?.(p.shakeIntensity);
    if (p.videoFormat !== undefined) appLogic?.setVideoFormat?.(p.videoFormat);
    if (p.backgroundStyle !== undefined)
      appLogic?.setBackgroundStyle?.(p.backgroundStyle);
    if (p.subtitlesStyle !== undefined)
      appLogic?.setSubtitlesStyle?.(p.subtitlesStyle);
    if (p.cropSensitivity !== undefined)
      appLogic?.setCropSensitivity?.(p.cropSensitivity);
    if (p.cropPaddingPx !== undefined)
      appLogic?.setCropPaddingPx?.(p.cropPaddingPx);
    if (p.cropFocusMode !== undefined)
      appLogic?.setCropFocusMode?.(p.cropFocusMode);
    if (p.cropModel !== undefined) appLogic?.setCropModel?.(p.cropModel);
    if (p.bubbleSensitivity !== undefined)
      appLogic?.setBubbleSensitivity?.(p.bubbleSensitivity);
    if (p.bubbleDilation !== undefined)
      appLogic?.setBubbleDilation?.(p.bubbleDilation);
    if (p.bubbleEraseMethod !== undefined)
      appLogic?.setBubbleEraseMethod?.(p.bubbleEraseMethod);
    if (p.bubbleDetectionStyle !== undefined)
      appLogic?.setBubbleDetectionStyle?.(p.bubbleDetectionStyle);
    addNotification?.(`Applied preset "${name}"`, "info");
  };

  const handleDeletePreset = (name: string) => {
    const updated = presets.filter((p) => p.name !== name);
    setPresets(updated);
    localStorage.setItem("ai_comic_presets", JSON.stringify(updated));
    addNotification?.(`Deleted preset "${name}"`, "info");
  };

  const handleCopyShareLink = () => {
    try {
      const hash = btoa(
        JSON.stringify({
          url: appLogic?.targetUrl,
          voice: voiceActor,
          music: musicTheme,
          aspectRatio,
          fps: frameRate,
          model: appLogic?.selectedModel,
          source: appLogic?.selectedSource,
          audioReactiveShake,
          shakeIntensity,
          videoFormat,
          backgroundStyle,
          subtitlesStyle,
          cropSensitivity,
          cropPaddingPx,
          cropFocusMode,
          cropModel,
          bubbleSensitivity,
          bubbleDilation,
          bubbleEraseMethod,
          bubbleDetectionStyle,
        })
      );
      const shareUrl = `${window.location.origin}${window.location.pathname}?state=${hash}`;
      navigator.clipboard.writeText(shareUrl).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      addNotification?.("Shareable config link copied.", "success");
    } catch {
      addNotification?.("Failed to copy config link.", "error");
    }
  };

  return (
    <div className="w-full rounded-2xl border border-[#262626] bg-[#0D0D0D] p-5 sm:p-6 space-y-5 text-left">
      {/* ── HEADER BAR ────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222222]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
            <Sliders className="h-5 w-5 text-[#3B82F6]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-bold text-white leading-tight">
                Studio Settings
              </h2>
              <span className="text-[11px] font-medium text-neutral-300 bg-[#1E1E1E] border border-[#2F2F2F] px-2.5 py-0.5 rounded-lg tabular-nums">
                {aspectRatio} · {frameRate} FPS · {videoFormat.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5 truncate">
              Visual output framing, voice mix, AI panel slicing, and workflow bundles
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="h-9 px-3.5 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="h-9 px-4 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 border border-[#3B82F6] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? "Saving..." : "Save Settings"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Close</span>
          </button>
        </div>
      </div>

      {/* ── HORIZONTAL SEGMENTED TAB BAR + QUICK STATUS ──────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="bg-[#121212] p-1 rounded-xl border border-[#262626] inline-flex flex-wrap items-center gap-1.5">
          {SECTION_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`h-8 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer border ${
                  isActive
                    ? "bg-[#3B82F6] hover:bg-[#2563EB] border-[#3B82F6] text-white"
                    : "bg-[#1E1E1E] hover:bg-[#2A2A2A] border-[#2F2F2F] hover:border-neutral-600 text-white"
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isActive ? "text-white" : "text-[#3B82F6]"
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden xl:flex items-center gap-2 text-[11px] text-neutral-400 bg-[#121212] border border-[#262626] px-3 py-1.5 rounded-xl tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
            <span>Mix {isMuted ? "Muted" : `${masterVolume}%`}</span>
          </span>
          <span className="text-neutral-700">·</span>
          <span>Crop {cropSensitivity}%</span>
          <span className="text-neutral-700">·</span>
          <span>Pad {cropPaddingPx}px</span>
        </div>
      </div>

      {/* ── 1. VIDEO & RENDER ─────────────────────────────────────────────── */}
      {section === "video" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          <div className="rounded-2xl border border-[#262626] bg-[#121212] p-5 space-y-4">
            <SectionCardHeader
              icon={Tv}
              title="Output Specifications"
              subtitle="Live frame aspect preview, framerate, and codec container"
            />

            <VideoCanvasPreview
              aspectRatio={aspectRatio}
              backgroundStyle={backgroundStyle}
              subtitlesStyle={subtitlesStyle}
              frameRate={frameRate}
              videoFormat={videoFormat}
              audioReactiveShake={audioReactiveShake}
              shakeIntensity={shakeIntensity}
            />

            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Layout className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Aspect Ratio</span>
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    id: "auto" as const,
                    label: "Auto",
                    sub: "Match panel",
                    box: "w-4 h-4",
                  },
                  {
                    id: "9:16" as const,
                    label: "9:16",
                    sub: "Portrait",
                    box: "w-2.5 h-4",
                  },
                  {
                    id: "16:9" as const,
                    label: "16:9",
                    sub: "Landscape",
                    box: "w-5 h-3",
                  },
                ].map(({ id, label, sub, box }) => {
                  const active =
                    aspectRatio === id || (!aspectRatio && id === "auto");
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => appLogic?.setAspectRatio?.(id)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${optionCardClass(
                        active
                      )}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold font-mono">
                          {label}
                        </span>
                        <span
                          className={`rounded-sm border ${box} ${
                            active
                              ? "border-[#3B82F6] bg-[#3B82F6]/20"
                              : "border-neutral-600"
                          }`}
                        />
                      </div>
                      <div className="text-[10px] text-neutral-400 mt-1">
                        {sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <RangeControl
              label="Frame Rate"
              value={frameRate}
              displayValue={`${frameRate} FPS`}
              min={12}
              max={60}
              step={6}
              quickMarks={[
                { label: "24", value: 24 },
                { label: "30", value: 30 },
                { label: "60", value: 60 },
              ]}
              onChange={(v) => appLogic?.setFrameRate?.(v)}
            />
          </div>

          <div className="rounded-2xl border border-[#262626] bg-[#121212] p-5 space-y-4">
            <SectionCardHeader
              icon={Video}
              title="Composition, Codec & Motion"
              subtitle="Container format, camera shake impulse, letterbox fill, and subtitles"
            />

            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Disc className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Output Codec</span>
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: "mp4" as const, label: "MP4", sub: "H.264" },
                  { id: "webm" as const, label: "WebM", sub: "VP9" },
                  { id: "mkv" as const, label: "MKV", sub: "HEVC" },
                ].map(({ id, label, sub }) => {
                  const active = videoFormat === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => appLogic?.setVideoFormat?.(id)}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${optionCardClass(
                        active
                      )}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold font-mono">
                          {label}
                        </span>
                        {active && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
                        )}
                      </div>
                      <div className="text-[10px] text-neutral-400 mt-0.5">
                        {sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <ToggleRow
                icon={Zap}
                label="Audio-Reactive Camera Shake"
                hint="Syncs motion impulse to audio energy peaks"
                checked={audioReactiveShake}
                onChange={(v) => appLogic?.setAudioReactiveShake?.(v)}
              />
              {audioReactiveShake && (
                <div className="grid grid-cols-4 gap-2">
                  {(["low", "medium", "high", "extreme"] as const).map(
                    (lvl) => {
                      const active = shakeIntensity === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => appLogic?.setShakeIntensity?.(lvl)}
                          className={`h-8 rounded-xl border text-[11px] font-semibold capitalize transition-colors cursor-pointer ${optionCardClass(
                            active
                          )}`}
                        >
                          {lvl}
                        </button>
                      );
                    }
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Paintbrush className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Letterbox Fill</span>
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    id: "black" as const,
                    label: "Black",
                    sub: "Cinema bars",
                    swatch: "bg-black border-neutral-600",
                  },
                  {
                    id: "white" as const,
                    label: "White",
                    sub: "Manga style",
                    swatch: "bg-neutral-200 border-neutral-400",
                  },
                  {
                    id: "transparent" as const,
                    label: "Clear",
                    sub: "Alpha channel",
                    swatch: "bg-[#141414] border-dashed border-neutral-500",
                  },
                  {
                    id: "blurred" as const,
                    label: "Blurred",
                    sub: "Ambient fill",
                    swatch: "bg-gradient-to-br from-[#3B82F6]/60 to-[#141414] border-[#3B82F6]/50",
                  },
                ].map(({ id, label, sub, swatch }) => {
                  const active = backgroundStyle === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => appLogic?.setBackgroundStyle?.(id)}
                      className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-colors cursor-pointer ${optionCardClass(
                        active
                      )}`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md border shrink-0 ${swatch}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">
                          {label}
                        </div>
                        <div className="text-[10px] text-neutral-400 truncate">
                          {sub}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Subtitles className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Subtitle Baking</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "none" as const, label: "None" },
                  { id: "burn-in" as const, label: "Burn-in" },
                  { id: "soft" as const, label: "Soft Track" },
                ].map(({ id, label }) => {
                  const active = subtitlesStyle === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => appLogic?.setSubtitlesStyle?.(id)}
                      className={`h-9 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${optionCardClass(
                        active
                      )}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 2. AUDIO & VOICE ──────────────────────────────────────────────── */}
      {section === "audio" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          <div className="rounded-2xl border border-[#262626] bg-[#121212] p-5 space-y-4">
            <SectionCardHeader
              icon={Mic}
              title="Narrator & TTS Voice"
              subtitle="Voice casting, cadence presets, and synthesis track"
              rightSlot={
                <button
                  type="button"
                  onClick={handleToggleVoiceSample}
                  className="h-8 px-3 rounded-lg bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isAuditioning ? (
                    <>
                      <Square className="w-3 h-3 text-[#3B82F6] fill-[#3B82F6]" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 text-[#3B82F6] fill-[#3B82F6]" />
                      <span>Test Voice</span>
                    </>
                  )}
                </button>
              }
            />

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block">
                TTS Voice Actor
              </label>
              <select
                value={voiceActor}
                onChange={(e) => appLogic?.setVoiceActor?.(e.target.value)}
                className="w-full h-10 rounded-xl bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] px-3.5 text-xs text-white focus:outline-none cursor-pointer"
              >
                {DEFAULT_TTS_VOICES.map((v) => (
                  <option key={v.code} value={v.code} className="bg-[#141414]">
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-4 pt-1">
              <RangeControl
                label="Speech Rate"
                value={speechRate}
                displayValue={`${Number(speechRate).toFixed(2)}x`}
                min={0.5}
                max={2.0}
                step={0.05}
                quickMarks={[
                  { label: "0.85x", value: 0.85 },
                  { label: "1.0x", value: 1.0 },
                  { label: "1.25x", value: 1.25 },
                ]}
                onChange={(v) => appLogic?.setSpeechRate?.(v)}
              />

              <RangeControl
                label="Speech Pitch"
                value={speechPitch}
                displayValue={`${speechPitch > 0 ? `+${speechPitch}` : speechPitch} Hz`}
                min={-20}
                max={20}
                step={1}
                quickMarks={[
                  { label: "-5", value: -5 },
                  { label: "0 Hz", value: 0 },
                  { label: "+5", value: 5 },
                ]}
                onChange={(v) => appLogic?.setSpeechPitch?.(Math.round(v))}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block">
                Primary Audio Track Mode
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => appLogic?.setEnableNarrativeAudio?.(true)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${optionCardClass(
                    enableNarrativeAudio
                  )}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">
                      Story Narration
                    </span>
                    {enableNarrativeAudio && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
                    )}
                  </div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">
                    Recap storyteller voiceover
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => appLogic?.setEnableDialogueAudio?.(true)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${optionCardClass(
                    enableDialogueAudio
                  )}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">
                      Character Dialogue
                    </span>
                    {enableDialogueAudio && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
                    )}
                  </div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">
                    Speech-bubble voice acting
                  </div>
                </button>
              </div>
            </div>

            <ToggleRow
              icon={Waves}
              label="Auto-Duck BGM During Speech"
              hint="Smoothly attenuates background music via FFmpeg sidechain when voice plays"
              checked={audioDucking}
              onChange={(v) => appLogic?.setAudioDucking?.(v)}
            />

            <button
              type="button"
              onClick={() => {
                const p = new URLSearchParams(window.location.search);
                p.set("tab", "audio-studio");
                const nextUrl = `${window.location.pathname}?${p.toString()}`;
                window.history.pushState({}, "", nextUrl);
                window.dispatchEvent(new Event("popstate"));
                window.dispatchEvent(new Event("locationchange"));
              }}
              className="w-full h-9 px-3 rounded-xl bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 border border-[#3B82F6]/30 text-[#60A5FA] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Open Full 6-Layer Audio Studio (Mastering, SFX &amp; BGM Mix)</span>
            </button>
          </div>

          <div className="rounded-2xl border border-[#262626] bg-[#121212] p-5 space-y-4">
            <SectionCardHeader
              icon={Music}
              title="Music & Channel Mix"
              subtitle="Soundtrack selection and live 4-channel mix balance"
              rightSlot={
                <button
                  type="button"
                  onClick={() => appLogic?.setIsMuted?.(!isMuted)}
                  className={`h-8 px-3 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isMuted
                      ? "bg-rose-600/15 border-rose-500/40 text-rose-300"
                      : "bg-[#1E1E1E] hover:bg-[#2A2A2A] border-[#2F2F2F] text-white"
                  }`}
                >
                  {isMuted ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#3B82F6]" />
                  )}
                  <span>{isMuted ? "Unmute" : "Mute All"}</span>
                </button>
              }
            />

            <AudioChannelMeter
              masterVolume={masterVolume}
              narrationVolume={narrationVolume}
              bgmVolume={bgmVolume}
              sfxVolume={sfxVolume}
              audioDucking={audioDucking}
              isMuted={isMuted}
            />

            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Background Music Theme</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MUSIC_THEMES_CATALOG.map((theme) => {
                  const active = musicTheme === theme.id;
                  const ThemeIcon = BGM_ICON_MAP[theme.id] || Music;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => appLogic?.setMusicTheme?.(theme.id)}
                      className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${optionCardClass(
                        active
                      )}`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <ThemeIcon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? "text-[#3B82F6]" : "text-neutral-400"
                          }`}
                        />
                        <span className="text-xs font-medium truncate">
                          {theme.label}
                        </span>
                      </span>
                      <span className="text-[10px] text-neutral-400 shrink-0">
                        {theme.mood}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-[#222222] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <RangeControl
                label="Master Output"
                value={masterVolume}
                displayValue={`${masterVolume}%`}
                min={0}
                max={100}
                step={1}
                onChange={(v) => appLogic?.setVolume?.(Math.round(v))}
              />

              <RangeControl
                label="Narration Volume"
                value={narrationVolume}
                displayValue={`${narrationVolume}%`}
                min={0}
                max={100}
                step={1}
                onChange={(v) =>
                  appLogic?.setNarrationVolume?.(Math.round(v))
                }
              />

              <RangeControl
                label="BGM Volume"
                value={bgmVolume}
                displayValue={`${bgmVolume}%`}
                min={0}
                max={100}
                step={1}
                onChange={(v) => appLogic?.setBgmVolume?.(Math.round(v))}
              />

              <RangeControl
                label="SFX Volume"
                value={sfxVolume}
                displayValue={`${sfxVolume}%`}
                min={0}
                max={100}
                step={1}
                onChange={(v) => appLogic?.setSfxVolume?.(Math.round(v))}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── 3. AUTO-CROP & AI ─────────────────────────────────────────────── */}
      {section === "crop" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          <div className="rounded-2xl border border-[#262626] bg-[#121212] p-5 space-y-4">
            <SectionCardHeader
              icon={Scissors}
              title="Panel Segmentation & Strip Split"
              subtitle="Visual crop diagram, edge sensitivity, and padding bounds"
            />

            <CropFramingVisualizer
              cropSensitivity={cropSensitivity}
              cropPaddingPx={cropPaddingPx}
              cropFocusMode={cropFocusMode}
              cropBackgroundMode={cropBackgroundMode}
              aspectRatioLock={aspectRatioLock}
              autoSplitTallStrips={autoSplitTallStrips}
            />

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block">
                AI Vision Backend
              </label>
              <AIModelSelector
                value={cropModel}
                onChange={(val: string) => appLogic?.setCropModel?.(val)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <RangeControl
                label="Edge Sensitivity"
                value={cropSensitivity}
                displayValue={`${cropSensitivity}%`}
                min={10}
                max={90}
                step={5}
                onChange={(v) => appLogic?.setCropSensitivity?.(Math.round(v))}
              />
              <RangeControl
                label="Safety Padding"
                value={cropPaddingPx}
                displayValue={`${cropPaddingPx}px`}
                min={0}
                max={50}
                step={2}
                onChange={(v) => appLogic?.setCropPaddingPx?.(Math.round(v))}
              />
              <RangeControl
                label="Min Panel Area"
                value={minPanelAreaPct}
                displayValue={`${minPanelAreaPct}%`}
                min={0.5}
                max={15}
                step={0.5}
                onChange={(v) => appLogic?.setMinPanelAreaPct?.(v)}
              />
              <RangeControl
                label="Overlap Merge"
                value={overlapMergeThreshold}
                displayValue={`${Math.round(overlapMergeThreshold * 100)}%`}
                min={0.05}
                max={0.6}
                step={0.05}
                onChange={(v) => appLogic?.setOverlapMergeThreshold?.(v)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <ScanLine className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Framing Focus Mode</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "standard", label: "Standard" },
                  { id: "tight", label: "Tight" },
                  { id: "face", label: "Face Zoom" },
                ].map(({ id, label }) => {
                  const active = cropFocusMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => appLogic?.setCropFocusMode?.(id)}
                      className={`h-9 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${optionCardClass(
                        active
                      )}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#262626] bg-[#121212] p-5 space-y-4">
            <SectionCardHeader
              icon={MessageSquare}
              title="Gutter Lock & Bubble Eraser"
              subtitle="Strip background heuristics and dialogue inpainting"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block">
                  Gutter Color Mode
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: "auto", label: "Auto" },
                    { id: "white", label: "White" },
                    { id: "black", label: "Black" },
                  ].map(({ id, label }) => {
                    const active = cropBackgroundMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => appLogic?.setCropBackgroundMode?.(id)}
                        className={`h-9 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${optionCardClass(
                          active
                        )}`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block">
                  Aspect Ratio Lock
                </label>
                <select
                  value={aspectRatioLock}
                  onChange={(e) => appLogic?.setAspectRatioLock?.(e.target.value)}
                  className="w-full h-9 rounded-xl bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] px-3 text-xs text-white focus:outline-none cursor-pointer"
                >
                  <option value="free" className="bg-[#141414]">
                    Free (Preserve Bounds)
                  </option>
                  <option value="16:9" className="bg-[#141414]">
                    16:9 Landscape
                  </option>
                  <option value="9:16" className="bg-[#141414]">
                    9:16 Vertical
                  </option>
                  <option value="1:1" className="bg-[#141414]">
                    1:1 Square
                  </option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <ToggleRow
                label="Split Tall Strips"
                checked={autoSplitTallStrips}
                onChange={(v) => appLogic?.setAutoSplitTallStrips?.(v)}
              />
              <ToggleRow
                label="Local OpenCV Pre-Detect"
                checked={useLocalCV}
                onChange={(v) => appLogic?.setUseLocalCV?.(v)}
              />
            </div>

            <div className="pt-2 border-t border-[#222222] space-y-3.5">
              <div className="space-y-2">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span>Speech Bubble Detector</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "yolo", label: "YOLO" },
                    { id: "opencv", label: "OpenCV" },
                    { id: "hybrid", label: "AI Hybrid" },
                  ].map(({ id, label }) => {
                    const active = bubbleDetectionStyle === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => appLogic?.setBubbleDetectionStyle?.(id)}
                        className={`h-8 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${optionCardClass(
                          active
                        )}`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <RangeControl
                  label="Detection Threshold"
                  value={bubbleSensitivity}
                  displayValue={`${bubbleSensitivity}%`}
                  min={10}
                  max={90}
                  step={5}
                  onChange={(v) =>
                    appLogic?.setBubbleSensitivity?.(Math.round(v))
                  }
                />
                <RangeControl
                  label="Dilation Kernel"
                  value={bubbleDilation}
                  displayValue={`${bubbleDilation}px`}
                  min={1}
                  max={15}
                  step={1}
                  onChange={(v) =>
                    appLogic?.setBubbleDilation?.(Math.round(v))
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: "telea", label: "FMM (Telea)", sub: "Fast marching" },
                  { id: "ns", label: "Navier-Stokes", sub: "Fluid diffusion" },
                ].map(({ id, label, sub }) => {
                  const active = bubbleEraseMethod === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => appLogic?.setBubbleEraseMethod?.(id)}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${optionCardClass(
                        active
                      )}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">{label}</span>
                        {active && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
                        )}
                      </div>
                      <div className="text-[10px] text-neutral-400 mt-0.5">
                        {sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 4. PRESETS & THEME ────────────────────────────────────────────── */}
      {section === "presets" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          <div className="rounded-2xl border border-[#262626] bg-[#121212] p-5 space-y-4">
            <SectionCardHeader
              icon={Palette}
              title="Workspace Interface Theme"
              subtitle="Live mini skin preview for the editor surface"
            />

            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  id: "obsidian",
                  name: "Obsidian Blue",
                  accent: "#3B82F6",
                  surface: "#0D0D0D",
                  desc: "Default studio dark",
                },
                {
                  id: "slate",
                  name: "Midnight Slate",
                  accent: "#64748B",
                  surface: "#111827",
                  desc: "Neutral contrast",
                },
                {
                  id: "indigo",
                  name: "Deep Indigo",
                  accent: "#6366F1",
                  surface: "#111122",
                  desc: "Editorial dark",
                },
                {
                  id: "cyberpunk",
                  name: "Steel Cyan",
                  accent: "#0EA5E9",
                  surface: "#0C151F",
                  desc: "Cool steel accent",
                },
              ].map((t) => {
                const isActive = activeTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => appLogic?.setActiveTheme?.(t.id)}
                    className={`p-3 rounded-xl border space-y-2.5 text-left transition-colors cursor-pointer ${optionCardClass(
                      isActive
                    )}`}
                  >
                    {/* Miniature UI skin wireframe */}
                    <div
                      className="w-full h-11 rounded-lg border border-white/10 p-1.5 flex flex-col justify-between"
                      style={{ backgroundColor: t.surface }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex gap-1">
                          <span className="w-2 h-1 rounded-full bg-white/30" />
                          <span className="w-3 h-1 rounded-full bg-white/15" />
                        </div>
                        <span
                          className="w-3 h-1 rounded-full"
                          style={{ backgroundColor: t.accent }}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        <span className="h-3 rounded bg-white/5 border border-white/10" />
                        <span
                          className="h-3 rounded col-span-2 opacity-60"
                          style={{ backgroundColor: t.accent }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {t.name}
                        </div>
                        <div className="text-[10px] text-neutral-400 truncate">
                          {t.desc}
                        </div>
                      </div>
                      {isActive && (
                        <Check className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#262626] bg-[#121212] p-5 space-y-4">
            <SectionCardHeader
              icon={Save}
              title="Configuration Bundles"
              subtitle="Save, apply, or share complete pipeline configurations"
            />

            {presets.length > 0 && (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {presets.map((p) => {
                  const matchesCurrent =
                    p.aspectRatio === aspectRatio &&
                    p.frameRate === frameRate &&
                    (p.videoFormat || "mp4") === videoFormat;
                  return (
                    <div
                      key={p.name}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border ${
                        matchesCurrent
                          ? "bg-[#161B26] border-[#3B82F6]/60"
                          : "bg-[#161616] border-[#242424]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white flex items-center gap-2 truncate">
                          <span className="truncate">{p.name}</span>
                          {matchesCurrent && (
                            <span className="text-[9px] font-mono text-[#93C5FD] bg-[#1E293B] px-1.5 py-0.5 rounded">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-neutral-400 truncate mt-0.5">
                          {p.aspectRatio} · {p.frameRate}fps ·{" "}
                          {p.videoFormat?.toUpperCase() || "MP4"}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadPreset(p.name)}
                          className="h-7 px-2.5 rounded-lg bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-[11px] font-semibold text-white cursor-pointer"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePreset(p.name)}
                          aria-label={`Delete ${p.name}`}
                          className="h-7 w-7 rounded-lg bg-[#1E1E1E] hover:bg-rose-600/15 border border-[#2F2F2F] hover:border-rose-500/40 text-neutral-400 hover:text-rose-400 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleSavePreset} className="space-y-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 block">
                Save Current Bundle
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Preset name (e.g. Action Shorts)"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  className="flex-1 h-9 bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] text-xs rounded-xl px-3 text-white outline-none placeholder-neutral-500"
                />
                <button
                  type="submit"
                  disabled={!presetName.trim()}
                  className="h-9 px-4 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-xs font-semibold text-white cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>

            <div className="pt-2 border-t border-[#222222]">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="w-full h-9 flex items-center justify-center gap-2 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>Copied Share Link</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>Copy Shareable Session Config</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudioSettingsPanel;
