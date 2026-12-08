import * as api from "@/shared/api";

export interface SliceComicImageOptions {
  smartSlice?: boolean;
  autoSplitTallStrips?: boolean;
  cropSensitivity?: number;
  cropBackgroundMode?: string;
  cropPaddingPx?: number;
  cropMinHeightPx?: number;
  overlapMergeThreshold?: number;
  aspectRatioLock?: string;
  signal?: AbortSignal;
}

/**
 * Applies Smart Slice (border/gutter whitespace trim) and Auto Split
 * (tall webtoon strip segmentation) to a single comic image URL/data-URL,
 * falling back gracefully to `[url]` if detection finds nothing or fails.
 */
export async function sliceComicImageUrl(
  fetchWithInterceptor: any,
  url: string,
  options: SliceComicImageOptions = {}
): Promise<string[]> {
  const {
    smartSlice = true,
    autoSplitTallStrips = true,
    cropSensitivity = 50,
    cropBackgroundMode = "auto",
    cropPaddingPx = 5,
    cropMinHeightPx = 150,
    overlapMergeThreshold = 0.25,
    aspectRatioLock = "free",
    signal,
  } = options;

  if (!url || (!smartSlice && !autoSplitTallStrips)) {
    return [url];
  }

  try {
    const typeInfo = await api.detectPanelCropType(
      fetchWithInterceptor,
      { url },
      signal ? { signal } : undefined
    );

    const cropType = String(typeInfo?.crop_type || "");
    const isTallStrip =
      cropType === "long_panels" ||
      cropType === "ultra_long_panels" ||
      (typeInfo?.aspect_ratio != null && typeInfo.aspect_ratio >= 2.0);

    if (isTallStrip) {
      const detectRes = await api.detectLongPanels(
        fetchWithInterceptor,
        {
          url,
          sensitivity: cropSensitivity,
          background_mode: cropBackgroundMode || "auto",
          min_panel_height: cropMinHeightPx || 150,
          overlap_merge_threshold: overlapMergeThreshold,
          auto_split: autoSplitTallStrips,
          bleed_padding_px: cropPaddingPx || 5,
        },
        signal ? { signal } : undefined
      );

      const detectedPanels = Array.isArray(detectRes?.panels)
        ? detectRes.panels
        : [];
      if (detectedPanels.length > 0) {
        const sortedPanels = [...detectedPanels].sort((a: any, b: any) => {
          const dy = (a.y ?? 0) - (b.y ?? 0);
          return dy !== 0 ? dy : (a.x ?? 0) - (b.x ?? 0);
        });
        const sliceRes = await api.cropLongPanels(
          fetchWithInterceptor,
          {
            url,
            panels: sortedPanels,
            bleed_guard_px: cropPaddingPx || 5,
            background_mode: cropBackgroundMode || "auto",
            output_format: "webp",
            quality: 90,
          },
          signal ? { signal } : undefined
        );
        if (
          sliceRes?.success &&
          Array.isArray(sliceRes.slices) &&
          sliceRes.slices.length > 0
        ) {
          return sliceRes.slices
            .sort((a: any, b: any) => a.index - b.index)
            .map((s: any) => s.url)
            .filter(Boolean);
        }
      }
      return [url];
    }

    if (!smartSlice) {
      return [url];
    }

    const smallRes = await api.cropSmallPanels(
      fetchWithInterceptor,
      {
        url,
        crop_top: 0,
        crop_bottom: 0,
        crop_left: 0,
        crop_right: 0,
        unit: "pixels",
        aspect_ratio:
          aspectRatioLock && aspectRatioLock !== "free"
            ? (aspectRatioLock as any)
            : "free",
        auto_trim: true,
        padding_px: cropPaddingPx,
        output_format: "webp",
        quality: 90,
      },
      signal ? { signal } : undefined
    );

    if (smallRes?.success && smallRes.url) {
      return [smallRes.url];
    }
  } catch (err) {
    console.warn("[sliceComicImageUrl] Graceful fallback to raw image:", err);
  }

  return [url];
}
