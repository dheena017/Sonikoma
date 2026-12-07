// ============================================================================
// SECTION 1: IMPORTS & CORE DEPENDENCIES
// ============================================================================

import React from "react";

// --- Custom Logic Hooks ---
import { useThemeMode } from "@/shared/hooks";
import { useAppLogic } from "@/features/platform/scraper/hooks/useChapterIngestion";
import { useAppRouter } from "@/features/platform/shell/hooks/useAppRouter";
import { useAutoSave } from "@/features/workspace/shell/hooks/useProjectAutoSave";
import * as api from "@/shared/api";

// --- Components ---
import AppRouter from "@/features/platform/shell/routing/AppRouter";
import { NotificationProvider } from "@/features/platform/notifications";
import { useBackendStartup } from "@/features/platform/shell/hooks/useBackendStartup";
import { useGlobalDialogs } from "@/features/platform/shell/hooks/useGlobalDialogs";
import { useEpisodeMetrics } from "@/features/platform/shell/hooks/useEpisodeMetrics";
import { useProjectConfirmation } from "@/features/platform/projects/hooks/useProjectConfirmation";
import { useAutoImportTransfer } from "@/features/platform/scraper/hooks/useAutoImportTransfer";

export default function App() {
  // --------------------------------------------------------------------------
  // SUB-SECTION 2.1: INITIALIZE CUSTOM & CORE HOOKS
  // --------------------------------------------------------------------------

  const backendStartup = useBackendStartup();
  const {
    backendStatus,
    backendLatency,
    recheckBackend,
    isStartingBackend,
    setIsStartingBackend,
    startBackendError,
    setStartBackendError,
    startBackend,
  } = backendStartup;
  // --- Dark / Light Theme Mode ---
  const { themeMode, toggleThemeMode } = useThemeMode();

  const { alertDialog, setAlertDialog, confirmDialog, setConfirmDialog } =
    useGlobalDialogs();

  // --- Main Application Logic & Hook ---
  const appLogic = useAppLogic();

  const { scrapedRating, scrapedLikes, scrapedViews } = useEpisodeMetrics(
    appLogic.projectId,
    window.location.pathname
  );

  // --- Destructuring Logic Fields & Callbacks ---
  const {
    panels,
    setPanels,
    projectId,
    setProjectId,
    seriesSlugState,
    setSeriesSlugState,
    chapterSlugState,
    setChapterSlugState,
    consoleLogs,
    setConsoleLogs,
    scrapedImages,
    setScrapedImages,
    selectedScraped,
    setSelectedScraped,
    activePreviewTab,
    setActivePreviewTab,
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

    // Image Editing states
    editingImageIdx,
    setEditingImageIdx,
    editCropTop,
    setEditCropTop,
    editCropBottom,
    setEditCropBottom,
    editCropLeft,
    setEditCropLeft,
    editCropRight,
    setEditCropRight,
    editAutoTrim,
    setEditAutoTrim,
    reprocessingPanelId,

    // Bubble Cleaner configuration
    showBubbleModal,
    setShowBubbleModal,
    bubbleDetectionStyle,
    bubbleEraseMethod,
    bubbleSensitivity,
    bubbleDilation,
    bubbleInpaintRadius,
    isCleaningBubbles,
    cleanProgress,
    bubbleCroppingImgUrl,

    // Panel Auto-Cropping configuration
    showAutoCropModal,
    setShowAutoCropModal,
    cropSensitivity,
    setCropSensitivity,
    cropPaddingPx,
    setCropPaddingPx,
    cropBackgroundMode,
    setCropBackgroundMode,
    autoSplitTallStrips,
    setAutoSplitTallStrips,
    aspectRatioLock,
    setAspectRatioLock,
    minPanelAreaPct,
    setMinPanelAreaPct,
    overlapMergeThreshold,
    setOverlapMergeThreshold,
    useLocalCV,
    setUseLocalCV,
    isBatchCropping,
    batchProgress,
    croppingImgUrl,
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
    activeAutoCropTab,
    setActiveAutoCropTab,
    cropGuidance,
    setCropGuidance,
    cropFocusMode,
    setCropFocusMode,

    // Video Synthesis settings
    voiceActor,
    setVoiceActor,
    musicTheme,
    setMusicTheme,
    narrationStyle,
    setNarrationStyle,
    smartSlice,
    setSmartSlice,
    aspectRatio,
    setAspectRatio,
    selectedModel,
    setSelectedModel,
    selectedSource,
    setSelectedSource,
    frameRate,
    setFrameRate,

    // Video Playback & Volume Control
    videoPlayerRef,
    volume,
    setVolume,
    isMuted,
    setIsMuted,
    autoPlayAudio,
    setAutoPlayAudio,
    currentPanelIndex,
    setCurrentPanelIndex,
    playbackTime,
    setPlaybackTime,
    narrationVolume,
    setNarrationVolume,
    bgmVolume,
    setBgmVolume,
    sfxVolume,
    setSfxVolume,
    speechRate,
    setSpeechRate,
    speechPitch,
    setSpeechPitch,
    audioDucking,
    setAudioDucking,
    audioReactiveShake,
    setAudioReactiveShake,
    shakeIntensity,
    setShakeIntensity,
    videoFormat,
    setVideoFormat,
    backgroundStyle,
    setBackgroundStyle,
    subtitlesStyle,
    setSubtitlesStyle,
    storyboardPlaying,
    toggleStoryboardPlayback,
    resetStoryboardPlayback,
    playStoryboardAudio,

    // Pipeline Engine Status & Actions
    isProcessing,
    progressStatus,
    isScraping,
    mergingIndices,
    videoUrl,
    setVideoUrl,
    totalCalculatedDuration,
    scrapeImages,
    scrapeBatchEpisodes,
    handleGenerateVideo,
    handleStitchWithNext,
    isRendering,
    renderProgress,
    handleRenderFinalVideo,
    addPanelsToStoryboard,
    handleCleanBubblesSelected,
    handleAutoCropSelected,

    // Authentication Profile & Actions
    user,
    isAuthenticated,
    authLoading,
    isInitializing,
    login,
    register,
    logout,
    forgotPassword,
    checkAuth,

    // Notification Hub & Alerts
    notifications,
    notificationsMuted,
    setNotificationsMuted,
    setErrorPopup,
    addNotification,
    removeNotification,
    clearAllNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead,
    deleteNotification,

    showScrapeConfirmModal,
    setShowScrapeConfirmModal,

    // Utility Handlers
    fetchWithInterceptor,
    targetUrl,
    setTargetUrl,
    resetWorkspace,
    accumulatedTokens,
    setAccumulatedTokens,
    audioFeedback,
  } = appLogic;

  // --- Auto Save Hook ---
  const { saveStatus, saveProject, isDirty } = useAutoSave({
    projectId,
    setProjectId,
    setSeriesSlug: setSeriesSlugState,
    setChapterSlug: setChapterSlugState,
    seriesTitle,
    chapterNumber,
    chapterTitle,
    scrapedGenre,
    seriesAuthor,
    seriesCoverImage,
    seriesSynopsis,
    panels,
    scrapedImages,
    targetUrl,
    fetchWithInterceptor: fetchWithInterceptor as typeof fetch,
    addNotification,
    accumulatedTokens,
    setAccumulatedTokens,
    audioFeedback,
    videoUrl,
    setVideoUrl,
    voiceActor,
    musicTheme,
    aspectRatio,
    frameRate,
    volume,
    narrationVolume: appLogic.narrationVolume,
    bgmVolume: appLogic.bgmVolume,
    audioDucking: appLogic.audioDucking,
    speechRate: appLogic.speechRate,
    speechPitch: appLogic.speechPitch,
    audioReactiveShake: appLogic.audioReactiveShake,
    shakeIntensity: appLogic.shakeIntensity,
    videoFormat: appLogic.videoFormat,
    backgroundStyle: appLogic.backgroundStyle,
    subtitlesStyle: appLogic.subtitlesStyle,
    activePreviewTab,
    currentPanelIndex: appLogic.currentPanelIndex,
    playbackTime: appLogic.playbackTime,
    autoPlayAudio,
    isMuted,
    sfxVolume: appLogic.sfxVolume,
    sfxEnabled: appLogic.sfxEnabled,
    selectedScraped,
    narrationStyle,
    selectedModel,
  });

  React.useEffect(() => {
    if ((appLogic as any).setSaveProject) {
      (appLogic as any).setSaveProject(saveProject);
    }
  }, [saveProject, appLogic]);

  // --- Project Details Page Save Sync State ---
  const [projectDetailsDirty, setProjectDetailsDirty] = React.useState(false);
  const [projectDetailsSaveStatus, setProjectDetailsSaveStatus] =
    React.useState<"idle" | "saving" | "saved" | "error">("idle");
  const projectDetailsSaveRef = React.useRef<(() => Promise<void>) | null>(
    null
  );

  const registerProjectDetailsSaveHandler = React.useCallback(
    (handler: () => Promise<void>) => {
      projectDetailsSaveRef.current = handler;
    },
    []
  );

  const isWorkspaceDirty = isDirty || projectDetailsDirty;

  // --- Router & Path Hook ---
  const {
    currentPath,
    lastEditorPath,
    activeTheme,
    setActiveTheme,
    isPipMode,
    setIsPipMode,
    navigateTo,
  } = useAppRouter({
    scrapedImages,
    panels,
    editingImageIdx,
    setEditingImageIdx,
    setShowAutoCropModal,
    setShowBubbleModal,
    setTargetUrl,
    setSelectedModel,
    setSelectedSource,
    setVoiceActor,
    setMusicTheme,
    setAspectRatio,
    setFrameRate,
    addNotification,
    voiceActor,
    musicTheme,
    aspectRatio,
    frameRate,
    isAuthenticated,
    authLoading,
    isInitializing,
    user,
    isDirty: isWorkspaceDirty,
    projectId,
    seriesSlug: seriesSlugState,
    chapterSlug: chapterSlugState,
  });

  useAutoImportTransfer({
    isAuthenticated,
    authLoading,
    isInitializing,
    currentPath,
    addNotification,
    setPanels,
    setScrapedImages,
    setProjectId,
    setTargetUrl,
    setSeriesTitle,
    setChapterTitle,
    setVoiceActor,
    setMusicTheme,
    setAspectRatio,
    scrapeBatchEpisodes,
    scrapeImages,
  });

  const handleProjectConfirm = useProjectConfirmation({
    saveProject,
    panels,
    projectId,
    voiceActor,
    fetchWithInterceptor,
    addNotification,
    selectedModel,
    narrationStyle,
    appLogic,
    setSeriesTitle,
    setChapterNumber,
    setChapterTitle,
    setScrapedGenre,
    setSeriesAuthor,
    setSeriesCoverImage,
    setSeriesSynopsis,
    setPanels,
    setShowScrapeConfirmModal,
    seriesSlugState,
    chapterSlugState,
  });

  return (
    <NotificationProvider addNotification={addNotification}>
      <AppRouter
        currentPath={currentPath}
        lastEditorPath={lastEditorPath}
        activeTheme={activeTheme}
        setActiveTheme={setActiveTheme}
        isPipMode={isPipMode}
        setIsPipMode={setIsPipMode}
        navigateTo={navigateTo}
        isAuthenticated={isAuthenticated}
        authLoading={authLoading}
        isInitializing={isInitializing}
        user={user}
        projectId={projectId}
        seriesSlugState={seriesSlugState}
        chapterSlugState={chapterSlugState}
        themeMode={themeMode}
        toggleThemeMode={toggleThemeMode}
        login={login}
        register={register}
        logout={logout}
        forgotPassword={forgotPassword}
        checkAuth={checkAuth}
        scrapedImages={scrapedImages}
        panels={panels}
        editingImageIdx={editingImageIdx}
        setEditingImageIdx={setEditingImageIdx}
        setShowAutoCropModal={setShowAutoCropModal}
        setShowBubbleModal={setShowBubbleModal}
        setTargetUrl={setTargetUrl}
        setSelectedModel={setSelectedModel}
        setSelectedSource={setSelectedSource}
        setVoiceActor={setVoiceActor}
        setMusicTheme={setMusicTheme}
        setAspectRatio={setAspectRatio}
        addNotification={addNotification}
        voiceActor={voiceActor}
        musicTheme={musicTheme}
        aspectRatio={aspectRatio}
        frameRate={frameRate}
        setFrameRate={setFrameRate}
        isWorkspaceDirty={isWorkspaceDirty}
        appLogic={appLogic}
        totalCalculatedDuration={totalCalculatedDuration}
        autoPlayAudio={autoPlayAudio}
        setAutoPlayAudio={setAutoPlayAudio}
        saveProject={saveProject}
        videoUrl={videoUrl}
        setVideoUrl={setVideoUrl}
        consoleLogs={consoleLogs}
        setConsoleLogs={setConsoleLogs}
        selectedScraped={selectedScraped}
        setSelectedScraped={setSelectedScraped}
        activePreviewTab={activePreviewTab}
        setActivePreviewTab={setActivePreviewTab}
        setEditCropTop={setEditCropTop}
        setEditCropBottom={setEditCropBottom}
        setEditCropLeft={setEditCropLeft}
        setEditCropRight={setEditCropRight}
        isRendering={isRendering}
        renderProgress={renderProgress}
        handleRenderFinalVideo={handleRenderFinalVideo}
        setEditAutoTrim={setEditAutoTrim}
        showBubbleModal={showBubbleModal}
        playStoryboardAudio={playStoryboardAudio}
        isCleaningBubbles={isCleaningBubbles}
        cleanProgress={cleanProgress}
        bubbleCroppingImgUrl={bubbleCroppingImgUrl}
        showAutoCropModal={showAutoCropModal}
        isBatchCropping={isBatchCropping}
        batchProgress={batchProgress}
        croppingImgUrl={croppingImgUrl}
        resetWorkspace={resetWorkspace}
        handleAutoCropSelected={handleAutoCropSelected}
        handleCleanBubblesSelected={handleCleanBubblesSelected}
        scrapeImages={scrapeImages}
        videoPlayerRef={videoPlayerRef}
        setErrorPopup={setErrorPopup}
        fetchWithInterceptor={fetchWithInterceptor}
        targetUrl={targetUrl}
        selectedSource={selectedSource}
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
        isProcessing={isProcessing}
        handleGenerateVideo={handleGenerateVideo}
        isScraping={isScraping}
        mergingIndices={mergingIndices}
        handleStitchWithNext={handleStitchWithNext}
        addPanelsToStoryboard={addPanelsToStoryboard}
        progressStatus={progressStatus}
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
        setCropBackgroundMode={setCropBackgroundMode}
        aspectRatioLock={aspectRatioLock}
        setAspectRatioLock={setAspectRatioLock}
        minPanelAreaPct={minPanelAreaPct}
        setMinPanelAreaPct={setMinPanelAreaPct}
        overlapMergeThreshold={overlapMergeThreshold}
        setOverlapMergeThreshold={setOverlapMergeThreshold}
        useLocalCV={useLocalCV}
        setUseLocalCV={setUseLocalCV}
        autoSplitTallStrips={autoSplitTallStrips}
        setAutoSplitTallStrips={setAutoSplitTallStrips}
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
        showScrapeConfirmModal={showScrapeConfirmModal}
        setShowScrapeConfirmModal={setShowScrapeConfirmModal}
        audioFeedback={audioFeedback}
        setPanels={setPanels}
        narrationVolume={appLogic.narrationVolume}
        setNarrationVolume={appLogic.setNarrationVolume}
        bgmVolume={appLogic.bgmVolume}
        setBgmVolume={appLogic.setBgmVolume}
        sfxVolume={appLogic.sfxVolume}
        setSfxVolume={appLogic.setSfxVolume}
        speechRate={appLogic.speechRate}
        setSpeechRate={appLogic.setSpeechRate}
        speechPitch={appLogic.speechPitch}
        setSpeechPitch={appLogic.setSpeechPitch}
        audioDucking={appLogic.audioDucking}
        setAudioDucking={appLogic.setAudioDucking}
        audioReactiveShake={appLogic.audioReactiveShake}
        setAudioReactiveShake={appLogic.setAudioReactiveShake}
        shakeIntensity={appLogic.shakeIntensity}
        setShakeIntensity={appLogic.setShakeIntensity}
        videoFormat={appLogic.videoFormat}
        setVideoFormat={appLogic.setVideoFormat}
        backgroundStyle={appLogic.backgroundStyle}
        setBackgroundStyle={appLogic.setBackgroundStyle}
        subtitlesStyle={appLogic.subtitlesStyle}
        setSubtitlesStyle={appLogic.setSubtitlesStyle}
        notifications={notifications}
        notificationsMuted={notificationsMuted}
        setNotificationsMuted={setNotificationsMuted}
        markNotificationAsRead={markNotificationAsRead}
        markAllNotificationsAsRead={markAllNotificationsAsRead}
        deleteNotification={deleteNotification}
        clearAllNotifications={clearAllNotifications}
        removeNotification={removeNotification}
        scrapedRating={scrapedRating}
        scrapedLikes={scrapedLikes}
        scrapedViews={scrapedViews}
        isStartingBackend={isStartingBackend}
        setIsStartingBackend={setIsStartingBackend}
        startBackendError={startBackendError}
        setStartBackendError={setStartBackendError}
        startBackend={startBackend}
        recheckBackend={recheckBackend}
        backendStatus={backendStatus}
        backendLatency={backendLatency}
        alertDialog={alertDialog}
        setAlertDialog={setAlertDialog}
        confirmDialog={confirmDialog}
        setConfirmDialog={setConfirmDialog}
        handleProjectConfirm={handleProjectConfirm}
        cropPaddingPx={cropPaddingPx}
        setCropPaddingPx={setCropPaddingPx}
        activeAutoCropTab={activeAutoCropTab}
        setActiveAutoCropTab={setActiveAutoCropTab}
        cropGuidance={cropGuidance}
        setCropGuidance={setCropGuidance}
        cropFocusMode={cropFocusMode}
        setCropFocusMode={setCropFocusMode}
        projectDetailsDirty={projectDetailsDirty}
        projectDetailsSaveStatus={projectDetailsSaveStatus}
        registerProjectDetailsSaveHandler={registerProjectDetailsSaveHandler}
        projectDetailsSaveRef={projectDetailsSaveRef}
        saveStatus={saveStatus}
        isDirty={isDirty}
      />
    </NotificationProvider>
  );
}
