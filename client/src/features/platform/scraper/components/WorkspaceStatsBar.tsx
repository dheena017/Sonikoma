import React from "react";
import {
  FolderKanban,
  Layers,
  CheckCircle2,
  Zap,
  Loader,
} from "lucide-react";

interface WorkspaceStatsBarProps {
  statsLoading: boolean;
  stats: {
    totalProjects: number;
    totalPanels: number;
    completedProjects: number;
  };
  projectId: string | null;
  aiSeriesCount?: number;
}

const WorkspaceStatsBar: React.FC<WorkspaceStatsBarProps> = ({
  statsLoading,
  stats,
  projectId,
  aiSeriesCount,
}) => {
  const readyCount = stats.completedProjects;
  const pendingCount = Math.max(0, stats.totalProjects - readyCount);
  const readinessPct =
    stats.totalProjects > 0
      ? Math.round((readyCount / stats.totalProjects) * 100)
      : 0;
  const avgPanels =
    stats.totalProjects > 0
      ? Math.round(stats.totalPanels / stats.totalProjects)
      : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      {/* 1. Total Projects */}
      <div className="bg-[#121212] hover:bg-[#161616] border border-[#262626] hover:border-[#333333] rounded-xl p-4 transition-colors flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 block">
              Total Projects
            </span>
            <div className="text-2xl font-bold text-white tracking-tight mt-1 tabular-nums flex items-center gap-2">
              {statsLoading ? (
                <Loader className="w-4 h-4 text-[#3B82F6] animate-spin" />
              ) : (
                stats.totalProjects.toLocaleString()
              )}
              {typeof aiSeriesCount === "number" && aiSeriesCount > 0 && !statsLoading && (
                <span className="text-[11px] font-medium text-neutral-400 bg-[#1E1E1E] border border-[#2F2F2F] px-2 py-0.5 rounded-md">
                  +{aiSeriesCount} AI
                </span>
              )}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
            <FolderKanban className="w-4 h-4 text-[#3B82F6]" />
          </div>
        </div>
        <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-2 border-t border-[#1F1F1F]">
          <span>
            {stats.totalProjects > 0
              ? `${readyCount} ready · ${pendingCount} pending`
              : "In studio library"}
          </span>
          <span className="text-neutral-500">Workspace</span>
        </div>
      </div>

      {/* 2. Panels Processed */}
      <div className="bg-[#121212] hover:bg-[#161616] border border-[#262626] hover:border-[#333333] rounded-xl p-4 transition-colors flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 block">
              Panels Processed
            </span>
            <div className="text-2xl font-bold text-white tracking-tight mt-1 tabular-nums">
              {statsLoading ? "—" : stats.totalPanels.toLocaleString()}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4 text-[#3B82F6]" />
          </div>
        </div>
        <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-2 border-t border-[#1F1F1F]">
          <span>
            {avgPanels > 0
              ? `~${avgPanels.toLocaleString()} avg / project`
              : "Sliced & indexed"}
          </span>
          <span className="text-neutral-500">Timeline</span>
        </div>
      </div>

      {/* 3. Ready Projects + Progress Bar */}
      <div className="bg-[#121212] hover:bg-[#161616] border border-[#262626] hover:border-[#333333] rounded-xl p-4 transition-colors flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 block">
              Ready for Export
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-white tracking-tight tabular-nums">
                {statsLoading ? "—" : readyCount.toLocaleString()}
              </span>
              {!statsLoading && stats.totalProjects > 0 && (
                <span className="text-[11px] font-semibold text-[#60A5FA] tabular-nums">
                  {readinessPct}%
                </span>
              )}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 text-[#3B82F6]" />
          </div>
        </div>
        <div className="pt-2 border-t border-[#1F1F1F] flex flex-col gap-1.5">
          <div className="h-1.5 w-full rounded-full bg-[#1E1E1E] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#3B82F6] transition-all duration-300"
              style={{ width: `${statsLoading ? 0 : readinessPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-neutral-400">
            <span>{readyCount > 0 ? "Assets prepared" : "Awaiting render"}</span>
            <span className="text-neutral-500">
              {readyCount}/{stats.totalProjects}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Active Session */}
      <div className="bg-[#121212] hover:bg-[#161616] border border-[#262626] hover:border-[#333333] rounded-xl p-4 transition-colors flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500 block">
              Active Session
            </span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-2xl font-bold text-white tracking-tight">
                {projectId ? "Loaded" : "Standby"}
              </span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 text-[#3B82F6]" />
          </div>
        </div>
        <div className="flex items-center justify-between text-[11px] text-neutral-400 pt-2 border-t border-[#1F1F1F]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                projectId ? "bg-[#3B82F6]" : "bg-neutral-500"
              }`}
            />
            {projectId ? "Workspace active" : "Idle pipeline"}
          </span>
          <span className="text-neutral-500 font-mono">
            {projectId ? `#${projectId.slice(0, 6)}` : "Ready"}
          </span>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceStatsBar;
