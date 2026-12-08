import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ArrowLeft,
  X,
  Globe,
  Layout,
  Scissors,
  Film,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { navigateToDashboardPath } from "../utils/dashboardHelpers";
import type { OnboardingTask } from "../types";

interface DashboardOnboardingGuideProps {
  tasks: OnboardingTask[];
  onNewSeries: () => void;
}

interface PipelineStep {
  step: number;
  label: string;
  name: string;
  action: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
}

const PIPELINE_STEPS: PipelineStep[] = [
  {
    step: 1,
    label: "01",
    name: "Scrape URL",
    action: "Enter URL or upload chapter",
    desc: "Paste Webtoon link or upload files to extract panels",
    icon: Globe,
    path: "/scraper",
  },
  {
    step: 2,
    label: "02",
    name: "Workspace",
    action: "Review storyboard",
    desc: "Inspect parsed frames, speech text & scene layout",
    icon: Layout,
    path: "/scraper/editor",
  },
  {
    step: 3,
    label: "03",
    name: "Edit Image",
    action: "Crop & clean panels",
    desc: "Fine-tune gutters, redraw art & erase speech bubbles",
    icon: Scissors,
    path: "/auto-crop",
  },
  {
    step: 4,
    label: "04",
    name: "Video Editor",
    action: "Animate & export MP4",
    desc: "Set 2.5D camera motion, voice acting & render reel",
    icon: Film,
    path: "/scraper/editor",
  },
];

const SAMPLE_STEPS = [
  {
    title: "Start with chapter art",
    description:
      "Explore the workflow with bundled sample artwork—no external site connection or upload required.",
    image: "/demo-action-hero.jpg",
    imageAlt: "Bundled action comic sample artwork",
  },
  {
    title: "Review and clean panels",
    description:
      "Inspect panels, adjust crops, and explore the speech-bubble cleanup tools.",
    image: "/demo-action-cleaned.jpg",
    imageAlt: "Example of cleaned action comic artwork",
  },
  {
    title: "Prepare the narration",
    description:
      "Review dialogue and experiment with voice and pacing settings for your storyboard.",
    image: "/demo-cyberpunk.jpg",
    imageAlt: "Bundled cyberpunk comic sample artwork",
  },
  {
    title: "Preview the finished video",
    description:
      "Check scene order and camera motion, then render when your chapter is ready.",
    image: "/demo-cyberpunk-cleaned.jpg",
    imageAlt: "Example of cleaned cyberpunk comic artwork",
  },
] as const;

export default function DashboardOnboardingGuide({
  onNewSeries,
}: DashboardOnboardingGuideProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [sampleTourStep, setSampleTourStep] = useState<number | null>(null);
  const [isDismissed, setIsDismissed] = useState(() => {
    return localStorage.getItem("sonikoma_dismiss_onboarding") === "true";
  });

  useEffect(() => {
    if (sampleTourStep === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSampleTourStep(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sampleTourStep]);

  if (isDismissed) return null;

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem("sonikoma_dismiss_onboarding", "true");
  };

  const handleStepClick = (step: number, path: string) => {
    if (step === 1) {
      onNewSeries();
    } else {
      navigateToDashboardPath(path);
    }
  };

  return (
    <div className="rounded-2xl bg-[#1E1E1E] border border-[#2F2F2F] p-4 sm:p-5 text-left transition-all">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#3B82F6]/10 text-[#3B82F6] border border-[#3B82F6]/25 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-[#E5E5E5] font-sans">
                Production Pipeline
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#141414] border border-[#2F2F2F] text-[#9CA3AF]">
                4-Step Flow
              </span>
            </div>
            <p className="text-xs text-[#9CA3AF] font-sans mt-0.5">
              Follow the workflow from chapter URL scraping to final video animation.
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#141414] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-xs font-mono text-[#9CA3AF] hover:text-[#E5E5E5] transition-colors cursor-pointer"
          >
            <span>{isCollapsed ? "Show Workflow" : "Hide"}</span>
            {isCollapsed ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-1 rounded-lg bg-[#141414] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
            title="Dismiss pipeline guide"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Connected Horizontal Workflow */}
      {!isCollapsed && (
        <>
          <button
            type="button"
            onClick={() => setSampleTourStep(0)}
            className="mb-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-4 py-2 text-sm font-semibold text-[#93C5FD] transition-colors hover:bg-[#3B82F6]/20 sm:w-auto sm:justify-start"
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            Try the sample chapter walkthrough
          </button>
          <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-4">
            {PIPELINE_STEPS.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  type="button"
                  key={item.step}
                  onClick={() => handleStepClick(item.step, item.path)}
                  className="group relative flex min-h-40 flex-col justify-between rounded-xl border border-[#2F2F2F] bg-[#141414] p-3.5 text-left transition-all hover:border-[#3B82F6]/60 hover:bg-[#1A1A1A]"
                >
                  <span className="block">
                    <span className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="rounded border border-[#2F2F2F] bg-[#1E1E1E] px-2 py-0.5 text-[10px] font-mono font-bold text-[#9CA3AF] transition-colors group-hover:text-[#3B82F6]">
                        STEP {item.label}
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] text-[#9CA3AF] transition-colors group-hover:text-[#3B82F6]">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                    </span>
                    <span className="mb-1 block text-xs font-bold text-[#E5E5E5] group-hover:text-white">
                      {item.name}
                    </span>
                    <span className="mb-1.5 block text-[11px] font-mono font-medium text-[#3B82F6]">
                      {item.action}
                    </span>
                    <span className="block line-clamp-2 text-[11px] leading-relaxed text-[#9CA3AF]">
                      {item.desc}
                    </span>
                  </span>
                  <span className="mt-3 flex items-center justify-between border-t border-[#222222] pt-2.5 text-[11px] font-mono">
                    <span className="text-[#6B7280]">Launch</span>
                    <span className="flex items-center gap-1 font-bold text-[#3B82F6] transition-transform group-hover:translate-x-1">
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
      {sampleTourStep !== null &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/75 p-3 sm:p-6"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setSampleTourStep(null);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="sample-chapter-tour-title"
              className="flex max-h-[min(90dvh,760px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#2F2F2F] bg-[#121212] shadow-2xl"
            >
              <header className="flex items-start justify-between gap-4 border-b border-[#2F2F2F] p-4 sm:p-5">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#60A5FA]">
                    Sample chapter walkthrough · Step {sampleTourStep + 1} of{" "}
                    {SAMPLE_STEPS.length}
                  </p>
                  <h2
                    id="sample-chapter-tour-title"
                    className="mt-1 text-lg font-bold text-white sm:text-xl"
                  >
                    {SAMPLE_STEPS[sampleTourStep].title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSampleTourStep(null)}
                  aria-label="Close sample chapter walkthrough"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2F2F2F] text-neutral-300 transition-colors hover:bg-[#222] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>
              <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[1.15fr_0.85fr]">
                <div className="flex min-h-[220px] items-center justify-center bg-black p-3 sm:min-h-[300px] sm:p-5">
                  <img
                    src={SAMPLE_STEPS[sampleTourStep].image}
                    alt={SAMPLE_STEPS[sampleTourStep].imageAlt}
                    className="max-h-[42vh] w-full rounded-lg object-contain lg:max-h-[54vh]"
                  />
                </div>
                <div className="flex flex-col justify-center gap-5 p-4 sm:p-6">
                  <p className="text-sm leading-relaxed text-neutral-300">
                    {SAMPLE_STEPS[sampleTourStep].description}
                  </p>
                  <p className="rounded-xl border border-[#2F2F2F] bg-[#0A0A0A] p-3 text-xs leading-relaxed text-neutral-400">
                    These bundled illustrations are examples for the tour, not
                    a real chapter import. The walkthrough does not scrape or
                    publish comic content.
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSampleTourStep((current) =>
                          Math.max(0, (current ?? 0) - 1)
                        )
                      }
                      disabled={sampleTourStep === 0}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#2F2F2F] px-3 text-sm font-semibold text-neutral-200 transition-colors hover:bg-[#202020] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </button>
                    {sampleTourStep === SAMPLE_STEPS.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setSampleTourStep(null)}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
                      >
                        Finish
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setSampleTourStep((current) =>
                            Math.min(
                              SAMPLE_STEPS.length - 1,
                              (current ?? 0) + 1
                            )
                          )
                        }
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#3B82F6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
                      >
                        Next
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>,
          document.body
        )}
    </div>
  );
}
