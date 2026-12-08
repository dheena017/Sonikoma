import React from "react";

interface Chapter {
  title: string;
  startTime: number;
  endTime: number;
}

export interface VideoPreviewChaptersMenuProps {
  show: boolean;
  chapters: Chapter[];
  activeChapter?: Chapter | null;
  onSelectChapter: (startTime: number) => void;
  formatTime: (sec: number) => string;
}

export const VideoPreviewChaptersMenu: React.FC<
  VideoPreviewChaptersMenuProps
> = ({ show, chapters, activeChapter, onSelectChapter, formatTime }) => {
  if (!show) return null;

  return (
    <div className="absolute bottom-24 left-3 right-3 sm:left-4 sm:right-auto sm:w-60 max-w-[calc(100%-24px)] bg-[#141414]/95 border border-[#2F2F2F] rounded-2xl p-2 shadow-2xl backdrop-blur-md flex flex-col gap-1 z-50 animate-fade-in pointer-events-auto">
      <div className="px-3 py-1.5 border-b border-[#242424] mb-0.5 flex items-center justify-between">
        <span className="text-[9px] font-mono text-neutral-400 uppercase tracking-widest font-black block">
          Video Chapters
        </span>
        <span className="text-[9px] font-mono text-neutral-500 tabular-nums">
          {chapters.length}
        </span>
      </div>
      <div className="max-h-48 sm:max-h-60 overflow-y-auto custom-scrollbar flex flex-col gap-1 pr-0.5">
        {chapters.map((chapter, idx) => {
          const isActive = activeChapter?.title === chapter.title && activeChapter?.startTime === chapter.startTime;
          return (
            <button
              key={`${chapter.title}-${idx}`}
              type="button"
              onClick={() => onSelectChapter(chapter.startTime)}
              title={chapter.title}
              className={`no-hover-lift flex items-center justify-between gap-2 px-3 py-2 text-left rounded-xl transition-colors cursor-pointer text-xs min-w-0 ${
                isActive
                  ? "bg-[#3B82F6]/15 border border-[#3B82F6]/40 text-[#60A5FA] font-bold"
                  : "hover:bg-neutral-800/60 border border-transparent text-neutral-300"
              }`}
            >
              <span className="truncate min-w-0 flex-1">{chapter.title}</span>
              <span className="text-[10px] font-mono text-neutral-500 tabular-nums shrink-0">
                {formatTime(chapter.startTime)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
