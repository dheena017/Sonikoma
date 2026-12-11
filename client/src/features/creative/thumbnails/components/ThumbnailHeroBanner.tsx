import React from "react";
import { Youtube } from "lucide-react";

const ASPECT_DIMENSIONS_MAP: Record<string, string> = {
  "16:9": "1280×720 HD",
  "9:16": "720×1280 HD",
  "1:1": "1024×1024 HD",
  "4:5": "864×1080 HD",
  "4:3": "1024×768 HD",
  "21:9": "1680×720 HD",
};

interface ThumbnailHeroBannerProps {
  aspectRatio?: string;
  activePanelsCount?: number;
}

export const ThumbnailHeroBanner: React.FC<ThumbnailHeroBannerProps> = ({
  aspectRatio = "16:9",
  activePanelsCount = 0,
}) => {
  const dimensions = ASPECT_DIMENSIONS_MAP[aspectRatio] || "1280×720 HD";

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#2F2F2F] pb-4">
      <div className="space-y-1.5 max-w-2xl text-left">
        <h1 className="text-2xl sm:text-3xl font-black text-[#E5E5E5] tracking-tight leading-tight flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-[#1C1C1C] border border-[#2F2F2F] flex items-center justify-center text-[#3B82F6] shrink-0">
            <Youtube className="w-5 h-5" />
          </span>
          <span>
            AI YouTube{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#3B82F6] to-[#60A5FA]">
              Thumbnail Studio
            </span>
          </span>
        </h1>
        <p className="text-[#9CA3AF] text-xs sm:text-sm font-sans leading-relaxed">
          Transform chapter panels, climax moments, and AI prompts into high-CTR thumbnails with dramatic lighting, custom styles, and viral hook composition.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 self-start md:self-center shrink-0">
        {activePanelsCount > 0 && (
          <div className="px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-mono flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>{activePanelsCount} Story Panels Linked</span>
          </div>
        )}
        <div className="px-3.5 py-1.5 rounded-full bg-[#141414] border border-[#2F2F2F] text-[#D1D5DB] text-xs font-mono flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
          <span>
            {dimensions} &bull; {aspectRatio}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ThumbnailHeroBanner;
