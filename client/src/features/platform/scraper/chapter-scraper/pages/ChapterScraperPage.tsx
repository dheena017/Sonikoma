import React from "react";
import { ChapterScraper } from "../components/ChapterScraper";
import { NotificationType } from "@/features/platform/notifications";

interface ChapterScraperPageProps {
  addNotification: (message: string, type: NotificationType) => void;
  fetchWithInterceptor: typeof fetch;
  navigateTo: (path: string) => void;
  lastEditorPath?: string;
  scrapeImages?: (url: string, projectId: string) => Promise<boolean>;
  scrapeBatchEpisodes?: (
    episodes: any[],
    projectId?: string
  ) => Promise<boolean | void>;
  setSeriesTitle?: (title: string) => void;
  setChapterNumber?: (num: string) => void;
  setChapterTitle?: (title: string) => void;
  setSeriesAuthor?: (author: string) => void;
  setSeriesCoverImage?: (cover: string) => void;
}

export const ChapterScraperPage: React.FC<ChapterScraperPageProps> = ({
  addNotification,
  fetchWithInterceptor,
  navigateTo,
  scrapeImages,
  setSeriesTitle,
  setChapterNumber,
  setChapterTitle,
  setSeriesAuthor,
  setSeriesCoverImage,
}) => {
  React.useEffect(() => {
    const path = window.location.pathname;
    if (
      path.startsWith("/scraper/") &&
      !path.startsWith("/scraper/editor")
    ) {
      window.history.replaceState(null, "", "/chapter-scraper");
    }
    try {
      localStorage.removeItem("chapter_scraper_url");
      localStorage.removeItem("episode_scraper_url");
    } catch {}
  }, []);

  const seriesNameParam = React.useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const searchUrl =
      params.get("url") || params.get("target") || params.get("series");
    if (searchUrl) {
      return searchUrl;
    }
    return undefined;
  }, []);

  return (
    <div className="w-full flex-1 flex flex-col text-[#E5E5E5] animate-fade-in text-left">
      {/* ── MAIN COVER WRAPPER CARD ── */}
      <div className="flex-1 rounded-[24px] sm:rounded-[28px] border border-[#2F2F2F] bg-gradient-to-b from-[#181818] via-[#141414] to-[#0E0E0E] p-5 sm:p-7 lg:p-8 shadow-2xl space-y-6 relative overflow-hidden text-left">
        <ChapterScraper
          addNotification={addNotification}
          fetchWithInterceptor={fetchWithInterceptor}
          isStandalone={true}
          initialSeriesName={seriesNameParam}
          scrapeImages={scrapeImages}
          onChapterSelect={async (chapter) => {
            const temporaryProjectId = `temp_${Date.now()}_${Math.random()
              .toString(36)
              .substring(2, 10)}`;

            if (chapter.rating !== undefined && chapter.rating !== null) {
              localStorage.setItem(
                "active_chapter_rating",
                String(chapter.rating)
              );
            } else {
              localStorage.removeItem("active_chapter_rating");
            }
            if (chapter.likes !== undefined && chapter.likes !== null) {
              localStorage.setItem(
                "active_chapter_likes",
                String(chapter.likes)
              );
            } else {
              localStorage.removeItem("active_chapter_likes");
            }
            if (chapter.views !== undefined && chapter.views !== null) {
              localStorage.setItem(
                "active_chapter_views",
                String(chapter.views)
              );
            } else {
              localStorage.removeItem("active_chapter_views");
            }

            if (setChapterTitle && chapter.title) {
              setChapterTitle(chapter.title);
            }
            if (setChapterNumber && chapter.number) {
              setChapterNumber(chapter.number);
            }

            const targetPath = `/scraper/editor?id=${temporaryProjectId}`;

            if (typeof scrapeImages === "function") {
              const ok = await scrapeImages(chapter.url, temporaryProjectId);
              if (ok) {
                localStorage.removeItem("auto_import_url");
                navigateTo(targetPath);
              }
            } else {
              localStorage.setItem("auto_import_url", chapter.url);
              navigateTo(targetPath);
            }
          }}
          onMultipleChaptersSelect={(chapters) => {
            const validChapters = (chapters || []).filter((c) => c?.url);
            if (validChapters.length === 0) return;

            const temporaryProjectId = `temp_${Date.now()}_${Math.random()
              .toString(36)
              .substring(2, 10)}`;

            localStorage.removeItem("active_chapter_rating");
            localStorage.removeItem("active_chapter_likes");
            localStorage.removeItem("active_chapter_views");
            localStorage.removeItem("auto_import_url");
            localStorage.setItem(
              "auto_import_batch",
              JSON.stringify(validChapters)
            );
            (window as any).__scrapeEpisodeGroups = [];

            const first = validChapters[0];
            if (setChapterTitle) {
              setChapterTitle(
                validChapters.length > 1
                  ? `${validChapters.length} Chapters`
                  : first.title || ""
              );
            }
            if (setChapterNumber) {
              setChapterNumber(
                validChapters.length > 1
                  ? `${validChapters.length}ch`
                  : first.number || ""
              );
            }
            if (setSeriesAuthor && first.author) {
              setSeriesAuthor(first.author);
            }
            if (setSeriesCoverImage && first.cover_image) {
              setSeriesCoverImage(first.cover_image);
            }

            navigateTo(`/scraper/editor?id=${temporaryProjectId}`);
          }}
        />
      </div>
    </div>
  );
};

export const EpisodeScraperPage = ChapterScraperPage;
