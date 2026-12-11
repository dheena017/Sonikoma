import React, { useMemo } from "react";
import {
  Tag,
  Clapperboard,
  Languages,
  Bookmark,
  Sparkles,
  ExternalLink,
  Layers,
  Globe,
} from "lucide-react";
import { FavoritesManager } from "@/features/platform/scraper/chapter-scraper/utils/FavoritesManager";
import { getHumanEditorPath } from "@/shared/utils/workspaceNavigation";
import type { Project } from "@/features/platform/projects/types";
import type { AISeriesProject } from "@/features/intelligence/series/api/aiSeries";
import { timeAgo } from "@/shared/utils/dateUtils";

interface ProjectsStudioSummaryProps {
  projects: Project[];
  aiSeriesList: AISeriesProject[];
  genreFilter: string;
  onSelectGenre: (genre: string) => void;
  onSwitchToAiTab: () => void;
  onNavigate: (path: string) => void;
}

/**
 * Obsidian & Blue bottom insights strip on /projects surfacing real genre tags,
 * 1-click chapter Editor / Translate deep links, and Scraper bookmarks.
 */
export default function ProjectsStudioSummary({
  projects,
  aiSeriesList,
  genreFilter,
  onSelectGenre,
  onSwitchToAiTab,
  onNavigate,
}: ProjectsStudioSummaryProps) {
  const genreBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    projects.forEach((p) => {
      const g = (p.genre || "").trim();
      if (g) counts.set(g, (counts.get(g) || 0) + 1);
    });
    aiSeriesList.forEach((s) => {
      const g = (s.genre || "").trim();
      if (g) counts.set(g, (counts.get(g) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [projects, aiSeriesList]);

  const recentChapters = useMemo(() => {
    return [...projects]
      .sort(
        (a, b) =>
          new Date(b.created_at || 0).getTime() -
          new Date(a.created_at || 0).getTime()
      )
      .slice(0, 3);
  }, [projects]);

  const favorites = useMemo(() => {
    try {
      return FavoritesManager.getFavorites().slice(0, 3);
    } catch {
      return [];
    }
  }, []);

  const getEditorHref = (p: Project, tab?: string) => {
    const base = getHumanEditorPath({
      projectId: p.project_id,
      seriesSlug: p.series_slug || null,
      chapterSlug: p.chapter_slug || null,
      jobId: p.job_id || null,
    });
    if (!tab) return base;
    const sep = base.includes("?") ? "&" : "?";
    return `${base}${sep}tab=${encodeURIComponent(tab)}`;
  };

  return (
    <section className="pt-6 border-t border-[#262626] grid grid-cols-1 lg:grid-cols-3 gap-4 text-left">
      {/* 1. Genres & Studio Breakdown */}
      <div className="rounded-2xl border border-[#2F2F2F] bg-[#161616] p-4 space-y-3 shadow-sm flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#262626] pb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
                <Tag className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Library Genres
              </h3>
            </div>
            <span className="text-[10px] font-mono text-neutral-400">
              Click to filter
            </span>
          </div>

          {genreBreakdown.length === 0 ? (
            <p className="text-xs text-neutral-500 font-mono py-2">
              No genres tagged yet across your projects.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {genreBreakdown.map(([genre, count]) => {
                const isActive =
                  genreFilter.toLowerCase() === genre.toLowerCase();
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => onSelectGenre(isActive ? "All" : genre)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                      isActive
                        ? "bg-[#3B82F6] border-[#60A5FA]/50 text-white"
                        : "bg-[#111111] border-[#262626] text-neutral-300 hover:border-[#3B82F6]/45 hover:text-white"
                    }`}
                  >
                    <span>{genre}</span>
                    <span
                      className={`text-[10px] tabular-nums ${
                        isActive ? "text-white/90" : "text-[#60A5FA]"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-2.5 border-t border-[#262626] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-neutral-400">
            <Sparkles className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>{aiSeriesList.length} AI Series Generated</span>
          </div>
          <button
            type="button"
            onClick={onSwitchToAiTab}
            className="text-[11px] font-mono font-bold text-[#60A5FA] hover:text-white transition-colors cursor-pointer"
          >
            Browse AI
          </button>
        </div>
      </div>

      {/* 2. Quick Chapter Resume (Editor & Translate Links) */}
      <div className="rounded-2xl border border-[#2F2F2F] bg-[#161616] p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-[#262626] pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
              <Clapperboard className="w-3.5 h-3.5" />
            </div>
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Quick Studio Jump
            </h3>
          </div>
          <span className="text-[10px] font-mono text-neutral-400">
            Direct launch
          </span>
        </div>

        {recentChapters.length === 0 ? (
          <div className="rounded-xl bg-[#111111] border border-[#262626] p-3 text-center">
            <p className="text-xs text-neutral-400 font-mono">
              Import or create a chapter to jump directly into the Editor.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {recentChapters.map((p) => (
              <div
                key={p.project_id}
                className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#111111] border border-[#262626] hover:border-[#3B82F6]/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#0A0A0A] border border-[#262626] overflow-hidden shrink-0 flex items-center justify-center">
                    {p.cover_image ? (
                      <img
                        src={p.cover_image}
                        alt={p.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Layers className="w-3.5 h-3.5 text-[#60A5FA]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {p.title}
                    </p>
                    <p className="text-[10px] font-mono text-neutral-400 truncate">
                      {p.panels_count || 0} panels · {timeAgo(p.created_at)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(getEditorHref(p))}
                    title="Open in Storyboard Editor"
                    className="h-7 px-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-[10px] font-mono font-bold transition-colors cursor-pointer"
                  >
                    Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(getEditorHref(p, "translation"))}
                    title="Open Translate Studio"
                    className="h-7 w-7 rounded-lg bg-[#181818] hover:bg-[#3B82F6]/20 border border-[#2F2F2F] hover:border-[#3B82F6]/45 text-[#93C5FD] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Languages className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Saved Scraper Bookmarks & Studio Tools */}
      <div className="rounded-2xl border border-[#2F2F2F] bg-[#161616] p-4 space-y-3 shadow-sm flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#262626] pb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
                <Bookmark className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Saved Bookmarks
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("/scraper")}
              className="text-[10px] font-mono font-bold text-[#60A5FA] hover:text-white cursor-pointer"
            >
              Open Scraper
            </button>
          </div>

          {favorites.length === 0 ? (
            <div className="rounded-xl bg-[#111111] border border-[#262626] p-3 text-center space-y-1.5">
              <Globe className="w-4 h-4 text-[#60A5FA] mx-auto" />
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                Save favorite comic series in the Scraper for 1-click imports here.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {favorites.map((fav) => (
                <button
                  key={fav.url}
                  type="button"
                  onClick={() => {
                    localStorage.setItem("auto_import_url", fav.url || "");
                    onNavigate("/scraper");
                  }}
                  className="w-full flex items-center justify-between gap-2 p-2 rounded-xl bg-[#111111] hover:bg-[#1C1C1C] border border-[#262626] hover:border-[#3B82F6]/45 transition-all cursor-pointer text-left group"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-200 group-hover:text-white truncate">
                      {fav.title}
                    </p>
                    <p className="text-[10px] font-mono text-neutral-500 uppercase truncate">
                      {fav.source || "Bookmark"}
                    </p>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-neutral-500 group-hover:text-[#60A5FA] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2.5 border-t border-[#262626] flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onNavigate("/creative-suite/agent")}
            className="flex-1 h-7 px-2.5 rounded-lg bg-[#111111] hover:bg-[#1C1C1C] border border-[#262626] hover:border-[#3B82F6]/45 text-[10px] font-mono font-bold text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            Auto Agent
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/creative-suite/thumbnails")}
            className="flex-1 h-7 px-2.5 rounded-lg bg-[#111111] hover:bg-[#1C1C1C] border border-[#262626] hover:border-[#3B82F6]/45 text-[10px] font-mono font-bold text-neutral-300 hover:text-white transition-colors cursor-pointer"
          >
            Thumbnails
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/profile?tab=ai-models")}
            className="flex-1 h-7 px-2.5 rounded-lg bg-[#111111] hover:bg-[#1C1C1C] border border-[#262626] hover:border-[#3B82F6]/45 text-[10px] font-mono font-bold text-[#93C5FD] hover:text-white transition-colors cursor-pointer"
          >
            AI Models
          </button>
        </div>
      </div>
    </section>
  );
}
