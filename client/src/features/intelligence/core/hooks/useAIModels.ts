import { useState, useEffect, useCallback, useMemo } from "react";
import { AIModel } from "@/shared/types/models";
import * as api from "@/shared/api";

let cachedModels: AIModel[] | null = null;
let isFetching = false;
let fetchPromise: Promise<AIModel[]> | null = null;

export function useAIModels() {
  const [models, setModels] = useState<AIModel[]>(
    cachedModels || []
  );
  const [loading, setLoading] = useState<boolean>(!cachedModels);

  const fetchAllModels = useCallback(async (force = false) => {
    if (!force && cachedModels && cachedModels.length > 0) {
      setModels(cachedModels);
      setLoading(false);
      return;
    }

    setLoading(true);

    if (isFetching && fetchPromise) {
      try {
        const m = await fetchPromise;
        setModels(m);
      } catch (e) {
        console.error("Error waiting for AI models fetch", e);
      } finally {
        setLoading(false);
      }
      return;
    }

    isFetching = true;
    fetchPromise = (async () => {
      try {
        const reqHeaders: Record<string, string> = {
          "Content-Type": "application/json",
        };
        const sonikoma_token =
          localStorage.getItem("sonikoma_token") ||
          sessionStorage.getItem("sonikoma_token");
        if (sonikoma_token) {
          reqHeaders["Authorization"] = `Bearer ${sonikoma_token}`;
        }

        // 1. Fetch backend health to see which .env API keys are active
        let env: Record<string, boolean> = {};
        try {
          const healthData = await api.checkHealth();
          env = healthData.env || {};
        } catch {
          // fallback
        }

        const availableProviders: { id: string; name: string }[] = [];
        if (env.GEMINI_API_KEY) {
          availableProviders.push({ id: "gemini", name: "Google" });
        }
        if (env.OPENAI_API_KEY) {
          availableProviders.push({ id: "openai", name: "OpenAI" });
        }
        if (env.ANTHROPIC_API_KEY) {
          availableProviders.push({ id: "anthropic", name: "Anthropic" });
        }
        if (env.GROQ_API_KEY) {
          availableProviders.push({ id: "groq", name: "Groq" });
        }
        if (env.DEEPSEEK_API_KEY) {
          availableProviders.push({ id: "deepseek", name: "DeepSeek" });
        }
        if (env.ELEVENLABS_API_KEY) {
          availableProviders.push({ id: "elevenlabs", name: "ElevenLabs" });
        }
        if (env.DEEPL_API_KEY) {
          availableProviders.push({ id: "deepl", name: "DeepL" });
        }
        if (env.HUGGINGFACE_API_KEY) {
          availableProviders.push({ id: "huggingface", name: "Hugging Face" });
        }

        // 2. Query live API for .env-configured providers
        let aggregatedLiveModels: AIModel[] = [];

        for (const provider of availableProviders) {
          try {
            const res = await fetch("/api/v1/ai/list-models", {
              method: "POST",
              headers: reqHeaders,
              body: JSON.stringify({
                provider: provider.id,
              }),
            });

            if (res.ok) {
              const data = await res.json();
              if (
                data.success &&
                Array.isArray(data.models) &&
                data.models.length > 0
              ) {
                const liveMapped: AIModel[] = data.models
                  .filter((m: any) => {
                    const name = (m.name || "").toLowerCase();
                    // Exclude raw embeddings or internal experimental models
                    if (
                      name.includes("embedding") ||
                      name.includes("bimodal") ||
                      name.includes("aqa")
                    ) {
                      return false;
                    }
                    return true;
                  })
                  .map((m: any) => ({
                    id: m.name,
                    name: m.displayName || m.name,
                    type:
                      provider.id === "huggingface"
                        ? ("open-source" as const)
                        : ("paid" as const),
                    provider: provider.name,
                    category:
                      m.category ||
                      (provider.id === "gemini"
                        ? "Vision & Multimodal"
                        : "Text & Reasoning"),
                    context_window:
                      m.inputTokenLimit ||
                      (m.name.includes("pro") ? 2097152 : 1048576),
                    max_output_tokens: m.outputTokenLimit || 8192,
                    speed_rating:
                      m.name.includes("flash") || m.name.includes("mini")
                        ? "Ultra Fast (<300ms)"
                        : "Standard",
                    capabilities:
                      m.name.includes("flash") ||
                      m.name.includes("pro") ||
                      m.name.includes("4o") ||
                      m.name.includes("vision") ||
                      m.name.includes("sonnet")
                        ? ["vision", "json_mode", "streaming"]
                        : ["json_mode", "streaming"],
                  }));

                aggregatedLiveModels = [...aggregatedLiveModels, ...liveMapped];
              }
            }
          } catch (err) {
            console.warn(
              `Failed to dynamically list models for ${provider.id}`,
              err
            );
          }
        }

        if (aggregatedLiveModels.length === 0) {
          try {
            const res = await fetch("/api/v1/ai/models");
            if (res.ok) {
              const data = await res.json();
              if (data.success && Array.isArray(data.models_breakdown)) {
                aggregatedLiveModels = data.models_breakdown.map((m: any) => ({
                  id: m.id,
                  name: m.name,
                  type: (m.free_tier || m.is_free_tier ? "free" : "paid") as "free" | "paid",
                  provider: m.provider,
                  category: m.category || "General AI",
                  context_window: 1048576,
                  max_output_tokens: 8192,
                  speed_rating: m.speed_rating || "Standard",
                  capabilities: m.capabilities || ["text"],
                }));
              }
            }
          } catch (e) {
            console.warn("Failed to fetch fallback catalog from /api/v1/ai/models", e);
          }
        }

        cachedModels = aggregatedLiveModels;
        return aggregatedLiveModels;
      } catch (err) {
        console.error(
          "Failed to load live AI models from backend .env configuration",
          err
        );
        return [];
      } finally {
        isFetching = false;
        fetchPromise = null;
      }
    })();

    const finalModels = await fetchPromise;
    setModels(finalModels);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAllModels();
  }, [fetchAllModels]);

  const refetchModels = async () => {
    cachedModels = null;
    await fetchAllModels(true);
  };

  const visionModels = useMemo(
    () =>
      models.filter(
        (m) =>
          m.capabilities?.includes("vision") ||
          m.id.includes("flash") ||
          m.id.includes("pro") ||
          m.id.includes("4o") ||
          m.id.includes("sonnet")
      ),
    [models]
  );

  const textModels = useMemo(
    () => models.filter((m) => !m.capabilities?.includes("high_res_image")),
    [models]
  );

  const modelsByProvider = useMemo(() => {
    const map: Record<string, AIModel[]> = {};
    for (const m of models) {
      const p = m.provider || "Other";
      if (!map[p]) map[p] = [];
      map[p].push(m);
    }
    return map;
  }, [models]);

  return {
    models,
    loading,
    refetchModels,
    visionModels,
    textModels,
    modelsByProvider,
  };
}
