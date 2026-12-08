import React, { useCallback } from "react";
import { Film, Activity, Sparkles, Folder, Search, ArrowRight, X } from "lucide-react";
import ProjectCard from "@/features/platform/projects/components/ProjectCard";
import { ProjectCardSkeleton } from "@/shared/ui/loading";
import type { Project, AISeriesProject } from "../types";
import AISeriesGridCard from "@/features/intelligence/series/components/AISeriesGridCard";
import { navigateToDashboardPath } from "../utils/dashboardHelpers";

interface DashboardProjectSectionProps {
  themeMode: string;
  loading: boolean;
  error: string | null;
  projects: Project[];
  hasProjects: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeTab: "normal" | "ai";
  setActiveTab: (tab: "normal" | "ai") => void;
  aiSeriesList: AISeriesProject[];
  filteredAiSeries: AISeriesProject[];
  loadingAiSeries: boolean;
  openMenuId: string | null;
  renamingProjectId: string | null;
  onRetry: () => void;
  onNewSeries: () => void;
  onOpenProject: (project: Project) => void;
  onRename: (e: React.MouseEvent, project: Project) => void;
  onExport: (e: React.MouseEvent, project: Project) => void;
  onOpenCreativeSuite?: (e: React.MouseEvent, project: Project) => void;
  onDelete: (e: React.MouseEvent, projectId: string) => void;
  onDeleteAiSeries: (seriesId: string) => void;
  onToggleMenu: (e: React.MouseEvent, projectId: string) => void;
  onSaveRename: (projectId: string, newName: string) => void;
}

export default function DashboardProjectSection({
  loading,
  error,
  projects,
  hasProjects,
  searchQuery,
  setSearchQuery,
  activeTab,
  setActiveTab,
  filteredAiSeries,
  loadingAiSeries,
  openMenuId,
  renamingProjectId,
  onRetry,
  onNewSeries,
  onOpenProject,
  onRename,
  onExport,
  onOpenCreativeSuite,
  onDelete,
  onDeleteAiSeries,
  onToggleMenu,
  onSaveRename,
}: DashboardProjectSectionProps) {
  // Copy project workspace link to clipboard
  const handleCopyLink = useCallback((e: React.MouseEvent, projectItem: Project) => {
    e.stopPropagation();
    if (typeof window !== "undefined") {
      const link = `${window.location.origin}/workspace?id=${projectItem.project_id}`;
      navigator.clipboard.writeText(link);
    }
  }, []);

  /* ─────────────────────────────────────────────────────────────
   * 1. AI Series Tab Content
   * ───────────────────────────────────────────────────────────── */
  const renderAiSeriesContent = () => {
    if (loadingAiSeries) {
      return (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,195px),1fr))] gap-3">
          <ProjectCardSkeleton count={4} />
        </div>
      );
    }

    if (filteredAiSeries.length === 0) {
      return (
        <div className="border border-[#262626] bg-[#101010] rounded-2xl p-10 text-center flex flex-col items-center justify-center">
          <div className="w-14 h-14 rounded-2xl bg-[#181818] border border-[#2F2F2F] flex items-center justify-center text-[#3B82F6] mb-3">
            <Sparkles className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-white mb-1.5">No AI series yet</h3>
          <p className="text-xs text-neutral-400 max-w-sm mb-5 font-mono">
            {searchQuery
              ? `No AI series match "${searchQuery}".`
              : "You haven't generated any AI series yet. Launch the AI Studio to construct one!"}
          </p>
          <button
            onClick={() => navigateToDashboardPath("/creative-suite/ai-series")}
            className="px-5 py-2 bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl font-bold text-xs transition-all cursor-pointer shadow-lg inline-flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-white" />
            <span>Construct AI Series</span>
          </button>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,195px),1fr))] gap-3">
        {filteredAiSeries.slice(0, 8).map((series) => (
          <AISeriesGridCard
            key={series.series_id}
            series={series}
            onDelete={onDeleteAiSeries}
          />
        ))}
      </div>
    );
  };

  /* ─────────────────────────────────────────────────────────────
   * 2. Normal Projects Tab Content
   * ───────────────────────────────────────────────────────────── */
  const renderProjectsContent = () => {
    if (loading) {
      return (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,195px),1fr))] gap-3">
          <ProjectCardSkeleton count={4} />
        </div>
      );
    }

    if (error) {
      return (
        <div className="border border-red-500/20 bg-red-500/5 rounded-3xl p-12 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-3xl bg-red-900/20 border border-red-500/20 flex items-center justify-center text-red-500 mb-4">
            <Activity className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">Failed to load projects</h3>
          <p className="text-sm text-neutral-400 max-w-sm mb-6 font-mono">{error}</p>
          <button
            onClick={onRetry}
            className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold text-sm transition-all cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      );
    }

    if (projects.length === 0) {
      return (
        <div className="border border-white/5 bg-[#0b0b0e]/50 rounded-3xl p-12 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-3xl bg-neutral-900 border border-white/5 flex items-center justify-center text-neutral-500 mb-4">
            <Film className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">
            {hasProjects ? "No matching projects" : "No series yet"}
          </h3>
          <p className="text-sm text-neutral-400 max-w-sm mb-6 font-mono">
            {hasProjects
              ? `No projects found matching "${searchQuery}".`
              : "You haven't created any storyboard series yet. Start by scraping a webtoon URL!"}
          </p>
          <button
            onClick={onNewSeries}
            className="px-6 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl border border-white/10 font-bold text-sm transition-all cursor-pointer"
          >
            Start New Chapter
          </button>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,195px),1fr))] gap-3">
        {projects.slice(0, 8).map((project) => (
          <ProjectCard
            key={project.project_id}
            project={project}
            onOpenProject={onOpenProject}
            onRename={(e, projectItem) => onRename(e, projectItem)}
            onExport={(e, projectItem) => onExport(e, projectItem)}
            onOpenCreativeSuite={onOpenCreativeSuite}
            onCopyLink={(e, projectItem) => handleCopyLink(e, projectItem)}
            onDelete={(e, projectId) => onDelete(e, projectId)}
            openMenuId={openMenuId}
            onToggleMenu={(e, projectId) => onToggleMenu(e, projectId)}
            renamingProjectId={renamingProjectId}
            onSaveRename={onSaveRename}
          />
        ))}
      </div>
    );
  };

  /* ─────────────────────────────────────────────────────────────
   * 3. Main Return
   * ───────────────────────────────────────────────────────────── */
  return (
    <div className="min-w-0">
      {/* Tab Switcher & Section Title */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-base sm:text-lg font-bold flex items-center gap-2 text-[#E5E5E5]">
            <Film className="h-4 w-4 text-[#60A5FA]" />
            Recent Series
          </h2>

          {/* 2 Tabs: Normal Projects & AI Series */}
          <div className="flex items-center p-0.5 rounded-xl bg-[#101010] border border-[#262626] gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("normal")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "normal"
                  ? "bg-[#3B82F6] text-white shadow-sm"
                  : "text-neutral-400 hover:text-white hover:bg-[#1A1A1A]"
              }`}
            >
              <Folder className="w-3.5 h-3.5" />
              <span>Normal Projects</span>
              {!loading && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    activeTab === "normal"
                      ? "bg-white/20 text-white"
                      : "bg-[#1A1A1A] text-[#60A5FA] border border-[#262626]"
                  }`}
                >
                  {projects.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("ai")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "ai"
                  ? "bg-[#3B82F6] text-white shadow-sm"
                  : "text-neutral-400 hover:text-white hover:bg-[#1A1A1A]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#60A5FA]" />
              <span>AI Series Projects</span>
              {!loadingAiSeries && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    activeTab === "ai"
                      ? "bg-white/20 text-white"
                      : "bg-[#1A1A1A] text-[#60A5FA] border border-[#262626]"
                  }`}
                >
                  {filteredAiSeries.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Inline Filter Search + View All */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter series..."
              className="w-full h-8 pl-8 pr-7 rounded-xl bg-[#111111] border border-[#262626] focus:border-[#3B82F6]/60 text-xs text-white placeholder:text-neutral-500 focus:outline-none font-sans"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white cursor-pointer"
                aria-label="Clear filter"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              navigateToDashboardPath(
                activeTab === "ai" ? "/creative-suite/ai-series" : "/projects"
              )
            }
            className="h-8 px-2.5 rounded-xl bg-[#161616] hover:bg-[#1E1E1E] border border-[#262626] hover:border-[#3B82F6]/45 text-[11px] font-mono font-bold text-[#93C5FD] hover:text-white flex items-center gap-1 transition-all cursor-pointer shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Clean Tab Content Render */}
      {activeTab === "ai" ? renderAiSeriesContent() : renderProjectsContent()}
    </div>
  );
}
