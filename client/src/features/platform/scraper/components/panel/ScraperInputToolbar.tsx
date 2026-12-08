import React from "react";
import { createPortal } from "react-dom";
import {
  Book,
  Loader2,
  ImageIcon,
  MoreVertical,
  Clock,
  Copy,
  Trash2,
  AlertTriangle,
  Link2,
  ClipboardPaste,
  X,
  CheckCircle2,
  Layers,
  ArrowRight,
  Bookmark,
  Globe,
} from "lucide-react";
import {
  FavoritesManager,
  FAVORITES_UPDATED_EVENT,
} from "@/features/platform/scraper/chapter-scraper/utils/FavoritesManager";
import { getProxiedImageUrl } from "@/shared/utils/imageProxy";
import {
  separateComicUrl,
  type SeparateUrlResult,
} from "@/features/platform/scraper/api/scraper";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";
import { validateChapterUrl } from "@/shared/utils";

export interface ScraperInputToolbarProps {
  targetUrl: string;
  setTargetUrl: (url: string) => void;
  isScraping?: boolean;
  isProcessing?: boolean;
  handleScrape?: () => void;
  resetWorkspace?: () => void;
  onOpenChapterScraper?: (url: string) => void;
  onOpenEpisodeScraper?: (url: string) => void;
  actionSlot?: React.ReactNode;
  setSeriesTitle?: (title: string) => void;
  setScrapedGenre?: (genre: string) => void;
  setChapterNumber?: (num: string) => void;
  setChapterTitle?: (title: string) => void;
  fetchWithInterceptor?: typeof fetch;
  onSeparatedDataChange?: (data: SeparateUrlResult | null) => void;
  showInlineSeries?: boolean;
  onToggleInlineSeries?: (seriesUrl: string) => void;
  recentProjects?: any[];
}

const KNOWN_GENRE_SLUGS = new Set([
  "romance",
  "action",
  "fantasy",
  "drama",
  "comedy",
  "horror",
  "thriller",
  "sci-fi",
  "supernatural",
  "slice-of-life",
  "sports",
  "historical",
  "mystery",
  "sf",
  "tiptoon",
  "heartwarming",
  "informational",
  "local",
  "canvas",
]);

const IGNORED_PATH_SEGMENTS = new Set([
  "en",
  "ko",
  "kr",
  "jp",
  "ja",
  "zh",
  "fr",
  "es",
  "de",
  "id",
  "th",
  "viewer",
  "list",
  "read",
  "reader",
  "manga",
  "manhwa",
  "manhua",
  "series",
  "comic",
  "comics",
  "webtoon",
  "webtoons",
  "chapter",
  "episode",
  "title",
  "prologue",
  "epilogue",
]);

function humanizeSlug(slug: string): string {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractUrlMeta(
  rawUrl: string,
  separated?: SeparateUrlResult | null
): { seriesTitle?: string; genre?: string; chapterNum?: string; chapterTitle?: string } {
  const out: {
    seriesTitle?: string;
    genre?: string;
    chapterNum?: string;
    chapterTitle?: string;
  } = {};

  if (separated?.chapter_number) {
    out.chapterNum = separated.chapter_number;
  }
  if (separated?.chapter_slug) {
    out.chapterTitle = humanizeSlug(separated.chapter_slug);
  }

  let segments: string[] = [];
  try {
    const parsed = new URL(
      rawUrl.startsWith("http://") || rawUrl.startsWith("https://")
        ? rawUrl
        : `https://${rawUrl}`
    );
    segments = parsed.pathname.split("/").filter(Boolean);
    if (!out.chapterNum) {
      const ep =
        parsed.searchParams.get("episode_no") ||
        parsed.searchParams.get("episode") ||
        parsed.searchParams.get("ch");
      if (ep) out.chapterNum = ep;
    }
  } catch {
    segments = [];
  }

  // Detect genre segment cleanly (e.g., webtoons.com/en/romance/the-perfect-contract/...)
  const genreSeg = segments.find((s) => KNOWN_GENRE_SLUGS.has(s.toLowerCase()));
  if (genreSeg) {
    out.genre = humanizeSlug(genreSeg);
  }

  // Pick actual series slug, avoiding genre names misclassified as title_slug
  const candidates = [separated?.series_slug, separated?.title_slug].filter(
    Boolean
  ) as string[];

  const validCandidate = candidates.find(
    (c) =>
      !KNOWN_GENRE_SLUGS.has(c.toLowerCase()) &&
      !IGNORED_PATH_SEGMENTS.has(c.toLowerCase())
  );

  if (validCandidate) {
    out.seriesTitle = humanizeSlug(validCandidate);
  } else {
    const fallbackSeg = segments.find((seg) => {
      const lower = seg.toLowerCase();
      return (
        seg.length > 2 &&
        !KNOWN_GENRE_SLUGS.has(lower) &&
        !IGNORED_PATH_SEGMENTS.has(lower) &&
        !/^(ep|ch|chapter|episode)[-_]?\d+$/i.test(seg)
      );
    });
    if (fallbackSeg) {
      out.seriesTitle = humanizeSlug(fallbackSeg);
    }
  }

  return out;
}

function formatSeriesDisplay(
  url: string,
  rawTitle?: string,
  metaOverrides?: { genre?: string; episode?: string }
) {
  const meta = extractUrlMeta(url);
  let domain = "";
  try {
    domain = new URL(
      url.startsWith("http://") || url.startsWith("https://")
        ? url
        : `https://${url}`
    ).hostname.replace(/^www\./, "");
  } catch {}

  const cleanRawTitle =
    rawTitle && rawTitle !== url && !rawTitle.startsWith("http")
      ? rawTitle
      : "";
  const displayTitle = cleanRawTitle || meta.seriesTitle || domain || url;

  const chText = metaOverrides?.episode
    ? metaOverrides.episode
    : meta.chapterNum
    ? `Ch. ${meta.chapterNum}`
    : "";
  const genreText =
    metaOverrides?.genre && metaOverrides.genre.toLowerCase() !== "general"
      ? metaOverrides.genre
      : meta.genre || "Saved";

  const displaySubtitle = [domain, chText, genreText]
    .filter(Boolean)
    .join(" • ");
  return { title: displayTitle, subtitle: displaySubtitle || "Saved URL", domain };
}

const SUPPORTED_SOURCES = [
  "WEBTOONS",
  "Asura",
  "MangaDex",
  "Bato.to",
  "Flame",
  "Madara",
];

export const ScraperInputToolbar: React.FC<ScraperInputToolbarProps> = ({
  targetUrl,
  setTargetUrl,
  isScraping = false,
  isProcessing = false,
  handleScrape,
  resetWorkspace,
  actionSlot,
  setSeriesTitle,
  setScrapedGenre,
  setChapterNumber,
  setChapterTitle,
  fetchWithInterceptor,
  onSeparatedDataChange,
  showInlineSeries = false,
  onToggleInlineSeries,
  recentProjects = [],
}) => {
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [menuAnchor, setMenuAnchor] = React.useState<{
    rect: DOMRect;
    series: any;
  } | null>(null);
  const [suggestions, setSuggestions] = React.useState<any[]>([]);
  const [allSavedCount, setAllSavedCount] = React.useState(0);
  const [quickSavedItems, setQuickSavedItems] = React.useState<any[]>([]);
  const [fallbackProjects, setFallbackProjects] = React.useState<any[]>([]);
  const [dismissedUrls, setDismissedUrls] = React.useState<string[]>([]);
  const [favoritesTick, setFavoritesTick] = React.useState(0);
  const [separatedData, setSeparatedData] =
    React.useState<SeparateUrlResult | null>(null);
  const [isSeparating, setIsSeparating] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const bump = () => setFavoritesTick((t) => t + 1);
    window.addEventListener(FAVORITES_UPDATED_EVENT, bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener(FAVORITES_UPDATED_EVENT, bump);
      window.removeEventListener("storage", bump);
    };
  }, []);

  React.useEffect(() => {
    if (recentProjects && recentProjects.length > 0) return;
    let mounted = true;
    const loadProjects = async () => {
      try {
        const token =
          localStorage.getItem("sonikoma_token") ||
          sessionStorage.getItem("sonikoma_token") ||
          "";
        if (!token) return;
        const fetcher =
          fetchWithInterceptor || (window.fetch.bind(window) as typeof fetch);
        const res = await fetcher("/api/v1/projects", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (mounted && Array.isArray(data?.projects)) {
          setFallbackProjects(data.projects);
        }
      } catch {}
    };
    loadProjects();
    return () => {
      mounted = false;
    };
  }, [recentProjects, fetchWithInterceptor]);

  const lastSeparatedUrlRef = React.useRef<string>(targetUrl.trim());

  // Debounced URL separation via backend /api/v1/scraper/separate-url
  React.useEffect(() => {
    const trimmed = targetUrl.trim();
    if (!trimmed) {
      lastSeparatedUrlRef.current = "";
      setSeparatedData(null);
      onSeparatedDataChange?.(null);
      setIsSeparating(false);
      return;
    }

    const urlChanged = trimmed !== lastSeparatedUrlRef.current;
    let isMounted = true;
    const timer = setTimeout(async () => {
      try {
        setIsSeparating(true);
        const fetchClient =
          fetchWithInterceptor || (window.fetch.bind(window) as any);
        const result = await separateComicUrl(fetchClient, trimmed);
        if (isMounted && result && result.success) {
          setSeparatedData(result);
          onSeparatedDataChange?.(result);

          if (urlChanged) {
            lastSeparatedUrlRef.current = trimmed;
            const meta = extractUrlMeta(trimmed, result);
            if (meta.seriesTitle && setSeriesTitle) {
              setSeriesTitle(meta.seriesTitle);
            }
            if (meta.genre && setScrapedGenre) {
              setScrapedGenre(meta.genre);
            }
            if (meta.chapterNum && setChapterNumber) {
              setChapterNumber(meta.chapterNum);
            }
            if (meta.chapterTitle && setChapterTitle) {
              setChapterTitle(meta.chapterTitle);
            }
          }
        }
      } catch (err) {
        if (isMounted) {
          console.debug(
            "[ScraperInputToolbar] URL separation background fetch:",
            err
          );
        }
      } finally {
        if (isMounted) setIsSeparating(false);
      }
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [
    targetUrl,
    fetchWithInterceptor,
    setSeriesTitle,
    setScrapedGenre,
    setChapterNumber,
    setChapterTitle,
    onSeparatedDataChange,
  ]);

  React.useEffect(() => {
    try {
      const normKey = (u: string) =>
        u
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\/(www\.)?/, "")
          .replace(/\/+$/, "");

      const dismissedSet = new Set(dismissedUrls.map(normKey));
      const itemMap = new Map<
        string,
        {
          url: string;
          title: string;
          genre?: string;
          episode?: string;
          cover?: string;
          sourceBadge: string;
        }
      >();

      const addCandidate = (
        url: string | undefined | null,
        data: {
          title?: string;
          genre?: string;
          episode?: string;
          cover?: string;
          sourceBadge: string;
        }
      ) => {
        if (!url || !url.trim()) return;
        const cleanUrl = url.trim();
        const k = normKey(cleanUrl);
        if (!k || dismissedSet.has(k)) return;
        const existing = itemMap.get(k);
        if (!existing) {
          itemMap.set(k, {
            url: cleanUrl,
            title: data.title || cleanUrl,
            genre: data.genre,
            episode: data.episode,
            cover: data.cover,
            sourceBadge: data.sourceBadge,
          });
        } else {
          itemMap.set(k, {
            url: existing.url,
            title:
              existing.title !== existing.url
                ? existing.title
                : data.title || existing.title,
            genre: existing.genre || data.genre,
            episode: existing.episode || data.episode,
            cover: existing.cover || data.cover,
            sourceBadge: existing.sourceBadge,
          });
        }
      };

      const projectsSource =
        recentProjects && recentProjects.length > 0
          ? recentProjects
          : fallbackProjects;

      projectsSource.forEach((p: any) => {
        addCandidate(p.url || p.original_url, {
          title: p.title,
          genre: p.genre,
          episode: p.episode,
          cover: p.cover_image || p.first_panel_image,
          sourceBadge: "Project",
        });
      });

      FavoritesManager.getBookmarks().forEach((url) =>
        addCandidate(url, { sourceBadge: "Bookmark" })
      );

      FavoritesManager.getFavorites().forEach((fav) =>
        addCandidate(fav.url, {
          title: fav.title,
          genre: fav.genre,
          cover: fav.cover_image,
          sourceBadge: "Favorite",
        })
      );

      FavoritesManager.getRecent().forEach((rec) =>
        addCandidate(rec.url, {
          title: rec.title,
          genre: rec.genre,
          cover: rec.cover_image,
          sourceBadge: "Recent",
        })
      );

      FavoritesManager.getReadEpisodes().forEach((url) =>
        addCandidate(url, { sourceBadge: "Read" })
      );

      FavoritesManager.getEnteredUrls().forEach((url) =>
        addCandidate(url, { sourceBadge: "Entered" })
      );

      const allItems = Array.from(itemMap.values());
      setAllSavedCount(allItems.length);
      setQuickSavedItems(allItems.slice(0, 3));

      let suggestionsData = allItems;
      if (targetUrl && targetUrl.trim()) {
        const searchVal = targetUrl.trim().toLowerCase();
        const filtered = allItems.filter(
          (item) =>
            item.url.toLowerCase().includes(searchVal) ||
            item.title.toLowerCase().includes(searchVal) ||
            (item.genre || "").toLowerCase().includes(searchVal) ||
            (item.episode || "").toLowerCase().includes(searchVal) ||
            item.sourceBadge.toLowerCase().includes(searchVal)
        );
        suggestionsData = filtered;
      }

      setSuggestions(suggestionsData.slice(0, 10));
    } catch (e) {
      console.warn("Failed to load autocomplete suggestions:", e);
    }
  }, [
    showSuggestions,
    targetUrl,
    recentProjects,
    fallbackProjects,
    dismissedUrls,
    favoritesTick,
  ]);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const applyUrl = (url: string, optionalTitle?: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    if (trimmed !== targetUrl && resetWorkspace) {
      resetWorkspace();
    }
    setTargetUrl(trimmed);
    const meta = extractUrlMeta(trimmed);
    if (meta.seriesTitle && setSeriesTitle) {
      setSeriesTitle(meta.seriesTitle);
    } else if (optionalTitle && setSeriesTitle) {
      setSeriesTitle(optionalTitle);
    }
    if (meta.genre && setScrapedGenre) {
      setScrapedGenre(meta.genre);
    }
    if (meta.chapterNum && setChapterNumber) {
      setChapterNumber(meta.chapterNum);
    }
    setShowSuggestions(false);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData?.getData("text") || "";
    if (pasted.trim()) {
      applyUrl(pasted);
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          applyUrl(text);
          return;
        }
      }
    } catch {
      // Clipboard API may be blocked without permission; fall back to focusing input.
    }
    inputRef.current?.focus();
  };

  const handleClearUrl = () => {
    setTargetUrl("");
    setSeparatedData(null);
    onSeparatedDataChange?.(null);
    inputRef.current?.focus();
  };

  const urlValidation = React.useMemo(() => {
    if (!targetUrl || !targetUrl.trim()) return null;
    return validateChapterUrl(targetUrl);
  }, [targetUrl]);

  const handleImportClick = () => {
    const trimmed = targetUrl.trim();
    if (!trimmed) return;
    const validation = validateChapterUrl(trimmed);
    if (!validation.valid) {
      if (typeof (window as any).alertAsync === "function") {
        (window as any).alertAsync(
          validation.error || "Please enter a valid chapter viewer URL.",
          "Incomplete URL",
          "amber"
        );
      }
      return;
    }
    FavoritesManager.addEnteredUrl(trimmed);
    handleScrape?.();
  };

  const isSeriesCatalog = Boolean(
    urlValidation?.isList ||
      (targetUrl &&
        targetUrl.includes("/list?") &&
        targetUrl.includes("title_no=")) ||
      (separatedData?.success &&
        separatedData.is_chapter_url === false &&
        Boolean(separatedData.series_url))
  );
  const hasValidationError = Boolean(
    urlValidation && !urlValidation.valid && !isSeriesCatalog
  );
  const isValid = Boolean(targetUrl.trim() && urlValidation?.valid);
  const canImportSingle = Boolean(
    !isScraping && targetUrl.trim() && !hasValidationError && !isSeriesCatalog
  );
  const parsedMeta = React.useMemo(
    () => (targetUrl.trim() ? extractUrlMeta(targetUrl, separatedData) : {}),
    [targetUrl, separatedData]
  );

  return (
    <div className="rounded-2xl border border-[#262626] bg-[#121212] p-4 flex flex-col justify-between gap-3.5 h-full">
      {/* Mini Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center text-[#3B82F6] shrink-0">
            <Globe className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold text-white tracking-tight">
            Scrape via Comic / Manhwa URL
          </span>
        </div>

        {separatedData?.success && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#2F2F2F] bg-[#1E1E1E] px-2.5 py-0.5 text-[10px] font-mono text-neutral-200">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6]" />
            <span className="font-bold uppercase">
              {separatedData.platform && separatedData.platform !== "unknown"
                ? separatedData.platform
                : separatedData.domain}
            </span>
            {isSeriesCatalog ? (
              <>
                <span className="text-neutral-500">·</span>
                <span className="text-white">Series Catalog</span>
              </>
            ) : parsedMeta.chapterNum ? (
              <>
                <span className="text-neutral-500">·</span>
                <span className="text-white">Ch. {parsedMeta.chapterNum}</span>
              </>
            ) : null}
          </div>
        )}
      </div>

      {/* ── Unified Command Row: Full-Room URL Input + Side Action when Chapter URL ── */}
      <div
        className={`grid grid-cols-1 gap-2.5 items-stretch w-full ${
          actionSlot || !isSeriesCatalog ? "md:grid-cols-[1fr_auto]" : ""
        }`}
      >
        <div className="relative group w-full z-30" ref={containerRef}>
          <div
            className={`flex h-11 items-center gap-2 rounded-xl border bg-[#161616] px-3 transition-all shadow-inner ${
              hasValidationError
                ? "border-amber-500/60 focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-500/15"
                : isValid || isSeriesCatalog
                ? "border-[#3B82F6]/65 focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#3B82F6]/20"
                : "border-[#262626] hover:border-[#3A3A3A] focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#3B82F6]/20"
            }`}
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#262626] bg-[#121212]">
              {isSeparating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#60A5FA]" />
              ) : (
                <Link2
                  className={`h-3.5 w-3.5 ${
                    isValid || isSeriesCatalog
                      ? "text-[#60A5FA]"
                      : "text-neutral-400"
                  }`}
                />
              )}
            </div>

            <input
              ref={inputRef}
              id="target_url_input"
              type="text"
              autoComplete="off"
              value={targetUrl}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setTargetUrl(e.target.value);
                setShowSuggestions(true);
              }}
              onPaste={handlePaste}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !isProcessing &&
                  targetUrl.trim() &&
                  canImportSingle
                ) {
                  handleImportClick();
                }
              }}
              placeholder="Paste any Manhwa, Manga, Webtoon chapter or series URL..."
              className="min-w-0 flex-1 bg-transparent py-1 text-xs sm:text-sm text-[#F3F4F6] outline-none placeholder:text-neutral-500 font-mono"
            />

            <div className="flex items-center gap-1 shrink-0">
              {targetUrl.trim() && (
                <button
                  type="button"
                  onClick={handleClearUrl}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] text-neutral-300 hover:text-white hover:bg-[#2A2A2A] hover:border-neutral-600 transition-colors cursor-pointer"
                  title="Clear URL"
                  aria-label="Clear URL"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={handlePasteFromClipboard}
                className="hidden sm:inline-flex h-7 items-center gap-1.5 rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] px-2.5 text-[11px] font-semibold text-white hover:bg-[#2A2A2A] hover:border-neutral-600 transition-colors cursor-pointer"
                title="Paste from clipboard"
              >
                <ClipboardPaste className="h-3 w-3 text-[#3B82F6]" />
                <span>Paste</span>
              </button>

              {allSavedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSuggestions((prev) => !prev)}
                  aria-expanded={showSuggestions}
                  className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                    showSuggestions
                      ? "border-neutral-500 bg-[#2A2A2A] text-white"
                      : "border-[#2F2F2F] bg-[#1E1E1E] text-white hover:bg-[#2A2A2A] hover:border-neutral-600"
                  }`}
                  title="Recent & bookmarked URLs"
                >
                  <Clock className="h-3 w-3 text-[#3B82F6]" />
                  <span className="font-mono">{allSavedCount}</span>
                </button>
              )}
            </div>
          </div>

          {/* Autocomplete / Recent & Bookmarked Suggestions Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-[#141414]/98 backdrop-blur-xl border border-[#2F2F2F] rounded-2xl z-[1000] overflow-hidden shadow-2xl animate-in fade-in-0 zoom-in-95 duration-150">
              <div className="px-4 py-2.5 border-b border-[#262626] bg-[#101010] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#60A5FA]" />
                  <span className="text-[11px] font-bold text-white uppercase tracking-wider font-mono">
                    Recent &amp; Bookmarked URLs
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-[#3B82F6]/15 text-[#93C5FD] rounded-full border border-[#3B82F6]/30 font-mono">
                    {suggestions.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSuggestions(false)}
                  className="text-[11px] font-mono text-neutral-400 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="max-h-68 overflow-y-auto divide-y divide-[#222222] bg-[#141414]">
                {suggestions.map((series, idx) => {
                  const displayInfo = formatSeriesDisplay(
                    series.url,
                    series.title,
                    { genre: series.genre, episode: series.episode }
                  );
                  const coverThumb = series.cover
                    ? getProxiedImageUrl(series.cover, series.url)
                    : null;

                  return (
                    <div
                      key={`${series.url}-${idx}`}
                      onClick={() => applyUrl(series.url || "", displayInfo.title)}
                      className="w-full px-4 py-2.5 hover:bg-[#1A1D24] flex items-center justify-between gap-3 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center bg-[#181818] border border-[#262626] group-hover:border-[#3B82F6]/50 transition-colors shrink-0">
                          {coverThumb ? (
                            <img
                              src={coverThumb}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Book className="w-4 h-4 text-[#60A5FA]" />
                          )}
                        </div>
                        <div className="flex-grow min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-white group-hover:text-[#93C5FD] truncate leading-snug transition-colors">
                              {displayInfo.title}
                            </p>
                            {series.sourceBadge && (
                              <span className="px-1.5 py-0.5 text-[9px] font-mono rounded bg-[#1E1E1E] border border-[#2F2F2F] text-neutral-400 shrink-0">
                                {series.sourceBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-[10.5px] text-neutral-400 truncate mt-0.5">
                            {displayInfo.subtitle}
                          </p>
                          <p className="text-[9.5px] text-neutral-500 font-mono truncate mt-0.5">
                            {series.url}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider rounded border bg-[#181818] text-neutral-300 border-[#262626] group-hover:bg-[#3B82F6]/15 group-hover:text-[#93C5FD] group-hover:border-[#3B82F6]/35 transition-colors">
                          Use
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const rect =
                              e.currentTarget.getBoundingClientRect();
                            if (
                              menuAnchor &&
                              menuAnchor.series.url === series.url
                            ) {
                              setMenuAnchor(null);
                            } else {
                              setMenuAnchor({ rect, series });
                            }
                          }}
                          className="w-7 h-7 rounded-lg bg-[#181818] hover:bg-[#222222] text-neutral-400 hover:text-white border border-[#262626] flex items-center justify-center transition-colors cursor-pointer"
                          title="Options"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Side-by-Side Primary Action CTA (only when importing single chapter or custom actionSlot) */}
        {actionSlot ? (
          actionSlot
        ) : !isSeriesCatalog ? (
          <Tooltip
            text={
              hasValidationError
                ? urlValidation?.error || "Please enter a valid chapter viewer link"
                : "Extract and slice panel images directly from this chapter URL"
            }
            placement="top"
            offset={8}
            disabled={isScraping}
          >
            <button
              type="button"
              onClick={handleImportClick}
              disabled={!canImportSingle}
              className={`flex h-11 items-center justify-center gap-2 px-4 sm:px-5 rounded-xl text-xs font-bold transition-all select-none border whitespace-nowrap ${
                !canImportSingle
                  ? "bg-[#161616] text-neutral-500 border-[#262626] cursor-not-allowed"
                  : "bg-[#3B82F6] hover:bg-[#2563EB] text-white border-blue-400/50 shadow-md shadow-blue-500/25 cursor-pointer active:scale-[0.98]"
              }`}
              aria-label="Import Chapter Images"
            >
              {isScraping ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  <span>Extracting…</span>
                </>
              ) : (
                <>
                  <ImageIcon className="h-4 w-4" />
                  <span>Import Chapter</span>
                  <ArrowRight className="h-3.5 w-3.5 hidden sm:inline" />
                </>
              )}
            </button>
          </Tooltip>
        ) : null}
      </div>

      {/* ── Deduplicated Footer Strip: Validation / Supported Sources / Saved Pills ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-h-[24px]">
        {hasValidationError ? (
          <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-300 text-xs font-medium">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="leading-tight">{urlValidation?.error}</span>
          </div>
        ) : isSeriesCatalog ? (
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] px-2.5 py-1 text-neutral-200 text-xs font-medium">
              <Layers className="w-3.5 h-3.5 shrink-0 text-[#3B82F6]" />
              <span>
                {parsedMeta.seriesTitle
                  ? `${parsedMeta.seriesTitle} — browse and import chapters below.`
                  : "Series chapters loaded automatically below."}
              </span>
            </div>
          </div>
        ) : isValid ? (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] px-2.5 py-1 text-neutral-200 text-xs font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#3B82F6]" />
                <span>
                  {parsedMeta.seriesTitle
                    ? `${parsedMeta.seriesTitle} · Ready to extract`
                    : "Valid chapter URL ready"}
                </span>
              </span>
            </div>

            {separatedData?.series_url && onToggleInlineSeries && (
              <button
                type="button"
                onClick={() => onToggleInlineSeries(separatedData.series_url!)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  showInlineSeries
                    ? "border-[#3B82F6] bg-[#3B82F6] hover:bg-[#2563EB] text-white"
                    : "border-[#2F2F2F] bg-[#1E1E1E] hover:bg-[#2A2A2A] hover:border-neutral-600 text-white"
                }`}
              >
                <Layers
                  className={`w-3 h-3 ${
                    showInlineSeries ? "text-white" : "text-[#3B82F6]"
                  }`}
                />
                <span>
                  {showInlineSeries
                    ? "Hide Series Chapters"
                    : "Browse All Series Chapters"}
                </span>
              </button>
            )}
          </div>
        ) : targetUrl.trim() ? (
          <div className="flex items-center gap-2 text-neutral-400 text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] animate-pulse shrink-0" />
            <span>Inspecting URL structure…</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[10.5px] font-mono text-neutral-500 mr-1">
                Supported:
              </span>
              {SUPPORTED_SOURCES.map((source) => (
                <span
                  key={source}
                  className="rounded-md border border-[#262626] bg-[#161616] px-1.5 py-0.5 text-[10px] font-mono text-neutral-300"
                >
                  {source}
                </span>
              ))}
            </div>

            {quickSavedItems.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10.5px] font-mono text-neutral-500 inline-flex items-center gap-1">
                  <Bookmark className="w-3 h-3 text-[#3B82F6]" />
                  Recent:
                </span>
                {quickSavedItems.map((item) => {
                  const info = formatSeriesDisplay(item.url, item.title, {
                    genre: item.genre,
                    episode: item.episode,
                  });
                  return (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => applyUrl(item.url, info.title)}
                      className="max-w-[160px] truncate rounded-md border border-[#2F2F2F] bg-[#1E1E1E] hover:bg-[#2A2A2A] hover:border-neutral-600 px-2 py-0.5 text-[10px] font-semibold text-white transition-colors cursor-pointer"
                      title={item.url}
                    >
                      {info.title}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Options Menu Portal */}
      {menuAnchor &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999]"
            onClick={(e) => {
              e.stopPropagation();
              setMenuAnchor(null);
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: "fixed",
                top:
                  menuAnchor.rect.bottom + 8 + 84 >
                  (typeof window !== "undefined" ? window.innerHeight : 1000)
                    ? Math.max(8, menuAnchor.rect.top - 84)
                    : menuAnchor.rect.bottom + 6,
                left: Math.max(12, menuAnchor.rect.right - 144),
              }}
              className="w-36 bg-[#161616] border border-[#2F2F2F] rounded-xl py-1.5 z-[100000] shadow-2xl animate-in fade-in-0 zoom-in-95 duration-100 select-none"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (menuAnchor.series.url) {
                    navigator.clipboard.writeText(menuAnchor.series.url);
                  }
                  setMenuAnchor(null);
                }}
                className="w-full px-3.5 py-2 text-left text-xs font-semibold text-neutral-200 hover:text-white hover:bg-[#3B82F6] flex items-center gap-2.5 transition-colors cursor-pointer group"
              >
                <Copy className="w-3.5 h-3.5 text-[#60A5FA] group-hover:text-white" />
                <span>Copy URL</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (menuAnchor.series.url) {
                    const target = menuAnchor.series.url;
                    FavoritesManager.removeEnteredUrl(target);
                    FavoritesManager.removeBookmark(target);
                    setDismissedUrls((prev) =>
                      prev.includes(target) ? prev : [...prev, target]
                    );
                    setSuggestions((prev) =>
                      prev.filter((item) => item.url !== target)
                    );
                  }
                  setMenuAnchor(null);
                }}
                className="w-full px-3.5 py-2 text-left text-xs font-semibold text-rose-400 hover:text-white hover:bg-rose-600 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
