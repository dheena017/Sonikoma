import React, { useState } from "react";
import {
  Link,
  Clipboard,
  Smartphone,
  Monitor,
  Mic,
  Globe,
  Eye,
  Sparkles,
  Users,
  Layers,
  Volume2,
  ShieldCheck,
  BookOpen,
  ExternalLink,
  X,
  Zap,
  Share2,
  Check,
  PauseCircle,
  SlidersHorizontal,
  ChevronDown,
  Scissors,
  Film,
  Youtube,
} from "lucide-react";
import { VideoFormat, PrivacyStatus } from "../types";
import { CyberSelect, CyberSelectOption } from "@/shared/ui/common/CyberSelect";

interface AgentInputCardProps {
  url: string;
  setUrl: (url: string) => void;
  videoFormat: VideoFormat;
  setVideoFormat: (fmt: VideoFormat) => void;
  language: string;
  setLanguage: (lang: string) => void;
  voice: string;
  setVoice: (voice: string) => void;
  narratorVoice?: string;
  setNarratorVoice?: (voice: string) => void;
  protagonistVoice?: string;
  setProtagonistVoice?: (voice: string) => void;
  chapterRangeStart?: number;
  setChapterRangeStart?: (val: number | undefined) => void;
  chapterRangeEnd?: number;
  setChapterRangeEnd?: (val: number | undefined) => void;
  privacyStatus: PrivacyStatus;
  setPrivacyStatus: (privacy: PrivacyStatus) => void;
  reviewMode?: boolean;
  setReviewMode?: (review: boolean) => void;
  maxPanels?: number;
  setMaxPanels?: (panels: number | undefined) => void;
  titleOverride?: string;
  setTitleOverride?: (title: string) => void;
  onLaunch: () => void;
  isLoading: boolean;
}

type BatchModeValue = "single" | "batch_2" | "batch_3" | "batch_5" | "custom";

const PRESET_COUNTS: Record<string, number> = {
  batch_2: 2,
  batch_3: 3,
  batch_5: 5,
};

const NARRATOR_VOICES: CyberSelectOption[] = [
  { value: "en-US-ChristopherNeural", label: "Christopher (Deep Cinematic - Dark Fantasy / Solo Leveling)" },
  { value: "en-US-DavisNeural", label: "Davis (Menacing Low-Bass - Boss / Sovereign)" },
  { value: "en-US-EricNeural", label: "Eric (Gravelly Baritone - Elder / Mentor)" },
  { value: "en-US-GuyNeural", label: "Guy (Determined Action Baritone)" },
  { value: "en-US-AriaNeural", label: "Aria (Serious Dramatic Female Narrator)" },
];

const PROTAGONIST_VOICES: CyberSelectOption[] = [
  { value: "en-US-GuyNeural", label: "Guy (Cold / Determined Lead MC)" },
  { value: "en-US-RyanNeural", label: "Ryan (Composed Tactical Hunter)" },
  { value: "en-US-DavisNeural", label: "Davis (Shadow Monarch Low-Bass MC)" },
  { value: "en-US-AriaNeural", label: "Aria (Cold / Fierce Female Lead)" },
  { value: "en-US-JennyNeural", label: "Jenny (Composed S-Rank Female Hunter)" },
];

const LANGUAGE_OPTIONS: CyberSelectOption[] = [
  { value: "en", label: "English" },
  { value: "ja", label: "Japanese (日本語)" },
  { value: "ko", label: "Korean (한국어)" },
  { value: "es", label: "Spanish (Español)" },
  { value: "fr", label: "French (Français)" },
  { value: "de", label: "German (Deutsch)" },
  { value: "zh", label: "Chinese (中文)" },
];

const PRIVACY_OPTIONS: CyberSelectOption[] = [
  { value: "unlisted", label: "Unlisted (Safe Preview)" },
  { value: "public", label: "Public (Instant Release)" },
  { value: "private", label: "Private (Channel Only)" },
];

const VIDEO_FORMAT_OPTIONS: CyberSelectOption[] = [
  { value: "shorts", label: "Shorts (9:16) — Vertical Mobile (1080 × 1920)" },
  { value: "landscape", label: "Landscape (16:9) — Widescreen Desktop/TV (1920 × 1080)" },
];

const BATCH_MODE_OPTIONS: CyberSelectOption[] = [
  { value: "single", label: "Single Episode" },
  { value: "batch_2", label: "Batch: 2 Episodes" },
  { value: "batch_3", label: "Batch: 3 Episodes" },
  { value: "batch_5", label: "Batch: 5 Episodes" },
  { value: "custom", label: "Custom Range (Manual)" },
];

const PIPELINE_STEPS = [
  { step: "01", title: "Scrape Source", desc: "Fetch chapter panels", icon: Globe },
  { step: "02", title: "Smart-Crop", desc: "Slice clean frames", icon: Scissors },
  { step: "03", title: "AI Narrative", desc: "Script & dialogue", icon: BookOpen },
  { step: "04", title: "Neural Voice", desc: "Locked character TTS", icon: Mic },
  { step: "05", title: "Motion Render", desc: "Cinematic MP4 build", icon: Film },
  { step: "06", title: "Auto Publish", desc: "SEO & upload sync", icon: Youtube },
];

export const AgentInputCard: React.FC<AgentInputCardProps> = ({
  url,
  setUrl,
  videoFormat,
  setVideoFormat,
  language,
  setLanguage,
  voice,
  setVoice,
  narratorVoice = "en-US-ChristopherNeural",
  setNarratorVoice,
  protagonistVoice = "en-US-GuyNeural",
  setProtagonistVoice,
  chapterRangeStart,
  setChapterRangeStart,
  chapterRangeEnd,
  setChapterRangeEnd,
  privacyStatus,
  setPrivacyStatus,
  reviewMode = false,
  setReviewMode,
  maxPanels,
  setMaxPanels,
  titleOverride = "",
  setTitleOverride,
  onLaunch,
  isLoading,
}) => {
  const [targetPlatforms, setTargetPlatforms] = useState<string[]>([
    "youtube",
    "tiktok",
    "instagram",
  ]);
  const [isCustomBatchMode, setIsCustomBatchMode] = useState(false);
  const [showAdvancedOverrides, setShowAdvancedOverrides] = useState(false);
  const toInputRef = React.useRef<HTMLInputElement>(null);

  const distributionOptions: CyberSelectOption[] = React.useMemo(
    () => [
      { value: "all", label: "All Channels (YouTube + TikTok + Reels)" },
      {
        value: "youtube",
        label: videoFormat === "shorts" ? "YouTube Shorts Only" : "YouTube Widescreen Only",
      },
      { value: "tiktok", label: "TikTok Direct Only" },
      { value: "instagram", label: "Instagram Reels Only" },
      { value: "yt_tiktok", label: "YouTube + TikTok Direct" },
      { value: "yt_ig", label: "YouTube + Instagram Reels" },
    ],
    [videoFormat]
  );

  const currentDistributionValue = React.useMemo(() => {
    const hasYT = targetPlatforms.includes("youtube");
    const hasTT = targetPlatforms.includes("tiktok");
    const hasIG = targetPlatforms.includes("instagram");
    if (hasYT && hasTT && hasIG) return "all";
    if (hasYT && hasTT && !hasIG) return "yt_tiktok";
    if (hasYT && hasIG && !hasTT) return "yt_ig";
    if (hasYT && !hasTT && !hasIG) return "youtube";
    if (hasTT && !hasYT && !hasIG) return "tiktok";
    if (hasIG && !hasYT && !hasTT) return "instagram";
    return "all";
  }, [targetPlatforms]);

  const handleDistributionChange = (val: string) => {
    switch (val) {
      case "all":
        setTargetPlatforms(["youtube", "tiktok", "instagram"]);
        break;
      case "youtube":
        setTargetPlatforms(["youtube"]);
        break;
      case "tiktok":
        setTargetPlatforms(["tiktok"]);
        break;
      case "instagram":
        setTargetPlatforms(["instagram"]);
        break;
      case "yt_tiktok":
        setTargetPlatforms(["youtube", "tiktok"]);
        break;
      case "yt_ig":
        setTargetPlatforms(["youtube", "instagram"]);
        break;
      default:
        setTargetPlatforms(["youtube"]);
    }
  };

  // Auto-detect chapter/episode number from target URL (e.g. episode_no=146)
  const detectedEp = React.useMemo(() => {
    if (!url) return null;
    const match =
      url.match(/episode_no=(\d+)/i) ||
      url.match(/[/-](?:chapter|ep|episode)[/-]?(\d+)/i);
    return match ? parseInt(match[1], 10) : null;
  }, [url]);

  const prevDetectedEpRef = React.useRef<number | null>(null);

  const effectiveStart = chapterRangeStart ?? detectedEp ?? 1;

  const currentBatchMode: BatchModeValue = React.useMemo(() => {
    if (isCustomBatchMode) return "custom";
    if (chapterRangeEnd === undefined || chapterRangeEnd <= effectiveStart) {
      return "single";
    }
    const count = chapterRangeEnd - effectiveStart + 1;
    if (count === 2) return "batch_2";
    if (count === 3) return "batch_3";
    if (count === 5) return "batch_5";
    return "custom";
  }, [isCustomBatchMode, chapterRangeEnd, effectiveStart]);

  // Automatically align starting episode with the detected chapter in URL
  React.useEffect(() => {
    if (detectedEp !== null) {
      if (prevDetectedEpRef.current !== detectedEp) {
        setChapterRangeStart?.(detectedEp);
        const presetCount = PRESET_COUNTS[currentBatchMode];
        if (presetCount) {
          setChapterRangeEnd?.(detectedEp + presetCount - 1);
        } else if (prevDetectedEpRef.current !== null) {
          setChapterRangeEnd?.(undefined);
        }
      } else if (chapterRangeStart === undefined || chapterRangeStart === null) {
        setChapterRangeStart?.(detectedEp);
      }
      prevDetectedEpRef.current = detectedEp;
    }
  }, [detectedEp, chapterRangeStart, currentBatchMode, setChapterRangeStart, setChapterRangeEnd]);

  const isInvalidInvertedRange =
    chapterRangeStart !== undefined &&
    chapterRangeEnd !== undefined &&
    chapterRangeStart > chapterRangeEnd;
  const isRangeTooLarge =
    chapterRangeEnd !== undefined && chapterRangeEnd > effectiveStart + 5;

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        const clean = text.trim();
        setUrl(clean);
        const match =
          clean.match(/episode_no=(\d+)/i) ||
          clean.match(/[/-](?:chapter|ep|episode)[/-]?(\d+)/i);
        if (match) {
          const epNum = parseInt(match[1], 10);
          setChapterRangeStart?.(epNum);
          const presetCount = PRESET_COUNTS[currentBatchMode];
          setChapterRangeEnd?.(presetCount ? epNum + presetCount - 1 : undefined);
          prevDetectedEpRef.current = epNum;
        }
      }
    } catch {
      // Clipboard access rejected or not available
    }
  };

  const totalBatchCount =
    chapterRangeEnd !== undefined && chapterRangeEnd >= effectiveStart
      ? chapterRangeEnd - effectiveStart + 1
      : 1;

  const handleBatchModeChange = (val: string) => {
    const start = chapterRangeStart ?? detectedEp ?? 1;
    switch (val) {
      case "single":
        setIsCustomBatchMode(false);
        setChapterRangeEnd?.(undefined);
        break;
      case "batch_2":
        setIsCustomBatchMode(false);
        setChapterRangeStart?.(start);
        setChapterRangeEnd?.(start + 1);
        break;
      case "batch_3":
        setIsCustomBatchMode(false);
        setChapterRangeStart?.(start);
        setChapterRangeEnd?.(start + 2);
        break;
      case "batch_5":
        setIsCustomBatchMode(false);
        setChapterRangeStart?.(start);
        setChapterRangeEnd?.(start + 4);
        break;
      case "custom":
        setIsCustomBatchMode(true);
        if (chapterRangeStart === undefined) {
          setChapterRangeStart?.(start);
        }
        setTimeout(() => {
          toInputRef.current?.focus();
          toInputRef.current?.select();
        }, 0);
        break;
    }
  };

  // Helper labels for Blueprint summary
  const currentNarratorLabel =
    NARRATOR_VOICES.find((o) => o.value === narratorVoice)?.label.split("(")[0].trim() ||
    "Christopher";
  const currentProtagonistLabel =
    PROTAGONIST_VOICES.find((o) => o.value === protagonistVoice)?.label.split("(")[0].trim() ||
    "Guy";
  const currentLangLabel =
    LANGUAGE_OPTIONS.find((o) => o.value === language)?.label.split("(")[0].trim() || "English";
  const currentPrivacyLabel =
    PRIVACY_OPTIONS.find((o) => o.value === privacyStatus)?.label.split("(")[0].trim() ||
    "Unlisted";

  const hasOverrides = Boolean(titleOverride?.trim() || (maxPanels && maxPanels > 0));
  const canLaunch = Boolean(url.trim()) && !isLoading && !isInvalidInvertedRange;

  const selectTriggerClass =
    "!bg-[#121212] hover:!bg-[#161616] !border-[#2F2F2F] !h-[44px] !text-xs";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-left">
      {/* ──────────────────────────────────────────────────────────────────────────
          LEFT COLUMN: Configuration Studio (Cards 1 to 3)
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        {/* ── CARD 1: SOURCE COMIC & CHAPTER RANGE ──────────────────────────── */}
        <section className="bg-[#181818]/90 border border-[#2A2A2A] rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#242424]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[#3B82F6] shrink-0">
                <Link className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#E5E5E5] tracking-tight">
                  1. Source Comic &amp; Episode Range
                </h2>
                <p className="text-[11px] text-[#9CA3AF]">
                  Paste chapter URL from Webtoons, MangaDex, or supported platform
                </p>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[11px] font-mono text-[#60A5FA] shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Smart Dub Active</span>
            </div>
          </div>

          {/* URL Input Bar */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 w-full h-12 pl-3.5 pr-2 bg-[#121212] border border-[#2F2F2F] rounded-xl focus-within:border-[#3B82F6] focus-within:ring-1 focus-within:ring-[#3B82F6]/30 transition-all">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.webtoons.com/.../viewer?episode_no=1..."
                className="seamless-input flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-[#E5E5E5] placeholder-[#6B7280] outline-none font-mono"
                disabled={isLoading}
              />
              {url && (
                <button
                  type="button"
                  onClick={() => {
                    setUrl("");
                    setChapterRangeStart?.(undefined);
                    setChapterRangeEnd?.(undefined);
                    setIsCustomBatchMode(false);
                    prevDetectedEpRef.current = null;
                  }}
                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#E5E5E5] hover:bg-[#1E1E1E] transition-all cursor-pointer"
                  title="Clear URL"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handlePaste}
                className="px-3 py-1.5 rounded-lg bg-[#1E1E1E] hover:bg-[#282828] border border-[#333333] hover:border-[#4A4A4A] text-[#D1D5DB] hover:text-white text-xs font-mono font-medium flex items-center gap-1.5 shrink-0 transition-all cursor-pointer shadow-sm active:scale-95"
                title="Paste from clipboard"
              >
                <Clipboard className="w-3.5 h-3.5 text-[#9CA3AF]" />
                <span>Paste</span>
              </button>
            </div>

            {detectedEp !== null && (
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#9CA3AF]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Detected in URL:</span>
                <span className="px-2 py-0.5 rounded-md bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[#93C5FD] font-bold">
                  Episode {detectedEp}
                </span>
              </div>
            )}
          </div>

          {/* Episode Batch Mode & Range Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Episode Batch Mode
                </span>
                <span className="text-[10px] text-[#60A5FA] font-mono">
                  {totalBatchCount > 1 ? `${totalBatchCount} Episodes` : "Single Ep"}
                </span>
              </label>
              <CyberSelect
                value={currentBatchMode}
                onChange={handleBatchModeChange}
                options={BATCH_MODE_OPTIONS}
                variant="blue"
                size="lg"
                triggerFont="sans"
                searchable={false}
                triggerClassName={selectTriggerClass}
                placeholder="Select batch mode..."
                ariaLabel="Select batch mode"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Target Episode Range
                </span>
                {url.trim() ? (
                  <a
                    href={`/chapter-scraper?url=${encodeURIComponent(url)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-mono text-[#60A5FA] hover:text-blue-300 flex items-center gap-1"
                  >
                    <span>Scraper Studio</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                ) : (
                  <span className="text-[10px] text-[#6B7280] font-mono">
                    {totalBatchCount > 1 ? "Start → End" : "Single Chapter"}
                  </span>
                )}
              </label>

              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center h-[44px] bg-[#121212] border border-[#2F2F2F] rounded-xl focus-within:border-[#3B82F6] focus-within:ring-1 focus-within:ring-[#3B82F6]/30 transition-all overflow-hidden">
                  <span className="h-full px-2.5 flex items-center bg-[#161616] border-r border-[#262626] text-[11px] font-mono font-semibold text-[#9CA3AF] shrink-0 select-none">
                    From
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={chapterRangeStart ?? ""}
                    onChange={(e) => {
                      const parsed = parseInt(e.target.value, 10);
                      const val =
                        e.target.value && !Number.isNaN(parsed) && parsed >= 1
                          ? parsed
                          : undefined;
                      setChapterRangeStart?.(val);
                      const presetCount = PRESET_COUNTS[currentBatchMode];
                      if (!isCustomBatchMode && presetCount) {
                        const base = val ?? detectedEp ?? 1;
                        setChapterRangeEnd?.(base + presetCount - 1);
                      }
                    }}
                    placeholder={detectedEp ? `${detectedEp}` : "1"}
                    aria-label="Starting episode number"
                    className="seamless-input w-full h-full px-2 bg-transparent text-xs font-mono font-semibold text-[#E5E5E5] placeholder-[#6B7280] text-center outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>

                <span className="text-[#6B7280] font-mono text-xs select-none shrink-0">→</span>

                <div
                  className={`flex-1 flex items-center h-[44px] bg-[#121212] border border-[#2F2F2F] rounded-xl focus-within:border-[#3B82F6] focus-within:ring-1 focus-within:ring-[#3B82F6]/30 transition-all overflow-hidden ${
                    currentBatchMode === "single" ? "opacity-80" : ""
                  }`}
                >
                  <span className="h-full px-2.5 flex items-center bg-[#161616] border-r border-[#262626] text-[11px] font-mono font-semibold text-[#9CA3AF] shrink-0 select-none">
                    To
                  </span>
                  <input
                    ref={toInputRef}
                    type="number"
                    min={chapterRangeStart || 1}
                    value={chapterRangeEnd ?? ""}
                    onChange={(e) => {
                      const parsed = parseInt(e.target.value, 10);
                      const val =
                        e.target.value && !Number.isNaN(parsed) && parsed >= 1
                          ? parsed
                          : undefined;
                      setChapterRangeEnd?.(val);
                      if (val !== undefined && chapterRangeStart === undefined) {
                        setChapterRangeStart?.(detectedEp ?? 1);
                      }
                      if (val === undefined) {
                        setIsCustomBatchMode(false);
                      }
                    }}
                    placeholder={String(effectiveStart)}
                    aria-label="Ending episode number"
                    className="seamless-input w-full h-full px-2 bg-transparent text-xs font-mono font-semibold text-[#E5E5E5] placeholder-[#6B7280] text-center outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Dynamic Large Batch Alert */}
          {isRangeTooLarge && !isInvalidInvertedRange && (
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/40 text-xs text-amber-300 font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span>
                Large Batch: <strong>{totalBatchCount} episodes</strong> selected (
                {effectiveStart} → {chapterRangeEnd}).
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsCustomBatchMode(false);
                  setChapterRangeStart?.(effectiveStart);
                  setChapterRangeEnd?.(effectiveStart + 2);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-bold text-[10px] cursor-pointer shrink-0 transition-colors"
              >
                Cap to 3
              </button>
            </div>
          )}

          {/* Inverted Range Error */}
          {isInvalidInvertedRange && (
            <div className="p-3 rounded-xl bg-red-950/50 border border-red-800/60 text-xs text-red-300 font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                Invalid Range: &ldquo;From Ep&rdquo; ({chapterRangeStart}) cannot exceed
                &ldquo;To Ep&rdquo; ({chapterRangeEnd}).
              </span>
              <button
                type="button"
                onClick={() => {
                  const temp = chapterRangeStart;
                  setChapterRangeStart?.(chapterRangeEnd);
                  setChapterRangeEnd?.(temp);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-bold text-[10px] cursor-pointer shrink-0 transition-colors"
              >
                Swap Numbers
              </button>
            </div>
          )}
        </section>

        {/* ── CARD 2: VIDEO FORMAT & DISTRIBUTION ────────────────────────────── */}
        <section className="bg-[#181818]/90 border border-[#2A2A2A] rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#242424]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[#60A5FA] shrink-0">
                <Monitor className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#E5E5E5] tracking-tight">
                  2. Video Format &amp; Distribution
                </h2>
                <p className="text-[11px] text-[#9CA3AF]">
                  Configure video dimensions, distribution channels, language, and privacy
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[11px] font-mono text-[#93C5FD] shrink-0">
              {videoFormat === "shorts" ? "9:16 Vertical" : "16:9 Full HD"}
            </span>
          </div>

          {/* 2x2 Grid of Dropdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Video Format Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  {videoFormat === "shorts" ? (
                    <Smartphone className="w-3.5 h-3.5 text-[#3B82F6]" />
                  ) : (
                    <Monitor className="w-3.5 h-3.5 text-[#3B82F6]" />
                  )}
                  Video Aspect Ratio
                </span>
                <span className="text-[10px] text-[#60A5FA] font-mono">
                  {videoFormat === "shorts" ? "1080 × 1920" : "1920 × 1080"}
                </span>
              </label>
              <CyberSelect
                value={videoFormat}
                onChange={(val) => setVideoFormat(val as VideoFormat)}
                options={VIDEO_FORMAT_OPTIONS}
                variant="blue"
                size="lg"
                triggerFont="sans"
                searchable={false}
                triggerClassName={selectTriggerClass}
                placeholder="Select video format..."
                ariaLabel="Select video format"
              />
            </div>

            {/* Distribution Channels Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Distribution Target
                </span>
                <span
                  className={`text-[10px] font-mono flex items-center gap-1 ${
                    targetPlatforms.length > 1 ? "text-emerald-400" : "text-[#60A5FA]"
                  }`}
                >
                  {targetPlatforms.length > 1 && <Check className="w-3 h-3" />}
                  {targetPlatforms.length === 3
                    ? "Auto Broadcast"
                    : targetPlatforms.length === 2
                    ? "Dual Sync"
                    : "Single Channel"}
                </span>
              </label>
              <CyberSelect
                value={currentDistributionValue}
                onChange={handleDistributionChange}
                options={distributionOptions}
                variant="blue"
                size="lg"
                triggerFont="sans"
                searchable={false}
                triggerClassName={selectTriggerClass}
                placeholder="Select distribution..."
                ariaLabel="Select distribution target"
              />
            </div>

            {/* Script Language Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Script Language
                </span>
                <span className="text-[10px] text-[#60A5FA] font-mono">
                  {language === "en" ? "AI Narration" : "Translate & Dub"}
                </span>
              </label>
              <CyberSelect
                value={language}
                onChange={setLanguage}
                options={LANGUAGE_OPTIONS}
                variant="blue"
                size="lg"
                triggerFont="sans"
                searchable={false}
                triggerClassName={selectTriggerClass}
                placeholder="Select script language..."
                ariaLabel="Select script language"
              />
            </div>

            {/* YouTube Privacy Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#3B82F6]" />
                  YouTube Privacy
                </span>
                <span className="text-[10px] text-[#60A5FA] font-mono">
                  {privacyStatus === "unlisted"
                    ? "Safe Draft"
                    : privacyStatus === "public"
                    ? "Live Release"
                    : "Private Only"}
                </span>
              </label>
              <CyberSelect
                value={privacyStatus}
                onChange={(val) => setPrivacyStatus(val as PrivacyStatus)}
                options={PRIVACY_OPTIONS}
                variant="blue"
                size="lg"
                triggerFont="sans"
                searchable={false}
                triggerClassName={selectTriggerClass}
                placeholder="Select privacy..."
                ariaLabel="Select YouTube privacy"
              />
            </div>
          </div>
        </section>

        {/* ── CARD 3: CHARACTER VOICE CASTING ───────────────────────────────── */}
        <section className="bg-[#181818]/90 border border-[#2A2A2A] rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#242424]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#E5E5E5] tracking-tight">
                  3. Character Voice Continuity Casting
                </h2>
                <p className="text-[11px] text-[#9CA3AF]">
                  Lock neural voices to character roles across panels and scenes
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-mono text-emerald-400 w-fit shrink-0">
              <Volume2 className="w-3 h-3" />
              <span>Zero Random Voices</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Cinematic Narrator
                </span>
                <span className="text-[10px] text-[#60A5FA]">Exposition &amp; Story</span>
              </label>
              <CyberSelect
                value={narratorVoice}
                onChange={(v) => {
                  setNarratorVoice?.(v);
                  setVoice(v);
                }}
                options={NARRATOR_VOICES}
                variant="blue"
                size="lg"
                triggerFont="sans"
                searchable={false}
                triggerClassName={selectTriggerClass}
                placeholder="Select narrator voice..."
                ariaLabel="Select narrator voice"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Lead Protagonist (MC)
                </span>
                <span className="text-[10px] text-[#60A5FA]">Character Dialogue</span>
              </label>
              <CyberSelect
                value={protagonistVoice}
                onChange={(v) => setProtagonistVoice?.(v)}
                options={PROTAGONIST_VOICES}
                variant="blue"
                size="lg"
                triggerFont="sans"
                searchable={false}
                triggerClassName={selectTriggerClass}
                placeholder="Select protagonist voice..."
                ariaLabel="Select protagonist voice"
              />
            </div>
          </div>
        </section>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          RIGHT COLUMN: Sticky Blueprint, Controls & Pipeline Overview
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-6 space-y-4">
        <div className="bg-[#181818]/95 border border-[#2F2F2F] rounded-2xl p-4 sm:p-5 shadow-2xl backdrop-blur space-y-3.5">
          {/* Blueprint Header */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#242424]">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-[#3B82F6] border border-blue-500/20">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#E5E5E5]">
                Pipeline Blueprint
              </span>
            </div>

            {isInvalidInvertedRange ? (
              <span className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-red-400 bg-red-500/10 border border-red-500/25 px-2.5 py-0.5 rounded-full">
                Fix Range
              </span>
            ) : url.trim() ? (
              <span className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Ready to Launch
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-[10px] font-mono font-medium text-[#9CA3AF] bg-[#121212] border border-[#2C2C2C] px-2.5 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400/70" />
                Awaiting URL
              </span>
            )}
          </div>

          {/* Configuration Parameters Checklist */}
          <div className="space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between py-1 border-b border-[#222]">
              <span className="text-[#888]">Target Chapters</span>
              <span className="text-[#E5E5E5] font-bold">
                {totalBatchCount > 1
                  ? `Ep ${effectiveStart} → ${chapterRangeEnd} (${totalBatchCount} eps)`
                  : `Episode ${effectiveStart}`}
              </span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-[#222]">
              <span className="text-[#888]">Video Format</span>
              <span className="text-[#E5E5E5] font-semibold">
                {videoFormat === "shorts" ? "Vertical 9:16 (Shorts)" : "Widescreen 16:9"}
              </span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-[#222]">
              <span className="text-[#888]">Language</span>
              <span className="text-[#E5E5E5] font-semibold">{currentLangLabel}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-[#222]">
              <span className="text-[#888]">YouTube Privacy</span>
              <span className="text-[#E5E5E5] font-semibold">{currentPrivacyLabel}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-[#222]">
              <span className="text-[#888]">Narrator Voice</span>
              <span className="text-[#60A5FA] font-semibold">{currentNarratorLabel}</span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-[#222]">
              <span className="text-[#888]">Lead MC Voice</span>
              <span className="text-[#93C5FD] font-semibold">{currentProtagonistLabel}</span>
            </div>

            <div className="flex items-center justify-between py-1">
              <span className="text-[#888]">Platforms</span>
              <span className="text-white font-bold uppercase text-[11px]">
                {targetPlatforms
                  .map((p) => (p === "youtube" ? "YT" : p === "tiktok" ? "TT" : "IG"))
                  .join(" • ")}
              </span>
            </div>
          </div>

          {/* Review Checkpoint Toggle */}
          {setReviewMode && (
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(reviewMode)}
              onClick={() => setReviewMode(!reviewMode)}
              className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#121212] hover:bg-[#161616] border border-[#282828] hover:border-[#363636] transition-all cursor-pointer text-left"
            >
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#E5E5E5] flex items-center gap-1.5">
                  <PauseCircle className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                  Review Checkpoint
                </span>
                <span className="text-[11px] text-[#8E96A4] block mt-0.5">
                  Pause after scripting to inspect panels
                </span>
              </div>
              <span
                className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                  reviewMode ? "bg-[#3B82F6]" : "bg-[#262626] border border-[#383838]"
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full shadow transition-all ${
                    reviewMode ? "translate-x-4 bg-white" : "translate-x-0 bg-[#9CA3AF]"
                  }`}
                />
              </span>
            </button>
          )}

          {/* Optional Advanced Overrides */}
          {(setTitleOverride || setMaxPanels) && (
            <div className="rounded-xl border border-[#262626] bg-[#141414] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAdvancedOverrides((prev) => !prev)}
                className="w-full flex items-center justify-between px-3.5 py-2 text-[11px] font-mono text-[#9CA3AF] hover:text-[#E5E5E5] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3 h-3 text-[#60A5FA]" />
                  <span>Optional Overrides</span>
                  {hasOverrides && (
                    <span className="px-1.5 py-0.2 rounded bg-[#3B82F6]/20 text-[#93C5FD] text-[9px] font-bold">
                      Active
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    showAdvancedOverrides ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showAdvancedOverrides && (
                <div className="px-3.5 pb-3.5 pt-2 space-y-2.5 border-t border-[#222]">
                  {setTitleOverride && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-[#888]">
                        Custom Video Title
                      </label>
                      <div className="h-9 px-3 rounded-lg bg-[#0E0E0E] border border-[#2A2A2A] focus-within:border-[#3B82F6] flex items-center">
                        <input
                          type="text"
                          value={titleOverride}
                          onChange={(e) => setTitleOverride(e.target.value)}
                          placeholder="Auto-generate viral title..."
                          className="seamless-input w-full bg-transparent text-xs text-[#E5E5E5] placeholder-[#6B7280] outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {setMaxPanels && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-[#888]">
                        Max Panels Limit
                      </label>
                      <div className="h-9 px-3 rounded-lg bg-[#0E0E0E] border border-[#2A2A2A] focus-within:border-[#3B82F6] flex items-center">
                        <input
                          type="number"
                          min={1}
                          value={maxPanels ?? ""}
                          onChange={(e) => {
                            const parsed = parseInt(e.target.value, 10);
                            setMaxPanels(
                              e.target.value && !Number.isNaN(parsed) && parsed > 0
                                ? parsed
                                : undefined
                            );
                          }}
                          placeholder="All chapter panels"
                          className="seamless-input w-full bg-transparent text-xs font-mono text-[#E5E5E5] placeholder-[#6B7280] outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── PRIMARY LAUNCH BUTTON ── */}
          <div className="pt-1 space-y-2">
            <button
              type="button"
              onClick={onLaunch}
              disabled={!canLaunch}
              className={`w-full py-3.5 px-5 rounded-xl font-black text-xs sm:text-sm tracking-wider uppercase font-mono flex items-center justify-center gap-2.5 transition-all border ${
                isInvalidInvertedRange
                  ? "bg-red-950/70 border-red-700/60 text-red-200 cursor-not-allowed"
                  : !url.trim()
                  ? "bg-[#22242A] border-[#30343D] text-[#8B93A1] cursor-not-allowed"
                  : isLoading
                  ? "bg-[#2563EB] border-[#60A5FA]/40 text-white cursor-wait opacity-90"
                  : "bg-gradient-to-r from-[#3B82F6] via-[#2563EB] to-[#1D4ED8] hover:from-[#2563EB] hover:to-[#1E40AF] text-white border-[#60A5FA]/40 shadow-lg shadow-blue-600/20 active:scale-[0.99] cursor-pointer"
              }`}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Launching Agent Pipeline...</span>
                </>
              ) : isInvalidInvertedRange ? (
                <span>
                  Fix Chapter Order ({chapterRangeStart} &gt; {chapterRangeEnd})
                </span>
              ) : (
                <>
                  <Zap
                    className={`w-4 h-4 ${
                      url.trim()
                        ? "text-white fill-white"
                        : "text-[#8B93A1]"
                    }`}
                  />
                  <span>Launch Autonomous Agent</span>
                </>
              )}
            </button>

            {!url.trim() && !isInvalidInvertedRange && (
              <p className="text-[11px] font-mono text-center text-[#78808E]">
                Paste a chapter URL in Step 1 to activate launch
              </p>
            )}
          </div>
        </div>

        {/* ── AUTONOMOUS PIPELINE STAGES ROADMAP (balances right column) ──── */}
        <div className="bg-[#181818]/90 border border-[#2A2A2A] rounded-2xl p-4 sm:p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-[#242424]">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#9CA3AF]">
              Autonomous Pipeline Stages
            </span>
            <span className="text-[10px] font-mono text-[#60A5FA] bg-[#3B82F6]/10 border border-[#3B82F6]/20 px-2 py-0.5 rounded-full">
              6 Steps
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {PIPELINE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="p-2.5 rounded-xl bg-[#121212] border border-[#242424] flex items-start gap-2.5"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#1A2233] border border-[#2A3954] flex items-center justify-center text-[#60A5FA] shrink-0 mt-0.5">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono font-bold text-[#60A5FA] leading-none">
                      {item.step}
                    </div>
                    <div className="text-xs font-semibold text-[#E5E5E5] truncate mt-0.5">
                      {item.title}
                    </div>
                    <div className="text-[10px] text-[#888] truncate">
                      {item.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentInputCard;
