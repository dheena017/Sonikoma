import React from "react";
import {
  Scissors,
  ScanLine,
  Sparkle,
  Sliders,
  Save,
  X,
} from "lucide-react";
import { AIModelSelector } from "@/features/intelligence/core";
import { DEFAULT_AUTOCROP_SETTINGS } from "@/features/workspace/shell/types/settings";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";

interface AutoCropSettingsPanelProps {
  appLogic: any;
  projectId?: string | null;
  fetchWithInterceptor?: any;
  addNotification?: (
    msg: string,
    type: "success" | "info" | "warning" | "error"
  ) => void;
  onClose: () => void;
}

export const AutoCropSettingsPanel: React.FC<AutoCropSettingsPanelProps> = ({
  appLogic,
  projectId,
  fetchWithInterceptor,
  addNotification,
  onClose,
}) => {
  const storedCrop = useProjectStore(
    (s) => s.activeProjectData?.project?.autocrop_settings
  );

  const sensitivity =
    appLogic?.cropSensitivity ??
    storedCrop?.sensitivity ??
    DEFAULT_AUTOCROP_SETTINGS.sensitivity;
  const padding =
    appLogic?.cropPaddingPx ??
    storedCrop?.padding ??
    DEFAULT_AUTOCROP_SETTINGS.padding;
  const cropFocusMode = appLogic?.cropFocusMode ?? "standard";
  const cropModel =
    appLogic?.cropModel ??
    storedCrop?.cropModel ??
    DEFAULT_AUTOCROP_SETTINGS.cropModel;

  const [backgroundColorMode, setBackgroundColorMode] = React.useState<string>(
    appLogic?.cropBackgroundMode ??
      storedCrop?.backgroundColorMode ??
      DEFAULT_AUTOCROP_SETTINGS.backgroundColorMode
  );
  const [autoSplitTallStrips, setAutoSplitTallStrips] =
    React.useState<boolean>(
      appLogic?.autoSplitTallStrips ??
        storedCrop?.autoSplitTallStrips ??
        DEFAULT_AUTOCROP_SETTINGS.autoSplitTallStrips
    );
  const [useLocalCV, setUseLocalCV] = React.useState<boolean>(
    appLogic?.useLocalCV ??
      storedCrop?.useLocalCV ??
      DEFAULT_AUTOCROP_SETTINGS.useLocalCV
  );
  const [aspectRatioLock, setAspectRatioLock] = React.useState<string>(
    appLogic?.aspectRatioLock ??
      storedCrop?.aspectRatioLock ??
      DEFAULT_AUTOCROP_SETTINGS.aspectRatioLock
  );
  const [minPanelAreaPct, setMinPanelAreaPct] = React.useState<number>(
    appLogic?.minPanelAreaPct ??
      storedCrop?.minPanelAreaPct ??
      DEFAULT_AUTOCROP_SETTINGS.minPanelAreaPct
  );
  const [overlapMergeThreshold, setOverlapMergeThreshold] =
    React.useState<number>(
      appLogic?.overlapMergeThreshold ??
        storedCrop?.overlapMergeThreshold ??
        DEFAULT_AUTOCROP_SETTINGS.overlapMergeThreshold
    );

  const handleSave = async () => {
    if (!projectId) {
      addNotification?.(
        "Auto-Crop settings updated for current session.",
        "info"
      );
      return;
    }
    const success = await useProjectStore.getState().updateAutoCropSettings(
      {
        sensitivity,
        padding,
        backgroundColorMode,
        autoSplitTallStrips,
        aspectRatioLock,
        minPanelAreaPct,
        overlapMergeThreshold,
        useLocalCV,
        cropModel,
        cropMinHeightPx:
          appLogic?.cropMinHeightPx ??
          storedCrop?.cropMinHeightPx ??
          DEFAULT_AUTOCROP_SETTINGS.cropMinHeightPx,
        cropCannyLow:
          appLogic?.cropCannyLow ??
          storedCrop?.cropCannyLow ??
          DEFAULT_AUTOCROP_SETTINGS.cropCannyLow,
        cropCannyHigh:
          appLogic?.cropCannyHigh ??
          storedCrop?.cropCannyHigh ??
          DEFAULT_AUTOCROP_SETTINGS.cropCannyHigh,
        cropCloseKernelSize:
          appLogic?.cropCloseKernelSize ??
          storedCrop?.cropCloseKernelSize ??
          DEFAULT_AUTOCROP_SETTINGS.cropCloseKernelSize,
      },
      fetchWithInterceptor
    );
    if (success) {
      addNotification?.("Auto-Crop settings saved successfully!", "success");
    } else {
      addNotification?.("Failed to save Auto-Crop settings", "error");
    }
  };

  return (
    <div className="w-full space-y-5 rounded-2xl border border-[#2F2F2F] bg-[#121212] shadow-xl p-4 sm:p-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#2F2F2F] pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <Scissors className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Auto-Crop Settings
            </h2>
            <p className="text-xs text-neutral-400 font-mono mt-0.5">
              Configure AI panel segmentation, edge sensitivity, padding, and
              strip splitting
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSave}
            className="p-2 px-3 rounded-xl bg-[#2A2A2A] hover:bg-[#333333] text-white transition-all flex items-center gap-1.5 cursor-pointer text-xs font-bold active:scale-95 shadow-md"
          >
            <Save className="h-4 w-4" />
            Save Settings
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-white transition-all flex items-center gap-2 cursor-pointer text-xs font-bold font-mono active:scale-95 shadow-sm"
          >
            <X className="h-4 w-4" />
            Close Settings
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: AI Smart Crop */}
        <div className="rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-neutral-800">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center flex-shrink-0">
              <Scissors className="h-4 w-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">AI Smart Crop</h3>
              <p className="text-[11px] text-neutral-400">
                Panel segmentation and cinematic reframing
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-neutral-400 font-semibold">
                  Edge Detection Sensitivity
                </span>
                <span className="font-mono text-emerald-400">
                  {sensitivity}%
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={90}
                step={5}
                value={sensitivity}
                onChange={(e) =>
                  appLogic?.setCropSensitivity?.(parseInt(e.target.value, 10))
                }
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-neutral-400 font-semibold">
                  Safety Padding Margin
                </span>
                <span className="font-mono text-cyan-400">{padding}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={2}
                value={padding}
                onChange={(e) =>
                  appLogic?.setCropPaddingPx?.(parseInt(e.target.value, 10))
                }
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-neutral-400 flex items-center gap-1.5">
                <ScanLine className="h-3.5 w-3.5 text-emerald-400" />
                Framing Focus Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "standard", label: "Standard" },
                  { id: "tight", label: "Tight" },
                  { id: "face", label: "Face Zoom" },
                ].map(({ id, label }) => {
                  const active = cropFocusMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => appLogic?.setCropFocusMode?.(id)}
                      className={`px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer ${
                        active
                          ? "bg-emerald-500/15 border-emerald-500/50 text-white font-semibold"
                          : "bg-neutral-900/60 border-neutral-800 text-neutral-400 hover:border-neutral-700"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-neutral-400 flex items-center gap-1.5">
                <Sparkle className="h-3.5 w-3.5 text-emerald-400" />
                AI Vision Backend
              </label>
              <AIModelSelector
                value={cropModel}
                onChange={(val: string) => appLogic?.setCropModel?.(val)}
              />
            </div>
          </div>
        </div>

        {/* Card 2: Strip & CV Thresholds */}
        <div className="rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-neutral-800">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 flex items-center justify-center flex-shrink-0">
              <Sliders className="h-4 w-4 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Strip Detection &amp; Thresholds
              </h3>
              <p className="text-[11px] text-neutral-400">
                Webtoon strip splitting, gutter color, and overlap merging
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-neutral-400">
                Gutter / Background Color Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "auto", label: "Auto" },
                  { id: "white", label: "White" },
                  { id: "black", label: "Black" },
                ].map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setBackgroundColorMode(id)}
                    className={`px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer ${
                      backgroundColorMode === id
                        ? "bg-cyan-500/15 border-cyan-500/50 text-white font-semibold"
                        : "bg-neutral-900/60 border-neutral-800 text-neutral-400 hover:border-neutral-700"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-neutral-400">
                Aspect Ratio Lock
              </label>
              <select
                value={aspectRatioLock}
                onChange={(e) => setAspectRatioLock(e.target.value)}
                className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="free">Free (Preserve Panel Bounds)</option>
                <option value="16:9">16:9 Landscape</option>
                <option value="9:16">9:16 Vertical</option>
                <option value="1:1">1:1 Square</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-neutral-400 font-semibold">
                  Min Panel Area
                </span>
                <span className="font-mono text-cyan-400">
                  {minPanelAreaPct}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={15}
                step={0.5}
                value={minPanelAreaPct}
                onChange={(e) => setMinPanelAreaPct(parseFloat(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-neutral-400 font-semibold">
                  Overlap Merge Threshold
                </span>
                <span className="font-mono text-cyan-400">
                  {Math.round(overlapMergeThreshold * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.6}
                step={0.05}
                value={overlapMergeThreshold}
                onChange={(e) =>
                  setOverlapMergeThreshold(parseFloat(e.target.value))
                }
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-900/70 border border-neutral-800 cursor-pointer">
                <span className="text-xs font-medium text-neutral-200">
                  Auto-Split Tall Webtoon Strips
                </span>
                <input
                  type="checkbox"
                  checked={autoSplitTallStrips}
                  onChange={(e) => setAutoSplitTallStrips(e.target.checked)}
                  className="accent-emerald-500 h-4 w-4 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-900/70 border border-neutral-800 cursor-pointer">
                <span className="text-xs font-medium text-neutral-200">
                  Use Local OpenCV Pre-Detection
                </span>
                <input
                  type="checkbox"
                  checked={useLocalCV}
                  onChange={(e) => setUseLocalCV(e.target.checked)}
                  className="accent-emerald-500 h-4 w-4 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
