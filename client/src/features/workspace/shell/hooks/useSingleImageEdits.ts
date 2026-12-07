import type { LogEntry } from "@/shared/types/logs";
import { normalizeLog } from "@/shared/utils/logNormalizer";
import React, { useState, useCallback, useMemo } from "react";
import { NotificationType } from "@/features/platform/notifications";
import { processWithConcurrency } from "@/shared/utils/batchUtils";
import { getProxiedImageUrl } from "@/shared/utils/imageProxy";
import * as api from "@/shared/api";

interface UseSingleImageEditsProps {
  editingImageIdx: number | null;
  scrapedImages: string[];
  setScrapedImages: React.Dispatch<React.SetStateAction<string[]>>;
  setSelectedScraped: React.Dispatch<React.SetStateAction<string[]>>;
  setConsoleLogs: React.Dispatch<React.SetStateAction<any[]>>;
  addNotification: (message: string, type: NotificationType) => void;
  fetchWithInterceptor: any;
  editCropTop: number;
  editCropBottom: number;
  editCropLeft: number;
  editCropRight: number;
  editAutoTrim: boolean;
  addPanelsToStoryboard: (
    urls: string[],
    currentScrapedList?: string[],
    shouldScroll?: boolean
  ) => void;
  setPanels?: React.Dispatch<React.SetStateAction<any[]>>;
  audioFeedback?: any;
}

export function useSingleImageEdits({
  editingImageIdx,
  scrapedImages,
  setScrapedImages,
  setSelectedScraped,
  setConsoleLogs,
  addNotification,
  fetchWithInterceptor,
  editCropTop,
  editCropBottom,
  editCropLeft,
  editCropRight,
  editAutoTrim,
  addPanelsToStoryboard,
  setPanels,
  audioFeedback,
}: UseSingleImageEditsProps) {
  const [mergingIndices, setMergingIndices] = useState<number[]>([]);
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);

  const handleSaveEditedImage = useCallback(async () => {
    if (editingImageIdx === null) return;

    const originalUrl = scrapedImages[editingImageIdx];
    setIsSavingEdit(true);
    setConsoleLogs((prev) => [
      `[Image Editor] Processing image edits & auto-trim on Frame #${
        editingImageIdx + 1
      }...`,
      `[Image Editor] Crop values → Top: ${editCropTop}% | Bottom: ${editCropBottom}% | Left: ${editCropLeft}% | Right: ${editCropRight}% | AutoTrim: ${editAutoTrim}`,
      ...prev,
    ]);

    try {
      const data = await api.submitImageEdits(fetchWithInterceptor, {
        url: originalUrl,
        cropTop: editCropTop,
        cropBottom: editCropBottom,
        cropLeft: editCropLeft,
        cropRight: editCropRight,
        autoTrim: editAutoTrim,
      });

      const croppedUrl = data.url;
      const proxiedOriginalUrl = getProxiedImageUrl(originalUrl);

      // Replace original image with cropped image in asset list & update panel in Timeline in-place
      setScrapedImages((prev) =>
        prev.map((img) => (img === originalUrl ? croppedUrl : img))
      );
      if (setPanels) {
        setPanels((prevPanels) =>
          prevPanels.map((p) => {
            const matchesUrl =
              p.image_url === originalUrl ||
              p.image_url === proxiedOriginalUrl ||
              p.original_url === originalUrl ||
              p.original_url === proxiedOriginalUrl;
            return matchesUrl ? { ...p, image_url: croppedUrl } : p;
          })
        );
      }

      setConsoleLogs((prev) => [
        `[Image Editor] [SUCCESS] Successfully edited Frame #${
          editingImageIdx + 1
        }!`,
        `[Image Editor]   - Sent (Original): ${originalUrl.substring(
          0,
          60
        )}...`,
        `[Image Editor]   - Revise (Cropped): ${croppedUrl.substring(
          0,
          60
        )}...`,
        ...prev,
      ]);
      console.log(`[Image Editor] Cropped Frame #${editingImageIdx + 1}:`, {
        original: originalUrl,
        cropped: croppedUrl,
      });
      addNotification(
        `Frame #${editingImageIdx + 1} cropped successfully!`,
        "success"
      );
      audioFeedback?.playTick();
    } catch (err: any) {
      setConsoleLogs((prev) => [
        `[Image Editor] [ERROR] Failed to save edits for Frame #${
          editingImageIdx + 1
        }: ${(err as any).message || "Unknown error"}`,
        ...prev,
      ]);
      if (!(err as any).intercepted) {
        addNotification(
          `Failed to save edits for Frame #${
            editingImageIdx + 1
          }. Please try again later.`,
          "error"
        );
      }
    } finally {
      setIsSavingEdit(false);
    }
  }, [
    editingImageIdx,
    scrapedImages,
    setScrapedImages,
    setConsoleLogs,
    editCropTop,
    editCropBottom,
    editCropLeft,
    editCropRight,
    editAutoTrim,
    fetchWithInterceptor,
    setPanels,
    addNotification,
    audioFeedback,
  ]);

  const handleSaveMultipleCuts = useCallback(
    async (
      cuts: Array<{
        cropTop: number;
        cropBottom: number;
        cropLeft: number;
        cropRight: number;
        autoTrim: boolean;
      }>
    ) => {
      if (editingImageIdx === null || cuts.length === 0) return;

      const originalUrl = scrapedImages[editingImageIdx];
      setIsSavingEdit(true);
      setConsoleLogs((prev) => [
        `[Image Editor] Processing Batch Multiple Cut operations (${
          cuts.length
        } cuts) on Frame #${editingImageIdx + 1}...`,
        ...prev,
      ]);

      try {
        const croppedUrls = await processWithConcurrency(
          cuts,
          8,
          async (cut, index) => {
            setConsoleLogs((prev) => [
              `[Image Editor] Starting Crop Cut #${index + 1}/${
                cuts.length
              }...`,
              ...prev,
            ]);
            const data = await api.submitImageEdits(fetchWithInterceptor, {
              url: originalUrl,
              cropTop: cut.cropTop,
              cropBottom: cut.cropBottom,
              cropLeft: cut.cropLeft,
              cropRight: cut.cropRight,
              autoTrim: cut.autoTrim,
            });
            setConsoleLogs((prev) => [
              `[Image Editor] Crop Cut #${index + 1}/${cuts.length} complete.`,
              ...prev,
            ]);
            return data.url;
          }
        );

        // Replace original image with all new cropped cut URLs in asset list & add to Timeline
        setScrapedImages((prev) => {
          const copy: string[] = [];
          prev.forEach((img) => {
            if (img === originalUrl) {
              copy.push(...croppedUrls);
            } else {
              copy.push(img);
            }
          });
          return copy;
        });
        addPanelsToStoryboard(croppedUrls);

        setConsoleLogs((prev) => [
          `[Image Editor] Successfully added ${cuts.length} edited/trimmed frames to Timeline!`,
          ...prev,
        ]);
        console.log(
          `[Image Editor] Generated ${cuts.length} cuts from Frame #${
            editingImageIdx + 1
          } and added to Timeline:`,
          croppedUrls
        );
        addNotification(
          `Generated ${cuts.length} separate cuts added to Timeline!`,
          "success"
        );
        audioFeedback?.playTick();
      } catch (err: any) {
        console.error(
          `[Image Editor] Batch crop failed for Frame #${editingImageIdx + 1}:`,
          err
        );
        if (!(err as any).intercepted) {
          addNotification(
            `Batch crop failed. Please check the edits and try again.`,
            "error"
          );
        }
      } finally {
        setIsSavingEdit(false);
      }
    },
    [
      editingImageIdx,
      scrapedImages,
      setScrapedImages,
      setConsoleLogs,
      fetchWithInterceptor,
      addPanelsToStoryboard,
      addNotification,
      audioFeedback,
    ]
  );

  const handleStitchWithNext = useCallback(
    async (idx: number) => {
      if (idx < 0 || idx >= scrapedImages.length - 1) return;

      setMergingIndices((prev) => [...prev, idx]);
      setConsoleLogs((prev) => [
        `[Stitcher] Merging Frame #${idx + 1} with Frame #${
          idx + 2
        } vertically...`,
        ...prev,
      ]);

      try {
        const img1 = scrapedImages[idx];
        const img2 = scrapedImages[idx + 1];

        const data = await api.mergeImages(fetchWithInterceptor, {
          urls: [img1, img2],
        });
        const stitchedUrl = data.url;

        setScrapedImages((prev) => {
          const copy = [...prev];
          copy.splice(idx, 2, stitchedUrl);
          return copy;
        });

        setSelectedScraped((prev) => {
          const hasImg1 = prev.includes(img1);
          const hasImg2 = prev.includes(img2);
          const filtered = prev.filter((img) => img !== img1 && img !== img2);
          if (hasImg1 || hasImg2) {
            return [...filtered, stitchedUrl];
          }
          return filtered;
        });

        setConsoleLogs((prev) => [
          `[Stitcher] [SUCCESS] Successfully merged Frame #${
            idx + 1
          } and Frame #${idx + 2} vertically into a new seamless frame asset!`,
          ...prev,
        ]);
        console.log(
          `[Stitcher] Merged frames ${idx + 1} & ${idx + 2} -> ${stitchedUrl}`
        );
        addNotification(
          `Frames #${idx + 1} and #${idx + 2} stitched successfully!`,
          "success"
        );
        audioFeedback?.playTick();
        return stitchedUrl;
      } catch (err: any) {
        setConsoleLogs((prev) => [
          `[Stitcher] [ERROR] Merge failed for Frame #${idx + 1} + #${
            idx + 2
          }: ${(err as any).message || "Unknown error"}`,
          ...prev,
        ]);
        if (!(err as any).intercepted) {
          addNotification(
            `Stitching failed. Please try again or refresh the page.`,
            "error"
          );
        }
        return null;
      } finally {
        setMergingIndices((prev) => prev.filter((i) => i !== idx));
      }
    },
    [
      scrapedImages,
      setConsoleLogs,
      fetchWithInterceptor,
      setScrapedImages,
      setSelectedScraped,
      addNotification,
      audioFeedback,
    ]
  );

  return useMemo(
    () => ({
      mergingIndices,
      isSavingEdit,
      handleSaveEditedImage,
      handleSaveMultipleCuts,
      handleStitchWithNext,
    }),
    [
      mergingIndices,
      isSavingEdit,
      handleSaveEditedImage,
      handleSaveMultipleCuts,
      handleStitchWithNext,
    ]
  );
}
