import { useRef, useCallback, useState, useMemo } from "react";
import { useAppState } from "@/features/platform/shell/hooks/useAppState";
import * as api from "@/shared/api";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import { syncGlobalEpisodeGroups } from "@/features/platform/projects/store/projectStoreHelpers";
import type { EpisodeGroupRecord } from "@/features/platform/projects/store/projectStoreTypes";
import { usePipelineActions } from "@/features/platform/projects/hooks/usePipelineActions";
import { validateChapterUrl } from "@/shared/utils";

export interface BatchEpisodeInput {
  url: string;
  number?: string;
  chapter_number?: number;
  title?: string;
  index?: number;
  rating?: number;
  likes?: string;
  views?: number;
}

function extractChapterMetadata(
  chapterUrl: string,
  dataChapter: any,
  seriesTitle: string,
  fallbackNumber?: string,
  fallbackTitle?: string
): { chNum: string; chTitle: string } {
  let chNum = "";
  if (fallbackNumber) {
    const m = String(fallbackNumber).match(/\d+(\.\d+)?/);
    chNum = m ? m[0] : String(fallbackNumber).replace(/^#/, "").trim();
  }
  if (!chNum && dataChapter?.number !== undefined && dataChapter?.number !== null) {
    chNum = String(dataChapter.number).replace(/\.0$/, "");
  } else if (!chNum && dataChapter?.episode) {
    const m = String(dataChapter.episode).match(/\d+(\.\d+)?/);
    if (m) chNum = m[0];
  }
  if (!chNum && chapterUrl) {
    const urlMatch =
      chapterUrl.match(/(?:episode_no|chapter|ep)[=/_-](\d+)/i) ||
      chapterUrl.match(/\/(\d+)[-_]/);
    if (urlMatch) chNum = urlMatch[1];
  }

  const rawChTitle = dataChapter?.title || fallbackTitle || "";
  let chTitle = rawChTitle;
  const prefixedMatch = chTitle.match(
    /^(?:Ep\.?|Ch\.?|Episode|Chapter)?\s*(\d+)\s*[:\-–]\s*(.+)$/i
  );
  if (prefixedMatch) {
    if (!chNum) chNum = prefixedMatch[1];
    chTitle = prefixedMatch[2].trim();
  }
  if (chTitle && seriesTitle && chTitle.toLowerCase() === seriesTitle.toLowerCase()) {
    chTitle = "";
  }
  if (!chTitle && chapterUrl) {
    const slugMatch = chapterUrl.match(/\/(?:\d+[-_])?([a-zA-Z0-9-_]+)\/viewer/i);
    if (slugMatch) {
      chTitle = slugMatch[1]
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }
  if (!chTitle && rawChTitle) {
    chTitle = rawChTitle;
  }

  return { chNum, chTitle };
}

function buildEpisodeLabel(
  chNum: string,
  chTitle: string,
  fallbackIndex: number
): string {
  const cleanNum = (chNum || "").replace(/^#/, "").trim();
  const cleanTitle = (chTitle || "")
    .replace(/^(?:Ep\.?|Ch\.?|Episode|Chapter)\s*\d+\s*[:\-–]\s*/i, "")
    .trim();
  if (cleanNum) {
    const redundant = cleanTitle.match(
      new RegExp(`^(?:\\(([^)]+)\\)\\s*)?(?:Ep\\.?|Ch\\.?|Episode|Chapter)\\s*${cleanNum}$`, "i")
    );
    if (redundant) {
      const season = redundant[1]?.trim();
      return season ? `Ep. ${cleanNum} (${season})` : `Ep. ${cleanNum}`;
    }
    if (cleanTitle) return `Ep. ${cleanNum} - ${cleanTitle}`;
    return `Ep. ${cleanNum}`;
  }
  if (cleanTitle) return `Ep. ${fallbackIndex} - ${cleanTitle}`;
  return `Ep. ${fallbackIndex}`;
}

function getBatchSortOrder(ep: BatchEpisodeInput, idx: number): number {
  if (typeof ep.chapter_number === "number" && !isNaN(ep.chapter_number)) {
    return ep.chapter_number;
  }
  const numMatch = ep.number?.match(/\d+(\.\d+)?/);
  if (numMatch) return parseFloat(numMatch[0]);
  const urlMatch = ep.url?.match(/(?:episode_no|chapter|ep)[=/_-](\d+)/i);
  if (urlMatch) return parseFloat(urlMatch[1]);
  if (typeof ep.index === "number" && !isNaN(ep.index)) return ep.index;
  return idx;
}

/** Helper to format chapter title display (e.g. "Chapter 15 - The Awakening") */
export function formatEpisodeString(
  chapterNumber = "",
  chapterTitle = ""
): string {
  const num = (chapterNumber || "").trim();
  const name = (chapterTitle || "").trim();
  if (num && name) return `Chapter ${num} - ${name}`;
  if (num) return `Chapter ${num}`;
  if (name) return name;
  return "";
}

/** Helper to normalize and proxy raw image URLs */
export function normalizeScrapedImageUrls(images: any[]): string[] {
  if (!Array.isArray(images)) return [];
  const rawUrls = images.map((img) =>
    typeof img === "string" ? img : img?.url || ""
  );
  return rawUrls
    .filter(Boolean)
    .map((img) =>
      img.startsWith("http") && !api.isApiUrl(img)
        ? api.getProxyImageUrl(img)
        : img
    );
}

export function useAppLogic() {
  const state = useAppState();
  const { targetUrl, selectedModel } = state;

  const videoPlayerRef = useRef<HTMLVideoElement | null>(null);
  const isGeneratingRef = useRef(false);

  const [isGeneratingStoryboard, setIsGeneratingStoryboard] =
    useState<boolean>(false);

  // ── 1. AI Storyboard Generation ───────────────────────────────────────────
  const handleGenerateStoryboardAI = useCallback(
    async (overrides?: {
      title?: string;
      episode?: string;
      genre?: string;
      author?: string;
      cover_image?: string;
      synopsis?: string;
    }) => {
      if (isGeneratingStoryboard || isGeneratingRef.current) return;
      isGeneratingRef.current = true;

      const activeUrl = targetUrl;
      const projId = state.projectId;
      if (!activeUrl || !activeUrl.trim() || !projId) {
        state.addNotification(
          "Please ensure target URL is pasted and project is created.",
          "error"
        );
        isGeneratingRef.current = false;
        return;
      }

      setIsGeneratingStoryboard(true);
      state.addNotification("Starting timeline generation...", "info");
      state.setConsoleLogs((prev) => [
        `[Smart Timeline] Triggering timeline generation for project: ${projId}...`,
        ...prev,
      ]);

      try {
        const formattedEpisode =
          overrides?.episode ||
          formatEpisodeString(state.chapterNumber, state.chapterTitle);

        const data = await api.generateStoryboard(state.fetchWithInterceptor, {
          url: activeUrl.trim(),
          project_id: projId,
          model: selectedModel,
          narrationStyle: state.narrationStyle,
          title:
            overrides?.title?.trim() || state.seriesTitle?.trim() || undefined,
          episode: formattedEpisode || undefined,
          genre:
            overrides?.genre?.trim() || state.scrapedGenre?.trim() || undefined,
          author:
            overrides?.author?.trim() ||
            state.seriesAuthor?.trim() ||
            undefined,
          cover_image:
            overrides?.cover_image?.trim() ||
            state.seriesCoverImage?.trim() ||
            undefined,
          synopsis:
            overrides?.synopsis?.trim() ||
            state.seriesSynopsis?.trim() ||
            undefined,
        });

        if (data.success && data.panels) {
          const mappedPanels = data.panels.map((p: any, idx: number) => ({
            ...p,
            id: p.id || idx + 1,
            grayscale: p.grayscale === 1 || p.grayscale === true,
          }));
          state.setPanels(mappedPanels);
          state.setConsoleLogs((prev) => [
            `[Smart Timeline] [SUCCESS] Timeline generated with ${mappedPanels.length} panels!`,
            ...prev,
          ]);
          state.addNotification(
            `Timeline generated successfully with ${mappedPanels.length} panels!`,
            "success"
          );
        } else {
          throw new Error(
            data.message || "Invalid response from AI Model Analysis"
          );
        }
      } catch (err: any) {
        console.error("[Smart Timeline] Generation failed:", err);
        state.setConsoleLogs((prev) => [
          `[Smart Timeline] [ERROR] Generation failed: ${
            err.message || String(err)
          }`,
          ...prev,
        ]);
        state.addNotification(
          `Timeline generation failed: ${err.message || String(err)}`,
          "error"
        );
      } finally {
        setIsGeneratingStoryboard(false);
        isGeneratingRef.current = false;
      }
    },
    [
      isGeneratingStoryboard,
      targetUrl,
      state.projectId,
      selectedModel,
      state.narrationStyle,
      state.seriesTitle,
      state.chapterNumber,
      state.chapterTitle,
      state.scrapedGenre,
      state.seriesAuthor,
      state.seriesCoverImage,
      state.seriesSynopsis,
      state.fetchWithInterceptor,
      state.setPanels,
      state.setConsoleLogs,
      state.addNotification,
    ]
  );

  // ── 2. Playback Engine ────────────────────────────────────────────────────
  const [currentPanelIndex, setCurrentPanelIndex] = useState(0);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [storyboardPlaying, setStoryboardPlaying] = useState(false);
  const toggleStoryboardPlayback = useCallback(() => setStoryboardPlaying((p) => !p), []);
  const resetStoryboardPlayback = useCallback(() => {
    setStoryboardPlaying(false);
    setPlaybackTime(0);
    setCurrentPanelIndex(0);
  }, []);
  const playStoryboardAudio = useCallback(() => {}, []);

  // ── 3. Pipeline Actions ───────────────────────────────────────────────────
  const {
    isProcessing,
    progressStatus,
    isScraping,
    mergingIndices,
    reprocessingPanelId,
    isSavingEdit,
    handleGenerateVideo,
    handleSaveEditedImage,
    handleSaveMultipleCuts,
    handleStitchWithNext,
    handleTriggerReprocess,
    isRendering,
    renderProgress,
    renderEtaSeconds,
    handleRenderFinalVideo,
    addPanelsToStoryboard,
    handleCleanBubblesSelected,
    handleAutoCropSelected,
    isCleaningBubbles,
    cleanProgress,
    bubbleCroppingImgUrl,
    isBatchCropping,
    batchProgress,
    croppingImgUrl,
    handleCancelBatch,
  } = usePipelineActions({
    state,
    setCurrentPanelIndex,
    setPlaybackTime,
    setStoryboardPlaying,
    playStoryboardAudio,
  });

  // ── 4. Scrape Single Chapter URL ──────────────────────────────────────────
  const scrapeImages = useCallback(
    async (overrideUrl?: string, overrideProjectId?: string) => {
      const activeUrl = (overrideUrl || targetUrl || "").trim();
      if (!activeUrl) {
        state.addNotification(
          "Please enter a valid comic URL to import.",
          "warning"
        );
        return false;
      }

      const validation = validateChapterUrl(activeUrl);
      if (!validation.valid) {
        state.addNotification(
          validation.error ||
            "Please enter a valid chapter viewer URL (e.g. https://www.webtoons.com/.../viewer?title_no=...&episode_no=...).",
          "warning"
        );
        return false;
      }

      state.setIsScraping(true);
      state.setConsoleLogs((prev) => [
        `[Scraper] Starting import from: ${activeUrl}`,
        ...prev,
      ]);

      try {
        const targetProjectId =
          overrideProjectId ||
          `temp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

        const data = await api.scrapeChapter(state.fetchWithInterceptor, {
          url: activeUrl,
          project_id: targetProjectId,
          bypass_cache: false,
          proxy_images: true,
          filter_banners: true,
        });

        if (data.success && data.images && data.images.length > 0) {
          const finalImages = normalizeScrapedImageUrls(data.images);
          state.setScrapedImages(finalImages);
          state.setSelectedScraped([]);

          const isSameAsInputUrl = activeUrl === (targetUrl || "").trim();
          const scrapedTitle = data.series?.title?.trim() || "";
          const scrapedGenres =
            data.series?.genres && data.series.genres.length > 0
              ? data.series.genres.join(", ")
              : "";

          // Preserve user-edited Parameters when importing the active input URL
          const title =
            (isSameAsInputUrl && state.seriesTitle?.trim()) ||
            scrapedTitle ||
            state.seriesTitle ||
            "Untitled Comic";
          const author = data.series?.author || state.seriesAuthor || "";
          const cover =
            data.series?.cover_image ||
            data.chapter?.cover_image ||
            state.seriesCoverImage ||
            finalImages[0] ||
            "";
          const synopsis =
            data.series?.description || state.seriesSynopsis || "";
          const genre =
            (isSameAsInputUrl && state.scrapedGenre?.trim()) ||
            scrapedGenres ||
            state.scrapedGenre ||
            "";

          const { chNum, chTitle } = extractChapterMetadata(
            activeUrl,
            data.chapter,
            title
          );
          const resolvedChNum =
            (isSameAsInputUrl && state.chapterNumber?.trim()) || chNum || "";
          const resolvedChTitle =
            chTitle || (isSameAsInputUrl ? state.chapterTitle?.trim() || "" : "");

          syncGlobalEpisodeGroups([]);
          state.setProjectId(targetProjectId);
          state.setSeriesTitle(title);
          if (author) state.setSeriesAuthor(author);
          if (cover) state.setSeriesCoverImage(cover);
          if (synopsis) state.setSeriesSynopsis(synopsis);
          if (genre) state.setScrapedGenre(genre);
          if (resolvedChNum) state.setChapterNumber(resolvedChNum);
          if (resolvedChTitle) state.setChapterTitle(resolvedChTitle);

          // Do NOT automatically populate panels into storyboard — let the user select/add panels manually
          state.setPanels([]);

          useProjectStore.getState().setActiveProject({
            project: {
              project_id: targetProjectId,
              title,
              url: activeUrl,
              author,
              cover_image: cover,
              synopsis,
              genre,
              chapterNumber: resolvedChNum || state.chapterNumber || "",
              chapterTitle: resolvedChTitle || state.chapterTitle || "",
              audio_settings: {
                narrationStyle: state.narrationStyle,
                smartSlice: state.smartSlice,
                scraped_images: finalImages,
                imported_assets_count: finalImages.length,
                episode_groups: [],
              },
              video_settings: {
                narrationStyle: state.narrationStyle,
                smartSlice: state.smartSlice,
              },
              autocrop_settings: {
                autoSplitTallStrips: state.autoSplitTallStrips,
                sensitivity: state.cropSensitivity,
              },
            },
            panels: [],
            scrapedImages: finalImages,
            episodeGroups: [],
          });

          // Immediately persist newly imported chapter project with all scraped assets
          void useProjectStore
            .getState()
            .saveActiveProject(state.fetchWithInterceptor as any);

          state.setIsScraping(false);
          state.addNotification(
            `Successfully imported ${finalImages.length} images!`,
            "success"
          );
          return true;
        } else {
          throw new Error(data.message || "No images found at this URL.");
        }
      } catch (err: any) {
        console.error("[Scraper] Import error:", err);
        state.setIsScraping(false);
        state.addNotification(
          `Import failed: ${err.message || String(err)}`,
          "error"
        );
        return false;
      }
    },
    [targetUrl, state]
  );

  // ── 5. Scrape Batch Episodes ──────────────────────────────────────────────
  const scrapeBatchEpisodes = useCallback(
    async (
      episodesList: BatchEpisodeInput[],
      overrideProjectId?: string
    ): Promise<boolean> => {
      const validEpisodes = (episodesList || []).filter((ep) => ep?.url?.trim());
      if (validEpisodes.length === 0) return false;

      if (validEpisodes.length === 1) {
        return Boolean(await scrapeImages(validEpisodes[0].url, overrideProjectId));
      }

      const sortedEpisodes = validEpisodes
        .map((ep, idx) => ({ ep, idx }))
        .sort((a, b) => {
          const diff = getBatchSortOrder(a.ep, a.idx) - getBatchSortOrder(b.ep, b.idx);
          return diff !== 0 ? diff : a.idx - b.idx;
        })
        .map((item) => item.ep);

      const targetProjectId =
        overrideProjectId ||
        `temp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      state.setProjectId(targetProjectId);
      state.setIsScraping(true);
      state.setScrapedImages([]);
      state.setSelectedScraped([]);
      state.setPanels([]);
      syncGlobalEpisodeGroups([]);

      const allImages: string[] = [];
      const episodeGroups: EpisodeGroupRecord[] = [];
      const failedLabels: string[] = [];

      let seriesTitleVal = "";
      let seriesAuthorVal = "";
      let seriesCoverVal = "";
      let seriesSynopsisVal = "";
      let seriesGenreVal = "";
      let primaryUrl = sortedEpisodes[0].url.trim();
      let firstChNum = "";
      let lastChNum = "";

      state.setConsoleLogs((prev) => [
        `[Batch Import] Starting batch import for ${sortedEpisodes.length} chapters...`,
        ...prev,
      ]);

      for (let i = 0; i < sortedEpisodes.length; i++) {
        const ep = sortedEpisodes[i];
        const epUrl = ep.url.trim();
        const fallbackLabel = ep.number ? `Ch. ${ep.number}` : ep.title || `#${i + 1}`;

        try {
          // Intentionally omit project_id on individual chapter scrapes so the backend
          // does not overwrite the batch project row with only the latest single chapter.
          const data = await api.scrapeChapter(state.fetchWithInterceptor, {
            url: epUrl,
            bypass_cache: false,
            proxy_images: true,
            filter_banners: true,
          });

          if (data.success && data.images && data.images.length > 0) {
            const imgs = normalizeScrapedImageUrls(data.images);
            if (!seriesTitleVal && data.series?.title) seriesTitleVal = data.series.title;
            if (!seriesAuthorVal && data.series?.author) seriesAuthorVal = data.series.author;
            if (!seriesCoverVal) {
              seriesCoverVal =
                data.series?.cover_image || data.chapter?.cover_image || imgs[0] || "";
            }
            if (!seriesSynopsisVal && data.series?.description) {
              seriesSynopsisVal = data.series.description;
            }
            if (!seriesGenreVal && data.series?.genres && data.series.genres.length > 0) {
              seriesGenreVal = data.series.genres.join(", ");
            }

            const resolvedTitleForMeta =
              seriesTitleVal || state.seriesTitle || "Untitled Comic";
            const { chNum, chTitle } = extractChapterMetadata(
              epUrl,
              data.chapter,
              resolvedTitleForMeta,
              ep.number,
              ep.title
            );
            const episodeLabel = buildEpisodeLabel(chNum, chTitle, i + 1);

            if (!firstChNum && chNum) firstChNum = chNum;
            if (chNum) lastChNum = chNum;

            const startIndex = allImages.length;
            allImages.push(...imgs);
            episodeGroups.push({
              episodeLabel,
              startIndex,
              count: imgs.length,
              url: epUrl,
              number: chNum || undefined,
              title: chTitle || undefined,
              rating: ep.rating ?? (data.chapter as any)?.rating,
              likes: ep.likes ?? (data.chapter as any)?.likes,
              views: ep.views ?? (data.chapter as any)?.views,
            });

            state.setConsoleLogs((prev) => [
              `[Batch Import] Loaded ${episodeLabel} (${i + 1}/${sortedEpisodes.length}) — ${imgs.length} images`,
              ...prev,
            ]);
          } else {
            failedLabels.push(fallbackLabel);
          }
        } catch (err) {
          failedLabels.push(fallbackLabel);
          console.error(`[Batch Import] Failed chapter ${fallbackLabel}:`, err);
          state.setConsoleLogs((prev) => [
            `[Batch Import] Failed ${fallbackLabel}: ${err instanceof Error ? err.message : String(err)}`,
            ...prev,
          ]);
        }
      }

      if (allImages.length === 0) {
        state.setIsScraping(false);
        state.addNotification(
          "Batch import failed: could not extract images from selected chapters.",
          "error"
        );
        return false;
      }

      const finalSeriesTitle =
        seriesTitleVal || state.seriesTitle || "Untitled Comic";
      const finalAuthor = seriesAuthorVal || state.seriesAuthor || "";
      const finalCover =
        seriesCoverVal || state.seriesCoverImage || allImages[0] || "";
      const finalSynopsis = seriesSynopsisVal || state.seriesSynopsis || "";
      const finalGenre = seriesGenreVal || state.scrapedGenre || "";

      const rangeText =
        firstChNum && lastChNum && firstChNum !== lastChNum
          ? `Ch. ${firstChNum}–${lastChNum}`
          : "";
      const batchChapterNumber =
        firstChNum && lastChNum && firstChNum !== lastChNum
          ? `${firstChNum}-${lastChNum}`
          : firstChNum || String(episodeGroups.length);
      const batchChapterTitle =
        episodeGroups.length > 1
          ? `${episodeGroups.length} Chapters${rangeText ? ` (${rangeText})` : ""}`
          : episodeGroups[0]?.title || episodeGroups[0]?.episodeLabel || "Chapter 1";

      state.setTargetUrl(primaryUrl);
      state.setSeriesTitle(finalSeriesTitle);
      if (finalAuthor) state.setSeriesAuthor(finalAuthor);
      if (finalCover) state.setSeriesCoverImage(finalCover);
      if (finalSynopsis) state.setSeriesSynopsis(finalSynopsis);
      if (finalGenre) state.setScrapedGenre(finalGenre);
      state.setChapterNumber(batchChapterNumber);
      state.setChapterTitle(batchChapterTitle);

      syncGlobalEpisodeGroups(episodeGroups);
      state.setScrapedImages(allImages);

      useProjectStore.getState().setActiveProject({
        project: {
          project_id: targetProjectId,
          title: finalSeriesTitle,
          url: primaryUrl,
          author: finalAuthor,
          cover_image: finalCover,
          synopsis: finalSynopsis,
          genre: finalGenre,
          episode: batchChapterTitle,
          chapterNumber: batchChapterNumber,
          chapterTitle: batchChapterTitle,
          audio_settings: {
            narrationStyle: state.narrationStyle,
            smartSlice: state.smartSlice,
            scraped_images: allImages,
            imported_assets_count: allImages.length,
            episode_groups: episodeGroups,
          },
          video_settings: {
            narrationStyle: state.narrationStyle,
            smartSlice: state.smartSlice,
          },
          autocrop_settings: {
            autoSplitTallStrips: state.autoSplitTallStrips,
            sensitivity: state.cropSensitivity,
          },
        },
        panels: [],
        scrapedImages: allImages,
        episodeGroups,
      });

      void useProjectStore
        .getState()
        .saveActiveProject(state.fetchWithInterceptor as any);

      state.setIsScraping(false);
      if (failedLabels.length > 0) {
        state.addNotification(
          `Imported ${episodeGroups.length}/${sortedEpisodes.length} chapters (${allImages.length} images). Failed: ${failedLabels.join(", ")}`,
          "warning"
        );
      } else {
        state.addNotification(
          `Batch import finished! ${episodeGroups.length} chapters (${allImages.length} total images) loaded.`,
          "success"
        );
      }
      return true;
    },
    [state, scrapeImages]
  );

  const totalCalculatedDuration = useMemo(
    () => state.panels.reduce((sum, p) => sum + (p.duration || 3.0), 0),
    [state.panels]
  );

  return useMemo(
    () => ({
      ...state,
      videoPlayerRef,
      currentPanelIndex,
      setCurrentPanelIndex,
      playbackTime,
      setPlaybackTime,
      storyboardPlaying,
      setStoryboardPlaying,
      toggleStoryboardPlayback,
      resetStoryboardPlayback,
      playStoryboardAudio,
      isProcessing,
      progressStatus,
      isScraping,
      mergingIndices,
      reprocessingPanelId,
      isSavingEdit,
      handleGenerateVideo,
      handleSaveEditedImage,
      handleSaveMultipleCuts,
      handleStitchWithNext,
      handleTriggerReprocess,
      isRendering,
      renderProgress,
      renderEtaSeconds,
      handleRenderFinalVideo,
      addPanelsToStoryboard,
      handleCleanBubblesSelected,
      handleAutoCropSelected,
      totalCalculatedDuration,
      isCleaningBubbles,
      cleanProgress,
      bubbleCroppingImgUrl,
      isBatchCropping,
      batchProgress,
      croppingImgUrl,
      handleCancelBatch,
      scrapeImages,
      scrapeBatchEpisodes,
      isGeneratingStoryboard,
      handleGenerateStoryboardAI,
    }),
    [
      state,
      currentPanelIndex,
      playbackTime,
      storyboardPlaying,
      toggleStoryboardPlayback,
      resetStoryboardPlayback,
      playStoryboardAudio,
      isProcessing,
      progressStatus,
      isScraping,
      mergingIndices,
      reprocessingPanelId,
      isSavingEdit,
      handleGenerateVideo,
      handleSaveEditedImage,
      handleSaveMultipleCuts,
      handleStitchWithNext,
      handleTriggerReprocess,
      isRendering,
      renderProgress,
      renderEtaSeconds,
      handleRenderFinalVideo,
      addPanelsToStoryboard,
      handleCleanBubblesSelected,
      handleAutoCropSelected,
      totalCalculatedDuration,
      isCleaningBubbles,
      cleanProgress,
      bubbleCroppingImgUrl,
      isBatchCropping,
      batchProgress,
      croppingImgUrl,
      handleCancelBatch,
      scrapeImages,
      scrapeBatchEpisodes,
      isGeneratingStoryboard,
      handleGenerateStoryboardAI,
    ]
  );
}

export { useAppLogic as useChapterIngestion };
