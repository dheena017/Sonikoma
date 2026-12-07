import React from "react";
import { SonikomaLogo } from "@/shared/ui/branding";

interface RouteLoadingFallbackProps {
  status?: string;
  subtitle?: string;
}

export default function RouteLoadingFallback({
  status = "Loading...",
  subtitle,
}: RouteLoadingFallbackProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full flex-1 min-h-[240px] flex flex-col items-center justify-center p-6 select-none"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="relative flex items-center justify-center">
          <SonikomaLogo iconOnly size="md" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#2F2F2F] border-t-[#3B82F6] animate-spin"
          />
        </div>

        <div className="space-y-1">
          <p className="text-sm font-medium text-[#E5E5E5] tracking-tight">
            {status}
          </p>
          {subtitle && (
            <p className="text-xs text-[#9CA3AF] max-w-xs leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
