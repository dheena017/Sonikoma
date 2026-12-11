import { apiRequest } from "@/shared/api/client/request";
import { FetchClient } from "@/shared/api/types";

export interface VoiceCatalogItem {
  id: string;
  name: string;
  provider: "kokoro" | "edge_tts" | string;
  provider_label: string;
  gender: string;
  lang: string;
  lang_code: string;
  license: string;
  ready: string;
}

export const getAudioStatus = (fetchFn: FetchClient) =>
  apiRequest(fetchFn, "/api/v1/audio/status", { method: "GET" });

export const getAudioVoices = (
  fetchFn: FetchClient,
  params?: { provider?: string; language?: string; gender?: string }
) => {
  const qs = new URLSearchParams();
  if (params?.provider) qs.set("provider", params.provider);
  if (params?.language) qs.set("language", params.language);
  if (params?.gender) qs.set("gender", params.gender);
  const query = qs.toString();
  return apiRequest(
    fetchFn,
    `/api/v1/audio/voices${query ? `?${query}` : ""}`,
    { method: "GET" }
  );
};

export const downloadKokoroModels = (fetchFn: FetchClient, force = false) =>
  apiRequest(fetchFn, `/api/v1/audio/models/download?force=${force}`, {
    method: "POST",
  });

export const synthesizeVoice = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/voice/synthesize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const batchSynthesizeVoice = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/voice/batch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const previewAudioVoice = (
  fetchFn: FetchClient,
  payload: { voice: string; engine?: string; text?: string }
) =>
  apiRequest(fetchFn, "/api/v1/audio/voice/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const paceAudioScript = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/acting/pace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const editCloudActing = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/acting/edit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const getMasteringPresets = (fetchFn: FetchClient) =>
  apiRequest(fetchFn, "/api/v1/audio/master/presets", { method: "GET" });

export const masterAudioTrack = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/master", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const getSfxLibrary = (fetchFn: FetchClient) =>
  apiRequest(fetchFn, "/api/v1/audio/sfx/library", { method: "GET" });

export const searchSfxSources = (
  fetchFn: FetchClient,
  payload: { query: string; cc0_only?: boolean; page_size?: number }
) =>
  apiRequest(fetchFn, "/api/v1/audio/sfx/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const importSfxFromUrl = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/sfx/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const uploadSfxFile = async (
  fetchFn: FetchClient,
  file: File,
  meta?: { name?: string; source?: string; license?: string; author?: string }
) => {
  const form = new FormData();
  form.append("file", file);
  if (meta?.name) form.append("name", meta.name);
  if (meta?.source) form.append("source", meta.source);
  if (meta?.license) form.append("license", meta.license);
  if (meta?.author) form.append("author", meta.author);
  const res = await fetchFn("/api/v1/audio/sfx/upload", {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error(`SFX upload failed (${res.status})`);
  return res.json();
};

export const generateSfxClip = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/sfx/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const getBgmLibrary = (fetchFn: FetchClient) =>
  apiRequest(fetchFn, "/api/v1/audio/bgm/library", { method: "GET" });

export const uploadBgmFile = async (
  fetchFn: FetchClient,
  file: File,
  meta?: {
    title?: string;
    source?: string;
    license?: string;
    credit_text?: string;
    mood?: string;
  }
) => {
  const form = new FormData();
  form.append("file", file);
  if (meta?.title) form.append("title", meta.title);
  if (meta?.source) form.append("source", meta.source);
  if (meta?.license) form.append("license", meta.license);
  if (meta?.credit_text !== undefined) form.append("credit_text", meta.credit_text);
  if (meta?.mood) form.append("mood", meta.mood);
  const res = await fetchFn("/api/v1/audio/bgm/upload", {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error(`BGM upload failed (${res.status})`);
  return res.json();
};

export const generateCloudBgm = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/bgm/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const mixAudioTracks = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/mix", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const alignWaveformTiming = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/sync/waveform-timing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const getAudioStudioSettings = (fetchFn: FetchClient) =>
  apiRequest(fetchFn, "/api/v1/audio/settings", { method: "GET" });

export const saveAudioStudioSettings = (fetchFn: FetchClient, payload: any) =>
  apiRequest(fetchFn, "/api/v1/audio/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const getProjectAttributions = (
  fetchFn: FetchClient,
  projectId: string
) =>
  apiRequest(
    fetchFn,
    `/api/v1/audio/project/${encodeURIComponent(projectId)}/attributions`,
    { method: "GET" }
  );
