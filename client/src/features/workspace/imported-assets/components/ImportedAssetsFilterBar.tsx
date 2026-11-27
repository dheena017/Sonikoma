import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownUp,
  CheckCircle2,
  Layers,
  CircleDashed,
  Sparkles,
  Filter,
  ChevronDown,
  Rows,
  LayoutGrid,
  Image as ImageIcon,
  Smartphone,
  Maximize2,
} from"lucide-react";

export type AssetFilterStatus =
  |"all"
  |"selected"
  |"in_storyboard"
  |"not_in_storyboard"
  |"portrait"
  |"landscape"
  |"tall_strip"
  |"too_tall_strip";

export type AssetSortOrder ="asc" |"desc";

export interface ImportedAssetsFilterBarProps {
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
  filterStatus: AssetFilterStatus;
  setFilterStatus: (status: AssetFilterStatus) => void;
  sortOrder: AssetSortOrder;
  setSortOrder: (order: AssetSortOrder) => void;
  viewLayout:"scroll" |"grid";
  setViewLayout: (layout:"scroll" |"grid") => void;
  totalAssetsCount: number;
  filteredAssetsCount: number;
  selectedCount: number;
  inStoryboardCount: number;
}

export const ImportedAssetsFilterBar: React.FC<
  ImportedAssetsFilterBarProps
> = ({
  searchQuery,
  setSearchQuery,
  filterStatus,
  setFilterStatus,
  sortOrder,
  setSortOrder,
  viewLayout,
  setViewLayout,
  totalAssetsCount,
  filteredAssetsCount,
  selectedCount,
  inStoryboardCount,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const toggleDropdown = useCallback(() => {
    if (isDropdownOpen) {
      setIsDropdownOpen(false);
    } else if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + 6,
        left: rect.left,
      });
      setIsDropdownOpen(true);
    }
  }, [isDropdownOpen]);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        (btnRef.current && btnRef.current.contains(event.target as Node)) ||
        (dropdownRef.current && dropdownRef.current.contains(event.target as Node))
      ) {
        return;
      }
      setIsDropdownOpen(false);
    };
    const handleScrollOrResize = () => setIsDropdownOpen(false);

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isDropdownOpen]);

  const getStatusLabel = () => {
    switch (filterStatus) {
      case "in_storyboard":
        return "Placed";
      case "not_in_storyboard":
        return "Unused";
      case "selected":
        return "Selected";
      case "portrait":
        return "Portrait";
      case "landscape":
        return "Landscape";
      case "tall_strip":
        return "Tall Strip";
      case "too_tall_strip":
        return "Too Tall";
      default:
        return "All";
    }
  };

  return (
    <div className="flex items-center gap-2 font-mono text-xs select-none shrink-0">
      {/* Filter Status Dropdown Menu */}
      <div className="relative shrink-0 z-30">
        <button
          ref={btnRef}
          type="button"
          onClick={toggleDropdown}
          className={`h-8 px-2 sm:px-3 rounded-xl border text-[11px] font-mono font-bold flex items-center gap-1 sm:gap-1.5 transition-all cursor-pointer shadow-sm ${
            filterStatus !== "all"
              ? "bg-blue-600/20 border-blue-500/40 text-blue-300"
              : "bg-neutral-950/80 border-neutral-800 text-neutral-300 hover:text-white hover:border-neutral-700"
          }`}
        >
          <Filter className="w-3.5 h-3.5 text-blue-400" />
          <span>{getStatusLabel()}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 ${
              isDropdownOpen ? "rotate-180 text-blue-400" : ""
            }`}
          />
        </button>

        {isDropdownOpen &&
          createPortal(
            <div
              ref={dropdownRef}
              style={{
                position: "fixed",
                top: dropdownPos.top,
                left: Math.max(8, Math.min(dropdownPos.left, window.innerWidth - 220)),
                zIndex: 9999,
              }}
              className="w-52 max-h-[420px] overflow-y-auto bg-neutral-900/95 border border-neutral-800 rounded-2xl shadow-2xl backdrop-blur-xl p-1.5 animate-in fade-in zoom-in-95 duration-150 flex flex-col gap-1 select-none"
            >
            {/* Status Section */}
            <div className="px-2 py-1 text-[9px] uppercase font-bold text-neutral-500 tracking-wider">
              Status Filter
            </div>

            <button
              type="button"
              onClick={() => {
                setFilterStatus("all");
                setIsDropdownOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all text-left cursor-pointer ${
                filterStatus ==="all"
                  ?"bg-[#2A2A2A] text-[#60A5FA] border border-[#3B82F6]/30"
                  :"text-neutral-300 hover:bg-neutral-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden 2xl:inline">All Assets</span>
              </div>
              <span className="text-[10px] text-neutral-400 font-normal">
                {totalAssetsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterStatus("in_storyboard");
                setIsDropdownOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all text-left cursor-pointer ${
                filterStatus ==="in_storyboard"
                  ?"bg-[#2A2A2A] text-[#60A5FA] border border-[#3B82F6]/30"
                  :"text-neutral-300 hover:bg-neutral-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>In Storyboard</span>
              </div>
              <span className="text-[10px] text-[#60A5FA] font-normal">
                {inStoryboardCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterStatus("not_in_storyboard");
                setIsDropdownOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all text-left cursor-pointer ${
                filterStatus ==="not_in_storyboard"
                  ?"bg-amber-600/25 text-amber-300 border border-amber-500/30"
                  :"text-neutral-300 hover:bg-neutral-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <CircleDashed className="w-3.5 h-3.5 text-amber-400" />
                <span>Unused Assets</span>
              </div>
              <span className="text-[10px] text-amber-300 font-normal">
                {Math.max(0, totalAssetsCount - inStoryboardCount)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterStatus("selected");
                setIsDropdownOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all text-left cursor-pointer ${
                filterStatus ==="selected"
                  ?"bg-cyan-600/25 text-blue-300 border border-blue-500/30"
                  :"text-neutral-300 hover:bg-neutral-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
                <span>Selected Only</span>
              </div>
              <span className="text-[10px] text-blue-300 font-normal">
                {selectedCount}
              </span>
            </button>

            {/* Orientation Section Divider */}
            <div className="my-1 border-t border-neutral-800" />
            <div className="px-2 py-1 text-[9px] uppercase font-bold text-neutral-500 tracking-wider">
              Orientation
            </div>

            <button
              type="button"
              onClick={() => {
                setFilterStatus("portrait");
                setIsDropdownOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all text-left cursor-pointer ${
                filterStatus ==="portrait"
                  ?"bg-purple-600/25 text-purple-300 border border-purple-500/30"
                  :"text-neutral-300 hover:bg-neutral-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <ImageIcon className="w-3.5 h-3.5 text-purple-400" />
                <span>Portrait</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterStatus("landscape");
                setIsDropdownOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all text-left cursor-pointer ${
                filterStatus ==="landscape"
                  ?"bg-sky-600/25 text-sky-300 border border-sky-500/30"
                  :"text-neutral-300 hover:bg-neutral-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
                <span>Landscape</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterStatus("tall_strip");
                setIsDropdownOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all text-left cursor-pointer ${
                filterStatus ==="tall_strip"
                  ?"bg-blue-600/25 text-blue-300 border border-blue-500/30"
                  :"text-neutral-300 hover:bg-neutral-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <Smartphone className="w-3.5 h-3.5 text-blue-400" />
                <span>Tall Strip</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setFilterStatus("too_tall_strip");
                setIsDropdownOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all text-left cursor-pointer ${
                filterStatus ==="too_tall_strip"
                  ?"bg-rose-600/25 text-rose-300 border border-rose-500/30"
                  :"text-neutral-300 hover:bg-neutral-800 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-xs">⚠️</span>
                <span>Too Tall Strip</span>
              </div>
            </button>
          </div>,
          document.body
        )}
      </div>

      {/* View Toggle */}
      <div className="flex items-center bg-neutral-950/90 p-0.5 rounded-xl border border-neutral-800 shadow-inner shrink-0">
        <button
          type="button"
          onClick={() => setViewLayout("scroll")}
          title="Horizontal Scroll View"
          className={`h-7 px-2.5 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
            viewLayout ==="scroll"
              ?"bg-blue-600 text-white shadow-sm"
              :"text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900"
          }`}
        >
          <Rows className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline">Scroll</span>
        </button>
        <button
          type="button"
          onClick={() => setViewLayout("grid")}
          title="Grid View"
          className={`h-7 px-2.5 rounded-lg text-[11px] font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
            viewLayout ==="grid"
              ?"bg-blue-600 text-white shadow-sm"
              :"text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900"
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline">Grid</span>
        </button>
      </div>
    </div>
  );
};

export default ImportedAssetsFilterBar;
