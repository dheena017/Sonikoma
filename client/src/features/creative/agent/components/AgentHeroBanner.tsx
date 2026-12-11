import React from "react";
import { Film, Plus } from "lucide-react";

interface AgentHeroBannerProps {
  onOpenHistory?: () => void;
  historyCount?: number;
  onStartNew?: () => void;
  isCreatingNew?: boolean;
  hasActiveRun?: boolean;
  onViewActiveRun?: () => void;
}

export const AgentHeroBanner: React.FC<AgentHeroBannerProps> = ({
  onOpenHistory,
  historyCount = 0,
  onStartNew,
  isCreatingNew = false,
  hasActiveRun = false,
  onViewActiveRun,
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#2F2F2F] pb-4">
      <div className="space-y-1.5 max-w-2xl text-left">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#E5E5E5] tracking-tight leading-tight">
          Autonomous Webtoon{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#3B82F6] to-[#60A5FA]">
            Agent
          </span>
        </h1>
        <p className="text-[#9CA3AF] text-xs sm:text-sm font-sans leading-relaxed">
          Zero-touch URL to YouTube pipeline: scrapes chapter images, smart-crops panels, synthesizes neural voiceover, renders cinematic video, and publishes to YouTube.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center shrink-0">
        {/* Toggle back to active in-flight run if currently creating new */}
        {hasActiveRun && isCreatingNew && onViewActiveRun && (
          <button
            type="button"
            onClick={onViewActiveRun}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-xs font-mono font-medium text-blue-400 hover:text-blue-300 transition-all cursor-pointer active:scale-95 shadow-sm"
            title="Switch back to view active background agent"
          >
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            <span>Active Agent</span>
          </button>
        )}

        {/* Create New Video Button (actionable CTA when viewing a run, clean active indicator when on form) */}
        {onStartNew && (
          <button
            type="button"
            onClick={onStartNew}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-mono font-bold tracking-wide transition-all cursor-pointer border active:scale-95 shadow-sm ${
              hasActiveRun && !isCreatingNew
                ? "bg-[#3B82F6] hover:bg-[#2563EB] text-white border-[#60A5FA]/50 shadow-blue-500/20"
                : "bg-[#1A2438] hover:bg-[#1E2B44] border-[#3B82F6]/40 text-[#93C5FD] hover:text-white"
            }`}
            title="Launch creation form to generate a new video"
          >
            <Plus
              className={`w-3.5 h-3.5 ${
                hasActiveRun && !isCreatingNew ? "text-white" : "text-[#60A5FA]"
              }`}
            />
            <span>Create New Video</span>
          </button>
        )}

        {/* History Modal Trigger */}
        {onOpenHistory && (
          <button
            type="button"
            onClick={onOpenHistory}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#141414] hover:bg-[#222222] border border-[#2F2F2F] hover:border-[#3F3F3F] text-xs font-mono font-semibold text-[#D1D5DB] hover:text-white transition-all cursor-pointer active:scale-95"
          >
            <Film className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Past Publications</span>
            {historyCount > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-[#3B82F6]/20 text-[#60A5FA] font-bold text-[10px]">
                {historyCount}
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
};


export default AgentHeroBanner;
