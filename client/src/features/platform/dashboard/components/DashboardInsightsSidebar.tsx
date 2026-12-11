import React, { useMemo } from "react";
import {
  CheckCircle2,
  Circle,
  Bookmark,
  Cpu,
  ArrowRight,
  ExternalLink,
  Activity,
} from "lucide-react";
import { useAIModelStore } from "@/features/intelligence/core/hooks/useAIModelStore";
import { FavoritesManager } from "@/features/platform/scraper/chapter-scraper/utils/FavoritesManager";
import type { OnboardingTask } from "../types";
import { navigateToDashboardPath } from "../utils/dashboardHelpers";

interface DashboardInsightsSidebarProps {
  projectsCount: number;
  completedCount: number;
  processingCount: number;
  aiSeriesCount: number;
  totalPanels: number;
  onboardingTasks: OnboardingTask[];
  onNewSeries: () => void;
}

/**
 * Right-hand Dashboard telemetry column surfacing real studio status breakdown,
 * milestone checklist, saved comic bookmarks, and configured AI Engine state.
 */
export default function DashboardInsightsSidebar({
  projectsCount,
  completedCount,
  processingCount,
  aiSeriesCount,
  onboardingTasks,
  onNewSeries,
}: DashboardInsightsSidebarProps) {
  const { selectedModel, selectionMode, configuredProviders } = useAIModelStore();

  const favorites = useMemo(() => {
    try {
      return FavoritesManager.getFavorites().slice(0, 4);
    } catch {
      return [];
    }
  }, []);

  const doneMilestones = onboardingTasks.filter((t) => t.completed).length;
  const milestonePct =
    onboardingTasks.length > 0
      ? Math.round((doneMilestones / onboardingTasks.length) * 100)
      : 0;

  const totalItems = Math.max(1, projectsCount + aiSeriesCount);
  const completedBarPct = Math.round((completedCount / totalItems) * 100);
  const inProgressCount = Math.max(0, projectsCount - completedCount);
  const inProgressBarPct = Math.round((inProgressCount / totalItems) * 100);
  const aiBarPct = Math.round((aiSeriesCount / totalItems) * 100);

  const handleTaskAction = (taskId: number) => {
    if (taskId === 1) {
      onNewSeries();
    } else if (taskId === 2) {
      navigateToDashboardPath("/scraper");
    } else {
      navigateToDashboardPath("/scraper/editor");
    }
  };

  return (
    <aside className="min-w-0 space-y-4 text-left">
      {/* 1. Studio Breakdown & Milestones */}
      <div className="rounded-2xl border border-[#2F2F2F] bg-[#161616] p-4 space-y-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-[#262626] pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
              <Activity className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Studio Progress
              </h3>
              <p className="text-[10px] text-neutral-400 font-mono">
                {doneMilestones}/{onboardingTasks.length} milestones complete
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/35 text-[10px] font-mono font-bold text-[#93C5FD] tabular-nums">
            {milestonePct}%
          </span>
        </div>

        {/* Portfolio Distribution */}
        <div className="space-y-2 text-[11px] font-mono">
          <div className="flex items-center justify-between text-neutral-400">
            <span>Workspace Mix</span>
            <span className="text-neutral-300 tabular-nums">
              {projectsCount} Std · {aiSeriesCount} AI
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#0A0A0A] border border-[#262626] overflow-hidden flex">
            {completedBarPct > 0 && (
              <div
                className="h-full bg-[#3B82F6]"
                style={{ width: `${completedBarPct}%` }}
                title={`Completed: ${completedCount}`}
              />
            )}
            {inProgressBarPct > 0 && (
              <div
                className="h-full bg-[#60A5FA]/50"
                style={{ width: `${inProgressBarPct}%` }}
                title={`In Progress / Pending: ${inProgressCount}`}
              />
            )}
            {aiBarPct > 0 && (
              <div
                className="h-full bg-[#93C5FD]/30"
                style={{ width: `${aiBarPct}%` }}
                title={`AI Series: ${aiSeriesCount}`}
              />
            )}
          </div>
          <div className="flex items-center justify-between text-[10px] text-neutral-500">
            <span>{completedCount} Ready</span>
            <span>{processingCount} Processing</span>
            <span>{aiSeriesCount} AI Series</span>
          </div>
        </div>

        {/* Interactive Milestones */}
        <div className="space-y-1.5 pt-1 border-t border-[#262626]">
          {onboardingTasks.map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => handleTaskAction(task.id)}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#111111] hover:bg-[#1C1C1C] border border-[#262626] hover:border-[#3B82F6]/40 transition-all cursor-pointer text-left group"
            >
              <div className="flex items-center gap-2 min-w-0">
                {task.completed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-neutral-600 group-hover:text-[#60A5FA] shrink-0" />
                )}
                <span
                  className={`text-xs truncate ${
                    task.completed
                      ? "text-neutral-300 font-medium"
                      : "text-neutral-400 group-hover:text-white"
                  }`}
                >
                  {task.text}
                </span>
              </div>
              <ArrowRight className="w-3 h-3 text-neutral-600 group-hover:text-[#60A5FA] shrink-0 transition-colors" />
            </button>
          ))}
        </div>
      </div>

      {/* 2. Saved Comic Bookmarks */}
      <div className="rounded-2xl border border-[#2F2F2F] bg-[#161616] p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-[#262626] pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
              <Bookmark className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Saved Bookmarks
              </h3>
              <p className="text-[10px] text-neutral-400 font-mono">
                Scraper watch list
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigateToDashboardPath("/scraper")}
            className="text-[10px] font-mono font-bold text-[#60A5FA] hover:text-white transition-colors cursor-pointer"
          >
            Open Scraper
          </button>
        </div>

        {favorites.length === 0 ? (
          <div className="rounded-xl bg-[#101010] border border-[#262626] p-3 text-center space-y-2">
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Bookmark favorite manga or webtoon URLs inside Scraper for 1-click import here.
            </p>
            <button
              type="button"
              onClick={() => navigateToDashboardPath("/scraper")}
              className="px-3 h-7 rounded-lg bg-[#181818] hover:bg-[#3B82F6] border border-[#3B82F6]/40 text-[11px] font-mono font-bold text-[#93C5FD] hover:text-white transition-colors cursor-pointer"
            >
              Browse Sources
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            {favorites.map((fav) => (
              <button
                key={fav.url}
                type="button"
                onClick={() => {
                  localStorage.setItem("auto_import_url", fav.url || "");
                  navigateToDashboardPath("/scraper");
                }}
                className="w-full flex items-center justify-between gap-2.5 p-2 rounded-xl bg-[#111111] hover:bg-[#1C1C1C] border border-[#262626] hover:border-[#3B82F6]/45 transition-all cursor-pointer text-left group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#0A0A0A] border border-[#262626] overflow-hidden shrink-0 flex items-center justify-center">
                    {fav.coverImage ? (
                      <img
                        src={fav.coverImage}
                        alt={fav.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5 text-[#60A5FA]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-200 group-hover:text-white truncate">
                      {fav.title}
                    </p>
                    <p className="text-[10px] font-mono text-neutral-500 truncate uppercase">
                      {fav.source || "Series"}
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-neutral-500 group-hover:text-[#60A5FA] shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. AI Core Engine Readiness */}
      <div className="rounded-2xl border border-[#2F2F2F] bg-[#161616] p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-[#262626] pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
              <Cpu className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                AI Core Engine
              </h3>
              <p className="text-[10px] text-neutral-400 font-mono">
                {selectionMode === "system" ? "Auto-cascade routing" : "Manual override"}
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#111111] border border-[#3B82F6]/35 text-[10px] font-mono font-bold text-[#60A5FA]">
            {configuredProviders.size} Ready
          </span>
        </div>

        <div className="rounded-xl bg-[#101010] border border-[#262626] p-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-mono text-neutral-500 uppercase">
              Default Model
            </p>
            <p className="text-xs font-mono font-bold text-white truncate mt-0.5">
              {selectedModel}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateToDashboardPath("/profile?tab=ai-models")}
            className="h-7 px-2.5 rounded-lg bg-[#181818] hover:bg-[#3B82F6] border border-[#3B82F6]/45 text-[11px] font-mono font-bold text-[#93C5FD] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            AI Models
          </button>
        </div>
      </div>
    </aside>
  );
}
