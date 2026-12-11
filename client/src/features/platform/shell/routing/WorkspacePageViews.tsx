import React from "react";
import PageNotFound from "@/shared/ui/feedback/PageNotFound";
import RouteLoadingFallback from "@/shared/ui/feedback/RouteLoadingFallback";
import type { AppRouterProps } from "./AppRouter.types";

// --- Lazy Loaded Feature Pages & Modals ---
const ScraperPage = React.lazy(
  () => import("@/features/platform/scraper/pages/ScraperPage")
);
const EditorPage = React.lazy(
  () => import("@/features/workspace/shell/pages/EditorPage")
);
const AutoCropPreviewPage = React.lazy(
  () => import("@/features/workspace/auto-crop/pages/AutoCropPreviewPage")
);
const ProjectsPage = React.lazy(
  () => import("@/features/platform/projects/pages/ProjectsPage")
);
const SeriesDetailsPage = React.lazy(
  () => import("@/features/platform/projects/pages/SeriesDetailsPage")
);
const AISeriesStudioPage = React.lazy(
  () => import("@/features/intelligence/series/pages/AISeriesStudioPage")
);
const AIGeneratedSeries = React.lazy(
  () => import("@/features/intelligence/series/components/AIGeneratedSeries")
);
const CreativeSuiteLayout = React.lazy(
  () => import("@/features/creative/suite/components/CreativeSuiteLayout")
);
const DashboardPage = React.lazy(
  () => import("@/features/platform/dashboard/pages/DashboardPage")
);
const YouTubePage = React.lazy(
  () => import("@/features/creative/youtube/pages/YouTubePage")
);
const CreativeAgentPage = React.lazy(
  () => import("@/features/creative/agent/pages/CreativeAgentPage")
);
const CreativeThumbnailPage = React.lazy(
  () => import("@/features/creative/thumbnails/pages/CreativeThumbnailPage")
);
const ProfilePage = React.lazy(
  () => import("@/features/profile/pages/ProfilePage")
);
const SettingsAccountPage = React.lazy(
  () => import("@/features/profile/settings/pages/SettingsAccountPage")
);
const NotificationsPage = React.lazy(
  () => import("@/features/platform/notifications/pages/NotificationsPage")
);
const CreativeSuiteDashboardPage = React.lazy(
  () => import("@/features/creative/suite/pages/CreativeSuiteDashboardPage")
);
const ChapterScraperPage = React.lazy(() =>
  import(
    "@/features/platform/scraper/chapter-scraper/pages/ChapterScraperPage"
  ).then((m) => ({ default: m.ChapterScraperPage }))
);

// --- Audio Studio (Lazy Loaded) ---
const AudioStudioPage = React.lazy(
  () => import("@/features/audio/pages/AudioStudioPage")
);

// --- 6-Layer Text Studio (Lazy Loaded) ---
const TextStudioPage = React.lazy(
  () => import("@/features/text/pages/TextStudioPage")
);

interface WorkspacePageViewsProps extends AppRouterProps {
  cleanPath: string;
  isWorkspacePath: boolean;
  isWorkspaceOnly: boolean;
  isDashboardOverviewPath: boolean;
  isProjectsPath: boolean;
  isSettingsAccountPath: boolean;
  isAutoCropPath: boolean;
  isEpisodeScraperPath: boolean;
  isAISeriesStudioPath: boolean;
  isAISeriesConstructorPath: boolean;
  isCreativeAgentPath: boolean;
  isThumbnailStudioPath: boolean;
  isAudioStudioPath: boolean;
  isTextStudioPath: boolean;
  isYouTubePath: boolean;
  isProfilePath: boolean;
  isNotificationsPath: boolean;
  isSeriesDetailsPath: boolean;
  isCreativeSuitePath: boolean;
  isCreativeSuiteDashboardPath: boolean;
  memoizedAppLogic: any;
  isProEditorPage: boolean;
  editorSeriesSlug: string | null;
  editorChapterSlug: string | null;
  showEditorPage: boolean;
  showNotFoundView: boolean;
  handleNavigateHome: () => void;
  headerOnSave: () => void;
  resolvedHandleAutoCropClose: () => void;
  resolvedHandleAutoCropApply: () => void;
  resolvedBubbleCroppingImgUrl: string;
  resolvedCroppingImgUrl: string;
}

export default function WorkspacePageViews(props: WorkspacePageViewsProps) {
  const {
    cleanPath,
    currentPath,
    lastEditorPath,
    activeTheme,
    setActiveTheme,
    isPipMode,
    setIsPipMode,
    navigateTo,
    isAuthenticated,
    user,
    projectId,
    seriesSlugState,
    chapterSlugState,
    themeMode,
    toggleThemeMode,
    logout,
    checkAuth,
    scrapedImages,
    panels,
    setEditingImageIdx,
    setShowAutoCropModal,
    setShowBubbleModal,
    setTargetUrl,
    setSelectedModel,
    setSelectedSource,
    addNotification,
    voiceActor,
    musicTheme,
    aspectRatio,
    isWorkspaceDirty,
    appLogic,
    saveProject,
    videoUrl,
    setVideoUrl,
    consoleLogs,
    setConsoleLogs,
    selectedScraped,
    setSelectedScraped,
    activePreviewTab,
    setActivePreviewTab,
    setEditCropTop,
    setEditCropBottom,
    setEditCropLeft,
    setEditCropRight,
    isRendering,
    renderProgress,
    handleRenderFinalVideo,
    setEditAutoTrim,
    showBubbleModal,
    playStoryboardAudio,
    isCleaningBubbles,
    cleanProgress,
    showAutoCropModal,
    isBatchCropping,
    batchProgress,
    resetWorkspace,
    handleAutoCropSelected,
    handleCleanBubblesSelected,
    scrapeImages,
    videoPlayerRef,
    setErrorPopup,
    fetchWithInterceptor,
    targetUrl,
    selectedSource,
    seriesTitle,
    setSeriesTitle,
    chapterNumber,
    setChapterNumber,
    chapterTitle,
    setChapterTitle,
    scrapedGenre,
    setScrapedGenre,
    seriesAuthor,
    setSeriesAuthor,
    seriesCoverImage,
    setSeriesCoverImage,
    seriesSynopsis,
    setSeriesSynopsis,
    selectedModel,
    isProcessing,
    handleGenerateVideo,
    isScraping,
    mergingIndices,
    handleStitchWithNext,
    addPanelsToStoryboard,
    progressStatus,
    currentPanelIndex,
    setCurrentPanelIndex,
    playbackTime,
    setPlaybackTime,
    reprocessingPanelId,
    storyboardPlaying,
    toggleStoryboardPlayback,
    resetStoryboardPlayback,
    isMuted,
    setIsMuted,
    volume,
    setVolume,
    narrationStyle,
    setNarrationStyle,
    smartSlice,
    setSmartSlice,
    bubbleSensitivity,
    bubbleDetectionStyle,
    bubbleEraseMethod,
    bubbleDilation,
    bubbleInpaintRadius,
    cropSensitivity,
    setCropSensitivity,
    cropBackgroundMode,
    setCropBackgroundMode,
    aspectRatioLock,
    setAspectRatioLock,
    minPanelAreaPct,
    setMinPanelAreaPct,
    overlapMergeThreshold,
    setOverlapMergeThreshold,
    useLocalCV,
    setUseLocalCV,
    autoSplitTallStrips,
    setAutoSplitTallStrips,
    cropModel,
    setCropModel,
    cropMinHeightPx,
    setCropMinHeightPx,
    cropCannyLow,
    setCropCannyLow,
    cropCannyHigh,
    setCropCannyHigh,
    cropCloseKernelSize,
    setCropCloseKernelSize,
    showScrapeConfirmModal,
    setShowScrapeConfirmModal,
    audioFeedback,
    setPanels,
    notifications,
    notificationsMuted,
    setNotificationsMuted,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    clearAllNotifications,
    removeNotification,
    scrapedRating,
    scrapedLikes,
    scrapedViews,
    isStartingBackend,
    setIsStartingBackend,
    startBackendError,
    setStartBackendError,
    startBackend,
    recheckBackend,
    backendStatus,
    alertDialog,
    setAlertDialog,
    confirmDialog,
    setConfirmDialog,
    handleProjectConfirm,
    cropPaddingPx,
    setCropPaddingPx,
    cropGuidance,
    setCropGuidance,
    cropFocusMode,
    setCropFocusMode,
    totalCalculatedDuration,
    autoPlayAudio,
    setAutoPlayAudio,
    saveStatus,
    isDirty,
  } = props;
  const {
    isWorkspacePath,
    isWorkspaceOnly,
    isDashboardOverviewPath,
    isProjectsPath,
    isSettingsAccountPath,
    isAutoCropPath,
    isEpisodeScraperPath,
    isAISeriesStudioPath,
    isAISeriesConstructorPath,
    isCreativeAgentPath,
    isThumbnailStudioPath,
    isYouTubePath,
    isProfilePath,
    isNotificationsPath,
    isSeriesDetailsPath,
    isCreativeSuitePath,
    isCreativeSuiteDashboardPath,
    isAudioStudioPath,
    isTextStudioPath,
    memoizedAppLogic,
    isProEditorPage,
    editorSeriesSlug,
    editorChapterSlug,
    showEditorPage,
    showNotFoundView,
    handleNavigateHome,
    headerOnSave,
    resolvedHandleAutoCropClose,
    resolvedHandleAutoCropApply,
    resolvedBubbleCroppingImgUrl,
    resolvedCroppingImgUrl,
  } = props;
  return (
    <React.Suspense fallback={<RouteLoadingFallback />}>
      {/* PAGE VIEW 1: Main Editor Workspace */}
      {isWorkspacePath && (
        <div className="page-transition w-full flex-1 flex flex-col animate-[fadeIn_0.2s_ease-out]">
          <ScraperPage
            isDashboardOnly={isWorkspaceOnly}
            projectId={projectId}
            seriesSlug={seriesSlugState}
            chapterSlug={chapterSlugState}
            isGeneratingStoryboard={appLogic?.isGeneratingStoryboard}
            handleGenerateStoryboardAI={appLogic?.handleGenerateStoryboardAI}
            panels={panels}
            setPanels={setPanels}
            saveProject={saveProject}
            videoUrl={videoUrl}
            consoleLogs={consoleLogs}
            setConsoleLogs={setConsoleLogs}
            scrapedImages={scrapedImages}
            setScrapedImages={appLogic?.setScrapedImages}
            selectedScraped={selectedScraped}
            setSelectedScraped={setSelectedScraped}
            activePreviewTab={activePreviewTab}
            setActivePreviewTab={setActivePreviewTab}
            setEditingImageIdx={setEditingImageIdx}
            setEditCropTop={setEditCropTop}
            setEditCropBottom={setEditCropBottom}
            setEditCropLeft={setEditCropLeft}
            setEditCropRight={setEditCropRight}
            isRendering={isRendering}
            renderProgress={renderProgress}
            handleRenderFinalVideo={handleRenderFinalVideo}
            setEditAutoTrim={setEditAutoTrim}
            showBubbleModal={showBubbleModal}
            setShowBubbleModal={setShowBubbleModal}
            playStoryboardAudio={playStoryboardAudio}
            isCleaningBubbles={isCleaningBubbles}
            cleanProgress={cleanProgress}
            bubbleCroppingImgUrl={resolvedBubbleCroppingImgUrl}
            showAutoCropModal={showAutoCropModal}
            setShowAutoCropModal={setShowAutoCropModal}
            isBatchCropping={isBatchCropping}
            batchProgress={batchProgress}
            croppingImgUrl={resolvedCroppingImgUrl}
            resetWorkspace={resetWorkspace}
            handleAutoCropSelected={handleAutoCropSelected}
            handleCleanBubblesSelected={handleCleanBubblesSelected}
            scrapeImages={scrapeImages}
            scrapeBatchEpisodes={appLogic?.scrapeBatchEpisodes}
            videoPlayerRef={videoPlayerRef}
            addNotification={addNotification}
            setErrorPopup={setErrorPopup}
            fetchWithInterceptor={fetchWithInterceptor}
            targetUrl={targetUrl}
            setTargetUrl={setTargetUrl}
            selectedSource={selectedSource}
            setSelectedSource={setSelectedSource}
            seriesTitle={seriesTitle}
            setSeriesTitle={setSeriesTitle}
            chapterNumber={chapterNumber}
            setChapterNumber={setChapterNumber}
            chapterTitle={chapterTitle}
            setChapterTitle={setChapterTitle}
            scrapedGenre={scrapedGenre}
            setScrapedGenre={setScrapedGenre}
            seriesAuthor={seriesAuthor}
            setSeriesAuthor={setSeriesAuthor}
            seriesCoverImage={seriesCoverImage}
            setSeriesCoverImage={setSeriesCoverImage}
            seriesSynopsis={seriesSynopsis}
            setSeriesSynopsis={setSeriesSynopsis}
            selectedModel={selectedModel}
            setSelectedModel={setSelectedModel}
            isProcessing={isProcessing}
            handleGenerateVideo={handleGenerateVideo}
            isScraping={isScraping}
            mergingIndices={mergingIndices}
            handleStitchWithNext={handleStitchWithNext}
            addPanelsToStoryboard={addPanelsToStoryboard}
            progressStatus={progressStatus}
            setVideoUrl={setVideoUrl}
            aspectRatio={aspectRatio}
            currentPanelIndex={currentPanelIndex}
            setCurrentPanelIndex={setCurrentPanelIndex}
            playbackTime={playbackTime}
            setPlaybackTime={setPlaybackTime}
            reprocessingPanelId={reprocessingPanelId}
            storyboardPlaying={storyboardPlaying}
            toggleStoryboardPlayback={toggleStoryboardPlayback}
            resetStoryboardPlayback={resetStoryboardPlayback}
            isMuted={isMuted}
            setIsMuted={setIsMuted}
            volume={volume}
            setVolume={setVolume}
            musicTheme={musicTheme}
            voiceActor={voiceActor}
            narrationStyle={narrationStyle}
            setNarrationStyle={setNarrationStyle}
            smartSlice={smartSlice}
            setSmartSlice={setSmartSlice}
            bubbleSensitivity={bubbleSensitivity}
            bubbleDetectionStyle={bubbleDetectionStyle}
            bubbleEraseMethod={bubbleEraseMethod}
            bubbleDilation={bubbleDilation}
            bubbleInpaintRadius={bubbleInpaintRadius}
            cropSensitivity={cropSensitivity}
            setCropSensitivity={setCropSensitivity}
            cropBackgroundMode={cropBackgroundMode}
            aspectRatioLock={aspectRatioLock}
            minPanelAreaPct={minPanelAreaPct}
            overlapMergeThreshold={overlapMergeThreshold}
            useLocalCV={useLocalCV}
            autoSplitTallStrips={autoSplitTallStrips}
            setAutoSplitTallStrips={setAutoSplitTallStrips}
            cropModel={cropModel}
            cropMinHeightPx={cropMinHeightPx}
            cropCannyLow={cropCannyLow}
            cropCannyHigh={cropCannyHigh}
            cropCloseKernelSize={cropCloseKernelSize}
            showScrapeConfirmModal={showScrapeConfirmModal}
            setShowScrapeConfirmModal={setShowScrapeConfirmModal}
            navigateTo={navigateTo}
            audioFeedback={audioFeedback}
          />
        </div>
      )}

      {/* PAGE VIEW 1.5: Dashboard Overview */}
      {isDashboardOverviewPath && (
        <div className="page-transition w-full flex-1 flex flex-col animate-[fadeIn_0.2s_ease-out]">
          <DashboardPage />
        </div>
      )}

      {/* PAGE VIEW 1.75: Projects Overview */}
      {isProjectsPath && (
        <div className="page-transition w-full flex-1 flex flex-col">
          <ProjectsPage />
        </div>
      )}

      {/* PAGE VIEW 2: Account Settings */}
      {isSettingsAccountPath && (
        <div className="page-transition w-full flex-1 flex flex-col">
          <SettingsAccountPage
            user={user}
            onRefreshUser={checkAuth}
            fetchWithInterceptor={fetchWithInterceptor}
            addNotification={addNotification as any}
            navigateTo={navigateTo}
          />
        </div>
      )}

      {/* PAGE VIEW 6: Creative Suite Unified Views */}
      {isCreativeSuitePath && (
        <div
          className={`page-transition w-full flex-1 flex flex-col ${
            isAISeriesStudioPath
              ? "h-full min-h-0 overflow-hidden"
              : isAISeriesConstructorPath
              ? "min-h-0"
              : ""
          }`}
        >
          <CreativeSuiteLayout
            hideSidebarAndHeader={true}
            currentPath={currentPath}
            navigateTo={navigateTo}
            fetchWithInterceptor={fetchWithInterceptor}
            panels={panels}
          >
            {isCreativeSuiteDashboardPath ? (
              <CreativeSuiteDashboardPage
                navigateTo={navigateTo}
                panels={panels}
                setPanels={setPanels}
              />
            ) : isCreativeAgentPath ? (
              <CreativeAgentPage
                fetchWithInterceptor={fetchWithInterceptor}
                addNotification={addNotification}
                navigateTo={navigateTo}
              />
            ) : isThumbnailStudioPath ? (
              <CreativeThumbnailPage
                fetchWithInterceptor={fetchWithInterceptor}
                panels={panels}
                addNotification={addNotification}
                navigateTo={navigateTo}
              />
            ) : isAudioStudioPath ? (
              <AudioStudioPage
                fetchWithInterceptor={fetchWithInterceptor}
                panels={panels}
                setPanels={setPanels}
                projectId={projectId}
                addNotification={addNotification}
              />
            ) : isTextStudioPath ? (
              <TextStudioPage
                fetchWithInterceptor={fetchWithInterceptor}
                panels={panels}
                setPanels={setPanels}
                projectId={projectId}
                seriesTitle={seriesTitle}
                addNotification={addNotification}
              />
            ) : isYouTubePath ? (
              <YouTubePage
                panels={panels}
                videoUrl={videoUrl}
                scrapedTitle={seriesTitle}
                scrapedGenre={scrapedGenre}
                onNavigateHome={handleNavigateHome}
                addNotification={addNotification}
              />
            ) : isAISeriesConstructorPath ? (
              <React.Suspense fallback={<RouteLoadingFallback />}>
                <AIGeneratedSeries addNotification={addNotification} />
              </React.Suspense>
            ) : isAISeriesStudioPath ? (
              <React.Suspense fallback={<RouteLoadingFallback />}>
                <AISeriesStudioPage
                  seriesIdFromRoute={
                    cleanPath.match(
                      /^\/creative-suite\/ai-series\/([^/?#]+)/
                    )?.[1]
                  }
                  visualStudioMode={/\/visuals$/.test(cleanPath)}
                  navigateTo={navigateTo}
                  addNotification={addNotification}
                  fetchWithInterceptor={fetchWithInterceptor as typeof fetch}
                />
              </React.Suspense>
            ) : (
              <PageNotFound
                onNavigateHome={() => navigateTo("/creative-suite")}
              />
            )}
          </CreativeSuiteLayout>
        </div>
      )}

      {/* PAGE VIEW 15: User Profile & Account Settings */}
      {isProfilePath && (
        <div className="page-transition w-full flex-1 flex flex-col">
          <ProfilePage
            user={user}
            projects={[]}
            onLogout={logout}
            onNavigateHome={handleNavigateHome}
            onRefreshUser={checkAuth}
            themeMode={themeMode}
            toggleThemeMode={toggleThemeMode}
            navigateTo={navigateTo}
            addNotification={addNotification}
            fetchWithInterceptor={fetchWithInterceptor}
            selectedModel={selectedModel}
            setSelectedModel={setSelectedModel}
          />
        </div>
      )}

      {/* PAGE VIEW 16: Notification Center Hub */}
      {isNotificationsPath && (
        <div className="page-transition w-full flex-1 flex flex-col">
          <NotificationsPage
            notifications={notifications}
            onNavigateHome={handleNavigateHome}
            onMarkAsRead={markNotificationAsRead as any}
            onMarkAllAsRead={markAllNotificationsAsRead}
            onDelete={deleteNotification as any}
            onClearAll={clearAllNotifications}
            notificationsMuted={notificationsMuted}
            onToggleMute={() => setNotificationsMuted(!notificationsMuted)}
          />
        </div>
      )}

      {/* PAGE VIEW 16.5: Dedicated Chapter Scraper Page */}
      {isEpisodeScraperPath && (
        <div className="page-transition w-full flex-1 flex flex-col">
          <React.Suspense fallback={<RouteLoadingFallback />}>
            <ChapterScraperPage
              addNotification={addNotification}
              fetchWithInterceptor={fetchWithInterceptor}
              navigateTo={navigateTo}
              lastEditorPath={lastEditorPath}
              scrapeImages={scrapeImages}
              scrapeBatchEpisodes={appLogic?.scrapeBatchEpisodes}
              setSeriesTitle={setSeriesTitle}
              setChapterNumber={setChapterNumber}
              setChapterTitle={setChapterTitle}
              setSeriesAuthor={setSeriesAuthor}
              setSeriesCoverImage={setSeriesCoverImage}
            />
          </React.Suspense>
        </div>
      )}

      {/* PAGE VIEW 17.5: Series Landing Page */}
      {isSeriesDetailsPath && (
        <div className="page-transition w-full flex-1 flex flex-col">
          <SeriesDetailsPage
            onNavigateHome={handleNavigateHome}
            navigateTo={navigateTo}
            fetchWithInterceptor={fetchWithInterceptor}
          />
        </div>
      )}

      {/* PAGE VIEW 18: Batch Panel Auto Crop Page */}
      {isAutoCropPath && (
        <div className="page-transition w-full flex-1 min-h-0 flex flex-col">
          <AutoCropPreviewPage
            onClose={resolvedHandleAutoCropClose}
            onConfirm={async (confirmedResults) => {
              if (
                confirmedResults &&
                Object.keys(confirmedResults).length > 0
              ) {
                appLogic?.setScrapedImages?.((prev: string[]) => {
                  const copy: string[] = [];
                  prev.forEach((img) => {
                    if (confirmedResults[img]) {
                      copy.push(...confirmedResults[img]);
                    } else {
                      copy.push(img);
                    }
                  });
                  return copy;
                });
                setSelectedScraped([]);
                addNotification?.(
                  "Successfully sliced & auto-cropped panels!",
                  "success"
                );
              } else {
                await handleAutoCropSelected();
              }
              resolvedHandleAutoCropClose();
            }}
            scrapedImages={scrapedImages}
            selectedScraped={selectedScraped}
            fetchWithInterceptor={fetchWithInterceptor}
            addNotification={addNotification}
            sensitivity={cropSensitivity}
            padding={cropPaddingPx}
            backgroundColorMode={cropBackgroundMode}
            autoSplitTallStrips={autoSplitTallStrips}
            aspectRatioLock={aspectRatioLock}
            overlapMergeThreshold={overlapMergeThreshold}
            minPanelHeightPx={cropMinHeightPx}
            isApplying={isBatchCropping}
          />
        </div>
      )}

      {/* PAGE VIEW 19: Full Editor Page */}
      {showEditorPage && (
        <div className="page-transition w-full flex-1 min-h-0 flex flex-col">
          <React.Suspense fallback={<RouteLoadingFallback />}>
            <EditorPage
              appLogic={memoizedAppLogic}
              navigateTo={navigateTo}
              onRequestProjectConfirmation={headerOnSave}
              seriesSlug={editorSeriesSlug}
              chapterSlug={editorChapterSlug}
              rating={scrapedRating}
              likes={scrapedLikes}
              views={scrapedViews}
            />
          </React.Suspense>
        </div>
      )}

      {/* FALLBACK VIEW: 404 Route Not Found */}
      {showNotFoundView && (
        <PageNotFound
          onNavigateHome={() =>
            navigateTo(isAuthenticated ? "/dashboard" : "/")
          }
        />
      )}
    </React.Suspense>
  );
}
