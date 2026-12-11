export type StudioLayerTab =
  | "voiceover"
  | "acting"
  | "mastering"
  | "sfx"
  | "bgm"
  | "mix";

export type MasteringPresetId =
  | "studio_host"
  | "flashback"
  | "inner_monologue"
  | "phone_call"
  | "raw_flat";

export type MixExportFormat = "aac" | "wav" | "mp3" | "opus";

export interface MasteringPresetInfo {
  id: MasteringPresetId;
  name: string;
  description: string;
  highpass_hz: number;
  low_shelf_db: number;
  presence_db: number;
  limiter_ceiling_db: number;
}

export interface SfxLibraryItem {
  id: string;
  name: string;
  source: string;
  license: string;
  author?: string;
  requires_attribution?: boolean;
  tags: string[];
  audio_url: string;
  duration: number;
}

export interface TimelineSfxCue {
  id: string;
  name: string;
  audio_url: string;
  offset_ms: number;
  gain_db: number;
  license?: string;
  author?: string;
  source?: string;
}

export interface BgmLibraryItem {
  id: string;
  title: string;
  source: string;
  license: string;
  credit_text: string;
  mood?: string;
  audio_url: string;
  duration: number;
}
