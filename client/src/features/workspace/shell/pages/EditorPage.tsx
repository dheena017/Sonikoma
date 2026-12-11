import React from "react";
import ImportedAssetsDeck from "@/features/workspace/imported-assets/components/ImportedAssetsDeck";
import StoryboardTimeline from "@/features/workspace/storyboard/components/StoryboardTimeline";
import QuickVideoPreview from "@/features/workspace/viewer/components/QuickVideoPreview";
import LayoutEditorPage from "@/features/workspace/shell/components/EditorPageLayout";
import {
  type WorkspaceTabId,
  WorkspaceSectionTabs,
} from "@/features/workspace/shell/components/EditorLayoutSwitcher";
import {
  StudioSettingsPanel,
  type StudioSettingsSection,
} from "@/features/workspace/shell/components/StudioSettingsPanel";
import { TranslationStudioPanel } from "@/features/workspace/translation/components/TranslationStudioPanel";
import TextStudioWorkspace from "@/features/text/components/TextStudioWorkspace";
import AudioStudioWorkspace from "@/features/audio/components/AudioStudioWorkspace";
import { useImageEditorStore } from "@/features/workspace/shell/hooks/useEditorState";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import { getImageEditorPath } from "@/shared/utils/workspaceNavigation";

const AutoCropPreviewPage = React.lazy(
  () => import("@/features/workspace/auto-crop/pages/AutoCropPreviewPage")
);

interface EditorPageProps {
  appLogic: any;
  navigateTo: (path: string) => void;
  onRequestProjectConfirmation: () => void;
  seriesSlug?: string | null;
  chapterSlug?: string | null;
  rating?: number;
  likes?: string;
  views?: number;
}

const EditorPage: React.FC<EditorPageProps> = ({
  appLogic,
  navigateTo,
  onRequestProjectConfirmation,
  seriesSlug,
  chapterSlug,
  rating,
  likes,
  views,
}: EditorPageProps) => {
  void seriesSlug;
  void chapterSlug;
  const playerSettings = useImageEditorStore((state) => state.playerSettings);
  // Read loading + dirty state from store
  const activeProject = useProjectStore((s) => s.activeProjectData?.project);
  const isHydrating = useProjectStore(
    (s) => s.isHydrating || s.projectState === "loading"
  );
  const isDirtyStore = useProjectStore((s) => s.isDirty);
  const getInitialEditorSection = React.useCallback(() => {
    const p = new URLSearchParams(window.location.search);
    const tab = p.get("tab") || "";
    const sec = p.get("section") || "";
    if (tab === "storyboard" || sec === "storyboard" || sec === "timeline") {
      return "storyboard";
    }
    return "assets";
  }, []);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(true);
  const [currentSection, setCurrentSection] = React.useState(
    getInitialEditorSection
  );
  const [isFocusMode, setIsFocusMode] = React.useState(false);
  const [activeDeckTab, setActiveDeckTab] = React.useState<
    "assets" | "storyboard"
  >(() =>
    getInitialEditorSection() === "storyboard" ? "storyboard" : "assets"
  );

  React.useEffect(() => {
    if (currentSection === "assets" || currentSection === "raw-images") {
      setActiveDeckTab("assets");
    } else if (
      currentSection === "storyboard" ||
      currentSection === "timeline"
    ) {
      setActiveDeckTab("storyboard");
    }
  }, [currentSection]);

  const syncEditorTabUrl = React.useCallback(
    (nextTab: string | null) => {
      const params = new URLSearchParams(window.location.search);
      if (nextTab) {
        params.set("tab", nextTab);
      } else {
        params.delete("tab");
        params.delete("idx");
        params.delete("section");
      }
      const searchStr = params.toString();
      const newPath = `${window.location.pathname}${
        searchStr ? "?" + searchStr : ""
      }`;
      if (navigateTo) {
        navigateTo(newPath);
      } else {
        window.history.pushState({}, "", newPath);
        window.dispatchEvent(new Event("popstate"));
      }
      window.dispatchEvent(new Event("locationchange"));
    },
    [navigateTo]
  );

  const handleWorkspaceTabSelect = React.useCallback(
    (tab: WorkspaceTabId) => {
      if (
        tab === "translation" ||
        tab === "text-studio" ||
        tab === "audio-studio"
      ) {
        syncEditorTabUrl(tab);
        return;
      }
      if (tab === "assets" || tab === "storyboard") {
        setActiveDeckTab(tab);
      }
      setCurrentSection(tab);
      const params = new URLSearchParams(window.location.search);
      if (params.has("tab") || params.has("idx")) {
        syncEditorTabUrl(null);
      }
    },
    [syncEditorTabUrl]
  );

  const [activeTab, setActiveTab] = React.useState(() => {
    return new URLSearchParams(window.location.search).get("tab") || "";
  });
  const [settingsSection, setSettingsSection] =
    React.useState<StudioSettingsSection>(() => {
      const p = new URLSearchParams(window.location.search);
      const tab = p.get("tab") || "";
      const sec = p.get("section") || "";
      if (tab === "audio-settings" || sec === "audio") return "audio";
      if (tab === "autocrop-settings" || sec === "crop") return "crop";
      if (sec === "presets") return "presets";
      return "video";
    });

  React.useEffect(() => {
    const handleLocationChange = () => {
      const p = new URLSearchParams(window.location.search);
      const tab = p.get("tab") || "";
      const sec = p.get("section") || "";
      setActiveTab(tab);
      if (tab === "audio-settings" || sec === "audio") setSettingsSection("audio");
      else if (tab === "autocrop-settings" || sec === "crop") setSettingsSection("crop");
      else if (sec === "presets") setSettingsSection("presets");
      else if (tab === "settings" || tab === "video-settings") setSettingsSection("video");
      if (tab === "storyboard" || sec === "storyboard" || sec === "timeline") {
        setCurrentSection("storyboard");
        setActiveDeckTab("storyboard");
      } else if (tab === "assets" || sec === "assets" || sec === "raw-images") {
        setCurrentSection("assets");
        setActiveDeckTab("assets");
      }
    };
    window.addEventListener("popstate", handleLocationChange);
    window.addEventListener("locationchange", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
      window.removeEventListener("locationchange", handleLocationChange);
    };
  }, []);

  // ── Unsaved Changes Warning ───────────────────────────────────────────────
  React.useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirtyStore) {
        e.preventDefault();
        e.returnValue =
          "You have unsaved changes. Are you sure you want to leave?";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirtyStore]);

  const handleCloseSettings = React.useCallback(() => {
    syncEditorTabUrl(null);
  }, [syncEditorTabUrl]);

  const {
    projectId,
    panels,
    setPanels,
    scrapedImages,
    setScrapedImages,
    selectedScraped,
    setSelectedScraped,
    activePreviewTab,
    setActivePreviewTab,
    setEditingImageIdx,
    setEditCropTop,
    setEditCropBottom,
    setEditCropLeft,
    setEditCropRight,
    setEditAutoTrim,
    showBubbleModal,
    setShowBubbleModal,
    playStoryboardAudio,
    isCleaningBubbles,
    cleanProgress,
    bubbleCroppingImgUrl,
    showAutoCropModal,
    setShowAutoCropModal,
    isBatchCropping,
    batchProgress,
    croppingImgUrl,
    handleAutoCropSelected,
    handleCleanBubblesSelected,
    handleCancelBatch,
    videoPlayerRef,
    addNotification,
    setErrorPopup,
    fetchWithInterceptor,
    targetUrl,
    selectedSource,
    selectedModel,
    consoleLogs,
    resetWorkspace,
    frameRate,

    isProcessing,
    handleGenerateVideo,
    isScraping,
    mergingIndices,
    handleStitchWithNext,
    addPanelsToStoryboard,
    progressStatus,
    videoUrl,
    setVideoUrl,
    aspectRatio,
    currentPanelIndex,
    setCurrentPanelIndex,
    playbackTime,
    setPlaybackTime,
    reprocessingPanelId,
    storyboardPlaying,
    setStoryboardPlaying,
    toggleStoryboardPlayback,
    resetStoryboardPlayback,
    isMuted,
    setIsMuted,
    volume,
    setVolume,
    musicTheme,
    voiceActor,
    narrationStyle,
    bubbleSensitivity,
    setBubbleSensitivity,
    bubbleDetectionStyle,
    setBubbleDetectionStyle,
    bubbleEraseMethod,
    setBubbleEraseMethod,
    bubbleDilation,
    setBubbleDilation,
    bubbleInpaintRadius,
    cropSensitivity,
    setCropSensitivity,
    cropPaddingPx,
    setCropPaddingPx,
    cropGuidance,
    setCropGuidance,
    cropFocusMode,
    setCropFocusMode,
    cropBackgroundMode,
    aspectRatioLock,
    minPanelAreaPct,
    overlapMergeThreshold,
    useLocalCV,
    autoSplitTallStrips,
    cropModel,
    setCropModel,
    cropMinHeightPx,
    cropCannyLow,
    cropCannyHigh,
    cropCloseKernelSize,
    seriesTitle,
    chapterNumber,
    chapterTitle,
    autoPlayAudio,
    saveProject,
    audioFeedback,
    isRendering,
    renderProgress,
    handleRenderFinalVideo,
  } = appLogic;

  const prevProjectIdRef = React.useRef<string | null>(projectId);
  React.useEffect(() => {
    if (prevProjectIdRef.current !== projectId) {
      prevProjectIdRef.current = projectId;
      const nextSec = getInitialEditorSection();
      setCurrentSection(nextSec);
      setActiveDeckTab(nextSec === "storyboard" ? "storyboard" : "assets");
    }
  }, [projectId, getInitialEditorSection]);

  const [selectedPanelIds, setSelectedPanelIds] = React.useState<Set<number>>(
    new Set()
  );

  // Clear timeline selection when assets are selected, and vice-versa
  const handleSetSelectedScraped = React.useCallback(
    (value: React.SetStateAction<string[]>) => {
      setSelectedScraped(value);
      if (
        typeof value === "function" ||
        (Array.isArray(value) && value.length > 0)
      ) {
        setSelectedPanelIds(new Set());
      }
    },
    [setSelectedScraped, setSelectedPanelIds]
  );

  const handleSetSelectedPanelIds = React.useCallback(
    (value: React.SetStateAction<Set<number>>) => {
      setSelectedPanelIds(value);
      if (
        typeof value === "function" ||
        (value instanceof Set && value.size > 0)
      ) {
        setSelectedScraped([]);
      }
    },
    [setSelectedPanelIds, setSelectedScraped]
  );

  const [isSaving, setIsSaving] = React.useState(false);
  const stableNoop = React.useCallback(() => { }, []);

  const handleSave = () => {
    onRequestProjectConfirmation();
  };

  const handleBackToApp = () => {
    const slug =
      activeProject?.series_slug ||
      activeProject?.series_id ||
      seriesSlug ||
      appLogic.seriesSlugState;
    if (slug) {
      navigateTo(`/projects/${encodeURIComponent(slug)}`);
    } else {
      navigateTo("/projects");
    }
  };

  // SCROLL RESTORATION: Restore the scroll position when returning from the Image Editor
  React.useEffect(() => {
    const savedWindowScroll = sessionStorage.getItem(
      "editor_page_scroll_top_window"
    );
    const savedContainerScroll = sessionStorage.getItem(
      "editor_page_scroll_top_container"
    );
    if (!savedWindowScroll && !savedContainerScroll) return;

    const windowVal = savedWindowScroll ? parseInt(savedWindowScroll, 10) : 0;
    const containerVal = savedContainerScroll
      ? parseInt(savedContainerScroll, 10)
      : 0;

    const restoreScroll = () => {
      if (savedWindowScroll) {
        window.scrollTo(0, windowVal);
      }
      if (savedContainerScroll) {
        const container = document.getElementById("main-scroll-container");
        if (container) {
          container.scrollTop = containerVal;
        }
      }
    };

    // Restore immediately on mount
    restoreScroll();

    // Restore at multiple intervals to handle async rendering and shifting heights
    const t1 = setTimeout(restoreScroll, 50);
    const t2 = setTimeout(restoreScroll, 150);
    const t3 = setTimeout(restoreScroll, 300);
    const t4 = setTimeout(restoreScroll, 600);

    // Cleanup sessionStorage after applying the scroll
    const tClean = setTimeout(() => {
      sessionStorage.removeItem("editor_page_scroll_top_window");
      sessionStorage.removeItem("editor_page_scroll_top_container");
    }, 700);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(tClean);
    };
  }, []);

  // LISTEN FOR THE EDIT BUTTON CLICK (tab switching via CustomEvent)
  React.useEffect(() => {
    const handleSwitchTab = (e: Event) => {
      const customEvent = e as CustomEvent;
      const detail = customEvent?.detail;
      if (!detail) return;
      setCurrentSection(detail);
    };

    window.addEventListener("SWITCH_TAB", handleSwitchTab);
    return () => window.removeEventListener("SWITCH_TAB", handleSwitchTab);
  }, []);

  // Sync section with modals if needed
  React.useEffect(() => {
    if (currentSection === "autocrop") {
      setShowAutoCropModal(true);
      setCurrentSection("assets");
    }
    if (currentSection === "bubbles") {
      setShowBubbleModal(true);
      setCurrentSection("assets");
    }
  }, [currentSection]);

  // ── Interactive Auto-Crop Preview & Confirmation ───────────────────────────
  const [showAutoCropPreview, setShowAutoCropPreview] = React.useState(false);

  const handleOpenAutoCropPreview = React.useCallback(() => {
    const targetCount =
      selectedScraped && selectedScraped.length > 0
        ? selectedScraped.length
        : scrapedImages.length;
    if (targetCount === 0) {
      addNotification?.(
        "Please select or import comic frames to auto-crop.",
        "info"
      );
      return;
    }
    setShowAutoCropPreview(true);
  }, [selectedScraped, scrapedImages, addNotification]);

  const handleConfirmAutoCropPreview = React.useCallback(
    (confirmedMap?: Record<string, string[]>) => {
      setShowAutoCropPreview(false);
      if (confirmedMap && Object.keys(confirmedMap).length > 0) {
        const selectedTargets =
          selectedScraped && selectedScraped.length > 0
            ? selectedScraped
            : Object.keys(confirmedMap);
        const selectedSet = new Set(selectedTargets);

        setScrapedImages((prev: string[]) => {
          let injected = false;
          const copy: string[] = [];
          prev.forEach((img: string) => {
            if (confirmedMap[img]) {
              if (selectedSet.has(img)) {
                if (!injected) {
                  Object.keys(confirmedMap).forEach((k) => {
                    copy.push(...confirmedMap[k]);
                  });
                  injected = true;
                }
              } else {
                copy.push(...confirmedMap[img]);
              }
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
        audioFeedback?.playSuccess?.();
      } else {
        void handleAutoCropSelected();
      }
    },
    [
      selectedScraped,
      setScrapedImages,
      setSelectedScraped,
      addNotification,
      audioFeedback,
      handleAutoCropSelected,
    ]
  );

  return (
    <LayoutEditorPage
      projectId={projectId}
      seriesSlug={seriesSlug || appLogic.seriesSlugState}
      chapterSlug={chapterSlug || appLogic.chapterSlugState}
      isSidebarCollapsed={isSidebarCollapsed}
      setIsSidebarCollapsed={setIsSidebarCollapsed}
      currentSection={currentSection}
      setCurrentSection={setCurrentSection}
      onBackToApp={handleBackToApp}
      scrapedCount={scrapedImages.length}
      panelsCount={panels.length}
      isBatchCropping={isBatchCropping}
      isCleaningBubbles={isCleaningBubbles}
      seriesTitle={seriesTitle}
      chapterTitle={chapterTitle}
      chapterNumber={chapterNumber}
      title={
        seriesTitle && chapterTitle
          ? `${seriesTitle} · ${chapterTitle}`
          : "Storyboard Editor"
      }
      subtitle={
        seriesTitle && chapterNumber
          ? `Series ${seriesTitle} • Chapter ${chapterNumber}`
          : undefined
      }
      onSave={handleSave}
      isSaving={isSaving}
      isDirty={appLogic.isDirty}
      isFocusMode={isFocusMode}
      setIsFocusMode={setIsFocusMode}
      navigateTo={navigateTo}
      notifications={appLogic.notifications}
      markNotificationAsRead={appLogic.markNotificationAsRead}
      markAllNotificationsAsRead={appLogic.markAllNotificationsAsRead}
      deleteNotification={appLogic.deleteNotification}
      clearAllNotifications={appLogic.clearAllNotifications}
      notificationsMuted={appLogic.notificationsMuted}
      setNotificationsMuted={appLogic.setNotificationsMuted}
      onNavigateToAll={() =>
        window.dispatchEvent(
          new CustomEvent("navigate", { detail: { path: "/notifications" } })
        )
      }
      fetchWithInterceptor={fetchWithInterceptor}
      locationSearch={window.location.search}
      user={appLogic.user}
      lockDesktopScroll={
        !(
          activeTab === "video-settings" ||
          activeTab === "settings" ||
          activeTab === "audio-settings" ||
          activeTab === "autocrop-settings"
        )
      }
    >
      <main className="flex-1 w-full relative bg-transparent min-w-0 flex flex-col min-h-0">
        {/* Scrolling Overlay Content (Storyboard, Assets, Meta) */}
        <div
          className={`relative z-10 bg-transparent min-h-0 min-w-0 flex-1 flex flex-col ${activeTab === "video-settings" ||
              activeTab === "settings" ||
              activeTab === "audio-settings" ||
              activeTab === "autocrop-settings"
              ? "p-3 sm:p-4 flex flex-col gap-4 w-full"
              : `border-t border-[#2F2F2F]/40 p-2 sm:p-2.5 flex flex-col gap-2.5 w-full min-h-0 ${isFocusMode ? "hidden" : "flex flex-col"
              }`
            }`}
        >
          {activeTab === "video-settings" ||
          activeTab === "settings" ||
          activeTab === "audio-settings" ||
          activeTab === "autocrop-settings" ? (
            <StudioSettingsPanel
              appLogic={appLogic}
              projectId={projectId}
              fetchWithInterceptor={fetchWithInterceptor}
              addNotification={addNotification}
              onClose={handleCloseSettings}
              initialSection={settingsSection}
            />
          ) : (
            (() => {
              const isTranslationTab = activeTab === "translation";
              const isTextStudioTab = activeTab === "text-studio";
              const isAudioStudioTab = activeTab === "audio-studio";
              const showStoryboardDesktop =
                !isTranslationTab &&
                !isTextStudioTab &&
                !isAudioStudioTab &&
                activeDeckTab === "storyboard";
              const showAssetsDesktop =
                !isTranslationTab &&
                !isTextStudioTab &&
                !isAudioStudioTab &&
                activeDeckTab === "assets";
              const showTranslationDesktop = isTranslationTab;
              const showTextStudioDesktop = isTextStudioTab;
              const showAudioStudioDesktop = isAudioStudioTab;

              const activeWorkspaceTab: WorkspaceTabId = isTranslationTab
                ? "translation"
                : isTextStudioTab
                  ? "text-studio"
                  : isAudioStudioTab
                    ? "audio-studio"
                    : activeDeckTab;

              const layoutRightNote = (
                <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-mono text-neutral-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
                  {activeWorkspaceTab === "assets"
                    ? `${scrapedImages.length} imported ${
                        scrapedImages.length === 1 ? "asset" : "assets"
                      }`
                    : `Scene #${Math.min(
                        currentPanelIndex + 1,
                        Math.max(1, panels.length)
                      )} synced with left preview`}
                </span>
              );

              return (
                <div className="w-full min-h-0 flex flex-col gap-2.5 lg:flex-1 lg:h-full lg:grid lg:grid-cols-[375px_minmax(0,1fr)] xl:grid-cols-[405px_minmax(0,1fr)] 2xl:grid-cols-[435px_minmax(0,1fr)] lg:gap-2.5 lg:items-stretch lg:overflow-hidden">
                  {/* Video Preview Player / Viewport Monitor */}
                  <div
                    id="section-monitor"
                    data-section="section-monitor"
                    className={`w-full scroll-mt-20 min-h-0 lg:col-start-1 lg:row-start-1 lg:h-full lg:overflow-hidden ${
                      !isTranslationTab &&
                      !isTextStudioTab &&
                      !isAudioStudioTab &&
                      currentSection === "monitor"
                        ? "flex flex-col"
                        : "hidden"
                    } lg:flex lg:flex-col`}
                  >
                    <QuickVideoPreview
                      layoutVariant="column"
                      panels={panels}
                      videoUrl={videoUrl}
                      setVideoUrl={setVideoUrl}
                      currentPanelIndex={currentPanelIndex}
                      setCurrentPanelIndex={setCurrentPanelIndex}
                      activePreviewTab={activePreviewTab}
                      setActivePreviewTab={setActivePreviewTab}
                      musicTheme={musicTheme}
                      voiceActor={voiceActor}
                      navigateTo={navigateTo}
                      seriesTitle={seriesTitle}
                      chapterNumber={chapterNumber}
                      chapterTitle={chapterTitle}
                      targetUrl={targetUrl}
                      isRendering={isRendering}
                      renderProgress={renderProgress}
                      onExportVideo={handleRenderFinalVideo}
                      handleRenderFinalVideo={handleRenderFinalVideo}
                      onSave={handleSave}
                      isSaving={isSaving}
                      isDirty={appLogic?.isDirty}
                      progressStatus={progressStatus}
                      addNotification={addNotification}
                      onOpenVideoEditor={() => setCurrentSection("video-editor")}
                      seriesSlug={seriesSlug}
                      chapterSlug={chapterSlug}
                    />
                  </div>

                  {/* Right Pane (Split) */}
                  <div className="flex flex-col gap-2.5 min-w-0 lg:col-start-2 lg:row-start-1 lg:h-full lg:min-h-0 lg:overflow-hidden">
                    <div className="hidden lg:block shrink-0">
                      <WorkspaceSectionTabs
                        activeTab={activeWorkspaceTab}
                        onSelectTab={handleWorkspaceTabSelect}
                        panelsCount={panels.length}
                        scrapedCount={scrapedImages.length}
                        rightSlot={layoutRightNote}
                      />
                    </div>

                    {/* Storyboard Workspace */}
                    <div
                      id="section-storyboard"
                      data-section="section-timeline"
                      className={`w-full scroll-mt-20 min-h-0 lg:flex-1 lg:overflow-hidden ${
                        !isTranslationTab &&
                        !isTextStudioTab &&
                        !isAudioStudioTab &&
                        (currentSection === "storyboard" ||
                          currentSection === "timeline")
                          ? "flex flex-col"
                          : "hidden"
                      } ${
                        showStoryboardDesktop ? "lg:flex lg:flex-col" : "lg:hidden"
                      }`}
                    >
                      <StoryboardTimeline
                        isLoading={isHydrating}
                        panels={panels}
                        setPanels={setPanels}
                        currentPanelIndex={currentPanelIndex}
                        setCurrentPanelIndex={setCurrentPanelIndex}
                        activePreviewTab={activePreviewTab}
                        setActivePreviewTab={setActivePreviewTab}
                        setPlaybackTime={setPlaybackTime}
                        hasScrapedImages={scrapedImages.length > 0}
                        setVideoUrl={setVideoUrl}
                        addNotification={addNotification}
                        targetUrl={targetUrl}
                        fetchWithInterceptor={fetchWithInterceptor}
                        selectedModel={selectedModel}
                        setConsoleLogs={stableNoop}
                        voiceActor={voiceActor}
                        musicTheme={musicTheme}
                        onOpenPreview={() => {
                          setCurrentSection("monitor");
                          const container = document.getElementById(
                            "main-scroll-container"
                          );
                          if (container)
                            container.scrollTo({ top: 0, behavior: "smooth" });
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        speechRate={appLogic.speechRate}
                        speechPitch={appLogic.speechPitch}
                        narrationStyle={narrationStyle}
                        playStoryboardAudio={playStoryboardAudio}
                        autoPlayAudio={autoPlayAudio}
                        bubbleSensitivity={bubbleSensitivity}
                        bubbleDetectionStyle={bubbleDetectionStyle}
                        bubbleEraseMethod={bubbleEraseMethod}
                        bubbleDilation={bubbleDilation}
                        bubbleInpaintRadius={bubbleInpaintRadius}
                        cropSensitivity={cropSensitivity}
                        cropPaddingPx={cropPaddingPx}
                        cropBackgroundMode={cropBackgroundMode}
                        aspectRatioLock={aspectRatioLock}
                        minPanelAreaPct={minPanelAreaPct}
                        overlapMergeThreshold={overlapMergeThreshold}
                        useLocalCV={useLocalCV}
                        saveProject={saveProject}
                        cropModel={cropModel}
                        cropMinHeightPx={cropMinHeightPx}
                        cropCannyLow={cropCannyLow}
                        cropCannyHigh={cropCannyHigh}
                        cropCloseKernelSize={cropCloseKernelSize}
                        autoSplitTallStrips={autoSplitTallStrips}
                        cropGuidance={cropGuidance}
                        cropFocusMode={cropFocusMode}
                        handleCancelBatch={handleCancelBatch}
                        audioFeedback={audioFeedback}
                        selectedPanelIds={selectedPanelIds}
                        setSelectedPanelIds={handleSetSelectedPanelIds}
                        enableDialogueAudio={appLogic.enableDialogueAudio}
                        enableNarrativeAudio={appLogic.enableNarrativeAudio}
                      />
                    </div>

                    {/* Imported Assets (Resource Pool) */}
                    <div
                      id="section-assets"
                      className={`w-full scroll-mt-20 min-h-0 lg:flex-1 lg:overflow-hidden ${
                        !isTranslationTab &&
                        (currentSection === "assets" ||
                          currentSection === "raw-images")
                          ? "flex flex-col"
                          : "hidden"
                      } ${showAssetsDesktop ? "lg:flex lg:flex-col" : "lg:hidden"}`}
                    >
                      <div className="bg-transparent flex flex-col flex-1 min-h-0">
                        <ImportedAssetsDeck
                          isDashboardOnly={false}
                          scrapedImages={scrapedImages}
                          isScraping={isScraping}
                          selectedScraped={selectedScraped}
                          setSelectedScraped={handleSetSelectedScraped}
                          setScrapedImages={setScrapedImages}
                          mergingIndices={mergingIndices}
                          setConsoleLogs={stableNoop}
                          panels={panels}
                          setPanels={setPanels}
                          currentPanelIndex={currentPanelIndex}
                          handleMergeWithNext={handleStitchWithNext}
                          setEditingImageIdx={setEditingImageIdx}
                          openEditingImageIdx={setEditingImageIdx}
                          setEditCropTop={setEditCropTop}
                          setEditCropBottom={setEditCropBottom}
                          setEditCropLeft={setEditCropLeft}
                          setEditCropRight={setEditCropRight}
                          setEditAutoTrim={setEditAutoTrim}
                          addNotification={addNotification}
                          fetchWithInterceptor={fetchWithInterceptor}
                          setErrorPopup={setErrorPopup}
                          showBubbleModal={showBubbleModal}
                          setShowBubbleModal={setShowBubbleModal}
                          isCleaningBubbles={isCleaningBubbles}
                          cleanProgress={cleanProgress}
                          bubbleCroppingImgUrl={bubbleCroppingImgUrl}
                          showAutoCropModal={showAutoCropModal}
                          setShowAutoCropModal={setShowAutoCropModal}
                          isBatchCropping={isBatchCropping}
                          batchProgress={batchProgress}
                          croppingImgUrl={croppingImgUrl}
                          handleAutoCropSelected={handleOpenAutoCropPreview}
                          handleCleanBubblesSelected={handleCleanBubblesSelected}
                          handleCancelBatch={handleCancelBatch}
                          addPanelsToStoryboard={addPanelsToStoryboard}
                          audioFeedback={audioFeedback}
                          seriesTitle={seriesTitle}
                          chapterNumber={chapterNumber}
                          chapterTitle={chapterTitle}
                          targetUrl={targetUrl}
                          selectedSource={selectedSource}
                          selectedModel={selectedModel}
                          consoleLogs={consoleLogs}
                          resetWorkspace={resetWorkspace}
                          rating={rating}
                          likes={likes}
                          views={views}
                        />
                      </div>
                    </div>

                    {/* Translation Studio Workspace */}
                    <div
                      id="section-translation"
                      className={`w-full scroll-mt-20 min-h-0 lg:flex-1 lg:overflow-hidden ${
                        isTranslationTab ? "flex flex-col" : "hidden"
                      } ${
                        showTranslationDesktop ? "lg:flex lg:flex-col" : "lg:hidden"
                      }`}
                    >
                      <TranslationStudioPanel
                        panels={panels}
                        setPanels={setPanels}
                        currentPanelIndex={currentPanelIndex}
                        setCurrentPanelIndex={setCurrentPanelIndex}
                        addNotification={addNotification}
                        onClose={handleCloseSettings}
                        onOpenStoryboard={() =>
                          handleWorkspaceTabSelect("storyboard")
                        }
                      />
                    </div>

                    {/* 6-Layer Text Processing Studio Workspace */}
                    <div
                      id="section-text-studio"
                      className={`w-full scroll-mt-20 min-h-0 lg:flex-1 lg:overflow-y-auto ${
                        isTextStudioTab ? "flex flex-col" : "hidden"
                      } ${
                        showTextStudioDesktop ? "lg:flex lg:flex-col" : "lg:hidden"
                      }`}
                    >
                      <TextStudioWorkspace
                        embedded
                        panels={panels}
                        setPanels={setPanels}
                        projectId={projectId}
                        seriesTitle={seriesTitle}
                        fetchWithInterceptor={fetchWithInterceptor}
                        addNotification={addNotification}
                      />
                    </div>

                    {/* 6-Layer Audio Studio Workspace */}
                    <div
                      id="section-audio-studio"
                      className={`w-full scroll-mt-20 min-h-0 lg:flex-1 lg:overflow-y-auto ${
                        isAudioStudioTab ? "flex flex-col" : "hidden"
                      } ${
                        showAudioStudioDesktop ? "lg:flex lg:flex-col" : "lg:hidden"
                      }`}
                    >
                      <AudioStudioWorkspace
                        embedded
                        panels={panels}
                        setPanels={setPanels}
                        projectId={projectId}
                        fetchWithInterceptor={fetchWithInterceptor}
                        addNotification={addNotification}
                      />
                    </div>
                  </div>
                </div>
              );
            })()
          )}

          {/* ✂️ Interactive Auto-Crop Preview & Panel Type Confirmation Modal */}
          {showAutoCropPreview && (
            <React.Suspense fallback={null}>
              <AutoCropPreviewPage
                isModal={true}
                onClose={() => setShowAutoCropPreview(false)}
                onConfirm={handleConfirmAutoCropPreview}
                scrapedImages={scrapedImages}
                selectedScraped={selectedScraped}
                fetchWithInterceptor={fetchWithInterceptor}
                addNotification={addNotification}
                sensitivity={cropSensitivity}
                padding={cropPaddingPx}
                backgroundColorMode={appLogic.cropBackgroundMode}
                autoSplitTallStrips={appLogic.autoSplitTallStrips}
                aspectRatioLock={appLogic.aspectRatioLock}
                overlapMergeThreshold={appLogic.overlapMergeThreshold}
                minPanelHeightPx={appLogic.cropMinHeightPx}
                isApplying={isBatchCropping}
              />
            </React.Suspense>
          )}
        </div>
      </main>
    </LayoutEditorPage>
  );
};

export default React.memo(EditorPage);
