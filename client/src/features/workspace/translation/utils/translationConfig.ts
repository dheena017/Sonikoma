import { GeneratedPanel } from "@/shared/types";

export type TranslationScope = "dialogue" | "narrator" | "narrative";

export const TRANSLATION_LANGUAGES = [
  { value: "Spanish", label: "Spanish", description: "Español · Neutral Spanish", bcp47: "es-ES" },
  { value: "Japanese", label: "Japanese", description: "日本語 · Authentic manga", bcp47: "ja-JP" },
  { value: "Korean", label: "Korean", description: "한국어 · Authentic webtoon", bcp47: "ko-KR" },
  { value: "Chinese", label: "Chinese", description: "简体中文 · Manhua style", bcp47: "zh-CN" },
  { value: "French", label: "French", description: "Français · Standard French", bcp47: "fr-FR" },
  { value: "German", label: "German", description: "Deutsch · Standard German", bcp47: "de-DE" },
  { value: "Tamil", label: "Tamil", description: "தமிழ் · Native dialogue", bcp47: "ta-IN" },
  { value: "Hindi", label: "Hindi", description: "हिन्दी · Devanagari script", bcp47: "hi-IN" },
  { value: "Portuguese", label: "Portuguese", description: "Português · BR/PT style", bcp47: "pt-BR" },
  { value: "Italian", label: "Italian", description: "Italiano · Standard Italian", bcp47: "it-IT" },
  { value: "Russian", label: "Russian", description: "Русский · Standard Russian", bcp47: "ru-RU" },
  { value: "Arabic", label: "Arabic", description: "العربية · Modern standard", bcp47: "ar-SA" },
  { value: "Indonesian", label: "Indonesian", description: "Bahasa Indonesia", bcp47: "id-ID" },
  { value: "Vietnamese", label: "Vietnamese", description: "Tiếng Việt", bcp47: "vi-VN" },
  { value: "Thai", label: "Thai", description: "ไทย · Standard Thai", bcp47: "th-TH" },
  { value: "English", label: "English", description: "Standard English", bcp47: "en-US" },
] as const;

export const TRANSLATION_TONE_PRESETS = [
  { id: "natural", label: "Natural", hint: "Everyday authentic dialogue" },
  { id: "shonen", label: "Shonen", hint: "High-energy comic impact" },
  { id: "sakuga", label: "Sakuga", hint: "Dramatic & cinematic tone" },
  { id: "slang", label: "Slang", hint: "Modern street expressions" },
] as const;

export function getLanguageBcp47(langValue: string): string {
  const match = TRANSLATION_LANGUAGES.find((l) => l.value === langValue);
  return match?.bcp47 || "en-US";
}

export function getPanelTrackText(
  panel: GeneratedPanel | undefined,
  scope: TranslationScope
): string {
  if (!panel) return "";
  if (scope === "dialogue") return panel.speech_text || "";
  if (scope === "narrator") return panel.narrative || "";
  return panel.visual_description || "";
}

export function applyTrackTextToPanel(
  panel: GeneratedPanel,
  scope: TranslationScope,
  value: string
): GeneratedPanel {
  if (scope === "dialogue") return { ...panel, speech_text: value };
  if (scope === "narrator") return { ...panel, narrative: value };
  return { ...panel, visual_description: value };
}

export function getTrackLabel(scope: TranslationScope): string {
  if (scope === "dialogue") return "Dialogue";
  if (scope === "narrator") return "Narrator";
  return "Scene";
}

export function getTranslationDraftKey(
  panel: GeneratedPanel | undefined,
  idx: number,
  scope: TranslationScope,
  lang: string
): string {
  const idPart = panel?.id !== undefined ? String(panel.id) : `idx-${idx}`;
  return `${idPart}::${scope}::${lang}`;
}
