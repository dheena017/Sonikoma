import React, { useState, useEffect, useRef } from "react";
import {
  FolderOpen,
  MoreVertical,
  Clock,
  Play,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Globe,
  Edit2,
  Download,
  Link,
  Layers,
  Sparkles,
} from "lucide-react";
import type { Series } from "@/features/platform/projects/utils/seriesGrouping";
import { timeAgo } from "@/shared/utils/dateUtils";
import { getProxiedImageUrl, getSourceIcon, getSourceName } from "@/shared/utils";
import FloatingMenuPortal from "@/shared/ui/common/FloatingMenuPortal";

interface SeriesCardProps {
  series: Series;
  onOpenSeries: (series: Series) => void;
  onOpenCreativeSuite?: (e: React.MouseEvent, series: Series) => void;
  onRename?: (e: React.MouseEvent, series: Series) => void;
  onExport?: (e: React.MouseEvent, series: Series) => void;
  onOpenDetails?: (e: React.MouseEvent, series: Series) => void;
  onDelete?: (e: React.MouseEvent, seriesId: string) => void;
  onCopyLink?: (e: React.MouseEvent, series: Series) => void;
  isSelected?: boolean;
  onToggleSelect?: (e: React.MouseEvent, seriesId: string) => void;
  showSelection?: boolean;
  openMenuId?: string | null;
  onToggleMenu?: (e: React.MouseEvent, seriesId: string) => void;
  renamingProjectId?: string | null;
  onSaveRename?: (seriesId: string, newName: string) => void;
}

export default function SeriesCard({
  series,
  onOpenSeries,
  onOpenCreativeSuite,
  onRename,
  onExport,
  onOpenDetails,
  onDelete,
  onCopyLink,
  isSelected = false,
  onToggleSelect,
  showSelection = false,
  openMenuId,
  onToggleMenu,
  renamingProjectId,
  onSaveRename,
}: SeriesCardProps) {
  const isRenaming = renamingProjectId === series.id;
  const [titleText, setTitleText] = useState(series.title || "Untitled Series");
  const [imageError, setImageError] = useState(false);
  const [imgSrc, setImgSrc] = useState<string>(() =>
    getProxiedImageUrl(series.cover, series.latestChapter?.url)
  );
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setTitleText(series.title || "Untitled Series");
  }, [series.title]);

  useEffect(() => {
    setImageError(false);
    setImgSrc(getProxiedImageUrl(series.cover, series.latestChapter?.url));
  }, [series.cover, series.latestChapter?.url]);

  const statusColors: Record<string, string> = {
    Completed: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    "In Progress": "bg-amber-500/20 text-amber-300 border-amber-500/30",
    Draft: "bg-neutral-500/20 text-neutral-300 border-neutral-500/30",
    Processing: "bg-[#3B82F6]/20 text-[#60A5FA] border-[#3B82F6]/30",
  };

  // Use the latest chapter's status or default to Draft
  const seriesStatus = series.latestChapter?.status || "Draft";
  const statusColor = statusColors[seriesStatus] || statusColors["Draft"];

  const SourceIcon = getSourceIcon(series.latestChapter?.url || "") || FolderOpen;

  const isProcessing =
    series.latestChapter?.status?.toLowerCase() === "processing";

  return (
    <div
      onClick={() => onOpenSeries(series)}
      className={`group relative flex flex-col bg-[#1E1E1E] border ${
        isSelected
          ? "border-[#3B82F6] shadow-lg shadow-black/50"
          : "border-[#2F2F2F] hover:border-neutral-600"
      } rounded-xl overflow-hidden cursor-pointer shadow-md`}
    >
      {/* ─── Thumbnail / Header Section ────────────────── */}
      <div className="relative h-24 w-full bg-neutral-950 overflow-hidden flex-shrink-0 rounded-t-xl">
        {/* Selection checkbox overlay */}
        {showSelection && (
          <div
            className={`absolute top-2.5 left-2.5 z-20 w-5 h-5 rounded-md border flex items-center justify-center transition-all cursor-pointer shadow-md ${
              isSelected
                ? "bg-neutral-800 border-neutral-600 text-white shadow-sm"
                : "bg-black/40 border-white/30 text-transparent hover:border-white/60 backdrop-blur-sm"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect?.(e, series.id);
            }}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
        )}

        {/* Cover image */}
        {imgSrc && !imageError ? (
          <>
            <img
              src={imgSrc}
              alt={series.title}
              className={`w-full h-full object-cover object-top block ${
                isSelected ? "opacity-90" : ""
              }`}
              loading="lazy"
              onError={() => {
                if (imgSrc.includes("/api/v1/proxy/image") && series.cover) {
                  setImgSrc(series.cover);
                } else {
                  setImageError(true);
                }
              }}
            />
            {/* Clean bottom gradient overlay for badge readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent pointer-events-none" />
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#2A2A2A] via-neutral-900 to-neutral-950 p-4 relative overflow-hidden">
            <div className="w-10 h-10 rounded-2xl bg-neutral-900/80 border border-[#3B82F6]/20 flex items-center justify-center shadow-lg shadow-black/50">
              <Sparkles className="w-5 h-5 text-[#3B82F6]/80" />
            </div>
            <span className="text-[11px] text-neutral-300 font-bold font-mono tracking-wider text-center line-clamp-1">
              {series.title || "COMIC SERIES"}
            </span>
            <span className="text-[9px] text-neutral-500 font-mono">
              {series.chapterCount || 0} Chapters in Workspace
            </span>
          </div>
        )}

        {/* Top badges row */}
        <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
          {/* Status badge */}
          <div
            className={`px-1.5 py-0.5 text-[8.5px] font-black uppercase tracking-wider rounded-full border backdrop-blur-md shadow-md ${statusColor}`}
          >
            {seriesStatus}
          </div>

          {/* 3-dot menu */}
          <div className="relative z-30" onClick={(e) => e.stopPropagation()}>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onToggleMenu?.(e, series.id);
              }}
              aria-label="Series actions & options"
              title="Series actions & options"
              className="w-5 h-5 rounded-full bg-black/70 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-white/20 hover:border-neutral-700 transition-all flex items-center justify-center cursor-pointer active:scale-90 shadow-lg backdrop-blur-md"
            >
              <MoreVertical className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Bottom thumbnail badges */}
        <div className="absolute bottom-1.5 inset-x-1.5 z-10 flex items-center justify-between pointer-events-none">
          <div className="px-1.5 py-0.5 bg-black/80 backdrop-blur-md border border-white/15 rounded text-[8.5px] font-extrabold text-white tracking-wider shadow-lg flex items-center gap-1 font-mono">
            <Layers className="w-2.5 h-2.5 text-[#3B82F6]" />
            <span>
              {series.chapterCount}{" "}
              {series.chapterCount === 1 ? "Chapter" : "Chapters"}
            </span>
          </div>

          <div className="px-1.5 py-0.5 bg-black/80 backdrop-blur-md border border-white/15 rounded text-[8.5px] font-bold text-[#60A5FA] tracking-wider shadow-lg flex items-center gap-1 font-mono">
            <Clock className="w-2.5 h-2.5 text-[#3B82F6]" />
            <span>{timeAgo(series.latestUpdatedAt || "")}</span>
          </div>
        </div>
      </div>

      {/* Dropdown menu rendered in portal so compact card overflow never clips it */}
      <FloatingMenuPortal
        isOpen={openMenuId === series.id}
        anchorEl={menuButtonRef.current}
        onClose={() => {
          if (openMenuId === series.id) {
            onToggleMenu?.({ stopPropagation: () => {} } as React.MouseEvent, series.id);
          }
        }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onOpenSeries(series);
            onToggleMenu?.(e, series.id);
          }}
          className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
          <span>Open Series</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (onOpenDetails) {
              onOpenDetails(e, series);
            } else {
              onOpenSeries(series);
            }
            onToggleMenu?.(e, series.id);
          }}
          className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>Details</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (onRename) {
              onRename(e, series);
            } else {
              onOpenSeries(series);
            }
            onToggleMenu?.(e, series.id);
          }}
          className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Edit2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>Rename</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (onExport) {
              onExport(e, series);
            } else if (series.latestChapter) {
              const nav = (window as any).navigateTo;
              const target = `/scraper?id=${encodeURIComponent(
                series.latestChapter.project_id
              )}&export=true`;
              if (typeof nav === "function") nav(target);
              else {
                window.history.pushState({}, "", target);
                window.dispatchEvent(new Event("popstate"));
              }
            }
            onToggleMenu?.(e, series.id);
          }}
          className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Export</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (onCopyLink) {
              onCopyLink(e, series);
            } else {
              const url = series.slug
                ? `${window.location.origin}/projects/${series.slug}`
                : `${window.location.origin}/projects`;
              navigator.clipboard.writeText(url);
              if (typeof (window as any).alertAsync === "function") {
                (window as any).alertAsync(
                  "Series link copied to clipboard!",
                  "Success",
                  "emerald"
                );
              }
            }
            onToggleMenu?.(e, series.id);
          }}
          className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-neutral-200 hover:bg-white/10 hover:text-white rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Link className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>Copy Link</span>
        </button>
        <div className="h-px bg-white/10 my-1" />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (onDelete) {
              onDelete(e, series.id);
            }
            onToggleMenu?.(e, series.id);
          }}
          className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/15 rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>Delete</span>
        </button>
      </FloatingMenuPortal>

      {/* ─── Card Body ─────────────────────────────────── */}
      <div className="p-2.5 flex flex-col flex-1 gap-1 relative z-10">
        {/* Source label */}
        <div className="flex items-center gap-1">
          <SourceIcon className="h-2.5 w-2.5 text-neutral-500 shrink-0" />
          <span className="text-[9px] text-neutral-500 font-mono tracking-wider uppercase truncate">
            {getSourceName(series.latestChapter?.url || "")}
          </span>
        </div>

        {/* Title */}
        {isRenaming ? (
          <input
            type="text"
            defaultValue={titleText}
            onBlur={(e) => onSaveRename?.(series.id, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter")
                onSaveRename?.(series.id, e.currentTarget.value);
            }}
            autoFocus
            className="text-xs font-bold text-white bg-neutral-800 border border-neutral-700 rounded-md px-2 py-0.5 w-full"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <h3
            className="text-[13px] font-bold text-white leading-snug line-clamp-1"
            title={titleText}
          >
            {titleText}
          </h3>
        )}

        {/* Genre + Author row */}
        <div className="flex items-center gap-1.5 min-w-0 text-[10px]">
          {series.genre && (
            <span className="text-[9.5px] bg-[#3B82F6]/20 text-[#60A5FA] border border-[#3B82F6]/30 px-1.5 py-0.5 rounded font-bold shrink-0">
              {series.genre}
            </span>
          )}
          {series.author && (
            <span className="text-[10px] text-neutral-400 font-medium truncate min-w-0">
              {series.author}
            </span>
          )}
        </div>

        {/* ─── Footer ───────────────────────────────────── */}
        <div className="pt-1.5 mt-auto flex items-center justify-between gap-1.5 border-t border-neutral-800/80">
          {/* Chapters Count */}
          <div
            className="flex items-center gap-1 text-neutral-300 font-mono text-[10px] truncate"
            title={`${series.chapterCount} ${
              series.chapterCount === 1 ? "Chapter" : "Chapters"
            }`}
          >
            <Layers className="h-2.5 w-2.5 text-[#3B82F6] shrink-0" />
            <span className="font-bold text-white whitespace-nowrap">
              {series.chapterCount}{" "}
              {series.chapterCount === 1 ? "chapter" : "chapters"}
            </span>
          </div>

          {/* Compact Open Action Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenSeries(series);
            }}
            className="inline-flex items-center justify-center gap-1 h-6 px-2 rounded-md border border-blue-400/30 bg-[#2563EB] hover:bg-[#1D4ED8] text-[10px] font-bold text-white transition-all cursor-pointer shadow-sm active:scale-95 shrink-0"
          >
            <span>Explore</span>
            <ArrowRight className="w-2.5 h-2.5 text-white" />
          </button>
        </div>
      </div>

      {/* Processing shimmer bar */}
      {isProcessing && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-neutral-800 z-20">
          <div
            className="h-full bg-gradient-to-r from-amber-500 via-blue-500 to-amber-500 animate-shimmer"
            style={{ width: "100%", backgroundSize: "200% 100%" }}
          />
        </div>
      )}
    </div>
  );
}
