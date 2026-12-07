import React, { useState } from "react";
import { Film, Mic, Music, MessageSquare, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { GeneratedPanel } from "@/shared/types";
import PlaybackMonitor from "@/shared/ui/video/PlaybackMonitor";
import { getProxiedImageUrl } from "@/shared/utils";
import HorizontalScrollStrip from "@/shared/ui/common/HorizontalScrollStrip";
import QuickVideoPreviewHeader from "./QuickVideoPreviewHeader";

export interface QuickVideoPreviewProps {
  [key: string]: any;
  panels: GeneratedPanel[];
  videoUrl: string | null;
  currentPanelIndex?: number;
  setCurrentPanelIndex?: React.Dispatch<React.SetStateAction<number>>;
  seriesSlug?: string | null;
  chapterSlug?: string | null;
  navigateTo: (path: string) => void;
  addNotification?: (msg: string, type: any) => void;
  onSave?: () => void;
  handleSave?: () => void;
  isSaving?: boolean;
  onExportVideo?: () => void;
  handleRenderFinalVideo?: () => void;
  onExport?: () => void;
  isRendering?: boolean;
  onCloseFloating?: () => void;
  musicTheme?: string;
  voiceActor?: string;
  seriesTitle?: string;
  chapterNumber?: string | number;
  chapterTitle?: string;
  targetUrl?: string;
  advancedSettingsProps?: any;
  layoutVariant?: "banner" | "column";
}

export const QuickVideoPreview: React.FC<QuickVideoPreviewProps> = ({
  panels,
  videoUrl,
  currentPanelIndex = 0,
  setCurrentPanelIndex,
  seriesSlug = null,
  chapterSlug = null,
  navigateTo,
  addNotification,
  onSave,
  handleSave,
  isSaving = false,
  onExportVideo,
  handleRenderFinalVideo,
  onExport,
  isRendering = false,
  onCloseFloating,
  musicTheme = "orchestral_battle",
  voiceActor = "en-US-GuyNeural",
  seriesTitle,
  chapterNumber,
  chapterTitle,
  targetUrl,
  advancedSettingsProps,
  layoutVariant = "banner",
}) => {
  const isColumn = layoutVariant === "column";
  const [monitorTab, setMonitorTab] = useState<"timeline" | "video">(
    advancedSettingsProps?.activePreviewTab || (videoUrl ? "video" : "timeline")
  );

  React.useEffect(() => {
    if (videoUrl) {
      setMonitorTab("video");
    }
  }, [videoUrl]);

  const finalExport = onExportVideo || handleRenderFinalVideo || onExport;
  const finalSave = onSave || handleSave;

  const safeIndex =
    panels.length > 0
      ? Math.min(Math.max(0, currentPanelIndex), panels.length - 1)
      : 0;
  const activePanel = panels[safeIndex] || null;
  const showSceneCompanion = !isColumn && monitorTab === "timeline" && panels.length > 0;

  const totalRuntimeSeconds = panels.reduce(
    (sum, p) => sum + (p.duration || (p as any).duration_sec || 3),
    0
  );
  const mins = Math.floor(totalRuntimeSeconds / 60);
  const secs = Math.round(totalRuntimeSeconds % 60);
  const runtimeFormatted = `${mins}:${secs.toString().padStart(2, "0")}`;

  // Slice surrounding panels for crisp scene filmstrip navigation
  const stripWindowStart = Math.max(
    0,
    Math.min(safeIndex - 3, Math.max(0, panels.length - 24))
  );
  const visibleFilmstripPanels = panels.slice(
    stripWindowStart,
    stripWindowStart + 24
  );

  return (
    <div
      className={`w-full rounded-2xl border border-[#2F2F2F] bg-[#121212] shadow-xl flex flex-col relative overflow-hidden text-left ${
        isColumn
          ? "p-2.5 gap-2 lg:flex-1 lg:h-full lg:min-h-0"
          : "p-2.5 sm:p-3 gap-2 sm:gap-2.5"
      }`}
    >
      <QuickVideoPreviewHeader
        monitorTab={monitorTab}
        setMonitorTab={setMonitorTab}
        panelsCount={panels.length}
        activePanelIndex={safeIndex}
        onSave={finalSave}
        isSaving={isSaving}
        onExportVideo={finalExport}
        isRendering={isRendering}
        onClose={onCloseFloating}
        musicTheme={musicTheme}
        voiceActor={voiceActor}
        videoUrl={videoUrl}
        seriesTitle={seriesTitle}
        chapterNumber={chapterNumber}
        chapterTitle={chapterTitle}
        targetUrl={targetUrl}
        navigateTo={navigateTo}
        advancedSettingsProps={advancedSettingsProps}
        compactLayout={isColumn}
      />

      {showSceneCompanion ? (
        <div
          className={`flex items-stretch min-h-0 ${
            isColumn
              ? "flex-col gap-2 flex-1"
              : "flex-col lg:flex-row gap-3"
          }`}
        >
          {/* Left / Top Stage: Fitted Monitor Canvas (zero horizontal dead void) */}
          <div
            className={`w-full rounded-2xl overflow-hidden border border-[#2F2F2F] bg-[#0A0A0A] shadow-lg relative flex items-center justify-center ${
              isColumn
                ? "flex-1 min-h-[165px]"
                : "shrink-0 lg:w-[420px] xl:w-[460px] 2xl:w-[500px] h-[250px] sm:h-[280px]"
            }`}
          >
            <PlaybackMonitor
              panels={panels}
              videoUrl={videoUrl}
              currentPanelIndex={safeIndex}
              seriesSlug={seriesSlug}
              chapterSlug={chapterSlug}
              navigateTo={navigateTo}
              addNotification={addNotification}
              mode={monitorTab}
              variant="embedded"
            />
          </div>

          {/* Right / Bottom Companion Panel: Active Scene Script, Beats & Controls */}
          <div
            className={`${
              isColumn ? "flex shrink-0" : "hidden lg:flex flex-1 h-[250px] sm:h-[280px]"
            } min-w-0 rounded-2xl border border-[#2F2F2F] bg-[#141414] flex-col justify-between overflow-hidden`}
          >
            {/* Top Meta Row */}
            <div
              className={`${
                isColumn ? "px-3 py-1.5" : "px-4 py-2"
              } border-b border-[#2F2F2F] bg-[#181818] flex items-center justify-between gap-2 shrink-0`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-md bg-[#3B82F6]/15 border border-[#3B82F6]/35 text-[11px] font-mono font-bold text-[#93C5FD] shrink-0">
                  Scene #{safeIndex + 1} / {panels.length}
                </span>
                {activePanel?.motion_type && (
                  <span className="px-2 py-0.5 rounded-md bg-[#1E1E1E] border border-[#2F2F2F] text-[10px] font-medium text-neutral-300 truncate">
                    {activePanel.motion_type}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] font-mono text-neutral-400 mr-1 tabular-nums">
                  {runtimeFormatted} total
                </span>
                <button
                  type="button"
                  disabled={safeIndex <= 0}
                  onClick={() =>
                    setCurrentPanelIndex?.((prev) => Math.max(0, prev - 1))
                  }
                  aria-label="Previous scene"
                  title="Previous scene"
                  className="h-7 w-7 rounded-lg bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-neutral-300 hover:text-white disabled:opacity-35 disabled:cursor-default flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={safeIndex >= panels.length - 1}
                  onClick={() =>
                    setCurrentPanelIndex?.((prev) =>
                      Math.min(panels.length - 1, prev + 1)
                    )
                  }
                  aria-label="Next scene"
                  title="Next scene"
                  className="h-7 w-7 rounded-lg bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-neutral-300 hover:text-white disabled:opacity-35 disabled:cursor-default flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Middle: Active Scene Dialogue + Filmstrip */}
            <div
              className={`${
                isColumn
                  ? "p-2.5 gap-2 flex flex-col justify-between"
                  : "flex-1 min-h-0 p-3 gap-2 flex flex-col justify-between overflow-y-auto custom-scrollbar"
              }`}
            >
              {/* Script / Narration Display */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-neutral-400 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>Active Scene Script</span>
                  </span>
                  {((activePanel as any)?.speaker ||
                    (activePanel as any)?.character) && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#3B82F6]/15 border border-[#3B82F6]/30 text-[#93C5FD]">
                      {(activePanel as any)?.speaker ||
                        (activePanel as any)?.character}
                    </span>
                  )}
                </div>

                <div
                  className={`bg-[#181818] border border-[#2A2A2A] rounded-xl space-y-1 ${
                    isColumn ? "p-2 min-h-[42px]" : "p-2.5 min-h-[58px]"
                  }`}
                >
                  {activePanel?.narrative && (
                    <p className="text-[11px] text-neutral-400 leading-relaxed line-clamp-2">
                      <span className="text-[#60A5FA] font-semibold mr-1.5">
                        Narrator:
                      </span>
                      {activePanel.narrative}
                    </p>
                  )}
                  {activePanel?.speech_text ? (
                    <p className="text-xs text-white font-medium leading-relaxed line-clamp-2">
                      “{activePanel.speech_text}”
                    </p>
                  ) : !activePanel?.narrative ? (
                    <p className="text-xs text-neutral-500 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-neutral-600" />
                      <span>
                        Visual panel beat — run Analyze Sequence or edit dialogue in the Storyboard panel.
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Interactive Filmstrip Scene Jump */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-neutral-400">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-[#60A5FA]" />
                    <span>Scene Sequence</span>
                  </span>
                  <span className="font-mono text-[10px] text-neutral-500">
                    Click any beat to jump
                  </span>
                </div>

                <HorizontalScrollStrip scrollStep={240} innerClassName="gap-2 py-0.5">
                  {visibleFilmstripPanels.map((p, offset) => {
                    const actualIdx = stripWindowStart + offset;
                    const isSelected = actualIdx === safeIndex;
                    const rawImg =
                      p.image_url ||
                      (p as any).imageUrl ||
                      (p as any).img_url ||
                      "";
                    const thumbSrc = rawImg
                      ? getProxiedImageUrl(rawImg, targetUrl)
                      : "";

                    return (
                      <button
                        key={p.id || actualIdx}
                        type="button"
                        onClick={() => setCurrentPanelIndex?.(actualIdx)}
                        className={`group relative ${
                          isColumn
                            ? "w-[46px] h-[60px]"
                            : "w-[58px] sm:w-[64px] h-[76px]"
                        } shrink-0 rounded-xl overflow-hidden border transition-all cursor-pointer ${
                          isSelected
                            ? "border-[#3B82F6] ring-2 ring-[#3B82F6]/35"
                            : "border-[#2F2F2F] hover:border-neutral-500 opacity-80 hover:opacity-100"
                        } bg-[#0A0A0A]`}
                        title={`Jump to Panel #${actualIdx + 1}`}
                      >
                        {thumbSrc ? (
                          <img
                            src={thumbSrc}
                            alt={`Panel ${actualIdx + 1}`}
                            className="w-full h-full object-contain object-center"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] font-mono text-neutral-500">
                            #{actualIdx + 1}
                          </div>
                        )}
                        <span
                          className={`absolute bottom-1 left-1 px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                            isSelected
                              ? "bg-[#3B82F6] text-white"
                              : "bg-black/80 text-neutral-200"
                          }`}
                        >
                          #{actualIdx + 1}
                        </span>
                      </button>
                    );
                  })}
                </HorizontalScrollStrip>
              </div>
            </div>

            {/* Bottom Audio Config Summary Bar */}
            <div
              className={`${
                isColumn ? "px-3 py-1.5" : "px-4 py-2"
              } border-t border-[#2F2F2F] bg-[#181818] flex items-center justify-between gap-3 shrink-0 text-[11px]`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex items-center gap-1.5 text-neutral-300 truncate">
                  <Mic className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                  <span className="truncate max-w-[140px]">
                    {voiceActor || "Default Voice"}
                  </span>
                </span>
                <span className="text-neutral-700">•</span>
                <span className="inline-flex items-center gap-1.5 text-neutral-400 truncate">
                  <Music className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                  <span className="truncate max-w-[140px]">
                    {musicTheme || "Soundtrack"}
                  </span>
                </span>
              </div>

              <span className="text-[10px] font-mono text-neutral-500 shrink-0">
                {activePanel?.duration || (activePanel as any)?.duration_sec || 3}s beat
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`w-full mx-auto rounded-2xl overflow-hidden border border-[#2F2F2F] bg-[#0A0A0A] shadow-lg relative flex items-center justify-center ${
            isColumn
              ? "flex-1 min-h-[260px]"
              : monitorTab === "video" && videoUrl
              ? "max-w-3xl h-[280px] sm:h-[320px]"
              : "h-[240px] sm:h-[260px]"
          }`}
        >
          <PlaybackMonitor
            panels={panels}
            videoUrl={videoUrl}
            currentPanelIndex={safeIndex}
            seriesSlug={seriesSlug}
            chapterSlug={chapterSlug}
            navigateTo={navigateTo}
            addNotification={addNotification}
            mode={monitorTab}
            variant="embedded"
          />
        </div>
      )}
    </div>
  );
};

export default QuickVideoPreview;
export {
  QuickVideoPreview as StudioVideoPreview,
  QuickVideoPreview as VideoPreviewDeck,
};
