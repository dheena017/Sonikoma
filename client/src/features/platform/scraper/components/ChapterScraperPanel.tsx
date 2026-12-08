import React from "react";
import {
  Sparkles,
  SlidersHorizontal,
  RotateCcw,
  Scissors,
  Layers,
  ChevronDown,
} from "lucide-react";
import { NotificationType } from "@/features/platform/notifications";
import { ScraperInputToolbar } from "./panel/ScraperInputToolbar";
import { LocalImageUploadZone } from "./panel/LocalImageUploadZone";
import { ChapterScraper } from "@/features/platform/scraper/chapter-scraper/components/ChapterScraper";
import type { Chapter } from "@/features/platform/scraper/chapter-scraper/types/ChapterTypes";
import type { SeparateUrlResult } from "@/features/platform/scraper/api/scraper";
import { validateChapterUrl } from "@/shared/utils";

export interface UrlInputPanelProps {
  targetUrl: string;
  setTargetUrl: (url: string) => void;
  selectedSource: string;
  setSelectedSource: (source: string) => void;
  selectedModel: string;
  setSelectedModel: (model: string) => void;
  isProcessing: boolean;
  isScraping?: boolean;
  handleGenerateVideo: () => void;
  handleScrape?: () => void;
  addNotification: (message: string, type: NotificationType) => void;
  narrationStyle?: string;
  setNarrationStyle?: (style: string) => void;
  seriesTitle?: string;
  setSeriesTitle?: (title: string) => void;
  chapterNumber?: string;
  setChapterNumber?: (num: string) => void;
  chapterTitle?: string;
  setChapterTitle?: (title: string) => void;
  scrapedGenre?: string;
  setScrapedGenre?: (genre: string) => void;
  seriesAuthor?: string;
  setSeriesAuthor?: (author: string) => void;
  seriesCoverImage?: string;
  setSeriesCoverImage?: (coverImage: string) => void;
  seriesSynopsis?: string;
  setSeriesSynopsis?: (synopsis: string) => void;
  smartSlice?: boolean;
  setSmartSlice?: (v: boolean) => void;
  resetWorkspace?: () => void;
  handleSaveMeta?: () => void;
  cropSensitivity?: number;
  setCropSensitivity?: (v: number) => void;
  autoSplitTallStrips?: boolean;
  setAutoSplitTallStrips?: (v: boolean) => void;
  actionSlot?: React.ReactNode;
  onOpenChapterScraper?: (url: string) => void;
  onOpenEpisodeScraper?: (url: string) => void;
  onSelectChapter?: (chapter: Chapter) => void | Promise<void>;
  onSelectMultipleChapters?: (chapters: Chapter[]) => void | Promise<void>;
  onSeriesBrowserUrlChange?: (seriesUrl: string | null) => void;
  scrapeImages?: (url: string, projectId: string) => Promise<boolean>;
  fetchWithInterceptor?: typeof fetch;
  onUploadImages?: (files: FileList | File[]) => void;
  recentProjects?: any[];
}

const UrlInputPanel = React.memo((props: UrlInputPanelProps) => {
  const {
    targetUrl,
    setTargetUrl,
    isProcessing,
    isScraping = false,
    handleScrape,
    addNotification,
    narrationStyle = "long",
    setNarrationStyle,
    seriesTitle = "",
    setSeriesTitle,
    chapterNumber = "",
    setChapterNumber,
    setChapterTitle,
    scrapedGenre = "",
    setScrapedGenre,
    smartSlice = true,
    setSmartSlice,
    resetWorkspace,
    autoSplitTallStrips = true,
    setAutoSplitTallStrips,
    actionSlot,
    onSelectChapter,
    onSelectMultipleChapters,
    onSeriesBrowserUrlChange,
    scrapeImages,
    fetchWithInterceptor,
    onUploadImages,
  } = props;

  const [selectedFiles, setSelectedFiles] = React.useState<File[]>([]);
  const [separatedData, setSeparatedData] =
    React.useState<SeparateUrlResult | null>(null);
  const [manualInlineSeriesUrl, setManualInlineSeriesUrl] = React.useState<
    string | null
  >(null);
  const [showParameters, setShowParameters] = React.useState<boolean>(false);

  React.useEffect(() => {
    setManualInlineSeriesUrl(null);
  }, [targetUrl]);

  const isCatalogUrl = React.useMemo(() => {
    const trimmed = targetUrl.trim();
    if (!trimmed) return false;
    const validation = validateChapterUrl(trimmed);
    return Boolean(
      validation.isList ||
        (trimmed.includes("/list?") && trimmed.includes("title_no=")) ||
        (separatedData?.success &&
          separatedData.is_chapter_url === false &&
          Boolean(separatedData.series_url))
    );
  }, [targetUrl, separatedData]);

  const activeInlineSeriesUrl = React.useMemo(() => {
    if (isCatalogUrl) {
      return (separatedData?.series_url || targetUrl).trim() || null;
    }
    return manualInlineSeriesUrl;
  }, [isCatalogUrl, separatedData, targetUrl, manualInlineSeriesUrl]);

  React.useEffect(() => {
    onSeriesBrowserUrlChange?.(activeInlineSeriesUrl);
  }, [activeInlineSeriesUrl, onSeriesBrowserUrlChange]);

  const hasCustomInput = Boolean(
    targetUrl.trim() ||
      seriesTitle.trim() ||
      chapterNumber.trim() ||
      scrapedGenre.trim() ||
      selectedFiles.length > 0
  );

  const handleResetAll = () => {
    setTargetUrl("");
    setSeparatedData(null);
    setManualInlineSeriesUrl(null);
    setSelectedFiles([]);
    setSeriesTitle?.("");
    setChapterNumber?.("");
    setChapterTitle?.("");
    setScrapedGenre?.("");
    resetWorkspace?.();
  };

  const defaultFetch =
    fetchWithInterceptor || (window.fetch.bind(window) as typeof fetch);

  return (
    <div
      id="dynamic_input_box"
      className="relative z-20 rounded-2xl border border-[#2F2F2F] bg-[#141414] p-4 sm:p-5 lg:p-6 shadow-lg space-y-4 min-w-0 w-full overflow-visible"
    >
      {/* 1. Single Unified Scraper Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#262626] pb-4">
        <div className="space-y-1 min-w-0">
          <span className="w-fit inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E1E1E] border border-[#2F2F2F] text-neutral-200 text-[10px] font-black tracking-[0.16em] uppercase font-mono">
            <Sparkles className="h-3 w-3 shrink-0 text-[#3B82F6]" />
            Project Constructor
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-tight">
            Initialize New Video Pipeline
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 font-medium">
            Import panels from any Manhwa, Manga, or Webtoon URL, or drop local chapter images directly.
          </p>
        </div>

        {/* Right Header Controls: Parameters + Reset (Image 2 Secondary Style) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowParameters((prev) => !prev)}
            aria-expanded={showParameters}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-all cursor-pointer select-none ${
              showParameters
                ? "border-neutral-500 bg-[#2A2A2A] text-white"
                : "border-[#2F2F2F] bg-[#1E1E1E] text-white hover:bg-[#2A2A2A] hover:border-neutral-600"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Parameters</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 ${
                showParameters ? "rotate-180 text-white" : ""
              }`}
            />
          </button>

          {hasCustomInput && (
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#2F2F2F] bg-[#1E1E1E] hover:bg-[#2A2A2A] hover:border-neutral-600 px-3.5 text-xs font-bold text-white transition-colors cursor-pointer"
              title="Reset pipeline inputs"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable 5-Field Project & Slicing Parameters Panel */}
      {showParameters && (
        <div className="rounded-2xl border border-[#262626] bg-[#121212] p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[1.6fr_0.8fr_1.2fr_1.6fr_1.5fr] gap-3 animate-fade-in">
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-400">
              Series Title
            </label>
            <input
              type="text"
              value={seriesTitle}
              onChange={(e) => setSeriesTitle?.(e.target.value)}
              placeholder="Auto-detected from URL"
              className="h-9 w-full rounded-xl border border-[#262626] bg-[#161616] px-3 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-400">
              Chapter #
            </label>
            <input
              type="text"
              value={chapterNumber}
              onChange={(e) => setChapterNumber?.(e.target.value)}
              placeholder="e.g. 1"
              className="h-9 w-full rounded-xl border border-[#262626] bg-[#161616] px-3 text-xs font-mono text-white placeholder:text-neutral-500 outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-400">
              Genre
            </label>
            <input
              type="text"
              value={scrapedGenre}
              onChange={(e) => setScrapedGenre?.(e.target.value)}
              placeholder="e.g. Romance"
              className="h-9 w-full rounded-xl border border-[#262626] bg-[#161616] px-3 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-400">
              Narration Style
            </label>
            <div className="grid grid-cols-3 h-9 rounded-xl border border-[#262626] bg-[#161616] p-0.5 text-[11px]">
              {[
                { id: "short", label: "Crisp" },
                { id: "balanced", label: "Balanced" },
                { id: "long", label: "Detailed" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setNarrationStyle?.(opt.id)}
                  className={`rounded-lg font-semibold transition-colors cursor-pointer ${
                    narrationStyle === opt.id
                      ? "bg-[#3B82F6] text-white"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-2 xl:col-span-1">
            <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-400">
              Panel Slicing
            </label>
            <div className="grid grid-cols-2 gap-2 h-9">
              <button
                type="button"
                onClick={() => setSmartSlice?.(!smartSlice)}
                aria-pressed={smartSlice}
                title="Trim white/solid vertical margins and gutters between webtoon frames"
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                  smartSlice
                    ? "border-[#3B82F6] bg-[#3B82F6] hover:bg-[#2563EB] text-white"
                    : "border-[#2F2F2F] bg-[#1E1E1E] text-neutral-300 hover:text-white hover:bg-[#2A2A2A]"
                }`}
              >
                <Scissors
                  className={`w-3 h-3 ${
                    smartSlice ? "text-white" : "text-[#3B82F6]"
                  }`}
                />
                <span>Smart Slice</span>
              </button>
              <button
                type="button"
                onClick={() => setAutoSplitTallStrips?.(!autoSplitTallStrips)}
                aria-pressed={autoSplitTallStrips}
                title="Automatically detect and split tall webtoon strips into individual panels"
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                  autoSplitTallStrips
                    ? "border-[#3B82F6] bg-[#3B82F6] hover:bg-[#2563EB] text-white"
                    : "border-[#2F2F2F] bg-[#1E1E1E] text-neutral-300 hover:text-white hover:bg-[#2A2A2A]"
                }`}
              >
                <Layers
                  className={`w-3 h-3 ${
                    autoSplitTallStrips ? "text-white" : "text-[#3B82F6]"
                  }`}
                />
                <span>Auto Split</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Balanced Asymmetric Studio Grid: Generous URL Input (Left) + Compact Upload Card (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_280px] gap-4 items-stretch">
        <ScraperInputToolbar
          targetUrl={targetUrl}
          setTargetUrl={setTargetUrl}
          isScraping={isScraping}
          isProcessing={isProcessing}
          handleScrape={handleScrape}
          actionSlot={actionSlot}
          setSeriesTitle={setSeriesTitle}
          setScrapedGenre={setScrapedGenre}
          setChapterNumber={setChapterNumber}
          setChapterTitle={setChapterTitle}
          fetchWithInterceptor={defaultFetch}
          recentProjects={props.recentProjects}
          onSeparatedDataChange={setSeparatedData}
          resetWorkspace={resetWorkspace}
          showInlineSeries={Boolean(manualInlineSeriesUrl)}
          onToggleInlineSeries={(seriesUrl) =>
            setManualInlineSeriesUrl((prev) => (prev ? null : seriesUrl))
          }
        />

        <LocalImageUploadZone
          variant="cardOnly"
          selectedFiles={selectedFiles}
          setSelectedFiles={setSelectedFiles}
          onUploadImages={onUploadImages}
          addNotification={addNotification}
        />
      </div>

      {/* 3. Full-Width Ordered Pages Queue Tray (Shown cleanly when local images are selected) */}
      <LocalImageUploadZone
        variant="queueOnly"
        selectedFiles={selectedFiles}
        setSelectedFiles={setSelectedFiles}
        onUploadImages={onUploadImages}
        addNotification={addNotification}
      />

      {/* Fallback inline render if parent did not opt into top-level placement */}
      {!onSeriesBrowserUrlChange && activeInlineSeriesUrl && (
        <div className="pt-4 border-t border-[#262626]">
          <ChapterScraper
            key={activeInlineSeriesUrl}
            isStandalone={false}
            initialSeriesName={activeInlineSeriesUrl}
            addNotification={addNotification}
            fetchWithInterceptor={defaultFetch}
            scrapeImages={scrapeImages}
            onChapterSelect={onSelectChapter}
            onMultipleChaptersSelect={onSelectMultipleChapters}
          />
        </div>
      )}
    </div>
  );
});

export { UrlInputPanel as ChapterScraperPanel };
export default UrlInputPanel;
