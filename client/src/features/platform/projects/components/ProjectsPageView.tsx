import React from "react";
import { Sparkles } from "lucide-react";
import ProjectsPageHeader from "@/features/platform/projects/components/ProjectsPageHeader";
import ProjectsFilters from "@/features/platform/projects/components/ProjectsFilters";
import ProjectsStats from "@/features/platform/projects/components/ProjectsStats";
import ProjectsPageResultView from "@/features/platform/projects/components/ProjectsPageResultView";
import ProjectsStudioSummary from "@/features/platform/projects/components/ProjectsStudioSummary";
import AISeriesGridCard from "@/features/intelligence/series/components/AISeriesGridCard";
import { ProjectCardSkeleton } from "@/shared/ui/loading";
import type { AISeriesProject } from "@/features/intelligence/series/api/aiSeries";
import type {
  Project,
  ViewMode,
  Series,
} from "@/features/platform/projects/types";

export interface ProjectsPageViewProps {
  projectsLength?: number;
  projects?: Project[];
  filteredProjects: Project[];
  filteredSeries: Series[];
  loading: boolean;
  error: string | null;
  searchQuery: string;
  statusFilter: string;
  genreFilter: string;
  sortBy: string;
  viewMode: ViewMode;
  selectedProjects: Set<string>;
  openMenuId: string | null;
  renamingProjectId: string | null;
  stats: {
    totalProjects: number;
    completedProjects: number;
    processingProjects?: number;
    draftProjects?: number;
    totalChapters?: number;
    totalPanels: number;
    totalAssets?: number;
    aiSeriesCount?: number;
  };
  uniqueGenres?: string[];
  combinedGenres?: string[];
  setSearchQuery: (value: string) => void;
  setStatusFilter: (value: string) => void;
  setGenreFilter: (value: string) => void;
  setSortBy: (value: string) => void;
  setViewMode: (value: ViewMode) => void;
  resetFilters?: () => void;
  handleNewSeries: () => void;
  handleOpenProject: (project: Project) => void;
  handleOpenSeries: (series: any) => void;
  handleOpenCreativeSuite: (e: React.MouseEvent, project: Project) => void;
  handleExport: (e: React.MouseEvent, project: Project) => void;
  handleRename: (e: React.MouseEvent, project: Project) => void;
  handleOpenDetails: (e: React.MouseEvent, project: Project) => void;
  handleCopyLink: (e: React.MouseEvent, project: Project) => void;
  handleDeleteSingle: (e: React.MouseEvent, projectId: string) => Promise<void>;
  handleBulkDelete: () => Promise<void>;
  toggleSelection: (e: React.MouseEvent, projectId: string) => void;
  toggleMenu: (e: React.MouseEvent, projectId: string) => void;
  toggleSelectAll: () => void;
  clearSelection: () => void;
  saveProjectName: (projectId: string, newName: string) => Promise<void>;

  // AI Series (provided by useProjectsPage controller)
  aiSeriesList?: AISeriesProject[];
  loadingAiSeries?: boolean;
  filteredAiSeries?: AISeriesProject[];
  isAiTab?: boolean;
  handleDeleteAiSeries?: (seriesId: string) => Promise<void>;
}

export default function ProjectsPageView({
  projectsLength,
  projects,
  filteredProjects,
  filteredSeries,
  loading,
  error,
  searchQuery,
  statusFilter,
  genreFilter,
  sortBy,
  viewMode,
  selectedProjects,
  openMenuId,
  renamingProjectId,
  stats,
  uniqueGenres = ["All"],
  combinedGenres = ["All"],
  setSearchQuery,
  setStatusFilter,
  setGenreFilter,
  setSortBy,
  setViewMode,
  resetFilters,
  handleNewSeries,
  handleOpenProject,
  handleOpenSeries,
  handleOpenCreativeSuite,
  handleExport,
  handleRename,
  handleOpenDetails,
  handleCopyLink,
  handleDeleteSingle,
  handleBulkDelete,
  toggleSelection,
  toggleMenu,
  toggleSelectAll,
  clearSelection,
  saveProjectName,
  aiSeriesList = [],
  loadingAiSeries = false,
  filteredAiSeries = [],
  isAiTab = false,
  handleDeleteAiSeries,
}: ProjectsPageViewProps) {
  const totalItemCount = projectsLength ?? (projects?.length || 0);
  const hasContent = totalItemCount > 0 || aiSeriesList.length > 0;

  const navigateTo = (path: string) => {
    const nav = (window as any).navigateTo;
    if (typeof nav === "function") nav(path);
    else window.location.href = path;
  };

  return (
    <div className="w-full min-w-0 flex-1 flex flex-col text-[#E5E5E5] animate-fade-in relative z-10">
      {/* ── MAIN COVER WRAPPER CARD ── */}
      <div className="flex-1 rounded-[24px] sm:rounded-[28px] border border-[#2F2F2F] bg-gradient-to-b from-[#181818] via-[#141414] to-[#0E0E0E] p-5 sm:p-7 lg:p-8 shadow-2xl space-y-8 relative overflow-hidden text-left">
        {/* 1. Header with Search and CTAs */}
        <div className="relative z-10">
          <ProjectsPageHeader
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onNewSeries={handleNewSeries}
            onOpenScraper={() => navigateTo("/scraper")}
            onOpenAiStudio={() => navigateTo("/creative-suite/ai-series")}
          />
        </div>

        {/* 2. Top Metric Statistics Cards */}
        {!loading && (
          <div className="relative z-10">
            <ProjectsStats
              stats={stats}
              statusFilter={statusFilter}
              onStatusChange={setStatusFilter}
              showTabs={true}
              aiSeriesCount={stats.aiSeriesCount ?? aiSeriesList.length}
            />
          </div>
        )}

        {/* 3. Filters and Controls Bar */}
        {!loading &&
          (hasContent || isAiTab || Boolean(searchQuery)) && (
            <ProjectsFilters
              genreFilter={genreFilter}
              onGenreChange={setGenreFilter}
              genres={combinedGenres}
              sortBy={sortBy}
              onSortChange={setSortBy}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              totalCount={
                isAiTab ? filteredAiSeries.length : filteredSeries.length
              }
              selectedCount={selectedProjects.size}
              onToggleSelectAll={toggleSelectAll}
              showSelectAll={!isAiTab}
              hasActiveFilters={
                Boolean(searchQuery) ||
                genreFilter !== "All" ||
                statusFilter !== "All"
              }
              onResetFilters={
                resetFilters ||
                (() => {
                  setSearchQuery("");
                  setGenreFilter("All");
                  setStatusFilter("All");
                })
              }
            />
          )}

        {/* 4. Results Area */}
        <div>
          {isAiTab ? (
            loadingAiSeries ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,195px),1fr))] gap-3">
                <ProjectCardSkeleton count={8} />
              </div>
            ) : filteredAiSeries.length === 0 ? (
              <div className="border border-[#2F2F2F] bg-[#141414] rounded-2xl p-10 text-center flex flex-col items-center justify-center max-w-xl mx-auto mt-6">
                <div className="w-14 h-14 rounded-2xl bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center text-[#3B82F6] mb-4">
                  <Sparkles className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">
                  No AI series found
                </h3>
                <p className="text-sm text-neutral-400 max-w-sm mb-6">
                  {searchQuery
                    ? `No AI series match "${searchQuery}".`
                    : "You haven't created any AI generated series yet. Construct your first series in the studio!"}
                </p>
                <button
                  type="button"
                  onClick={() => navigateTo("/creative-suite/ai-series")}
                  className="px-6 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-lg font-bold text-xs transition-colors cursor-pointer inline-flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>Construct AI Series</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,195px),1fr))] gap-3 stagger-container">
                {filteredAiSeries.map((s) => (
                  <AISeriesGridCard
                    key={s.series_id}
                    series={s}
                    onDelete={handleDeleteAiSeries}
                  />
                ))}
              </div>
            )
          ) : (
            <ProjectsPageResultView
              projectsLength={totalItemCount}
              filteredProjects={filteredProjects}
              filteredSeries={filteredSeries}
              loading={loading}
              error={error}
              viewMode={viewMode}
              selectedProjects={selectedProjects}
              openMenuId={openMenuId}
              onToggleMenu={toggleMenu}
              toggleSelection={toggleSelection}
              toggleSelectAll={toggleSelectAll}
              onOpenSeries={handleOpenSeries}
              onOpenProject={handleOpenProject}
              onOpenCreativeSuite={handleOpenCreativeSuite}
              onOpenDetails={handleOpenDetails}
              onRename={handleRename}
              onExport={handleExport}
              onCopyLink={handleCopyLink}
              onDelete={handleDeleteSingle}
              renamingProjectId={renamingProjectId}
              onSaveRename={saveProjectName}
              clearSelection={clearSelection}
              onBulkDelete={handleBulkDelete}
              onOpenScraper={() => navigateTo("/scraper")}
              onOpenAiStudio={() => navigateTo("/creative-suite/ai-series")}
              onClearFilters={
                resetFilters ||
                (() => {
                  setSearchQuery("");
                  setGenreFilter("All");
                  setStatusFilter("All");
                })
              }
            />
          )}
        </div>

        {/* 5. Library Insights, Quick Jump & Saved Bookmarks */}
        {!loading && !error && (
          <div className="relative z-10">
            <ProjectsStudioSummary
              projects={projects || []}
              aiSeriesList={aiSeriesList}
              genreFilter={genreFilter}
              onSelectGenre={(g) => setGenreFilter(g)}
              onSwitchToAiTab={() => setStatusFilter("AI Series")}
              onNavigate={navigateTo}
            />
          </div>
        )}
      </div>
    </div>
  );
}
