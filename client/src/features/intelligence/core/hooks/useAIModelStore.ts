import { create } from "zustand";

export type SelectionMode = "system" | "manual";

export interface AIModelInfo {
  id: string;
  name: string;
  provider:
    | "gemini"
    | "openai"
    | "anthropic"
    | "groq"
    | "deepseek"
    | "freesound"
    | "kokoro"
    | "edge_tts"
    | "deepl"
    | "huggingface"
    | "local"
    | string;
  capabilities: string[];
  tags?: string[];
  is_free_tier?: boolean;
  speedRating: "ultra-fast" | "fast" | "medium" | "slow";
  badge?: string;
  description?: string;
}

export const SYSTEM_DEFAULT_MODEL = "gemini-3.8-flash";

let _catalogLoaded = false;
let _isCatalogFetching = false;
let _lastCatalogFetch = 0;

export const BUILTIN_ENV_PROVIDERS = new Set<string>([
  "local",
  "local_text",
  "kokoro",
  "kokoro_onnx",
  "edgetts",
  "edge_tts",
  "pedalboard",
  "deepfilternet",
  "cloud_audio",
  "custom",
  "stablediffusion",
  "stable_diffusion",
  "pollinations",
  "video_kinetic",
  "video",
  "voice_cloning",
  "enhancer",
]);

const ENV_KEY_PROVIDER_MAP: Record<string, string[]> = {
  GEMINI_API_KEY: ["gemini", "google"],
  OPENAI_API_KEY: ["openai"],
  ANTHROPIC_API_KEY: ["anthropic"],
  HUGGINGFACE_API_KEY: ["huggingface", "flux"],
  DEEPSEEK_API_KEY: ["deepseek"],
  GROQ_API_KEY: ["groq"],
  MISTRAL_API_KEY: ["mistral"],
  OPENROUTER_API_KEY: ["openrouter"],
  ZAI_API_KEY: ["zai"],
  FREESOUND_API_KEY: ["freesound"],
  DEEPL_API_KEY: ["deepl"],
  REPLICATE_API_TOKEN: ["replicate"],
};

export const buildConfiguredProvidersFromEnv = (
  envFlags: Record<string, boolean> = {}
): Set<string> => {
  const configured = new Set<string>(BUILTIN_ENV_PROVIDERS);
  for (const [envVar, providers] of Object.entries(ENV_KEY_PROVIDER_MAP)) {
    if (envFlags[envVar]) {
      providers.forEach((p) => configured.add(p));
    }
  }
  return configured;
};

export const isProviderConfiguredInEnv = (
  providerKey: string = "",
  configuredProviders?: Set<string>
): boolean => {
  const p = providerKey.toLowerCase().trim();
  if (!p) return false;
  if (BUILTIN_ENV_PROVIDERS.has(p)) return true;
  const source =
    configuredProviders ?? useAIModelStore.getState().configuredProviders;
  return source.has(p);
};

interface AIModelState {
  selectedModel: string;
  selectionMode: SelectionMode;
  configuredProviders: Set<string>;
  envFlags: Record<string, boolean>;
  envLoaded: boolean;
  dynamicModels: AIModelInfo[];
  loadCatalogFromBackend: () => Promise<void>;
  refreshConfiguredProviders: () => Promise<void>;
  setSelectedModel: (modelId: string, mode?: SelectionMode) => void;
  setSelectionMode: (mode: SelectionMode) => void;
  resetToSystemDefault: () => void;
  getCurrentModelInfo: () => AIModelInfo;
  getAvailableModels: () => AIModelInfo[];
}

const STORAGE_KEY_MODEL = "sonikoma_selected_model";
const STORAGE_KEY_MODE = "sonikoma_model_selection_mode";

export const useAIModelStore = create<AIModelState>((set, get) => {
  const initialModel =
    typeof window !== "undefined"
      ? localStorage.getItem(STORAGE_KEY_MODEL) || SYSTEM_DEFAULT_MODEL
      : SYSTEM_DEFAULT_MODEL;

  const initialMode =
    typeof window !== "undefined"
      ? (localStorage.getItem(STORAGE_KEY_MODE) as SelectionMode) || "system"
      : "system";

  const initialProviders = buildConfiguredProvidersFromEnv();

  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY_MODEL && e.newValue) {
        set({ selectedModel: e.newValue });
      }
      if (e.key === STORAGE_KEY_MODE && e.newValue) {
        set({ selectionMode: e.newValue as SelectionMode });
      }
    });

    // Automatically hydrate model catalog and .env provider status from backend
    setTimeout(() => {
      get().loadCatalogFromBackend();
    }, 0);
  }

  const fetchEnvStatus = async () => {
    try {
      const res = await fetch("/api/v1/system/health");
      if (res.ok) {
        const data = await res.json();
        const envFlags = (data.env || {}) as Record<string, boolean>;
        set({
          envFlags,
          envLoaded: true,
          configuredProviders: buildConfiguredProvidersFromEnv(envFlags),
        });
      }
    } catch {
      // keep existing state on transient offline
    }
  };

  return {
    selectedModel: initialModel,
    selectionMode: initialMode,
    configuredProviders: initialProviders,
    envFlags: {},
    envLoaded: false,
    dynamicModels: [],

    loadCatalogFromBackend: async () => {
      if (!get().envLoaded) {
        void fetchEnvStatus();
      }

      // Prevent duplicate fetches if already loaded recently or currently fetching
      if (_catalogLoaded && Date.now() - _lastCatalogFetch < 30000) return;
      if (_isCatalogFetching) return;
      _isCatalogFetching = true;

      try {
        const [modelsRes] = await Promise.all([
          fetch("/api/v1/ai/models"),
          fetchEnvStatus(),
        ]);
        if (modelsRes.ok) {
          const data = await modelsRes.json();
          if (data.success && Array.isArray(data.models_breakdown)) {
            const mapped: AIModelInfo[] = data.models_breakdown.map(
              (m: any) => ({
                id: m.id,
                name: m.name,
                provider: m.provider,
                capabilities: m.capabilities || ["Text"],
                speedRating: m.speed_rating?.includes("<200ms")
                  ? "ultra-fast"
                  : m.speed_rating?.includes("Deliberate")
                  ? "medium"
                  : "fast",
                badge:
                  m.provider === "gemini" && m.id.includes("3.7")
                    ? "Flagship"
                    : m.speed_rating,
                description: m.category,
                tags: m.tags || [],
                is_free_tier: Boolean(m.is_free_tier || m.free_tier === true),
              })
            );
            set({ dynamicModels: mapped });
            _catalogLoaded = true;
            _lastCatalogFetch = Date.now();
          }
        }
      } catch {
        // Fallback
      } finally {
        _isCatalogFetching = false;
      }
    },

    refreshConfiguredProviders: async () => {
      await fetchEnvStatus();
    },

    setSelectedModel: (modelId: string, mode: SelectionMode = "manual") => {
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY_MODEL, modelId);
        localStorage.setItem(STORAGE_KEY_MODE, mode);
        window.dispatchEvent(
          new CustomEvent("sonikoma_model_changed", {
            detail: { modelId, mode },
          })
        );
      }
      set({ selectedModel: modelId, selectionMode: mode });
    },

    setSelectionMode: (mode: SelectionMode) => {
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY_MODE, mode);
      }
      set({ selectionMode: mode });
    },

    resetToSystemDefault: () => {
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY_MODEL, SYSTEM_DEFAULT_MODEL);
        localStorage.setItem(STORAGE_KEY_MODE, "system");
        window.dispatchEvent(
          new CustomEvent("sonikoma_model_changed", {
            detail: { modelId: SYSTEM_DEFAULT_MODEL, mode: "system" },
          })
        );
      }
      set({ selectedModel: SYSTEM_DEFAULT_MODEL, selectionMode: "system" });
    },

    getCurrentModelInfo: () => {
      const state = get();
      const allList = state.dynamicModels;
      const found = allList.find((m) => m.id === state.selectedModel);
      if (found) return found;
      const defaultFound = allList.find((m) => m.id === SYSTEM_DEFAULT_MODEL);
      if (defaultFound) return defaultFound;
      if (allList.length > 0) return allList[0];
      return {
        id: state.selectedModel || SYSTEM_DEFAULT_MODEL,
        name: (state.selectedModel || SYSTEM_DEFAULT_MODEL)
          .replace(/-/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase()),
        provider: "gemini",
        capabilities: ["General"],
        speedRating: "fast",
      };
    },

    getAvailableModels: () => {
      const state = get();
      return state.dynamicModels;
    },
  };
});
