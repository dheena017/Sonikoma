export type TextLayerTab =
  | "ocr"
  | "translation"
  | "scriptwriting"
  | "typesetting"
  | "subtitles"
  | "metadata";

export interface OcrTextBlock {
  order: number;
  text: string;
  confidence: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  kind?: "dialogue" | "narration" | "sfx" | string;
  speaker?: string;
}

export interface SeriesGlossaryData {
  series_id: string;
  character_names: Record<string, string>;
  locations: Record<string, string>;
  power_ranks: Record<string, string>;
  pronouns: Record<string, string>;
  custom_terms: Record<string, string>;
}

export interface ScriptBeatItem {
  index: number;
  scene_tag: string;
  pause_before_sec: number;
  text: string;
  word_count: number;
  start_sec: number;
  end_sec: number;
  duration_sec: number;
}

export interface SubtitleSegmentItem {
  index: number;
  text: string;
  start: number;
  end: number;
  scene_tag?: string;
  words?: Array<{ word: string; start: number; end: number }>;
}

export interface MetadataPackageResult {
  titles: string[];
  primary_title: string;
  thumbnail_text: string;
  chapters: Array<{ timestamp: string; label: string }>;
  description: string;
  tags: string[];
  provider?: string;
  model?: string;
}
