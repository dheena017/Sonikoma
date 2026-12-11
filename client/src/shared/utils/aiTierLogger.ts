/**
 * Single-Model Task Execution Tracker & Logger (No 3-Tier Cascades)
 */

const DEFAULT_MODELS: Record<string, string> = {
  panel_analysis: "gemini-3.8-flash",
  batch_panel_analysis: "gemini-3.8-flash",
  storyboard_narrative: "gemini-3.8-flash",
  series_arc: "gemini-3.8-flash",
  manhwa_diffusion: "flux-anime",
  comic_diffusion: "stable-diffusion",
  anime_video: "tooncrafter",
  image_diffusion: "flux-anime",
  speech_synthesis: "kokoro-82m-int8",
  acting_emotion: "local-pacing-engine",
  audio_mastering: "pedalboard-ffmpeg-master",
  sfx_audio: "freesound-cc0",
  bgm_music: "elevenmusic-import",
  translate: "gemini-3.8-flash",
  character_persona: "gemini-3.8-flash",
  seo_optimization: "gemini-3.8-flash",
  smart_crop: "gemini-3.8-flash",
  copyright_scrubber: "gemini-3.8-flash",
  thumbnail_generation: "flux-anime",
};

export function resolveTaskModel(taskKey: string): string {
  const normKey = taskKey.toLowerCase().replace(/[-\s]/g, "_");
  const fallback = DEFAULT_MODELS[normKey] || "gemini-3.8-flash";

  try {
    const raw =
      typeof window !== "undefined"
        ? localStorage.getItem("sonikoma_ai_routing_custom")
        : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const match = parsed.find((r: any) => {
          const rKey = (r.task || "").toLowerCase().replace(/[-\s]/g, "_");
          return rKey === normKey || r.name?.toLowerCase() === normKey;
        });
        return match?.model || match?.primary_model || fallback;
      }
      if (parsed && typeof parsed === "object") {
        const val = parsed[normKey] ?? parsed[taskKey];
        if (typeof val === "string" && val.trim()) return val.trim();
      }
    }
  } catch {
    // Ignore localStorage parse errors
  }

  return fallback;
}

export function logAITaskCascade(
  taskName: string,
  options?: {
    taskKey?: string;
    requestedModel?: string;
    details?: string;
  }
): { primary: string } {
  const key = options?.taskKey || taskName;
  const activeModel = options?.requestedModel || resolveTaskModel(key);
  console.log(
    `%c[AI Model]%c "${taskName}" -> %c${activeModel}%c${
      options?.details ? ` (${options.details})` : ""
    }`,
    "color: #3b82f6; font-weight: bold;",
    "color: inherit;",
    "color: #10b981; font-weight: bold;",
    "color: inherit;"
  );
  return { primary: activeModel };
}

export function logAITaskCompletion(
  taskName: string,
  meta?: {
    model?: string;
    latency_ms?: number;
  }
): void {
  const model = meta?.model || "active model";
  const latStr = meta?.latency_ms ? ` in ${meta.latency_ms}ms` : "";
  console.log(
    `%c[AI Completed]%c "${taskName}" resolved via %c${model}%c${latStr}`,
    "color: #10b981; font-weight: bold;",
    "color: inherit;",
    "color: #38bdf8; font-weight: bold;",
    "color: inherit;"
  );
}
