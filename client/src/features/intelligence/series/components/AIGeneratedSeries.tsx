import React, { useState, useMemo } from "react";
import { useSeriesNavigation } from "../hooks/useSeriesNavigation";
import {
  Sparkles,
  BookOpen,
  Crown,
  Film,
  Loader2,
  Layers,
  Bookmark,
  LayoutGrid,
  Palette,
  Mic,
  WandSparkles,
  Sliders,
  X,
} from "lucide-react";
import {
  aiSeriesApi,
  CreateAISeriesPayload,
} from "@/features/intelligence/series/api/aiSeries";
import { NotificationType } from "@/features/platform/notifications";
import {
  FORMAT_DEFINITIONS,
  FORMAT_STYLES_MAP,
  GENRE_OPTIONS,
  PACING_OPTIONS,
  DIALOGUE_OPTIONS,
  PRESET_IDEAS,
  DEFAULT_SERIES_STATE,
  TOTAL_SESSIONS_OPTIONS,
  EPISODES_PER_SESSION_OPTIONS,
  PANELS_PER_CHAPTER_OPTIONS,
} from "../constants/seriesConfig";
import CyberSelect from "@/shared/ui/common/CyberSelect";

function readConfiguredModel(taskKey: string, fallback: string): string {
  try {
    const stored = localStorage.getItem("sonikoma_ai_routing_custom");
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed?.[taskKey]) return parsed[taskKey];
      if (Array.isArray(parsed)) {
        const match = parsed.find((x: any) => x.task === taskKey);
        if (match?.model || match?.primary_model) {
          return match.model || match.primary_model;
        }
      }
    }
  } catch {}
  return fallback;
}

export interface AIGeneratedSeriesProps {
  addNotification: (message: string, type: NotificationType) => void;
  onSeriesCreated?: (project: any) => void;
}

export const AIGeneratedSeries: React.FC<AIGeneratedSeriesProps> = ({
  addNotification,
  onSeriesCreated,
}) => {
  const { navigate } = useSeriesNavigation();

  // Core Series State
  const [formatType, setFormatType] = useState<"manhwa" | "comic_manga" | "anime">(
    DEFAULT_SERIES_STATE.formatType
  );
  const [title, setTitle] = useState(DEFAULT_SERIES_STATE.title);
  const [logline, setLogline] = useState(DEFAULT_SERIES_STATE.logline);
  const [genre, setGenre] = useState(DEFAULT_SERIES_STATE.genre);
  const [customGenre, setCustomGenre] = useState("");
  const [artStyle, setArtStyle] = useState(DEFAULT_SERIES_STATE.artStyle);

  const [storyboardModel] = useState<string>(() =>
    readConfiguredModel("storyboard_narrative", DEFAULT_SERIES_STATE.storyboardModel)
  );
  const [imageModel] = useState<string>(() =>
    readConfiguredModel("image_diffusion", DEFAULT_SERIES_STATE.imageModel)
  );
  const [voiceModel] = useState<string>(() =>
    readConfiguredModel("speech_synthesis", DEFAULT_SERIES_STATE.voiceDubbing)
  );

  // Series Structure & Scale State
  const [totalSessions, setTotalSessions] = useState<number>(
    DEFAULT_SERIES_STATE.totalSessions || 1
  );
  const [chaptersPerSession, setChaptersPerSession] = useState<number>(
    DEFAULT_SERIES_STATE.chaptersPerSession
  );
  const [panelsPerChapter, setPanelsPerChapter] = useState<number>(
    DEFAULT_SERIES_STATE.panelsPerChapter
  );

  // Default narrative settings
  const [pacing, setPacing] = useState<"action_fast" | "dynamic" | "cinematic">(
    DEFAULT_SERIES_STATE.pacing
  );
  const [dialogueDensity, setDialogueDensity] = useState<
    "action_punchy" | "balanced" | "lore_rich"
  >(DEFAULT_SERIES_STATE.dialogueDensity);

  // Processing state
  const [creating, setCreating] = useState(false);

  const currentFormatDef = useMemo(() => {
    return (
      FORMAT_DEFINITIONS.find((f) => f.id === formatType) || FORMAT_DEFINITIONS[0]
    );
  }, [formatType]);
  const currentArtStyles = FORMAT_STYLES_MAP[formatType];
  const resolvedArtStyleId = useMemo(() => {
    if (currentArtStyles.some((s) => s.id === artStyle)) return artStyle;
    return currentFormatDef.defaultStyle || currentArtStyles[0]?.id || "";
  }, [currentArtStyles, artStyle, currentFormatDef.defaultStyle]);
  const selectedArtStyle = currentArtStyles.find(
    (style) => style.id === resolvedArtStyleId
  );

  const storyStarters = useMemo(
    () => PRESET_IDEAS.filter((idea) => idea.format === formatType).slice(0, 3),
    [formatType]
  );
  const plannedEpisodes = totalSessions * chaptersPerSession;
  const plannedPanels = plannedEpisodes * panelsPerChapter;

  const handleFormatChange = (newFormat: "manhwa" | "comic_manga" | "anime") => {
    setFormatType(newFormat);
    const matchingDef = FORMAT_DEFINITIONS.find((f) => f.id === newFormat);
    if (matchingDef) {
      setArtStyle(matchingDef.defaultStyle);
    }
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      addNotification("Please enter a title for your AI Series.", "warning");
      return;
    }
    if (!logline.trim()) {
      addNotification("Please enter a story concept or logline.", "warning");
      return;
    }
    if (genre === "Custom..." && !customGenre.trim()) {
      addNotification("Please enter a custom genre.", "warning");
      return;
    }

    try {
      setCreating(true);
      const payload: CreateAISeriesPayload = {
        title: title.trim(),
        logline: logline.trim(),
        genre: genre === "Custom..." ? customGenre.trim() : genre,
        format_type: formatType,
        art_style: resolvedArtStyleId,
        image_model: imageModel,
        storyboard_model: storyboardModel,
        voice_model: voiceModel,
        total_sessions: totalSessions,
        chapters_per_session: chaptersPerSession,
        panels_per_chapter: panelsPerChapter,
        pacing: pacing,
        dialogue_density: dialogueDensity,
        generation_priority: "turbo_first_chapter",
      };

      const project = await aiSeriesApi.createSeries(payload);
      addNotification(
        `AI Series "${project.title}" created with Turbo Chapter 1!`,
        "success"
      );

      if (onSeriesCreated) {
        onSeriesCreated(project);
      }

      navigate(
        `/creative-suite/ai-series/${project.series_id}?format=${formatType}`
      );
    } catch (err: any) {
      console.error("Failed to construct AI series:", err);
      addNotification(err.message || "Failed to create AI Series.", "error");
    } finally {
      setCreating(false);
    }
  };

  const selectTriggerClass =
    "!bg-[#121212] hover:!bg-[#161616] !border-[#2F2F2F] !h-[44px] !text-xs";

  const activeGenreLabel =
    genre === "Custom..." ? customGenre.trim() || "Custom Genre" : genre;
  const activePacingShort =
    PACING_OPTIONS.find((p) => p.value === pacing)?.label.split("(")[0].trim() ||
    "Dynamic";
  const activeDialogueShort =
    DIALOGUE_OPTIONS.find((d) => d.value === dialogueDensity)
      ?.label.split("(")[0]
      .trim() || "Balanced";

  const isReadyToLaunch =
    Boolean(title.trim()) &&
    Boolean(logline.trim()) &&
    (genre !== "Custom..." || Boolean(customGenre.trim()));

  return (
    <div className="flex-1 w-full flex flex-col animate-fade-in text-left text-[#E5E5E5]">
      <div className="flex-1 rounded-[24px] sm:rounded-[28px] border border-[#2F2F2F] bg-gradient-to-b from-[#181818] via-[#141414] to-[#0E0E0E] p-4 sm:p-6 lg:p-7 shadow-2xl space-y-6 relative text-left">
        {/* ── TOP STUDIO HERO HEADER ───────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#2F2F2F] pb-4">
          <div className="space-y-1.5 max-w-2xl text-left">
            <h1 className="text-2xl sm:text-3xl font-black text-[#E5E5E5] tracking-tight leading-tight flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#1C1C1C] border border-[#2F2F2F] flex items-center justify-center text-[#3B82F6] shrink-0">
                <Crown className="w-5 h-5" />
              </span>
              <span>
                AI Series{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#3B82F6] to-[#60A5FA]">
                  Constructor
                </span>
              </span>
            </h1>
            <p className="text-[#9CA3AF] text-xs sm:text-sm font-sans leading-relaxed">
              Architect original multi-episode manhwa, comic, and anime series with AI scripting, diffusion art panels, and neural voice dubbing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center shrink-0">
            <div className="px-3.5 py-1.5 rounded-full bg-[#141414] border border-[#2F2F2F] text-[#D1D5DB] text-xs font-mono flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
              <span>
                {currentFormatDef.formatLabel} &bull; {currentFormatDef.aspectTag} &bull;{" "}
                {plannedPanels.toLocaleString()} Panels
              </span>
            </div>
          </div>
        </div>

        {/* ── 12-COLUMN STUDIO GRID ────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ────────────────────────────────────────────────────────────────
              LEFT COLUMN: Series Configuration Cards (1 to 3)
              ──────────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-5">
            {/* ── CARD 1: STORY CONCEPT & QUICK STARTERS ─────────────────── */}
            <section className="bg-[#181818]/90 border border-[#2A2A2A] rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#242424]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[#3B82F6] shrink-0">
                    <Film className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#E5E5E5] tracking-tight">
                      1. Series Identity &amp; Story Concept
                    </h2>
                    <p className="text-[11px] text-[#9CA3AF]">
                      Name your series and describe the premise, or pick a quick story starter
                    </p>
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[11px] font-mono text-[#60A5FA] shrink-0">
                  Chapter 1 Turbo
                </span>
              </div>

              {/* Series Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-[#3B82F6]" />
                    Series Title
                  </span>
                  <span className="text-[10px] font-mono text-[#6B7280]">
                    {title.length}/60
                  </span>
                </label>
                <div className="h-[44px] px-3.5 bg-[#121212] border border-[#2F2F2F] rounded-xl focus-within:border-[#3B82F6] focus-within:ring-1 focus-within:ring-[#3B82F6]/30 transition-all flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={60}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Solo Sovereign of the Void"
                    className="seamless-input flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-[#E5E5E5] placeholder-[#6B7280] outline-none font-sans"
                  />
                  {title && (
                    <button
                      type="button"
                      onClick={() => setTitle("")}
                      className="p-1 rounded text-[#6B7280] hover:text-[#E5E5E5] transition-colors cursor-pointer"
                      title="Clear title"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Story Concept & Synopsis */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#3B82F6]" />
                    Story Concept &amp; Synopsis
                  </span>
                  <span className="text-[10px] font-mono text-[#6B7280]">
                    {logline.length} chars
                  </span>
                </label>
                <div className="p-3 bg-[#121212] border border-[#2F2F2F] rounded-xl focus-within:border-[#3B82F6] focus-within:ring-1 focus-within:ring-[#3B82F6]/30 transition-all">
                  <textarea
                    rows={3}
                    value={logline}
                    onChange={(e) => setLogline(e.target.value)}
                    placeholder="Describe the protagonist's drive, world rules, supernatural system, inciting incident, and nemesis..."
                    className="seamless-textarea w-full bg-transparent text-xs sm:text-sm text-[#E5E5E5] placeholder-[#6B7280] outline-none font-sans resize-none leading-relaxed"
                  />
                </div>
              </div>

              {/* Quick Story Starters */}
              <div className="space-y-2 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#9CA3AF]">
                    <WandSparkles className="h-3.5 w-3.5 text-[#3B82F6]" />
                    <span>Quick Story Starters</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#6B7280]">
                    Click to autofill premise &amp; style
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {storyStarters.map((idea) => {
                    const isSelected = title === idea.title && logline === idea.concept;
                    return (
                      <button
                        key={idea.title}
                        type="button"
                        onClick={() => {
                          setTitle(idea.title);
                          setLogline(idea.concept);
                          setGenre(idea.genre);
                          setCustomGenre("");
                          setArtStyle(idea.style);
                          if (
                            idea.pacing === "action_fast" ||
                            idea.pacing === "dynamic" ||
                            idea.pacing === "cinematic"
                          ) {
                            setPacing(idea.pacing);
                          }
                          if (
                            idea.dialogueDensity === "action_punchy" ||
                            idea.dialogueDensity === "balanced" ||
                            idea.dialogueDensity === "lore_rich"
                          ) {
                            setDialogueDensity(idea.dialogueDensity);
                          }
                        }}
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? "border-[#3B82F6] bg-[#3B82F6]/10 ring-1 ring-[#3B82F6]/30"
                            : "border-[#282828] bg-[#121212] hover:border-[#3A3A3A] hover:bg-[#161616]"
                        }`}
                        aria-pressed={isSelected}
                      >
                        <div>
                          <span className="block text-xs font-bold text-[#E5E5E5] truncate">
                            {idea.title}
                          </span>
                          <span className="mt-0.5 block text-[10px] font-mono text-[#60A5FA] truncate">
                            {idea.genre}
                          </span>
                        </div>
                        <span className="mt-1.5 block text-[11px] leading-relaxed text-[#9CA3AF] line-clamp-2">
                          {idea.concept}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* ── CARD 2: FORMAT, SCALE & STORY DIRECTION ────────────────── */}
            <section className="bg-[#181818]/90 border border-[#2A2A2A] rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#242424]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-xl bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[#60A5FA] shrink-0">
                    <Sliders className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#E5E5E5] tracking-tight">
                      2. Format, Scale &amp; Story Direction
                    </h2>
                    <p className="text-[11px] text-[#9CA3AF]">
                      Set production medium, episode structure, visual art style, and narrative pacing
                    </p>
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[11px] font-mono text-[#93C5FD] shrink-0">
                  {plannedEpisodes.toLocaleString()} Episodes
                </span>
              </div>

              {/* 4-Column Format & Scale Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>Format</span>
                  </label>
                  <CyberSelect
                    value={formatType}
                    onChange={(val) => handleFormatChange(val as any)}
                    options={FORMAT_DEFINITIONS.map((f) => ({
                      value: f.id,
                      label: f.label,
                    }))}
                    variant="blue"
                    size="lg"
                    triggerFont="sans"
                    triggerClassName={selectTriggerClass}
                    ariaLabel="Select series format"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>Seasons</span>
                  </label>
                  <CyberSelect
                    value={String(totalSessions)}
                    onChange={(val) => setTotalSessions(Number(val))}
                    options={TOTAL_SESSIONS_OPTIONS.map((opt) => ({
                      value: String(opt.value),
                      label: opt.label,
                    }))}
                    variant="blue"
                    size="lg"
                    triggerFont="sans"
                    triggerClassName={selectTriggerClass}
                    ariaLabel="Select number of seasons"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>Episodes</span>
                  </label>
                  <CyberSelect
                    value={String(chaptersPerSession)}
                    onChange={(val) => setChaptersPerSession(Number(val))}
                    options={EPISODES_PER_SESSION_OPTIONS.map((opt) => ({
                      value: String(opt.value),
                      label: opt.label,
                    }))}
                    variant="blue"
                    size="lg"
                    triggerFont="sans"
                    triggerClassName={selectTriggerClass}
                    ariaLabel="Select episodes per season"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center gap-1.5">
                    <LayoutGrid className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>Panels</span>
                  </label>
                  <CyberSelect
                    value={String(panelsPerChapter)}
                    onChange={(val) => setPanelsPerChapter(Number(val))}
                    options={PANELS_PER_CHAPTER_OPTIONS.map((opt) => ({
                      value: String(opt.value),
                      label: opt.label,
                    }))}
                    variant="blue"
                    size="lg"
                    triggerFont="sans"
                    triggerClassName={selectTriggerClass}
                    ariaLabel="Select panels per episode"
                  />
                </div>
              </div>

              {/* 2x2 Story Direction Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                    <span>Genre</span>
                    <span className="text-[10px] text-[#60A5FA] font-mono">
                      World Archetype
                    </span>
                  </label>
                  <CyberSelect
                    value={genre}
                    onChange={setGenre}
                    options={GENRE_OPTIONS.map((option) => ({
                      value: option,
                      label: option,
                    }))}
                    variant="blue"
                    size="lg"
                    triggerFont="sans"
                    triggerClassName={selectTriggerClass}
                    ariaLabel="Select genre"
                  />
                  {genre === "Custom..." && (
                    <div className="h-[40px] px-3 bg-[#121212] border border-[#2F2F2F] rounded-xl focus-within:border-[#3B82F6] flex items-center">
                      <input
                        type="text"
                        maxLength={60}
                        value={customGenre}
                        onChange={(event) => setCustomGenre(event.target.value)}
                        placeholder="Enter your custom genre..."
                        aria-label="Custom genre"
                        className="seamless-input w-full bg-transparent text-xs text-[#E5E5E5] placeholder-[#6B7280] outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                    <span>Visual Art Style</span>
                    <span className="text-[10px] text-[#60A5FA] font-mono">
                      {selectedArtStyle?.badge.split("•")[0].trim() || "Signature"}
                    </span>
                  </label>
                  <CyberSelect
                    value={resolvedArtStyleId}
                    onChange={setArtStyle}
                    options={currentArtStyles.map((s) => ({
                      value: s.id,
                      label: s.name,
                      description: s.desc,
                    }))}
                    variant="blue"
                    size="lg"
                    triggerFont="sans"
                    triggerClassName={selectTriggerClass}
                    ariaLabel="Select visual art style"
                  />
                  {selectedArtStyle && (
                    <p className="text-[11px] leading-snug text-[#6B7280] line-clamp-1">
                      {selectedArtStyle.desc}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                    <span>Story Pacing</span>
                    <span className="text-[10px] text-[#60A5FA] font-mono">
                      Scene Tempo
                    </span>
                  </label>
                  <CyberSelect
                    value={pacing}
                    onChange={(value) =>
                      setPacing(value as "action_fast" | "dynamic" | "cinematic")
                    }
                    options={PACING_OPTIONS.map((option) => ({
                      value: option.value,
                      label: option.label,
                    }))}
                    variant="blue"
                    size="lg"
                    triggerFont="sans"
                    triggerClassName={selectTriggerClass}
                    ariaLabel="Select story pacing"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                    <span>Dialogue Style</span>
                    <span className="text-[10px] text-[#60A5FA] font-mono">
                      Script Voice
                    </span>
                  </label>
                  <CyberSelect
                    value={dialogueDensity}
                    onChange={(value) =>
                      setDialogueDensity(
                        value as "action_punchy" | "balanced" | "lore_rich"
                      )
                    }
                    options={DIALOGUE_OPTIONS.map((option) => ({
                      value: option.value,
                      label: option.label,
                    }))}
                    variant="blue"
                    size="lg"
                    triggerFont="sans"
                    triggerClassName={selectTriggerClass}
                    ariaLabel="Select dialogue style"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* ────────────────────────────────────────────────────────────────
              RIGHT COLUMN: Sticky Series Blueprint & Launch Action
              ──────────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-6 space-y-4">
            <div className="bg-[#181818]/95 border border-[#2F2F2F] rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
              {/* Blueprint Header */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#242424]">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-blue-500/10 text-[#3B82F6] border border-blue-500/20">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#E5E5E5]">
                    Series Blueprint
                  </span>
                </div>

                {isReadyToLaunch ? (
                  <span className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Ready to Launch
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-[10px] font-mono font-medium text-[#9CA3AF] bg-[#121212] border border-[#2C2C2C] px-2.5 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400/70" />
                    Needs Title &amp; Concept
                  </span>
                )}
              </div>

              {/* Blueprint Summary Checklist */}
              <div className="space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between gap-3 py-1 border-b border-[#222]">
                  <span className="text-[#888] shrink-0">Series Title</span>
                  <span className="text-[#E5E5E5] font-bold truncate max-w-[230px]">
                    {title.trim() || "Untitled Series"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-1 border-b border-[#222]">
                  <span className="text-[#888] shrink-0">Medium</span>
                  <span className="text-[#E5E5E5] font-semibold">
                    {currentFormatDef.formatLabel} ({currentFormatDef.aspectTag})
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-1 border-b border-[#222]">
                  <span className="text-[#888] shrink-0">Production Scale</span>
                  <span className="text-[#E5E5E5] font-semibold">
                    {totalSessions}S &bull; {plannedEpisodes} Ep &bull; {plannedPanels} Panels
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-1 border-b border-[#222]">
                  <span className="text-[#888] shrink-0">Genre</span>
                  <span className="text-[#E5E5E5] font-semibold truncate max-w-[190px]">
                    {activeGenreLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-1 border-b border-[#222]">
                  <span className="text-[#888] shrink-0">Art Style</span>
                  <span className="text-[#60A5FA] font-semibold truncate max-w-[190px]">
                    {selectedArtStyle?.name.split("(")[0].trim() || "Default"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-1">
                  <span className="text-[#888] shrink-0">Direction</span>
                  <span className="text-[#E5E5E5] font-semibold">
                    {activePacingShort} &bull; {activeDialogueShort}
                  </span>
                </div>
              </div>

              {/* Action Launch Button */}
              <div className="pt-1 space-y-2">
                <button
                  type="button"
                  onClick={handleCreate}
                  disabled={creating}
                  className={`w-full py-3.5 px-5 rounded-xl font-black text-xs sm:text-sm uppercase tracking-wider font-mono flex items-center justify-center gap-2.5 transition-all border relative overflow-hidden group ${
                    creating
                      ? "bg-[#2563EB] border-[#60A5FA]/40 text-white cursor-wait opacity-85"
                      : isReadyToLaunch
                      ? "bg-gradient-to-r from-[#3B82F6] via-[#2563EB] to-[#1D4ED8] hover:from-[#2563EB] hover:to-[#1E40AF] text-white border-[#60A5FA]/40 shadow-lg shadow-blue-600/20 active:scale-[0.99] cursor-pointer"
                      : "bg-[#22242A] hover:bg-[#272A31] border-[#323640] text-[#9CA3AF] hover:text-[#E5E5E5] cursor-pointer"
                  }`}
                  aria-label="Generate Series & Launch Studio"
                >
                  {creating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-white" />
                      <span>Synthesizing Chapter 1…</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>
                        Generate {currentFormatDef.formatLabel} &amp; Launch Studio
                      </span>
                    </>
                  )}
                </button>

                {!isReadyToLaunch && (
                  <p className="text-[11px] font-mono text-center text-[#78808E]">
                    Enter a title &amp; synopsis or pick a Quick Story Starter
                  </p>
                )}
              </div>
            </div>

            {/* Production Pipeline Summary (balances right column) */}
            <div className="bg-[#181818]/90 border border-[#2A2A2A] rounded-2xl p-4 sm:p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#242424]">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#9CA3AF]">
                  Turbo Chapter 1 Pipeline
                </span>
                <span className="text-[10px] font-mono text-[#60A5FA] bg-[#3B82F6]/10 border border-[#3B82F6]/20 px-2 py-0.5 rounded-full">
                  4 Stages
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { step: "01", title: "Series Bible", desc: "Characters & world DNA", icon: BookOpen },
                  { step: "02", title: "Panel Script", desc: "Beats & dialogue cues", icon: Film },
                  { step: "03", title: "Art Synthesis", desc: "Diffusion key frames", icon: Palette },
                  { step: "04", title: "Voice Dubbing", desc: "Neural cast audio", icon: Mic },
                ].map((stage) => {
                  const Icon = stage.icon;
                  return (
                    <div
                      key={stage.step}
                      className="p-2.5 rounded-xl bg-[#121212] border border-[#242424] flex items-start gap-2.5"
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#1A2233] border border-[#2A3954] flex items-center justify-center text-[#60A5FA] shrink-0 mt-0.5">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono font-bold text-[#60A5FA] leading-none">
                          {stage.step}
                        </div>
                        <div className="text-xs font-semibold text-[#E5E5E5] truncate mt-0.5">
                          {stage.title}
                        </div>
                        <div className="text-[10px] text-[#888] truncate">
                          {stage.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIGeneratedSeries;
