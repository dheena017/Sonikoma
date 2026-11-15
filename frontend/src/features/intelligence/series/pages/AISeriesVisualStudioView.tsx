import React from "react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Image,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import type { AISeriesPanel } from "@/features/intelligence/series/api/aiSeries";

interface AISeriesVisualStudioViewProps {
  panels: AISeriesPanel[];
  selectedPanelIdx: number;
  prompt: string;
  isGenerating: boolean;
  isSynthesizingAll: boolean;
  isDemoMode?: boolean;
  onBack: () => void;
  onSelectPanel: (index: number) => void;
  onPromptChange: (value: string) => void;
  onCreateShot: () => void;
  onGenerateShot: (prompt: string) => void | Promise<void>;
  onSynthesizeAll: () => void | Promise<void>;
}

const AISeriesVisualStudioView: React.FC<AISeriesVisualStudioViewProps> = ({
  panels,
  selectedPanelIdx,
  prompt,
  isGenerating,
  isSynthesizingAll,
  isDemoMode = false,
  onBack,
  onSelectPanel,
  onPromptChange,
  onCreateShot,
  onGenerateShot,
  onSynthesizeAll,
}) => {
  const [copied, setCopied] = React.useState(false);
  const activePanel = panels[selectedPanelIdx] ?? null;

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#07080C] text-[#E5E5E5]">
      <main className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(190px,220px)_minmax(0,1fr)_minmax(300px,360px)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <nav
          aria-label="Chapter shots"
          className="order-2 border-t border-[#262626] bg-[#121212] lg:order-1 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-t-0"
        >
          <div className="flex items-center justify-between gap-2 px-3 py-3 lg:sticky lg:top-0 lg:z-10 lg:border-b lg:border-[#262626] lg:bg-[#121212]">
            <h2 className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
              Chapter shots
            </h2>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onBack}
                title="Back to AI Series Studio"
                aria-label="Back to AI Series Studio"
                className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2A2A2A] px-2 text-[10px] font-medium text-neutral-300 transition-colors hover:border-neutral-500 hover:bg-[#1E1E1E] hover:text-white"
              >
                <ArrowLeft className="size-3.5" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={onCreateShot}
                title="Add shot"
                aria-label="Add shot"
                className="grid size-7 place-items-center rounded-md border border-[#2A2A2A] text-neutral-400 transition-colors hover:border-blue-500/50 hover:bg-blue-500/10 hover:text-blue-300"
              >
                <Plus className="size-4" />
              </button>
            </div>
          </div>
          {panels.length ? (
            <div className="flex gap-2 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-2">
              {panels.map((panel, index) => {
                const isSelected = index === selectedPanelIdx;
                return (
                  <button
                    key={panel.panel_id || panel.id || index}
                    type="button"
                    onClick={() => onSelectPanel(index)}
                    aria-current={isSelected ? "true" : undefined}
                    className={`group flex w-40 shrink-0 items-center gap-2 rounded-lg border p-1.5 text-left transition-colors lg:w-full ${
                      isSelected
                        ? "border-blue-500/60 bg-blue-500/15"
                        : "border-[#2A2A2A] bg-[#141414] hover:border-neutral-600 hover:bg-[#1E1E1E]"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-[4.5rem] shrink-0 overflow-hidden rounded-md bg-[#0A0A0A]">
                      {panel.image_url ? (
                        <img
                          src={panel.image_url}
                          alt={`Shot ${index + 1} preview`}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="grid size-full place-items-center text-neutral-600">
                          <Image className="size-4" />
                        </div>
                      )}
                    </div>
                    <span className="min-w-0">
                      <span className={`block text-xs font-semibold ${isSelected ? "text-blue-200" : "text-neutral-300"}`}>
                        Shot {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="mt-0.5 block truncate text-[10px] text-neutral-500">
                        {panel.prompt || "Prompt not set"}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-4 pb-4 text-xs text-neutral-500">No shots in this chapter yet.</div>
          )}
        </nav>

        <section className="order-1 flex min-h-[48vh] min-w-0 flex-col bg-[#07080C] lg:order-2 lg:min-h-0">
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#262626] px-4 sm:px-6">
            <div className="flex items-center gap-2 text-xs font-medium text-neutral-300">
              <span className="size-1.5 rounded-full bg-blue-400" />
              {activePanel ? `Shot ${selectedPanelIdx + 1} preview` : "Preview"}
              {activePanel?.camera_angle && (
                <span className="hidden rounded-md border border-[#2A2A2A] bg-[#141414] px-1.5 py-0.5 text-[9px] text-neutral-500 sm:inline">
                  {activePanel.camera_angle.replace(/_/g, " ")}
                </span>
              )}
            </div>
            <span className="font-mono text-[10px] text-neutral-500">
              {activePanel?.duration ? `${activePanel.duration}s` : "2D frame"}
            </span>
          </div>
          <div className="relative grid min-h-[300px] flex-1 place-items-center overflow-hidden p-4 sm:p-8 lg:min-h-0">
            <div className="absolute inset-4 rounded-lg border border-white/[0.04] bg-[linear-gradient(45deg,rgba(255,255,255,0.018)_25%,transparent_25%,transparent_75%,rgba(255,255,255,0.018)_75%),linear-gradient(45deg,rgba(255,255,255,0.018)_25%,transparent_25%,transparent_75%,rgba(255,255,255,0.018)_75%)] bg-[size:24px_24px] bg-[position:0_0,12px_12px] sm:inset-8" />
            {activePanel?.image_url ? (
              <img
                src={activePanel.image_url}
                alt={`Generated visual for shot ${selectedPanelIdx + 1}`}
                className="relative z-10 h-auto w-auto max-h-[calc(100vh-330px)] max-w-full rounded-sm object-contain shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
              />
            ) : (
              <div className="relative z-10 flex flex-col items-center gap-3 text-neutral-500">
                <div className="grid size-14 place-items-center rounded-xl border border-[#2A2A2A] bg-[#141414]">
                  <Image className="size-6" />
                </div>
                <p className="text-xs">No image generated for this shot</p>
              </div>
            )}
          </div>
          <div className="flex min-h-14 shrink-0 items-center justify-between border-t border-[#262626] px-4 sm:px-6">
            <button
              type="button"
              onClick={() => onSelectPanel(Math.max(0, selectedPanelIdx - 1))}
              disabled={selectedPanelIdx <= 0}
              className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-neutral-400 transition-colors hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft className="size-4" /> Previous
            </button>
            <span className="font-mono text-[11px] text-neutral-500">
              {panels.length ? `${selectedPanelIdx + 1} / ${panels.length}` : "0 shots"}
            </span>
            <button
              type="button"
              onClick={() => onSelectPanel(Math.min(panels.length - 1, selectedPanelIdx + 1))}
              disabled={selectedPanelIdx >= panels.length - 1}
              className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-neutral-400 transition-colors hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              Next <ChevronRight className="size-4" />
            </button>
          </div>
        </section>

        <aside className="order-3 flex min-w-0 flex-col border-t border-[#262626] bg-[#121212] lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between border-b border-[#262626] px-4 py-3.5">
            <div>
              <h2 className="text-xs font-semibold text-white">Visual prompt</h2>
              <p className="mt-0.5 text-[10px] text-neutral-500">
                Shot {panels.length ? selectedPanelIdx + 1 : 0} of {panels.length}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyPrompt}
              disabled={!prompt.trim()}
              title="Copy prompt"
              aria-label="Copy prompt"
              className="flex h-8 items-center gap-1.5 rounded-md border border-[#2A2A2A] bg-[#141414] px-2.5 text-[11px] text-neutral-400 transition-colors hover:bg-[#1E1E1E] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-3 p-4 sm:p-5">
            <label htmlFor="series-visual-prompt" className="sr-only">
              Visual prompt for selected shot
            </label>
            <textarea
              id="series-visual-prompt"
              value={prompt}
              onChange={(event) => onPromptChange(event.target.value)}
              placeholder="Describe the composition, characters, lighting, and visual style..."
              className="h-[38vh] min-h-48 max-h-[360px] w-full resize-y rounded-lg border border-[#2F2F2F] bg-[#141414] p-3.5 text-xs leading-relaxed text-white placeholder:text-neutral-500 focus:border-[#3B82F6] focus:outline-none focus:ring-2 focus:ring-blue-500/10"
            />
            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-neutral-500">
              <span>Tip: include subject, framing, lighting, and mood.</span>
              <span className="font-mono">{prompt.length} chars</span>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onGenerateShot(prompt)}
                disabled={isDemoMode || !activePanel || !prompt.trim() || isGenerating}
                title={isDemoMode ? "Generation is disabled in the demo preview" : undefined}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#3B82F6]/50 bg-[#3B82F6] px-4 text-xs font-mono font-bold text-white transition-colors hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isGenerating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                {isGenerating
                  ? "Generating shot..."
                  : isDemoMode
                    ? "Generation disabled in preview"
                    : `Generate shot ${selectedPanelIdx + 1}`}
              </button>
              <button
                type="button"
                onClick={onSynthesizeAll}
                disabled={isDemoMode || !panels.length || isSynthesizingAll}
                title={isDemoMode ? "Generation is disabled in the demo preview" : undefined}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#2F2F2F] bg-[#141414] px-4 text-xs font-mono font-semibold text-neutral-300 transition-colors hover:border-neutral-500 hover:bg-[#1E1E1E] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isSynthesizingAll ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5 text-blue-400" />}
                {isSynthesizingAll
                  ? "Synthesizing chapter..."
                  : isDemoMode
                    ? "Synthesis disabled in preview"
                    : `Synthesize all ${panels.length} shots`}
              </button>
            </div>
          </div>

          <div className="border-t border-[#262626] p-4">
            <button
              type="button"
              onClick={onCreateShot}
              className="flex min-h-9 w-full items-center justify-center gap-2 rounded-md text-xs text-neutral-400 transition-colors hover:bg-white/[0.04] hover:text-white lg:hidden"
            >
              <Plus className="size-3.5" /> Add shot
            </button>
          </div>
        </aside>
      </main>
    </div>
  );
};

export default AISeriesVisualStudioView;