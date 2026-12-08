import React, { useState, useRef, useEffect } from "react";
import {
  Calendar,
  Star,
  ThumbsUp,
  Bookmark,
  BookmarkCheck,
  MoreVertical,
  Download,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Eye,
  Flame,
  ArrowUpRight,
  Sparkles,
  BookOpen,
  Layers,
  MessageSquare,
  Lock,
  Globe,
  Loader2,
} from "lucide-react";

import type { Chapter as BaseChapter } from "../types/ChapterTypes";
import { getProxiedImageUrl, getSourceName } from "@/shared/utils/imageProxy";
import FloatingMenuPortal from "@/shared/ui/common/FloatingMenuPortal";

type ChapterCardChapter = BaseChapter & {
  duration?: string;
  progress?: number;
  isNew?: boolean;
  index?: number;
  language?: string;
  is_locked?: boolean;
  page_count?: number;
  images_count?: number;
  comment_count?: number;
  author?: string;
  genre?: string;
  summary?: string;
};

interface ChapterCardProps {
  chapter: ChapterCardChapter;
  onClick: (chapter: ChapterCardChapter) => void;
  onPreviewClick?: (chapter: ChapterCardChapter) => void;
  onBookmark?: (chapterUrl: string) => void;
  onMarkReadToggle?: (chapterUrl: string) => void;
  isBookmarked?: boolean;
  isRead?: boolean;
  isMultiSelectMode?: boolean;
  isSelected?: boolean;
  isImporting?: boolean;
  onToggleSelect?: (chapterUrl: string) => void;
}

const formatLikesCount = (likesStr?: string): string => {
  if (!likesStr) return "";
  const cleaned = likesStr.replace(/likes?/gi, "").replace(/,/g, "").trim();
  if (!cleaned) return "";
  if (/[0-9.]+[KMB]$/i.test(cleaned)) return cleaned.toUpperCase();
  const num = parseFloat(cleaned);
  if (isNaN(num)) return cleaned;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
};

const formatViewsCount = (views?: number): string => {
  if (views === undefined || views === null || views <= 0) return "";
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1)}M`;
  if (views >= 1_000) return `${(views / 1_000).toFixed(1)}K`;
  return String(views);
};

export const ChapterCard: React.FC<ChapterCardProps> = ({
  chapter,
  onClick,
  onPreviewClick,
  onBookmark,
  onMarkReadToggle,
  isBookmarked = false,
  isRead = false,
  isMultiSelectMode = false,
  isSelected = false,
  isImporting = false,
  onToggleSelect,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isLowResThumb, setIsLowResThumb] = useState(false);

  const getFirstPanel = () => {
    if (chapter.first_panel_image) return chapter.first_panel_image;
    if (chapter.images && chapter.images.length > 0) {
      const first = chapter.images[0];
      return typeof first === "string" ? first : first?.url || "";
    }
    return "";
  };

  const rawCover = chapter.cover_image || getFirstPanel() || "";
  const [imgSrc, setImgSrc] = useState<string>(() =>
    getProxiedImageUrl(rawCover, chapter.url)
  );
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setImageError(false);
    setIsLowResThumb(false);
    const cover = chapter.cover_image || getFirstPanel() || "";
    setImgSrc(getProxiedImageUrl(cover, chapter.url));
  }, [chapter.cover_image, chapter.first_panel_image, chapter.images, chapter.url]);

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onBookmark) onBookmark(chapter.url);
  };

  const handleCardClick = () => {
    if (isMultiSelectMode && onToggleSelect) {
      onToggleSelect(chapter.url);
    } else if (!isImporting) {
      onClick(chapter);
    }
  };

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(chapter.url);
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
      setIsMenuOpen(false);
    }, 1500);
  };

  const handleExportSingleJSON = (e: React.MouseEvent) => {
    e.stopPropagation();
    const jsonContent = JSON.stringify(chapter, null, 2);
    const blob = new Blob([jsonContent], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const safeCh = (chapter.number || "ch").replace(/[^\w\s-]/g, "").replace(/\s+/g, "_");
    link.download = `Chapter_${safeCh}_metadata.json`;
    link.click();
    URL.revokeObjectURL(url);
    setIsMenuOpen(false);
  };

  const handleMenuToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMenuOpen(!isMenuOpen);
  };

  const rawNum = (chapter.number || "").trim();
  const cleanNum =
    rawNum.replace(/^(?:episode|ep|chapter|ch)[\s._-]*/i, "").trim() ||
    (chapter.index !== undefined ? String(chapter.index + 1) : "");

  const rawTitle = (chapter.title || "")
    .replace(/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},\s+\d{4}.*$/i, "")
    .replace(/\blikes?\s*[\d,.]+[KMB]?.*$/i, "")
    .replace(/#\d+\s*$/, "")
    .replace(/^(?:episode|ep|chapter|ch)[\s._-]*\d+\s*[-:\u2013\u2014]?\s*/i, "")
    .replace(/^[-:\u2013\u2014\s]+|[-:\u2013\u2014\s]+$/g, "")
    .trim();

  const titleIsSameAsNum =
    !rawTitle ||
    rawTitle.toLowerCase() === cleanNum.toLowerCase() ||
    rawTitle.toLowerCase() === `chapter ${cleanNum}`.toLowerCase();

  const sourceName = chapter.url ? getSourceName(chapter.url).toUpperCase() : "";
  const formattedLikes = formatLikesCount(chapter.likes);
  const formattedViews = formatViewsCount(chapter.views);
  const panelCount =
    chapter.page_count ||
    chapter.images_count ||
    (chapter.images && chapter.images.length > 0 ? chapter.images.length : undefined);

  const isPopular =
    (chapter.rating && chapter.rating >= 4.0) ||
    (chapter.likes && chapter.likes.toLowerCase().includes("m"));

  const hasEngagementStats = Boolean(
    formattedLikes ||
      formattedViews ||
      chapter.rating !== undefined ||
      (chapter.comment_count && chapter.comment_count > 0) ||
      panelCount
  );

  return (
    <div
      onClick={handleCardClick}
      className={`w-full flex flex-col group relative rounded-2xl overflow-hidden cursor-pointer border transition-all duration-200 ${
        isImporting
          ? "bg-[#1A202C] border-[#3B82F6] shadow-lg shadow-blue-500/15"
          : isSelected
          ? "bg-[#1A202C] border-[#3B82F6]/70 shadow-lg"
          : "bg-[#161616] border-[#2F2F2F] hover:border-[#3B82F6]/50 hover:bg-[#191C22] hover:shadow-xl hover:shadow-black/50"
      }`}
    >
      {/* ── Artwork Cover Window (Crisp Clarity, No Murky Overlay) ── */}
      <div className="relative w-full h-40 overflow-hidden bg-[#0D0D10] ring-1 ring-inset ring-white/5">
        {isMultiSelectMode && (
          <div className="absolute top-2.5 left-2.5 z-30" onClick={(e) => e.stopPropagation()}>
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onToggleSelect?.(chapter.url)}
              className="w-4 h-4 rounded border-neutral-700 text-[#3B82F6] bg-[#121212] cursor-pointer accent-[#3B82F6]"
            />
          </div>
        )}

        {imgSrc && !imageError ? (
          isLowResThumb ? (
            <div className="relative w-full h-full flex items-center justify-center bg-[#0D0D10] overflow-hidden p-2">
              <img
                src={imgSrc}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-xl opacity-35 scale-125 pointer-events-none"
              />
              <img
                src={imgSrc}
                alt={chapter.title || `Chapter ${cleanNum}`}
                decoding="async"
                className="relative z-10 max-h-36 w-auto max-w-full rounded-xl object-contain shadow-xl ring-1 ring-white/15 transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
          ) : (
            <img
              src={imgSrc}
              alt={chapter.title || `Chapter ${cleanNum}`}
              loading="lazy"
              decoding="async"
              onLoad={(e) => {
                const nw = e.currentTarget.naturalWidth;
                if (nw > 0 && nw <= 180) {
                  setIsLowResThumb(true);
                }
              }}
              className="w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04] brightness-[1.03] contrast-[1.04]"
              onError={() => {
                const firstP = getFirstPanel();
                const proxiedFirstP = firstP ? getProxiedImageUrl(firstP, chapter.url) : "";
                if (
                  imgSrc.includes("/api/v1/proxy/image") &&
                  chapter.cover_image &&
                  imgSrc !== chapter.cover_image
                ) {
                  setImgSrc(chapter.cover_image);
                } else if (firstP && imgSrc !== proxiedFirstP && imgSrc !== firstP) {
                  setImgSrc(proxiedFirstP || firstP);
                } else {
                  setImageError(true);
                }
              }}
            />
          )
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#121212]">
            <div className="w-10 h-10 rounded-xl bg-[#181818] border border-[#3B82F6]/25 flex items-center justify-center mb-2">
              <Sparkles className="w-5 h-5 text-[#60A5FA]" />
            </div>
            <span className="text-[10px] font-bold text-neutral-500 font-mono tracking-wider">
              {cleanNum ? `CH. ${cleanNum}` : "NO COVER"}
            </span>
          </div>
        )}

        {/* Thin bottom-edge transition only (preserves crisp face/art clarity) */}
        <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#161616] to-transparent pointer-events-none" />

        {/* Top-left Chapter & Status Badges */}
        <div
          className={`absolute top-2.5 ${
            isMultiSelectMode ? "left-9" : "left-2.5"
          } z-20 flex flex-col items-start gap-1`}
        >
          {cleanNum && (
            <span className="inline-flex items-center gap-1 bg-[#1E1E1E]/95 text-white text-[10px] font-black px-2 py-0.5 rounded-md font-mono border border-[#2F2F2F] shadow-sm">
              <BookOpen size={9} className="text-[#3B82F6]" />
              CH. {cleanNum}
            </span>
          )}
          <div className="flex items-center gap-1">
            {isRead && (
              <span className="inline-flex items-center gap-0.5 bg-[#3B82F6] text-white text-[9px] font-black px-1.5 py-0.5 rounded-md font-mono shadow-sm">
                <CheckCircle2 size={8} /> READ
              </span>
            )}
            {chapter.isNew && !isRead && (
              <span className="bg-[#3B82F6] text-white text-[9px] font-black px-1.5 py-0.5 rounded-md font-mono shadow-sm">
                NEW
              </span>
            )}
            {isPopular && (
              <span className="inline-flex items-center gap-0.5 bg-[#1E1E1E]/95 text-white border border-[#2F2F2F] text-[9px] font-black px-1.5 py-0.5 rounded-md font-mono shadow-sm">
                <Flame size={8} className="text-[#3B82F6]" /> HOT
              </span>
            )}
          </div>
        </div>

        {/* Top-right Controls */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-20">
          <button
            type="button"
            onClick={handleBookmarkClick}
            className={`p-1.5 rounded-lg transition-all border cursor-pointer shadow-sm ${
              isBookmarked
                ? "bg-[#3B82F6] text-white border-[#3B82F6]"
                : "bg-[#1E1E1E]/95 text-white hover:bg-[#2A2A2A] border-[#2F2F2F]"
            }`}
            title={isBookmarked ? "Remove Bookmark" : "Bookmark"}
          >
            {isBookmarked ? (
              <BookmarkCheck size={12} className="fill-current" />
            ) : (
              <Bookmark size={12} className="text-[#3B82F6]" />
            )}
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="p-1.5 rounded-lg bg-[#1E1E1E]/95 text-white hover:bg-[#2A2A2A] border border-[#2F2F2F] transition-all cursor-pointer shadow-sm"
            title="Copy Link"
          >
            {copied ? <Check size={12} className="text-[#3B82F6]" /> : <Copy size={12} className="text-[#3B82F6]" />}
          </button>
        </div>

        {/* Bottom-right Lock / Panel badge (if available) */}
        {(panelCount || chapter.is_locked !== undefined) && (
          <div className="absolute bottom-2 right-2.5 flex items-center gap-1.5 pointer-events-none z-10">
            {panelCount && panelCount > 0 ? (
              <span className="inline-flex items-center gap-1 bg-[#1E1E1E]/95 text-white text-[9px] font-mono px-1.5 py-0.5 rounded-md border border-[#2F2F2F]">
                <Layers size={9} className="text-[#3B82F6]" />
                {panelCount}p
              </span>
            ) : null}
            {chapter.is_locked !== undefined && (
              <span
                className={`inline-flex items-center gap-0.5 text-[9px] font-mono px-1.5 py-0.5 rounded-md ${
                  chapter.is_locked
                    ? "bg-rose-950/85 text-rose-300 border border-rose-500/30"
                    : "bg-[#1E1E1E]/95 text-white border border-[#2F2F2F]"
                }`}
              >
                <Lock size={8} className={chapter.is_locked ? "" : "text-[#3B82F6]"} />
                {chapter.is_locked ? "Locked" : "Free"}
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── Card Body ── */}
      <div className="p-3.5 flex flex-col justify-between gap-2.5 flex-1">
        <div className="space-y-2">
          {/* Title & Options Menu (Clean — no confusing array index #50) */}
          <div className="flex items-start justify-between gap-2">
            <h3
              className="flex-1 min-w-0 text-sm font-bold text-white leading-snug line-clamp-2 tracking-tight"
              title={!titleIsSameAsNum && rawTitle ? `Ch. ${cleanNum} · ${rawTitle}` : `Chapter ${cleanNum}`}
            >
              <span className="text-[#60A5FA]">
                {cleanNum ? `Ch. ${cleanNum}` : "Chapter"}
              </span>
              {!titleIsSameAsNum && rawTitle && (
                <span className="text-neutral-200 font-semibold ml-1.5">
                  {rawTitle}
                </span>
              )}
            </h3>
            <button
              ref={menuButtonRef}
              type="button"
              className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-[#222222] transition-colors cursor-pointer shrink-0"
              onClick={handleMenuToggle}
              aria-label="Chapter options"
            >
              <MoreVertical size={14} />
            </button>
          </div>

          {/* Source & Release Date Row */}
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
            <div className="flex items-center gap-1.5 min-w-0">
              {sourceName && (
                <span className="inline-flex items-center gap-1 text-[9.5px] font-bold tracking-wider text-neutral-200 bg-[#1E1E1E] border border-[#2F2F2F] px-2 py-0.5 rounded-md truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] shrink-0" />
                  {sourceName}
                </span>
              )}
              {chapter.language && (
                <span className="inline-flex items-center gap-0.5 text-neutral-400">
                  <Globe size={10} />
                  {chapter.language.toUpperCase()}
                </span>
              )}
            </div>
            {chapter.date && (
              <span className="inline-flex items-center gap-1 text-neutral-400 shrink-0">
                <Calendar size={10} className="text-[#3B82F6]" />
                {chapter.date}
              </span>
            )}
          </div>

          {/* Engagement Row (Likes, Views, Rating) */}
          {hasEngagementStats && (
            <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-[#262626] text-[11px] font-mono text-neutral-300">
              {chapter.rating !== undefined && (
                <span className="inline-flex items-center gap-1 text-white font-bold">
                  <Star size={11} className="fill-[#3B82F6] text-[#3B82F6]" />
                  {Number(chapter.rating).toFixed(1)}
                </span>
              )}
              {formattedLikes && (
                <span className="inline-flex items-center gap-1">
                  <ThumbsUp size={11} className="text-[#3B82F6]" />
                  {formattedLikes}
                </span>
              )}
              {formattedViews && (
                <span className="inline-flex items-center gap-1">
                  <Eye size={11} className="text-[#3B82F6]" />
                  {formattedViews}
                </span>
              )}
              {chapter.comment_count && chapter.comment_count > 0 && (
                <span className="inline-flex items-center gap-1">
                  <MessageSquare size={11} className="text-[#3B82F6]" />
                  {chapter.comment_count}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Balanced Action Buttons Row (Image 2 Secondary + Image 3 Primary) */}
        <div
          className={`grid gap-2 pt-1 ${
            onPreviewClick ? "grid-cols-2" : "grid-cols-1"
          }`}
        >
          {onPreviewClick && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreviewClick(chapter);
              }}
              className="h-9 px-3 bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <Eye size={12} className="text-[#3B82F6]" />
              <span>Read</span>
            </button>
          )}
          <button
            type="button"
            disabled={isImporting}
            onClick={(e) => {
              e.stopPropagation();
              onClick(chapter);
            }}
            className="h-9 px-3 bg-[#3B82F6] hover:bg-[#2563EB] border border-[#3B82F6] disabled:opacity-60 text-white rounded-xl text-xs font-bold font-mono flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md shadow-blue-500/20"
          >
            {isImporting ? (
              <>
                <Loader2 size={12} className="animate-spin text-white" />
                <span>Extracting…</span>
              </>
            ) : (
              <>
                <span>Import</span>
                <ArrowUpRight size={13} />
              </>
            )}
          </button>
        </div>

        {/* Dropdown rendered in portal so card overflow never clips it */}
        <FloatingMenuPortal
          isOpen={isMenuOpen}
          anchorEl={menuButtonRef.current}
          onClose={() => setIsMenuOpen(false)}
          width={184}
        >
          <button
            type="button"
            onClick={(e) => {
              handleBookmarkClick(e);
              setIsMenuOpen(false);
            }}
            className="w-full px-2.5 py-1.5 text-left text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
          >
            {isBookmarked ? (
              <>
                <BookmarkCheck size={13} className="text-[#3B82F6] fill-[#3B82F6] shrink-0" />
                <span>Remove Bookmark</span>
              </>
            ) : (
              <>
                <Bookmark size={13} className="text-[#60A5FA] shrink-0" />
                <span>Bookmark Chapter</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onMarkReadToggle) onMarkReadToggle(chapter.url);
              setIsMenuOpen(false);
            }}
            className="w-full px-2.5 py-1.5 text-left text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
          >
            {isRead ? (
              <>
                <XCircle size={13} className="text-neutral-400 shrink-0" />
                <span>Mark as Unread</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={13} className="text-[#60A5FA] shrink-0" />
                <span>Mark as Read</span>
              </>
            )}
          </button>
          <div className="h-px bg-white/10 my-1" />
          <button
            type="button"
            onClick={handleCopyLink}
            className="w-full px-2.5 py-1.5 text-left text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check size={13} className="text-[#60A5FA] shrink-0" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy size={13} className="text-neutral-400 shrink-0" />
                <span>Copy Chapter Link</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleExportSingleJSON}
            className="w-full px-2.5 py-1.5 text-left text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Download size={13} className="text-neutral-400 shrink-0" />
            <span>Export Metadata (JSON)</span>
          </button>
        </FloatingMenuPortal>
      </div>
    </div>
  );
};

export const EpisodeCard = ChapterCard;
