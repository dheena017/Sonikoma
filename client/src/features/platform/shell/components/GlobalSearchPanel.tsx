import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import {
  Search,
  BookOpen,
  Sparkles,
  Volume2,
  ArrowRight,
  Cpu,
  X,
  MessageSquare,
  Globe,
  Loader2,
  Tv,
  Swords,
  Star,
  Clock,
  SlidersHorizontal,
  Crop,
  Bot,
  Languages,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import HorizontalScrollStrip from "@/shared/ui/common/HorizontalScrollStrip";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import {
  useAIModelStore,
  isProviderConfiguredInEnv,
} from "@/features/intelligence/core/hooks/useAIModelStore";
import { FavoritesManager } from "@/features/platform/scraper/chapter-scraper/utils/FavoritesManager";
import {
  aiSeriesApi,
  AISeriesProject,
} from "@/features/intelligence/series/api/aiSeries";
import { getProxiedImageUrl, getSourceName } from "@/shared/utils";
import { timeAgo, formatDetailedTime } from "@/shared/utils/dateUtils";
import HighlightMatch from "./search/HighlightMatch";
import SearchPreviewPane from "./search/SearchPreviewPane";
import {
  BADGE_CLASSES,
  CATEGORY_LABELS,
  SearchFilterCategory,
  SearchResultItem,
  SearchSortMode,
  WORKSPACE_SEARCH_CATALOG,
  clearRecentSearches,
  computeSearchScore,
  getProjectStatusTone,
  parseSearchQuery,
  readRecentSearches,
  removeRecentSearch,
  saveRecentSearch,
} from "./search/searchPanelData";

export interface GlobalSearchPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRoute?: (route: string) => void;
  initialQuery?: string;
}

const FILTER_ORDER: SearchFilterCategory[] = [
  "all",
  "projects",
  "ai_series",
  "panels",
  "tools",
  "models",
];

const SORT_LABELS: Record<SearchSortMode, string> = {
  relevance: "Recommended",
  newest: "Newest",
  richness: "Most Content",
  title: "A–Z",
};

const SORT_ORDER: SearchSortMode[] = [
  "relevance",
  "newest",
  "richness",
  "title",
];

const CATEGORY_OVERVIEW_CAP: Record<
  Exclude<SearchFilterCategory, "all">,
  number
> = {
  projects: 4,
  ai_series: 4,
  panels: 4,
  tools: 4,
  models: 4,
};

function formatTitleCase(value: string): string {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function readFavoriteProjectIds(): string[] {
  try {
    const saved = localStorage.getItem("sonikoma_favorite_projects");
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const GlobalSearchPanel: React.FC<GlobalSearchPanelProps> = ({
  isOpen,
  onClose,
  onSelectRoute,
  initialQuery = "",
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [selectedFilter, setSelectedFilter] =
    useState<SearchFilterCategory>("all");
  const [sortMode, setSortMode] = useState<SearchSortMode>("relevance");
  const [onlyEnvReadyModels, setOnlyEnvReadyModels] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [dbProjects, setDbProjects] = useState<any[]>([]);
  const [aiSeriesList, setAiSeriesList] = useState<AISeriesProject[]>([]);
  const [favoriteProjectIds, setFavoriteProjectIds] = useState<string[]>(
    readFavoriteProjectIds
  );
  const [recentSearches, setRecentSearches] =
    useState<string[]>(readRecentSearches);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [hydratingProjectId, setHydratingProjectId] = useState<string | null>(
    null
  );
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeProjectData = useProjectStore((state) => state.activeProjectData);
  const activeProjectId = useProjectStore((state) => state.activeProjectId);
  const {
    getAvailableModels,
    loadCatalogFromBackend,
    refreshConfiguredProviders,
    configuredProviders,
  } = useAIModelStore();

  const parsedQuery = useMemo(() => parseSearchQuery(query), [query]);
  const effectiveFilter: SearchFilterCategory =
    parsedQuery.operatorCategory || selectedFilter;
  const searchTerm = parsedQuery.cleanQuery;
  const searchLower = searchTerm.toLowerCase();

  const fetchSearchSources = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const token =
        localStorage.getItem("sonikoma_token") ||
        sessionStorage.getItem("sonikoma_token");

      const projectReq = token
        ? fetch("/api/v1/projects", {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then(async (res) => {
              if (!res.ok) return [];
              const json = await res.json();
              return (
                json.data ||
                json.projects ||
                (Array.isArray(json) ? json : [])
              );
            })
            .catch(() => [])
        : Promise.resolve([]);

      const seriesReq = token
        ? aiSeriesApi.listSeries().catch(() => [])
        : Promise.resolve([]);

      const [projects, series] = await Promise.all([projectReq, seriesReq]);
      setDbProjects(Array.isArray(projects) ? projects : []);
      setAiSeriesList(Array.isArray(series) ? series : []);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  // Hydrate live sources whenever Search Panel opens
  useEffect(() => {
    if (!isOpen) return;
    setSelectedIndex(0);
    setFailedImages({});
    setFavoriteProjectIds(readFavoriteProjectIds());
    setRecentSearches(readRecentSearches());
    loadCatalogFromBackend();
    refreshConfiguredProviders();
    void fetchSearchSources();
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 15);
    return () => clearTimeout(timer);
  }, [
    isOpen,
    loadCatalogFromBackend,
    refreshConfiguredProviders,
    fetchSearchSources,
  ]);

  // Global keyboard shortcuts while Search Panel is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.altKey && e.key >= "1" && e.key <= "6") {
        e.preventDefault();
        const tabIdx = Number(e.key) - 1;
        if (FILTER_ORDER[tabIdx]) {
          setSelectedFilter(FILTER_ORDER[tabIdx]);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  const toggleProjectFavorite = useCallback((projectId: string) => {
    setFavoriteProjectIds((prev) => {
      const updated = prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId];
      try {
        localStorage.setItem(
          "sonikoma_favorite_projects",
          JSON.stringify(updated)
        );
      } catch {}
      return updated;
    });
  }, []);

  const navigateTo = useCallback(
    (path: string, recordSearch: boolean = true) => {
      if (recordSearch && searchTerm.length >= 2) {
        setRecentSearches(saveRecentSearch(query));
      }
      onClose();
      setQuery("");
      if (onSelectRoute) {
        onSelectRoute(path);
        return;
      }
      const nav = (window as any).navigateTo;
      if (typeof nav === "function") {
        nav(path);
      } else {
        window.history.pushState({}, "", path);
        window.dispatchEvent(new Event("popstate"));
      }
    },
    [onClose, onSelectRoute, query, searchTerm.length]
  );

  const activateProjectInline = useCallback(async (projectId: string) => {
    setHydratingProjectId(projectId);
    try {
      const store = useProjectStore.getState();
      store.setActiveProjectId(projectId);
      await store.hydrateActiveProject(projectId);
    } finally {
      setHydratingProjectId(null);
    }
  }, []);

  // Build unified, scored multi-domain search index
  const allIndexedResults = useMemo<SearchResultItem[]>(() => {
    const items: SearchResultItem[] = [];
    const seenProjectIds = new Set<string>();
    const seenSeriesIds = new Set<string>();

    // Count AI series title occurrences so duplicate names clearly show timestamps
    const seriesTitleCounts = new Map<string, number>();
    aiSeriesList.forEach((s) => {
      const key = (s.title || "AI Series").trim().toLowerCase();
      seriesTitleCounts.set(key, (seriesTitleCounts.get(key) || 0) + 1);
    });

    const buildProjectItem = (
      p: any,
      isActiveCtx: boolean
    ): SearchResultItem | null => {
      const id = String(p.project_id || p.id || "");
      if (!id || seenProjectIds.has(id)) return null;
      seenProjectIds.add(id);

      const title = p.title || p.name || "Untitled Project";
      const series = p.series_name || p.series_slug || p.seriesTitle || "";
      const chapter = p.chapter_slug || "";
      const sourceName = getSourceName(p.url || "");
      const statusRaw = String(p.status || (isActiveCtx ? "active" : "ready"));
      const statusLabel = formatTitleCase(isActiveCtx ? "Active" : statusRaw);
      const statusTone = isActiveCtx ? "blue" : getProjectStatusTone(statusRaw);
      const panelsCount = isActiveCtx
        ? activeProjectData?.panels?.length ?? p.panels_count ?? 0
        : p.panels_count ?? p.panel_count ?? p.panels?.length ?? 0;
      const importedCount = p.imported_assets_count ?? 0;
      const relTime = timeAgo(p.updated_at || p.created_at);
      const timestampMs = new Date(
        p.updated_at || p.created_at || 0
      ).getTime();
      const isFav = favoriteProjectIds.includes(id);

      if (onlyFavorites && !isFav) return null;

      const bonus = (isActiveCtx ? 120 : 0) + (isFav ? 40 : 0);
      const score = computeSearchScore(
        searchLower,
        title,
        `${series} ${chapter} ${sourceName} ${statusRaw}`,
        p.genre || p.url || "",
        bonus
      );
      if (score <= 0) return null;

      const editorRoute =
        p.series_slug && p.chapter_slug
          ? `/scraper/editor/series/${encodeURIComponent(
              p.series_slug
            )}/chapters/${encodeURIComponent(p.chapter_slug)}`
          : `/scraper/editor?project_id=${encodeURIComponent(id)}`;

      const openStoryboard = () => {
        if (!isActiveCtx) {
          useProjectStore.getState().setActiveProjectId(id);
        }
        navigateTo(editorRoute);
      };

      const niceSource = sourceName !== "Source" ? sourceName : "Imported Project";
      const subtitleParts = [
        `${panelsCount} ${panelsCount === 1 ? "panel" : "panels"}`,
        importedCount > 0 ? `${importedCount} imported` : null,
        sourceName !== "Source" ? sourceName : null,
        relTime !== "Just now" ? relTime : null,
      ].filter(Boolean);

      return {
        id: `proj-${id}`,
        category: "projects",
        title,
        subtitle: subtitleParts.join(" • "),
        icon: BookOpen,
        badge: statusLabel,
        badgeTone: statusTone,
        imageUrl:
          p.cover_image ||
          p.first_panel_image ||
          p.thumbnail_url ||
          (isActiveCtx ? activeProjectData?.panels?.[0]?.image_url : undefined),
        sourceUrl: p.url,
        score,
        timestampMs,
        richnessCount: panelsCount + importedCount,
        projectId: id,
        isFavorite: isFav,
        isActiveContext: isActiveCtx,
        previewKind: "projects",
        previewSubtitle: `${niceSource}${chapter ? ` • ${chapter}` : ""}`,
        previewDescription: p.synopsis
          ? p.synopsis
          : `Contains ${panelsCount} storyboard ${
              panelsCount === 1 ? "panel" : "panels"
            }${
              importedCount > 0 ? ` and ${importedCount} imported images` : ""
            }. Ready to edit in Storyboard Studio.`,
        previewMetrics: [
          { label: "Storyboard", value: `${panelsCount} Panels`, tone: "neutral" },
          {
            label: "Assets",
            value: importedCount > 0 ? `${importedCount} Imported` : "None",
            tone: importedCount > 0 ? "blue" : "neutral",
          },
          { label: "Source", value: niceSource, tone: "neutral" },
          { label: "Updated", value: relTime || "Recently", tone: "neutral" },
        ],
        previewTags: [
          p.genre,
          isFav ? "Favorite" : null,
          isActiveCtx ? "Currently Open" : null,
        ].filter((t): t is string => Boolean(t)),
        primaryActionLabel: "Open in Storyboard Studio",
        quickActions: [
          {
            id: "qa-autocrop",
            label: "Auto-Crop Panels",
            icon: Crop,
            onClick: () => {
              useProjectStore.getState().setActiveProjectId(id);
              navigateTo("/auto-crop");
            },
          },
          {
            id: "qa-audio",
            label: "Voice & Audio",
            icon: Volume2,
            onClick: () => {
              useProjectStore.getState().setActiveProjectId(id);
              navigateTo("/scraper/editor?tab=audio-settings");
            },
          },
        ],
        onSelect: openStoryboard,
      };
    };

    // 1. Active Project + Database Projects
    if (activeProjectData?.project) {
      const item = buildProjectItem(activeProjectData.project, true);
      if (item) items.push(item);
    }

    dbProjects.forEach((p) => {
      const item = buildProjectItem(p, false);
      if (item) items.push(item);
    });

    // 1b. Saved Bookmarks
    if (!onlyFavorites) {
      try {
        const favs = FavoritesManager.getFavorites();
        favs.forEach((f) => {
          const score = computeSearchScore(
            searchLower,
            f.title,
            f.source,
            f.url,
            -10
          );
          if (score <= 0) return;

          items.push({
            id: `fav-${f.url}`,
            category: "projects",
            title: f.title,
            subtitle: `Saved Series • ${formatTitleCase(f.source)}`,
            icon: Globe,
            badge: "Saved",
            badgeTone: "amber",
            imageUrl: f.coverImage,
            sourceUrl: f.url,
            score,
            timestampMs: 0,
            richnessCount: 1,
            previewKind: "projects",
            previewSubtitle: `Bookmarked from ${formatTitleCase(f.source)}`,
            previewDescription:
              "Saved comic bookmark. Open directly in Webtoon & Manga Scraper to fetch chapters and panels.",
            previewMetrics: [
              { label: "Source", value: formatTitleCase(f.source), tone: "amber" },
              { label: "Type", value: "Bookmark", tone: "neutral" },
            ],
            previewTags: ["Bookmarked Series", "Quick Import"],
            primaryActionLabel: "Import in Scraper",
            onSelect: () => {
              localStorage.setItem("auto_import_url", f.url || "");
              navigateTo("/scraper");
            },
          });
        });
      } catch {
        /* ignore localStorage parse failures */
      }
    }

    // 2. AI Series Projects
    aiSeriesList.forEach((s) => {
      if (!s.series_id || seenSeriesIds.has(s.series_id)) return;
      seenSeriesIds.add(s.series_id);

      const title = s.title || "AI Series";
      const genre = s.genre || "Original";
      const fmt = (s.format_type || "manhwa").toLowerCase();
      const formatLabel =
        fmt === "comic_manga"
          ? "Manga"
          : fmt === "anime"
          ? "Anime"
          : "Manhwa";
      const FormatIcon =
        fmt === "anime" ? Tv : fmt === "comic_manga" ? Swords : BookOpen;
      const chapterCount =
        s.sessions?.reduce(
          (sum, sess) =>
            sum + (sess.chapters?.length ?? sess.total_chapters ?? 0),
          0
        ) ||
        s.total_episodes ||
        (s.total_sessions || 0) * (s.chapters_per_session || 0);
      const castCount = s.cast?.length || 0;
      const rawDate = s.updated_at || s.created_at;
      const hasDuplicateTitle =
        (seriesTitleCounts.get(title.trim().toLowerCase()) || 0) > 1;
      const dateLabel = hasDuplicateTitle
        ? formatDetailedTime(rawDate)
        : timeAgo(rawDate);
      const timestampMs = new Date(rawDate || 0).getTime();
      const seriesStatus = formatTitleCase(s.status || "ready");

      const score = computeSearchScore(
        searchLower,
        title,
        `${genre} ${formatLabel} ${s.art_style || ""}`,
        `${s.logline || ""} ${s.synopsis || ""}`
      );
      if (score <= 0) return;

      const studioUrl = `/creative-suite/ai-series/${encodeURIComponent(
        s.series_id
      )}?format=${encodeURIComponent(fmt)}`;

      const subtitleParts = [
        formatLabel,
        genre,
        `${chapterCount} ${chapterCount === 1 ? "chapter" : "chapters"}`,
        dateLabel !== "Just now" && dateLabel !== "Unknown" ? dateLabel : null,
      ].filter(Boolean);

      const castNames =
        s.cast
          ?.map((c) => c.name || c.character_name)
          .filter((n): n is string => Boolean(n)) || [];

      items.push({
        id: `ai-series-${s.series_id}`,
        category: "ai_series",
        title,
        subtitle: subtitleParts.join(" • "),
        icon: FormatIcon,
        badge: seriesStatus,
        badgeTone: getProjectStatusTone(s.status || "ready"),
        imageUrl: s.cover_image_url,
        score,
        timestampMs,
        richnessCount: chapterCount + castCount,
        previewKind: "ai_series",
        previewSubtitle: `${formatLabel} Series • ${dateLabel}`,
        previewDescription:
          s.logline ||
          s.synopsis ||
          `${s.art_style ? `${s.art_style} styled ` : ""}${formatLabel.toLowerCase()} story with ${chapterCount} chapters${
            castCount > 0 ? ` and ${castCount} characters` : ""
          }.`,
        previewMetrics: [
          { label: "Format", value: formatLabel, tone: "blue" },
          { label: "Chapters", value: `${chapterCount} Chapters`, tone: "neutral" },
          { label: "Genre", value: genre, tone: "neutral" },
          { label: "Updated", value: dateLabel || "Recently", tone: "neutral" },
        ],
        previewTags: [
          s.art_style,
          ...castNames.slice(0, 4),
        ].filter((t): t is string => Boolean(t)),
        primaryActionLabel: "Open in AI Series Studio",
        quickActions: [
          {
            id: "qa-series-agent",
            label: "Creative Agent",
            icon: Bot,
            onClick: () => navigateTo("/creative-suite/agent"),
          },
          {
            id: "qa-series-translate",
            label: "Translate Series",
            icon: Languages,
            onClick: () => navigateTo("/creative-suite/translation"),
          },
        ],
        onSelect: () => navigateTo(studioUrl),
      });
    });

    // 3. Active Project Panels & Dialogue
    const activePanels = activeProjectData?.panels || [];
    activePanels.forEach((panel, idx) => {
      const text = (
        panel.speech_text ||
        panel.narrative ||
        panel.ocr_text ||
        ""
      ).trim();
      const charName = panel.speaker || panel.character || "";
      const visualDesc = panel.visual_description || "";
      const panelLabel = `Panel #${idx + 1}`;
      const score = computeSearchScore(
        searchLower,
        `${panelLabel}${charName ? `: ${charName}` : ""}`,
        text,
        `${visualDesc} ${panel.sfx || ""} ${panel.motion_type || ""}`
      );
      if (score <= 0) return;

      const hasAudio = Boolean(
        panel.audio_url || panel.narrative_audio_url || panel.speech_audio_url
      );

      items.push({
        id: `panel-${panel.id || idx}`,
        category: "panels",
        title: `${panelLabel}${charName ? ` — ${charName}` : ""}`,
        subtitle: text
          ? `"${text.slice(0, 88)}${text.length > 88 ? "..." : ""}"`
          : visualDesc || "Visual storyboard beat",
        icon: MessageSquare,
        badge: hasAudio ? "Voiced" : `#${idx + 1}`,
        badgeTone: hasAudio ? "emerald" : "blue",
        imageUrl: panel.image_url,
        sourceUrl: activeProjectData?.project?.url,
        score,
        timestampMs: 0,
        richnessCount: idx + 1,
        previewKind: "panels",
        previewSubtitle: `${activeProjectData?.project?.title || "Active Project"} • Beat #${idx + 1}`,
        previewDescription:
          text || visualDesc || "Visual beat with no dialogue text yet.",
        previewMetrics: [
          { label: "Scene", value: `#${idx + 1}`, tone: "blue" },
          {
            label: "Speaker",
            value: charName || "Narrator",
            tone: "neutral",
          },
          {
            label: "Voiceover",
            value: hasAudio ? "Ready" : "Pending",
            tone: hasAudio ? "emerald" : "amber",
          },
          {
            label: "Duration",
            value: panel.duration ? `${panel.duration}s` : "Auto",
            tone: "neutral",
          },
        ],
        previewTags: [
          panel.motion_type,
          panel.sfx ? `SFX: ${panel.sfx}` : null,
        ].filter((t): t is string => Boolean(t)),
        primaryActionLabel: `Open Panel #${idx + 1} in Storyboard`,
        quickActions: [
          {
            id: "qa-panel-audio",
            label: "Open Voice & Audio Settings",
            icon: Volume2,
            onClick: () => {
              useProjectStore.getState().setSelectedPanelIndex(idx);
              navigateTo("/scraper/editor?tab=audio-settings");
            },
          },
        ],
        onSelect: () => {
          useProjectStore.getState().setSelectedPanelIndex(idx);
          navigateTo("/scraper/editor");
        },
      });
    });

    // 4. Studio Tools & Workspaces
    WORKSPACE_SEARCH_CATALOG.forEach((ws) => {
      const score = computeSearchScore(
        searchLower,
        ws.title,
        `${ws.subtitle} ${ws.badge} ${ws.section}`,
        `${ws.route} ${ws.description} ${ws.capabilities.join(" ")}`
      );
      if (score <= 0) return;

      items.push({
        id: `tool-${ws.route}`,
        category: "tools",
        title: ws.title,
        subtitle: ws.subtitle,
        icon: ws.icon,
        badge: ws.badge,
        badgeTone: "amber",
        score,
        timestampMs: 0,
        richnessCount: ws.capabilities.length,
        previewKind: "tools",
        previewSubtitle: `${ws.section} Workspace`,
        previewDescription: ws.description,
        previewMetrics: [
          { label: "Section", value: ws.section, tone: "blue" },
          { label: "Category", value: ws.badge, tone: "amber" },
        ],
        previewTags: ws.capabilities,
        primaryActionLabel: `Go to ${ws.title}`,
        onSelect: () => navigateTo(ws.route),
      });
    });

    // 5. AI Engines (clean creator-friendly labels)
    const allModels = getAvailableModels();
    allModels.forEach((m) => {
      const envActive = isProviderConfiguredInEnv(
        m.provider,
        configuredProviders
      );
      if (onlyEnvReadyModels && !envActive) return;

      const caps = Array.isArray(m.capabilities) ? m.capabilities : [];
      const score = computeSearchScore(
        searchLower,
        m.name,
        `${m.provider} ${m.id} ${caps.join(" ")}`,
        m.description || "",
        envActive ? 25 : 0
      );
      if (score <= 0) return;

      const niceProvider = formatTitleCase(m.provider);
      items.push({
        id: `model-${m.id}`,
        category: "models",
        title: m.name,
        subtitle: `${niceProvider} • ${
          caps.slice(0, 3).map(formatTitleCase).join(", ") || "AI Model"
        }`,
        icon: Cpu,
        badge: envActive ? "Ready" : niceProvider,
        badgeTone: envActive ? "emerald" : "neutral",
        score,
        timestampMs: 0,
        richnessCount: caps.length + (envActive ? 10 : 0),
        previewKind: "models",
        previewSubtitle: `${niceProvider} Engine`,
        previewDescription:
          m.description ||
          `${m.name} provided by ${niceProvider}. Configured automatically through server environment keys.`,
        previewMetrics: [
          { label: "Provider", value: niceProvider, tone: "blue" },
          {
            label: "Availability",
            value: envActive ? "Ready to Use" : "Needs Env Key",
            tone: envActive ? "emerald" : "neutral",
          },
          {
            label: "Speed",
            value: formatTitleCase(m.speedRating || "fast"),
            tone: "neutral",
          },
          {
            label: "Access",
            value: m.is_free_tier ? "Included" : "API Key",
            tone: "neutral",
          },
        ],
        previewTags: caps.map(formatTitleCase),
        primaryActionLabel: "Manage in AI Routing",
        onSelect: () => navigateTo("/ai-core"),
      });
    });

    return items;
  }, [
    activeProjectData,
    dbProjects,
    aiSeriesList,
    favoriteProjectIds,
    onlyFavorites,
    onlyEnvReadyModels,
    configuredProviders,
    getAvailableModels,
    searchLower,
    navigateTo,
  ]);

  const sortedResults = useMemo(() => {
    const cloned = [...allIndexedResults];
    cloned.sort((a, b) => {
      if (sortMode === "title") {
        return a.title.localeCompare(b.title);
      }
      if (sortMode === "newest") {
        if (b.timestampMs !== a.timestampMs) return b.timestampMs - a.timestampMs;
        return b.score - a.score;
      }
      if (sortMode === "richness") {
        if (b.richnessCount !== a.richnessCount)
          return b.richnessCount - a.richnessCount;
        return b.score - a.score;
      }
      return b.score - a.score;
    });
    return cloned;
  }, [allIndexedResults, sortMode]);

  const categoryCounts = useMemo(() => {
    const counts = {
      all: sortedResults.length,
      projects: 0,
      ai_series: 0,
      panels: 0,
      models: 0,
      tools: 0,
    };
    sortedResults.forEach((item) => {
      counts[item.category] += 1;
    });
    return counts;
  }, [sortedResults]);

  const groupedDisplaySections = useMemo(() => {
    if (effectiveFilter !== "all") {
      const items = sortedResults.filter((i) => i.category === effectiveFilter);
      return items.length > 0
        ? [
            {
              category: effectiveFilter,
              label: CATEGORY_LABELS[effectiveFilter],
              items,
              totalInCategory: items.length,
              isCapped: false,
            },
          ]
        : [];
    }

    const domainOrder: Exclude<SearchFilterCategory, "all">[] = [
      "projects",
      "ai_series",
      "panels",
      "tools",
      "models",
    ];

    const isSearching = searchLower.length > 0;
    return domainOrder
      .map((cat) => {
        const catItems = sortedResults.filter((i) => i.category === cat);
        if (catItems.length === 0) return null;
        const cap = isSearching ? catItems.length : CATEGORY_OVERVIEW_CAP[cat];
        return {
          category: cat,
          label: CATEGORY_LABELS[cat],
          items: catItems.slice(0, cap),
          totalInCategory: catItems.length,
          isCapped: catItems.length > cap,
        };
      })
      .filter((sec): sec is NonNullable<typeof sec> => Boolean(sec));
  }, [effectiveFilter, sortedResults, searchLower]);

  const visibleItems = useMemo(
    () => groupedDisplaySections.flatMap((sec) => sec.items),
    [groupedDisplaySections]
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, effectiveFilter, sortMode, onlyEnvReadyModels, onlyFavorites]);

  useEffect(() => {
    if (selectedIndex >= visibleItems.length && visibleItems.length > 0) {
      setSelectedIndex(0);
    }
  }, [visibleItems.length, selectedIndex]);

  useEffect(() => {
    const el = itemRefs.current[selectedIndex];
    if (el) {
      el.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const idx = FILTER_ORDER.indexOf(effectiveFilter);
      const nextIdx = e.shiftKey
        ? (idx - 1 + FILTER_ORDER.length) % FILTER_ORDER.length
        : (idx + 1) % FILTER_ORDER.length;
      setSelectedFilter(FILTER_ORDER[nextIdx]);
      return;
    }

    if (visibleItems.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % visibleItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex(
        (prev) => (prev - 1 + visibleItems.length) % visibleItems.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      visibleItems[selectedIndex]?.onSelect();
    }
  };

  const cycleSortMode = () => {
    const idx = SORT_ORDER.indexOf(sortMode);
    setSortMode(SORT_ORDER[(idx + 1) % SORT_ORDER.length]);
  };

  if (!isOpen || typeof document === "undefined") return null;

  const filterTabs: { id: SearchFilterCategory; label: string; count: number }[] =
    [
      { id: "all", label: "All", count: categoryCounts.all },
      { id: "projects", label: "Projects", count: categoryCounts.projects },
      { id: "ai_series", label: "AI Series", count: categoryCounts.ai_series },
      { id: "panels", label: "Panels", count: categoryCounts.panels },
      { id: "tools", label: "Tools", count: categoryCounts.tools },
      { id: "models", label: "AI Engines", count: categoryCounts.models },
    ];

  const highlightedItem = visibleItems[selectedIndex] || null;
  const activeProjectTitle = activeProjectData?.project?.title;

  let flatCursor = 0;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-start justify-center pt-10 sm:pt-14 px-3 sm:px-6 text-left"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Search"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
        onClick={onClose}
      />

      {/* User-Friendly Quick Search Studio */}
      <div className="relative w-full max-w-4xl h-[min(78vh,640px)] bg-[#121212] border border-[#2F2F2F] rounded-2xl shadow-2xl overflow-hidden flex flex-col z-10 animate-in fade-in zoom-in-95 duration-150">
        {/* Top Search Header */}
        <div className="p-3.5 sm:p-4 border-b border-[#2F2F2F] bg-[#181818] shrink-0 space-y-3">
          <div className="flex items-center gap-2.5 bg-[#121212] border border-[#2F2F2F] focus-within:border-[#3B82F6] rounded-xl px-3.5 h-11 transition-colors">
            <Search className="w-4 h-4 text-[#3B82F6] shrink-0" />

            {parsedQuery.operatorLabel && (
              <span className="px-2 py-0.5 rounded-md bg-[#3B82F6]/20 border border-[#3B82F6]/40 text-[11px] font-medium text-[#93C5FD] shrink-0">
                {parsedQuery.operatorLabel}
              </span>
            )}

            <input
              ref={inputRef}
              type="text"
              value={query}
              placeholder="Search projects, AI series, panels, or studio tools..."
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleInputKeyDown}
              className="flex-1 min-w-0 bg-transparent border-0 text-sm text-white placeholder:text-neutral-500 focus:outline-none font-sans"
            />

            {(isLoadingData || hydratingProjectId) && (
              <Loader2 className="w-4 h-4 text-[#3B82F6] animate-spin shrink-0" />
            )}

            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                title="Clear search"
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-[#2A2A2A] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              title="Close (Esc)"
              className="px-2 py-1 rounded-lg text-[10px] font-mono font-semibold text-neutral-400 hover:text-white bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] transition-colors cursor-pointer shrink-0"
            >
              ESC
            </button>
          </div>

          {/* Filter Strip + Contextual Controls */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex-1 min-w-0">
              <HorizontalScrollStrip scrollStep={160}>
                {filterTabs.map((tab) => {
                  const isActive = effectiveFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        if (parsedQuery.operatorCategory) {
                          setQuery(searchTerm);
                        }
                        setSelectedFilter(tab.id);
                      }}
                      className={`h-8 px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#3B82F6]/15 text-white border-[#3B82F6]/45 font-semibold"
                          : "bg-[#141414] text-neutral-400 border-[#2F2F2F] hover:text-white hover:bg-[#222222]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums ${
                          isActive
                            ? "bg-[#3B82F6]/25 text-[#93C5FD]"
                            : "bg-[#222222] text-neutral-400"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </HorizontalScrollStrip>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              {effectiveFilter === "projects" && (
                <button
                  type="button"
                  onClick={() => setOnlyFavorites((v) => !v)}
                  title="Filter Favorite Projects"
                  className={`h-8 px-2.5 rounded-xl text-[11px] font-medium flex items-center gap-1 border transition-colors cursor-pointer ${
                    onlyFavorites
                      ? "bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/40"
                      : "bg-[#141414] text-neutral-400 border-[#2F2F2F] hover:text-white hover:bg-[#222222]"
                  }`}
                >
                  <Star
                    className={`w-3 h-3 ${onlyFavorites ? "fill-[#FCD34D]" : ""}`}
                  />
                  <span>Favorites</span>
                </button>
              )}

              {effectiveFilter === "models" && (
                <button
                  type="button"
                  onClick={() => setOnlyEnvReadyModels((v) => !v)}
                  title="Show only ready AI engines"
                  className={`h-8 px-2.5 rounded-xl text-[11px] font-medium flex items-center gap-1 border transition-colors cursor-pointer ${
                    onlyEnvReadyModels
                      ? "bg-[#10B981]/15 text-[#34D399] border-[#10B981]/40"
                      : "bg-[#141414] text-neutral-400 border-[#2F2F2F] hover:text-white hover:bg-[#222222]"
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Ready Only</span>
                </button>
              )}

              <button
                type="button"
                onClick={cycleSortMode}
                title="Change sort order"
                className="h-8 px-2.5 rounded-xl bg-[#141414] hover:bg-[#222222] border border-[#2F2F2F] text-[11px] font-medium text-neutral-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3 text-[#60A5FA]" />
                <span>{SORT_LABELS[sortMode]}</span>
              </button>
            </div>
          </div>

          {/* Recent Searches Strip (only shown if history exists) */}
          {!query.trim() && recentSearches.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px]">
              <span className="text-[11px] text-neutral-500 flex items-center gap-1 mr-0.5">
                <Clock className="w-3 h-3" />
                Recent:
              </span>
              {recentSearches.slice(0, 4).map((term) => (
                <div
                  key={term}
                  className="inline-flex items-center rounded-lg bg-[#141414] border border-[#2F2F2F] hover:border-[#3B82F6]/40 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setQuery(term);
                      inputRef.current?.focus();
                    }}
                    className="px-2 py-0.5 text-[11px] text-neutral-300 hover:text-white cursor-pointer"
                  >
                    {term}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove recent search ${term}`}
                    onClick={() => setRecentSearches(removeRecentSearch(term))}
                    className="pr-1.5 py-0.5 text-neutral-500 hover:text-white cursor-pointer"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  clearRecentSearches();
                  setRecentSearches([]);
                }}
                title="Clear recent searches"
                className="text-[11px] text-neutral-500 hover:text-neutral-300 inline-flex items-center gap-1 px-1.5 py-0.5 cursor-pointer ml-auto"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>

        {/* Clean Split Content Body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left Column: Results List */}
          <div className="flex-1 lg:w-[56%] lg:flex-none min-w-0 min-h-0 overflow-y-auto p-3 sm:p-3.5 space-y-3 bg-[#0E0E0E] custom-scrollbar [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-track]:bg-[#0E0E0E] [&::-webkit-scrollbar-thumb]:bg-[#3F3F46] [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#3B82F6]">
            {groupedDisplaySections.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#181818] border border-[#2F2F2F] flex items-center justify-center mx-auto text-[#60A5FA]">
                  <Search className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-white">
                    {searchTerm
                      ? `No results for "${searchTerm}"`
                      : effectiveFilter === "panels" &&
                        !activeProjectData?.panels?.length
                      ? "Pick a Project to Browse Its Panels"
                      : "No matches found"}
                  </p>
                  <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed">
                    {effectiveFilter === "panels" &&
                    !activeProjectData?.panels?.length
                      ? "Choose one of your comic projects below to load its scenes and dialogue right here."
                      : "Try another keyword or view all categories."}
                  </p>
                </div>

                {/* Friendly Inline Project Switcher for empty Panels state */}
                {effectiveFilter === "panels" &&
                  !activeProjectData?.panels?.length &&
                  dbProjects.length > 0 && (
                    <div className="max-w-md mx-auto pt-1 space-y-1.5 text-left">
                      {dbProjects.slice(0, 4).map((p) => {
                        const pid = String(p.project_id || p.id || "");
                        const pTitle = p.title || p.name || "Untitled";
                        const pCount =
                          p.panels_count ?? p.panel_count ?? p.panels?.length ?? 0;
                        const isHydratingThis = hydratingProjectId === pid;
                        return (
                          <button
                            key={pid}
                            type="button"
                            disabled={Boolean(hydratingProjectId)}
                            onClick={() => void activateProjectInline(pid)}
                            className="w-full px-3 py-2.5 rounded-xl bg-[#141414] hover:bg-[#1E1E1E] border border-[#2F2F2F] hover:border-[#3B82F6]/40 flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-60"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">
                                {pTitle}
                              </p>
                              <p className="text-[11px] text-neutral-400">
                                {pCount} {pCount === 1 ? "panel" : "panels"}
                                {p.imported_assets_count
                                  ? ` • ${p.imported_assets_count} imported`
                                  : ""}
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-[11px] font-medium text-[#93C5FD] shrink-0 flex items-center gap-1">
                              {isHydratingThis && (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              )}
                              <span>
                                {isHydratingThis ? "Loading..." : "Load Panels"}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                {(query.trim() ||
                  selectedFilter !== "all" ||
                  onlyFavorites ||
                  onlyEnvReadyModels) && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setSelectedFilter("all");
                      setOnlyFavorites(false);
                      setOnlyEnvReadyModels(false);
                      inputRef.current?.focus();
                    }}
                    className="px-4 py-2 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-medium text-white transition-colors cursor-pointer"
                  >
                    Show All Items
                  </button>
                )}
              </div>
            ) : (
              groupedDisplaySections.map((section) => (
                <div key={section.category} className="space-y-1.5">
                  <div className="flex items-center justify-between px-1.5 pt-0.5">
                    <span className="text-[11px] font-semibold text-neutral-400 flex items-center gap-1.5">
                      <span>{section.label}</span>
                      <span className="text-[10px] text-neutral-400 bg-[#181818] border border-[#2A2A2A] px-1.5 py-0 rounded-full tabular-nums">
                        {section.totalInCategory}
                      </span>
                    </span>

                    {section.isCapped && (
                      <button
                        type="button"
                        onClick={() => setSelectedFilter(section.category)}
                        className="text-[11px] font-medium text-[#60A5FA] hover:text-[#93C5FD] inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <span>See all {section.totalInCategory}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-1">
                    {section.items.map((item) => {
                      const currentIdx = flatCursor++;
                      const Icon = item.icon;
                      const isHighlighted = currentIdx === selectedIndex;
                      const resolvedSrc =
                        item.imageUrl && !failedImages[item.id]
                          ? getProxiedImageUrl(item.imageUrl, item.sourceUrl)
                          : null;
                      const badgeCls =
                        BADGE_CLASSES[item.badgeTone || "blue"] ||
                        BADGE_CLASSES.blue;

                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            itemRefs.current[currentIdx] = el;
                          }}
                          type="button"
                          onClick={item.onSelect}
                          onMouseEnter={() => setSelectedIndex(currentIdx)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2.5 group transition-all cursor-pointer border ${
                            isHighlighted
                              ? "bg-[#3B82F6]/12 border-[#3B82F6]/45 text-white"
                              : "bg-[#141414]/70 hover:bg-[#1E1E1E] border-transparent hover:border-[#2F2F2F] text-neutral-300"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0 overflow-hidden">
                              {resolvedSrc ? (
                                <img
                                  src={resolvedSrc}
                                  alt={item.title}
                                  onError={() =>
                                    setFailedImages((prev) => ({
                                      ...prev,
                                      [item.id]: true,
                                    }))
                                  }
                                  className="w-full h-full object-cover object-top"
                                />
                              ) : (
                                <Icon className="w-4 h-4 text-[#60A5FA]" />
                              )}
                            </div>

                            <div className="min-w-0 space-y-0.5">
                              <p className="text-xs sm:text-sm font-semibold text-white group-hover:text-[#93C5FD] transition-colors truncate">
                                <HighlightMatch
                                  text={item.title}
                                  query={searchTerm}
                                />
                              </p>
                              <p className="text-[11px] text-neutral-400 font-sans truncate">
                                <HighlightMatch
                                  text={item.subtitle}
                                  query={searchTerm}
                                />
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {item.projectId && (
                              <span
                                role="button"
                                tabIndex={-1}
                                aria-label={
                                  item.isFavorite
                                    ? "Remove Favorite"
                                    : "Add Favorite"
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleProjectFavorite(item.projectId!);
                                }}
                                className={`p-1 rounded-lg transition-colors ${
                                  item.isFavorite
                                    ? "text-[#FCD34D]"
                                    : "text-neutral-600 opacity-0 group-hover:opacity-100 hover:text-neutral-300"
                                }`}
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    item.isFavorite ? "fill-[#FCD34D]" : ""
                                  }`}
                                />
                              </span>
                            )}

                            {item.badge && (
                              <span
                                className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${badgeCls}`}
                              >
                                {item.badge}
                              </span>
                            )}

                            <ArrowRight
                              className={`w-3.5 h-3.5 transition-all shrink-0 ${
                                isHighlighted
                                  ? "text-[#60A5FA] translate-x-0.5 opacity-100"
                                  : "text-neutral-500 opacity-0 group-hover:opacity-100 group-hover:text-white"
                              }`}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Right Column: Clean Quick Preview */}
          <SearchPreviewPane
            item={highlightedItem}
            query={searchTerm}
            failedImages={failedImages}
            onImageError={(id) =>
              setFailedImages((prev) => ({ ...prev, [id]: true }))
            }
            onToggleFavorite={toggleProjectFavorite}
          />
        </div>

        {/* Clean Footer */}
        <div className="px-4 py-2.5 border-t border-[#2F2F2F] bg-[#181818] flex items-center justify-between text-[11px] text-neutral-400 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedFilter("projects")}
              className="inline-flex items-center gap-1.5 text-[11px] text-neutral-300 hover:text-white truncate cursor-pointer transition-colors"
              title="Browse your projects"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  activeProjectId ? "bg-[#10B981]" : "bg-neutral-600"
                }`}
              />
              <span className="truncate max-w-[210px]">
                {activeProjectTitle
                  ? `Working in: ${activeProjectTitle}`
                  : "No active project"}
              </span>
            </button>

            <span className="hidden sm:inline-block text-neutral-700">•</span>

            <span className="hidden sm:inline text-neutral-400 tabular-nums shrink-0">
              {visibleItems.length === sortedResults.length
                ? `${sortedResults.length} ${
                    sortedResults.length === 1 ? "result" : "results"
                  }`
                : `${visibleItems.length} quick picks • Type to search all ${sortedResults.length}`}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-3.5 text-[11px] text-neutral-500 shrink-0">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-[#121212] border border-[#2F2F2F] text-[10px] font-mono text-neutral-300">
                ↑↓
              </kbd>
              Select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-[#121212] border border-[#2F2F2F] text-[10px] font-mono text-neutral-300">
                Tab
              </kbd>
              Category
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-[#121212] border border-[#2F2F2F] text-[10px] font-mono text-neutral-300">
                ↵
              </kbd>
              Open
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default GlobalSearchPanel;
