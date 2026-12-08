import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Zap,
  ShieldCheck,
  Layers,
  ChevronDown,
  Search,
  Check,
  Sparkles,
  Activity,
  X,
  Filter,
} from "lucide-react";
import CyberSelect from "@/shared/ui/common/CyberSelect";
import {
  useAIModelStore,
  isProviderConfiguredInEnv,
} from "@/features/intelligence/core/hooks/useAIModelStore";

export interface DynamicModelOption {
  id: string;
  name: string;
  provider: string;
  provider_name: string;
  category?: string;
  speed_rating?: string;
  cost_per_1m_prompt?: number;
  cost_per_1m_completion?: number;
  price_per_image?: number;
  price_per_1k_chars?: number;
  context_window?: number | string;
  max_output_tokens?: number;
  capabilities?: string[];
  tags?: string[];
  is_free_tier?: boolean;
  free_tier?: boolean | { rpm?: number; tpm?: number; rpd?: number };
  status?: string;
  recommended_for?: string[];
}

export type TierType = "primary" | "fallback" | "tertiary";

interface TierModelCardProps {
  tierType: TierType;
  modelId: string;
  availableModels: DynamicModelOption[];
  onModelChange: (modelId: string) => void;
  disabled?: boolean;
  requiredTag?: string;
}

const TIER_CONFIG: Record<
  TierType,
  {
    title: string;
    subtitle: string;
    dotColor: string;
    labelClass: string;
    cardClass: string;
    iconBgClass: string;
    accentColor: string;
    icon: React.ElementType;
  }
> = {
  primary: {
    title: "Tier 1 · Primary",
    subtitle: "Active Default Engine",
    dotColor: "#3B82F6",
    labelClass: "text-[#60A5FA]",
    cardClass: "bg-[#151923] border-[#3B82F6]/35 hover:border-[#3B82F6]/60",
    iconBgClass: "bg-[#3B82F6]/15 text-[#60A5FA]",
    accentColor: "#3B82F6",
    icon: Zap,
  },
  fallback: {
    title: "Tier 2 · Fallback",
    subtitle: "High-Speed Backup",
    dotColor: "#93C5FD",
    labelClass: "text-neutral-200",
    cardClass: "bg-[#161616] border-[#262626] hover:border-[#3A3A3A]",
    iconBgClass: "bg-[#1E1E1E] text-[#3B82F6]",
    accentColor: "#3B82F6",
    icon: ShieldCheck,
  },
  tertiary: {
    title: "Tier 3 · Emergency",
    subtitle: "Failover Redundancy",
    dotColor: "#6B7280",
    labelClass: "text-neutral-400",
    cardClass: "bg-[#141414] border-[#242424] hover:border-[#353535]",
    iconBgClass: "bg-[#1E1E1E] text-neutral-400",
    accentColor: "#60A5FA",
    icon: Layers,
  },
};

const PROVIDER_THEMES: Record<
  string,
  { name: string }
> = {
  anthropic: { name: "ANTHROPIC" },
  openai: { name: "OPENAI" },
  gemini: { name: "GOOGLE GEMINI" },
  google: { name: "GOOGLE" },
  elevenlabs: { name: "ELEVENLABS" },
  deepl: { name: "DEEPL" },
  huggingface: { name: "HUGGINGFACE / FLUX" },
  deepseek: { name: "DEEPSEEK" },
  stablediffusion: { name: "STABLE DIFFUSION" },
  edgetts: { name: "EDGE TTS" },
  groq: { name: "GROQ CLOUD" },
  whisper: { name: "WHISPER AI" },
  flux: { name: "FLUX / HF" },
  replicate: { name: "REPLICATE" },
  pollinations: { name: "POLLINATIONS AI" },
  video_kinetic: { name: "KINETIC & VIDEO" },
  voice_cloning: { name: "VOICE DUBBING" },
  enhancer: { name: "4K ENHANCER" },
};

export const isProviderKeyConfiguredInEnv = (providerKey: string = "") =>
  isProviderConfiguredInEnv(providerKey);

export const isModelFree = (m?: DynamicModelOption | any) => {
  if (!m) return false;
  if (m.is_free_tier === true || m.free_tier === true) return true;
  const p = (m.provider || "").toLowerCase();
  if (p === "pollinations" || p === "edgetts" || p === "whisper" || m.id === "parallax") return true;
  if (
    (m.price_per_image === 0 || m.price_per_image === undefined) &&
    (m.cost_per_1m_prompt === 0 || m.cost_per_1m_prompt === undefined) &&
    (m.price_per_1k_chars === 0 || m.price_per_1k_chars === undefined)
  ) {
    if (m.prompt_price_per_1m === 0 && m.completion_price_per_1m === 0) return true;
  }
  return false;
};

export const renderTagBadge = (tag: string) => {
  return (
    <span
      key={tag}
      className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold tracking-wide shrink-0 bg-[#192130] text-[#93C5FD] border border-[#3B82F6]/30"
    >
      {tag}
    </span>
  );
};

export default function TierModelCard({
  tierType,
  modelId,
  availableModels,
  onModelChange,
  disabled = false,
  requiredTag,
}: TierModelCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const configuredProviders = useAIModelStore((s) => s.configuredProviders);
  const envLoaded = useAIModelStore((s) => s.envLoaded);

  const cfg = TIER_CONFIG[tierType];
  const TierIcon = cfg.icon;

  // Infer provider key directly from modelId
  const inferProvider = (id: string = "") => {
    const lower = id.toLowerCase();
    if (!id || lower === "") return "none";
    if (lower.includes("claude") || lower.includes("anthropic"))
      return "anthropic";
    if (
      lower.includes("gpt") ||
      lower.includes("o1") ||
      lower.includes("o3") ||
      lower.includes("openai") ||
      lower.includes("dall")
    )
      return "openai";
    if (
      lower.includes("gemini") ||
      lower.includes("imagen") ||
      lower.includes("google")
    )
      return "gemini";
    if (
      lower.includes("groq") ||
      lower.includes("llama") ||
      lower.includes("mixtral")
    )
      return "groq";
    if (lower.includes("deepseek")) return "deepseek";
    if (lower.includes("eleven")) return "elevenlabs";
    if (lower.includes("deepl")) return "deepl";
    if (lower.includes("edgetts") || lower.includes("edge_tts"))
      return "edgetts";
    if (lower.includes("stable") || lower.includes("sdxl"))
      return "stablediffusion";
    if (lower.includes("whisper")) return "whisper";
    if (lower.includes("flux") || lower.includes("huggingface"))
      return "huggingface";
    return "gemini";
  };

  // Selected model details
  const selectedModel = availableModels.find((m) => m.id === modelId);
  const hasModel = Boolean(modelId && modelId.trim() !== "");
  const providerKey = hasModel
    ? selectedModel?.provider?.toLowerCase() || inferProvider(modelId)
    : "none";
  const provTheme = (hasModel && PROVIDER_THEMES[providerKey]) || {
    name: hasModel
      ? providerKey !== "none"
        ? providerKey.toUpperCase()
        : "AI ENGINE"
      : "UNASSIGNED",
  };
  const isKeyConfigured = hasModel
    ? !envLoaded || isProviderConfiguredInEnv(providerKey, configuredProviders)
    : false;

  // Handle ESC key and lock background scroll when side panel is open
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const [providerFilter, setProviderFilter] = useState<string>("all");

  // Show all tier models when drawer is opened
  useEffect(() => {
    if (isOpen) {
      setProviderFilter("all");
    }
  }, [isOpen]);

  // Extract unique providers in catalog
  const availableProviders = React.useMemo(() => {
    const set = new Set<string>();
    availableModels.forEach((m) => {
      const p = m.provider?.toLowerCase() || inferProvider(m.id);
      if (p) set.add(p);
    });
    return Array.from(set);
  }, [availableModels]);

  // Provider options for codebase CyberSelect
  const providerOptions = React.useMemo(() => {
    const allOpt = {
      value: "all",
      label: "All Providers",
      badge: `${availableModels.length}`,
      icon: <Filter className="w-3 h-3 text-[#3B82F6]" />,
    };

    const provOpts = availableProviders.map((p) => {
      const pTheme = PROVIDER_THEMES[p] || PROVIDER_THEMES.gemini;
      const count = availableModels.filter(
        (m) => (m.provider?.toLowerCase() || inferProvider(m.id)) === p
      ).length;
      const hasKey =
        !envLoaded || isProviderConfiguredInEnv(p, configuredProviders);
      return {
        value: p,
        label: pTheme.name,
        badge: `${count}`,
        icon: (
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: hasKey ? "#10B981" : "#F59E0B" }}
            title={hasKey ? "Configured in .env" : "Missing in .env"}
          />
        ),
      };
    });

    return [allOpt, ...provOpts];
  }, [availableModels, availableProviders, configuredProviders, envLoaded]);

  const filteredModels = availableModels.filter((m) => {
    const p = m.provider?.toLowerCase() || inferProvider(m.id);
    const matchesProvider = providerFilter === "all" || p === providerFilter;
    const matchesSearch =
      search === "" ||
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.id.toLowerCase().includes(search.toLowerCase()) ||
      m.provider_name.toLowerCase().includes(search.toLowerCase()) ||
      (m.category && m.category.toLowerCase().includes(search.toLowerCase()));
    return matchesProvider && matchesSearch;
  });

  // Format pricing string for dropdown items
  const getPricingLabel = (m?: any) => {
    if (!m) return "$0.00";
    if (m.price_per_image !== undefined && m.price_per_image > 0) {
      return `$${m.price_per_image.toFixed(3)}/img`;
    }
    if (m.price_per_1k_chars !== undefined && m.price_per_1k_chars > 0) {
      return `$${m.price_per_1k_chars.toFixed(2)}/1K char`;
    }
    const cost1m = m.cost_per_1m_prompt ?? m.prompt_price_per_1m;
    if (cost1m !== undefined && cost1m > 0) {
      return `$${Number(cost1m).toFixed(2)}/1M`;
    }
    return "Included / Free";
  };

  return (
    <div
      ref={dropdownRef}
      className={`relative flex flex-col rounded-xl border transition-all duration-150 overflow-visible ${
        isOpen
          ? "z-40 bg-[#192130] border-[#3B82F6] ring-1 ring-[#3B82F6]/30"
          : cfg.cardClass + " z-10"
      }`}
    >
      {/* Clean Single-Row Card Trigger (no triple nested borders or rainbow accents) */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full text-left p-3.5 rounded-xl transition-colors cursor-pointer group flex flex-col gap-2.5 disabled:opacity-50"
      >
        {/* Top Row: Tier label + Status / Speed */}
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`flex items-center justify-center w-5 h-5 rounded-md shrink-0 ${cfg.iconBgClass}`}
            >
              <TierIcon className="w-3 h-3" />
            </span>
            <span
              className={`text-[10.5px] font-mono font-bold tracking-wider uppercase truncate ${cfg.labelClass}`}
            >
              {cfg.title}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md border ${
                !hasModel
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                  : !isKeyConfigured
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                  : "bg-[#121212] border-[#262626] text-neutral-400"
              }`}
            >
              {!hasModel
                ? "Unassigned"
                : !isKeyConfigured
                ? "Set in .env"
                : provTheme.name}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                isOpen
                  ? "rotate-180 text-[#3B82F6]"
                  : "text-neutral-500 group-hover:text-neutral-200"
              }`}
            />
          </div>
        </div>

        {/* Bottom Row: Selected Model Title + Meta */}
        <div className="flex items-center justify-between gap-2 w-full min-w-0">
          <div
            className={`text-xs sm:text-[13px] font-semibold truncate ${
              hasModel ? "text-white" : "text-neutral-500 italic"
            }`}
          >
            {hasModel
              ? selectedModel?.name || modelId
              : "Click to assign engine"}
          </div>
          {hasModel && selectedModel?.speed_rating && (
            <span className="text-[10px] font-mono text-neutral-500 shrink-0 hidden sm:inline">
              {selectedModel.speed_rating.split("(")[0].trim()}
            </span>
          )}
        </div>
      </button>

      {/* ── SLIDE-OVER SIDE PANEL VIA PORTAL ── */}
      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex justify-end">
            {/* Backdrop Overlay */}
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity duration-200 animate-in fade-in"
              onClick={() => setIsOpen(false)}
            />

            {/* Slide-out Drawer Panel */}
            <div className="relative w-full sm:w-[500px] md:w-[560px] max-w-full h-full bg-[#121212] border-l border-[#262626] shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200 text-white">
              {/* ── UNIFIED DRAWER HEADER ── */}
              <div className="p-4 sm:p-5 border-b border-[#262626] bg-[#161616] space-y-3.5 shrink-0">
                {/* Top Row: Icon, Title, Modality Tag & Close Button */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex items-center justify-center w-8 h-8 rounded-xl shrink-0 border border-[#2F2F2F] ${cfg.iconBgClass}`}
                    >
                      <TierIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold font-mono tracking-wider uppercase truncate text-white">
                          {cfg.title}
                        </h3>
                        {requiredTag && (
                          <span className="flex items-center gap-1 text-[9.5px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[#192130] border border-[#3B82F6]/30 text-[#93C5FD] shrink-0">
                            <Sparkles className="w-2.5 h-2.5 text-[#3B82F6]" />
                            {requiredTag}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-400 truncate mt-0.5">
                        {cfg.subtitle} ·{" "}
                        {hasModel
                          ? selectedModel?.name || modelId
                          : "No Model Assigned"}
                      </p>
                    </div>
                  </div>

                  {/* Right side: Provider Filter Dropdown + Close Button */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-40 sm:w-48 shrink-0">
                      <CyberSelect
                        value={providerFilter}
                        onChange={(val) => setProviderFilter(val)}
                        options={providerOptions}
                        variant="blue"
                        size="sm"
                        ariaLabel="Filter models by provider"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="p-1.5 rounded-xl text-neutral-400 hover:text-white hover:bg-[#262626] transition-colors cursor-pointer shrink-0"
                      title="Close side panel (Esc)"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Search Input */}
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#0D0D0D] border border-[#262626] focus-within:border-[#3B82F6] transition-all duration-150">
                  <Search className="w-4 h-4 text-neutral-500 shrink-0" />
                  <input
                    autoFocus
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search models by name, provider, role, or ID..."
                    className="flex-1 bg-transparent text-xs text-white placeholder-neutral-500 outline-none border-none ring-0 focus:outline-none focus:ring-0 font-sans"
                  />
                  {search ? (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="p-1 rounded-md text-neutral-400 hover:text-white hover:bg-[#262626] transition-colors cursor-pointer"
                      title="Clear search"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono text-neutral-500 px-1.5 py-0.5 rounded bg-[#161616] border border-[#262626] select-none">
                      ESC
                    </span>
                  )}
                </div>
              </div>

              {/* Scrollable Model List */}
              <div
                className="flex-1 overflow-y-auto p-4 space-y-2.5"
                style={{
                  scrollbarWidth: "thin",
                  scrollbarColor: "#3B82F644 transparent",
                }}
              >
                {/* Option 1: None / Keep Empty */}
                <button
                  type="button"
                  onClick={() => {
                    onModelChange("");
                    setIsOpen(false);
                    setSearch("");
                  }}
                  className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl text-left transition-all duration-150 cursor-pointer border ${
                    !hasModel
                      ? "bg-[#192130] border-[#3B82F6] text-white"
                      : "bg-[#161616] border-[#242424] text-neutral-400 hover:bg-[#1E1E1E] hover:border-[#2F2F2F] hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center text-neutral-400 shrink-0">
                      <X className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-neutral-200">
                        None / Keep Empty
                      </div>
                      <div className="text-[10px] text-neutral-500">
                        Disable this tier or leave slot unassigned
                      </div>
                    </div>
                  </div>
                  {!hasModel && (
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#3B82F6] text-white shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                </button>

                {/* Filtered Models */}
                {filteredModels.length === 0 ? (
                  <div className="py-16 text-center text-neutral-500 text-xs">
                    <Search className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No models matching "{search}"
                  </div>
                ) : (
                  filteredModels.map((m) => {
                    const isSelected = m.id === modelId;
                    const mProvider =
                      m.provider?.toLowerCase() || inferProvider(m.id);
                    const hasKey =
                      !envLoaded ||
                      isProviderConfiguredInEnv(mProvider, configuredProviders);
                    const pTheme =
                      PROVIDER_THEMES[mProvider] || PROVIDER_THEMES.gemini;

                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onModelChange(m.id);
                          setIsOpen(false);
                          setSearch("");
                        }}
                        className={`w-full flex items-start justify-between gap-3 p-3.5 rounded-xl text-left transition-all duration-150 cursor-pointer border ${
                          isSelected
                            ? "bg-[#192130] border-[#3B82F6]"
                            : "bg-[#161616] border-[#242424] hover:bg-[#1E1E1E] hover:border-[#2F2F2F]"
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          {/* Name + Provider + Tags */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-semibold text-white">
                              {m.name}
                            </span>
                            <span className="text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border uppercase shrink-0 bg-[#1E1E1E] border-[#2F2F2F] text-neutral-300">
                              {pTheme.name}
                            </span>
                            {m.tags &&
                              m.tags.map((t: string) => renderTagBadge(t))}
                            {!hasKey && (
                              <span className="text-[8.5px] font-mono font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
                                Set in .env
                              </span>
                            )}
                          </div>

                          {/* Category and details */}
                          <div className="text-[10px] text-neutral-400 flex items-center gap-2 font-mono flex-wrap">
                            <span className="text-neutral-300 font-medium">
                              {m.category || m.provider_name}
                            </span>
                            {m.speed_rating && (
                              <>
                                <span>·</span>
                                <span className="text-neutral-400">
                                  {m.speed_rating.split("(")[0].trim()}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {isSelected && (
                          <span className="flex items-center justify-center w-5 h-5 rounded-full shrink-0 bg-[#3B82F6] text-white mt-0.5">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Drawer Bottom Footer */}
              <div className="px-5 py-3 border-t border-[#262626] bg-[#161616] flex items-center justify-between text-xs text-neutral-400 shrink-0">
                <div className="font-mono text-[11px]">
                  Showing{" "}
                  <span className="text-white font-bold">
                    {filteredModels.length}
                  </span>{" "}
                  models
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-1.5 rounded-lg bg-[#1E1E1E] hover:bg-[#262626] border border-[#2F2F2F] text-white font-medium text-xs transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
