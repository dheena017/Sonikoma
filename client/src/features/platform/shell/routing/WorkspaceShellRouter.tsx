import React from "react";
import {
  getHumanEditorPath,
  resolveWorkspaceReturnPath,
} from "@/shared/utils/workspaceNavigation";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import MainLayout from "@/features/platform/shell/components/MainLayout";
import WorkspacePageViews from "./WorkspacePageViews";
import type { AppRouterProps } from "./AppRouter.types";
import { isKnownRoute } from "./routeConfig";

export default function WorkspaceShellRouter(
  props: AppRouterProps & { cleanPath: string }
) {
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

  // Resilient fallbacks for optional props so MainLayout/ScraperPage always receive defined values
  const resolvedEditingImageIdx =
    props.editingImageIdx ?? appLogic?.editingImageIdx ?? 0;
  const resolvedBubbleCroppingImgUrl =
    props.bubbleCroppingImgUrl ?? appLogic?.bubbleCroppingImgUrl ?? "";
  const resolvedCroppingImgUrl =
    props.croppingImgUrl ?? appLogic?.croppingImgUrl ?? "";
  const resolvedActiveAutoCropTab =
    props.activeAutoCropTab ?? appLogic?.activeAutoCropTab ?? "detection";
  const resolvedSetActiveAutoCropTab = React.useCallback(
    (tab: string) => {
      if (props.setActiveAutoCropTab) {
        props.setActiveAutoCropTab(tab);
      } else {
        appLogic?.setActiveAutoCropTab?.(tab);
      }
    },
    [props.setActiveAutoCropTab, appLogic]
  );
  const resolvedHandleAutoCropClose = React.useCallback(() => {
    if (props.handleAutoCropClose) {
      props.handleAutoCropClose();
    } else {
      setShowAutoCropModal(false);
    }
  }, [props.handleAutoCropClose, setShowAutoCropModal]);
  const resolvedHandleAutoCropApply = React.useCallback(() => {
    if (props.handleAutoCropApply) {
      props.handleAutoCropApply();
    } else {
      void handleAutoCropSelected();
    }
  }, [props.handleAutoCropApply, handleAutoCropSelected]);

  // --------------------------------------------------------------------------
  // ROUTING / NAVIGATION PATH CHECKS
  // --------------------------------------------------------------------------
  const pathFlags = React.useMemo(() => {
    const editorRouteMatch = cleanPath.match(
      /^\/scraper\/editor\/series\/([^/]+)\/chapters\/([^/]+)$/
    );

    const isChapterScraperWithSeries =
      cleanPath.startsWith("/scraper/") &&
      cleanPath !== "/scraper" &&
      cleanPath !== "/scraper/editor" &&
      !cleanPath.startsWith("/scraper/editor/");

    return {
      editorRouteMatch,
      isWorkspacePath: cleanPath === "/scraper",
      isWorkspaceOnly: cleanPath === "/scraper",
      isDashboardOverviewPath: cleanPath === "/dashboard",
      isProjectsPath: cleanPath === "/projects",
      isSeriesDetailsPath: cleanPath.startsWith("/projects/"),
      isSettingsAccountPath: cleanPath === "/settings/account",
      isAutoCropPath: cleanPath === "/auto-crop",
      isEpisodeScraperPath:
        cleanPath === "/chapter-scraper" || isChapterScraperWithSeries,
      isEditorPath:
        cleanPath === "/scraper/editor" ||
        cleanPath.startsWith("/scraper/editor/") ||
        cleanPath === "/editor" ||
        cleanPath.startsWith("/editor/"),
      isAISeriesConstructorPath: cleanPath === "/creative-suite/ai-series",
      isAISeriesStudioPath: cleanPath.startsWith("/creative-suite/ai-series/"),
      isCreativeAgentPath: cleanPath === "/creative-suite/agent",
      isThumbnailStudioPath: cleanPath === "/creative-suite/thumbnails",
      isAudioStudioPath: cleanPath === "/creative-suite/audio-studio",
      isTextStudioPath: cleanPath === "/creative-suite/text-studio",
      isYouTubePath: cleanPath === "/creative-suite/youtube",
      isProfilePath: cleanPath === "/profile",
      isNotificationsPath: cleanPath === "/notifications",
      isCreativeSuiteDashboardPath: cleanPath === "/creative-suite",
      isCreativeSuitePath:
        cleanPath === "/creative-suite" ||
        cleanPath.startsWith("/creative-suite/"),
      isLegacyAICorePath:
        cleanPath === "/ai-core" || cleanPath === "/ai-core/routing",
    };
  }, [cleanPath]);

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
    isEditorPath,
    isCreativeAgentPath,
    isThumbnailStudioPath,
    isAudioStudioPath,
    isTextStudioPath,
    isYouTubePath,
    isProfilePath,
    isNotificationsPath,
    isSeriesDetailsPath,
    isCreativeSuitePath,
    isCreativeSuiteDashboardPath,
    isLegacyAICorePath,
  } = pathFlags;

  const memoizedAppLogic = React.useMemo(
    () => ({
      ...appLogic,
      isPipMode,
      setIsPipMode,
      activeTheme,
      setActiveTheme,
    }),
    [appLogic, isPipMode, setIsPipMode, activeTheme, setActiveTheme]
  );

  const isProEditorPage =
    Boolean(pathFlags.editorRouteMatch) ||
    cleanPath === "/scraper/editor" ||
    cleanPath.startsWith("/scraper/editor/") ||
    cleanPath === "/editor" ||
    cleanPath.startsWith("/editor/");

  const editorSeriesSlug =
    pathFlags.editorRouteMatch?.[1] || seriesSlugState || null;
  const editorChapterSlug =
    pathFlags.editorRouteMatch?.[2] || chapterSlugState || null;

  const headerProjectId = projectId;
  const headerIsDirty = isDirty;
  const headerSaveStatus = saveStatus;

  const handleNavigateHome = React.useCallback(() => {
    if (projectId) {
      if (seriesSlugState && chapterSlugState) {
        navigateTo(
          `/scraper/editor/series/${seriesSlugState}/chapters/${chapterSlugState}`
        );
      } else {
        navigateTo(`/scraper?id=${projectId}`);
      }
    } else {
      navigateTo("/dashboard");
    }
  }, [navigateTo, projectId, seriesSlugState, chapterSlugState]);

  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  // Normalize /index.html -> / and /settings -> /settings/account cleanly
  React.useEffect(() => {
    if (cleanPath === "/index.html") {
      if (typeof window !== "undefined" && window.history?.replaceState) {
        window.history.replaceState(
          {},
          document.title,
          `/${window.location.search}${window.location.hash}`
        );
      } else {
        navigateTo("/");
      }
      return;
    }
    if (cleanPath === "/settings") {
      navigateTo("/settings/account");
      return;
    }
    if (isLegacyAICorePath) {
      navigateTo("/profile?tab=ai-models");
    }
  }, [cleanPath, isLegacyAICorePath, navigateTo]);

  // Redirect legacy /creative-suite/translation and /editor URLs back to canonical /scraper/editor routes
  React.useEffect(() => {
    if (cleanPath === "/creative-suite/translation") {
      const incomingParams = new URLSearchParams(window.location.search);
      const baseEditorPath = resolveWorkspaceReturnPath({
        projectId,
        seriesSlug: seriesSlugState,
        chapterSlug: chapterSlugState,
      });
      const targetUrl = new URL(baseEditorPath, window.location.origin);
      targetUrl.searchParams.set("tab", "translation");
      const incomingIdx = incomingParams.get("idx");
      if (incomingIdx) {
        targetUrl.searchParams.set("idx", incomingIdx);
      }
      navigateTo(`${targetUrl.pathname}${targetUrl.search}`);
      return;
    }

    if (
      cleanPath.startsWith("/editor/draft-") ||
      cleanPath === "/editor/draft" ||
      cleanPath === "/editor"
    ) {
      const search = window.location.search;
      const params = new URLSearchParams(search);
      if (params.has("series_id") || params.has("seriesId")) {
        navigateTo(`/scraper/editor${search}`);
        return;
      }

      const activeProjId =
        projectId ||
        (typeof window !== "undefined"
          ? localStorage.getItem("active_project_id")
          : null);
      if (activeProjId) {
        if (seriesSlugState && chapterSlugState) {
          navigateTo(
            `/scraper/editor/series/${seriesSlugState}/chapters/${chapterSlugState}?project_id=${encodeURIComponent(
              activeProjId
            )}`
          );
        } else {
          navigateTo(`/scraper/editor?id=${encodeURIComponent(activeProjId)}`);
        }
      } else {
        navigateTo(`/scraper/editor${search}`);
      }
      return;
    }

    // Redirect legacy /editor/:series/:chapter to canonical /scraper/editor/series/:series/chapters/:chapter
    if (
      cleanPath.startsWith("/editor/") &&
      !cleanPath.startsWith("/editor/draft")
    ) {
      const match = cleanPath.match(/^\/editor\/([^/]+)\/([^/]+)$/);
      if (match) {
        const [, sSlug, cSlug] = match;
        const search = window.location.search;
        navigateTo(
          `/scraper/editor/series/${sSlug}/chapters/${cSlug}${search}`
        );
        return;
      }
    }

    // Cleanly normalize /scraper/editor with hydrated series/chapter metadata
    if (
      cleanPath.startsWith("/scraper/editor") &&
      seriesSlugState &&
      chapterSlugState
    ) {
      const search = window.location.search;
      const params = new URLSearchParams(search);
      if (params.has("series_id") || params.has("seriesId")) {
        return;
      }
      const projId = params.get("id") || params.get("project_id") || projectId;

      const activeData = useProjectStore.getState().activeProjectData;
      if (
        projId &&
        activeData?.project?.project_id &&
        activeData.project.project_id !== projId
      ) {
        return;
      }

      const activeSeriesSlug =
        activeData?.project?.series_slug || seriesSlugState;
      const activeChapterSlug =
        activeData?.project?.chapter_slug || chapterSlugState;

      if (!activeSeriesSlug || !activeChapterSlug) {
        return;
      }

      const baseHumanPath = getHumanEditorPath({
        projectId: projId,
        seriesSlug: activeSeriesSlug,
        chapterSlug: activeChapterSlug,
        jobId: params.get("job_id"),
      });

      const humanUrl = new URL(baseHumanPath, window.location.origin);
      const activeTabParam = params.get("tab");
      const activeIdxParam = params.get("idx");
      if (activeTabParam) {
        humanUrl.searchParams.set("tab", activeTabParam);
      }
      if (activeIdxParam && activeTabParam === "translation") {
        humanUrl.searchParams.set("idx", activeIdxParam);
      }
      const humanQuery = humanUrl.searchParams.toString();
      const humanPath = `${humanUrl.pathname}${
        humanQuery ? `?${humanQuery}` : ""
      }`;

      const currentFullUrl = window.location.pathname + window.location.search;
      if (
        humanPath &&
        humanPath !== currentFullUrl &&
        !humanPath.includes("/draft-")
      ) {
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, humanPath);
        } else {
          navigateTo(humanPath);
        }
      }
    }
  }, [cleanPath, projectId, seriesSlugState, chapterSlugState, navigateTo]);

  React.useEffect(() => {
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
      const container = document.getElementById("main-scroll-container");
      if (container) container.style.overflow = "";
    };
  }, []);

  const headerOnSave = React.useCallback(() => {
    setShowScrapeConfirmModal(true);
  }, [setShowScrapeConfirmModal]);

  const showEditorPage = isEditorPath && !isPipMode && isProEditorPage;
  const hasMatchedWorkspaceView =
    isWorkspacePath ||
    isDashboardOverviewPath ||
    isProjectsPath ||
    isSettingsAccountPath ||
    isCreativeSuitePath ||
    isProfilePath ||
    isNotificationsPath ||
    isEpisodeScraperPath ||
    isSeriesDetailsPath ||
    isAutoCropPath ||
    showEditorPage;
  const showNotFoundView =
    !isKnownRoute(cleanPath) || (!hasMatchedWorkspaceView && !isPipMode);

  const pageViewProps = {
    ...props,
    cleanPath,
    ...pathFlags,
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
  };

  return (
    <MainLayout
      isVideoEditorPage={false}
      currentPath={currentPath}
      navigateTo={navigateTo}
      isAnyAdmin={false}
      isCreativeSuitePath={isCreativeSuitePath}
      isImageEditorPage={false}
      isProEditorPage={isProEditorPage}
      isSidebarOpen={isSidebarOpen}
      setIsSidebarOpen={setIsSidebarOpen}
      backendStatus={backendStatus}
      recheckBackend={recheckBackend}
      themeMode={themeMode}
      toggleThemeMode={toggleThemeMode}
      isStartingBackend={isStartingBackend}
      setIsStartingBackend={setIsStartingBackend}
      startBackendError={startBackendError}
      setStartBackendError={setStartBackendError}
      startBackend={startBackend}
      alertDialog={alertDialog}
      setAlertDialog={setAlertDialog}
      confirmDialog={confirmDialog}
      setConfirmDialog={setConfirmDialog}
      showScrapeConfirmModal={showScrapeConfirmModal}
      setShowScrapeConfirmModal={setShowScrapeConfirmModal}
      handleProjectConfirm={handleProjectConfirm}
      user={user}
      panels={panels}
      scrapedImages={scrapedImages}
      totalCalculatedDuration={totalCalculatedDuration}
      editingImageIdx={resolvedEditingImageIdx}
      lastEditorPath={lastEditorPath}
      isBatchCropping={isBatchCropping}
      isCleaningBubbles={isCleaningBubbles}
      projectId={projectId}
      isWorkspaceDirty={isWorkspaceDirty}
      notifications={notifications}
      notificationsMuted={notificationsMuted}
      setNotificationsMuted={setNotificationsMuted}
      markNotificationAsRead={markNotificationAsRead}
      markAllNotificationsAsRead={markAllNotificationsAsRead}
      deleteNotification={deleteNotification}
      clearAllNotifications={clearAllNotifications}
      removeNotification={removeNotification}
      fetchWithInterceptor={fetchWithInterceptor}
      narrationStyle={narrationStyle}
      setNarrationStyle={setNarrationStyle}
      selectedModel={selectedModel}
      setSelectedModel={setSelectedModel}
      volume={volume}
      setVolume={setVolume}
      isMuted={isMuted}
      setIsMuted={setIsMuted}
      autoPlayAudio={autoPlayAudio}
      setAutoPlayAudio={setAutoPlayAudio}
      appLogic={appLogic}
      headerProjectId={headerProjectId}
      headerSaveStatus={headerSaveStatus}
      headerIsDirty={headerIsDirty}
      headerOnSave={headerOnSave}
      cropSensitivity={cropSensitivity}
      setCropSensitivity={setCropSensitivity}
      cropPaddingPx={cropPaddingPx}
      setCropPaddingPx={setCropPaddingPx}
      cropBackgroundMode={cropBackgroundMode}
      setCropBackgroundMode={setCropBackgroundMode}
      autoSplitTallStrips={autoSplitTallStrips}
      setAutoSplitTallStrips={setAutoSplitTallStrips}
      aspectRatioLock={aspectRatioLock}
      setAspectRatioLock={setAspectRatioLock}
      minPanelAreaPct={minPanelAreaPct}
      setMinPanelAreaPct={setMinPanelAreaPct}
      overlapMergeThreshold={overlapMergeThreshold}
      setOverlapMergeThreshold={setOverlapMergeThreshold}
      useLocalCV={useLocalCV}
      setUseLocalCV={setUseLocalCV}
      cropModel={cropModel}
      setCropModel={setCropModel}
      cropMinHeightPx={cropMinHeightPx}
      setCropMinHeightPx={setCropMinHeightPx}
      cropCannyLow={cropCannyLow}
      setCropCannyLow={setCropCannyLow}
      cropCannyHigh={cropCannyHigh}
      setCropCannyHigh={setCropCannyHigh}
      cropCloseKernelSize={cropCloseKernelSize}
      setCropCloseKernelSize={setCropCloseKernelSize}
      activeAutoCropTab={resolvedActiveAutoCropTab}
      setActiveAutoCropTab={resolvedSetActiveAutoCropTab}
      selectedScraped={selectedScraped}
      setSelectedScraped={setSelectedScraped}
      setConsoleLogs={setConsoleLogs}
      addNotification={addNotification}
      cropGuidance={cropGuidance}
      setCropGuidance={setCropGuidance}
      cropFocusMode={cropFocusMode}
      setCropFocusMode={setCropFocusMode}
      handleAutoCropClose={resolvedHandleAutoCropClose}
      handleAutoCropApply={resolvedHandleAutoCropApply}
      seriesTitle={seriesTitle}
      chapterNumber={chapterNumber}
      chapterTitle={chapterTitle}
      scrapedGenre={scrapedGenre}
      seriesAuthor={seriesAuthor}
      seriesCoverImage={seriesCoverImage}
      seriesSynopsis={seriesSynopsis}
      consoleLogs={consoleLogs}
      seriesSlugState={seriesSlugState}
      chapterSlugState={chapterSlugState}
      showAutoCropModal={showAutoCropModal}
      showBubbleModal={showBubbleModal}
    >
      <WorkspacePageViews {...pageViewProps} />
    </MainLayout>
  );
}
