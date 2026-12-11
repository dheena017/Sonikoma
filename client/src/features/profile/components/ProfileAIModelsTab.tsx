import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Cpu,
  Film,
  Headphones,
  Loader2,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  ScanSearch,
  Search,
  Sparkles,
  TrendingUp,
  Type,
  Volume2,
} from "lucide-react";
import {
  CAPABILITY_DEFINITIONS,
  CAPABILITY_DOMAINS,
  CapabilityDefinition,
  CapabilityDomain,
  filterModelsForCapability,
  ModelOptionItem,
} from "@/features/intelligence/core/data/capabilityCatalog";
import {
  isProviderConfiguredInEnv,
  useAIModelStore,
} from "@/features/intelligence/core/hooks/useAIModelStore";

interface ProfileAIModelsTabProps {
  addNotification?: (
    msg: string,
    type: "success" | "error" | "info" | "warning"
  ) => void;
}

const DOMAIN_ICONS: Record<CapabilityDomain, React.ElementType> = {
  "Audio Production (6 Layers)": Volume2,
  "Text Processing (6 Layers)": Type,
  "Vision & Extraction": ScanSearch,
  "Creative Writing & Translation": BookOpen,
  "Image Diffusion & Video": Palette,
  "SEO & Growth": TrendingUp,
};

const CUSTOM_ROUTING_KEY = "sonikoma_ai_routing_custom";

const buildDefaultModelMap = (): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const def of CAPABILITY_DEFINITIONS) {
    out[def.task] = def.default_model;
  }
  return out;
};

export default function ProfileAIModelsTab({
  addNotification,
}: ProfileAIModelsTabProps) {
  const {
    loadCatalogFromBackend,
    refreshConfiguredProviders,
    getAvailableModels,
    configuredProviders,
    setSelectedModel,
  } = useAIModelStore();

  const [selectedModels, setSelectedModels] = useState<Record<string, string>>(
    () => buildDefaultModelMap()
  );
  const [savedModels, setSavedModels] = useState<Record<string, string>>(
    () => buildDefaultModelMap()
  );
  const [activeDomain, setActiveDomain] = useState<CapabilityDomain | "All">(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      setIsLoading(true);
      await Promise.all([loadCatalogFromBackend(), refreshConfiguredProviders()]);

      const merged = buildDefaultModelMap();
      try {
        const res = await fetch("/api/v1/ai/routing");
        if (res.ok) {
          const data = await res.json();
          const serverMap = data?.routing || {};
          for (const [task, val] of Object.entries(serverMap)) {
            if (typeof val === "string" && val.trim()) {
              merged[task] = val.trim();
            } else if (val && typeof val === "object") {
              const obj = val as Record<string, any>;
              const m = obj.model || obj.primary || obj.primary_model;
              if (typeof m === "string" && m.trim()) {
                merged[task] = m.trim();
              }
            }
          }
        }
      } catch {
        // Offline / local fallback below
      }

      try {
        const raw = localStorage.getItem(CUSTOM_ROUTING_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            for (const entry of parsed) {
              const t = entry?.task;
              const m = entry?.model || entry?.primary_model;
              if (t && typeof m === "string" && m.trim()) merged[t] = m.trim();
            }
          } else if (parsed && typeof parsed === "object") {
            for (const [t, m] of Object.entries(parsed)) {
              if (typeof m === "string" && m.trim()) merged[t] = m.trim();
            }
          }
        }
      } catch {
        // Ignore storage read error
      }

      if (!cancelled) {
        setSelectedModels(merged);
        setSavedModels(merged);
        setIsLoading(false);
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, [loadCatalogFromBackend, refreshConfiguredProviders]);

  const catalogModels: ModelOptionItem[] = useMemo(
    () =>
      getAvailableModels().map((m) => ({
        id: m.id,
        name: m.name,
        provider: m.provider,
        capabilities: m.capabilities,
        tags: m.tags,
        is_free_tier: m.is_free_tier,
      })),
    [getAvailableModels]
  );

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(selectedModels) !== JSON.stringify(savedModels),
    [selectedModels, savedModels]
  );

  const handleSelectModel = (task: string, modelId: string) => {
    setSelectedModels((prev) => ({ ...prev, [task]: modelId }));
  };

  const handleResetAll = () => {
    const defaults = buildDefaultModelMap();
    setSelectedModels(defaults);
    addNotification?.("Reset all AI models to clean defaults.", "info");
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      localStorage.setItem(CUSTOM_ROUTING_KEY, JSON.stringify(selectedModels));
      if (selectedModels.panel_analysis) {
        setSelectedModel(selectedModels.panel_analysis, "manual");
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      const token =
        localStorage.getItem("sonikoma_token") ||
        sessionStorage.getItem("sonikoma_token");
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/v1/ai/routing", {
        method: "PUT",
        headers,
        body: JSON.stringify({ routing: selectedModels }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      setSavedModels(selectedModels);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
      addNotification?.(
        "AI model selections saved cleanly across the studio.",
        "success"
      );
    } catch (err: any) {
      addNotification?.(
        `Saved locally; backend sync warning: ${err?.message || err}`,
        "warning"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const filteredByDomain = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const groups: { domain: CapabilityDomain; items: CapabilityDefinition[] }[] =
      [];

    for (const domain of CAPABILITY_DOMAINS) {
      if (activeDomain !== "All" && activeDomain !== domain) continue;
      const items = CAPABILITY_DEFINITIONS.filter((def) => {
        if (def.category !== domain) return false;
        if (!q) return true;
        const activeM = (selectedModels[def.task] || def.default_model).toLowerCase();
        return (
          def.name.toLowerCase().includes(q) ||
          def.description.toLowerCase().includes(q) ||
          def.task.toLowerCase().includes(q) ||
          activeM.includes(q)
        );
      });
      if (items.length > 0) groups.push({ domain, items });
    }
    return groups;
  }, [activeDomain, searchQuery, selectedModels]);

  if (isLoading) {
    return (
      <div className="bg-[#121212] border border-[#262626] rounded-2xl p-10 flex items-center justify-center gap-2 text-xs text-neutral-400">
        <Loader2 className="w-4 h-4 animate-spin text-[#3B82F6]" />
        <span>Loading AI Models &amp; Studio Engines...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Header & Global Actions */}
      <div className="bg-[#121212] border border-[#262626] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#222222]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4 text-[#3B82F6]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                AI Models &amp; Engine Selection
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5 max-w-2xl">
                Choose one active AI model per capability cleanly—no multi-tier fallbacks. Organized across your 6-Layer Audio Studio, Vision, Storyboarding, Image Diffusion, and SEO tools.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleResetAll}
              className="h-9 px-3.5 rounded-xl bg-[#1E1E1E] hover:bg-[#262626] border border-[#2F2F2F] text-xs font-semibold text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>Reset Defaults</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className={`h-9 px-4 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors border ${
                savedToast
                  ? "bg-emerald-600 border-emerald-500"
                  : "bg-[#3B82F6] hover:bg-[#2563EB] border-[#3B82F6]"
              }`}
            >
              {savedToast ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Saved</span>
                </>
              ) : isSaving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>{hasUnsavedChanges ? "Save Models *" : "Save Models"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Search + Clean Domain Filter Pills */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="h-10 flex-1 min-w-0 flex items-center gap-2 px-3.5 rounded-xl border border-[#262626] bg-[#0D0D0D] focus-within:border-[#3B82F6]">
            <Search className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search capabilities or model names (e.g. kokoro, gemini, flux)..."
              className="bg-transparent text-xs text-white placeholder-neutral-500 outline-none w-full"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["All", ...CAPABILITY_DOMAINS] as const).map((dom) => {
              const active = activeDomain === dom;
              return (
                <button
                  key={dom}
                  type="button"
                  onClick={() => setActiveDomain(dom)}
                  className={`h-9 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                    active
                      ? "bg-[#3B82F6] border-[#3B82F6] text-white"
                      : "bg-[#181818] hover:bg-[#222222] border-[#2A2A2A] text-neutral-300"
                  }`}
                >
                  {dom === "Audio Production (6 Layers)" ? "Audio Studio" : dom}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Arranged Capability Groups (1 Model per Card) */}
      {filteredByDomain.map(({ domain, items }) => {
        const DomainIcon = DOMAIN_ICONS[domain] || Sparkles;
        return (
          <div
            key={domain}
            className="bg-[#121212] border border-[#262626] rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#222222]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center">
                  <DomainIcon className="w-4 h-4 text-[#3B82F6]" />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white">
                  {domain}
                </h3>
              </div>
              <span className="text-[11px] font-mono text-neutral-400">
                {items.length} {items.length === 1 ? "engine" : "engines"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map((def) => {
                const currentModel = selectedModels[def.task] || def.default_model;
                const options = filterModelsForCapability(
                  def,
                  catalogModels,
                  currentModel
                );
                const selectedObj = options.find((o) => o.id === currentModel);
                const provKey = selectedObj?.provider || "local";
                const isReady = isProviderConfiguredInEnv(
                  provKey,
                  configuredProviders
                );
                const isChanged = currentModel !== def.default_model;

                return (
                  <div
                    key={def.task}
                    className="rounded-xl border border-[#262626] bg-[#161616] p-4 flex flex-col justify-between gap-3 hover:border-[#3A3A3A] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                            {def.name}
                          </h4>
                          {selectedObj?.license && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#1E293B] border border-[#3B82F6]/30 text-[#93C5FD]">
                              {selectedObj.license}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">
                          {def.description}
                        </p>
                      </div>

                      {isChanged && (
                        <button
                          type="button"
                          onClick={() => handleSelectModel(def.task, def.default_model)}
                          title="Reset to default model"
                          className="p-1.5 rounded-lg bg-[#1E1E1E] hover:bg-[#262626] border border-[#2F2F2F] text-neutral-400 hover:text-white cursor-pointer shrink-0"
                        >
                          <RotateCcw className="w-3 h-3 text-[#3B82F6]" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-neutral-400 uppercase tracking-wider">
                          Selected Model
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isReady ? "text-emerald-400" : "text-amber-400"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isReady ? "bg-emerald-400" : "bg-amber-400"
                            }`}
                          />
                          {isReady ? "Ready" : "Requires .env Config"}
                        </span>
                      </div>

                      <select
                        value={currentModel}
                        onChange={(e) => handleSelectModel(def.task, e.target.value)}
                        aria-label={`Select model for ${def.name}`}
                        className="w-full h-9 px-3 rounded-lg bg-[#0D0D0D] border border-[#2F2F2F] focus:border-[#3B82F6] text-xs font-medium text-white outline-none cursor-pointer"
                      >
                        {options.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.name} {opt.provider_name ? `(${opt.provider_name})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
