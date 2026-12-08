import React from"react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  RotateCcw,
  Subtitles,
  Settings,
  Tv,
  Maximize2,
  Minimize2,
  ChevronRight,
  Sliders,
} from"lucide-react";
import { GeneratedPanel } from"@/shared/types";

interface Chapter {
  title: string;
  startTime: number;
  endTime: number;
}

interface HoverProgress {
  percent: number;
  time: number;
  clientX: number;
  isHovering: boolean;
}

export interface VideoPreviewBottomControlsProps {
  visible: boolean;
  progressBarRef: React.RefObject<HTMLDivElement | null>;
  handleProgressBarInteraction: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleProgressBarMouseMove: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleProgressBarMouseLeave: () => void;
  hoverProgress: HoverProgress;
  activePanelForHover: GeneratedPanel | null;
  chapters: Chapter[];
  activeChapter?: Chapter | null;
  totalDuration: number;
  currentTime: number;
  formatTime: (sec: number) => string;
  getActiveChapter?: (time: number) => Chapter | null;
  handleSkipBackward: () => void;
  handleSkipForward: () => void;
  togglePlay: () => void;
  isPlaying: boolean;
  isMuted: boolean;
  setIsMuted: (val: boolean) => void;
  volume: number;
  setVolume: (val: number) => void;
  showChaptersMenu: boolean;
  setShowChaptersMenu: (val: boolean) => void;
  showSettings: boolean;
  setShowSettings: (val: boolean) => void;
  isLooping: boolean;
  setIsLooping: (val: boolean) => void;
  showSubtitles: boolean;
  setShowSubtitles: (val: boolean) => void;
  togglePictureInPicture: () => void;
  variant?:"floating" |"theater" |"embedded";
  isTheaterMode: boolean;
  setIsTheaterMode: (val: boolean) => void;
  toggleFullscreen: () => void;
  isFullscreen: boolean;
  addNotification?: (msg: string, type: any) => void;
}

export const VideoPreviewBottomControls: React.FC<
  VideoPreviewBottomControlsProps
> = ({
  visible,
  progressBarRef,
  handleProgressBarInteraction,
  handleProgressBarMouseMove,
  handleProgressBarMouseLeave,
  hoverProgress,
  activePanelForHover,
  chapters,
  activeChapter,
  totalDuration,
  currentTime,
  formatTime,
  getActiveChapter,
  handleSkipBackward,
  handleSkipForward,
  togglePlay,
  isPlaying,
  isMuted,
  setIsMuted,
  volume,
  setVolume,
  showChaptersMenu,
  setShowChaptersMenu,
  showSettings,
  setShowSettings,
  isLooping,
  setIsLooping,
  showSubtitles,
  setShowSubtitles,
  togglePictureInPicture,
  variant,
  isTheaterMode,
  setIsTheaterMode,
  toggleFullscreen,
  isFullscreen,
  addNotification,
}) => {
  return (
    <div
      className={`@container absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/85 to-transparent pt-7 pb-2.5 px-3 @[520px]:px-4 z-30 transition-all duration-300 ${
        visible
          ?"opacity-100 translate-y-0"
          :"opacity-0 translate-y-4 pointer-events-none"
      }`}
    >
      {/* COMPACT METADATA BAR (narrow/embedded views): single-line timecode + chapter switcher */}
      <div className="flex items-center justify-between gap-2 mb-1.5 px-0.5 @[520px]:hidden">
        <span className="text-[11px] font-mono font-medium text-neutral-200 tabular-nums whitespace-nowrap select-none">
          {formatTime(currentTime)}
          <span className="text-neutral-600 mx-1">/</span>
          {formatTime(totalDuration)}
        </span>

        {chapters && chapters.length > 1 && activeChapter && (
          <button
            type="button"
            onClick={() => {
              setShowChaptersMenu(!showChaptersMenu);
              setShowSettings(false);
            }}
            title={activeChapter.title}
            className="no-hover-lift inline-flex items-center gap-1 h-6 px-2 bg-neutral-900/90 hover:bg-neutral-800 rounded-lg border border-white/10 text-[10px] font-mono text-neutral-300 transition-colors cursor-pointer whitespace-nowrap max-w-[175px]"
          >
            <span className="font-bold text-[#60A5FA] truncate">
              {activeChapter.title}
            </span>
            <ChevronRight
              className={`h-3 w-3 shrink-0 text-neutral-400 transition-transform duration-150 ${
                showChaptersMenu ?"-rotate-90 text-[#60A5FA]" :""
              }`}
            />
          </button>
        )}
      </div>

      {/* PROGRESS SCRUBBER ROW WITH HOVER TIMELINE MARKS & CHIPS */}
      <div className="relative group/scrub mb-2">
        {/* FLOATING PRECISE SEEKING POPUP CONTAINER */}
        {hoverProgress.isHovering && (
          <div
            className="absolute bottom-6 flex flex-col items-center z-45 transition-all duration-75 pointer-events-none w-40 @[520px]:w-48"
            style={{
              left:`clamp(84px, ${Math.max(0, Math.min(100, hoverProgress.percent * 100))}%, calc(100% - 84px))`,
              transform:"translateX(-50%)",
            }}
          >
            <div className="bg-neutral-900/95 border border-neutral-700/80 rounded-2xl p-2 shadow-2xl backdrop-blur-md flex flex-col gap-1.5 w-full overflow-hidden">
              <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-neutral-950 flex items-center justify-center">
                {activePanelForHover ? (
                  activePanelForHover.layers ? (
                    <div className="relative w-full h-full flex items-center justify-center">
                      {activePanelForHover.layers.background_url && (
                        <img
                          src={activePanelForHover.layers.background_url}
                          className="absolute inset-0 w-full h-full object-cover"
                          alt="Seeking Thumbnail BG"
                        />
                      )}
                      {activePanelForHover.layers.character_url && (
                        <img
                          src={activePanelForHover.layers.character_url}
                          className="absolute inset-0 w-full h-full object-contain z-10"
                          alt="Seeking Thumbnail Char"
                        />
                      )}
                      {activePanelForHover.layers.text_url && (
                        <img
                          src={activePanelForHover.layers.text_url}
                          className="absolute inset-0 w-full h-full object-contain z-20"
                          alt="Seeking Thumbnail Text"
                        />
                      )}
                    </div>
                  ) : (
                    <img
                      src={
                        activePanelForHover.image_url ||
                        (activePanelForHover as any).imageUrl ||
                        (activePanelForHover as any).img_url ||
                        (activePanelForHover as any).panel_url ||
                        (activePanelForHover as any).url ||""
                      }
                      className="w-full h-full object-cover"
                      alt="Seeking Panel"
                    />
                  )
                ) : (
                  <div className="flex flex-col items-center justify-center w-full h-full">
                    <div className="h-6 w-6 rounded-lg bg-[#3B82F6]/10 flex items-center justify-center">
                      <Sliders className="h-3.5 w-3.5 text-[#3B82F6]" />
                    </div>
                  </div>
                )}

                {/* Floating timestamp badge directly on preview image */}
                <div className="absolute bottom-1.5 left-1.5 z-30 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-sm border border-white/10 text-[10px] font-mono font-bold text-white shadow">
                  {formatTime(hoverProgress.time)}
                </div>
              </div>

              <div className="px-1 py-0.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-mono text-[#3B82F6] font-semibold tabular-nums">
                    {formatTime(hoverProgress.time)} / {formatTime(totalDuration)}
                  </span>
                  {getActiveChapter?.(hoverProgress.time)?.title && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 bg-neutral-950/80 rounded border border-neutral-800 text-neutral-300 uppercase truncate max-w-[80px]">
                      {getActiveChapter(hoverProgress.time)!.title}
                    </span>
                  )}
                </div>
                {activePanelForHover?.speech_text && (
                  <p className="text-[9px] text-neutral-300 italic truncate leading-snug font-sans mt-1">"{activePanelForHover.speech_text}"
                  </p>
                )}
              </div>
            </div>

            {/* DIRECTLY CENTERED POINTER ARROW */}
            <div className="w-2.5 h-2.5 bg-neutral-900 border-r border-b border-neutral-700/80 -mt-1.5 rotate-45 shadow-md relative z-10" />
          </div>
        )}

        {/* SENSITIVE INTERACTION TRACK BAR */}
        <div
          ref={progressBarRef}
          onMouseDown={handleProgressBarInteraction}
          onMouseMove={handleProgressBarMouseMove}
          onMouseLeave={handleProgressBarMouseLeave}
          className="relative h-1.5 group-hover/scrub:h-2 bg-neutral-800/90 rounded-full cursor-pointer transition-all duration-200 flex items-center"
        >
          {chapters.map((chapter, idx) => {
            if (idx === 0) return null;
            const markerPercent =
              totalDuration > 0 ? (chapter.startTime / totalDuration) * 100 : 0;
            return (
              <div
                key={idx}
                className="absolute top-0 bottom-0 w-0.5 bg-black/80 z-20"
                style={{ left:`${markerPercent}%` }}
              />
            );
          })}

          {/* HOVER PREVIEW TRACK EXTENSION */}
          {hoverProgress.isHovering && (
            <div
              className="absolute top-0 left-0 h-full bg-white/20 rounded-full z-[5] pointer-events-none transition-all duration-75"
              style={{
                width:`${Math.max(0, Math.min(100, hoverProgress.percent * 100))}%`,
              }}
            />
          )}

          {/* ACTIVE PLAYBACK PROGRESS FILL */}
          <div
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-[#3B82F6] to-[#2563EB] rounded-full z-10"
            style={{
              width:`${
                totalDuration > 0
                  ? Math.max(0, Math.min(100, (currentTime / totalDuration) * 100))
                  : 0
              }%`,
            }}
          />

          {/* HOVER PREVIEW SEEK CIRCLE */}
          {hoverProgress.isHovering && (
            <div
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full aspect-square bg-white/90 border border-[#3B82F6] shadow-sm pointer-events-none z-25 transition-transform duration-75"
              style={{
                left:`${Math.max(0, Math.min(100, hoverProgress.percent * 100))}%`,
              }}
            />
          )}

          {/* CURRENT PLAYHEAD CIRCLE */}
          <div
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full aspect-square bg-white border-2 border-[#3B82F6] group-hover/scrub:scale-125 pointer-events-none transition-transform duration-150 z-30"
            style={{
              left:`${
                totalDuration > 0
                  ? Math.max(0, Math.min(100, (currentTime / totalDuration) * 100))
                  : 0
              }%`,
            }}
          />
        </div>
      </div>

      {/* BUTTON CONTROLS LINE */}
      <div className="flex items-center justify-between gap-1 @[520px]:gap-2 px-0.5 py-0.5">
        {/* LEFT COMMANDS */}
        <div className="flex items-center gap-1 @[520px]:gap-1.5 flex-nowrap min-w-0">
          <button
            type="button"
            onClick={handleSkipBackward}
            className="no-hover-lift h-7 w-7 @[520px]:h-8 @[520px]:w-8 rounded-lg @[520px]:rounded-xl hover:bg-neutral-800/80 border border-transparent hover:border-white/10 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Skip backward 10s"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            className="no-hover-lift h-8 w-8 @[520px]:h-9 @[520px]:w-9 rounded-full bg-[#3B82F6] hover:bg-[#2563EB] border border-blue-400/40 shadow-md text-white flex items-center justify-center transition-colors cursor-pointer active:scale-95 shrink-0"
            title={isPlaying ? "Pause (Space)" : "Play (Space)"}
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5 fill-white" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-white translate-x-px" />
            )}
          </button>

          <button
            type="button"
            onClick={handleSkipForward}
            className="no-hover-lift h-7 w-7 @[520px]:h-8 @[520px]:w-8 rounded-lg @[520px]:rounded-xl hover:bg-neutral-800/80 border border-transparent hover:border-white/10 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Skip forward 10s"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          {/* VOLUME BUTTON & SLIDER */}
          <div className="relative flex items-center group/volume shrink-0">
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className="no-hover-lift h-7 w-7 @[520px]:h-8 @[520px]:w-8 rounded-lg @[520px]:rounded-xl hover:bg-neutral-800/80 border border-transparent hover:border-white/10 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/50"
              title={isMuted ? "Unmute (M)" : "Mute (M)"}
            >
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5 @[520px]:h-4 @[520px]:w-4" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 @[520px]:h-4 @[520px]:w-4" />
              )}
            </button>

            {/* Compact floating volume pill so narrow columns never overflow or shift icons */}
            <div className="@[520px]:hidden absolute bottom-full left-0 pb-2 opacity-0 pointer-events-none group-hover/volume:opacity-100 group-hover/volume:pointer-events-auto transition-opacity z-40">
              <div className="bg-neutral-900/95 border border-white/10 rounded-xl px-2.5 py-2 shadow-xl backdrop-blur-md">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setVolume(val);
                    if (val > 0) setIsMuted(false);
                  }}
                  className="w-20 accent-blue-500 bg-neutral-800 rounded-full h-1 cursor-pointer block"
                />
              </div>
            </div>

            <div className="hidden @[520px]:flex items-center overflow-hidden transition-all duration-200 max-w-0 opacity-0 group-hover/volume:max-w-28 group-hover/volume:opacity-100 @[520px]:group-hover/volume:pl-1.5">
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setVolume(val);
                  if (val > 0) setIsMuted(false);
                }}
                className="w-24 accent-blue-500 bg-neutral-800 rounded-full h-1 cursor-pointer"
              />
            </div>
          </div>

          {/* TIMERS INDICATORS (wide/theater mode) */}
          <div className="hidden @[520px]:flex items-center px-1.5 shrink-0">
            <span className="text-xs font-mono font-medium text-neutral-200 tabular-nums whitespace-nowrap select-none">
              {formatTime(currentTime)}
              <span className="text-neutral-600 mx-1">/</span>
              {formatTime(totalDuration)}
            </span>
          </div>

          {/* CHAPTER DROPDOWN SELECTION (wide/theater mode) */}
          {chapters && chapters.length > 1 && activeChapter && (
            <div className="hidden @[520px]:block relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowChaptersMenu(!showChaptersMenu);
                  setShowSettings(false);
                }}
                title={activeChapter.title}
                className="no-hover-lift inline-flex items-center gap-1 h-7 px-2.5 bg-neutral-900/85 hover:bg-neutral-800 rounded-lg border border-white/10 text-[11px] font-mono text-neutral-300 transition-colors cursor-pointer whitespace-nowrap max-w-[165px]"
              >
                <span className="font-bold text-[#60A5FA] truncate">
                  {activeChapter.title}
                </span>
                <ChevronRight
                  className={`h-3 w-3 shrink-0 text-neutral-400 transition-transform duration-150 ${
                    showChaptersMenu ?"-rotate-90 text-[#60A5FA]" :""
                  }`}
                />
              </button>
            </div>
          )}
        </div>

        {/* RIGHT COMMANDS */}
        <div className="flex items-center gap-0.5 @[520px]:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsLooping(!isLooping);
              if (addNotification)
                addNotification(
                  isLooping
                    ?"Loop Playback Disabled"
                    :"Loop Playback Enabled","info"
                );
            }}
            className={`no-hover-lift h-7 w-7 @[520px]:h-8 @[520px]:w-8 rounded-lg @[520px]:rounded-xl flex items-center justify-center transition-colors cursor-pointer border shrink-0 ${
              isLooping
                ?"bg-[#2A2A2A] border-[#3B82F6]/50 text-[#60A5FA]"
                :"hover:bg-neutral-800/80 text-neutral-400 hover:text-white border-transparent"
            }`}
            title="Loop Playback (L)"
          >
            <RotateCcw className="h-3.5 w-3.5 @[520px]:h-4 @[520px]:w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSubtitles(!showSubtitles);
              if (addNotification)
                addNotification(
                  showSubtitles ?"Subtitles Disabled" :"Subtitles Enabled","info"
                );
            }}
            className={`no-hover-lift h-7 w-7 @[520px]:h-8 @[520px]:w-8 rounded-lg @[520px]:rounded-xl flex items-center justify-center transition-colors cursor-pointer border shrink-0 ${
              showSubtitles
                ?"bg-[#2A2A2A] border-[#3B82F6]/50 text-[#60A5FA]"
                :"hover:bg-neutral-800/80 text-neutral-400 hover:text-white border-transparent"
            }`}
            title="Toggle Subtitles"
          >
            <Subtitles className="h-3.5 w-3.5 @[520px]:h-4 @[520px]:w-4" />
          </button>

          <button
            type="button"
            onClick={togglePictureInPicture}
            className="no-hover-lift h-7 w-7 @[520px]:h-8 @[520px]:w-8 rounded-lg @[520px]:rounded-xl hover:bg-neutral-800/80 border border-transparent hover:border-white/10 text-neutral-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Picture-in-Picture Mode (P)"
          >
            <Tv className="h-3.5 w-3.5 @[520px]:h-4 @[520px]:w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSettings(!showSettings);
              setShowChaptersMenu(false);
            }}
            className={`no-hover-lift h-7 w-7 @[520px]:h-8 @[520px]:w-8 rounded-lg @[520px]:rounded-xl flex items-center justify-center transition-colors cursor-pointer border shrink-0 ${
              showSettings
                ?"bg-[#2A2A2A] border-[#3B82F6]/50 text-[#60A5FA]"
                :"hover:bg-neutral-800/80 text-neutral-400 hover:text-white border-transparent"
            }`}
            title="Playback Settings"
          >
            <Settings className="h-3.5 w-3.5 @[520px]:h-4 @[520px]:w-4" />
          </button>

          {variant !=="floating" && variant !=="embedded" && (
            <button
              type="button"
              onClick={() => setIsTheaterMode(!isTheaterMode)}
              className={`no-hover-lift h-8 w-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer border shrink-0 ${
                isTheaterMode
                  ?"bg-[#2A2A2A] border-[#3B82F6]/50 text-[#60A5FA]"
                  :"hover:bg-neutral-800/80 text-neutral-400 hover:text-white border-transparent"
              }`}
              title="Toggle Theater Mode (T)"
            >
              <Sliders className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="no-hover-lift h-7 w-7 @[520px]:h-8 @[520px]:w-8 rounded-lg @[520px]:rounded-xl hover:bg-neutral-800/80 border border-transparent hover:border-white/10 text-neutral-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Toggle Fullscreen (F)"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 @[520px]:h-4 @[520px]:w-4" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 @[520px]:h-4 @[520px]:w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
