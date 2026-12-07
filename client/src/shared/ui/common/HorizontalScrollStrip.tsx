import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface HorizontalScrollStripProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  scrollStep?: number;
}

/**
 * Horizontal pill/tab strip with left and right arrow navigation buttons
 * and the native browser horizontal scrollbar hidden.
 */
export const HorizontalScrollStrip: React.FC<HorizontalScrollStripProps> = ({
  children,
  className = "",
  innerClassName = "",
  scrollStep = 160,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState({
    hasOverflow: false,
    canScrollLeft: false,
    canScrollRight: false,
  });

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setScrollState({
      hasOverflow: maxScroll > 2,
      canScrollLeft: el.scrollLeft > 2,
      canScrollRight: el.scrollLeft < maxScroll - 2,
    });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    updateScrollState();
    const rafId = requestAnimationFrame(updateScrollState);

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScrollState)
        : null;
    resizeObserver?.observe(el);

    const mutationObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(updateScrollState)
        : null;
    mutationObserver?.observe(el, { childList: true, subtree: true });

    window.addEventListener("resize", updateScrollState);
    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState]);

  const handleScrollBy = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * scrollStep, behavior: "smooth" });
  };

  return (
    <div className={`relative flex items-center gap-1.5 min-w-0 ${className}`}>
      {scrollState.hasOverflow && (
        <button
          type="button"
          onClick={() => handleScrollBy(-1)}
          disabled={!scrollState.canScrollLeft}
          aria-label="Scroll left"
          title="Scroll left"
          className="h-7 w-7 rounded-lg border border-[#2F2F2F] bg-[#181818] hover:bg-[#2A2A2A] hover:border-neutral-600 text-neutral-300 hover:text-white disabled:opacity-30 disabled:cursor-default disabled:hover:bg-[#181818] disabled:hover:border-[#2F2F2F] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      )}

      <div
        ref={scrollRef}
        onScroll={updateScrollState}
        className={`flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto horizontal-scroll-hidden scroll-smooth ${innerClassName}`}
      >
        {children}
      </div>

      {scrollState.hasOverflow && (
        <button
          type="button"
          onClick={() => handleScrollBy(1)}
          disabled={!scrollState.canScrollRight}
          aria-label="Scroll right"
          title="Scroll right"
          className="h-7 w-7 rounded-lg border border-[#2F2F2F] bg-[#181818] hover:bg-[#2A2A2A] hover:border-neutral-600 text-neutral-300 hover:text-white disabled:opacity-30 disabled:cursor-default disabled:hover:bg-[#181818] disabled:hover:border-[#2F2F2F] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

export default HorizontalScrollStrip;
