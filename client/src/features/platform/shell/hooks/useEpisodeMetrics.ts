import { useEffect, useState } from "react";

export function useEpisodeMetrics(
  projectId: string | null,
  currentPath: string
) {
  const [scrapedRating, setScrapedRating] = useState<number | undefined>(() => {
    const value = localStorage.getItem("active_episode_rating");
    return value ? parseFloat(value) : undefined;
  });
  const [scrapedLikes, setScrapedLikes] = useState<string | undefined>(
    () => localStorage.getItem("active_episode_likes") || undefined
  );
  const [scrapedViews, setScrapedViews] = useState<number | undefined>(() => {
    const value = localStorage.getItem("active_episode_views");
    return value ? parseInt(value) : undefined;
  });

  useEffect(() => {
    const rating = localStorage.getItem("active_episode_rating");
    const views = localStorage.getItem("active_episode_views");
    setScrapedRating(rating ? parseFloat(rating) : undefined);
    setScrapedLikes(localStorage.getItem("active_episode_likes") || undefined);
    setScrapedViews(views ? parseInt(views) : undefined);
  }, [projectId, currentPath]);

  return { scrapedRating, scrapedLikes, scrapedViews };
}
