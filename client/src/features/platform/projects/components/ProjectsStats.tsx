import React from "react";
import { Layers, CheckCircle2, Zap, Clock, Sparkles } from "lucide-react";

interface ProjectsStatsProps {
  stats: {
    totalProjects: number;
    completedProjects: number;
    processingProjects?: number;
    draftProjects?: number;
    totalChapters?: number;
    totalPanels: number;
    totalAssets?: number;
  };
  statusFilter: string;
  onStatusChange: (value: string) => void;
  showTabs: boolean;
  aiSeriesCount?: number;
}

export default function ProjectsStats({
  stats,
  statusFilter,
  onStatusChange,
  showTabs,
  aiSeriesCount = 0,
}: ProjectsStatsProps) {
  const estimatedRuntimeMinutes = Math.max(
    1,
    Math.round((stats.totalPanels * 4) / 60)
  );
  const healthPct =
    stats.totalProjects > 0
      ? Math.round((stats.completedProjects / stats.totalProjects) * 100)
      : 100;

  const statusTabs: Array<{ id: string; label: string; count: number }> = [
    { id: "All", label: "All", count: stats.totalProjects },
    { id: "Completed", label: "Completed", count: stats.completedProjects },
    {
      id: "Processing",
      label: "Processing",
      count: stats.processingProjects ?? 0,
    },
    { id: "Draft", label: "Draft", count: stats.draftProjects ?? 0 },
    { id: "AI Series", label: "AI Series", count: aiSeriesCount },
  ];

  return (
    <div className="space-y-6 mb-6 text-left">
      {/* 4 Unified Obsidian & Blue Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* 1. Total Series */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#161616] border border-[#2F2F2F] shadow-md flex items-center gap-3 sm:gap-4 hover:border-[#3B82F6]/45 hover:bg-[#1C1C1C] transition-all duration-200 group">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-3xl font-black text-[#E5E5E5] font-mono leading-none tracking-tight">
              {stats.totalProjects}
            </div>
            <div className="text-[10px] sm:text-xs text-[#9CA3AF] font-mono tracking-wide mt-1 sm:mt-1.5 truncate">
              Series ({aiSeriesCount} AI · {stats.totalChapters ?? stats.totalProjects} Ch)
            </div>
          </div>
        </div>

        {/* 2. Panels Sliced */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#161616] border border-[#2F2F2F] shadow-md flex items-center gap-3 sm:gap-4 hover:border-[#3B82F6]/45 hover:bg-[#1C1C1C] transition-all duration-200 group">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-3xl font-black text-[#E5E5E5] font-mono leading-none tracking-tight">
              {stats.totalPanels.toLocaleString()}
            </div>
            <div className="text-[10px] sm:text-xs text-[#9CA3AF] font-mono tracking-wide mt-1 sm:mt-1.5 truncate">
              Panels ({(stats.totalAssets ?? 0).toLocaleString()} assets)
            </div>
          </div>
        </div>

        {/* 3. Estimated Reel Duration */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#161616] border border-[#2F2F2F] shadow-md flex items-center gap-3 sm:gap-4 hover:border-[#3B82F6]/45 hover:bg-[#1C1C1C] transition-all duration-200 group">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xl sm:text-3xl font-black text-[#E5E5E5] font-mono leading-none tracking-tight">
              ~{estimatedRuntimeMinutes}m
            </div>
            <div className="text-[10px] sm:text-xs text-[#9CA3AF] font-mono tracking-wide mt-1 sm:mt-1.5 truncate">
              Est. Reel Duration
            </div>
          </div>
        </div>

        {/* 4. Studio Readiness Progress */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-[#161616] border border-[#2F2F2F] shadow-md flex items-center gap-3 sm:gap-4 hover:border-[#3B82F6]/45 hover:bg-[#1C1C1C] transition-all duration-200 group">
          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl bg-[#3B82F6]/15 text-[#60A5FA] border border-[#3B82F6]/30 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono text-[#9CA3AF] mb-1.5">
              <span>Ready Rate</span>
              <span className="font-bold text-[#93C5FD] font-mono">
                {healthPct}%
              </span>
            </div>
            <div className="w-full bg-[#0A0A0A] rounded-full h-2 overflow-hidden border border-[#262626]">
              <div
                className="bg-[#3B82F6] h-full rounded-full transition-all duration-700"
                style={{ width: `${healthPct}%` }}
              />
            </div>
            <div className="text-[10px] text-neutral-500 font-mono mt-1 truncate">
              {stats.completedProjects} Ready · {stats.processingProjects ?? 0} Pending
            </div>
          </div>
        </div>
      </div>

      {/* Segmented Status Pill Filter with Live Counts */}
      {showTabs && (
        <div className="flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-[#2F2F2F] bg-[#121212] p-1 sm:w-fit">
          {statusTabs.map((tab) => {
            const isAi = tab.id === "AI Series";
            const isActive =
              statusFilter.toLowerCase() === tab.id.toLowerCase() ||
              (tab.id === "All" && !statusFilter);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStatusChange(tab.id)}
                className={`min-h-8 flex-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer sm:flex-none inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  isActive
                    ? "bg-[#3B82F6] text-white shadow-sm"
                    : "text-[#A1A1AA] hover:bg-[#1E1E1E] hover:text-white"
                }`}
              >
                {isAi && (
                  <Sparkles
                    className={`w-3.5 h-3.5 ${
                      isActive ? "text-white" : "text-[#60A5FA]"
                    }`}
                  />
                )}
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold tabular-nums ${
                    isActive
                      ? "bg-black/30 text-white"
                      : "bg-[#1A1A1A] text-[#60A5FA] border border-[#262626]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
