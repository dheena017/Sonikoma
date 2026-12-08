import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import type { EpisodeGroupRecord } from "@/features/platform/projects/store/projectStoreTypes";
import type { GeneratedPanel } from "@/shared/types";

/**
 * Unwraps `/api/v1/proxy/image?url=...&referer=...` (including encoded variants)
 * and strips protocol differences so raw DB URLs and proxied UI URLs match reliably.
 */
export function normalizeMatchUrl(rawUrl?: string | null): string {
  if (!rawUrl) return "";
  let current = rawUrl.trim();

  for (let i = 0; i < 3; i++) {
    const match = current.match(/[?&]url=([^&]+)/);
    if (!match?.[1]) break;
    try {
      const decoded = decodeURIComponent(match[1]);
      if (decoded === current) break;
      current = decoded;
    } catch {
      break;
    }
  }

  return current.replace(/^https?:\/\//i, "").trim();
}

export function cleanEpisodeDisplayLabel(label: string): string {
  if (!label) return "Episode";
  const trimmed = label.trim();

  // Compact "(S2) - (Season 2 Finale)" -> "(S2 · Finale)"
  const seasonRepeatMatch = trimmed.match(
    /^(Ep\.?\s*\d+)\s*\((S(\d+))\)\s*[-–:]\s*\(Season\s*\3\s+([^)]+)\)$/i
  );
  if (seasonRepeatMatch) {
    return `${seasonRepeatMatch[1]} (${seasonRepeatMatch[2]} · ${seasonRepeatMatch[4].trim()})`;
  }

  const redundantNumMatch = trimmed.match(
    /^(Ep\.?|Episode|Chapter|Ch\.?)\s*(\d+)\s*[-–:]\s*(?:\(([^)]+)\)\s*)?(?:Ep\.?|Episode|Chapter|Ch\.?)\s*\2(.*)$/i
  );
  if (redundantNumMatch) {
    const num = redundantNumMatch[2];
    const season = redundantNumMatch[3]?.trim();
    const rest = redundantNumMatch[4]?.replace(/^[-–:\s]+/, "").trim();
    const prefix = season ? `Ep. ${num} (${season})` : `Ep. ${num}`;
    return rest ? `${prefix} - ${rest}` : prefix;
  }

  const duplicateMatch = trimmed.match(
    /^(Episode\s*\d+|Chapter\s*\d+|Ep\.\s*\d+)\s*[-:]\s*\1(.*)$/i
  );
  if (duplicateMatch) {
    const main = duplicateMatch[1];
    const rest = duplicateMatch[2]?.replace(/^[-:\s]+/, "").trim();
    return rest ? `${main}: ${rest}` : main;
  }

  const trailingTruncateMatch = trimmed.match(
    /^(Episode\s*\d+|Chapter\s*\d+|Ep\.\s*\d+)\s*[-:]\s*E(?:\.\.\.|\s*)$/i
  );
  if (trailingTruncateMatch) {
    return trailingTruncateMatch[1];
  }

  return trimmed;
}

export function getActiveScrapedImages(explicitList?: string[]): string[] {
  if (explicitList && explicitList.length > 0) return explicitList;
  const storeImgs = useProjectStore.getState().activeProjectData?.scrapedImages;
  if (storeImgs && storeImgs.length > 0) return storeImgs;
  if (typeof window !== "undefined") {
    const winImgs = (window as any).__scrapedImagesList as string[] | undefined;
    if (winImgs && winImgs.length > 0) return winImgs;
  }
  return [];
}

export function getActiveEpisodeGroups(): EpisodeGroupRecord[] {
  const activeData = useProjectStore.getState().activeProjectData;
  const storeGroups =
    activeData?.episodeGroups ??
    activeData?.project?.audio_settings?.episode_groups;
  if (storeGroups && storeGroups.length > 0) return storeGroups;
  if (typeof window !== "undefined") {
    return ((window as any).__scrapeEpisodeGroups as EpisodeGroupRecord[]) || [];
  }
  return [];
}

/**
 * Matches a single image URL to its EpisodeGroupRecord using unwrapped URL equality.
 */
export function findEpisodeGroupForImageUrl(
  imgUrl: string,
  episodeGroups: EpisodeGroupRecord[],
  scrapedImages: string[]
): EpisodeGroupRecord | undefined {
  if (episodeGroups.length === 0 || scrapedImages.length === 0) return undefined;
  const targetNorm = normalizeMatchUrl(imgUrl);
  if (!targetNorm) return undefined;

  const matchedIdx = scrapedImages.findIndex(
    (s) => s === imgUrl || normalizeMatchUrl(s) === targetNorm
  );
  if (matchedIdx === -1) return undefined;

  return episodeGroups.find(
    (g) => matchedIdx >= g.startIndex && matchedIdx < g.startIndex + g.count
  );
}

/**
 * Groups panels into chapter buckets cleanly so StoryboardSidebar and
 * StoryboardChapterGroup always agree on panel counts and never lose panels
 * added with proxied vs unwrapped URLs.
 */
export function groupPanelsByEpisode(
  panels: GeneratedPanel[],
  episodeGroups: EpisodeGroupRecord[]
): Map<number, GeneratedPanel[]> {
  const buckets = new Map<number, GeneratedPanel[]>();
  episodeGroups.forEach((_, idx) => buckets.set(idx, []));
  if (episodeGroups.length === 0 || panels.length === 0) return buckets;

  const scrapedList = getActiveScrapedImages();
  const groupUrlSets = episodeGroups.map((grp) => {
    const slice = scrapedList.slice(grp.startIndex, grp.startIndex + grp.count);
    const set = new Set<string>();
    slice.forEach((u) => {
      if (u) {
        set.add(u);
        set.add(normalizeMatchUrl(u));
      }
    });
    return set;
  });

  const normalizedLabels = episodeGroups.map((g) =>
    cleanEpisodeDisplayLabel(g.episodeLabel).toLowerCase()
  );

  panels.forEach((panel, panelIdx) => {
    let matchedGroupIdx = -1;

    if (panel.episode_label) {
      matchedGroupIdx = episodeGroups.findIndex(
        (g) => g.episodeLabel === panel.episode_label
      );
      if (matchedGroupIdx === -1) {
        const panelClean = cleanEpisodeDisplayLabel(
          panel.episode_label
        ).toLowerCase();
        matchedGroupIdx = normalizedLabels.findIndex((l) => l === panelClean);
      }
    }

    if (matchedGroupIdx === -1 && scrapedList.length > 0) {
      const urlNorm = normalizeMatchUrl(panel.image_url);
      const origNorm = normalizeMatchUrl(panel.original_url);
      matchedGroupIdx = groupUrlSets.findIndex(
        (set) =>
          (panel.image_url && set.has(panel.image_url)) ||
          (urlNorm && set.has(urlNorm)) ||
          (panel.original_url && set.has(panel.original_url)) ||
          (origNorm && set.has(origNorm))
      );
    }

    if (matchedGroupIdx === -1 && scrapedList.length === 0) {
      matchedGroupIdx = episodeGroups.findIndex(
        (g) => panelIdx >= g.startIndex && panelIdx < g.startIndex + g.count
      );
    }

    // Never drop unmatched panels silently when groups exist; assign to first chapter
    if (matchedGroupIdx === -1) {
      matchedGroupIdx = 0;
    }

    buckets.get(matchedGroupIdx)?.push(panel);
  });

  return buckets;
}
