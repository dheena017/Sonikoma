import { useState, useCallback, useMemo } from "react";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import { useAuth as useAppAuth } from "@/features/auth/hooks/useAuth";
import { useNotifications as useAppNotifications } from "@/features/platform/notifications/hooks/useNotifications";
import { useEditorSettings as useAppEditorSettings } from "@/features/workspace/shell/hooks/useEditorSettings";
import { useScraperState as useAppScraperState } from "@/features/platform/scraper/hooks/useScraperState";
import { useProjectWorkspaceState } from "./useProjectWorkspaceState";
import { useApplicationAuth } from "./useApplicationAuth";
import { useCanvasEditorState } from "./useCanvasEditorState";

export function useAppState() {
  // ── 1. Domain Sub-Hooks ───────────────────────────────────────────────────
  const auth = useAppAuth();
  const notifs = useAppNotifications();
  const [consoleLogs, setConsoleLogs] = useState<any[]>([]);
  const settings = useAppEditorSettings();
  const scraper = useAppScraperState();
  const canvasState = useCanvasEditorState();

  // ── 2. Active Project from Zustand Store ──────────────────────────────────
  const {
    panels,
    setPanels,
    scrapedImages,
    setScrapedImages,
    projectId,
    jobId,
    setProjectId,
    setJobId,
    setWorkspaceContext,
    workspaceContext,
    seriesSlugState,
    setSeriesSlugState,
    chapterSlugState,
    setChapterSlugState,
    targetUrl,
    setTargetUrl,
    scrapedTitle,
    setScrapedTitle,
    scrapedGenre,
    setScrapedGenre,
    seriesTitle,
    setSeriesTitle,
    chapterNumber,
    setChapterNumber,
    chapterTitle,
    setChapterTitle,
    seriesAuthor,
    setSeriesAuthor,
    seriesCoverImage,
    setSeriesCoverImage,
    seriesSynopsis,
    setSeriesSynopsis,
    videoUrl,
    setVideoUrl,
  } = useProjectWorkspaceState(scraper.scrapedImages, scraper.setScrapedImages);

  const {
    characters,
    setCharacters,
    activePreviewTab,
    setActivePreviewTab,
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
    imageEditStates,
    setImageEditStates,
    isSavingEdit,
    setIsSavingEdit,
  } = canvasState;

  // ── 3. Authentication Actions ─────────────────────────────────────────────
  const {
    fetchWithInterceptor,
    checkAuth,
    login,
    register,
    logout,
    forgotPassword,
  } = useApplicationAuth(auth, notifs);

  const resetWorkspace = useCallback(() => {
    useProjectStore.getState().clearActiveProject();
    scraper.setScrapedImages([]);
    scraper.setSelectedScraped([]);
    notifs.addNotification("Workspace cleared", "info");
  }, [scraper, notifs]);

  // ── 4. Backwards-Compatible State Export ──────────────────────────────────
  return useMemo(
    () => ({
      // Auth
      user: auth.user,
      setUser: auth.setUser,
      isAuthenticated: auth.isAuthenticated,
      setIsAuthenticated: auth.setIsAuthenticated,
      authLoading: auth.authLoading,
      isInitializing: auth.isInitializing,
      login,
      register,
      logout,
      forgotPassword,
      checkAuth,
      fetchWithInterceptor,

      // Project & Workspace
      panels,
      setPanels,
      projectId,
      jobId,
      setProjectId,
      setJobId,
      setWorkspaceContext,
      workspaceContext,
      seriesSlugState,
      setSeriesSlugState,
      chapterSlugState,
      setChapterSlugState,
      resetWorkspace,

      // Scraper
      scrapedImages,
      setScrapedImages,
      selectedScraped: scraper.selectedScraped,
      setSelectedScraped: scraper.setSelectedScraped,
      isScraping: scraper.isScraping,
      setIsScraping: scraper.setIsScraping,
      showScrapeConfirmModal: scraper.showScrapeConfirmModal,
      setShowScrapeConfirmModal: scraper.setShowScrapeConfirmModal,
      accumulatedTokens: scraper.accumulatedTokens,
      setAccumulatedTokens: scraper.setAccumulatedTokens,

      // Project Metadata Direct Fields
      targetUrl,
      setTargetUrl,
      scrapedTitle,
      setScrapedTitle,
      scrapedGenre,
      setScrapedGenre,
      seriesTitle,
      setSeriesTitle,
      chapterNumber,
      setChapterNumber,
      chapterTitle,
      setChapterTitle,
      seriesAuthor,
      setSeriesAuthor,
      seriesCoverImage,
      setSeriesCoverImage,
      seriesSynopsis,
      setSeriesSynopsis,
      videoUrl,
      setVideoUrl,

      // Editor Settings
      ...settings,

      // Logs
      consoleLogs,
      setRawConsoleLogs: setConsoleLogs,
      setConsoleLogs,

      // Notifications
      notifications: notifs.notifications,
      setNotifications: notifs.setNotifications,
      notificationsMuted: notifs.notificationsMuted,
      setNotificationsMuted: notifs.setNotificationsMuted,
      addNotification: notifs.addNotification,
      removeNotification: notifs.dismissNotification,
      dismissNotification: notifs.dismissNotification,
      markNotificationAsRead: notifs.markNotificationAsRead,
      deleteNotification: notifs.deleteNotification,
      clearAllNotifications: notifs.clearAllNotifications,
      markAllNotificationsAsRead: notifs.markAllNotificationsAsRead,
      errorPopup: notifs.errorModalDetail,
      setErrorPopup: notifs.setErrorModalDetail,
      audioFeedback: notifs.audioFeedback,

      // Canvas / Editor State
      activePreviewTab,
      setActivePreviewTab,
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
      imageEditStates,
      setImageEditStates,
      isSavingEdit,
      setIsSavingEdit,
      characters,
      setCharacters,
    }),
    [
      auth,
      notifs,
      consoleLogs,
      settings,
      scraper,
      panels,
      projectId,
      jobId,
      workspaceContext,
      seriesSlugState,
      chapterSlugState,
      targetUrl,
      scrapedTitle,
      scrapedGenre,
      seriesTitle,
      chapterNumber,
      chapterTitle,
      seriesAuthor,
      seriesCoverImage,
      seriesSynopsis,
      videoUrl,
      activePreviewTab,
      editingImageIdx,
      editCropTop,
      editCropBottom,
      editCropLeft,
      editCropRight,
      editAutoTrim,
      imageEditStates,
      isSavingEdit,
      characters,
      login,
      register,
      logout,
      forgotPassword,
      checkAuth,
      fetchWithInterceptor,
      resetWorkspace,
    ]
  );
}
