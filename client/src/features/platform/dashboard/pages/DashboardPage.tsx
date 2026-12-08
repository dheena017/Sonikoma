import React from "react";
import {
  DashboardHeader,
  DashboardStats,
  DashboardProjectSection,
  DashboardQuickLaunchers,
  DashboardInsightsSidebar,
  DashboardOnboardingGuide,
} from "../components";
import { useDashboardPage } from "../hooks";

export default function DashboardPage() {
  const {
    themeMode,
    projects,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    onboardingTasks,
    openMenuId,
    renamingProjectId,
    filteredProjects,
    activeTab,
    setActiveTab,
    aiSeriesList,
    filteredAiSeries,
    loadingAiSeries,
    stats,
    completedCount,
    processingCount,
    totalPanels,
    handleRetry,
    handleNewSeries,
    handleOpenProject,
    handleOpenCreativeSuite,
    handleDeleteProject,
    handleDeleteAiSeries,
    handleExport,
    handleRename,
    toggleMenu,
    saveProjectName,
  } = useDashboardPage();

  return (
    <div className="w-full max-w-full min-w-0 flex-1 flex flex-col text-[#E5E5E5] animate-fade-in relative z-10">
      {/* ── MAIN COVER WRAPPER CARD ── */}
      <div className="w-full max-w-full min-w-0 flex-1 rounded-[24px] sm:rounded-[28px] border border-[#2F2F2F] bg-gradient-to-b from-[#181818] via-[#141414] to-[#0E0E0E] p-5 sm:p-7 lg:p-8 shadow-2xl space-y-6 relative overflow-hidden text-left">
        {/* 1. Header with CTAs */}
        <div className="relative z-10">
          <DashboardHeader
            themeMode={themeMode}
            onNewSeries={handleNewSeries}
          />
        </div>

        {/* 2. Top Metric Statistics Cards */}
        <div className="relative z-10">
          <DashboardStats
            stats={stats}
            aiSeriesCount={aiSeriesList.length}
            loading={loading}
          />
        </div>

        {/* 3. Main 2-Column Workspace Grid */}
        <div className="relative z-10 grid min-w-0 grid-cols-1 gap-6 items-start xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
          {/* Primary Workspace Column (Series + Quick Launchers + Pipeline Guide) */}
          <div className="xl:col-span-1 space-y-6 min-w-0">
            <DashboardProjectSection
              themeMode={themeMode}
              loading={loading}
              error={error}
              projects={filteredProjects}
              hasProjects={projects.length > 0}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              aiSeriesList={aiSeriesList}
              filteredAiSeries={filteredAiSeries}
              loadingAiSeries={loadingAiSeries}
              openMenuId={openMenuId}
              renamingProjectId={renamingProjectId}
              onRetry={handleRetry}
              onNewSeries={handleNewSeries}
              onOpenProject={handleOpenProject}
              onRename={handleRename}
              onExport={handleExport}
              onOpenCreativeSuite={handleOpenCreativeSuite}
              onDelete={handleDeleteProject}
              onDeleteAiSeries={handleDeleteAiSeries}
              onToggleMenu={toggleMenu}
              onSaveRename={saveProjectName}
            />

            <DashboardQuickLaunchers />

            <DashboardOnboardingGuide
              tasks={onboardingTasks}
              onNewSeries={handleNewSeries}
            />
          </div>

          {/* Right Insights Column (Progress + Bookmarks + AI Core Engine) */}
          <div className="xl:col-span-1 min-w-0">
            <DashboardInsightsSidebar
              projectsCount={projects.length}
              completedCount={completedCount}
              processingCount={processingCount}
              aiSeriesCount={aiSeriesList.length}
              totalPanels={totalPanels}
              onboardingTasks={onboardingTasks}
              onNewSeries={handleNewSeries}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
