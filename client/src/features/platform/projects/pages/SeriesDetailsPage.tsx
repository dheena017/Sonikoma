import React from "react";
import { AlertCircle, Trash2 } from "lucide-react";
import { SeriesDetailsSkeleton } from "@/features/platform/projects/components/SeriesDetailsSkeleton";
import SeriesEditModal from "@/features/platform/projects/components/SeriesEditModal";
import SeriesDetailsHeader from "@/features/platform/projects/components/SeriesDetailsHeader";
import SeriesDetailsToolbar from "@/features/platform/projects/components/SeriesDetailsToolbar";
import SeriesDetailsChapters from "@/features/platform/projects/components/SeriesDetailsChapters";
import SeriesDetailsInsights from "@/features/platform/projects/components/SeriesDetailsInsights";
import { useSeriesDetails } from "@/features/platform/projects/hooks/useSeriesDetails";
import { getHumanEditorPath } from "@/shared/utils/workspaceNavigation";

interface SeriesDetailsPageProps {
  onNavigateHome: () => void;
  navigateTo: (path: string) => void;
  fetchWithInterceptor: typeof fetch;
}

export default function SeriesDetailsPage({
  onNavigateHome,
  navigateTo,
  fetchWithInterceptor,
}: SeriesDetailsPageProps) {
  const details = useSeriesDetails({
    navigateTo,
    fetchWithInterceptor,
  });

  const {
    series,
    setSeries,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    sortBy,
    setSortBy,
    isSortOpen,
    setIsSortOpen,
    sortRef,
    viewMode,
    setViewMode,
    isFavorite,
    setIsFavorite,
    selectedProjectIds,
    setSelectedProjectIds,
    isBatchMode,
    setIsBatchMode,
    openMenuId,
    renamingProjectId,
    setRenamingProjectId,
    isEditModalOpen,
    setIsEditModalOpen,
    actions,
    totalPanels,
    estimatedRuntimeMinutes,
    readyChaptersCount,
    draftChaptersCount,
    filteredChapters,
    handleToggleMenu,
    handleSaveRename,
    handleNewChapter,
    handleSaveSeriesMetadata,
    toggleSelectChapter,
    selectAllChapters,
  } = details;

  if (loading) {
    return <SeriesDetailsSkeleton />;
  }

  const isInvalidSeries =
    !series ||
    error ||
    Boolean(
      series.title && series.title.toLowerCase().includes("connect error")
    );

  if (isInvalidSeries) {
    return (
      <div className="flex flex-col items-center justify-center h-full pt-32">
        <div className="w-16 h-16 rounded-3xl bg-rose-950/40 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4 shadow-xl">
          <AlertCircle className="h-8 w-8" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">
          Unable to load this series
        </h3>
        <p className="text-neutral-400 mb-6 font-mono max-w-md text-center text-xs">
          {error}
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2 bg-[#1E1E1E] hover:bg-[#262626] border border-[#2F2F2F] text-neutral-200 hover:text-white rounded-xl text-sm font-medium transition-all cursor-pointer"
          >
            Retry
          </button>
          <button
            onClick={() => navigateTo("/projects")}
            className="px-5 py-2 bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl text-sm font-semibold transition-all cursor-pointer"
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  const latestChapter =
    series.latestChapter ||
    (series.chapters.length > 0
      ? [...series.chapters].sort(
          (a, b) =>
            new Date(b.created_at || 0).getTime() -
            new Date(a.created_at || 0).getTime()
        )[0]
      : undefined);

  const handleOpenLatestChapter = () => {
    if (!latestChapter) return;
    actions.handleOpenProject(latestChapter);
  };

  const handleTranslateLatest = () => {
    if (!latestChapter) return;
    const base = getHumanEditorPath({
      projectId: latestChapter.project_id,
      seriesSlug: latestChapter.series_slug || series.slug || null,
      chapterSlug: latestChapter.chapter_slug || null,
      jobId: latestChapter.job_id || null,
    });
    const sep = base.includes("?") ? "&" : "?";
    navigateTo(`${base}${sep}tab=translation`);
  };

  const handleToggleBatchMode = () => {
    setIsBatchMode((prev) => {
      if (prev) {
        setSelectedProjectIds([]);
      }
      return !prev;
    });
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  return (
    <div className="w-full min-w-0 flex-1 flex flex-col animate-fade-in relative z-10 text-left">
      <div className="w-full flex-1 rounded-[24px] sm:rounded-[28px] border border-[#2F2F2F] bg-gradient-to-b from-[#181818] via-[#141414] to-[#0E0E0E] p-5 sm:p-7 lg:p-8 shadow-2xl space-y-8 relative overflow-hidden text-left">
        <section className="w-full space-y-7 text-left" aria-label="Series details">
          {/* Header & Meta Card */}
          <SeriesDetailsHeader
            series={series}
            isFavorite={isFavorite}
            totalPanels={totalPanels}
            estimatedRuntimeMinutes={estimatedRuntimeMinutes}
            readyChaptersCount={readyChaptersCount}
            onToggleFavorite={() => setIsFavorite(!isFavorite)}
            onOpenEditModal={() => setIsEditModalOpen(true)}
            onNavigateBack={() => navigateTo("/projects")}
            onNewChapter={handleNewChapter}
            onNavigateAudioStudio={() => navigateTo("/creative-suite")}
            onOpenLatestChapter={latestChapter ? handleOpenLatestChapter : undefined}
            onTranslateLatest={latestChapter ? handleTranslateLatest : undefined}
          />

          {/* Filter, Search, Sort, Batch & View Mode Toolbar */}
          <SeriesDetailsToolbar
            filteredCount={filteredChapters.length}
            totalCount={series.chapterCount}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            isSortOpen={isSortOpen}
            onToggleSortOpen={() => setIsSortOpen((prev) => !prev)}
            sortRef={sortRef}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            isBatchMode={isBatchMode}
            onToggleBatchMode={handleToggleBatchMode}
            selectedCount={selectedProjectIds.length}
            onSelectAll={selectAllChapters}
            onResetFilters={handleResetFilters}
          />

          {/* Chapters Grid / List / Empty State */}
          <SeriesDetailsChapters
            chapters={filteredChapters}
            viewMode={viewMode}
            isBatchMode={isBatchMode}
            selectedProjectIds={selectedProjectIds}
            openMenuId={openMenuId}
            renamingProjectId={renamingProjectId}
            actions={actions}
            onToggleSelectChapter={toggleSelectChapter}
            onToggleMenu={handleToggleMenu}
            onSaveRename={handleSaveRename}
            onSetRenamingProjectId={setRenamingProjectId}
            onChapterDeleted={(pid) => {
              setSeries((prev) => {
                if (!prev) return null;
                const nextChapters = prev.chapters.filter(
                  (c) => c.project_id !== pid
                );
                return {
                  ...prev,
                  chapters: nextChapters,
                  chapterCount: nextChapters.length,
                  latestChapter:
                    prev.latestChapter?.project_id === pid
                      ? nextChapters[0]
                      : prev.latestChapter,
                };
              });
            }}
            onNewChapter={handleNewChapter}
          />

          {/* Lower Production Summary & Workflows */}
          <SeriesDetailsInsights
            series={series}
            totalPanels={totalPanels}
            estimatedRuntimeMinutes={estimatedRuntimeMinutes}
            readyChaptersCount={readyChaptersCount}
            draftChaptersCount={draftChaptersCount}
            onOpenProject={(chapter) => actions.handleOpenProject(chapter)}
            onNavigate={navigateTo}
            onNewChapter={handleNewChapter}
            onOpenEditModal={() => setIsEditModalOpen(true)}
            onNavigateAudioStudio={() => navigateTo("/creative-suite")}
          />

          {/* Floating Multi-Select Action Bar */}
          {isBatchMode && selectedProjectIds.length > 0 && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-2xl border border-[#3B82F6]/45 bg-[#161616]/95 backdrop-blur-xl px-4 py-2.5 shadow-2xl shadow-black/80">
              <span className="text-xs font-mono font-bold text-white">
                <span className="text-[#60A5FA]">{selectedProjectIds.length}</span>{" "}
                selected
              </span>
              <button
                type="button"
                onClick={selectAllChapters}
                className="h-8 rounded-lg border border-[#2F2F2F] bg-[#121212] px-3 text-xs font-semibold text-neutral-200 hover:border-[#3B82F6]/45 hover:text-white transition-colors cursor-pointer"
              >
                {selectedProjectIds.length === series.chapters.length
                  ? "Clear All"
                  : "Select All"}
              </button>
              <button
                type="button"
                onClick={() => {
                  actions.handleBulkDelete(selectedProjectIds, (deletedIds) => {
                    setSeries((prev) => {
                      if (!prev) return null;
                      const deletedSet = new Set(deletedIds);
                      const nextChapters = prev.chapters.filter(
                        (c) => !deletedSet.has(c.project_id)
                      );
                      return {
                        ...prev,
                        chapters: nextChapters,
                        chapterCount: nextChapters.length,
                        latestChapter:
                          prev.latestChapter &&
                          deletedSet.has(prev.latestChapter.project_id)
                            ? nextChapters[0]
                            : prev.latestChapter,
                      };
                    });
                    setSelectedProjectIds([]);
                    setIsBatchMode(false);
                  });
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 px-3.5 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete ({selectedProjectIds.length})</span>
              </button>
            </div>
          )}

          {/* Modals */}
          <SeriesEditModal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            series={{
              id: series.id,
              slug: series.slug,
              title: series.title,
              author: series.author,
              genre: series.genre,
              synopsis: series.synopsis,
              cover: series.cover,
            }}
            onSave={handleSaveSeriesMetadata}
          />
        </section>
      </div>
    </div>
  );
}
