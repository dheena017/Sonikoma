import React from "react";
import { type LucideIcon } from "lucide-react";
import { Tooltip } from "@/shared/ui/common/TooltipPortal";

export interface SidebarNavItemConfig {
  id: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  onClick: () => void;
  onMouseEnter?: () => void;
  disabled?: boolean;
  badge?: string | number;
  highlightBadge?: boolean;
  isProcessing?: boolean;
}

export interface SidebarNavGroupConfig {
  title: string;
  items: SidebarNavItemConfig[];
}

interface CollapsibleSidebarFrameProps {
  isOpen: boolean;
  onClose: () => void;
  desktopBreakpoint?: "md" | "lg";
  groups: SidebarNavGroupConfig[];
  footer?: React.ReactNode;
}

const BREAKPOINT_CLASSES = {
  lg: {
    backdrop: "lg:hidden",
    asideDesktop:
      "lg:static lg:top-auto lg:bottom-auto lg:h-full lg:translate-x-0 lg:z-10 lg:shadow-none",
    asideOpen: "translate-x-0 shadow-[10px_0_30px_rgba(0,0,0,0.65)] lg:w-64",
    asideClosed: "-translate-x-full pointer-events-none lg:pointer-events-auto lg:w-14",
  },
  md: {
    backdrop: "md:hidden",
    asideDesktop:
      "md:static md:top-auto md:bottom-auto md:h-full md:translate-x-0 md:z-10 md:shadow-none",
    asideOpen: "translate-x-0 shadow-[10px_0_30px_rgba(0,0,0,0.65)] md:w-64",
    asideClosed: "-translate-x-full pointer-events-none md:pointer-events-auto md:w-14",
  },
} as const;

/**
 * Shared single-component navigation sidebar that sits below the fixed top header.
 * Collapses into a compact icon navigation bar (w-14) on desktop when closed and
 * expands smoothly (w-64) pushing main page content to the right when opened.
 */
export const CollapsibleSidebarFrame: React.FC<CollapsibleSidebarFrameProps> = ({
  isOpen,
  onClose,
  desktopBreakpoint = "lg",
  groups,
  footer,
}) => {
  const bp = BREAKPOINT_CLASSES[desktopBreakpoint];

  return (
    <>
      {isOpen && (
        <div
          className={`${bp.backdrop} fixed inset-0 top-[calc(var(--desktop-titlebar-h,0px)+3.5rem)] bg-black/60 backdrop-blur-xs z-30 transition-opacity duration-200`}
          onClick={onClose}
        />
      )}

      <aside
        className={`bg-[#121212] overflow-hidden select-none shrink-0 flex flex-col justify-between z-40 transition-[width,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] fixed top-[calc(var(--desktop-titlebar-h,0px)+3.5rem)] bottom-[var(--desktop-statusbar-h,0px)] left-0 w-64 ${bp.asideDesktop} ${
          isOpen ? bp.asideOpen : bp.asideClosed
        }`}
      >
        {/* Scrollable Navigation Groups */}
        <nav
          aria-label="Sidebar Navigation"
          className={`flex-1 overflow-y-auto overflow-x-hidden min-h-0 custom-scrollbar pt-2 pb-2 ${
            isOpen ? "px-3 space-y-4" : "px-2.5 space-y-2.5"
          }`}
        >
          {groups.map((group, groupIdx) => (
            <div key={group.title} className="space-y-1.5">
              {groupIdx > 0 && (
                <div
                  className={
                    isOpen
                      ? "w-full h-px bg-[#2F2F2F] my-2"
                      : "w-6 h-px bg-[#2F2F2F] mx-auto my-2"
                  }
                />
              )}

              {isOpen && (
                <h4 className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.14em] font-sans px-2.5 mb-1 truncate">
                  {group.title}
                </h4>
              )}

              <ul className={isOpen ? "space-y-1" : "space-y-2"}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.id} className="relative flex justify-center">
                      <Tooltip
                        text={item.label}
                        placement="right"
                        disabled={isOpen}
                      >
                        <button
                          type="button"
                          onClick={item.onClick}
                          onMouseEnter={item.onMouseEnter}
                          disabled={item.disabled}
                          aria-label={item.label}
                          className={`relative group flex items-center cursor-pointer transition-all duration-150 disabled:opacity-35 disabled:cursor-not-allowed active:scale-[0.98] outline-none ${
                            isOpen
                              ? `w-full justify-between px-3 py-2 rounded-xl text-[13px] font-sans text-left ${
                                  item.active
                                    ? "bg-[#3B82F6]/15 text-white border border-[#3B82F6]/35 font-semibold"
                                    : "text-neutral-300 bg-transparent hover:text-white hover:bg-[#1E1E1E] border border-transparent hover:border-[#2F2F2F] font-medium"
                                }`
                              : `w-9 h-9 justify-center rounded-xl border ${
                                  item.active
                                    ? "bg-[#3B82F6] border-[#3B82F6] text-white shadow-[0_2px_10px_rgba(59,130,246,0.3)]"
                                    : "bg-[#141414]/70 border-transparent text-neutral-400 hover:bg-[#1E1E1E] hover:border-[#2F2F2F] hover:text-white"
                                }`
                          } ${
                            item.isProcessing ? "ring-1 ring-[#3B82F6]/50" : ""
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`h-4 w-4 shrink-0 transition-colors duration-150 ${
                                isOpen
                                  ? item.active
                                    ? "text-[#60A5FA]"
                                    : "text-neutral-400 group-hover:text-[#60A5FA]"
                                  : item.active
                                  ? "text-white"
                                  : "text-neutral-400 group-hover:text-white"
                              }`}
                            />
                            {isOpen && (
                              <span className="truncate whitespace-nowrap">
                                {item.label}
                              </span>
                            )}
                          </div>

                          {item.badge !== undefined &&
                            (isOpen ? (
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-sans font-bold shrink-0 tabular-nums ${
                                  item.highlightBadge && !item.active
                                    ? "bg-[#3B82F6] text-white"
                                    : item.active
                                    ? "bg-[#3B82F6]/25 text-[#93C5FD] border border-[#3B82F6]/40"
                                    : "bg-[#1E1E1E] border border-[#2F2F2F] text-neutral-400"
                                }`}
                              >
                                {item.badge}
                              </span>
                            ) : (
                              <span
                                className={`absolute -top-1.5 -right-1.5 h-[18px] min-w-[18px] text-[9px] font-bold font-mono rounded-full flex items-center justify-center px-1 border-2 z-20 tabular-nums ${
                                  item.active
                                    ? "bg-[#121212] text-[#93C5FD] border-[#3B82F6]"
                                    : "bg-[#3B82F6] text-white border-[#121212]"
                                }`}
                              >
                                {item.badge}
                              </span>
                            ))}

                          {item.isProcessing && isOpen && (
                            <span className="h-2 w-2 rounded-full bg-[#3B82F6] animate-ping shrink-0" />
                          )}
                        </button>
                      </Tooltip>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Footer */}
        {footer && (
          <div
            className={`shrink-0 ${
              isOpen
                ? "p-3 space-y-2 border-t border-[#2F2F2F]"
                : "px-2.5 pb-3 pt-2.5 border-t border-[#2F2F2F] flex flex-col items-center gap-1.5"
            }`}
          >
            {footer}
          </div>
        )}
      </aside>
    </>
  );
};

export default CollapsibleSidebarFrame;
