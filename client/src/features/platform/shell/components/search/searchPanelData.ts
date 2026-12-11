import type React from "react";
import {
  LayoutDashboard,
  FolderOpen,
  Layers,
  Film,
  Workflow,
  Sparkles,
  Bot,
  Image as ImageIcon,
  Languages,
  Youtube,
  Volume2,
  Bell,
  User,
  Settings,
} from "lucide-react";

export type SearchFilterCategory =
  | "all"
  | "projects"
  | "ai_series"
  | "panels"
  | "models"
  | "tools";

export type SearchSortMode = "relevance" | "newest" | "richness" | "title";

export type SearchBadgeTone = "blue" | "emerald" | "amber" | "neutral";

export interface SearchResultAction {
  id: string;
  label: string;
  icon?: React.ElementType;
  shortcut?: string;
  variant?: "primary" | "secondary";
  onClick: () => void;
}

export interface SearchResultMetadataMetric {
  label: string;
  value: string;
  tone?: SearchBadgeTone;
}

export interface SearchResultItem {
  id: string;
  category: Exclude<SearchFilterCategory, "all">;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  badge?: string;
  badgeTone?: SearchBadgeTone;
  imageUrl?: string;
  sourceUrl?: string;
  score: number;
  timestampMs: number;
  richnessCount: number;
  projectId?: string;
  isFavorite?: boolean;
  isActiveContext?: boolean;
  previewKind: Exclude<SearchFilterCategory, "all">;
  previewSubtitle?: string;
  previewDescription?: string;
  previewMetrics: SearchResultMetadataMetric[];
  previewTags?: string[];
  primaryActionLabel: string;
  quickActions?: SearchResultAction[];
  onSelect: () => void;
}

export const BADGE_CLASSES: Record<SearchBadgeTone, string> = {
  blue: "bg-[#3B82F6]/15 text-[#93C5FD] border-[#3B82F6]/35",
  emerald: "bg-[#10B981]/15 text-[#34D399] border-[#10B981]/35",
  amber: "bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/35",
  neutral: "bg-[#222222] text-neutral-300 border-[#2F2F2F]",
};

export const CATEGORY_LABELS: Record<
  Exclude<SearchFilterCategory, "all">,
  string
> = {
  projects: "Projects",
  ai_series: "AI Series",
  panels: "Storyboard Panels",
  models: "AI Engines",
  tools: "Studio Tools",
};

export const OPERATOR_HINTS: {
  prefix: string;
  label: string;
  category: Exclude<SearchFilterCategory, "all">;
  description: string;
}[] = [
  {
    prefix: "@proj",
    label: "@proj",
    category: "projects",
    description: "Filter projects",
  },
  {
    prefix: "@series",
    label: "@series",
    category: "ai_series",
    description: "Filter AI series",
  },
  {
    prefix: "@panel",
    label: "@panel",
    category: "panels",
    description: "Filter dialogue & panels",
  },
  {
    prefix: "@model",
    label: "@model",
    category: "models",
    description: "Filter AI engines",
  },
  {
    prefix: ">",
    label: ">",
    category: "tools",
    description: "Jump to workspace",
  },
];

const OPERATOR_PREFIX_MAP: {
  pattern: RegExp;
  category: Exclude<SearchFilterCategory, "all">;
  label: string;
}[] = [
  { pattern: /^@(proj|projects?)(?:\s+|$)/i, category: "projects", label: "Projects" },
  { pattern: /^@(series|ai)(?:\s+|$)/i, category: "ai_series", label: "AI Series" },
  { pattern: /^(?:@panels?|#panel\s*|#)/i, category: "panels", label: "Panels" },
  { pattern: /^@(models?|engines?)(?:\s+|$)/i, category: "models", label: "AI Engines" },
  { pattern: /^(?:@go\s+|@tools?\s+|>\s*)/i, category: "tools", label: "Workspaces" },
];

export interface ParsedSearchQuery {
  operatorCategory: Exclude<SearchFilterCategory, "all"> | null;
  operatorLabel: string | null;
  cleanQuery: string;
}

export function parseSearchQuery(rawQuery: string): ParsedSearchQuery {
  const trimmed = rawQuery.trimStart();
  for (const entry of OPERATOR_PREFIX_MAP) {
    const match = trimmed.match(entry.pattern);
    if (match) {
      return {
        operatorCategory: entry.category,
        operatorLabel: entry.label,
        cleanQuery: trimmed.slice(match[0].length).trim(),
      };
    }
  }
  return {
    operatorCategory: null,
    operatorLabel: null,
    cleanQuery: rawQuery.trim(),
  };
}

/**
 * Multi-signal relevance scoring supporting prefix, word-boundary, and multi-token search.
 */
export function computeSearchScore(
  query: string,
  primary: string,
  secondary: string = "",
  tertiary: string = "",
  bonus: number = 0
): number {
  const q = query.trim().toLowerCase();
  if (!q) return 100 + bonus;

  const p = primary.toLowerCase();
  const s = secondary.toLowerCase();
  const t = tertiary.toLowerCase();

  if (p === q) return 1000 + bonus;
  if (p.startsWith(q)) return 850 + bonus;
  if (p.includes(` ${q}`)) return 700 + bonus;
  if (p.includes(q)) return 550 + bonus;
  if (s.includes(q)) return 320 + bonus;
  if (t.includes(q)) return 220 + bonus;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    const combined = `${p} ${s} ${t}`;
    const allMatch = tokens.every((tok) => combined.includes(tok));
    if (allMatch) return 260 + bonus;
  }

  return 0;
}

export function getProjectStatusTone(status?: string): SearchBadgeTone {
  const normalized = (status || "ready").toLowerCase();
  if (normalized === "ready" || normalized === "completed" || normalized === "active") {
    return "emerald";
  }
  if (normalized === "processing" || normalized === "generating" || normalized === "running") {
    return "amber";
  }
  if (normalized === "pending" || normalized === "draft" || normalized === "idle") {
    return "neutral";
  }
  return "blue";
}

export interface WorkspaceSearchEntry {
  title: string;
  subtitle: string;
  description: string;
  route: string;
  icon: React.ElementType;
  badge: string;
  section: string;
  capabilities: string[];
}

export const WORKSPACE_SEARCH_CATALOG: WorkspaceSearchEntry[] = [
  {
    title: "Studio Dashboard",
    subtitle: "Overview metrics, recent series & quick actions",
    description:
      "Main workspace command dashboard displaying recent projects, AI series runs, render telemetry, and direct launch cards.",
    route: "/dashboard",
    icon: LayoutDashboard,
    badge: "Home",
    section: "Platform",
    capabilities: ["Telemetry", "Recent Projects", "Quick Launch"],
  },
  {
    title: "Projects Library",
    subtitle: "Browse, organize, and manage comic & AI series projects",
    description:
      "Full library manager to inspect panel counts, import sources, filter statuses, star favorites, and activate studio sessions.",
    route: "/projects",
    icon: FolderOpen,
    badge: "Library",
    section: "Platform",
    capabilities: ["Filter & Sort", "Favorites", "Batch Manage"],
  },
  {
    title: "Webtoon & Manga Scraper",
    subtitle: "Extract chapters, panels & speech bubbles from URLs or files",
    description:
      "Multi-source extraction pipeline supporting chapter URLs and image bundles with automatic panel detection and cleanup.",
    route: "/scraper",
    icon: Layers,
    badge: "Scraper",
    section: "Production",
    capabilities: ["URL Import", "Panel Extract", "Bubble OCR"],
  },
  {
    title: "Storyboard Director Studio",
    subtitle: "Multi-panel comic timeline, voiceover & motion editor",
    description:
      "Frame-accurate timeline studio for editing panel scripts, camera motion, TTS voiceovers, captions, and MP4 export.",
    route: "/scraper/editor",
    icon: Film,
    badge: "Workspace",
    section: "Production",
    capabilities: ["Timeline", "Camera Motion", "TTS Narration", "Export"],
  },
  {
    title: "Audio Studio (6-Layer Master)",
    subtitle: "Kokoro-82M voiceover, Pedalboard EQ, -14 LUFS & FFmpeg ducking",
    description:
      "Commercial-safe 6-layer audio production workspace for voice synthesis, acting pacing, denoising, SFX, BGM, and sidechain mixing.",
    route: "/creative-suite/audio-studio",
    icon: Sparkles,
    badge: "Audio Studio",
    section: "Creative Suite",
    capabilities: ["Kokoro-82M", "Pedalboard", "-14 LUFS", "FFmpeg Ducking"],
  },
  {
    title: "AI Models (Profile Preferences)",
    subtitle: "Configure one clean AI model per studio capability",
    description:
      "Inspect .env API readiness and assign one dedicated AI model for each task across Audio, Vision, Diffusion, Video, and SEO.",
    route: "/profile?tab=ai-models",
    icon: Workflow,
    badge: "Profile",
    section: "Account & Settings",
    capabilities: ["Single Model", ".env Status", "All Tasks"],
  },
  {
    title: "AI Series Studio",
    subtitle: "Generate characters, chapters & storylines with AI",
    description:
      "Long-form generative story workshop featuring Character DNA vaults, world bibles, multi-session chapters, and interactive panels.",
    route: "/creative-suite/ai-series",
    icon: Sparkles,
    badge: "Creative",
    section: "Creative Suite",
    capabilities: ["Character DNA", "World Bible", "Chapter Gen"],
  },
  {
    title: "AI Creative Agent",
    subtitle: "Autonomous end-to-end comic-to-video pipeline orchestrator",
    description:
      "Automated agent workflow that scrapes or plans story beats, voices dialogue, applies motion, and prepares publishable video.",
    route: "/creative-suite/agent",
    icon: Bot,
    badge: "Agent",
    section: "Creative Suite",
    capabilities: ["Auto Pipeline", "Multi-Step Agent", "YouTube Ready"],
  },
  {
    title: "YouTube Thumbnail Studio",
    subtitle: "Create high-CTR 16:9 thumbnails & title hooks",
    description:
      "Compose high-contrast comic & anime YouTube thumbnails with typography overlays, character framing, and title ideation.",
    route: "/creative-suite/thumbnails",
    icon: ImageIcon,
    badge: "Creative",
    section: "Creative Suite",
    capabilities: ["16:9 Canvas", "AI Visuals", "CTR Hooks"],
  },
  {
    title: "Translation Studio",
    subtitle: "Translate comic dialogue & speech bubbles inside the Editor",
    description:
      "Batch-translate comic dialogue, narration, and scene descriptions directly inside the Workspace Editor while syncing per panel.",
    route: "/scraper/editor?tab=translation",
    icon: Languages,
    badge: "Editor Tool",
    section: "Workspace Editor",
    capabilities: ["Multi-Language", "Panel Sync", "Batch Script"],
  },
  {
    title: "Multi-Platform Publisher",
    subtitle: "Publish Shorts and videos to connected channels",
    description:
      "Monitor channel uploads, metadata tags, scheduled publishing queues, and performance telemetry across connected YouTube channels.",
    route: "/creative-suite/youtube",
    icon: Youtube,
    badge: "Publish",
    section: "Distribution",
    capabilities: ["Channel Auth", "Publish Queue", "Metadata"],
  },
  {
    title: "Studio Settings & Audio",
    subtitle: "Render output, TTS voices, BGM mix & AI crop tuning",
    description:
      "Unified studio configuration for aspect ratios, voice casting, BGM ducking, panel segmentation, and presets.",
    route: "/scraper/editor?tab=settings&section=audio",
    icon: Volume2,
    badge: "Audio",
    section: "Production",
    capabilities: ["Voice Casting", "BGM Ducking", "SFX Gain"],
  },
  {
    title: "Notifications Center",
    subtitle: "View completed renders, alerts & job activity",
    description:
      "Real-time audit feed of background scrape jobs, video exports, series builds, and platform system notices.",
    route: "/notifications",
    icon: Bell,
    badge: "Alerts",
    section: "Platform",
    capabilities: ["Render Logs", "Job Status", "System Notices"],
  },
  {
    title: "Creator Profile & Security",
    subtitle: "Manage account details, preferences, sessions & 2FA",
    description:
      "Review studio identity, workspace visual preferences, active login sessions, security status, and creator portfolio metrics.",
    route: "/profile",
    icon: User,
    badge: "Profile",
    section: "Account",
    capabilities: ["Preferences", "2FA Security", "Sessions"],
  },
  {
    title: "Account Settings",
    subtitle: "Update profile metadata, password & workspace preferences",
    description:
      "Modify display name, avatar, email security credentials, notification rules, and default studio behavior.",
    route: "/settings/account",
    icon: Settings,
    badge: "Settings",
    section: "Account",
    capabilities: ["Credentials", "Avatar", "Defaults"],
  },
];

const RECENT_SEARCHES_KEY = "sonikoma_recent_searches";
const MAX_RECENT_SEARCHES = 6;

export function readRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(query: string): string[] {
  const clean = query.trim();
  if (clean.length < 2) return readRecentSearches();
  const next = [
    clean,
    ...readRecentSearches().filter((q) => q.toLowerCase() !== clean.toLowerCase()),
  ].slice(0, MAX_RECENT_SEARCHES);
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function removeRecentSearch(query: string): string[] {
  const next = readRecentSearches().filter(
    (q) => q.toLowerCase() !== query.trim().toLowerCase()
  );
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {}
}
