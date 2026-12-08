import React, { useMemo } from "react";
import {
  BarChart3,
  Clapperboard,
  Languages,
  Crop,
  Sparkles,
  Plus,
  Edit3,
  Volume2,
  Wand2,
  ExternalLink,
  CheckCircle2,
  Layers,
} from "lucide-react";
import type { Project, Series } from "@/features/platform/projects/types";
import { getHumanEditorPath } from "@/shared/utils/workspaceNavigation";
import { timeAgo } from "@/shared/utils/dateUtils";

interface SeriesDetailsInsightsProps {
  series: Series;
  totalPanels: number;
  estimatedRuntimeMinutes: number;
  readyChaptersCount: number;
  draftChaptersCount: number;
  onOpenProject: (project: Project) => void;
  onNavigate: (path: string) => void;
  onNewChapter: () => void;
  onOpenEditModal: () => void;
  onNavigateAudioStudio: () => void;
}

/**
 * Lower Obsidian & Blue breakdown panel on Series Details Page:
 * Surfaces real chapter readiness/pacing metrics, latest chapter 1-click actions,
 * and series-level studio shortcuts.
 */
export default function SeriesDetailsInsights({
  series,
  totalPanels,
  estimatedRuntimeMinutes,
  readyChaptersCount,
  draftChaptersCount,
  onOpenProject,
  onNavigate,
  onNewChapter,
  onOpenEditModal,
  onNavigateAudioStudio,
}: SeriesDetailsInsightsProps) {
  const totalImportedAssets = useMemo(
    () =>
      series.chapters.reduce(
        (sum, ch) => sum + (ch.imported_assets_count || 0),
        0
      ),
    [series.chapters]
  );

  const avgPanelsPerChapter =
    series.chapterCount > 0 ? Math.round(totalPanels / series.chapterCount) : 0;

  const readinessPercent =
    series.chapterCount > 0
      ? Math.round((readyChaptersCount / series.chapterCount) * 100)
      : 0;

  const latest = useMemo(() => {
    if (series.latestChapter) return series.latestChapter;
    if (series.chapters.length === 0) return undefined;
    return [...series.chapters].sort(
      (a, b) =>
        new Date(b.created_at || 0).getTime() -
        new Date(a.created_at || 0).getTime()
    )[0];
  }, [series.latestChapter, series.chapters]);

  const latestIsReady = Boolean(
    latest?.status && latest.status.toLowerCase() !== "draft"
  );

  const hasSafeLatestUrl =
    typeof latest?.url === "string" && /^https?:\/\//i.test(latest.url);

  const getTranslateHref = (chapter: Project) => {
    const base = getHumanEditorPath({
      projectId: chapter.project_id,
      seriesSlug: chapter.series_slug || series.slug || null,
      chapterSlug: chapter.chapter_slug || null,
      jobId: chapter.job_id || null,
    });
    const sep = base.includes("?") ? "&" : "?";
    return `${base}${sep}tab=translation`;
  };

  return (
    <section
      className="pt-6 border-t border-[#262626] grid grid-cols-1 lg:grid-cols-3 gap-4 text-left"
      aria-label="Series production summary"
    >
      {/* 1. Readiness & Pacing Breakdown */}
      <div className="rounded-2xl border border-[#2F2F2F] bg-[#161616] p-4 sm:p-5 space-y-4 shadow-sm flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#262626] pb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
                <BarChart3 className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Readiness & Pacing
              </h3>
            </div>
            <span className="text-[11px] font-mono font-bold text-[#93C5FD]">
              {readinessPercent}% Ready
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-neutral-300 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-[#60A5FA]" />
                {readyChaptersCount} Ready
              </span>
              <span className="text-neutral-400">
                {draftChaptersCount} Draft / Pending
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#121212] border border-[#262626]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#60A5FA] transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(4, readinessPercent))}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="rounded-xl border border-[#262626] bg-[#121212] p-2.5">
              <p className="text-[10px] font-mono uppercase text-neutral-400">
                Total Panels
              </p>
              <p className="mt-0.5 text-sm font-black font-mono text-white">
                {totalPanels.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-[#262626] bg-[#121212] p-2.5">
              <p className="text-[10px] font-mono uppercase text-neutral-400">
                Imported Assets
              </p>
              <p className="mt-0.5 text-sm font-black font-mono text-[#93C5FD]">
                {totalImportedAssets.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-[#262626] bg-[#121212] p-2.5">
              <p className="text-[10px] font-mono uppercase text-neutral-400">
                Avg / Chapter
              </p>
              <p className="mt-0.5 text-sm font-black font-mono text-white">
                {avgPanelsPerChapter} Panels
              </p>
            </div>
            <div className="rounded-xl border border-[#262626] bg-[#121212] p-2.5">
              <p className="text-[10px] font-mono uppercase text-neutral-400">
                Est. Runtime
              </p>
              <p className="mt-0.5 text-sm font-black font-mono text-white">
                ~{estimatedRuntimeMinutes}m
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Latest Chapter Snapshot */}
      <div className="rounded-2xl border border-[#2F2F2F] bg-[#161616] p-4 sm:p-5 space-y-4 shadow-sm flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#262626] pb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
                <Clapperboard className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Latest Chapter
              </h3>
            </div>
            {latest && (
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase border ${
                  latestIsReady
                    ? "bg-[#3B82F6]/15 border-[#3B82F6]/35 text-[#93C5FD]"
                    : "bg-[#1E1E1E] border-[#2F2F2F] text-neutral-400"
                }`}
              >
                {latest.status || "Draft"}
              </span>
            )}
          </div>

          {latest ? (
            <div className="rounded-xl border border-[#262626] bg-[#121212] p-3.5 space-y-2.5">
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">
                  {latest.title}
                </p>
                <p className="mt-1 text-[11px] font-mono text-neutral-400 flex items-center gap-2 flex-wrap">
                  <span>{latest.panels_count || 0} panels</span>
                  <span>·</span>
                  <span className="text-[#93C5FD]">
                    {latest.imported_assets_count || 0} assets
                  </span>
                  {latest.created_at && (
                    <>
                      <span>·</span>
                      <span>{timeAgo(latest.created_at)}</span>
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenProject(latest)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-3 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                  <span>Editor</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(getTranslateHref(latest))}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#3B82F6]/35 bg-[#3B82F6]/10 hover:bg-[#3B82F6]/20 px-3 text-xs font-bold text-[#93C5FD] hover:text-white transition-colors cursor-pointer"
                >
                  <Languages className="w-3.5 h-3.5 text-[#60A5FA]" />
                  <span>Translate</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(
                      `/auto-crop?project_id=${encodeURIComponent(latest.project_id)}`
                    )
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2F2F2F] bg-[#161616] hover:bg-[#1E1E1E] hover:border-[#3B82F6]/40 px-3 text-xs font-semibold text-neutral-200 hover:text-white transition-colors cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5 text-[#60A5FA]" />
                  <span>Auto-Crop</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#2F2F2F] bg-[#121212] p-4 text-center space-y-2.5">
              <p className="text-xs text-neutral-400">
                No chapters imported for this series yet.
              </p>
              <button
                type="button"
                onClick={onNewChapter}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] px-3.5 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Import Chapter</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-neutral-400 border-t border-[#262626] pt-2.5">
          <span className="truncate flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
            <span className="truncate">Slug: {series.slug}</span>
          </span>
          {hasSafeLatestUrl && latest?.url && (
            <a
              href={latest.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#93C5FD] hover:text-white transition-colors shrink-0"
            >
              <span>Source</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* 3. Series Workflows */}
      <div className="rounded-2xl border border-[#2F2F2F] bg-[#161616] p-4 sm:p-5 space-y-3 shadow-sm flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#262626] pb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Series Workflows
              </h3>
            </div>
            <span className="text-[10px] font-mono text-neutral-400">
              Quick Launch
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onNewChapter}
              className="rounded-xl border border-[#262626] bg-[#121212] p-3 text-left hover:bg-[#1E1E1E] hover:border-[#3B82F6]/45 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-white group-hover:text-[#93C5FD]">
                <Plus className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>Next Chapter</span>
              </div>
              <p className="mt-1 text-[10px] text-neutral-400 leading-snug">
                Scrape or upload episode
              </p>
            </button>

            <button
              type="button"
              onClick={onOpenEditModal}
              className="rounded-xl border border-[#262626] bg-[#121212] p-3 text-left hover:bg-[#1E1E1E] hover:border-[#3B82F6]/45 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-white group-hover:text-[#93C5FD]">
                <Edit3 className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>Edit Info</span>
              </div>
              <p className="mt-1 text-[10px] text-neutral-400 leading-snug">
                Cover, genre & synopsis
              </p>
            </button>

            <button
              type="button"
              onClick={onNavigateAudioStudio}
              className="rounded-xl border border-[#262626] bg-[#121212] p-3 text-left hover:bg-[#1E1E1E] hover:border-[#3B82F6]/45 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-white group-hover:text-[#93C5FD]">
                <Volume2 className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>Audio Studio</span>
              </div>
              <p className="mt-1 text-[10px] text-neutral-400 leading-snug">
                Voices, SFX & BGM mix
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("/creative-suite")}
              className="rounded-xl border border-[#262626] bg-[#121212] p-3 text-left hover:bg-[#1E1E1E] hover:border-[#3B82F6]/45 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-white group-hover:text-[#93C5FD]">
                <Wand2 className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>Creative Suite</span>
              </div>
              <p className="mt-1 text-[10px] text-neutral-400 leading-snug">
                Thumbnails & posters
              </p>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
