import React from "react";
import {
  Globe,
  Clapperboard,
  Sparkles,
  Languages,
  Bot,
  Image as ImageIcon,
  ArrowUpRight,
} from "lucide-react";
import { navigateToDashboardPath } from "../utils/dashboardHelpers";

interface StudioLauncherItem {
  id: string;
  title: string;
  desc: string;
  tag: string;
  route: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDIO_LAUNCHERS: StudioLauncherItem[] = [
  {
    id: "scraper",
    title: "Webtoon Scraper",
    desc: "Import chapters from URLs or upload comic strips into assets.",
    tag: "Ingest",
    route: "/scraper",
    icon: Globe,
  },
  {
    id: "editor",
    title: "Storyboard Editor",
    desc: "Arrange sliced scenes, keyframe 2.5D motion & render videos.",
    tag: "Editor",
    route: "/scraper/editor",
    icon: Clapperboard,
  },
  {
    id: "translate",
    title: "Translate Studio",
    desc: "Translate dialogue bubbles, narrator scripts & scene beats.",
    tag: "Localization",
    route: "/scraper/editor?tab=translation",
    icon: Languages,
  },
  {
    id: "ai-series",
    title: "AI Series Studio",
    desc: "Build original series bibles, character sheets & chapters.",
    tag: "Generative",
    route: "/creative-suite/ai-series",
    icon: Sparkles,
  },
  {
    id: "agent",
    title: "Autonomous Agent",
    desc: "Automate end-to-end panel parsing, voices & video assembly.",
    tag: "Agent",
    route: "/creative-suite/agent",
    icon: Bot,
  },
  {
    id: "thumbnails",
    title: "Thumbnail Studio",
    desc: "Generate cover compositions and channel promo thumbnails.",
    tag: "Design",
    route: "/creative-suite/thumbnails",
    icon: ImageIcon,
  },
];

/** Six-card Obsidian & Blue studio launcher grid for direct Dashboard routing. */
export default function DashboardQuickLaunchers() {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/30 flex items-center justify-center text-[#60A5FA]">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[#E5E5E5]">
            Studio Workspaces
          </h2>
        </div>
        <span className="text-[11px] font-mono text-neutral-400">
          Quick launch
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {STUDIO_LAUNCHERS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateToDashboardPath(item.route)}
              className="group rounded-2xl border border-[#2F2F2F] bg-[#161616] hover:bg-[#1C1C1C] hover:border-[#3B82F6]/50 p-3.5 text-left transition-all duration-150 cursor-pointer active:scale-[0.99] flex flex-col justify-between gap-2.5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#101010] border border-[#262626] group-hover:border-[#3B82F6]/40 group-hover:bg-[#3B82F6]/10 flex items-center justify-center text-[#60A5FA] transition-colors shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[#111111] border border-[#262626] text-[10px] font-mono font-semibold text-[#93C5FD]">
                    {item.tag}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-neutral-500 group-hover:text-[#60A5FA] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
              </div>

              <div>
                <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-[#93C5FD] transition-colors">
                  {item.title}
                </h3>
                <p className="text-[11px] text-neutral-400 leading-relaxed mt-1 line-clamp-2">
                  {item.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
