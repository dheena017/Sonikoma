import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  History,
  Search,
  RefreshCw,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  BookOpenCheck,
  Plus,
  Sparkles,
  Folder,
  Tv,
  Swords,
  BookOpen,
  ExternalLink,
  X,
} from "lucide-react";
import ProjectCard from "@/features/platform/projects/components/ProjectCard";
import { ProjectCardSkeleton } from "@/shared/ui/loading";
import type { Project } from "@/features/platform/projects/types";
import { aiSeriesApi, AISeriesProject } from "@/features/intelligence/series/api/aiSeries";

interface StoredProject {
  imported_assets_count: number;
  project_id: string;
  url?: string;
  series_slug?: string | null;
  chapter_slug?: string | null;
  title?: string;
  genre?: string;
  author?: string;
  cover_image?: string;
  episode?: string;
  status?: string;
  panels_count?: number;
  created_at?: string;
  updated_at?: string;
  video_url?: string | null;
  synopsis?: string | null;
}

interface RecentProjectsSectionProps {
  recentProjects: StoredProject[];
  loadingProjects: boolean;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  showAll: boolean;
  setShowAll: (value: boolean | ((current: boolean) => boolean)) => void;
  filteredProjects: StoredProject[];
  displayedProjects: StoredProject[];
  fetchProjects: () => Promise<void> | void;
  navigateTo?: (path: string) => void;
  handleOpenProject: (project: Project) => void;
  handleRenameProject: (e: React.MouseEvent, project: Project) => void;
  handleDeleteProject: (e: React.MouseEvent, projectId: string) => void;
  handleExportProject: (e: React.MouseEvent, project: Project) => void;
  handleCopyLink: (e: React.MouseEvent, project: Project) => void;
  openMenuId: string | null;
  handleToggleMenu: (e: React.MouseEvent, projectId: string) => void;
  renamingProjectId: string | null;
  onSaveRename: (projectId: string, newName: string) => Promise<void>;
  onAiSeriesCountChange?: (count: number) => void;
}

const RecentProjectsSection: React.FC<RecentProjectsSectionProps> = ({
  recentProjects,
  loadingProjects,
  searchQuery,
  setSearchQuery,
  showAll,
  setShowAll,
  filteredProjects,
  displayedProjects,
  fetchProjects,
  navigateTo,
  handleOpenProject,
  handleRenameProject,
  handleDeleteProject,
  handleExportProject,
  handleCopyLink,
  openMenuId,
  handleToggleMenu,
  renamingProjectId,
  onSaveRename,
  onAiSeriesCountChange,
}) => {
  const [activeTab, setActiveTab] = useState<"normal" | "ai">("normal");
  const [statusFilter, setStatusFilter] = useState<"all" | "ready" | "pending">("all");
  const [aiSeriesList, setAiSeriesList] = useState<AISeriesProject[]>([]);
  const [loadingAiSeries, setLoadingAiSeries] = useState<boolean>(false);
  const [showAllAi, setShowAllAi] = useState<boolean>(false);

  const fetchAiSeries = useCallback(async () => {
    try {
      setLoadingAiSeries(true);
      const list = await aiSeriesApi.listSeries();
      const normalized = list || [];
      setAiSeriesList(normalized);
      onAiSeriesCountChange?.(normalized.length);
    } catch (e) {
      console.warn("Failed to fetch AI series for recent projects:", e);
    } finally {
      setLoadingAiSeries(false);
    }
  }, [onAiSeriesCountChange]);

  useEffect(() => {
    fetchAiSeries();
  }, [fetchAiSeries]);

  const handleRefresh = () => {
    if (activeTab === "normal") {
      fetchProjects();
    } else {
      fetchAiSeries();
    }
  };

  const filteredAiSeries = useMemo(() => {
    if (!searchQuery.trim()) return aiSeriesList;
    const q = searchQuery.toLowerCase().trim();
    return aiSeriesList.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.logline && s.logline.toLowerCase().includes(q)) ||
        (s.genre && s.genre.toLowerCase().includes(q)) ||
        (s.format_type && s.format_type.toLowerCase().includes(q))
    );
  }, [aiSeriesList, searchQuery]);

  const displayedAiSeries = showAllAi
    ? filteredAiSeries
    : filteredAiSeries.slice(0, 6);

  const statusFilteredProjects = useMemo(() => {
    if (statusFilter === "all") return filteredProjects;
    return filteredProjects.filter((p) => {
      const st = (p.status || "ready").toLowerCase();
      const isReady = st === "ready" || st === "completed";
      return statusFilter === "ready" ? isReady : !isReady;
    });
  }, [filteredProjects, statusFilter]);

  const statusCounts = useMemo(() => {
    let ready = 0;
    let pending = 0;
    for (const p of filteredProjects) {
      const st = (p.status || "ready").toLowerCase();
      if (st === "ready" || st === "completed") ready += 1;
      else pending += 1;
    }
    return { all: filteredProjects.length, ready, pending };
  }, [filteredProjects]);

  const visibleNormalProjects = showAll
    ? statusFilteredProjects
    : statusFilteredProjects.slice(0, 6);

  return (
    <div className="w-full bg-[#121212] border border-[#262626] rounded-xl p-5 space-y-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                <History className="h-4 w-4 text-[#3B82F6]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white leading-tight">
                  Recent Projects
                </h3>
                <p className="text-[11px] text-neutral-400">
                  {recentProjects.length} workspace projects · {aiSeriesList.length} AI series
                </p>
              </div>
            </div>

            {/* ── 2 TABS: NORMAL PROJECTS & AI SERIES ── */}
            <div className="flex items-center p-1 rounded-xl bg-[#0D0D0D] border border-[#262626] gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("normal")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  activeTab === "normal"
                    ? "bg-[#3B82F6] hover:bg-[#2563EB] border-[#3B82F6] text-white shadow-sm"
                    : "bg-[#1E1E1E] border-[#2F2F2F] text-white hover:bg-[#2A2A2A]"
                }`}
              >
                <Folder className={`w-3.5 h-3.5 ${activeTab === "normal" ? "text-white" : "text-[#3B82F6]"}`} />
                <span>Projects</span>
                {!loadingProjects && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      activeTab === "normal"
                        ? "bg-white/20 text-white"
                        : "bg-[#121212] text-neutral-300"
                    }`}
                  >
                    {filteredProjects.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("ai")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  activeTab === "ai"
                    ? "bg-[#3B82F6] hover:bg-[#2563EB] border-[#3B82F6] text-white shadow-sm"
                    : "bg-[#1E1E1E] border-[#2F2F2F] text-white hover:bg-[#2A2A2A]"
                }`}
              >
                <Sparkles
                  className={`w-3.5 h-3.5 ${
                    activeTab === "ai" ? "text-white" : "text-[#3B82F6]"
                  }`}
                />
                <span>AI Series</span>
                {!loadingAiSeries && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      activeTab === "ai"
                        ? "bg-white/20 text-white"
                        : "bg-[#121212] text-neutral-300"
                    }`}
                  >
                    {filteredAiSeries.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              title="Refresh projects"
              className="h-8 w-8 rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] hover:bg-[#2A2A2A] hover:border-neutral-600 transition-colors cursor-pointer text-white flex items-center justify-center"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#3B82F6] ${(activeTab === "normal" ? loadingProjects : loadingAiSeries) ? "animate-spin" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={() => navigateTo?.(activeTab === "normal" ? "/projects" : "/creative-suite/ai-series")}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] hover:bg-[#2A2A2A] hover:border-neutral-600 px-3 text-xs font-semibold text-white cursor-pointer whitespace-nowrap transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#3B82F6]" />
            </button>
          </div>
        </div>

        {/* Sub-toolbar: Filter pills + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 border-t border-[#1F1F1F]">
          {activeTab === "normal" ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: "all", label: "All", count: statusCounts.all },
                  { id: "ready", label: "Ready", count: statusCounts.ready },
                  { id: "pending", label: "Pending", count: statusCounts.pending },
                ] as const
              ).map((pill) => {
                const isSelected = statusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(pill.id);
                      setShowAll(false);
                    }}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#3B82F6] hover:bg-[#2563EB] text-white border-[#3B82F6]"
                        : "bg-[#1E1E1E] hover:bg-[#2A2A2A] text-white border-[#2F2F2F] hover:border-neutral-600"
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span
                      className={`text-[10px] font-mono px-1 rounded ${
                        isSelected ? "bg-white/20 text-white" : "text-neutral-400"
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-[11px] text-neutral-400">
              Showing {displayedAiSeries.length} of {filteredAiSeries.length} AI series
            </div>
          )}

          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-500" />
            <input
              type="text"
              placeholder={activeTab === "normal" ? "Search projects..." : "Search AI series..."}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowAll(false);
                setShowAllAi(false);
              }}
              className="w-full h-8 pl-8 pr-7 bg-[#0D0D0D] border border-[#2F2F2F] rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#3B82F6] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setShowAll(false);
                  setShowAllAi(false);
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {activeTab === "ai" ? (
        loadingAiSeries ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,195px),1fr))] gap-3">
            <ProjectCardSkeleton count={4} />
          </div>
        ) : filteredAiSeries.length === 0 ? (
          <div className="bg-neutral-900/20 border border-neutral-800/60 rounded-2xl p-10 text-center flex flex-col items-center gap-4">
            {searchQuery ? (
              <>
                <Search className="h-8 w-8 text-neutral-700" />
                <p className="text-sm font-bold text-neutral-400">
                  No AI series match "{searchQuery}"
                </p>
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-xs text-[#3B82F6] hover:text-[#93C5FD] font-bold cursor-pointer"
                >
                  Clear search
                </button>
              </>
            ) : (
              <>
                <Sparkles className="h-8 w-8 text-neutral-700" />
                <p className="text-sm font-bold text-neutral-400">
                  No AI series created yet
                </p>
                <p className="text-xs text-neutral-500 max-w-sm leading-relaxed">
                  Create a new AI Manhwa, Manga, or Anime series inside the Creative Suite.
                </p>
                <button
                  type="button"
                  onClick={() => navigateTo?.("/creative-suite/ai-series")}
                  className="flex items-center gap-2 px-4 py-2 bg-[#3B82F6] hover:bg-[#2563EB] border border-[#3B82F6] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-sm active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5 text-white" /> Open AI Series Studio
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,195px),1fr))] gap-3">
              {displayedAiSeries.map((s) => {
                const fmt = (s.format_type || "manhwa").toLowerCase();
                const studioUrl = `/creative-suite/ai-series/${s.series_id}?format=${fmt}`;
                const isAnime = fmt === "anime";
                const isManga = fmt === "comic_manga";
                const Icon = isAnime ? Tv : isManga ? Swords : BookOpen;
                const chapterCount =
                  s.sessions?.[0]?.chapters?.length || s.chapters_per_session || 8;

                return (
                  <div
                    key={s.series_id}
                    onClick={() => navigateTo?.(studioUrl)}
                    className="p-3.5 rounded-2xl bg-[#161616] hover:bg-[#1E1E1E] border border-[#2F2F2F] hover:border-neutral-600 transition-all duration-200 cursor-pointer space-y-2.5 group shadow-sm flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border border-[#2F2F2F] bg-[#1E1E1E] text-white capitalize flex items-center gap-1">
                          <Icon className="w-3 h-3 text-[#3B82F6]" />
                          {fmt.replace("_", " ")}
                        </span>
                        <span className="text-[10px] text-neutral-300 font-mono font-bold bg-[#121212] px-2 py-0.5 rounded-full border border-[#262626] shrink-0">
                          {chapterCount} Chapters
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-[#E5E5E5] group-hover:text-[#60A5FA] transition-colors line-clamp-1">
                          {s.title}
                        </h4>
                        <div className="flex items-center gap-1.5 text-[10.5px] text-neutral-500 font-mono truncate">
                          <span>{s.genre || "Action Fantasy"}</span>
                          <span>•</span>
                          <span className="capitalize truncate">{s.art_style?.replace(/_/g, " ") || "2D Cel"}</span>
                        </div>
                      </div>

                      {s.logline && (
                        <p className="text-[11px] text-neutral-400 line-clamp-2 font-sans leading-relaxed">
                          {s.logline}
                        </p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[#282834] flex items-center justify-between text-[11px] font-mono text-neutral-400 group-hover:text-white transition-colors">
                      <span className="font-bold text-[#3B82F6]">Launch Editor Studio</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#3B82F6] group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredAiSeries.length > 6 && (
              <div className="flex justify-center pt-2">
                <button
                  onClick={() => setShowAllAi((v) => !v)}
                  className="flex items-center gap-2 px-5 py-2.5 border border-[#2F2F2F] bg-[#1E1E1E] hover:bg-[#2A2A2A] hover:border-neutral-600 rounded-xl text-xs font-bold text-white transition-all cursor-pointer"
                >
                  {showAllAi ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" /> Show Less
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" /> Show{" "}
                      {filteredAiSeries.length - 6} More AI Series
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )
      ) : loadingProjects ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,195px),1fr))] gap-3">
          <ProjectCardSkeleton count={4} />
        </div>
      ) : statusFilteredProjects.length === 0 ? (
        <div className="bg-[#0D0D0D] border border-[#262626] rounded-xl p-10 text-center flex flex-col items-center gap-3">
          {searchQuery || statusFilter !== "all" ? (
            <>
              <Search className="h-7 w-7 text-neutral-600" />
              <p className="text-sm font-semibold text-neutral-300">
                {searchQuery
                  ? `No projects match "${searchQuery}"`
                  : `No ${statusFilter} projects yet`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
                className="px-3 py-1.5 rounded-lg bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs text-white font-semibold cursor-pointer transition-colors"
              >
                Reset filters
              </button>
            </>
          ) : (
            <>
              <BookOpenCheck className="h-7 w-7 text-neutral-600" />
              <p className="text-sm font-semibold text-neutral-300">
                No projects yet
              </p>
              <p className="text-xs text-neutral-500 max-w-xs">
                Scrape a URL above or open Video Studio to create your first webtoon project.
              </p>
              <button
                type="button"
                onClick={() => {
                  const tempId = `temp_${Date.now()}_${Math.random()
                    .toString(36)
                    .substring(2, 10)}`;
                  navigateTo?.(`/scraper/editor?id=${tempId}`);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-[#3B82F6] hover:bg-[#2563EB] border border-[#3B82F6] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-sm active:scale-95"
              >
                <Plus className="h-3.5 w-3.5 text-white" /> New Project
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,195px),1fr))] gap-3">
            {visibleNormalProjects.map((project) => {
              const projectCardItem: Project = {
                project_id: project.project_id,
                title: project.title || "Untitled Series",
                url: project.url || "",
                created_at: project.created_at || "",
                status: project.status || "ready",
                panels_count: project.panels_count ?? 0,
                imported_assets_count: project.imported_assets_count,
                series_slug: project.series_slug || undefined,
                chapter_slug: project.chapter_slug || undefined,
                genre: project.genre || undefined,
                author: project.author || undefined,
                cover_image: project.cover_image || undefined,
                synopsis: project.synopsis || undefined,
                episode: project.episode || undefined,
              };
              return (
                <ProjectCard
                  key={project.project_id}
                  project={projectCardItem}
                  onOpenProject={handleOpenProject}
                  onRename={handleRenameProject}
                  onDelete={handleDeleteProject}
                  onExport={handleExportProject}
                  onCopyLink={handleCopyLink}
                  openMenuId={openMenuId}
                  onToggleMenu={handleToggleMenu}
                  renamingProjectId={renamingProjectId}
                  onSaveRename={onSaveRename}
                />
              );
            })}
          </div>
          {statusFilteredProjects.length > 6 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="flex items-center gap-2 px-5 py-2 border border-[#2F2F2F] bg-[#1E1E1E] hover:bg-[#2A2A2A] hover:border-neutral-600 rounded-xl text-xs font-bold text-white transition-all cursor-pointer"
              >
                {showAll ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5 text-[#3B82F6]" /> Show Less
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5 text-[#3B82F6]" /> Show{" "}
                    {statusFilteredProjects.length - 6} More Projects
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default RecentProjectsSection;
