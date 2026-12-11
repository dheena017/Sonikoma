import React, { useState, useEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Languages,
  Sparkles,
  Check,
  X,
  Image as ImageIcon,
  MessageSquare,
  Mic,
  Film,
  ScanText,
  Download,
} from "lucide-react";
import { GeneratedPanel } from "@/shared/types";
import * as api from "@/shared/api";
import { fetchWithAuth } from "@/shared/utils";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import CyberSelect from "@/shared/ui/common/CyberSelect";
import EditorHeaderFrame from "@/features/workspace/shell/components/EditorHeaderFrame";
import { HorizontalScrollContainer } from "@/features/workspace/imported-assets/components/ImportedAssetsDeck";
import { TranslationCard } from "@/features/workspace/translation/components/TranslationCard";
import {
  type TranslationScope,
  TRANSLATION_LANGUAGES,
  TRANSLATION_TONE_PRESETS,
  getLanguageBcp47,
  getPanelTrackText,
  applyTrackTextToPanel,
  getTrackLabel,
  getTranslationDraftKey,
} from "@/features/workspace/translation/utils/translationConfig";

interface TranslationStudioPanelProps {
  panels?: GeneratedPanel[];
  setPanels?: React.Dispatch<React.SetStateAction<GeneratedPanel[]>>;
  currentPanelIndex?: number;
  setCurrentPanelIndex?: (idx: number) => void;
  addNotification?: (msg: string, type: any) => void;
  onClose?: () => void;
  onOpenStoryboard?: () => void;
}

type TranslationFilterMode = "all" | "needs_scan" | "untranslated" | "localized";

const SCOPE_TABS: ReadonlyArray<{
  id: TranslationScope;
  label: string;
  icon: typeof MessageSquare;
}> = [
  { id: "dialogue", label: "Dialogue", icon: MessageSquare },
  { id: "narrator", label: "Narrator", icon: Mic },
  { id: "narrative", label: "Scene", icon: Film },
];

/**
 * Pure obsidian-and-blue fixed-height horizontal Translation studio inside
 * the Split Editor pane with zero outer vertical scrolling.
 */
export const TranslationStudioPanel = React.memo(
  ({
    panels = [],
    setPanels = () => {},
    currentPanelIndex,
    setCurrentPanelIndex,
    addNotification,
    onClose,
    onOpenStoryboard,
  }: TranslationStudioPanelProps) => {
    const activeProjectData = useProjectStore(
      (state) => state.activeProjectData
    );
    const storyMemory = useProjectStore((state) => state.storyMemory);
    const updateStoryMemory = useProjectStore((state) => state.updateStoryMemory);
    const storePanels = activeProjectData?.panels || [];
    const safePanels = (
      panels && panels.length > 0
        ? panels
        : Array.isArray(storePanels)
        ? storePanels
        : []
    ) as unknown as GeneratedPanel[];

    const [selectedIdx, setSelectedIdx] = useState<number>(() => {
      if (
        typeof currentPanelIndex === "number" &&
        currentPanelIndex >= 0 &&
        currentPanelIndex < safePanels.length
      ) {
        return currentPanelIndex;
      }
      return 0;
    });

    const [targetLang, setTargetLang] = useState("Spanish");
    const [targetScope, setTargetScope] = useState<TranslationScope>("dialogue");
    const [selectedTone, setSelectedTone] = useState("natural");
    const [filterMode, setFilterMode] = useState<TranslationFilterMode>("all");

    const [draftsByKey, setDraftsByKey] = useState<Record<string, string>>({});
    const [translatingKeys, setTranslatingKeys] = useState<Record<string, boolean>>({});
    const [scanningIndices, setScanningIndices] = useState<Record<number, boolean>>({});
    const [appliedKeys, setAppliedKeys] = useState<Record<string, boolean>>({});
    const [batchTranslating, setBatchTranslating] = useState(false);
    const [batchScanning, setBatchScanning] = useState(false);
    const [batchProgress, setBatchProgress] = useState<{
      current: number;
      total: number;
      mode: "translate" | "scan";
    } | null>(null);
    const [speakingState, setSpeakingState] = useState<{
      idx: number;
      kind: "source" | "target";
    } | null>(null);
    const [previewPanel, setPreviewPanel] = useState<GeneratedPanel | null>(null);

    // Cancel active speech synthesis when unmounting
    useEffect(() => {
      return () => {
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
      };
    }, []);

    // Sync selection from ?idx= URL parameter on open
    useEffect(() => {
      const params = new URLSearchParams(window.location.search);
      const idxVal = params.get("idx");
      if (idxVal !== null) {
        const parsed = parseInt(idxVal, 10);
        if (!isNaN(parsed) && parsed >= 0 && parsed < safePanels.length) {
          setSelectedIdx(parsed);
          setCurrentPanelIndex?.(parsed);
        }
      }
    }, [safePanels.length, setCurrentPanelIndex]);

    // Sync from Editor's external active panel selection
    useEffect(() => {
      if (
        typeof currentPanelIndex === "number" &&
        currentPanelIndex >= 0 &&
        currentPanelIndex < safePanels.length
      ) {
        setSelectedIdx(currentPanelIndex);
      }
    }, [currentPanelIndex, safePanels.length]);

    // Center active card smoothly along horizontal axis without shifting vertical scroll
    useEffect(() => {
      const cardEl = document.querySelector(
        `[data-translation-card-idx="${selectedIdx}"]`
      );
      if (cardEl && typeof (cardEl as HTMLElement).scrollIntoView === "function") {
        (cardEl as HTMLElement).scrollIntoView({
          behavior: "smooth",
          inline: "center",
          block: "nearest",
        });
      }
    }, [selectedIdx]);

    // Close lightbox on Esc key
    useEffect(() => {
      if (!previewPanel) return;
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setPreviewPanel(null);
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [previewPanel]);

    const handleSelectFrame = useCallback(
      (idx: number) => {
        const clamped = Math.max(0, Math.min(idx, safePanels.length - 1));
        setSelectedIdx(clamped);
        setCurrentPanelIndex?.(clamped);
      },
      [safePanels.length, setCurrentPanelIndex]
    );

    const requestTranslation = useCallback(
      async (text: string): Promise<string | null> => {
        const seriesKey = (
          activeProjectData?.project?.title ||
          activeProjectData?.project?.id ||
          ""
        )
          .trim()
          .replace(/\s+/g, "_")
          .toLowerCase();
        const json = await api.runTranslateSkill(fetchWithAuth, {
          text,
          target_lang: targetLang,
          tone: selectedTone,
          series_id: seriesKey || undefined,
          model: localStorage.getItem("ai_comic_model") || undefined,
        });
        const translated =
          json.result?.translated_text || json.translated_text || "";
        if (!json.success || !translated) {
          throw new Error(json.error || "Translation service did not return text.");
        }
        return translated;
      },
      [targetLang, selectedTone, activeProjectData?.project?.id, activeProjectData?.project?.title]
    );

    const scanSinglePanelArtwork = useCallback(
      async (panel: GeneratedPanel, idx: number): Promise<GeneratedPanel | null> => {
        if (!panel?.image_url) {
          addNotification?.(`Scene #${idx + 1} has no artwork to scan.`, "error");
          return null;
        }
        setScanningIndices((prev) => ({ ...prev, [idx]: true }));
        try {
          const res = await api.analyzeImage(fetchWithAuth, {
            url: panel.image_url,
            model: localStorage.getItem("ai_comic_model") || undefined,
            story_memory: storyMemory || undefined,
          });
          if (!res?.success || !res?.analysis) {
            throw new Error(res?.error || "Failed to extract panel script.");
          }
          if (res.story_memory) {
            updateStoryMemory(res.story_memory);
          }

          const updatedFields: Partial<GeneratedPanel> = {
            speech_text: res.analysis.speech_text || panel.speech_text,
            narrative: res.narrative || res.analysis.narrative || panel.narrative,
            visual_description:
              res.analysis.visual_description || panel.visual_description,
            sfx: res.analysis.sfx || panel.sfx,
          };
          const mergedPanel = { ...panel, ...updatedFields };

          if (typeof setPanels === "function") {
            setPanels((prev) =>
              (prev || []).map((p, i) => (i === idx ? { ...p, ...updatedFields } : p))
            );
          }
          addNotification?.(`Extracted script from scene #${idx + 1}.`, "success");
          return mergedPanel;
        } catch (err: any) {
          addNotification?.(
            `Scan failed on scene #${idx + 1}: ${err?.message || "Server error"}`,
            "error"
          );
          return null;
        } finally {
          setScanningIndices((prev) => ({ ...prev, [idx]: false }));
        }
      },
      [storyMemory, updateStoryMemory, setPanels, addNotification]
    );

    const handleSourceChange = useCallback(
      (idx: number, val: string) => {
        if (typeof setPanels !== "function") return;
        setPanels((prev) =>
          (prev || []).map((p, i) =>
            i === idx ? applyTrackTextToPanel(p, targetScope, val) : p
          )
        );
      },
      [setPanels, targetScope]
    );

    const handleTranslateOrExtractCard = useCallback(
      async (panel: GeneratedPanel, idx: number) => {
        let workingPanel = panel;
        let sourceText = getPanelTrackText(workingPanel, targetScope);

        if (!sourceText.trim()) {
          const scanned = await scanSinglePanelArtwork(workingPanel, idx);
          if (!scanned) return;
          workingPanel = scanned;
          sourceText = getPanelTrackText(workingPanel, targetScope);
          if (!sourceText.trim()) {
            addNotification?.(
              `No ${getTrackLabel(targetScope).toLowerCase()} text detected on scene #${idx + 1}.`,
              "info"
            );
            return;
          }
        }

        const key = getTranslationDraftKey(workingPanel, idx, targetScope, targetLang);
        setTranslatingKeys((prev) => ({ ...prev, [key]: true }));
        try {
          const translated = await requestTranslation(sourceText);
          if (translated) {
            setDraftsByKey((prev) => ({ ...prev, [key]: translated }));
            addNotification?.(
              `Translated scene #${idx + 1} to ${targetLang}.`,
              "success"
            );
          }
        } catch (err: any) {
          addNotification?.(
            `Scene #${idx + 1} translation failed: ${err?.message || "Server error"}`,
            "error"
          );
        } finally {
          setTranslatingKeys((prev) => ({ ...prev, [key]: false }));
        }
      },
      [
        targetScope,
        targetLang,
        scanSinglePanelArtwork,
        requestTranslation,
        addNotification,
      ]
    );

    const handleApplyCard = useCallback(
      (panel: GeneratedPanel, idx: number) => {
        const key = getTranslationDraftKey(panel, idx, targetScope, targetLang);
        const draft = draftsByKey[key] || "";
        if (!draft.trim()) return;

        handleSourceChange(idx, draft);
        setAppliedKeys((prev) => ({ ...prev, [key]: true }));
        setTimeout(() => {
          setAppliedKeys((prev) => ({ ...prev, [key]: false }));
        }, 2200);

        addNotification?.(
          `Applied localized ${targetLang} text to scene #${idx + 1}.`,
          "success"
        );
      },
      [targetScope, targetLang, draftsByKey, handleSourceChange, addNotification]
    );

    const handleToggleSpeak = useCallback(
      (idx: number, kind: "source" | "target", text: string) => {
        if (typeof window === "undefined" || !("speechSynthesis" in window)) {
          addNotification?.("Speech synthesis unavailable in this browser.", "error");
          return;
        }
        const isSame = speakingState?.idx === idx && speakingState?.kind === kind;
        window.speechSynthesis.cancel();
        if (isSame) {
          setSpeakingState(null);
          return;
        }
        if (!text.trim()) return;

        const utt = new SpeechSynthesisUtterance(text);
        const langCode = kind === "target" ? getLanguageBcp47(targetLang) : "en-US";
        utt.lang = langCode;
        const voices = window.speechSynthesis.getVoices();
        const shortCode = langCode.split("-")[0].toLowerCase();
        const matchedVoice =
          voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase()) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(shortCode));
        if (matchedVoice) utt.voice = matchedVoice;

        utt.onend = () => setSpeakingState(null);
        utt.onerror = () => setSpeakingState(null);
        setSpeakingState({ idx, kind });
        window.speechSynthesis.speak(utt);
      },
      [speakingState, targetLang, addNotification]
    );

    const handleBatchScanEmpty = useCallback(async () => {
      const emptyIndices = safePanels.reduce<number[]>((acc, p, idx) => {
        if (!getPanelTrackText(p, targetScope).trim() && p?.image_url) {
          acc.push(idx);
        }
        return acc;
      }, []);

      if (emptyIndices.length === 0) {
        addNotification?.("All scenes already contain script text on this track.", "info");
        return;
      }

      setBatchScanning(true);
      setBatchProgress({ current: 0, total: emptyIndices.length, mode: "scan" });
      let scannedCount = 0;

      try {
        for (let i = 0; i < emptyIndices.length; i++) {
          const panelIdx = emptyIndices[i];
          setBatchProgress({
            current: i + 1,
            total: emptyIndices.length,
            mode: "scan",
          });
          const res = await scanSinglePanelArtwork(safePanels[panelIdx], panelIdx);
          if (res) scannedCount++;
        }
        addNotification?.(
          `Extracted text for ${scannedCount} of ${emptyIndices.length} scenes.`,
          scannedCount > 0 ? "success" : "info"
        );
      } finally {
        setBatchScanning(false);
        setBatchProgress(null);
      }
    }, [safePanels, targetScope, scanSinglePanelArtwork, addNotification]);

    const handleBatchTranslate = useCallback(async () => {
      if (!safePanels.length) return;
      setBatchTranslating(true);
      setBatchProgress({ current: 0, total: safePanels.length, mode: "translate" });
      let successCount = 0;

      try {
        for (let i = 0; i < safePanels.length; i++) {
          const panel = safePanels[i];
          setBatchProgress({
            current: i + 1,
            total: safePanels.length,
            mode: "translate",
          });
          const sourceText = getPanelTrackText(panel, targetScope);
          if (!sourceText.trim()) continue;

          const key = getTranslationDraftKey(panel, i, targetScope, targetLang);
          setTranslatingKeys((prev) => ({ ...prev, [key]: true }));
          try {
            const translated = await requestTranslation(sourceText);
            if (translated) {
              successCount++;
              setDraftsByKey((prev) => ({ ...prev, [key]: translated }));
            }
          } catch (err) {
            console.error(`Batch item ${i} translation failed:`, err);
          } finally {
            setTranslatingKeys((prev) => ({ ...prev, [key]: false }));
          }
        }

        addNotification?.(
          `Translated ${successCount} of ${safePanels.length} scenes into ${targetLang}.`,
          successCount > 0 ? "success" : "info"
        );
      } finally {
        setBatchTranslating(false);
        setBatchProgress(null);
      }
    }, [safePanels, targetScope, targetLang, requestTranslation, addNotification]);

    const metrics = useMemo(() => {
      const readyIndices: number[] = [];
      let emptySourceCount = 0;
      let untranslatedWithTextCount = 0;

      safePanels.forEach((panel, idx) => {
        const src = getPanelTrackText(panel, targetScope).trim();
        const key = getTranslationDraftKey(panel, idx, targetScope, targetLang);
        const hasDraft = Boolean(draftsByKey[key]?.trim());
        if (!src) emptySourceCount++;
        if (hasDraft) readyIndices.push(idx);
        else if (src) untranslatedWithTextCount++;
      });

      const pct =
        safePanels.length > 0
          ? Math.round((readyIndices.length / safePanels.length) * 100)
          : 0;

      return {
        readyIndices,
        emptySourceCount,
        untranslatedWithTextCount,
        pct,
      };
    }, [safePanels, targetScope, targetLang, draftsByKey]);

    const visibleItems = useMemo(() => {
      return safePanels
        .map((panel, idx) => ({ panel, idx }))
        .filter(({ panel, idx }) => {
          const src = getPanelTrackText(panel, targetScope).trim();
          const key = getTranslationDraftKey(panel, idx, targetScope, targetLang);
          const hasDraft = Boolean(draftsByKey[key]?.trim());

          if (filterMode === "needs_scan") return !src;
          if (filterMode === "untranslated") return Boolean(src) && !hasDraft;
          if (filterMode === "localized") return hasDraft;
          return true;
        });
    }, [safePanels, targetScope, targetLang, draftsByKey, filterMode]);

    const handleApplyAllReady = useCallback(() => {
      if (metrics.readyIndices.length === 0 || typeof setPanels !== "function") {
        return;
      }
      setPanels((prev) =>
        (prev || []).map((p, idx) => {
          const key = getTranslationDraftKey(p, idx, targetScope, targetLang);
          const draft = draftsByKey[key];
          return draft && draft.trim()
            ? applyTrackTextToPanel(p, targetScope, draft)
            : p;
        })
      );
      addNotification?.(
        `Applied ${metrics.readyIndices.length} localized scene(s) to Storyboard.`,
        "success"
      );
    }, [
      metrics.readyIndices.length,
      setPanels,
      targetScope,
      targetLang,
      draftsByKey,
      addNotification,
    ]);

    const handleExportScript = useCallback(() => {
      const lines = safePanels.map((panel, idx) => {
        const src = getPanelTrackText(panel, targetScope).trim();
        const key = getTranslationDraftKey(panel, idx, targetScope, targetLang);
        const dst = (draftsByKey[key] || "").trim();
        return `Scene #${idx + 1}\nOriginal (${getTrackLabel(targetScope)}): ${
          src || "—"
        }\n${targetLang}: ${dst || "—"}\n`;
      });
      const blob = new Blob([lines.join("\n")], {
        type: "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sonikoma-${targetScope}-${targetLang.toLowerCase()}-script.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      addNotification?.(`Exported ${targetLang} script file.`, "success");
    }, [safePanels, targetScope, targetLang, draftsByKey, addNotification]);

    const headerLeft = (
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
        <div className="h-8 w-8 rounded-xl bg-[#3B82F6] flex items-center justify-center shrink-0 shadow-md">
          <Languages className="h-4 w-4 text-white" />
        </div>
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <h3 className="text-xs sm:text-sm font-black text-white uppercase tracking-[0.16em] font-mono truncate">
            Translate
          </h3>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-[10px] font-bold text-blue-400 font-mono shrink-0 tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
            {metrics.readyIndices.length}/{safePanels.length} Ready
          </span>
        </div>
      </div>
    );

    const headerRight = (
      <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0">
        {/* Track Segmented Control */}
        <div className="flex items-center p-0.5 rounded-xl bg-[#141414] border border-[#2F2F2F] shrink-0">
          {SCOPE_TABS.map(({ id, label, icon: Icon }) => {
            const active = targetScope === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTargetScope(id)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-sans font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                  active
                    ? "bg-[#3B82F6] text-white shadow-sm"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Language Picker */}
        <CyberSelect
          value={targetLang}
          onChange={setTargetLang}
          size="sm"
          variant="blue"
          searchable
          minDropdownWidth={260}
          className="w-[116px] sm:w-[132px] shrink-0"
          options={TRANSLATION_LANGUAGES.map((l) => ({
            value: l.value,
            label: l.label,
            description: l.description,
          }))}
          ariaLabel="Target Language"
        />

        {/* Tone Picker */}
        <CyberSelect
          value={selectedTone}
          onChange={setSelectedTone}
          size="sm"
          variant="blue"
          minDropdownWidth={230}
          className="hidden md:block w-[106px] sm:w-[118px] shrink-0"
          options={TRANSLATION_TONE_PRESETS.map((t) => ({
            value: t.id,
            label: t.label,
            description: t.hint,
          }))}
          ariaLabel="Translation Tone"
        />

        {/* Translate All CTA */}
        <button
          type="button"
          onClick={handleBatchTranslate}
          disabled={batchTranslating || batchScanning || safePanels.length === 0}
          className="h-8 px-3 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 border border-[#60A5FA]/40 text-white text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
        >
          <Sparkles
            className={`w-3.5 h-3.5 shrink-0 ${batchTranslating ? "animate-spin" : ""}`}
          />
          <span>
            {batchTranslating && batchProgress?.mode === "translate"
              ? `${batchProgress.current}/${batchProgress.total}`
              : `Translate All`}
          </span>
        </button>

        {/* Apply All Drafts */}
        {metrics.readyIndices.length > 0 && (
          <button
            type="button"
            onClick={handleApplyAllReady}
            className="h-8 px-2.5 rounded-xl bg-[#181818] hover:bg-[#3B82F6] border border-[#3B82F6]/45 text-[#93C5FD] hover:text-white text-[11px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95 shrink-0"
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>Apply All ({metrics.readyIndices.length})</span>
          </button>
        )}

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Back to Storyboard"
            className="h-8 w-8 rounded-xl bg-[#181818] hover:bg-[#242424] border border-[#2F2F2F] text-neutral-400 hover:text-white flex items-center justify-center transition-all cursor-pointer active:scale-95 shrink-0 lg:hidden"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );

    const headerBottom = safePanels.length > 0 && (
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        {/* Scene Filter Pills */}
        <div className="flex items-center gap-1 flex-wrap">
          {(
            [
              { id: "all", label: `All (${safePanels.length})` },
              { id: "needs_scan", label: `No Text (${metrics.emptySourceCount})` },
              {
                id: "untranslated",
                label: `Pending (${metrics.untranslatedWithTextCount})`,
              },
              { id: "localized", label: `Done (${metrics.readyIndices.length})` },
            ] as const
          ).map((f) => {
            const active = filterMode === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`px-2 py-1 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#3B82F6]/15 border-[#3B82F6]/50 text-[#93C5FD] font-bold"
                    : "bg-[#121212] border-[#262626] text-neutral-400 hover:text-white hover:border-[#333333]"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Utility Actions + Progress Bar */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-[10px] text-neutral-400">
            <div className="w-20 h-1.5 rounded-full bg-[#0A0A0A] border border-[#262626] overflow-hidden">
              <div
                className="h-full bg-[#3B82F6] transition-all duration-300"
                style={{ width: `${metrics.pct}%` }}
              />
            </div>
            <span className="tabular-nums text-[#60A5FA]">{metrics.pct}%</span>
          </div>

          {metrics.emptySourceCount > 0 && (
            <button
              type="button"
              disabled={batchScanning || batchTranslating}
              onClick={handleBatchScanEmpty}
              title="Extract dialogue, narrator & scene text from empty panels using Vision AI"
              className="h-7 px-2.5 rounded-lg bg-[#141414] hover:bg-[#1E1E1E] border border-[#2F2F2F] hover:border-[#3B82F6]/45 text-[#93C5FD] hover:text-white flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40"
            >
              <ScanText
                className={`w-3 h-3 ${batchScanning ? "animate-pulse" : ""}`}
              />
              <span>
                {batchScanning && batchProgress?.mode === "scan"
                  ? `Scanning ${batchProgress.current}/${batchProgress.total}`
                  : `Scan Missing (${metrics.emptySourceCount})`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportScript}
            title={`Download ${targetLang} bilingual script (.txt)`}
            className="h-7 px-2.5 rounded-lg bg-[#141414] hover:bg-[#1E1E1E] border border-[#2F2F2F] hover:border-[#3B82F6]/45 text-neutral-300 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Download className="w-3 h-3 text-[#60A5FA]" />
            <span>Export Script</span>
          </button>
        </div>
      </div>
    );

    return (
      <>
        <div className="w-full min-w-0 lg:flex-1 lg:min-h-0 rounded-2xl border border-[#2F2F2F] bg-[#121212] p-2 space-y-2 transition-all relative shadow-xl flex flex-col overflow-hidden text-left">
          <EditorHeaderFrame
            left={headerLeft}
            right={headerRight}
            bottom={headerBottom || undefined}
          />

          {safePanels.length === 0 ? (
            <div className="flex-1 min-h-[240px] rounded-xl bg-[#0E0E0E]/70 border border-[#2F2F2F]/80 flex flex-col items-center justify-center text-center p-6">
              <div className="w-11 h-11 rounded-2xl bg-[#181818] border border-[#2F2F2F] flex items-center justify-center text-[#3B82F6] mb-3">
                <Languages className="w-5 h-5" />
              </div>
              <h4 className="text-sm font-bold text-white font-sans mb-1">
                No Storyboard Scenes Loaded
              </h4>
              <p className="text-xs text-neutral-400 max-w-md mx-auto leading-relaxed mb-4">
                Add panels from Imported Assets to your Storyboard first to
                translate dialogue, narrator lines, and scene prompts.
              </p>
              {(onOpenStoryboard || onClose) && (
                <button
                  type="button"
                  onClick={onOpenStoryboard || onClose}
                  className="px-4 h-8 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] border border-[#60A5FA]/40 text-white text-xs font-sans font-semibold transition-all cursor-pointer active:scale-95"
                >
                  Back to Storyboard
                </button>
              )}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="flex-1 min-h-[200px] rounded-xl bg-[#0E0E0E]/70 border border-[#2F2F2F]/80 flex flex-col items-center justify-center text-center p-6 space-y-2.5">
              <p className="text-xs font-mono text-neutral-400">
                No scenes match the current filter.
              </p>
              <button
                type="button"
                onClick={() => setFilterMode("all")}
                className="px-3 h-7 rounded-lg bg-[#181818] hover:bg-[#242424] border border-[#3B82F6]/45 text-xs font-mono text-[#93C5FD] hover:text-white cursor-pointer"
              >
                Show All Scenes ({safePanels.length})
              </button>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <HorizontalScrollContainer>
                {visibleItems.map(({ panel, idx }) => {
                  const key = getTranslationDraftKey(
                    panel,
                    idx,
                    targetScope,
                    targetLang
                  );
                  return (
                    <TranslationCard
                      key={`${panel?.id ?? "panel"}-${idx}`}
                      panel={panel}
                      idx={idx}
                      panelsLength={visibleItems.length}
                      isSelected={idx === selectedIdx}
                      isTranslating={Boolean(translatingKeys[key])}
                      isScanning={Boolean(scanningIndices[idx])}
                      isSpeakingSource={
                        speakingState?.idx === idx &&
                        speakingState?.kind === "source"
                      }
                      isSpeakingTarget={
                        speakingState?.idx === idx &&
                        speakingState?.kind === "target"
                      }
                      isAppliedRecently={Boolean(appliedKeys[key])}
                      targetLang={targetLang}
                      targetScope={targetScope}
                      draftText={draftsByKey[key] || ""}
                      onSelect={() => handleSelectFrame(idx)}
                      onPreview={() => setPreviewPanel(panel)}
                      onSourceChange={(val) => handleSourceChange(idx, val)}
                      onDraftChange={(val) =>
                        setDraftsByKey((prev) => ({ ...prev, [key]: val }))
                      }
                      onScanPanel={() => {
                        void scanSinglePanelArtwork(panel, idx);
                      }}
                      onTranslateOrExtract={() => {
                        void handleTranslateOrExtractCard(panel, idx);
                      }}
                      onApply={() => handleApplyCard(panel, idx)}
                      onToggleSpeak={(kind, text) =>
                        handleToggleSpeak(idx, kind, text)
                      }
                      addNotification={addNotification}
                    />
                  );
                })}
              </HorizontalScrollContainer>
            </div>
          )}
        </div>

        {/* Full-screen Panel Lightbox */}
        {previewPanel &&
          previewPanel.image_url &&
          createPortal(
            <div
              className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-8"
              data-modal="true"
            >
              <div
                className="absolute inset-0 bg-black/90 backdrop-blur-xl"
                onClick={() => setPreviewPanel(null)}
              />
              <div
                className="relative z-10 w-full max-w-5xl bg-[#121212] border border-[#2F2F2F] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-3 border-b border-[#262626] bg-[#141414] flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2.5">
                    <span className="p-1.5 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] text-[#3B82F6]">
                      <ImageIcon className="w-3.5 h-3.5" />
                    </span>
                    <p className="text-xs font-bold text-[#E5E5E5] font-mono">
                      SCENE #{safePanels.indexOf(previewPanel) + 1} — FULL
                      PREVIEW
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewPanel(null)}
                    className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-[#222222] transition-colors cursor-pointer"
                    title="Close (Esc)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 min-h-0 bg-[#0A0A0A] flex items-center justify-center p-4 overflow-hidden">
                  <img
                    src={previewPanel.image_url}
                    alt="Panel full preview"
                    className="max-h-[min(70vh,700px)] w-auto max-w-full object-contain rounded-xl border border-[#262626]"
                  />
                </div>
              </div>
            </div>,
            document.body
          )}
      </>
    );
  }
);

export default TranslationStudioPanel;
