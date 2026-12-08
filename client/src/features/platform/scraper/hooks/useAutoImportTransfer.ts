import React from "react";
import type { NotificationType } from "@/features/platform/notifications";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";

interface UseAutoImportTransferProps {
  isAuthenticated: boolean;
  authLoading: boolean;
  isInitializing: boolean;
  currentPath: string;
  addNotification: (message: string, type: NotificationType) => void;
  setPanels: (panels: any[]) => void;
  setScrapedImages: (images: string[]) => void;
  setProjectId: (projectId: string | null) => void;
  setTargetUrl: (url: string) => void;
  setSeriesTitle: (title: string) => void;
  setChapterTitle: (title: string) => void;
  setVoiceActor: (actor: string) => void;
  setMusicTheme: (theme: string) => void;
  setAspectRatio: (ratio: "auto" | "9:16" | "16:9") => void;
  scrapeBatchEpisodes?: (
    episodes: any[],
    projectId: string
  ) => Promise<boolean> | void;
  scrapeImages: (url: string, projectId: string) => Promise<unknown>;
}

export function useAutoImportTransfer({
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
}: UseAutoImportTransferProps) {
  const notifiedProjectsRef = React.useRef<Set<string>>(new Set());
  const inFlightTransfersRef = React.useRef<Set<string>>(new Set());

  // Trigger automatic scraping or direct storyboard transfer if ?importUrl=... or ?transfer=1 is present
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const importBatchRaw = localStorage.getItem("auto_import_batch");
    const storedAutoImportUrl = localStorage.getItem("auto_import_url");
    const importUrl =
      params.get("importUrl") || params.get("url") || storedAutoImportUrl;
    let projId = params.get("id") || params.get("project_id");
    const isTransfer = params.get("transfer") === "1";

    const isTempOrImport =
      Boolean(projId && projId.startsWith("temp_")) ||
      Boolean(importUrl) ||
      Boolean(importBatchRaw) ||
      isTransfer;
    if (!isTempOrImport && (!isAuthenticated || authLoading || isInitializing))
      return;

    if (!projId && (importUrl || importBatchRaw)) {
      projId = `temp_${Date.now()}_${Math.random()
        .toString(36)
        .substring(2, 7)}`;
    }

    if (!projId || !projId.startsWith("temp_")) return;

    // Clean up the URL parameters so it doesn't trigger again on reload/navigation
    const newParams = new URLSearchParams(window.location.search);
    newParams.delete("importUrl");
    newParams.delete("url");
    newParams.delete("transfer");
    const newSearch = newParams.toString();
    const newUrl =
      window.location.pathname + (newSearch ? "?" + newSearch : "");
    if (newUrl !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, "", newUrl);
    }

    const notifyStoryboardLoaded = (id: string, count: number) => {
      if (!notifiedProjectsRef.current.has(id)) {
        notifiedProjectsRef.current.add(id);
        addNotification(
          `Loaded storyboard with ${count} scenes, dialogue & motion!`,
          "success"
        );
      }
    };

    // If already hydrated with assets or panels by useProjectStore, sync local state and stop
    const currentActive = useProjectStore.getState().activeProjectData;
    const hasLoadedAssets =
      currentActive?.project?.project_id === projId &&
      ((currentActive.panels?.length ?? 0) > 0 ||
        (currentActive.scrapedImages?.length ?? 0) > 0);
    if (hasLoadedAssets) {
      setPanels((currentActive.panels as any) || []);
      setScrapedImages(currentActive.scrapedImages || []);
      if (currentActive.panels && currentActive.panels.length > 0) {
        notifyStoryboardLoaded(projId, currentActive.panels.length);
      }
      localStorage.removeItem("auto_import_url");
      localStorage.removeItem("auto_import_batch");
      return;
    }

    // Prevent duplicate in-flight network transfer requests for the same temporary project
    if (inFlightTransfersRef.current.has(projId)) {
      return;
    }
    inFlightTransfersRef.current.add(projId);

    // Consume stored auto-import values only after claiming in-flight ownership for projId
    if (storedAutoImportUrl) {
      localStorage.removeItem("auto_import_url");
    }
    if (importBatchRaw) {
      localStorage.removeItem("auto_import_batch");
    }

    // Check if complete storyboard panels, images, and texts were transferred from extension
    const checkAndLoadTransfer = async () => {
      let transferData: any = null;

      // 1. Try local storage first if set
      const localRaw = localStorage.getItem("sonikoma_import_project");
      if (localRaw) {
        try {
          const parsed = JSON.parse(localRaw);
          if (parsed && (parsed.project_id === projId || !parsed.project_id)) {
            transferData = parsed;
            localStorage.removeItem("sonikoma_import_project");
          }
        } catch (_) {}
      }

      // 2. Fetch from backend transfer endpoint only if initiated as a transfer
      if (!transferData && isTransfer && projId) {
        try {
          const res = await fetch(
            `/api/v1/projects/transfer/${encodeURIComponent(projId)}`
          );
          if (res.ok) {
            const resData = await res.json();
            if (
              resData &&
              resData.success &&
              Array.isArray(resData.panels) &&
              resData.panels.length > 0
            ) {
              transferData = resData;
            }
          }
        } catch (_) {}
      }

      // 3. If transfer data exists, populate the entire workspace immediately!
      if (
        transferData &&
        Array.isArray(transferData.panels) &&
        transferData.panels.length > 0
      ) {
        console.log(
          `[Storyboard Transfer] Loading ${transferData.panels.length} panels into workspace:`,
          transferData
        );

        const transferredPanels = transferData.panels.map(
          (p: any, idx: number) => ({
            id: p.id || idx + 1,
            prompt:
              p.prompt ||
              p.visual_description ||
              p.speech_text ||
              `Scene ${idx + 1}`,
            image_url: p.image_url || p.imageUrl || "",
            original_url: p.original_url || p.imageUrl || p.image_url || "",
            speech_text: p.speech_text || p.dialogueText || "",
            narrative: p.narrative || p.narrativeText || "",
            sfx: p.sfx || "",
            duration: p.duration || 0,
            motion_type: p.motion_type || p.motionPreset || "",
            visual_description:
              p.visual_description || p.visualDescription || "",
            audio_url: p.audio_url || p.audioUrl || "",
            narrative_audio_url:
              p.narrative_audio_url || p.narrativeAudioUrl || "",
            speech_audio_url: p.speech_audio_url || p.audioUrl || "",
          })
        );

        const transferredImages =
          Array.isArray(transferData.scraped_images) &&
          transferData.scraped_images.length > 0
            ? transferData.scraped_images
            : transferredPanels.map((p: any) => p.image_url).filter(Boolean);

        const title =
          transferData.title || transferData.series_title || "Imported Comic";

        useProjectStore.getState().setActiveProject({
          project: {
            project_id: projId,
            title: title,
            url: transferData.url || importUrl || "",
            cover_image: transferredImages[0] || "",
          },
          panels: transferredPanels,
          scrapedImages: transferredImages,
        });

        setPanels(transferredPanels);
        setScrapedImages(transferredImages);
        setProjectId(projId);
        if (transferData.url || importUrl)
          setTargetUrl(transferData.url || importUrl);
        if (title) setSeriesTitle(title);
        if (transferData.chapter_title)
          setChapterTitle(transferData.chapter_title);
        if (transferData.voice) setVoiceActor(transferData.voice);
        if (transferData.music_theme) setMusicTheme(transferData.music_theme);
        if (transferData.aspect_ratio)
          setAspectRatio(transferData.aspect_ratio);

        notifyStoryboardLoaded(projId, transferredPanels.length);
        return true;
      }

      return false;
    };

    checkAndLoadTransfer().then(async (loaded) => {
      if (loaded) {
        inFlightTransfersRef.current.delete(projId);
        return;
      }

      if (importBatchRaw) {
        try {
          const episodesList = JSON.parse(importBatchRaw);
          if (Array.isArray(episodesList) && episodesList.length > 0) {
            console.log(
              `[Auto Scrape] Triggering batch import for ${episodesList.length} episodes on project: ${projId}`
            );
            if (scrapeBatchEpisodes) {
              setProjectId(projId);
              await Promise.resolve(scrapeBatchEpisodes(episodesList, projId));
            }
            inFlightTransfersRef.current.delete(projId);
            return;
          }
        } catch (e) {
          console.error("[Auto Scrape] Error parsing auto_import_batch:", e);
        }
      }

      if (importUrl) {
        console.log(
          `[Auto Scrape] Triggering import for URL: ${importUrl} on project: ${projId}`
        );
        setTargetUrl(importUrl);
        try {
          await scrapeImages(importUrl, projId);
        } catch (err) {
          console.error("[Auto Scrape] Failed to scrape images:", err);
        } finally {
          inFlightTransfersRef.current.delete(projId);
        }
        return;
      }

      inFlightTransfersRef.current.delete(projId);
    });
  }, [isAuthenticated, authLoading, isInitializing, currentPath]);
}
