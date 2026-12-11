import { apiRequest } from "@/shared/api/client/request";
import { FetchClient } from "@/shared/api/types";

export const getTextStudioStatus = (fetchFn: FetchClient) =>
  apiRequest(fetchFn, "/api/v1/text/status", { method: "GET" });

// Layer 1: OCR Extraction
export const extractPanelOcr = (
  fetchFn: FetchClient,
  payload: {
    image_url?: string;
    image_base64?: string;
    engine?: string;
    model?: string;
    min_confidence?: number;
    filter_sfx?: boolean;
    reading_direction?: string;
  }
) =>
  apiRequest(fetchFn, "/api/v1/text/ocr/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const uploadPanelOcr = async (
  fetchFn: FetchClient,
  file: File,
  params?: { engine?: string; reading_direction?: string; min_confidence?: number }
) => {
  const form = new FormData();
  form.append("file", file);
  if (params?.engine) form.append("engine", params.engine);
  if (params?.reading_direction) form.append("reading_direction", params.reading_direction);
  if (params?.min_confidence !== undefined) {
    form.append("min_confidence", String(params.min_confidence));
  }
  const res = await fetchFn("/api/v1/text/ocr/upload", {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error(`OCR upload failed (${res.status})`);
  return res.json();
};

// Layer 2: Translation & Persistent Glossary
export const listSeriesGlossaries = (fetchFn: FetchClient) =>
  apiRequest(fetchFn, "/api/v1/text/glossaries", { method: "GET" });

export const getSeriesGlossary = (fetchFn: FetchClient, seriesId: string) =>
  apiRequest(fetchFn, `/api/v1/text/glossary/${encodeURIComponent(seriesId)}`, {
    method: "GET",
  });

export const saveSeriesGlossary = (
  fetchFn: FetchClient,
  seriesId: string,
  payload: {
    series_id: string;
    character_names: Record<string, string>;
    locations: Record<string, string>;
    power_ranks: Record<string, string>;
    pronouns: Record<string, string>;
    custom_terms: Record<string, string>;
  }
) =>
  apiRequest(fetchFn, `/api/v1/text/glossary/${encodeURIComponent(seriesId)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const translateTextWithGlossary = (
  fetchFn: FetchClient,
  payload: {
    text?: string;
    lines?: Array<{ id?: number | string; text: string }>;
    target_lang?: string;
    source_lang?: string;
    tone?: string;
    series_id?: string;
    story_context?: string;
    model?: string;
  }
) =>
  apiRequest(fetchFn, "/api/v1/text/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

// Layer 3: Scriptwriting & TTS Shaping
export const generateTextRecapScript = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/text/script/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const shapeTextScript = (
  fetchFn: FetchClient,
  payload: { script: string; max_words_per_beat?: number; words_per_second?: number }
) =>
  apiRequest(fetchFn, "/api/v1/text/script/shape", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

// Layer 4: Bubble Cleaning & Typesetting
export const getTypesetFonts = (fetchFn: FetchClient) =>
  apiRequest(fetchFn, "/api/v1/text/typeset/fonts", { method: "GET" });

export const cleanAndTypesetPanelImage = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/text/typeset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

// Layer 5: Subtitles (.srt / .ass) & FFmpeg Burn-In
export const generateTextSubtitles = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/text/subtitles/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const burnTextSubtitlesIntoVideo = (
  fetchFn: FetchClient,
  payload: { video_url: string; subtitle_url: string }
) =>
  apiRequest(fetchFn, "/api/v1/text/subtitles/burn", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

// Layer 6: Metadata Packaging
export const generateTextPackagingMetadata = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/text/metadata/package", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
