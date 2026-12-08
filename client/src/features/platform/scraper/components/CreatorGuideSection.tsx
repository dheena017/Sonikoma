import React from "react";
import {
  BookOpen,
  Layers,
  Scissors,
  Mic,
  Video,
  Crop,
  Sparkles,
  Brain,
  FolderKanban,
  ArrowUpRight,
} from "lucide-react";

interface CreatorGuideSectionProps {
  activeGuideTab: string;
  setActiveGuideTab: (value: string) => void;
  navigateTo?: (path: string) => void;
}

const GUIDE_TABS = [
  { id: "general", label: "Workflow", icon: Layers },
  { id: "cropping", label: "Panels", icon: Scissors },
  { id: "audio", label: "Audio Sync", icon: Mic },
  { id: "rendering", label: "Export", icon: Video },
];

const GUIDE_CONTENT: Record<
  string,
  {
    title: string;
    subtitle: string;
    steps: { label: string; detail: string }[];
  }
> = {
  general: {
    title: "3-Step Production Cycle",
    subtitle: "From raw chapter URL to finished video timeline.",
    steps: [
      {
        label: "Scrape or Upload",
        detail:
          "Paste a Webtoons, Manga, or local image set to index strips automatically.",
      },
      {
        label: "Split & Sequence",
        detail:
          "Review extracted panels in Auto-Crop or the Studio timeline.",
      },
      {
        label: "Dub & Render",
        detail:
          "Attach AI narration, balance SFX volume, and export MP4.",
      },
    ],
  },
  cropping: {
    title: "Clean Panel Extraction",
    subtitle: "Keep speech bubbles crisp and gutters clean.",
    steps: [
      {
        label: "Gap Detection",
        detail:
          "Smart Slice trims white vertical spacing between webtoon frames.",
      },
      {
        label: "Natural File Order",
        detail:
          "Local uploads sort numerically (page 1, 2, 10) before timeline import.",
      },
      {
        label: "Manual Fine-Tune",
        detail:
          "Open Auto-Crop to adjust tall action panels into 16:9 or 9:16 frames.",
      },
    ],
  },
  audio: {
    title: "Narration & Timing",
    subtitle: "Natural pacing prevents rushed voiceovers.",
    steps: [
      {
        label: "Narration Density",
        detail:
          "Use Crisp for short shorts/reels, Balanced for recaps, Detailed for lore.",
      },
      {
        label: "Pacing Margin",
        detail:
          "Leave ~0.4s breath buffer between panels so cuts feel cinematic.",
      },
      {
        label: "SFX Layering",
        detail:
          "Keep dialogue around 0dB and ambient music ducked to -14dB.",
      },
    ],
  },
  rendering: {
    title: "Export & Delivery",
    subtitle: "Reliable encoding without clipped motion.",
    steps: [
      {
        label: "Aspect Presets",
        detail:
          "Export 16:9 widescreen for YouTube or 9:16 vertical for Shorts.",
      },
      {
        label: "Keyframed Pan",
        detail:
          "Subtle zoom-in or vertical pan keeps tall panels dynamic on screen.",
      },
      {
        label: "Direct Project Resume",
        detail:
          "Saved sessions reopen straight to your last panel edit in one click.",
      },
    ],
  },
};

const QUICK_LAUNCHERS = [
  {
    label: "Auto-Crop Studio",
    hint: "Slice tall strips",
    path: "/auto-crop",
    icon: Crop,
  },
  {
    label: "Creative Suite",
    hint: "Audio & dubbing",
    path: "/creative-suite",
    icon: Sparkles,
  },
  {
    label: "AI Series Maker",
    hint: "Multi-chapter AI",
    path: "/creative-suite/ai-series",
    icon: Brain,
  },
  {
    label: "All Projects",
    hint: "Full library",
    path: "/projects",
    icon: FolderKanban,
  },
];

const CreatorGuideSection: React.FC<CreatorGuideSectionProps> = ({
  activeGuideTab,
  setActiveGuideTab,
  navigateTo,
}) => {
  const current = GUIDE_CONTENT[activeGuideTab] || GUIDE_CONTENT.general;

  return (
    <div className="bg-[#121212] border border-[#262626] rounded-xl p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-[#3B82F6]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white leading-tight">
              Creator Workflow Guide
            </h3>
            <p className="text-[11px] text-neutral-400 mt-0.5 truncate">
              Best practices & studio shortcuts
            </p>
          </div>
        </div>
      </div>

      {/* Tabs — wrap cleanly without scrollbars */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-1.5 border-b border-[#262626] pb-3.5 overflow-visible">
        {GUIDE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeGuideTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveGuideTab(tab.id)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer border ${
                isActive
                  ? "bg-[#3B82F6] hover:bg-[#2563EB] text-white border-[#3B82F6] shadow-sm shadow-[#3B82F6]/20"
                  : "bg-[#1E1E1E] hover:bg-[#2A2A2A] text-white border-[#2F2F2F] hover:border-neutral-600"
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive ? "text-white" : "text-[#3B82F6]"
                }`}
              />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Guide Steps */}
      <div className="flex flex-col gap-2.5">
        <div>
          <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
            {current.title}
          </h4>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            {current.subtitle}
          </p>
        </div>

        <div className="flex flex-col gap-2 mt-1">
          {current.steps.map((step, idx) => (
            <div
              key={step.label}
              className="bg-[#161616] border border-[#242424] rounded-lg px-3 py-2.5 flex items-start gap-2.5"
            >
              <span className="w-5 h-5 rounded-md bg-[#1E1E1E] border border-[#2F2F2F] text-[#3B82F6] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-white leading-snug">
                  {step.label}
                </p>
                <p className="text-[11px] text-neutral-400 leading-relaxed mt-0.5">
                  {step.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Studio Quick Launchers */}
      {navigateTo && (
        <div className="pt-3 border-t border-[#262626] flex flex-col gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Studio Shortcuts
          </span>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_LAUNCHERS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigateTo(item.path)}
                  className="bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-white truncate">
                        {item.label}
                      </div>
                      <div className="text-[10px] text-neutral-400 truncate">
                        {item.hint}
                      </div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3 h-3 text-neutral-500 group-hover:text-white shrink-0 transition-colors" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default CreatorGuideSection;
