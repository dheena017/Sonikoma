import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Workflow,
  ChevronDown,
  RefreshCw,
  X,
  Search,
  Zap,
  Star,
} from "lucide-react";
import { SonikomaLogo } from "@/shared/ui/branding";
import CyberSelect from "@/shared/ui/common/CyberSelect";
import {
  useAIModelStore,
  AIModelInfo,
} from "@/features/intelligence/core/hooks/useAIModelStore";
import {
  CAPABILITY_DEFINITIONS,
  CAPABILITY_DOMAINS,
} from "@/features/intelligence/core/data/capabilityCatalog";

export interface AISmartRoutingDrawerProps {
  className?: string;
  compact?: boolean;
  value?: string;
  selectedModel?: string;
  onChange?: (modelId: string) => void;
  fullWidth?: boolean;
}

export const AISmartRoutingDrawer: React.FC<AISmartRoutingDrawerProps> = ({
  className = "",
  compact = false,
  value,
  selectedModel,
  onChange,
  fullWidth = false,
}) => {
  const {
    loadCatalogFromBackend,
    getAvailableModels,
    envLoaded,
    envFlags,
  } = useAIModelStore();

  const [isOpen, setIsOpen] = useState(false);
  const [routingMap, setRoutingMap] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<string>("All");
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem("sonikoma_routing_favorites");
      return stored
        ? JSON.parse(stored)
        : ["speech_synthesis", "storyboard_narrative", "panel_analysis"];
    } catch {
      return ["speech_synthesis", "storyboard_narrative", "panel_analysis"];
    }
  });

  const activeEnvKeysCount = useMemo(
    () => Object.values(envFlags).filter(Boolean).length,
    [envFlags]
  );

  const fetchRoutingConfig = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/v1/ai/routing");
      if (res.ok) {
        const data = await res.json();
        const raw = data?.routing || {};
        const clean: Record<string, string> = {};
        for (const [k, v] of Object.entries(raw)) {
          if (typeof v === "string") clean[k] = v;
          else if (v && typeof v === "object") {
            const obj = v as Record<string, any>;
            const m = obj.model || obj.primary || obj.primary_model;
            if (typeof m === "string") clean[k] = m;
          }
        }
        setRoutingMap(clean);
      }
    } catch {
      // keep existing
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) setIsOpen(false);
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

  const modelLookup = useMemo(() => {
    const map = new Map<string, AIModelInfo>();
    allModels.forEach((m) => map.set(m.id, m));
    return map;
  }, [allModels]);

  // Inline selector mode when props pass onChange
  if (typeof onChange === "function") {
    const currentValue = value ?? selectedModel ?? "gemini-3.8-flash";
    const selectList = allModels.length
      ? allModels
      : [
          {
            id: "gemini-3.8-flash",
            name: "Gemini 3.8 Flash",
            provider: "gemini",
            capabilities: ["vision", "text"],
            speedRating: "fast" as const,
          },
          {
            id: "gemini-2.0-flash",
            name: "Gemini 2.0 Flash",
            provider: "gemini",
            capabilities: ["vision", "text"],
            speedRating: "fast" as const,
          },
        ];

    return (
      <select
        value={currentValue}
        onChange={(e) => onChange(e.target.value)}
        className={`h-9 px-3 rounded-xl bg-[#0D0D0D] border border-[#2F2F2F] focus:border-[#3B82F6] text-xs text-white outline-none cursor-pointer ${
          fullWidth ? "w-full" : ""
        } ${className}`}
      >
        {!selectList.some((m) => m.id === currentValue) && currentValue && (
          <option value={currentValue}>{currentValue}</option>
        )}
        {selectList.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name} ({m.provider})
          </option>
        ))}
      </select>
    );
  }

  const formatModelName = (modelId: string | undefined, fallbackId: string) => {
    const id = modelId || fallbackId;
    const found = modelLookup.get(id);
    return found?.name || id;
  };

  const categoryOptions = [
    { value: "All", label: `All Engines (${CAPABILITY_DEFINITIONS.length})` },
    { value: "Favorites", label: `Favorites (${favoriteIds.length})` },
    ...CAPABILITY_DOMAINS.map((dom) => ({
      value: dom,
      label: dom === "Audio Production (6 Layers)" ? "Audio Studio" : dom,
    })),
  ];

  const filteredTasks = CAPABILITY_DEFINITIONS.filter((t) => {
    if (selectedFilter === "Favorites" && !favoriteIds.includes(t.task)) {
      return false;
    }
    if (
      selectedFilter !== "All" &&
      selectedFilter !== "Favorites" &&
      t.category !== selectedFilter
    ) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const activeM = (routingMap[t.task] || t.default_model).toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        activeM.includes(q)
      );
    }
    return true;
  });

  return (
    <div
      className={`relative items-center select-none ${
        className?.includes("flex") || className?.includes("hidden") || className?.includes("block")
          ? className
          : `inline-flex ${className || ""}`
      }`}
    >
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          fetchRoutingConfig();
        }}
        className={`h-9 flex items-center gap-2 px-3 max-lg:gap-1.5 max-lg:px-2.5 rounded-xl bg-[#141414] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-500 text-xs font-semibold text-white transition-all shadow-sm select-none shrink-0 cursor-pointer active:scale-95 ${
          isOpen ? "border-blue-500 bg-[#2A2A2A]" : ""
        }`}
        title="Inspect active AI model selections"
      >
        <Workflow className="w-4 h-4 text-[#60A5FA] shrink-0" />
        <span
          className={
            compact
              ? "font-semibold text-white tracking-tight max-lg:hidden"
              : "font-semibold text-white tracking-tight"
          }
        >
          AI Models
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 shrink-0 ${
            compact ? "max-lg:hidden" : ""
          } ${isOpen ? "rotate-180 text-[#3B82F6]" : ""}`}
        />
      </button>

      {isOpen &&
        createPortal(
          <div className="fixed inset-0 z-[99999] flex justify-end animate-fade-in pointer-events-auto">
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
              onClick={() => setIsOpen(false)}
            />

            <div className="relative w-full sm:w-[500px] lg:w-[540px] h-full bg-[#141414] border-l border-[#2F2F2F] shadow-2xl flex flex-col z-10 text-left overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#2F2F2F] bg-[#181818] shrink-0 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SonikomaLogo iconOnly size="md" />
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-white tracking-tight truncate">
                        Active AI Models
                      </h3>
                      <p className="text-xs text-neutral-400 mt-0.5 truncate">
                        One clean engine selected per studio task
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href="/profile?tab=ai-models"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 fill-white text-white" />
                      <span>Configure</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="p-1.5 rounded-xl text-neutral-400 hover:text-white hover:bg-[#262626] transition-colors cursor-pointer"
                      aria-label="Close drawer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1 w-full">
                  <div className="w-44 sm:w-52 shrink-0">
                    <CyberSelect
                      value={selectedFilter}
                      onChange={setSelectedFilter}
                      options={categoryOptions}
                      variant="blue"
                      size="md"
                      ariaLabel="Filter engines by domain"
                    />
                  </div>

                  <div className="h-10 flex-1 min-w-0 flex items-center gap-2 px-3 rounded-xl border border-[#2A2A2A] bg-[#121212] focus-within:border-[#3B82F6]">
                    <Search className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                    <input
                      type="text"
                      placeholder="Filter tasks or model ID..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-transparent text-xs text-white placeholder:text-neutral-500 outline-none w-full"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5 flex-1 overflow-y-auto space-y-2.5 bg-[#141414]">
                {filteredTasks.map((task) => {
                  const modelId = routingMap[task.task] || task.default_model;
                  const modelLabel = formatModelName(modelId, task.default_model);
                  const isFav = favoriteIds.includes(task.task);

                  return (
                    <div
                      key={task.task}
                      className="rounded-xl border border-[#262626] bg-[#1A1A1A] hover:border-neutral-600 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">
                          {task.category}
                        </span>
                        <h4 className="text-sm font-bold text-white truncate">
                          {task.name}
                        </h4>
                        <p className="text-xs font-mono text-[#93C5FD] truncate">
                          {modelLabel}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => toggleFavorite(task.task, e)}
                          className={`p-2 rounded-lg transition-colors cursor-pointer ${
                            isFav ? "text-amber-400" : "text-neutral-500 hover:text-white"
                          }`}
                          title={isFav ? "Remove favorite" : "Add favorite"}
                        >
                          <Star className={`w-4 h-4 ${isFav ? "fill-amber-400" : ""}`} />
                        </button>
                        <a
                          href="/profile?tab=ai-models"
                          className="px-3 py-1.5 rounded-lg bg-[#242424] hover:bg-[#333333] border border-[#333333] text-xs font-semibold text-white"
                        >
                          Change
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 border-t border-[#2F2F2F] bg-[#181818] flex items-center justify-between text-xs text-neutral-400 shrink-0">
                <span className="text-emerald-400 font-mono font-bold">
                  {envLoaded ? `${activeEnvKeysCount} .env Keys Active` : "Studio Active"}
                </span>
                <button
                  type="button"
                  onClick={fetchRoutingConfig}
                  className="text-neutral-300 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#3B82F6]" : ""}`} />
                  <span>Sync</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export const AIModelSelector = AISmartRoutingDrawer;
export default AISmartRoutingDrawer;
