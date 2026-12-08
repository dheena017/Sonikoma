import React from "react";
import {
  Sparkles,
  Check,
  Copy,
  RotateCcw,
  Maximize2,
  Image as ImageIcon,
  ScanText,
  Volume2,
  Square,
} from "lucide-react";
import { GeneratedPanel } from "@/shared/types";
import {
  type TranslationScope,
  getPanelTrackText,
  getTrackLabel,
} from "@/features/workspace/translation/utils/translationConfig";

interface TranslationCardProps {
  panel: GeneratedPanel;
  idx: number;
  panelsLength: number;
  isSelected: boolean;
  isTranslating: boolean;
  isScanning: boolean;
  isSpeakingSource: boolean;
  isSpeakingTarget: boolean;
  isAppliedRecently: boolean;
  targetLang: string;
  targetScope: TranslationScope;
  draftText: string;
  onSelect: () => void;
  onPreview: () => void;
  onSourceChange: (value: string) => void;
  onDraftChange: (value: string) => void;
  onScanPanel: () => void;
  onTranslateOrExtract: () => void;
  onApply: () => void;
  onToggleSpeak: (kind: "source" | "target", text: string) => void;
  addNotification?: (msg: string, type: any) => void;
}

const NO_GRAMMARLY_PROPS = {
  "data-gramm": "false",
  "data-gramm_editor": "false",
  "data-enable-grammarly": "false",
  spellCheck: false,
} as const;

/**
 * Pure obsidian-and-blue fixed-height Translation Card aligned 1:1 with
 * StoryboardCard layout metrics: artwork preview, Original + Localized tracks,
 * instant OCR extraction, speech preview, and direct Storyboard commit.
 */
export const TranslationCard: React.FC<TranslationCardProps> = React.memo(
  ({
    panel,
    idx,
    panelsLength,
    isSelected,
    isTranslating,
    isScanning,
    isSpeakingSource,
    isSpeakingTarget,
    isAppliedRecently,
    targetLang,
    targetScope,
    draftText,
    onSelect,
    onPreview,
    onSourceChange,
    onDraftChange,
    onScanPanel,
    onTranslateOrExtract,
    onApply,
    onToggleSpeak,
    addNotification,
  }) => {
    const [copiedSide, setCopiedSide] = React.useState<"source" | "target" | null>(
      null
    );
    const sourceText = getPanelTrackText(panel, targetScope);
    const scopeLabel = getTrackLabel(targetScope);
    const hasSource = Boolean(sourceText.trim());
    const hasDraft = Boolean(draftText.trim());
    const isBusy = isTranslating || isScanning;

    const charDeltaPct =
      sourceText.length > 0 && draftText.length > 0
        ? Math.round(
            ((draftText.length - sourceText.length) / sourceText.length) * 100
          )
        : 0;

    const trackDots: Array<{ key: TranslationScope; code: string; hasText: boolean }> = [
      { key: "dialogue", code: "D", hasText: Boolean(panel.speech_text?.trim()) },
      { key: "narrator", code: "N", hasText: Boolean(panel.narrative?.trim()) },
      { key: "narrative", code: "S", hasText: Boolean(panel.visual_description?.trim()) },
    ];

    const handleCopy = (
      e: React.MouseEvent,
      side: "source" | "target",
      value: string
    ) => {
      e.stopPropagation();
      if (!value) return;
      navigator.clipboard.writeText(value);
      setCopiedSide(side);
      setTimeout(() => setCopiedSide(null), 1600);
      addNotification?.(
        `Copied scene #${idx + 1} ${side === "source" ? "original" : targetLang} text.`,
        "success"
      );
    };

    return (
      <div
        data-translation-card-idx={idx}
        onClick={onSelect}
        className={`${
          panelsLength === 1
            ? "w-full max-w-[360px] sm:w-[320px] shrink-0 self-stretch"
            : "w-[78vw] max-w-[292px] sm:w-[292px] shrink-0 snap-center self-stretch"
        } group relative rounded-2xl border p-2 flex flex-col justify-between gap-1.5 transition-colors duration-150 select-none outline-none shadow-sm cursor-pointer ${
          isBusy
            ? "border-[#3B82F6]/70 bg-[#161616] ring-1 ring-[#3B82F6]/30 shadow-md"
            : isSelected
            ? "border-[#3B82F6] bg-[#1A1A1A] shadow-md ring-1 ring-[#3B82F6]/35"
            : "border-[#2F2F2F] bg-[#141414] hover:border-neutral-600 hover:bg-[#191919]"
        }`}
      >
        {/* Top Image Thumbnail (Matches StoryboardCard stretch height) */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
            if (panel.image_url) onPreview();
          }}
          className="relative flex-1 min-h-[140px] sm:min-h-[160px] rounded-xl overflow-hidden cursor-pointer select-none bg-[#0A0A0A] border border-[#262626] shadow-inner flex items-center justify-center group/thumb hover:border-neutral-600 transition-colors duration-150"
        >
          <div className="w-full h-full overflow-hidden flex items-center justify-center relative">
            {panel.image_url && (
              <img
                src={panel.image_url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-15 scale-125 pointer-events-none select-none"
              />
            )}
            {panel.image_url ? (
              <img
                src={panel.image_url}
                alt={`Scene #${idx + 1}`}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="relative z-10 w-full h-full object-contain object-center"
              />
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-neutral-600">
                <ImageIcon className="w-6 h-6 opacity-40" />
                <span className="text-[10px] font-mono">No artwork</span>
              </div>
            )}
          </div>

          {/* Index badge */}
          <span
            className={`absolute top-2 left-2 z-20 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold tabular-nums border ${
              isSelected
                ? "bg-[#3B82F6] text-white border-[#60A5FA]/50 shadow-sm"
                : "bg-[#121212]/90 text-neutral-300 border-[#2F2F2F]"
            }`}
          >
            #{idx + 1}
          </span>

          {/* Bottom-left Track Coverage Dots (Dialogue / Narrator / Scene) */}
          <div className="absolute bottom-2 left-2 z-20 flex items-center gap-1">
            {trackDots.map((dot) => {
              const isCurrent = dot.key === targetScope;
              return (
                <span
                  key={dot.key}
                  title={`${getTrackLabel(dot.key)}: ${
                    dot.hasText ? "Has text" : "Empty"
                  }`}
                  className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold leading-none border backdrop-blur-sm ${
                    dot.hasText
                      ? isCurrent
                        ? "bg-[#3B82F6] text-white border-[#60A5FA]/60"
                        : "bg-[#121212]/90 text-[#60A5FA] border-[#3B82F6]/40"
                      : isCurrent
                      ? "bg-[#121212]/90 text-neutral-300 border-[#3B82F6]/40"
                      : "bg-[#0A0A0A]/80 text-neutral-600 border-[#262626]"
                  }`}
                >
                  {dot.code}
                </span>
              );
            })}
          </div>

          {/* Top-right status & expand */}
          <div className="absolute top-2 right-2 z-20 flex items-center gap-1">
            {hasDraft && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#121212]/95 border border-[#3B82F6]/50 text-[9px] font-mono font-bold text-[#60A5FA]">
                Localized
              </span>
            )}
            {panel.image_url && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPreview();
                }}
                title="Expand preview"
                className="p-1.5 rounded-lg bg-[#121212]/90 hover:bg-[#1E1E1E] border border-[#2F2F2F] text-neutral-300 hover:text-white opacity-0 group-hover/thumb:opacity-100 transition-opacity cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Original Script Box (Pure Website Obsidian) */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="rounded-xl border border-[#262626] focus-within:border-[#3B82F6]/50 bg-[#0D0D0D] px-2 py-1.5 space-y-1 shrink-0 transition-colors"
        >
          <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
            <span className="text-neutral-400 font-bold uppercase tracking-wider truncate">
              Original · {scopeLabel}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {panel.image_url && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect();
                    onScanPanel();
                  }}
                  title="Scan text from panel artwork"
                  className="px-1.5 py-0.5 rounded bg-[#181818] hover:bg-[#3B82F6]/20 border border-[#2F2F2F] hover:border-[#3B82F6]/45 text-[9px] text-[#93C5FD] hover:text-white flex items-center gap-1 cursor-pointer disabled:opacity-40 transition-colors"
                >
                  <ScanText
                    className={`w-2.5 h-2.5 ${isScanning ? "animate-pulse" : ""}`}
                  />
                  <span>{isScanning ? "Scanning" : "Scan"}</span>
                </button>
              )}
              {sourceText && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSpeak("source", sourceText);
                    }}
                    title={isSpeakingSource ? "Stop audio" : "Listen to original"}
                    className={`transition-colors cursor-pointer ${
                      isSpeakingSource
                        ? "text-[#3B82F6]"
                        : "text-neutral-500 hover:text-white"
                    }`}
                  >
                    {isSpeakingSource ? (
                      <Square className="w-2.5 h-2.5 fill-current" />
                    ) : (
                      <Volume2 className="w-2.5 h-2.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleCopy(e, "source", sourceText)}
                    className="text-neutral-500 hover:text-white transition-colors cursor-pointer"
                    title="Copy source text"
                  >
                    {copiedSide === "source" ? (
                      <Check className="w-2.5 h-2.5 text-[#60A5FA]" />
                    ) : (
                      <Copy className="w-2.5 h-2.5" />
                    )}
                  </button>
                </>
              )}
              <span className="text-neutral-500 tabular-nums">
                {sourceText.length}c
              </span>
            </div>
          </div>
          <textarea
            rows={2}
            value={sourceText}
            onChange={(e) => onSourceChange(e.target.value)}
            placeholder={`Original ${scopeLabel.toLowerCase()} text (or click Scan)...`}
            {...NO_GRAMMARLY_PROPS}
            className="w-full h-[38px] bg-transparent text-[11px] leading-[1.35] text-neutral-200 placeholder:text-neutral-600 resize-none focus:outline-none font-sans custom-scrollbar"
          />
        </div>

        {/* Localized Target Output Box (Pure Website Obsidian + Blue Accent Border) */}
        <div
          onClick={(e) => e.stopPropagation()}
          className={`rounded-xl border px-2 py-1.5 space-y-1 shrink-0 transition-colors bg-[#111111] focus-within:border-[#3B82F6]/60 ${
            hasDraft ? "border-[#3B82F6]/45" : "border-[#2F2F2F]"
          }`}
        >
          <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
            <span className="text-[#60A5FA] font-bold uppercase tracking-wider truncate">
              {targetLang}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {charDeltaPct !== 0 && (
                <span className="text-[9px] px-1 rounded bg-[#1A1A1A] border border-[#3B82F6]/35 text-[#93C5FD] tabular-nums">
                  {charDeltaPct > 0 ? `+${charDeltaPct}%` : `${charDeltaPct}%`}
                </span>
              )}
              {draftText && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSpeak("target", draftText);
                    }}
                    title={
                      isSpeakingTarget
                        ? "Stop audio preview"
                        : `Listen in ${targetLang}`
                    }
                    className={`transition-colors cursor-pointer ${
                      isSpeakingTarget
                        ? "text-[#3B82F6]"
                        : "text-neutral-400 hover:text-white"
                    }`}
                  >
                    {isSpeakingTarget ? (
                      <Square className="w-2.5 h-2.5 fill-current" />
                    ) : (
                      <Volume2 className="w-2.5 h-2.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleCopy(e, "target", draftText)}
                    className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                    title="Copy localized text"
                  >
                    {copiedSide === "target" ? (
                      <Check className="w-2.5 h-2.5 text-[#60A5FA]" />
                    ) : (
                      <Copy className="w-2.5 h-2.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDraftChange("");
                    }}
                    className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                    title="Clear draft"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {isBusy ? (
            <div className="h-[38px] flex items-center justify-center gap-1.5 text-[11px] font-mono text-[#60A5FA]">
              <Sparkles className="w-3.5 h-3.5 animate-spin" />
              <span>{isScanning ? "Scanning artwork..." : "Translating..."}</span>
            </div>
          ) : (
            <textarea
              rows={2}
              value={draftText}
              onChange={(e) => onDraftChange(e.target.value)}
              placeholder={`${targetLang} localized text...`}
              {...NO_GRAMMARLY_PROPS}
              className="w-full h-[38px] bg-transparent text-[11px] leading-[1.35] text-white placeholder:text-neutral-600 resize-none focus:outline-none font-sans custom-scrollbar"
            />
          )}
        </div>

        {/* Bottom Dual CTA Row */}
        <div className="grid grid-cols-2 gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isBusy || (!hasSource && !panel.image_url)}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
              onTranslateOrExtract();
            }}
            className={`h-8 px-2 rounded-xl border text-[11px] font-sans font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-40 ${
              hasSource
                ? "bg-[#3B82F6] hover:bg-[#2563EB] border-[#60A5FA]/40 text-white"
                : "bg-[#181818] hover:bg-[#3B82F6] border-[#3B82F6]/45 text-[#93C5FD] hover:text-white"
            }`}
          >
            {hasSource ? (
              <Sparkles
                className={`w-3.5 h-3.5 shrink-0 ${
                  isTranslating ? "animate-pulse" : ""
                }`}
              />
            ) : (
              <ScanText
                className={`w-3.5 h-3.5 shrink-0 ${
                  isScanning ? "animate-pulse" : ""
                }`}
              />
            )}
            <span className="truncate">
              {isScanning
                ? "Scanning..."
                : isTranslating
                ? "Working..."
                : hasSource
                ? "Translate"
                : "Scan & Translate"}
            </span>
          </button>

          <button
            type="button"
            disabled={!hasDraft}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
              onApply();
            }}
            className={`h-8 px-2 rounded-xl text-[11px] font-sans font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer active:scale-95 ${
              isAppliedRecently
                ? "bg-[#3B82F6] border-[#60A5FA] text-white"
                : hasDraft
                ? "bg-[#181818] hover:bg-[#3B82F6] border-[#3B82F6]/45 text-[#93C5FD] hover:text-white"
                : "bg-[#121212] border-[#262626] text-neutral-500 opacity-55 cursor-not-allowed"
            }`}
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{isAppliedRecently ? "Applied" : "Apply"}</span>
          </button>
        </div>
      </div>
    );
  }
);

export default TranslationCard;
