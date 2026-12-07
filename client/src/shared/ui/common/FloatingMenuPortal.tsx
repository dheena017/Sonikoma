import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface FloatingMenuPortalProps {
  isOpen: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  width?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Renders a compact floating dropdown menu into document.body anchored to a
 * trigger element so parent `overflow-hidden` cards or tables never clip it.
 */
export default function FloatingMenuPortal({
  isOpen,
  anchorEl,
  onClose,
  width = 176,
  className = "",
  children,
}: FloatingMenuPortalProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(
    null
  );

  useLayoutEffect(() => {
    if (!isOpen || !anchorEl) {
      setPosition(null);
      return;
    }

    const updatePosition = () => {
      if (!anchorEl) return;
      const rect = anchorEl.getBoundingClientRect();
      const menuRect = menuRef.current?.getBoundingClientRect();
      const menuWidth = menuRect?.width || width;
      const menuHeight = menuRect?.height || 200;
      const gap = 6;
      const margin = 8;

      const left = Math.min(
        Math.max(margin, rect.right - menuWidth),
        Math.max(margin, window.innerWidth - menuWidth - margin)
      );

      let top = rect.bottom + gap;
      if (top + menuHeight > window.innerHeight - margin) {
        const aboveTop = rect.top - gap - menuHeight;
        top =
          aboveTop >= margin
            ? aboveTop
            : Math.max(margin, window.innerHeight - menuHeight - margin);
      }

      setPosition({ top, left });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    return () => window.removeEventListener("resize", updatePosition);
  }, [isOpen, anchorEl, width, children]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (anchorEl?.contains(target)) return;
      onClose();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const handleScroll = (event: Event) => {
      const target = event.target as Node | null;
      if (target && menuRef.current?.contains(target)) return;
      onClose();
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [isOpen, anchorEl, onClose]);

  if (!isOpen || !anchorEl || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      ref={menuRef}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        top: position ? `${position.top}px` : "-9999px",
        left: position ? `${position.left}px` : "-9999px",
        width: `${width}px`,
        visibility: position ? "visible" : "hidden",
      }}
      className={`bg-[#14141A]/95 backdrop-blur-xl border border-white/15 rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.85)] p-1 z-[10000] space-y-0.5 select-none ${className}`}
    >
      {children}
    </div>,
    document.body
  );
}
