import React, { useState, useEffect } from "react";
import { Search } from "lucide-react";
import GlobalSearchPanel from "./GlobalSearchPanel";

export interface GlobalSearchBarProps {
  className?: string;
  compact?: boolean;
  onSelectRoute?: (route: string) => void;
}

export const GlobalSearchBar: React.FC<GlobalSearchBarProps> = ({
  className = "",
  compact = false,
  onSelectRoute,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  // Global shortcut listener: Ctrl+K / Cmd+K / '/'
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "/" && !isInput && !isOpen) {
        e.preventDefault();
        setIsOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <div
        className={`flex items-center ${
          compact ? "lg:max-w-[220px]" : "lg:w-full lg:max-w-sm"
        } ${className}`}
      >
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Quick Find Search Panel"
          title="Quick Find (Ctrl+K or /)"
          className="group h-9 w-9 lg:w-full lg:px-3 rounded-xl bg-[#141414] hover:bg-[#1E1E1E] border border-[#2F2F2F] hover:border-neutral-500 flex items-center justify-center lg:justify-between gap-2 transition-all shadow-sm cursor-pointer active:scale-[0.99] shrink-0"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search className="w-4 h-4 text-[#6B7280] group-hover:text-[#3B82F6] transition-colors shrink-0" />
            <span className="hidden lg:inline text-xs text-[#6B7280] group-hover:text-neutral-300 font-sans tracking-wide truncate transition-colors">
              Quick Find (Ctrl+K or /)
            </span>
          </span>

          <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[9px] font-mono font-bold text-[#9CA3AF] bg-[#181818] border border-[#2F2F2F] rounded-md shadow-sm shrink-0">
            ⌘K
          </kbd>
        </button>
      </div>

      <GlobalSearchPanel
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSelectRoute={onSelectRoute}
      />
    </>
  );
};

export const QuickFindCommandBar = GlobalSearchBar;
export default GlobalSearchBar;
