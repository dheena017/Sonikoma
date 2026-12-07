import React, { useEffect, useState, useMemo, useRef } from "react";
import {
  Search,
  X,
  Check,
  FolderOpen,
  Layers,
  Clock,
  Loader2,
  AlertTriangle,
  Sparkles,
  Zap,
  Star,
  Film,
  PlusCircle,
  Activity,
  ExternalLink,
  RotateCcw,
  Trash2,
  Tv,
  Swords,
  BookOpen,
  ChevronDown,
} from "lucide-react";
import { useProjectStore } from"@/features/platform/projects/store/useProjectStore";
import HorizontalScrollStrip from "@/shared/ui/common/HorizontalScrollStrip";
import { getProxiedImageUrl, getSourceIcon, getSourceName } from"@/shared/utils";
import { timeAgo } from"@/shared/utils/dateUtils";
import { aiSeriesApi, AISeriesProject } from"@/features/intelligence/series/api/aiSeries";

interface ProjectItem {
  project_id: string;
  title: string;
  series_slug?: string;
  chapter_slug?: string;
  cover_image?: string;
  first_panel_image?: string;
  url?: string;
  status?: string;
  panels_count?: number;
  panel_count?: number;
  imported_assets_count?: number;
  panels?: any[];
  updated_at?: string;
  created_at?: string;
  episode?: any;
  genre?: string;
  author?: string;
  [key: string]: any;
}

interface ActiveProjectSelectorDrawerProps {
  fetchWithInterceptor?: any;
  navigateTo?: (path: string) => void;
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return"0s";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ?`${m}m ${s}s` :`${s}s`;
}

const SORT_OPTIONS: {
  id: "newest" | "oldest" | "panels" | "title";
  label: string;
}[] = [
  { id: "newest", label: "Newest First" },
  { id: "oldest", label: "Oldest First" },
  { id: "panels", label: "Most Panels" },
  { id: "title", label: "Title (A-Z)" },
];

export const ActiveProjectSelectorDrawer: React.FC<
  ActiveProjectSelectorDrawerProps
> = ({ fetchWithInterceptor, navigateTo }) => {
  const {
    activeProjectId,
    activeProjectData,
    projectState,
    missingProjectInfo,
    isDrawerOpen,
    isDirty,
    setDrawerOpen,
    setActiveProjectId,
    hydrateActiveProject,
    clearActiveProject,
  } = useProjectStore();

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<
    | "all"
    | "ai_series"
    | "recent"
    | "draft"
    | "processing"
    | "completed"
    | "favorites"
  >("all");
  const [aiSeriesList, setAiSeriesList] = useState<AISeriesProject[]>([]);
  const [loadingAiSeries, setLoadingAiSeries] = useState(false);
  const [sortBy, setSortBy] = useState<
    "newest" | "oldest" | "panels" | "title"
  >("newest");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    };
    if (isSortOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isSortOpen]);

  const currentSortLabel =
    SORT_OPTIONS.find((s) => s.id === sortBy)?.label || "Newest First";

  // Favorites management via localStorage
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("sonikoma_favorite_projects");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const toggleFavorite = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const updated = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        localStorage.setItem("sonikoma_favorite_projects",
          JSON.stringify(updated)
        );
      } catch {}
      return updated;
    });
  };

  // Unsaved changes confirmation modal state
  const [pendingProjectId, setPendingProjectId] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isDrawerOpen) {
      document.body.style.overflow ="hidden";
    } else {
      document.body.style.overflow ="";
    }
    return () => {
      document.body.style.overflow ="";
    };
  }, [isDrawerOpen]);

  // Fetch real project list & AI series when drawer opens
  useEffect(() => {
    if (!isDrawerOpen) return;

    let isMounted = true;
    const fetchProjectList = async () => {
      setLoading(true);
      try {
        const fetcher = fetchWithInterceptor || window.fetch;
        const token =
          localStorage.getItem("sonikoma_token") ||
          sessionStorage.getItem("sonikoma_token") ||"";

        const res = await fetcher("/api/v1/projects", {
          headers: token ? { Authorization:`Bearer ${token}` } : {},
        });

        if (res.ok) {
          const json = await res.json();
          const list =
            json.data || json.projects || (Array.isArray(json) ? json : []);
          if (isMounted) {
            setProjects(list);
          }
        }
      } catch (err) {
        console.error("Failed to fetch project list for drawer:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    const fetchAiSeries = async () => {
      setLoadingAiSeries(true);
      try {
        const aiList = await aiSeriesApi.listSeries();
        if (isMounted) {
          setAiSeriesList(aiList || []);
        }
      } catch (err) {
        console.warn("Failed to fetch AI series for drawer:", err);
      } finally {
        if (isMounted) setLoadingAiSeries(false);
      }
    };

    fetchProjectList();
    fetchAiSeries();

    return () => {
      isMounted = false;
    };
  }, [isDrawerOpen, fetchWithInterceptor]);

  // Real Filter & Sort projects
  const filteredProjects = useMemo(() => {
    let result = projects.filter((p) => {
      const titleMatch = (p.title ||"")
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const chapterMatch = (p.chapter_slug ||"")
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const matchesSearch = titleMatch || chapterMatch;

      if (!matchesSearch) return false;

      const status = (p.status ||"ready").toLowerCase();
      if (activeTab ==="favorites") return favorites.includes(p.project_id);
      if (activeTab ==="recent") return true;
      if (activeTab ==="draft") return status ==="draft";
      if (activeTab ==="processing") return status ==="processing";
      if (activeTab ==="completed")
        return status ==="completed" || status ==="ready";
      return true; //"all"
    });

    return result.sort((a, b) => {
      if (sortBy ==="newest") {
        return (
          new Date(b.created_at || b.updated_at || 0).getTime() -
          new Date(a.created_at || a.updated_at || 0).getTime()
        );
      }
      if (sortBy ==="oldest") {
        return (
          new Date(a.created_at || a.updated_at || 0).getTime() -
          new Date(b.created_at || b.updated_at || 0).getTime()
        );
      }
      if (sortBy ==="panels") {
        const countA = a.panels_count ?? a.panel_count ?? a.panels?.length ?? 0;
        const countB = b.panels_count ?? b.panel_count ?? b.panels?.length ?? 0;
        return countB - countA;
      }
      if (sortBy ==="title") {
        return (a.title ||"").localeCompare(b.title ||"");
      }
      return 0;
    });
  }, [projects, searchQuery, activeTab, sortBy, favorites]);

  // Real Filter AI Series
  const filteredAiSeries = useMemo(() => {
    let result = aiSeriesList;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          (s.logline && s.logline.toLowerCase().includes(q)) ||
          (s.genre && s.genre.toLowerCase().includes(q)) ||
          (s.format_type && s.format_type.toLowerCase().includes(q))
      );
    }
    return result;
  }, [aiSeriesList, searchQuery]);

  const executeActivation = async (id: string) => {
    setActiveProjectId(id);
    await hydrateActiveProject(id, fetchWithInterceptor);

    // Update URL query param
    const url = new URL(window.location.href);
    url.searchParams.set("project_id", id);
    window.history.replaceState({},"", url.toString());

    setDrawerOpen(false);
  };

  const handleSelectProject = (id: string) => {
    if (id === activeProjectId) {
      setDrawerOpen(false);
      return;
    }

    if (isDirty) {
      setPendingProjectId(id);
      setShowConfirmModal(true);
    } else {
      executeActivation(id);
    }
  };

  const handleConfirmSwitch = () => {
    if (pendingProjectId) {
      executeActivation(pendingProjectId);
      setPendingProjectId(null);
    }
    setShowConfirmModal(false);
  };

  // Compute real metrics from active project data
  const activePanels = activeProjectData?.panels || [];
  const activeProjectObj = activeProjectData?.project;

  // Real panel count: use DB panels_count if panels array isn't loaded yet
  const activePanelsCount: number =
    activePanels.length > 0
      ? activePanels.length
      : activeProjectObj?.panels_count ?? 0;

  const activeDurationSeconds = activePanels.reduce(
    (acc: number, p: any) => acc + (p.duration || p.audio_duration || 3),
    0
  );
  const activeSpeechCount = activePanels.filter(
    (p: any) =>
      p.speech_text || p.narration_text || (p.dialogue && p.dialogue.length > 0)
  ).length;
  const activeAudioCount = activePanels.filter(
    (p: any) =>
      p.audio_url || p.narration_url || p.audio_path || p.generated_audio
  ).length;
  const activeProgressPct =
    activePanelsCount > 0
      ? Math.min(
          100,
          Math.round(
            ((activeSpeechCount + activeAudioCount) / (activePanelsCount * 2)) *
              100
          )
        )
      : 0;

  const activeCover =
    activeProjectObj?.cover_image ||
    activeProjectObj?.first_panel_image ||
    activePanels[0]?.image_url ||
    null;
  const ActiveSourceIcon = getSourceIcon(activeProjectObj?.url ||"");
  const activeSourceName = getSourceName(activeProjectObj?.url ||"");

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed top-[var(--desktop-titlebar-h,0px)] bottom-[var(--desktop-statusbar-h,0px)] left-0 right-0 z-50 overflow-hidden flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed top-[var(--desktop-titlebar-h,0px)] bottom-[var(--desktop-statusbar-h,0px)] left-0 right-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={() => setDrawerOpen(false)}
      />

      {/* Drawer Panel */}
      <div className="relative w-full max-w-lg h-full bg-[#121212] border-l border-[#2F2F2F] text-[#E5E5E5] shadow-2xl flex flex-col z-10 animate-fade-in">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[#2F2F2F] flex items-center justify-between gap-3 bg-[#181818] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4 text-[#60A5FA]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-white font-sans tracking-tight truncate">
                Select Active Project
              </h3>
              <p className="text-[11px] text-neutral-400 font-sans truncate">
                Switch active workspace context
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {navigateTo && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    navigateTo("/projects");
                  }}
                  className="h-8 px-2.5 rounded-xl bg-[#222222] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 text-neutral-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  title="View All Projects"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                  <span className="hidden sm:inline">All Projects</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    navigateTo("/scraper");
                  }}
                  className="h-8 px-3 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-sm"
                  title="Scrape Webtoon / New Project"
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">New Project</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close project selector"
              className="h-8 w-8 rounded-xl text-neutral-400 hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ─── Global Project Context Banner (4 States: idle, loading, missing, active) ─── */}
        {(() => {
          if (
            projectState ==="missing" ||
            (activeProjectId &&
              !activeProjectData &&
              !useProjectStore.getState().isHydrating)
          ) {
            const missingId =
              missingProjectInfo?.missingId || activeProjectId ||"Unknown ID";
            const isJobId =
              missingProjectInfo?.isJobId || missingId.startsWith("job_");

            return (
              <div className="p-4 border-b border-rose-500/20 bg-[#141414] space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider flex items-center gap-1.5 font-mono">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />{""}
                    Project Unavailable
                  </span>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-400 font-mono">
                    Missing 404
                  </span>
                </div>

                <div className="bg-[#181818] border border-rose-500/30 rounded-2xl p-3.5 space-y-3">
                  <div>
                    <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      {isJobId
                        ?`Processing Job ID"${missingId}"`
                        :`Requested Project ID"${missingId}"`}
                    </h4>
                    <p className="text-xs text-neutral-300 mt-1 leading-relaxed">
                      {isJobId
                        ?"This identifier is a processing job ID and is no longer associated with an active project record. The project selector chooses projects, not processing jobs."
                        :"The requested project could not be found or may have been deleted from the database."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    {!isJobId && (
                      <button
                        onClick={() => {
                          hydrateActiveProject(missingId, fetchWithInterceptor);
                        }}
                        className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-750 text-white rounded-xl text-xs font-bold transition-all border border-neutral-700 cursor-pointer flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-neutral-300" />
                        <span>Retry Load</span>
                      </button>
                    )}

                    <button
                      onClick={() => clearActiveProject()}
                      className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded-xl text-xs font-bold transition-all border border-rose-500/40 cursor-pointer flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Workspace</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          }

          if (
            projectState ==="loading" ||
            (activeProjectId && !activeProjectData)
          ) {
            return (
              <div className="p-4 border-b border-[#2F2F2F] bg-[#141414] space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-[#3B82F6] tracking-wider flex items-center gap-1.5 font-mono">
                    <Activity className="w-3.5 h-3.5 text-[#3B82F6] animate-spin" />{""}
                    Active Project Context
                  </span>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#60A5FA] font-mono">
                    Loading...
                  </span>
                </div>
                <div className="bg-[#1E1E1E] border border-[#2F2F2F] rounded-2xl p-4 flex items-center gap-3 animate-pulse">
                  <div className="w-12 h-12 rounded-xl bg-neutral-800 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-neutral-800 rounded w-1/2" />
                    <div className="h-3 bg-neutral-800 rounded w-1/3" />
                  </div>
                </div>
              </div>
            );
          }

          if (!activeProjectId || !activeProjectData) {
            return (
              <div className="px-4 py-2.5 border-b border-[#2F2F2F] bg-[#141414] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <p className="text-xs text-neutral-300 truncate">
                    No active project selected — choose one below
                  </p>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border border-white/[0.08] bg-white/[0.04] text-neutral-400 shrink-0">
                  Idle
                </span>
              </div>
            );
          }

          // Active State
          const proj = activeProjectData.project;
          const importedCount =
            proj?.imported_assets_count ??
            activeProjectData.scrapedImages?.length ??
            0;
          const hasVideo = !!proj?.video_url;
          const statusLower = (proj?.status ||"pending").toLowerCase();
          const statusColor =
            statusLower ==="processing"
              ?"text-amber-400 bg-amber-500/10 border-amber-500/30"
              : statusLower ==="draft"
              ?"text-neutral-400 bg-neutral-800 border-neutral-700"
              : statusLower ==="completed" || statusLower ==="ready"
              ?"text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
              :"text-blue-400 bg-blue-500/10 border-blue-500/30";

          // Build a clean subtitle: prefer"Ep. X" or chapter slug short form
          const episodeLabel = proj?.episode
            ?`Ep. ${proj.episode}`
            : proj?.chapter_slug
            ? proj.chapter_slug.length > 24
              ? proj.chapter_slug.slice(0, 24) +"…"
              : proj.chapter_slug
            : null;

          const infoLine = [
            proj?.author ?`by ${proj.author}` : null,
            episodeLabel,
            proj?.genre,
          ]
            .filter(Boolean)
            .join(" ·");

          return (
            <div className="p-3 border-b border-[#262626] bg-[#141414]">
              {/* Compact Active Project Card */}
              <div className="bg-[#181818] border border-[#282828] hover:border-neutral-700 rounded-xl p-2.5 flex items-center justify-between gap-3 shadow-sm transition-all">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-black border border-[#282828] shrink-0 relative">
                    {activeCover ? (
                      <img
                        src={getProxiedImageUrl(activeCover, proj?.url)}
                        alt={proj?.title}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#121212] flex items-center justify-center text-[#3B82F6] font-bold text-sm">
                        {proj?.title?.charAt(0).toUpperCase() || "P"}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <ActiveSourceIcon className="w-3 h-3 text-neutral-400 shrink-0" />
                      <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">
                        {activeSourceName}
                      </span>
                      {hasVideo && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#121212] text-[#3B82F6] border border-[#3B82F6]/30 font-mono">
                          VIDEO ✓
                        </span>
                      )}
                      <span className="text-[9px] font-mono text-neutral-500">•</span>
                      <span className="text-[10px] font-mono text-neutral-400">
                        {activePanelsCount} panels
                      </span>
                      {importedCount > 0 && (
                        <>
                          <span className="text-[9px] font-mono text-neutral-500">•</span>
                          <span className="text-[10px] font-mono text-[#3B82F6]">
                            {importedCount} imported
                          </span>
                        </>
                      )}
                    </div>
                    <h4 className="font-bold text-xs text-white truncate leading-tight">
                      {proj?.title || "Untitled Project"}
                    </h4>
                    {infoLine && (
                      <p className="text-[10px] text-neutral-400 font-mono truncate">
                        {infoLine}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {navigateTo && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setDrawerOpen(false);
                          navigateTo(
                            `/scraper/editor?project_id=${encodeURIComponent(
                              activeProjectId!
                            )}`
                          );
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-[11px] font-semibold flex items-center gap-1 transition-all shadow-xs cursor-pointer active:scale-95"
                        title="Open Studio Editor"
                      >
                        <Film className="w-3 h-3" />
                        <span>Studio</span>
                      </button>

                      {proj?.series_slug && (
                        <button
                          onClick={() => {
                            setDrawerOpen(false);
                            navigateTo(
                              `/projects/${encodeURIComponent(
                                proj.series_slug!
                              )}`
                            );
                          }}
                          className="px-2 py-1.5 rounded-lg bg-[#141414] hover:bg-[#222222] border border-[#282828] text-neutral-200 hover:text-white text-[11px] font-medium flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                          title="Open Series Details Page"
                        >
                          <FolderOpen className="w-3 h-3 text-[#3B82F6]" />
                          <span>Series</span>
                        </button>
                      )}
                    </div>
                  )}
                  <button
                    onClick={() => clearActiveProject()}
                    className="p-1.5 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    title="Deactivate / Clear active project"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Search & Filter Controls */}
        <div className="px-4 py-3 border-b border-[#2F2F2F] bg-[#141414] space-y-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-8 bg-[#1E1E1E] border border-[#2F2F2F] hover:border-neutral-600 focus:border-[#3B82F6] rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="relative shrink-0" ref={sortRef}>
              <button
                type="button"
                onClick={() => setIsSortOpen((prev) => !prev)}
                className={`h-9 px-3 bg-[#1E1E1E] border rounded-xl text-xs font-medium flex items-center gap-2 transition-all cursor-pointer select-none active:scale-95 whitespace-nowrap ${
                  isSortOpen
                    ? "border-[#3B82F6]/50 text-white bg-[#2A2A2A]"
                    : "border-[#2F2F2F] text-neutral-200 hover:border-neutral-600 hover:text-white"
                }`}
                title="Sort projects"
              >
                <span>{currentSortLabel}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 ${
                    isSortOpen ? "rotate-180 text-white" : ""
                  }`}
                />
              </button>

              {isSortOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-40 rounded-xl border border-[#2F2F2F] bg-[#1E1E1E] p-1 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
                  {SORT_OPTIONS.map((opt) => {
                    const isSelected = sortBy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSortBy(opt.id);
                          setIsSortOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#3B82F6]/15 text-white font-semibold"
                            : "text-neutral-300 hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#60A5FA]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Category Filter Tabs with Left/Right Scroll Arrows */}
          <HorizontalScrollStrip className="text-xs" scrollStep={170}>
            {[
              { id: "all", label: "All Projects" },
              {
                id: "ai_series",
                label: "AI Series",
                isAi: true,
                count: aiSeriesList.length,
              },
              { id: "favorites", label: "Favorites", isFav: true },
              { id: "recent", label: "Recent" },
              { id: "draft", label: "Drafts" },
              { id: "processing", label: "Processing" },
              { id: "completed", label: "Completed" },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`h-8 px-3 rounded-xl transition-all text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 border ${
                    isActive
                      ? "bg-[#3B82F6]/15 text-white border-[#3B82F6]/35 font-semibold"
                      : "text-neutral-400 bg-[#1E1E1E] border-[#2F2F2F] hover:text-white hover:border-neutral-600 hover:bg-[#2A2A2A]"
                  }`}
                >
                  {tab.isAi && (
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  {tab.isFav && (
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                  )}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold tabular-nums ${
                        isActive
                          ? "bg-[#3B82F6]/25 text-[#93C5FD]"
                          : "bg-white/[0.07] text-neutral-400"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </HorizontalScrollStrip>
        </div>

        {/* Real Projects List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 custom-scrollbar bg-[#121212]">
          {activeTab ==="ai_series" ? (
            loadingAiSeries ? (
              <div className="flex flex-col items-center justify-center py-20 text-[#9CA3AF] gap-3">
                <Loader2 className="w-7 h-7 animate-spin text-[#3B82F6]" />
                <span className="text-xs font-mono">
                  Loading AI Series projects...
                </span>
              </div>
            ) : filteredAiSeries.length === 0 ? (
              <div className="text-center py-16 px-4 text-[#9CA3AF] space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[#181818] border border-[#2F2F2F] flex items-center justify-center mx-auto text-[#6B7280]">
                  <Sparkles className="w-7 h-7 text-amber-400/80" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#E5E5E5]">
                    No AI Series found
                  </p>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    {searchQuery
                      ?`No AI series match"${searchQuery}".`
                      :"No AI series created yet. Generate one in the AI Studio."}
                  </p>
                </div>
                {navigateTo && (
                  <button
                    onClick={() => {
                      setDrawerOpen(false);
                      navigateTo("/scraper");
                    }}
                    className="btn-primary px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 uppercase tracking-wider"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Create AI Series</span>
                  </button>
                )}
              </div>
            ) : (
              filteredAiSeries.map((s) => {
                const fmt = (s.format_type ||"manhwa").toLowerCase();
                const isAnime = fmt ==="anime";
                const isManga = fmt ==="comic_manga";
                const FormatIcon = isAnime ? Tv : isManga ? Swords : BookOpen;
                const chapterCount =
                  s.sessions?.[0]?.chapters?.length ||
                  s.chapters_per_session ||
                  s.total_episodes ||
                  8;
                const studioUrl = `/creative-suite/ai-series/${s.series_id}?format=${fmt}`;

                return (
                  <div
                    key={s.series_id}
                    onClick={() => {
                      setDrawerOpen(false);
                      navigateTo?.(studioUrl);
                    }}
                    className="group relative p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 bg-[#181818] hover:bg-[#262626] border-[#2F2F2F] hover:border-neutral-700 shadow-sm"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-neutral-900 border border-[#2F2F2F] shrink-0 relative flex items-center justify-center">
                        {s.cover_image_url ? (
                          <img
                            src={s.cover_image_url}
                            alt={s.title}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <FormatIcon className="w-5 h-5 text-[#3B82F6]" />
                        )}
                      </div>

                      <div className="min-w-0 flex flex-col space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <FormatIcon className="w-3 h-3 text-[#3B82F6] shrink-0" />
                          <span className="text-[10px] text-[#60A5FA] font-mono uppercase font-bold truncate">
                            {fmt.replace("_", "")}
                          </span>
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md border font-mono capitalize text-[#10B981] bg-[#10B981]/10 border-[#10B981]/30">
                            Ready
                          </span>
                        </div>
                        <h4 className="font-extrabold text-xs text-[#E5E5E5] truncate group-hover:text-white transition-colors">
                          {s.title}
                        </h4>

                        <div className="flex items-center gap-2 text-[11px] text-[#9CA3AF] flex-wrap">
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Layers className="w-3 h-3 text-[#9CA3AF]" />
                            {chapterCount}{""}
                            {chapterCount === 1 ?"Chapter" :"Chapters"}
                          </span>
                          <span>•</span>
                          <span className="font-mono text-[#F59E0B]">
                            {s.genre ||"Action Fantasy"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDrawerOpen(false);
                          navigateTo?.(studioUrl);
                        }}
                        className="btn-primary px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <span>Open Studio</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )
          ) : loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-[#9CA3AF] gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#3B82F6]" />
              <span className="text-xs font-mono">
                Loading real projects...
              </span>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="text-center py-16 px-4 text-[#9CA3AF] space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#181818] border border-[#2F2F2F] flex items-center justify-center mx-auto text-[#6B7280]">
                <FolderOpen className="w-7 h-7" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#E5E5E5]">
                  No projects found
                </p>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  {searchQuery
                    ?"No matches for your search term."
                    :"No projects in this category."}
                </p>
              </div>
              {navigateTo && (
                <button
                  onClick={() => {
                    setDrawerOpen(false);
                    navigateTo("/scraper");
                  }}
                  className="btn-primary px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 uppercase tracking-wider"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Create Project</span>
                </button>
              )}
            </div>
          ) : (
            filteredProjects.map((p) => {
              const isActive = p.project_id === activeProjectId;
              const isFav = favorites.includes(p.project_id);
              const cover =
                p.cover_image ||
                p.first_panel_image ||
                p.panels?.[0]?.image_url;
              const panelCount =
                p.panels_count ?? p.panel_count ?? p.panels?.length ?? 0;
              const importedCount = p.imported_assets_count ?? 0;
              const status = (p.status ||"ready").toLowerCase();
              const ItemSourceIcon = getSourceIcon(p.url ||"");
              const itemSourceName = getSourceName(p.url ||"");
              const itemTimeAgo = timeAgo(p.created_at || p.updated_at);

              const statusColor =
                status ==="processing"
                  ?"text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/30"
                  : status ==="draft"
                  ?"text-[#9CA3AF] bg-[#181818] border-[#2F2F2F]"
                  : status ==="completed" || status ==="ready"
                  ?"text-[#10B981] bg-[#10B981]/10 border-[#10B981]/30"
                  :"text-[#9CA3AF] bg-[#181818] border-[#2F2F2F]";

              return (
                <div
                  key={p.project_id}
                  onClick={() => handleSelectProject(p.project_id)}
                  className={`group relative p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isActive
                      ? "bg-[#1C1C1C] border-[#383838] shadow-md"
                      : "bg-[#181818] hover:bg-[#222222] border-[#2A2A2A] hover:border-neutral-700"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-black border border-[#2F2F2F] shrink-0 relative">
                      {cover ? (
                        <img
                          src={getProxiedImageUrl(cover, p.url)}
                          alt={p.title}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#121212] flex items-center justify-center text-[#3B82F6] font-bold text-sm border border-[#2F2F2F]">
                          {p.title?.charAt(0).toUpperCase() || "P"}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex flex-col space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <ItemSourceIcon className="w-3 h-3 text-[#9CA3AF] shrink-0" />
                        <span className="text-[10px] text-[#9CA3AF] font-mono uppercase truncate">
                          {itemSourceName}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border font-mono capitalize ${statusColor}`}
                        >
                          {status}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-xs text-[#E5E5E5] truncate group-hover:text-white transition-colors">
                        {p.title}
                      </h4>

                      <div className="flex items-center gap-2 text-[11px] text-[#9CA3AF] flex-wrap">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Layers className="w-3 h-3 text-[#9CA3AF]" />
                          {panelCount} {panelCount === 1 ? "Panel" : "Panels"}
                        </span>
                        {importedCount > 0 && (
                          <>
                            <span>•</span>
                            <span className="font-mono text-[#3B82F6]">
                              {importedCount} imported
                            </span>
                          </>
                        )}
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[#9CA3AF]">
                          <Clock className="w-3 h-3 text-[#9CA3AF]" />
                          {itemTimeAgo}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Favorite Star Button */}
                    <button
                      onClick={(e) => toggleFavorite(e, p.project_id)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isFav
                          ? "text-[#F59E0B]"
                          : "text-[#6B7280] hover:text-[#9CA3AF]"
                      }`}
                      title={
                        isFav ? "Remove from Favorites" : "Add to Favorites"
                      }
                    >
                      <Star
                        className={`w-4 h-4 ${isFav ? "fill-[#F59E0B]" : ""}`}
                      />
                    </button>

                    {isActive ? (
                      <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl text-xs font-semibold bg-[#3B82F6]/15 text-[#93C5FD] border border-[#3B82F6]/35 select-none">
                        <Check className="w-3.5 h-3.5 text-[#60A5FA]" />
                        <span>Active</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectProject(p.project_id);
                        }}
                        className="h-8 px-3 rounded-xl bg-white/[0.06] hover:bg-[#3B82F6] border border-white/[0.08] hover:border-[#3B82F6] text-neutral-200 hover:text-white text-xs font-semibold transition-all cursor-pointer active:scale-95"
                      >
                        Activate
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Confirmation Modal for Unsaved Changes */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2F2F2F] rounded-2xl max-w-sm w-full p-5 text-center shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400 mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-bold text-white mb-1">
              Switch Active Project?
            </h3>
            <p className="text-xs text-neutral-400 mb-5 leading-relaxed font-sans">
              Your current workspace has unsaved changes. Switching active
              projects will hydrate the new project state.
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Stay Here
              </button>
              <button
                onClick={handleConfirmSwitch}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shadow-lg cursor-pointer"
              >
                Switch Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActiveProjectSelectorDrawer;
