import { useState, useEffect } from "react";
import { SonikomaLogo } from "@/shared/ui/branding";

export type ThemeMode = "dark" | "light";

interface LoadingPageProps {
  themeMode?: ThemeMode;
  status?: string;
  subtitle?: string;
  progress?: number;
}

export default function LoadingPage({
  status = "Loading...",
  subtitle,
  progress,
  themeMode,
}: LoadingPageProps) {
  const [activeMode, setActiveMode] = useState<ThemeMode>(themeMode || "dark");

  useEffect(() => {
    if (themeMode) {
      setActiveMode(themeMode);
    } else {
      const currentMode = document.documentElement.getAttribute(
        "data-mode"
      ) as ThemeMode | null;
      if (currentMode) {
        setActiveMode(currentMode);
      } else {
        const mq = window.matchMedia("(prefers-color-scheme: dark)");
        setActiveMode(mq.matches ? "dark" : "light");
      }
    }
  }, [themeMode]);

  const clampedProgress =
    typeof progress === "number" ? Math.min(100, Math.max(0, progress)) : null;
  const isLight = activeMode === "light";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center p-6 overflow-hidden select-none ${
        isLight ? "bg-slate-50 text-slate-900" : "bg-[#07080c] text-[#E5E5E5]"
      }`}
    >
      <div className="flex flex-col items-center gap-4 text-center max-w-xs w-full">
        <div className="relative flex items-center justify-center">
          <SonikomaLogo iconOnly size="md" themeMode={activeMode} />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -inset-1.5 rounded-full border-2 border-t-[#3B82F6] animate-spin ${
              isLight ? "border-slate-200" : "border-[#2F2F2F]"
            }`}
          />
        </div>

        <div className="space-y-1">
          <p className="text-sm font-medium tracking-tight">{status}</p>
          {subtitle && (
            <p
              className={`text-xs leading-relaxed ${
                isLight ? "text-slate-500" : "text-[#9CA3AF]"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>

        {clampedProgress !== null && (
          <div className="w-48 flex flex-col items-center gap-1.5">
            <div
              className={`w-full h-1 rounded-full overflow-hidden ${
                isLight ? "bg-slate-200" : "bg-[#1E1E1E]"
              }`}
            >
              <div
                className="h-full rounded-full bg-[#3B82F6] transition-all duration-300"
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
            <span
              className={`text-[11px] font-mono ${
                isLight ? "text-slate-500" : "text-[#9CA3AF]"
              }`}
            >
              {clampedProgress}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
