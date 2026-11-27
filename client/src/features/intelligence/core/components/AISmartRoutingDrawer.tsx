import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Workflow,
  ChevronDown,
  RefreshCw,
  ExternalLink,
  X,
  Search,
  Zap,
  Star,
  Layers,
  Sliders,
  SlidersHorizontal,
  CheckCircle2,
  ShieldCheck,
  Bot,
  AlertCircle,
  Key,
} from "lucide-react";
import { SonikomaLogo } from "@/shared/ui/branding";
import CyberSelect from "@/shared/ui/common/CyberSelect";
import PipelineTelemetryModal from "./PipelineTelemetryModal";
import {
  useAIModelStore,
  AIModelInfo,
} from "@/features/intelligence/core/hooks/useAIModelStore";

export interface AISmartRoutingDrawerProps {
  className?: string;
  compact?: boolean;
  value?: string;
  selectedModel?: string;
  onChange?: (modelId: string) => void;
  fullWidth?: boolean;
}

// Full Comic Pipeline Task Definitions (16 Dynamic AI Pipelines)
const PIPELINE_TASKS = [
  {
    id: "storyboard_narrative",
    name: "Storyboard & Script Narration",
    category: "Creative",
    emoji: "📖",
    color: "#3B82F6",
    desc: "Episodic comic script & emotional voice acting cues",
  },
  {
    id: "manhwa_diffusion",
    name: "Manhwa 2D Webtoon Image Synthesis",
    category: "Image",
    emoji: "📱",
    color: "#3B82F6",
    desc: "Authentic Korean webtoon vertical panels with radiant mana aura & crisp lineart",
  },
  {
    id: "comic_diffusion",
    name: "Comic & Manga 2D Screentone Synthesis",
    category: "Image",
    emoji: "✒️",
    color: "#A855F7",
    desc: "Authentic black-and-white manga pages with 50 LPI screentones, crosshatching & speedlines",
  },
  {
    id: "anime_video",
    name: "Anime Sakuga Kinetic Video Creation",
    category: "Video",
    emoji: "🎬",
    color: "#EF4444",
    desc: "Keyframe anime artwork into fluid 24fps Sakuga action sequences & dynamic camera pans",
  },
  {
    id: "panel_analysis",
    name: "Panel Visual OCR & Reading Flow",
    category: "Vision & OCR",
    emoji: "🔍",
    color: "#06B6D4",
    desc: "Speech bubble coordinates & visual reading flow",
  },
  {
    id: "scraper_blueprint",
    name: "Universal Scraper Blueprint",
    category: "Vision & OCR",
    emoji: "🕸️",
    color: "#06B6D4",
    desc: "Chapter metadata & page extraction blueprints",
  },
  {
    id: "image_diffusion",
    name: "Image Diffusion & Inpainting",
    category: "Image",
    emoji: "🎨",
    color: "#EC4899",
    desc: "Character art generation & bubble redrawing",
  },
  {
    id: "speech_synthesis",
    name: "Voiceover & Speech Narration",
    category: "Audio & Voice",
    emoji: "🎙️",
    color: "#F59E0B",
    desc: "Multilingual TTS dialogue & narration synthesis",
  },
  {
    id: "translate",
    name: "Manga Dialogue Translation",
    category: "Creative",
    emoji: "🌐",
    color: "#8B5CF6",
    desc: "Webtoon speech bubble multilingual translation",
  },
  {
    id: "prompt_enhancement",
    name: "Prompt Enhancement & Styles",
    category: "Image",
    emoji: "✨",
    color: "#EC4899",
    desc: "Diffusion anime lighting & cinematic modifiers",
  },
  {
    id: "character_persona",
    name: "Character Persona & Voice Casting",
    category: "Creative",
    emoji: "🎭",
    color: "#8B5CF6",
    desc: "Identity extraction & matched voice actor assignment",
  },
  {
    id: "smart_crop",
    name: "Smart Crop & Aspect Ratio Tagger",
    category: "Vision & OCR",
    emoji: "✂️",
    color: "#10B981",
    desc: "9:16 Shorts & 16:9 widescreen focus bounding boxes",
  },
  {
    id: "seo_optimization",
    name: "YouTube SEO, Chapters & Titles",
    category: "SEO & Social",
    emoji: "📈",
    color: "#3B82F6",
    desc: "High-CTR YouTube titles, timestamps & search tags",
  },
  {
    id: "sfx_audio",
    name: "Sound Effects (SFX) & Audio Vibe",
    category: "Audio & Voice",
    emoji: "💥",
    color: "#F97316",
    desc: "Onomatopoeia action sound detection & SFX mapping",
  },
  {
    id: "copyright_scrubber",
    name: "Dialogue Compliance & Copyright Scrubber",
    category: "Creative",
    emoji: "🛡️",
    color: "#10B981",
    desc: "Scans translated dialogue for trademark, policy violations and toxic text",
  },
  {
    id: "thumbnail_generation",
    name: "YouTube 16:9 Thumbnail Synthesis",
    category: "Image",
    emoji: "🖼️",
    color: "#3B82F6",
    desc: "High-CTR 16:9 YouTube thumbnail packages with centered hero and viral typography",
  },
];

export const AISmartRoutingDrawer: React.FC<AISmartRoutingDrawerProps> = ({
  className = "",
  compact = false,
  value,
  selectedModel,
  onChange,
  fullWidth = false,
}) => {
  const { loadCatalogFromBackend, getAvailableModels } = useAIModelStore();

  // Catalog and routing configuration are loaded only when drawer is opened

  const [isOpen, setIsOpen] = useState(false);
  const [routingMap, setRoutingMap] = useState<
    Record<string, { primary: string; fallback?: string; tertiary?: string }>
  >({});
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<string>("All Pipelines");
  const [sortBy, setSortBy] = useState<string>("default");
  const [showTelemetryModal, setShowTelemetryModal] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("sonikoma_routing_favorites");
      return stored
        ? JSON.parse(stored)
        : ["storyboard_narrative", "panel_analysis", "speech_synthesis"];
    } catch {
      return ["storyboard_narrative", "panel_analysis", "speech_synthesis"];
    }
  });

  const hasUserKey = useMemo(() => {
    return Boolean(
      localStorage.getItem("user_gemini_key") ||
        localStorage.getItem("sonikoma_key_gemini") ||
        localStorage.getItem("user_openai_key") ||
        localStorage.getItem("sonikoma_key_openai") ||
        localStorage.getItem("user_anthropic_key") ||
        localStorage.getItem("sonikoma_key_anthropic") ||
        localStorage.getItem("user_groq_key") ||
        localStorage.getItem("sonikoma_key_groq") ||
        localStorage.getItem("user_deepseek_key") ||
        localStorage.getItem("sonikoma_key_deepseek") ||
        localStorage.getItem("user_elevenlabs_key") ||
        localStorage.getItem("sonikoma_key_elevenlabs") ||
        localStorage.getItem("user_deepl_key") ||
        localStorage.getItem("sonikoma_key_deepl") ||
        localStorage.getItem("user_huggingface_key") ||
        localStorage.getItem("sonikoma_key_huggingface")
    );
  }, []);

  // Load live routing map directly from /api/v1/ai/routing
  const fetchRoutingConfig = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/v1/ai/routing");
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.routing) {
          setRoutingMap(data.routing);
        }
      }
    } catch {
      /* silent */
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadCatalogFromBackend();
      fetchRoutingConfig();
    }
  }, [isOpen, loadCatalogFromBackend]);

  // Handle ESC key to close side panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      localStorage.setItem("sonikoma_routing_favorites", JSON.stringify(next));
      return next;
    });
  };

  const allModels = getAvailableModels();

  // Model lookup dictionary for fast name resolution
  const modelLookup = useMemo(() => {
    const map = new Map<string, AIModelInfo>();
    allModels.forEach((m) => map.set(m.id, m));
    return map;
  }, [allModels]);

  const formatModelName = (modelId: string | undefined) => {
    if (!modelId) return "Auto Assigned";
    const found = modelLookup.get(modelId);
    if (found) return found.name;
    // Pretty print raw ID fallback
    return modelId.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const categories = [
    "All Pipelines",
    "★ Favorites",
    "Creative",
    "Image",
    "Video",
    "Vision & OCR",
    "Audio & Voice",
    "SEO & Social",
  ];

  const categoryOptions = useMemo(
    () => [
      {
        value: "All Pipelines",
        label: `All Pipelines (${PIPELINE_TASKS.length})`,
      },
      {
        value: "★ Favorites",
        label: `★ Favorites (${favoriteIds.length})`,
      },
      {
        value: "Creative",
        label: `Creative (${PIPELINE_TASKS.filter((t) => t.category === "Creative").length})`,
      },
      {
        value: "Image",
        label: `Image (${PIPELINE_TASKS.filter((t) => t.category === "Image").length})`,
      },
      {
        value: "Video",
        label: `Video (${PIPELINE_TASKS.filter((t) => t.category === "Video").length})`,
      },
      {
        value: "Vision & OCR",
        label: `Vision & OCR (${PIPELINE_TASKS.filter((t) => t.category === "Vision & OCR").length})`,
      },
      {
        value: "Audio & Voice",
        label: `Audio & Voice (${PIPELINE_TASKS.filter((t) => t.category === "Audio & Voice").length})`,
      },
      {
        value: "SEO & Social",
        label: `SEO & Social (${PIPELINE_TASKS.filter((t) => t.category === "SEO & Social").length})`,
      },
    ],
    [favoriteIds.length]
  );

  const filteredTasks = useMemo(() => {
    let list = PIPELINE_TASKS.filter((t) => {
      if (selectedFilter === "★ Favorites") {
        return favoriteIds.includes(t.id);
      }
      if (selectedFilter !== "All Pipelines") {
        return t.category === selectedFilter;
      }
      return true;
    });

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.desc.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (routingMap[t.id]?.primary &&
            routingMap[t.id].primary.toLowerCase().includes(q)) ||
          (routingMap[t.id]?.fallback &&
            routingMap[t.id].fallback?.toLowerCase().includes(q))
      );
    }

    if (sortBy === "alphabetical") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [selectedFilter, favoriteIds, searchQuery, sortBy, routingMap]);

  return (
    <div
      className={`relative items-center select-none ${
        className?.includes("flex") || className?.includes("hidden") || className?.includes("block")
          ? className
          : `inline-flex ${className || ""}`
      }`}
    >
      {/* ── Studio Multi-Engine Switcher Trigger Button ── */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          fetchRoutingConfig();
        }}
        className={`h-8.5 flex items-center gap-2 px-3 max-lg:gap-1 max-lg:px-2 rounded-xl bg-[#141414] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-500 text-xs font-bold text-white transition-all shadow-sm select-none shrink-0 cursor-pointer active:scale-95 ${
          isOpen ? "border-blue-500 bg-[#2A2A2A]" : ""
        }`}
        title="AI Smart Routing: Open Multi-Model Cascades Matrix"
      >
        <SonikomaLogo iconOnly size="xs" className="shrink-0" />
        <span
          className={
            compact
              ? "font-bold text-white tracking-tight max-lg:hidden"
              : "font-bold text-white tracking-tight"
          }
        >
          AI Routing
        </span>
        <span
          className={`px-1.5 py-0.5 rounded-md bg-[#181818] text-neutral-300 border border-[#2F2F2F] font-mono text-[10px] font-bold ${
            compact ? "hidden lg:inline" : "hidden sm:inline"
          }`}
        >
          {PIPELINE_TASKS.length} Tasks
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 shrink-0 ${
            compact ? "max-lg:hidden" : ""
          } ${isOpen ? "rotate-180 text-[#3B82F6]" : ""}`}
        />
      </button>

      {/* ── RIGHT-SIDE SLIDE-OVER DRAWER PANEL ─────────────────── */}
      {isOpen &&
        createPortal(
          <div className="fixed inset-0 z-[99999] flex justify-end animate-fade-in pointer-events-auto">
            {/* Backdrop Blur Overlay */}
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
              onClick={() => setIsOpen(false)}
            />

            {/* Right Side Drawer Container */}
            <div className="relative w-full sm:w-[500px] lg:w-[540px] h-full bg-[#141414] border-l border-[#2F2F2F] shadow-2xl flex flex-col z-10 text-left overflow-hidden animate-in slide-in-from-right duration-300">
              {/* 1. UNIFIED SINGLE HEADER BAR */}
              <div className="p-4 sm:p-5 border-b border-[#2F2F2F] bg-[#181818] shrink-0 space-y-3 relative z-30">
                {/* Header Top: Logo + Title + Active Pipelines Badge + Actions */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center justify-center flex-shrink-0">
                      <SonikomaLogo iconOnly size="md" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-white tracking-tight font-sans truncate">
                        AI Smart Routing
                      </h3>
                      <p className="text-xs text-neutral-400 font-sans mt-0.5 truncate">
                        Global pipeline routing &amp; model cascades
                      </p>
                    </div>
                  </div>

                  {/* Actions: Routing Matrix + CONFIGURE + Close */}
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <a
                      href="/ai-core?tab=routing"
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#222222] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 text-xs font-semibold text-neutral-200 hover:text-white transition-all cursor-pointer shadow-sm hidden sm:flex"
                      title="Open full Routing Matrix page"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#3B82F6]" />
                      <span>Matrix</span>
                    </a>

                    <a
                      href="/ai-core?tab=routing"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] border border-[#3B82F6]/30 text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                    >
                      <Zap className="w-3.5 h-3.5 fill-white text-white" />
                      <span>CONFIGURE</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="p-1.5 rounded-xl text-neutral-400 hover:text-white hover:bg-[#262626] transition-colors cursor-pointer"
                      title="Close Panel (Esc)"
                      aria-label="Close drawer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Merged Category Dropdown & Search Bar in One Line */}
                <div className="flex items-center gap-2 pt-1 w-full">
                  {/* Category Dropdown (via codebase CyberSelect) */}
                  <div className="w-44 sm:w-52 shrink-0">
                    <CyberSelect
                      value={selectedFilter}
                      onChange={(val) => setSelectedFilter(val)}
                      options={categoryOptions}
                      variant="blue"
                      size="md"
                      ariaLabel="Filter pipelines by category"
                    />
                  </div>

                  {/* Search Input */}
                  <div className="h-10 flex-1 min-w-0 flex items-center gap-2 px-3 rounded-xl border border-[#2A2A2A] bg-[#121212] focus-within:border-[#3B82F6] hover:border-neutral-700 transition-colors shadow-sm">
                    <Search className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                    <input
                      type="text"
                      placeholder="Search pipelines, models, or tasks..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-transparent text-xs text-white placeholder:text-neutral-500 outline-none w-full font-sans"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="text-neutral-400 hover:text-white p-0.5 rounded cursor-pointer"
                        title="Clear search"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Hero Feature / Missing Key Card */}
              <div className="p-4 sm:p-5 border-b border-[#2F2F2F] bg-[#121212] shrink-0">
                {!hasUserKey ? (
                  <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex items-center justify-between gap-4 shadow-sm">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-amber-300 tracking-tight flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-amber-400" />
                        API Keys Required in Website
                      </h4>
                      <p className="text-xs text-neutral-300 leading-relaxed max-w-xs">
                        Enter your API key in AI Vault to activate models and
                        configure pipelines.
                      </p>
                    </div>
                    <a
                      href="/ai-core?tab=api-keys"
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-all cursor-pointer shrink-0 shadow-sm"
                    >
                      <Key className="w-3.5 h-3.5" />
                      <span>AI Vault</span>
                    </a>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl border border-[#2F2F2F] bg-[#1E1E1E] flex items-center justify-between gap-4 shadow-sm">
                    <div>
                      <h4 className="text-sm font-bold text-white tracking-tight">
                        Automatic Model Cascades Active
                      </h4>
                      <p className="text-xs text-neutral-400 mt-1 leading-relaxed max-w-xs">
                        Tasks route to Tier 1 engines with instant Tier 2
                        fallback protection.
                      </p>
                    </div>
                    <a
                      href="/ai-core?tab=api-keys"
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2A2A2A] hover:bg-[#333333] border border-[#2F2F2F] hover:border-neutral-700 text-white text-xs font-bold transition-all cursor-pointer shrink-0"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#3B82F6] group-hover:text-white" />
                      <span>API Vault</span>
                    </a>
                  </div>
                )}
              </div>

              {/* 2. Scrollable Pipeline Task Cards List */}
              <div className="p-4 sm:p-5 flex-1 overflow-y-auto space-y-3 bg-[#141414]">
                {filteredTasks.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-[#2F2F2F] bg-[#181818] text-neutral-400 text-xs font-mono">
                    No pipelines found matching "{searchQuery}"
                  </div>
                ) : (
                  filteredTasks.map((task) => {
                    const route = routingMap[task.id];
                    const primaryId = route?.primary;
                    const fallbackId = route?.fallback;
                    const primaryName = formatModelName(primaryId);
                    const fallbackName = fallbackId
                      ? formatModelName(fallbackId)
                      : null;
                    const isFav = favoriteIds.includes(task.id);

                    return (
                      <div
                        key={task.id}
                        className="rounded-2xl border border-[#2F2F2F] bg-[#1E1E1E] hover:border-neutral-700 p-4 transition-all duration-200 flex items-center justify-between gap-3 text-left group"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          {/* Category Emoji / Icon Box */}
                          <div className="w-11 h-11 rounded-xl bg-[#121212] border border-[#2F2F2F] flex items-center justify-center text-xl shrink-0 group-hover:scale-105 transition-transform shadow-inner">
                            {task.emoji}
                          </div>

                          <div className="min-w-0 space-y-1">
                            {/* Meta Tags */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 font-mono flex items-center gap-1">
                                <Workflow className="w-3 h-3 text-[#3B82F6]" />
                                {task.category.toUpperCase()}
                              </span>
                              <span className="text-[9.5px] font-bold font-mono px-2 py-0.5 rounded-md bg-[#121212] border border-[#2F2F2F] text-emerald-400">
                                Active
                              </span>
                            </div>

                            {/* Title */}
                            <h4 className="text-sm font-bold text-white tracking-tight truncate">
                              {task.name}
                            </h4>

                            {/* Model Details */}
                            <div className="text-xs text-neutral-400 font-mono space-y-0.5 pt-0.5">
                              <p className="flex items-center gap-1.5 text-neutral-200 truncate">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] animate-pulse shrink-0" />
                                <span className="text-neutral-200 font-bold">
                                  {primaryName}
                                </span>
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#121212] text-neutral-400 border border-[#2F2F2F]">
                                  Tier 1
                                </span>
                              </p>
                              {fallbackName && (
                                <p className="text-[11px] text-neutral-500 truncate">
                                  ↳ Fallback:{" "}
                                  <span className="text-neutral-400">
                                    {fallbackName}
                                  </span>
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right Actions (Star & Configure Button) */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => toggleFavorite(task.id, e)}
                            className={`p-2 rounded-xl border border-transparent hover:border-[#2F2F2F] transition-colors cursor-pointer ${
                              isFav
                                ? "text-amber-400"
                                : "text-neutral-500 hover:text-white"
                            }`}
                            title={
                              isFav
                                ? "Remove from Favorites"
                                : "Add to Favorites"
                            }
                          >
                            <Star
                              className={`w-4 h-4 ${
                                isFav ? "fill-amber-400" : ""
                              }`}
                            />
                          </button>

                          <a
                            href="/ai-core/models"
                            className="px-3.5 py-1.5 rounded-xl bg-[#2A2A2A] hover:bg-[#333333] border border-[#2F2F2F] hover:border-neutral-700 text-xs font-bold text-neutral-200 hover:text-white transition-all cursor-pointer active:scale-95"
                          >
                            Routing Studio
                          </a>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* 6. Footer Status Bar */}
              <div className="p-4 border-t border-[#2F2F2F] bg-[#181818] flex items-center justify-between text-xs text-neutral-400 shrink-0">
                <span className="flex items-center gap-1.5 text-emerald-400 font-mono font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {PIPELINE_TASKS.length} / {PIPELINE_TASKS.length} Pipelines Synchronized
                </span>

                <div className="flex items-center gap-3 font-mono">
                  <button
                    type="button"
                    onClick={fetchRoutingConfig}
                    className="text-neutral-400 hover:text-white transition-colors flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        isLoading ? "animate-spin text-[#3B82F6]" : ""
                      }`}
                    />
                    <span>Sync</span>
                  </button>
                  <span className="text-white/20">•</span>
                  <a
                    href="/ai-core?tab=api-keys"
                    className="text-neutral-400 hover:text-[#3B82F6] transition-colors flex items-center gap-1 font-semibold"
                  >
                    API Vault
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Cascade Architecture & System Telemetry Details Modal */}
      <PipelineTelemetryModal
        isOpen={showTelemetryModal}
        onClose={() => setShowTelemetryModal(false)}
        routesCount={PIPELINE_TASKS.length}
        totalRoutes={11}
        engineCount={allModels.length || 14}
      />
    </div>
  );
};

export const AIModelSelector = AISmartRoutingDrawer;
export default AISmartRoutingDrawer;
