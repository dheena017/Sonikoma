import React from "react";

export interface EditorHeaderFrameProps {
  left?: React.ReactNode;
  center?: React.ReactNode;
  right?: React.ReactNode;
  bottom?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  centerClassName?: string;
}

export default function EditorHeaderFrame({
  left,
  center,
  right,
  bottom,
  children,
  className = "",
  centerClassName = "",
}: EditorHeaderFrameProps) {
  if (children) {
    return (
      <div
        className={`editor-header-frame relative flex flex-col w-full shrink-0 overflow-x-clip rounded-2xl border border-neutral-800 bg-neutral-950/80 p-2 sm:p-3 backdrop-blur-xl shadow-[0_8px_30px_rgba(0,0,0,0.5)] select-none z-30 ${className}`}
      >
        {children}
      </div>
    );
  }

  if (bottom) {
    return (
      <div
        className={`editor-header-frame relative flex flex-col w-full shrink-0 gap-2 sm:gap-2.5 overflow-x-clip rounded-2xl border border-neutral-800 bg-neutral-950/80 p-2.5 sm:p-3 backdrop-blur-xl shadow-[0_8px_30px_rgba(0,0,0,0.5)] select-none z-30 ${className}`}
      >
        <div className="flex w-full items-center justify-between gap-2 min-w-0">
          <div className="editor-header-frame__left flex min-w-0 items-center gap-2 shrink-0">
            {left}
          </div>
          {center && (
            <div
              className={`editor-header-frame__center flex items-center justify-center min-w-0 ${centerClassName || "flex-1"}`}
            >
              {center}
            </div>
          )}
          <div
            className={`editor-header-frame__right flex min-w-0 items-center justify-end gap-1.5 sm:gap-2 ${
              center ? "shrink-0" : "ml-auto"
            } max-w-full overflow-x-auto no-scrollbar py-0.5`}
          >
            {right}
          </div>
        </div>
        <div className="editor-header-frame__bottom w-full pt-1.5 border-t border-neutral-800/40 min-w-0">
          {bottom}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`editor-header-frame relative flex flex-wrap sm:flex-nowrap w-full min-h-12 shrink-0 items-center justify-between gap-2 overflow-x-clip rounded-2xl border border-neutral-800 bg-neutral-950/80 p-2 sm:p-3 backdrop-blur-xl shadow-[0_8px_30px_rgba(0,0,0,0.5)] select-none z-30 ${className}`}
    >
      <div className="editor-header-frame__left flex min-w-0 items-center gap-2 shrink-0">
        {left}
      </div>
      {center && (
        <div
          className={`editor-header-frame__center flex items-center justify-center min-w-0 ${centerClassName || "flex-1"}`}
        >
          {center}
        </div>
      )}
      <div
        className={`editor-header-frame__right flex min-w-0 items-center justify-start sm:justify-end gap-1.5 sm:gap-2 ${
          center ? "shrink-0" : "ml-auto"
        } max-w-full overflow-x-auto no-scrollbar py-0.5`}
      >
        {right}
      </div>
    </div>
  );
}
