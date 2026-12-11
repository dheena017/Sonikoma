import React, { useMemo } from "react";
import {
  Sparkles,
  Wand2,
  Film,
  Maximize2,
  Type,
  Layers,
  Tag,
  Image as ImageIcon,
  X,
} from "lucide-react";
import CyberSelect from "@/shared/ui/common/CyberSelect";
import { ThumbnailCount } from "../types";

interface ThumbnailPromptCardProps {
  prompt: string;
  setPrompt: (p: string) => void;
  seriesTitle: string;
  setSeriesTitle: (s: string) => void;
  genre: string;
  setGenre: (g: string) => void;
  style?: string;
  setStyle?: (s: string) => void;
  aspectRatio?: string;
  setAspectRatio?: (r: string) => void;
  count?: ThumbnailCount;
  setCount?: (c: ThumbnailCount) => void;
  hookOverride?: string;
  setHookOverride?: (h: string) => void;
  activePanelsCount?: number;
  onGenerate: () => void;
  isGenerating: boolean;
}

interface StyleOption {
  id: string;
  label: string;
  icon: string;
  desc: string;
  category:
    | "Featured"
    | "Digital & Modern"
    | "Illustration & Comic"
    | "Traditional"
    | "Fine Art";
}

interface AspectRatioOption {
  id: string;
  label: string;
  dimensions: string;
  desc: string;
  icon: string;
  category: string;
}

const ASPECT_RATIO_OPTIONS: AspectRatioOption[] = [
  {
    id: "16:9",
    label: "16:9 Landscape (YouTube Standard)",
    dimensions: "1280 × 720",
    desc: "1280×720 • Standard Video Thumbnails",
    icon: "📺",
    category: "Standard",
  },
  {
    id: "9:16",
    label: "9:16 Vertical (Shorts & Reels)",
    dimensions: "720 × 1280",
    desc: "720×1280 • YouTube Shorts, TikTok & Stories",
    icon: "📱",
    category: "Mobile",
  },
  {
    id: "1:1",
    label: "1:1 Square (Community & Feed)",
    dimensions: "1024 × 1024",
    desc: "1024×1024 • Instagram & Community Posts",
    icon: "⏹️",
    category: "Social",
  },
  {
    id: "4:5",
    label: "4:5 Portrait (Feed & Covers)",
    dimensions: "864 × 1080",
    desc: "864×1080 • Social Feed & Comic Covers",
    icon: "🖼️",
    category: "Social",
  },
  {
    id: "4:3",
    label: "4:3 Classic (Standard)",
    dimensions: "1024 × 768",
    desc: "1024×768 • Classic Retro Displays",
    icon: "🖥️",
    category: "Standard",
  },
  {
    id: "21:9",
    label: "21:9 Ultrawide (Cinematic Banner)",
    dimensions: "1680 × 720",
    desc: "1680×720 • Panoramic Channel Headers",
    icon: "🎬",
    category: "Cinematic",
  },
];

const GENRE_OPTIONS = [
  { value: "Action Fantasy", label: "Action Fantasy" },
  { value: "Dark Manhwa", label: "Dark Manhwa / Solo Leveling" },
  { value: "Shonen Battle", label: "Shonen Battle" },
  { value: "Cyberpunk / Sci-Fi", label: "Cyberpunk / Sci-Fi" },
  { value: "Horror / Thriller", label: "Horror / Thriller" },
  { value: "Romance / Drama", label: "Romance / Drama" },
  { value: "Murim / Martial Arts", label: "Murim / Martial Arts" },
];

const STYLE_OPTIONS: StyleOption[] = [
  // ── Featured & Manga Styles ───────────────────────────────────────────────
  {
    id: "anime_manhwa",
    label: "Anime / Webtoon Action",
    icon: "🎨",
    desc: "Vibrant anime manhwa, sharp lineart, glowing highlights",
    category: "Featured",
  },
  {
    id: "dark_monarch",
    label: "Dark Monarch Aura",
    icon: "🌑",
    desc: "Obsidian shadows, purple/blue arcane flames, high contrast",
    category: "Featured",
  },
  {
    id: "shonen_battle",
    label: "Epic Shonen Climax",
    icon: "🔥",
    desc: "Golden aura, dynamic battle debris, explosive power",
    category: "Featured",
  },
  {
    id: "cyber_neon",
    label: "Cyber Neon Awakening",
    icon: "⚡",
    desc: "Cyan & magenta neon glow, futuristic energy runes",
    category: "Featured",
  },

  // ── 1. Digital & Modern Graphic Styles ───────────────────────────────────
  {
    id: "vector_art",
    label: "Vector Art",
    icon: "📐",
    desc: "Clean flat shapes, smooth curves, bold outlines, modern iconography",
    category: "Digital & Modern",
  },
  {
    id: "pixel_art",
    label: "Pixel Art",
    icon: "👾",
    desc: "Nostalgic grid-based 8-bit/16-bit retro arcade game aesthetics",
    category: "Digital & Modern",
  },
  {
    id: "3d_digital_sculpt",
    label: "3D Digital / Sculpt",
    icon: "🧊",
    desc: "Volumetric depth via Blender/ZBrush, photorealistic or stylized depth",
    category: "Digital & Modern",
  },
  {
    id: "vaporwave_synthwave",
    label: "Vaporwave / Synthwave",
    icon: "🌆",
    desc: "Neon purples & cyans, chrome textures, grid lines, VHS glitch",
    category: "Digital & Modern",
  },
  {
    id: "low_poly",
    label: "Low Poly",
    icon: "💎",
    desc: "Abstract geometry from polygonal shapes, faceted 3D appearance",
    category: "Digital & Modern",
  },
  {
    id: "flat_illustration",
    label: "Flat Illustration",
    icon: "🟦",
    desc: "Minimalist flat color blocks, bold geometric shapes, no gradients",
    category: "Digital & Modern",
  },

  // ── 2. Illustration & Sequential Art Styles ──────────────────────────────
  {
    id: "anime_manga",
    label: "Anime / Manga",
    icon: "🎌",
    desc: "Character-focused Japanese style, expressive eyes, dynamic line art",
    category: "Illustration & Comic",
  },
  {
    id: "manhwa_webtoon",
    label: "Manhwa / Korean Webtoon",
    icon: "📱",
    desc: "Vibrant airbrushed coloring, dramatic lighting, vertical scroll",
    category: "Illustration & Comic",
  },
  {
    id: "western_comic_pop",
    label: "Western Comic / Pop Art",
    icon: "💥",
    desc: "High-contrast inks, dramatic hatching, primary colors, Ben-Day dots",
    category: "Illustration & Comic",
  },
  {
    id: "caricature",
    label: "Caricature",
    icon: "🎭",
    desc: "Satirical exaggeration of features with subject recognizability",
    category: "Illustration & Comic",
  },
  {
    id: "chibi_super_deformed",
    label: "Chibi / Super Deformed",
    icon: "🐥",
    desc: "Cute Japanese aesthetic, oversized heads, huge eyes, tiny bodies",
    category: "Illustration & Comic",
  },

  // ── 3. Traditional Drawing & Inking Styles ─────────────────────────────────
  {
    id: "line_art_contour",
    label: "Line Art / Contour",
    icon: "✒️",
    desc: "Pure edges and forms through varied line weights, omitting tone",
    category: "Traditional",
  },
  {
    id: "hatching_cross_hatching",
    label: "Hatching & Cross-Hatching",
    icon: "🥢",
    desc: "Closely spaced parallel or intersecting lines building depth",
    category: "Traditional",
  },
  {
    id: "stippling_pointillism",
    label: "Stippling / Pointillism",
    icon: "🔘",
    desc: "Shading and texture built entirely through dots with tonal density",
    category: "Traditional",
  },
  {
    id: "charcoal_graphite",
    label: "Charcoal & Graphite",
    icon: "✏️",
    desc: "High-contrast textured monochrome, expressive sketches to blended studies",
    category: "Traditional",
  },
  {
    id: "photorealism",
    label: "Photorealism",
    icon: "📸",
    desc: "Meticulous photographic fidelity, reflections, micro-textures, and detail",
    category: "Traditional",
  },

  // ── 4. Fine Art & Painting Movements ─────────────────────────────────────
  {
    id: "impressionism",
    label: "Impressionism",
    icon: "🖌️",
    desc: "Short visible brushstrokes capturing fleeting light and atmosphere",
    category: "Fine Art",
  },
  {
    id: "surrealism",
    label: "Surrealism",
    icon: "👁️",
    desc: "Dreamlike illogical scenes combining bizarre elements with realism",
    category: "Fine Art",
  },
  {
    id: "cubism",
    label: "Cubism",
    icon: "🔳",
    desc: "Fragmented subjects into geometric planes viewed from multiple angles",
    category: "Fine Art",
  },
  {
    id: "art_nouveau",
    label: "Art Nouveau",
    icon: "🌿",
    desc: "Flowing organic lines, asymmetrical curves, elegant botanical motifs",
    category: "Fine Art",
  },
  {
    id: "abstract_expressionism",
    label: "Abstract Expressionism",
    icon: "🌀",
    desc: "Non-representational gestural strokes and emotive color fields",
    category: "Fine Art",
  },
  {
    id: "watercolor_wash",
    label: "Watercolor / Wash",
    icon: "🎨",
    desc: "Fluid translucent pigments, soft bleeds, granulation, paper blooms",
    category: "Fine Art",
  },
];

const PROMPT_PRESETS = [
  {
    label: "Hero Awakening",
    text: "Epic protagonist awakening, glowing blue eyes, dark shattered dungeon backdrop, dramatic rim lighting, intense energy particles",
  },
  {
    label: "Boss Showdown",
    text: "Split-screen confrontation between solo warrior and colossal shadow boss, blazing gold and crimson clash sparks, low-angle shot",
  },
  {
    label: "Monarch Aura",
    text: "Hooded shadow sovereign rising from violet flames, glowing purple runes, stormy obsidian sky, cinematic anime key visual",
  },
  {
    label: "Cliffhanger Shock",
    text: "Close-up shocked hero expression, cracked golden sword, dramatic volumetric light rays, high-contrast thriller atmosphere",
  },
];

const VARIANT_OPTIONS: { value: ThumbnailCount; label: string }[] = [
  { value: 1, label: "1 Master" },
  { value: 3, label: "3 Variants" },
  { value: 6, label: "6 Pack" },
];

const PREVIEW_BOX_SIZE: Record<string, string> = {
  "16:9": "w-52 aspect-video",
  "9:16": "h-32 aspect-[9/16]",
  "1:1": "h-32 aspect-square",
  "4:5": "h-32 aspect-[4/5]",
  "4:3": "h-32 aspect-[4/3]",
  "21:9": "w-56 aspect-[21/9]",
};

export const ThumbnailPromptCard: React.FC<ThumbnailPromptCardProps> = ({
  prompt = "",
  setPrompt = () => {},
  seriesTitle = "",
  setSeriesTitle = () => {},
  genre = "Action Fantasy",
  setGenre = () => {},
  style = "anime_manhwa",
  setStyle = () => {},
  aspectRatio = "16:9",
  setAspectRatio = () => {},
  count = 1,
  setCount = () => {},
  hookOverride = "",
  setHookOverride = () => {},
  activePanelsCount = 0,
  onGenerate = () => {},
  isGenerating = false,
}) => {
  const styleSelectOptions = useMemo(() => {
    return STYLE_OPTIONS.map((opt) => ({
      value: opt.id,
      label: opt.label,
      description: opt.desc,
      group: opt.category,
      icon: <span className="text-sm shrink-0">{opt.icon}</span>,
      badge: opt.category,
    }));
  }, []);

  const aspectRatioSelectOptions = useMemo(() => {
    return ASPECT_RATIO_OPTIONS.map((opt) => ({
      value: opt.id,
      label: opt.label,
      description: opt.desc,
      group: opt.category,
      icon: <span className="text-sm shrink-0">{opt.icon}</span>,
      badge: opt.id,
    }));
  }, []);

  const activeStyleMeta =
    STYLE_OPTIONS.find((o) => o.id === style) || STYLE_OPTIONS[0];
  const activeRatioMeta =
    ASPECT_RATIO_OPTIONS.find((o) => o.id === aspectRatio) ||
    ASPECT_RATIO_OPTIONS[0];

  const selectTriggerClass =
    "!bg-[#121212] hover:!bg-[#161616] !border-[#2F2F2F] !h-[44px] !text-xs";

  const previewHookText =
    hookOverride.trim() || seriesTitle.trim().toUpperCase() || "EPIC CLIMAX";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-left">
      {/* ──────────────────────────────────────────────────────────────────────────
          LEFT COLUMN: Composition Controls & Prompt Studio
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-5">
        {/* ── CARD 1: SUBJECT, STYLE & FORMAT ──────────────────────────────── */}
        <section className="bg-[#181818]/90 border border-[#2A2A2A] rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#242424]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[#3B82F6] shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#E5E5E5] tracking-tight">
                  1. Subject, Art Style &amp; Frame Format
                </h2>
                <p className="text-[11px] text-[#9CA3AF]">
                  Configure series title, genre mood, visual style preset, and output dimensions
                </p>
              </div>
            </div>

            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[11px] font-mono text-[#60A5FA] shrink-0">
              {STYLE_OPTIONS.length} Art Styles
            </span>
          </div>

          {/* 2x2 Grid of Uniform 44px Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 1. Series / Chapter Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Series / Chapter Title
                </span>
                <span className="text-[10px] text-[#6B7280] font-mono">Optional</span>
              </label>
              <div className="h-[44px] px-3.5 bg-[#121212] border border-[#2F2F2F] rounded-xl focus-within:border-[#3B82F6] focus-within:ring-1 focus-within:ring-[#3B82F6]/30 transition-all flex items-center gap-2">
                <input
                  type="text"
                  value={seriesTitle}
                  onChange={(e) => setSeriesTitle(e.target.value)}
                  placeholder="Enter series or episode title..."
                  className="seamless-input flex-1 min-w-0 bg-transparent text-xs text-[#E5E5E5] placeholder-[#6B7280] outline-none font-sans"
                  disabled={isGenerating}
                />
                {seriesTitle && (
                  <button
                    type="button"
                    onClick={() => setSeriesTitle("")}
                    className="p-1 rounded text-[#6B7280] hover:text-[#E5E5E5] transition-colors cursor-pointer"
                    title="Clear title"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* 2. Story Genre */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Story Genre
                </span>
                <span className="text-[10px] text-[#60A5FA] font-mono">
                  Mood &amp; Lighting
                </span>
              </label>
              <CyberSelect
                value={genre}
                onChange={setGenre}
                options={GENRE_OPTIONS}
                variant="blue"
                size="lg"
                triggerFont="sans"
                hideTriggerBadge
                searchable={false}
                triggerClassName={selectTriggerClass}
                placeholder="Select genre..."
                ariaLabel="Select story genre"
              />
            </div>

            {/* 3. Visual Art Style */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Visual Art Style
                </span>
                <span className="text-[10px] text-[#60A5FA] font-mono">
                  {activeStyleMeta.category}
                </span>
              </label>
              <CyberSelect
                value={style}
                onChange={(newVal) => setStyle?.(newVal)}
                options={styleSelectOptions}
                variant="blue"
                size="lg"
                triggerFont="sans"
                hideTriggerBadge
                searchable={true}
                triggerClassName={selectTriggerClass}
                placeholder="Select Visual Art Style..."
                ariaLabel="Select visual art style"
              />
            </div>

            {/* 4. Aspect Ratio */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Aspect Ratio
                </span>
                <span className="text-[10px] text-[#60A5FA] font-mono">
                  {activeRatioMeta.dimensions}
                </span>
              </label>
              <CyberSelect
                value={aspectRatio}
                onChange={(newVal) => setAspectRatio?.(newVal)}
                options={aspectRatioSelectOptions}
                variant="blue"
                size="lg"
                triggerFont="sans"
                hideTriggerBadge
                searchable={false}
                triggerClassName={selectTriggerClass}
                placeholder="Select Aspect Ratio..."
                ariaLabel="Select aspect ratio"
              />
            </div>

            {/* 5. Hook Sticker Text Override */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Hook Text Sticker
                </span>
                <span className="text-[10px] text-[#6B7280] font-mono">Optional</span>
              </label>
              <div className="h-[44px] px-3.5 bg-[#121212] border border-[#2F2F2F] rounded-xl focus-within:border-[#3B82F6] focus-within:ring-1 focus-within:ring-[#3B82F6]/30 transition-all flex items-center gap-2">
                <input
                  type="text"
                  value={hookOverride}
                  onChange={(e) => setHookOverride(e.target.value)}
                  maxLength={40}
                  placeholder="e.g. HE UNLOCKED S-RANK?!"
                  className="seamless-input flex-1 min-w-0 bg-transparent text-xs text-[#E5E5E5] placeholder-[#6B7280] outline-none font-sans"
                  disabled={isGenerating}
                />
                {hookOverride && (
                  <button
                    type="button"
                    onClick={() => setHookOverride("")}
                    className="p-1 rounded text-[#6B7280] hover:text-[#E5E5E5] transition-colors cursor-pointer"
                    title="Clear hook text"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* 6. Output Variants Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-bold text-[#9CA3AF] flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Output Package
                </span>
                <span className="text-[10px] text-[#60A5FA] font-mono">
                  {count === 1 ? "Single Master" : `${count} Concepts`}
                </span>
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 h-[44px] bg-[#121212] border border-[#2F2F2F] rounded-xl">
                {VARIANT_OPTIONS.map((opt) => {
                  const active = count === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCount(opt.value)}
                      disabled={isGenerating}
                      className={`h-full rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                        active
                          ? "bg-[#3B82F6] text-white shadow-sm"
                          : "text-[#9CA3AF] hover:text-[#E5E5E5] hover:bg-[#1A1A1A]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ── CARD 2: AI PROMPT & VISUAL DIRECTION ──────────────────────────── */}
        <section className="bg-[#181818]/90 border border-[#2A2A2A] rounded-2xl p-4 sm:p-5 shadow-xl space-y-3.5">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#242424]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-[#3B82F6]/10 border border-[#3B82F6]/20 text-[#60A5FA] shrink-0">
                <Wand2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#E5E5E5] tracking-tight">
                  2. AI Prompt &amp; Visual Direction
                </h2>
                <p className="text-[11px] text-[#9CA3AF]">
                  Describe the key scene, character pose, lighting, or click a quick preset below
                </p>
              </div>
            </div>

            {prompt && (
              <button
                type="button"
                onClick={() => setPrompt("")}
                className="px-2.5 py-1 rounded-lg bg-[#121212] hover:bg-[#1E1E1E] border border-[#2F2F2F] text-[11px] font-mono text-[#9CA3AF] hover:text-white transition-colors cursor-pointer shrink-0"
              >
                Clear Prompt
              </button>
            )}
          </div>

          <div className="p-3 bg-[#121212] border border-[#2F2F2F] rounded-xl focus-within:border-[#3B82F6] focus-within:ring-1 focus-within:ring-[#3B82F6]/30 transition-all">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your desired thumbnail composition: e.g. Epic hero awakening, blazing golden aura, dynamic battle debris, commanding low-angle pose, stormy electric sky..."
              disabled={isGenerating}
              className="seamless-textarea w-full bg-transparent text-xs sm:text-sm text-[#E5E5E5] placeholder-[#6B7280] outline-none font-sans resize-none leading-relaxed"
            />
          </div>

          {/* Quick Composition Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B7280] mr-1">
              Presets:
            </span>
            {PROMPT_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setPrompt(preset.text)}
                disabled={isGenerating}
                className="px-2.5 py-1 rounded-lg bg-[#121212] hover:bg-[#1D273B] border border-[#2A2A2A] hover:border-[#3B82F6]/40 text-[11px] font-mono text-[#9CA3AF] hover:text-[#93C5FD] transition-all cursor-pointer"
              >
                + {preset.label}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* ──────────────────────────────────────────────────────────────────────────
          RIGHT COLUMN: Live Frame Blueprint & Generate Action
          ────────────────────────────────────────────────────────────────────────── */}
      <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-6 space-y-4">
        <div className="bg-[#181818]/95 border border-[#2F2F2F] rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#242424]">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-[#3B82F6] border border-blue-500/20">
                <ImageIcon className="w-4 h-4" />
              </div>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#E5E5E5]">
                Frame Blueprint
              </span>
            </div>

            <span
              className={`flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                isGenerating
                  ? "text-[#60A5FA] bg-[#3B82F6]/10 border-[#3B82F6]/30"
                  : "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isGenerating ? "bg-[#3B82F6] animate-ping" : "bg-emerald-400"
                }`}
              />
              {isGenerating ? "Synthesizing..." : "Ready"}
            </span>
          </div>

          {/* Live Aspect Ratio Preview Stage */}
          <div className="h-40 rounded-xl bg-[#101010] border border-[#242424] flex items-center justify-center p-4 overflow-hidden">
            <div
              className={`${
                PREVIEW_BOX_SIZE[aspectRatio] || "w-52 aspect-video"
              } max-h-full max-w-full rounded-lg border border-[#3B82F6]/45 bg-gradient-to-br from-[#162033] via-[#121622] to-[#0D1017] flex flex-col items-center justify-center p-2.5 text-center relative shadow-inner transition-all duration-300`}
            >
              <span className="text-[10px] font-mono font-bold text-[#60A5FA] tracking-wider">
                {aspectRatio} &bull; {activeRatioMeta.dimensions}
              </span>
              <span className="text-[11px] font-bold text-white line-clamp-1 mt-1 max-w-full px-1">
                {previewHookText}
              </span>
              <span className="text-[10px] text-[#9CA3AF] truncate max-w-full mt-0.5">
                {activeStyleMeta.label}
              </span>
            </div>
          </div>

          {/* Configuration Checklist */}
          <div className="space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between py-1 border-b border-[#222]">
              <span className="text-[#888]">Frame Size</span>
              <span className="text-[#E5E5E5] font-bold">
                {activeRatioMeta.dimensions} ({aspectRatio})
              </span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-[#222]">
              <span className="text-[#888]">Art Style</span>
              <span className="text-[#60A5FA] font-semibold truncate max-w-[180px]">
                {activeStyleMeta.label}
              </span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-[#222]">
              <span className="text-[#888]">Story Genre</span>
              <span className="text-[#E5E5E5] font-semibold">{genre}</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-[#222]">
              <span className="text-[#888]">Variants</span>
              <span className="text-[#E5E5E5] font-semibold">
                {count === 1 ? "1 Master Image" : `${count} AI Variants`}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-[#888]">Panel Context</span>
              <span className="text-[#E5E5E5] font-semibold">
                {activePanelsCount > 0
                  ? `${activePanelsCount} Panels Linked`
                  : "Prompt-Only Mode"}
              </span>
            </div>
          </div>

          {/* Generate Action Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={onGenerate}
              disabled={isGenerating}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#2563EB] to-[#1D4ED8] hover:from-[#2563EB] hover:to-[#1E40AF] text-white font-black text-xs sm:text-sm tracking-wider uppercase font-mono flex items-center justify-center gap-2.5 shadow-lg shadow-blue-600/20 border border-[#60A5FA]/40 active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-wait cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Synthesizing ({aspectRatio})...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>
                    {count === 1
                      ? `Generate ${aspectRatio} Thumbnail`
                      : `Generate ${count} ${aspectRatio} Thumbnails`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ThumbnailPromptCard;
