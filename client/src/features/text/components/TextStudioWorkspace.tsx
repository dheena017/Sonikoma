import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Film,
  Image as ImageIcon,
  Languages,
  Layers,
  Loader2,
  PaintBucket,
  Plus,
  ScanText,
  Sparkles,
  Subtitles,
  Trash2,
  Type,
  Upload,
  Wand2,
} from "lucide-react";
import * as textApi from "@/shared/api/client/text";
import {
  MetadataPackageResult,
  OcrTextBlock,
  ScriptBeatItem,
  SeriesGlossaryData,
  SubtitleSegmentItem,
  TextLayerTab,
} from "@/features/text/types";

interface TextStudioWorkspaceProps {
  panels?: any[];
  setPanels?: (panels: any) => void;
  projectId?: string | null;
  seriesTitle?: string | null;
  fetchWithInterceptor?: any;
  addNotification?: (
    msg: string,
    type?: "success" | "error" | "info" | "warning"
  ) => void;
  embedded?: boolean;
}

const LAYER_TABS: {
  id: TextLayerTab;
  step: string;
  label: string;
  sub: string;
  icon: React.ElementType;
}[] = [
  { id: "ocr", step: "L1", label: "OCR Extract", sub: "RapidOCR / Vision", icon: ScanText },
  { id: "translation", step: "L2", label: "Translate & Glossary", sub: "Gemini / Groq / Mistral", icon: Languages },
  { id: "scriptwriting", step: "L3", label: "Script & Pacing", sub: "Director Tags & TTS Shape", icon: FileText },
  { id: "typesetting", step: "L4", label: "Bubble Typeset", sub: "OpenCV Clean + Pillow", icon: PaintBucket },
  { id: "subtitles", step: "L5", label: "Captions (.ass)", sub: "PySubs2 + Whisper / Beat", icon: Subtitles },
  { id: "metadata", step: "L6", label: "Packaging", sub: "Titles <60c & Chapters", icon: Sparkles },
];

const EMPTY_GLOSSARY = (seriesId: string): SeriesGlossaryData => ({
  series_id: seriesId,
  character_names: {},
  locations: {},
  power_ranks: {},
  pronouns: {},
  custom_terms: {},
});

const defaultFetch = (input: RequestInfo | URL, init?: RequestInit) =>
  fetch(input, init);

export default function TextStudioWorkspace({
  panels = [],
  setPanels,
  projectId,
  seriesTitle,
  fetchWithInterceptor,
  addNotification,
  embedded = false,
}: TextStudioWorkspaceProps) {
  const fetcher = fetchWithInterceptor || defaultFetch;
  const notify = (msg: string, type: "success" | "error" | "info" | "warning" = "info") => {
    addNotification?.(msg, type);
  };

  const [activeLayer, setActiveLayer] = useState<TextLayerTab>("ocr");
  const [statusData, setStatusData] = useState<any>(null);

  // Layer 1: OCR State
  const [ocrImageUrl, setOcrImageUrl] = useState<string>(
    panels?.[0]?.image_url || panels?.[0]?.original_image_url || ""
  );
  const [ocrEngine, setOcrEngine] = useState<string>("rapidocr-onnxruntime");
  const [ocrDirection, setOcrDirection] = useState<string>("vertical_webtoon");
  const [ocrConfidence, setOcrConfidence] = useState<number>(0.35);
  const [ocrBlocks, setOcrBlocks] = useState<OcrTextBlock[]>([]);
  const [ocrCombinedText, setOcrCombinedText] = useState<string>("");
  const [ocrBusy, setOcrBusy] = useState(false);
  const ocrFileRef = useRef<HTMLInputElement>(null);

  // Layer 2: Translation & Persistent Glossary
  const [seriesKey, setSeriesKey] = useState<string>(
    () => (seriesTitle || projectId || "default_series").trim().replace(/\s+/g, "_").toLowerCase()
  );
  const [glossary, setGlossary] = useState<SeriesGlossaryData>(() =>
    EMPTY_GLOSSARY((seriesTitle || projectId || "default_series").trim().replace(/\s+/g, "_").toLowerCase())
  );
  const [glossaryCategory, setGlossaryCategory] =
    useState<keyof Omit<SeriesGlossaryData, "series_id">>("character_names");
  const [newTermSrc, setNewTermSrc] = useState("");
  const [newTermDst, setNewTermDst] = useState("");
  const [glossarySaving, setGlossarySaving] = useState(false);

  const [translateInput, setTranslateInput] = useState("");
  const [translateLang, setTranslateLang] = useState("English");
  const [translateTone, setTranslateTone] = useState("natural");
  const [translateModel, setTranslateModel] = useState("gemini-2.5-flash");
  const [translatedText, setTranslatedText] = useState("");
  const [translatedLines, setTranslatedLines] = useState<string[]>([]);
  const [translateBusy, setTranslateBusy] = useState(false);

  // Layer 3: Scriptwriting & Shaper
  const [scriptTitle, setScriptTitle] = useState(seriesTitle || "Solo Awakening Ch. 1");
  const [scriptGenre, setScriptGenre] = useState("Action Fantasy");
  const [scriptStyle, setScriptStyle] = useState<"hook_recap" | "dramatic" | "concise">("hook_recap");
  const [scriptModel, setScriptModel] = useState("gemini-2.5-flash");
  const [scriptDraft, setScriptDraft] = useState(
    "[scene:suspense] Ch. 1 begins with an impossible betrayal inside the Lv. 99 dungeon gate.\n[pause:0.6]\n[scene:narrator] Nobody believed the weakest hunter could survive another second."
  );
  const [scriptBeats, setScriptBeats] = useState<ScriptBeatItem[]>([]);
  const [scriptDuration, setScriptDuration] = useState(0);
  const [scriptBusy, setScriptBusy] = useState(false);

  // Layer 4: Bubble Typesetting
  const [typesetImageUrl, setTypesetImageUrl] = useState<string>(
    panels?.[0]?.image_url || panels?.[0]?.original_image_url || ""
  );
  const [typesetLinesInput, setTypesetLinesInput] = useState("");
  const [typesetFont, setTypesetFont] = useState("comicbd");
  const [typesetMaxSize, setTypesetMaxSize] = useState(34);
  const [typesetMinSize, setTypesetMinSize] = useState(11);
  const [typesetPadding, setTypesetPadding] = useState(10);
  const [typesetResultUrl, setTypesetResultUrl] = useState("");
  const [typesetBusy, setTypesetBusy] = useState(false);
  const [availableFonts, setAvailableFonts] = useState<any[]>([]);

  // Layer 5: Subtitles (.srt / .ass Karaoke) & Burn-in
  const [subSyncMode, setSubSyncMode] = useState<
    "zero-ram-beat-sync" | "groq-whisper-large-v3" | "faster-whisper-tiny-int8"
  >("zero-ram-beat-sync");
  const [subAudioUrl, setSubAudioUrl] = useState("");
  const [subFontName, setSubFontName] = useState("Arial");
  const [subFontSize, setSubFontSize] = useState(54);
  const [subPrimaryColor, setSubPrimaryColor] = useState("#FFFFFF");
  const [subHighlightColor, setSubHighlightColor] = useState("#FFD400");
  const [subAspectRatio, setSubAspectRatio] = useState<"16:9" | "9:16" | "1:1">("16:9");
  const [subBoxBg, setSubBoxBg] = useState(false);
  const [subKaraoke, setSubKaraoke] = useState(true);
  const [subResult, setSubResult] = useState<{
    ass_url?: string;
    srt_url?: string;
    ass_preview?: string;
    srt_preview?: string;
    segments?: SubtitleSegmentItem[];
    engine?: string;
  } | null>(null);
  const [subBusy, setSubBusy] = useState(false);
  const [burnVideoUrl, setBurnVideoUrl] = useState("");
  const [burnedVideoUrl, setBurnedVideoUrl] = useState("");
  const [burnBusy, setBurnBusy] = useState(false);

  // Layer 6: Packaging & Metadata
  const [metaCredits, setMetaCredits] = useState("Music: Made with ElevenMusic");
  const [metaIsShort, setMetaIsShort] = useState(false);
  const [metaResult, setMetaResult] = useState<MetadataPackageResult | null>(null);
  const [metaBusy, setMetaBusy] = useState(false);

  const loadStatusAndFonts = async () => {
    try {
      const [st, fn] = await Promise.all([
        textApi.getTextStudioStatus(fetcher),
        textApi.getTypesetFonts(fetcher),
      ]);
      if (st?.success) setStatusData(st.layers);
      if (fn?.success && Array.isArray(fn.fonts)) setAvailableFonts(fn.fonts);
    } catch {
      // ignore initial offline probe error
    }
  };

  useEffect(() => {
    loadStatusAndFonts();
  }, []);

  useEffect(() => {
    if (!ocrImageUrl && panels?.[0]?.image_url) {
      setOcrImageUrl(panels[0].image_url);
    }
    if (!typesetImageUrl && panels?.[0]?.image_url) {
      setTypesetImageUrl(panels[0].image_url);
    }
  }, [panels]);

  const panelChoices = useMemo(
    () =>
      (panels || []).map((p, idx) => ({
        id: p.id || idx + 1,
        label: `Panel #${idx + 1}`,
        image_url: p.image_url || p.original_image_url || p.url || "",
        speech_text: p.speech_text || "",
      })),
    [panels]
  );

  // ── Layer 1 Handlers ────────────────────────────────────────────────────────
  const handleRunOcr = async () => {
    if (!ocrImageUrl.trim()) {
      notify("Provide or select a comic panel image URL first.", "warning");
      return;
    }
    setOcrBusy(true);
    try {
      const res = await textApi.extractPanelOcr(fetcher, {
        image_url: ocrImageUrl.trim(),
        engine: ocrEngine,
        reading_direction: ocrDirection,
        min_confidence: ocrConfidence,
      });
      setOcrBlocks(res.blocks || []);
      setOcrCombinedText(res.combined_text || "");
      notify(`Extracted ${res.blocks?.length || 0} text blocks via ${res.engine}.`, "success");
    } catch (e: any) {
      notify(e?.message || "OCR extraction failed.", "error");
    } finally {
      setOcrBusy(false);
    }
  };

  const handleUploadOcr = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrBusy(true);
    try {
      const res = await textApi.uploadPanelOcr(fetcher, file, {
        engine: ocrEngine,
        reading_direction: ocrDirection,
        min_confidence: ocrConfidence,
      });
      setOcrBlocks(res.blocks || []);
      setOcrCombinedText(res.combined_text || "");
      notify(`Extracted ${res.blocks?.length || 0} blocks from ${file.name}.`, "success");
    } catch (err: any) {
      notify(err?.message || "OCR file upload failed.", "error");
    } finally {
      setOcrBusy(false);
      e.target.value = "";
    }
  };

  // ── Layer 2 Handlers ────────────────────────────────────────────────────────
  const handleLoadGlossary = async () => {
    try {
      const res = await textApi.getSeriesGlossary(fetcher, seriesKey);
      if (res?.success) {
        setGlossary({
          series_id: seriesKey,
          character_names: res.character_names || {},
          locations: res.locations || {},
          power_ranks: res.power_ranks || {},
          pronouns: res.pronouns || {},
          custom_terms: res.custom_terms || {},
        });
        notify(`Loaded glossary for '${seriesKey}'.`, "info");
      }
    } catch {
      notify("Could not load series glossary.", "error");
    }
  };

  const handleSaveGlossary = async (nextGlossary: SeriesGlossaryData = glossary) => {
    setGlossarySaving(true);
    try {
      const res = await textApi.saveSeriesGlossary(fetcher, seriesKey, {
        ...nextGlossary,
        series_id: seriesKey,
      });
      if (res?.success) {
        setGlossary(nextGlossary);
        notify(`Saved persistent glossary for '${seriesKey}'.`, "success");
      }
    } catch (e: any) {
      notify(e?.message || "Failed to save glossary.", "error");
    } finally {
      setGlossarySaving(false);
    }
  };

  const handleAddGlossaryEntry = () => {
    const src = newTermSrc.trim();
    const dst = newTermDst.trim();
    if (!src || !dst) return;
    const updated: SeriesGlossaryData = {
      ...glossary,
      [glossaryCategory]: {
        ...glossary[glossaryCategory],
        [src]: dst,
      },
    };
    setGlossary(updated);
    setNewTermSrc("");
    setNewTermDst("");
    handleSaveGlossary(updated);
  };

  const handleRemoveGlossaryEntry = (cat: keyof Omit<SeriesGlossaryData, "series_id">, key: string) => {
    const copy = { ...glossary[cat] };
    delete copy[key];
    const updated = { ...glossary, [cat]: copy };
    setGlossary(updated);
    handleSaveGlossary(updated);
  };

  const handleRunTranslate = async () => {
    const srcLines = translateInput
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (srcLines.length === 0) {
      notify("Enter dialogue lines or send OCR text to translate.", "warning");
      return;
    }
    setTranslateBusy(true);
    try {
      if (srcLines.length > 1) {
        const res = await textApi.translateTextWithGlossary(fetcher, {
          lines: srcLines.map((t, i) => ({ id: i + 1, text: t })),
          target_lang: translateLang,
          tone: translateTone,
          series_id: seriesKey,
          model: translateModel,
        });
        const locArr = (res.lines || []).map((l: any) => l.translated_text || "");
        setTranslatedLines(locArr);
        setTranslatedText(locArr.join("\n"));
      } else {
        const res = await textApi.translateTextWithGlossary(fetcher, {
          text: srcLines[0],
          target_lang: translateLang,
          tone: translateTone,
          series_id: seriesKey,
          model: translateModel,
        });
        setTranslatedLines([res.translated_text || ""]);
        setTranslatedText(res.translated_text || "");
      }
      notify(`Translated ${srcLines.length} line(s) into ${translateLang} (${translateModel}).`, "success");
    } catch (e: any) {
      notify(e?.message || "Translation failed.", "error");
    } finally {
      setTranslateBusy(false);
    }
  };

  // ── Layer 3 Handlers ────────────────────────────────────────────────────────
  const handleGenerateScript = async (useAi: boolean) => {
    setScriptBusy(true);
    try {
      const panelInputs =
        panels && panels.length > 0
          ? panels.map((p, idx) => ({
              id: p.id || idx + 1,
              speech_text: p.speech_text || "",
              visual_description: p.visual_description || "",
              narrative: p.narrative || "",
              emotion: p.emotion || "normal",
            }))
          : ocrCombinedText
              .split("\n")
              .filter(Boolean)
              .map((line, i) => ({ id: i + 1, speech_text: line }));

      const fallbackPanels =
        panelInputs.length > 0
          ? panelInputs
          : [{ id: 1, speech_text: scriptDraft, visual_description: "Hero confronts the towering gate guardian." }];

      const res = await textApi.generateTextRecapScript(fetcher, {
        title: scriptTitle,
        genre: scriptGenre,
        series_id: seriesKey,
        panels: fallbackPanels,
        style: scriptStyle,
        include_director_tags: true,
        shape_for_tts: true,
        use_ai: useAi,
        model: scriptModel,
      });
      if (res?.shaped_script) setScriptDraft(res.shaped_script);
      setScriptBeats(res?.beats || []);
      setScriptDuration(res?.total_duration_sec || 0);
      notify(`Script generated (${res?.beat_count || 0} TTS-shaped beats).`, "success");
    } catch (e: any) {
      notify(e?.message || "Script generation failed.", "error");
    } finally {
      setScriptBusy(false);
    }
  };

  const handleShapeScript = async () => {
    if (!scriptDraft.trim()) return;
    setScriptBusy(true);
    try {
      const res = await textApi.shapeTextScript(fetcher, { script: scriptDraft });
      setScriptDraft(res.shaped_script || scriptDraft);
      setScriptBeats(res.beats || []);
      setScriptDuration(res.total_duration_sec || 0);
      notify(`Shaped ${res.beat_count || 0} beats for Kokoro-82M (${res.total_duration_sec}s est.).`, "success");
    } catch (e: any) {
      notify(e?.message || "Script shaping failed.", "error");
    } finally {
      setScriptBusy(false);
    }
  };

  const insertDirectorTag = (tag: string) => {
    setScriptDraft((prev) => `${prev.trimEnd()}\n${tag} `);
  };

  // ── Layer 4 Handlers ────────────────────────────────────────────────────────
  const handleRunTypeset = async (cleanOnly = false) => {
    if (!typesetImageUrl.trim()) {
      notify("Select or enter a comic panel image URL first.", "warning");
      return;
    }
    setTypesetBusy(true);
    try {
      const lines = (typesetLinesInput || translatedText)
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const boxesPayload = ocrBlocks
        .filter((b) => typeof b.x === "number" && typeof b.width === "number")
        .map((b, idx) => ({
          x: b.x!,
          y: b.y!,
          width: b.width!,
          height: b.height!,
          translated_text: lines[idx] || "",
          fill_mode: "auto",
        }));

      const res = await textApi.cleanAndTypesetPanelImage(fetcher, {
        image_url: typesetImageUrl.trim(),
        boxes: boxesPayload,
        translated_lines: lines,
        font_name: typesetFont,
        max_font_size: typesetMaxSize,
        min_font_size: typesetMinSize,
        padding_px: typesetPadding,
        clean_only: cleanOnly,
      });
      setTypesetResultUrl(res.image_url || res.url || "");
      notify(`Processed ${res.bubbles_processed || 0} speech bubbles.`, "success");
    } catch (e: any) {
      notify(e?.message || "Bubble typesetting failed.", "error");
    } finally {
      setTypesetBusy(false);
    }
  };

  // ── Layer 5 Handlers ────────────────────────────────────────────────────────
  const handleGenerateSubtitles = async () => {
    setSubBusy(true);
    try {
      const payload: any = {
        sync_mode: subSyncMode,
        format: "both",
        font_name: subFontName,
        font_size: subFontSize,
        primary_color: subPrimaryColor,
        highlight_color: subHighlightColor,
        aspect_ratio: subAspectRatio,
        box_background: subBoxBg,
        karaoke_highlight: subKaraoke,
      };
      if (subSyncMode === "zero-ram-beat-sync") {
        if (scriptBeats.length > 0) {
          payload.beats = scriptBeats.map((b) => ({
            text: b.text,
            duration_sec: b.duration_sec,
            scene_tag: b.scene_tag,
          }));
        } else {
          payload.script_text = scriptDraft;
        }
      } else {
        payload.audio_url = subAudioUrl.trim();
      }
      const res = await textApi.generateTextSubtitles(fetcher, payload);
      setSubResult(res);
      notify(`Generated ${res.segment_count || 0} captions via ${res.engine}.`, "success");
    } catch (e: any) {
      notify(e?.message || "Subtitle generation failed.", "error");
    } finally {
      setSubBusy(false);
    }
  };

  const handleBurnSubtitles = async () => {
    const subUrl = subResult?.ass_url || subResult?.srt_url;
    if (!burnVideoUrl.trim() || !subUrl) {
      notify("Generate .ass/.srt captions and enter a video URL first.", "warning");
      return;
    }
    setBurnBusy(true);
    try {
      const res = await textApi.burnTextSubtitlesIntoVideo(fetcher, {
        video_url: burnVideoUrl.trim(),
        subtitle_url: subUrl,
      });
      setBurnedVideoUrl(res.video_url || "");
      notify("Burned captions directly into MP4 via FFmpeg.", "success");
    } catch (e: any) {
      notify(e?.message || "Subtitle burn-in failed.", "error");
    } finally {
      setBurnBusy(false);
    }
  };

  // ── Layer 6 Handlers ────────────────────────────────────────────────────────
  const handlePackageMetadata = async (useAi: boolean) => {
    setMetaBusy(true);
    try {
      const res = await textApi.generateTextPackagingMetadata(fetcher, {
        title: scriptTitle,
        genre: scriptGenre,
        script_text: scriptDraft,
        beat_cursors: scriptBeats,
        credits: metaCredits
          .split("\n")
          .map((c) => c.trim())
          .filter(Boolean),
        is_short: metaIsShort,
        use_ai: useAi,
      });
      setMetaResult(res);
      notify("Generated <=60c YouTube titles, thumbnail text & chapters.", "success");
    } catch (e: any) {
      notify(e?.message || "Metadata packaging failed.", "error");
    } finally {
      setMetaBusy(false);
    }
  };

  const copyText = (val: string, label = "Copied") => {
    navigator.clipboard.writeText(val);
    notify(`${label} copied to clipboard.`, "info");
  };

  return (
    <div
      className={`w-full flex flex-col gap-4 text-left ${
        embedded ? "p-3 sm:p-4" : "p-4 sm:p-6 max-w-7xl mx-auto"
      }`}
    >
      {/* Header Banner */}
      <div className="rounded-2xl border border-[#2F2F2F] bg-[#141414] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center shrink-0">
            <Type className="w-5 h-5 text-[#60A5FA]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-black text-white tracking-tight">
                6-Layer Commercial Text Studio
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-bold uppercase">
                Low RAM (&le;250 MB) &amp; Free APIs
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              RapidOCR ONNX · Glossary-Locked Translation · Kokoro-Shaped Script · Pillow Bubble Typesetter · PySubs2 .ASS Karaoke · &le;60c Metadata
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span
            className={`px-2.5 py-1 rounded-lg border ${
              statusData?.layer_1_ocr?.rapidocr_ready
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-neutral-900 border-[#2F2F2F] text-neutral-400"
            }`}
          >
            RapidOCR: {statusData?.layer_1_ocr?.rapidocr_ready ? "Ready" : "Checking"}
          </span>
          <span
            className={`px-2.5 py-1 rounded-lg border ${
              statusData?.layer_5_subtitles?.pysubs2_ass_ready
                ? "bg-blue-500/10 border-blue-500/30 text-blue-300"
                : "bg-neutral-900 border-[#2F2F2F] text-neutral-400"
            }`}
          >
            PySubs2 .ASS: {statusData?.layer_5_subtitles?.pysubs2_ass_ready ? "Ready" : "Checking"}
          </span>
        </div>
      </div>

      {/* 6-Layer Navigation Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {LAYER_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeLayer === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveLayer(t.id)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                active
                  ? "bg-[#3B82F6]/15 border-[#3B82F6] text-white shadow-md shadow-blue-500/10"
                  : "bg-[#141414] border-[#2B2B2B] text-neutral-400 hover:border-neutral-600 hover:text-neutral-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                    active ? "bg-[#3B82F6] text-white" : "bg-[#1F1F1F] text-neutral-400"
                  }`}
                >
                  {t.step}
                </span>
                <Icon className={`w-4 h-4 ${active ? "text-[#60A5FA]" : "text-neutral-500"}`} />
              </div>
              <div className="text-xs font-bold mt-0.5 truncate">{t.label}</div>
              <div className="text-[10px] text-neutral-500 truncate">{t.sub}</div>
            </button>
          );
        })}
      </div>

      {/* ── LAYER 1: OCR EXTRACTOR ── */}
      {activeLayer === "ocr" && (
        <div className="rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262626] pb-3">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <ScanText className="w-4 h-4 text-[#60A5FA]" />
                Layer 1 — Comic Panel OCR Extraction
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Offline CPU RapidOCR (PP-OCR ONNX, ~150 MB RAM) or zero-RAM Vision OCR (Gemini Flash / Z.ai GLM-4.6V-Flash).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={ocrFileRef}
                type="file"
                accept="image/*"
                onChange={handleUploadOcr}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => ocrFileRef.current?.click()}
                className="px-3 py-2 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#60A5FA]" />
                Upload Panel Image
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-3">
              {panelChoices.length > 0 && (
                <div>
                  <label className="text-[11px] font-mono text-neutral-400 uppercase block mb-1">
                    Pick Active Storyboard Panel
                  </label>
                  <select
                    value={ocrImageUrl}
                    onChange={(e) => setOcrImageUrl(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
                  >
                    <option value="">-- Select storyboard panel --</option>
                    {panelChoices.map((p) => (
                      <option key={p.id} value={p.image_url}>
                        {p.label} — {p.image_url.slice(0, 64)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-[11px] font-mono text-neutral-400 uppercase block mb-1">
                  Panel Image URL / Local Path
                </label>
                <input
                  value={ocrImageUrl}
                  onChange={(e) => setOcrImageUrl(e.target.value)}
                  placeholder="/media/panels/panel_01.png or https://..."
                  className="w-full h-10 rounded-xl bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-mono text-neutral-400 uppercase block mb-1">
                    OCR Engine
                  </label>
                  <select
                    value={ocrEngine}
                    onChange={(e) => setOcrEngine(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
                  >
                    <option value="rapidocr-onnxruntime">RapidOCR ONNX (~150 MB CPU)</option>
                    <option value="gemini-vision">Gemini Flash Vision (0 MB RAM)</option>
                    <option value="glm-4.6v-flash">Z.ai GLM-4.6V-Flash (Free Vision)</option>
                    <option value="tesseract-ocr">Tesseract OCR (Ultra-Light)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-mono text-neutral-400 uppercase block mb-1">
                    Reading Order
                  </label>
                  <select
                    value={ocrDirection}
                    onChange={(e) => setOcrDirection(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
                  >
                    <option value="vertical_webtoon">Webtoon Vertical (Top -&gt; Down)</option>
                    <option value="manga_rtl">Manga (Right -&gt; Left)</option>
                    <option value="comic_ltr">Western Comic (Left -&gt; Right)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-mono text-neutral-400 uppercase block mb-1">
                    Min Confidence ({ocrConfidence.toFixed(2)})
                  </label>
                  <input
                    type="range"
                    min={0.1}
                    max={0.9}
                    step={0.05}
                    value={ocrConfidence}
                    onChange={(e) => setOcrConfidence(parseFloat(e.target.value))}
                    className="w-full mt-2 accent-blue-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={ocrBusy}
                  onClick={handleRunOcr}
                  className="px-4 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-xs font-bold text-white flex items-center gap-2 cursor-pointer"
                >
                  {ocrBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanText className="w-4 h-4" />}
                  Extract Ordered Text &amp; Bounding Boxes
                </button>
                {ocrCombinedText && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setTranslateInput(ocrCombinedText);
                        setActiveLayer("translation");
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-semibold text-white cursor-pointer"
                    >
                      Send to Translation &rarr;
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTypesetImageUrl(ocrImageUrl);
                        setActiveLayer("typesetting");
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-semibold text-white cursor-pointer"
                    >
                      Send Boxes to Typesetter &rarr;
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#262626] bg-[#0D0D0D] p-3 flex flex-col gap-2">
              <div className="text-[11px] font-mono text-neutral-400 uppercase">Extracted Text &amp; Coordinates</div>
              <textarea
                rows={6}
                value={ocrCombinedText}
                onChange={(e) => setOcrCombinedText(e.target.value)}
                placeholder="Extracted lines appear here..."
                className="w-full rounded-lg bg-[#141414] border border-[#242424] p-2.5 text-xs text-neutral-200 font-sans resize-y"
              />
              <div className="text-[10px] font-mono text-neutral-500">
                Detected Boxes ({ocrBlocks.length}):{" "}
                {ocrBlocks.slice(0, 4).map((b) => `#${b.order}[${b.x ?? 0},${b.y ?? 0}]`).join(" ")}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── LAYER 2: TRANSLATION & PERSISTENT GLOSSARY ── */}
      {activeLayer === "translation" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Persistent Glossary Manager */}
          <div className="lg:col-span-5 rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#262626] pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#60A5FA]" />
                  Persistent Series Glossary
                </h3>
                <p className="text-[11px] text-neutral-400">
                  Locks names, ranks &amp; pronouns across every chapter.
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadGlossary}
                className="px-2.5 py-1 rounded-lg bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-[11px] text-neutral-200 cursor-pointer"
              >
                Load JSON
              </button>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                Series ID Key
              </label>
              <input
                value={seriesKey}
                onChange={(e) => setSeriesKey(e.target.value)}
                className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["character_names", "Character Names"],
                  ["locations", "Locations"],
                  ["power_ranks", "Power Ranks"],
                  ["pronouns", "Pronouns"],
                  ["custom_terms", "Custom Terms"],
                ] as const
              ).map(([cat, lbl]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGlossaryCategory(cat)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold text-left flex items-center justify-between cursor-pointer ${
                    glossaryCategory === cat
                      ? "bg-[#3B82F6]/15 border-[#3B82F6] text-white"
                      : "bg-[#0E0E0E] border-[#262626] text-neutral-400"
                  }`}
                >
                  <span>{lbl}</span>
                  <span className="font-mono text-[10px] text-[#60A5FA]">
                    {Object.keys(glossary[cat]).length}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                value={newTermSrc}
                onChange={(e) => setNewTermSrc(e.target.value)}
                placeholder="Original (e.g. 성진우)"
                className="flex-1 h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-2.5 text-xs text-white"
              />
              <input
                value={newTermDst}
                onChange={(e) => setNewTermDst(e.target.value)}
                placeholder="Locked Name (e.g. Sung Jin-Woo)"
                className="flex-1 h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-2.5 text-xs text-white"
              />
              <button
                type="button"
                disabled={glossarySaving}
                onClick={handleAddGlossaryEntry}
                className="px-3 h-9 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Lock
              </button>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
              {Object.entries(glossary[glossaryCategory]).map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#0D0D0D] border border-[#242424] text-xs"
                >
                  <span className="text-neutral-300 truncate">
                    {k} <span className="text-neutral-500">&rarr;</span>{" "}
                    <span className="text-[#60A5FA] font-semibold">{v}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveGlossaryEntry(glossaryCategory, k)}
                    className="text-neutral-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {Object.keys(glossary[glossaryCategory]).length === 0 && (
                <p className="text-[11px] text-neutral-500 py-3 text-center">
                  No locked terms in this category yet.
                </p>
              )}
            </div>
          </div>

          {/* Translation Executor */}
          <div className="lg:col-span-7 rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-[#262626] pb-3">
              <Languages className="w-4 h-4 text-[#60A5FA]" />
              Zero-RAM Cloud Localization (Glossary-Injected)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                  Target Language
                </label>
                <select
                  value={translateLang}
                  onChange={(e) => setTranslateLang(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-2.5 text-xs text-white"
                >
                  <option value="English">English</option>
                  <option value="Tamil">Tamil</option>
                  <option value="Spanish">Spanish</option>
                  <option value="Japanese">Japanese</option>
                  <option value="Korean">Korean</option>
                  <option value="French">French</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                  Tone Style
                </label>
                <select
                  value={translateTone}
                  onChange={(e) => setTranslateTone(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-2.5 text-xs text-white"
                >
                  <option value="natural">Natural Storytelling</option>
                  <option value="shonen">Shonen / Action Punch</option>
                  <option value="sakuga">Cinematic Drama</option>
                  <option value="slang">Casual Street Slang</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                  Free-Tier Model
                </label>
                <select
                  value={translateModel}
                  onChange={(e) => setTranslateModel(e.target.value)}
                  className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-2.5 text-xs text-white"
                >
                  <option value="gemini-2.5-flash">Google Gemini 2.5 Flash (1M ctx)</option>
                  <option value="llama-3.3-70b-versatile">Groq Llama 3.3 70B (Free LPU)</option>
                  <option value="openai/gpt-oss-120b">Groq GPT-OSS 120B (Free LPU)</option>
                  <option value="qwen/qwen3-32b">Groq Qwen3 32B (Free CJK)</option>
                  <option value="mistral-small-latest">Mistral Small Latest (Free Tier)</option>
                  <option value="meta-llama/llama-3.3-70b-instruct:free">OpenRouter Llama 3.3 (:free)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                  Source Dialogue Lines (1 bubble per line)
                </label>
                <textarea
                  rows={6}
                  value={translateInput}
                  onChange={(e) => setTranslateInput(e.target.value)}
                  placeholder="Enter dialogue lines to translate..."
                  className="w-full rounded-xl bg-[#0D0D0D] border border-[#2A2A2A] p-3 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                  Glossary-Locked Output
                </label>
                <textarea
                  rows={6}
                  value={translatedText}
                  onChange={(e) => setTranslatedText(e.target.value)}
                  placeholder="Localized lines appear here..."
                  className="w-full rounded-xl bg-[#0D0D0D] border border-[#2A2A2A] p-3 text-xs text-neutral-200"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={translateBusy}
                onClick={handleRunTranslate}
                className="px-4 py-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-xs font-bold text-white flex items-center gap-2 cursor-pointer"
              >
                {translateBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Languages className="w-4 h-4" />}
                Translate with Locked Glossary
              </button>
              {translatedText && (
                <button
                  type="button"
                  onClick={() => {
                    setTypesetLinesInput(translatedText);
                    setActiveLayer("typesetting");
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-semibold text-white cursor-pointer"
                >
                  Apply to Bubble Typesetter &rarr;
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── LAYER 3: SCRIPTWRITING, DIRECTOR TAGS & TTS SHAPING ── */}
      {activeLayer === "scriptwriting" && (
        <div className="rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262626] pb-3">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#60A5FA]" />
                Layer 3 — Recap Scriptwriter, Director Tags &amp; TTS Punctuation Shaper
              </h2>
              <p className="text-xs text-neutral-400">
                Formats scripts into 10–25 word Kokoro-82M beats, expands abbreviations (Ch. 1 &rarr; Chapter One), and embeds [scene:*] &amp; [pause:0.6] cues.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={scriptBusy}
                onClick={() => handleGenerateScript(false)}
                className="px-3 py-2 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-semibold text-white cursor-pointer"
              >
                Build From Panels (Offline)
              </button>
              <button
                type="button"
                disabled={scriptBusy}
                onClick={() => handleGenerateScript(true)}
                className="px-3.5 py-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
              >
                {scriptBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                Generate Hook + AI Script
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              value={scriptTitle}
              onChange={(e) => setScriptTitle(e.target.value)}
              placeholder="Series Title"
              className="h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
            />
            <input
              value={scriptGenre}
              onChange={(e) => setScriptGenre(e.target.value)}
              placeholder="Genre"
              className="h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
            />
            <select
              value={scriptStyle}
              onChange={(e) => setScriptStyle(e.target.value as any)}
              className="h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
            >
              <option value="hook_recap">Opening Hook Recap</option>
              <option value="dramatic">Cinematic Dramatic</option>
              <option value="concise">Fast Shorts Recap</option>
            </select>
            <select
              value={scriptModel}
              onChange={(e) => setScriptModel(e.target.value)}
              className="h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
            >
              <option value="gemini-2.5-flash">Gemini Flash (Vision + Text)</option>
              <option value="llama-3.3-70b-versatile">Groq Llama 3.3 70B</option>
              <option value="meta-llama/llama-3.3-70b-instruct:free">OpenRouter :free</option>
            </select>
          </div>

          {/* Director Tags Quick-Insert Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono text-neutral-400 uppercase mr-1">
              Director Tags:
            </span>
            {[
              "[scene:suspense]",
              "[scene:narrator]",
              "[scene:action]",
              "[scene:flashback]",
              "[scene:whisper]",
              "[pause:0.6]",
            ].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => insertDirectorTag(tag)}
                className="px-2 py-1 rounded-md bg-[#1D283A] hover:bg-[#24344D] border border-[#3B82F6]/30 text-[11px] font-mono text-[#93C5FD] cursor-pointer"
              >
                + {tag}
              </button>
            ))}
          </div>

          <textarea
            rows={7}
            value={scriptDraft}
            onChange={(e) => setScriptDraft(e.target.value)}
            className="w-full rounded-xl bg-[#0D0D0D] border border-[#2A2A2A] p-3 text-xs text-neutral-100 font-mono leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleShapeScript}
                className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs font-bold cursor-pointer"
              >
                Shape Abbreviations &amp; Parse Beats
              </button>
              <button
                type="button"
                onClick={() => setActiveLayer("subtitles")}
                className="px-3.5 py-2 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-semibold text-white cursor-pointer"
              >
                Generate Captions (.ass) &rarr;
              </button>
              <button
                type="button"
                onClick={() => setActiveLayer("metadata")}
                className="px-3.5 py-2 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-semibold text-white cursor-pointer"
              >
                Generate Packaging Metadata &rarr;
              </button>
            </div>
            <span className="text-xs font-mono text-neutral-400">
              {scriptBeats.length} beats &middot; {scriptDuration.toFixed(1)}s est.
            </span>
          </div>

          {scriptBeats.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2">
              {scriptBeats.slice(0, 8).map((b) => (
                <div
                  key={b.index}
                  className="p-2.5 rounded-xl bg-[#0D0D0D] border border-[#242424] flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-[#60A5FA] font-bold">
                      #{b.index} &middot; [scene:{b.scene_tag}]
                      {b.pause_before_sec > 0 ? ` · pause ${b.pause_before_sec}s` : ""}
                    </span>
                    <span className="text-neutral-500">
                      {b.start_sec.toFixed(1)}s &rarr; {b.end_sec.toFixed(1)}s ({b.word_count}w)
                    </span>
                  </div>
                  <div className="text-xs text-neutral-200">{b.text}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── LAYER 4: SPEECH BUBBLE CLEANING & TYPESETTING ── */}
      {activeLayer === "typesetting" && (
        <div className="rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-4">
          <div className="border-b border-[#262626] pb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <PaintBucket className="w-4 h-4 text-[#60A5FA]" />
              Layer 4 — Speech-Bubble Cleaning &amp; Comic Font Typesetting
            </h2>
            <p className="text-xs text-neutral-400">
              Uses RapidOCR bounding boxes, crisp white/black bubble fills, OpenCV artwork inpainting, and Pillow auto-shrinking wrapped comic text.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                  Panel Image URL / Path
                </label>
                <input
                  value={typesetImageUrl}
                  onChange={(e) => setTypesetImageUrl(e.target.value)}
                  placeholder="/media/panels/panel_01.png"
                  className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                  Translated Lines Matching Bubbles (Top -&gt; Bottom, 1 per box)
                </label>
                <textarea
                  rows={5}
                  value={typesetLinesInput}
                  onChange={(e) => setTypesetLinesInput(e.target.value)}
                  placeholder="Line 1 for top bubble&#10;Line 2 for next bubble"
                  className="w-full rounded-xl bg-[#0D0D0D] border border-[#2A2A2A] p-3 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="col-span-2">
                  <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                    Comic Font
                  </label>
                  <select
                    value={typesetFont}
                    onChange={(e) => setTypesetFont(e.target.value)}
                    className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-2.5 text-xs text-white"
                  >
                    {(availableFonts.length > 0
                      ? availableFonts
                      : [
                          { id: "comicbd", label: "Comic Sans Bold" },
                          { id: "impact", label: "Impact Bold" },
                          { id: "arialbd", label: "Arial Bold" },
                          { id: "bangers", label: "Bangers" },
                          { id: "comic_neue", label: "Comic Neue Bold" },
                        ]
                    ).map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                    Max px
                  </label>
                  <input
                    type="number"
                    min={14}
                    max={80}
                    value={typesetMaxSize}
                    onChange={(e) => setTypesetMaxSize(parseInt(e.target.value, 10) || 34)}
                    className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                    Padding px
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={30}
                    value={typesetPadding}
                    onChange={(e) => setTypesetPadding(parseInt(e.target.value, 10) || 10)}
                    className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-2.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={typesetBusy}
                  onClick={() => handleRunTypeset(false)}
                  className="px-4 py-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-xs font-bold text-white flex items-center gap-2 cursor-pointer"
                >
                  {typesetBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <PaintBucket className="w-4 h-4" />}
                  Clean &amp; Typeset Bubbles
                </button>
                <button
                  type="button"
                  disabled={typesetBusy}
                  onClick={() => handleRunTypeset(true)}
                  className="px-3.5 py-2 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-semibold text-white cursor-pointer"
                >
                  Clean Only (No Text)
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#262626] bg-[#0D0D0D] p-3 flex flex-col items-center justify-center min-h-[260px]">
              {typesetResultUrl ? (
                <div className="w-full space-y-2 text-center">
                  <img
                    src={typesetResultUrl}
                    alt="Typeset panel preview"
                    className="max-h-72 mx-auto rounded-lg border border-[#2A2A2A] object-contain"
                  />
                  <a
                    href={typesetResultUrl}
                    download="typeset_panel.png"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] text-xs font-semibold text-[#60A5FA]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Clean PNG
                  </a>
                </div>
              ) : (
                <div className="text-xs text-neutral-500 flex flex-col items-center gap-2">
                  <ImageIcon className="w-7 h-7 opacity-40" />
                  <span>Cleaned &amp; typeset panel preview appears here</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── LAYER 5: SUBTITLES (.SRT / .ASS KARAOKE) & BURN-IN ── */}
      {activeLayer === "subtitles" && (
        <div className="rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-4">
          <div className="border-b border-[#262626] pb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Subtitles className="w-4 h-4 text-[#60A5FA]" />
              Layer 5 — Word-Level Timestamps &amp; Animated .ASS Karaoke Captions (PySubs2 + FFmpeg)
            </h2>
            <p className="text-xs text-neutral-400">
              Zero-RAM WAV beat lengths, Groq whisper-large-v3 (0 MB local RAM), or offline faster-whisper int8 &rarr; styled .ass + .srt.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 space-y-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                  Timing Sync Engine
                </label>
                <select
                  value={subSyncMode}
                  onChange={(e) => setSubSyncMode(e.target.value as any)}
                  className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
                >
                  <option value="zero-ram-beat-sync">Zero-RAM Beat Sample Length / Script Sync (0 MB RAM)</option>
                  <option value="groq-whisper-large-v3">Groq whisper-large-v3 API (Word Timestamps · 0 MB RAM)</option>
                  <option value="faster-whisper-tiny-int8">Faster-Whisper Tiny int8 (Offline CPU Word Timestamps)</option>
                </select>
              </div>

              {subSyncMode !== "zero-ram-beat-sync" && (
                <div>
                  <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                    Narration Audio URL / Local WAV
                  </label>
                  <input
                    value={subAudioUrl}
                    onChange={(e) => setSubAudioUrl(e.target.value)}
                    placeholder="/media/audio/voice/kokoro_xxx.wav"
                    className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                    Aspect Ratio
                  </label>
                  <select
                    value={subAspectRatio}
                    onChange={(e) => setSubAspectRatio(e.target.value as any)}
                    className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-2 text-xs text-white"
                  >
                    <option value="16:9">16:9 Widescreen</option>
                    <option value="9:16">9:16 Shorts</option>
                    <option value="1:1">1:1 Square</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                    Font Size
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={110}
                    value={subFontSize}
                    onChange={(e) => setSubFontSize(parseInt(e.target.value, 10) || 54)}
                    className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                    Base Color
                  </label>
                  <input
                    type="color"
                    value={subPrimaryColor}
                    onChange={(e) => setSubPrimaryColor(e.target.value)}
                    className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] p-1 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                    Active Karaoke
                  </label>
                  <input
                    type="color"
                    value={subHighlightColor}
                    onChange={(e) => setSubHighlightColor(e.target.value)}
                    className="w-full h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] p-1 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs text-neutral-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={subKaraoke}
                    onChange={(e) => setSubKaraoke(e.target.checked)}
                    className="accent-blue-500"
                  />
                  Word-by-word karaoke highlight (\kf)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={subBoxBg}
                    onChange={(e) => setSubBoxBg(e.target.checked)}
                    className="accent-blue-500"
                  />
                  Box background card
                </label>
              </div>

              <button
                type="button"
                disabled={subBusy}
                onClick={handleGenerateSubtitles}
                className="px-4 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-xs font-bold text-white flex items-center gap-2 cursor-pointer"
              >
                {subBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Subtitles className="w-4 h-4" />}
                Generate .ASS &amp; .SRT Captions
              </button>

              {/* Optional FFmpeg Burn-in */}
              <div className="pt-3 border-t border-[#262626] space-y-2">
                <label className="text-[10px] font-mono uppercase text-neutral-400 block">
                  Optional: Burn .ASS Into Rendered MP4 via FFmpeg
                </label>
                <div className="flex gap-2">
                  <input
                    value={burnVideoUrl}
                    onChange={(e) => setBurnVideoUrl(e.target.value)}
                    placeholder="/media/videos/render_xxx.mp4"
                    className="flex-1 h-9 rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] px-3 text-xs text-white"
                  />
                  <button
                    type="button"
                    disabled={burnBusy}
                    onClick={handleBurnSubtitles}
                    className="px-3.5 h-9 rounded-lg bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    {burnBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5 text-[#60A5FA]" />}
                    Burn MP4
                  </button>
                </div>
                {burnedVideoUrl && (
                  <a
                    href={burnedVideoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono text-emerald-400 underline block"
                  >
                    Subtitled Video Ready: {burnedVideoUrl}
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl border border-[#262626] bg-[#0D0D0D] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase text-neutral-400">
                  Generated .ASS / .SRT Output
                </span>
                <div className="flex gap-2">
                  {subResult?.ass_url && (
                    <a
                      href={subResult.ass_url}
                      download="captions.ass"
                      className="px-2.5 py-1 rounded-lg bg-[#1D283A] border border-[#3B82F6]/30 text-[11px] font-mono text-[#93C5FD] flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> .ASS
                    </a>
                  )}
                  {subResult?.srt_url && (
                    <a
                      href={subResult.srt_url}
                      download="captions.srt"
                      className="px-2.5 py-1 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] text-[11px] font-mono text-neutral-200 flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> .SRT
                    </a>
                  )}
                </div>
              </div>
              <pre className="text-[11px] font-mono text-neutral-300 bg-[#121212] border border-[#222] rounded-lg p-3 max-h-64 overflow-y-auto whitespace-pre-wrap">
                {subResult?.ass_preview || "Click 'Generate .ASS & .SRT Captions' to build styled karaoke subtitles..."}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ── LAYER 6: PACKAGING & METADATA ── */}
      {activeLayer === "metadata" && (
        <div className="rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262626] pb-3">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#60A5FA]" />
                Layer 6 — Titles (&le;60 Chars), Thumbnail Text &amp; Chapter Markers
              </h2>
              <p className="text-xs text-neutral-400">
                Single fast pass generating 4 mobile-safe titles, complementary 2–4 word thumbnail hook, MM:SS beat chapters, description &amp; tags.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={metaBusy}
                onClick={() => handlePackageMetadata(false)}
                className="px-3 py-2 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-semibold text-white cursor-pointer"
              >
                Offline Packager
              </button>
              <button
                type="button"
                disabled={metaBusy}
                onClick={() => handlePackageMetadata(true)}
                className="px-4 py-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
              >
                {metaBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Generate Packaging Metadata
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-mono uppercase text-neutral-400 block mb-1">
                Attribution / Music Credits (1 per line)
              </label>
              <textarea
                rows={2}
                value={metaCredits}
                onChange={(e) => setMetaCredits(e.target.value)}
                className="w-full rounded-lg bg-[#0D0D0D] border border-[#2A2A2A] p-2.5 text-xs text-white"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs text-neutral-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={metaIsShort}
                  onChange={(e) => setMetaIsShort(e.target.checked)}
                  className="accent-blue-500"
                />
                Format for YouTube Shorts (#Shorts inside 60c budget)
              </label>
            </div>
          </div>

          {metaResult && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-[#0D0D0D] border border-[#262626] space-y-2">
                  <div className="text-[11px] font-mono uppercase text-neutral-400">
                    Clickable Titles (&le;60 Chars)
                  </div>
                  {metaResult.titles.map((t, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#151515] border border-[#242424] text-xs text-white"
                    >
                      <span>{t}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono text-emerald-400">{t.length}c</span>
                        <button
                          type="button"
                          onClick={() => copyText(t, "Title")}
                          className="text-neutral-400 hover:text-white cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-[#0D0D0D] border border-[#262626] flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono uppercase text-neutral-400">
                      Thumbnail Punch Text (2–4 Words)
                    </div>
                    <div className="text-base font-black text-[#FFD400] tracking-wide mt-0.5">
                      {metaResult.thumbnail_text}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(metaResult.thumbnail_text, "Thumbnail text")}
                    className="p-2 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] text-neutral-200 cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#0D0D0D] border border-[#262626] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase text-neutral-400">
                    Description + Chapters + Credits
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(metaResult.description, "Description")}
                    className="px-2.5 py-1 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] text-[11px] text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Copy All
                  </button>
                </div>
                <pre className="text-xs text-neutral-300 font-sans whitespace-pre-wrap bg-[#121212] border border-[#222] rounded-lg p-3 max-h-56 overflow-y-auto">
                  {metaResult.description}
                </pre>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {metaResult.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md bg-[#1A1A1A] border border-[#2A2A2A] text-[10px] font-mono text-neutral-400"
                    >
                      #{tag.replace(/\s+/g, "")}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
