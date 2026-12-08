import React from "react";
import { Skeleton } from "@/shared/ui/loading";

export function ChapterScraperSkeleton() {
  return (
    <div className="space-y-5 animate-fade-in select-none">
      {/* Unified Hero + Right Series Overview Skeleton */}
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[#2F2F2F] bg-gradient-to-b from-[#181818] via-[#141414] to-[#101010] p-5 sm:p-6 shadow-xl grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-start">
        <div className="flex flex-col sm:flex-row gap-5 items-start min-w-0">
          <Skeleton className="w-32 sm:w-40 aspect-[2/3] shrink-0 rounded-2xl" />
          <div className="flex flex-col gap-3 flex-1 min-w-0 w-full">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-20 rounded-lg" />
              <Skeleton className="h-6 w-36 rounded-lg" />
            </div>
            <Skeleton className="h-8 w-2/3 rounded-xl" />
            <Skeleton className="h-4 w-full rounded-lg" />
            <Skeleton className="h-4 w-4/5 rounded-lg" />
            <div className="flex flex-wrap gap-2 pt-3 border-t border-[#262626]">
              <Skeleton className="h-8 w-32 rounded-xl" />
              <Skeleton className="h-8 w-28 rounded-xl" />
              <Skeleton className="h-8 w-28 rounded-xl" />
            </div>
          </div>
        </div>

        <div className="w-full xl:w-[320px] shrink-0 rounded-2xl border border-[#262626] bg-[#121212] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#222222] pb-2.5">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-7 w-24 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#262626] bg-[#161616] p-2.5 space-y-1.5"
              >
                <Skeleton className="h-3 w-16 rounded" />
                <Skeleton className="h-5 w-12 rounded" />
              </div>
            ))}
          </div>
          <Skeleton className="h-2 w-full rounded-full" />
        </div>
      </div>

      {/* Balanced Chapter List Rows Skeleton */}
      <div className="grid grid-cols-1 2xl:grid-cols-2 gap-2.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#262626] bg-[#141414] p-3"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Skeleton className="w-10 h-7 rounded-lg shrink-0" />
              <Skeleton className="w-14 h-10 rounded-lg shrink-0" />
              <div className="space-y-1.5 flex-1 min-w-0">
                <Skeleton className="h-4 w-44 max-w-full rounded-md" />
                <Skeleton className="h-3 w-32 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-8 w-24 rounded-xl shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default ChapterScraperSkeleton;
