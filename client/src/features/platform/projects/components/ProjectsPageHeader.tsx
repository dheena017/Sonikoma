import React, { useState } from "react";
import { Search, Plus, X, Globe, Sparkles, ArrowRight } from "lucide-react";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";

interface ProjectsPageHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNewSeries: () => void;
  onOpenScraper?: () => void;
  onOpenAiStudio?: () => void;
}

export default function ProjectsPageHeader({
  searchQuery,
  onSearchChange,
  onNewSeries,
  onOpenScraper,
  onOpenAiStudio,
}: ProjectsPageHeaderProps) {
  const [quickUrl, setQuickUrl] = useState("");

  const handleQuickImport = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickUrl.trim();
    if (!trimmed) {
      onOpenScraper?.();
      return;
    }
    const target = `/scraper?url=${encodeURIComponent(trimmed)}`;
    const nav = (window as any).navigateTo;
    if (typeof nav === "function") nav(target);
    else window.location.href = target;
  };

  return (
    <div className="mb-6 flex flex-col gap-5 pb-6 border-b border-[#2F2F2F] text-left">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#E5E5E5] leading-tight font-sans">
            Welcome to{" "}
            <span className="text-[#3B82F6]">Projects Studio</span>
          </h1>
          <p className="text-[#9CA3AF] text-xs sm:text-sm font-sans leading-relaxed max-w-xl">
            Browse and organize your webtoon series, chapters, and video projects
            with automated panel slicing and 2.5D camera motions.
          </p>
        </div>

        {/* Right CTA Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenScraper && (
            <button
              type="button"
              onClick={onOpenScraper}
              className="flex items-center gap-2 bg-[#161616] hover:bg-[#1E1E1E] text-neutral-200 hover:text-white px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#2F2F2F] hover:border-[#3B82F6]/45 transition-all cursor-pointer active:scale-95"
            >
              <Globe className="w-4 h-4 text-[#60A5FA]" />
              <span>Scraper</span>
            </button>
          )}

          {onOpenAiStudio && (
            <button
              type="button"
              onClick={onOpenAiStudio}
              className="flex items-center gap-2 bg-[#161616] hover:bg-[#1E1E1E] text-neutral-200 hover:text-white px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#2F2F2F] hover:border-[#3B82F6]/45 transition-all cursor-pointer active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-[#60A5FA]" />
              <span>AI Series Studio</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNewSeries}
            aria-label="Start new series"
            className="flex items-center gap-2 bg-[#3B82F6] hover:bg-[#2563EB] text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider shadow-md border border-[#3B82F6]/30 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>New Series</span>
          </button>
        </div>
      </div>

      {/* Search + Quick URL Scrape Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="relative group">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280] group-focus-within:text-[#3B82F6] transition-colors" />
          <input
            type="text"
            placeholder="Search projects, chapters, authors, or genres..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-10 bg-[#121212] border border-[#2F2F2F] hover:border-neutral-600 focus:border-[#3B82F6]/60 rounded-xl pl-10 pr-9 text-xs sm:text-sm text-[#E5E5E5] outline-none font-sans transition-all placeholder:text-[#6B7280]"
          />
          {searchQuery && (
            <Tooltip text="Clear search" placement="top">
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-white p-0.5 rounded transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          )}
        </div>

        <form onSubmit={handleQuickImport} className="flex items-center gap-2">
          <div className="relative flex-1 group">
            <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#60A5FA]/70 group-focus-within:text-[#3B82F6] transition-colors" />
            <input
              type="url"
              value={quickUrl}
              onChange={(e) => setQuickUrl(e.target.value)}
              placeholder="Paste webtoon/manga URL for quick import..."
              className="w-full h-10 bg-[#121212] border border-[#2F2F2F] hover:border-neutral-600 focus:border-[#3B82F6]/60 rounded-xl pl-10 pr-3 text-xs sm:text-sm text-[#E5E5E5] outline-none font-sans transition-all placeholder:text-[#6B7280]"
            />
          </div>
          <button
            type="submit"
            className="h-10 px-4 rounded-xl bg-[#181818] hover:bg-[#3B82F6] border border-[#3B82F6]/45 text-[#93C5FD] hover:text-white text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <span>Quick Import</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
