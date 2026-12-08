import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  UploadCloud,
  Trash2,
  Plus,
  ArrowDownAZ,
  ArrowUpDown,
  X,
  ImageIcon,
  FolderUp,
} from "lucide-react";

export interface LocalImageUploadZoneProps {
  selectedFiles: File[];
  setSelectedFiles: React.Dispatch<React.SetStateAction<File[]>>;
  onUploadImages?: (files: FileList | File[]) => void;
  addNotification: (
    message: string,
    type: "error" | "info" | "success" | "warning"
  ) => void;
  variant?: "full" | "cardOnly" | "queueOnly";
}

function formatTotalSize(files: File[]): string {
  const bytes = files.reduce((acc, f) => acc + (f.size || 0), 0);
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const LocalImageUploadZone: React.FC<LocalImageUploadZoneProps> = ({
  selectedFiles,
  setSelectedFiles,
  onUploadImages,
  addNotification,
  variant = "full",
}) => {
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewUrls = useMemo(
    () =>
      variant === "cardOnly"
        ? []
        : selectedFiles.map((file) => URL.createObjectURL(file)),
    [selectedFiles, variant]
  );

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files).filter((f) =>
        f.type.startsWith("image/")
      );
      if (filesArray.length > 0) {
        setSelectedFiles((prev) => [...prev, ...filesArray]);
      } else {
        addNotification(
          "Only image files (PNG, JPG, WEBP, GIF, SVG) are supported.",
          "warning"
        );
      }
      e.target.value = "";
    }
  };

  const handleDropFiles = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const filesArray = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith("image/")
      );
      if (filesArray.length > 0) {
        setSelectedFiles((prev) => [...prev, ...filesArray]);
      } else {
        addNotification(
          "Only image files (PNG, JPG, WEBP, GIF, SVG) are supported.",
          "warning"
        );
      }
    }
  };

  const handleSortByName = () => {
    setSelectedFiles((prev) =>
      [...prev].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, {
          numeric: true,
          sensitivity: "base",
        })
      )
    );
  };

  const handleReverseOrder = () => {
    setSelectedFiles((prev) => [...prev].reverse());
  };

  const handleExecuteUpload = () => {
    if (selectedFiles.length === 0) {
      addNotification("Please select or drop image files first.", "error");
      return;
    }
    if (onUploadImages) {
      const count = selectedFiles.length;
      onUploadImages(selectedFiles);
      addNotification(
        `Queued ${count} image${count > 1 ? "s" : ""} for upload`,
        "info"
      );
      setSelectedFiles([]);
    }
  };

  const showDropCard = variant === "full" || variant === "cardOnly";
  const showQueue = (variant === "full" || variant === "queueOnly") && selectedFiles.length > 0;

  return (
    <div className={variant === "cardOnly" ? "h-full" : "space-y-3"}>
      {showDropCard && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={handleDropFiles}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          aria-label="Upload local chapter images"
          className={`relative rounded-2xl border border-dashed p-4 flex flex-col justify-between gap-3.5 transition-all cursor-pointer ${
            variant === "cardOnly" ? "h-full" : ""
          } ${
            isDraggingOver
              ? "border-[#3B82F6] bg-[#3B82F6]/12 shadow-md"
              : "border-[#2F2F2F] hover:border-[#3B82F6]/55 bg-[#121212] hover:bg-[#161616]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center text-[#3B82F6] shrink-0">
                <UploadCloud className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 text-left">
                <p className="text-xs font-bold text-white truncate">
                  Upload Local Images
                </p>
                <p className="text-[10px] text-neutral-400 font-mono truncate">
                  PNG · JPG · WEBP · SVG
                </p>
              </div>
            </div>
            {selectedFiles.length > 0 && (
              <span className="shrink-0 rounded-full border border-[#3B82F6] bg-[#3B82F6] px-2 py-0.5 text-[10px] font-mono font-bold text-white">
                {selectedFiles.length}
              </span>
            )}
          </div>

          <span className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#2F2F2F] bg-[#1E1E1E] hover:bg-[#2A2A2A] hover:border-neutral-600 px-4 text-xs font-bold text-white transition-colors whitespace-nowrap">
            <FolderUp className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>
              {selectedFiles.length > 0 ? "Add More Pages" : "Browse Images"}
            </span>
          </span>

          <div className="text-[10.5px] font-mono text-neutral-500 truncate">
            Drop pages here or click to browse
          </div>
        </div>
      )}

      {showQueue && (
        <div className="space-y-3 bg-[#121212] border border-[#2F2F2F] rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] pb-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] px-2.5 py-1 text-xs font-mono font-bold text-white">
                <ImageIcon className="w-3.5 h-3.5 text-[#3B82F6]" />
                {selectedFiles.length}{" "}
                {selectedFiles.length === 1 ? "Page" : "Pages"} Ready
              </span>
              <span className="text-xs font-mono text-neutral-400">
                {formatTotalSize(selectedFiles)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleSortByName}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] px-2.5 text-[11px] font-bold text-white hover:bg-[#2A2A2A] hover:border-neutral-600 transition-colors cursor-pointer"
              >
                <ArrowDownAZ className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Sort A–Z</span>
              </button>
              <button
                type="button"
                onClick={handleReverseOrder}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] px-2.5 text-[11px] font-bold text-white hover:bg-[#2A2A2A] hover:border-neutral-600 transition-colors cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Reverse</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedFiles([])}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#2F2F2F] bg-[#1E1E1E] px-2.5 text-[11px] font-bold text-neutral-300 hover:text-white hover:bg-[#2A2A2A] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Clear All</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-64 overflow-y-auto p-1 rounded-xl">
            {selectedFiles.map((file, idx) => (
              <div
                key={`${file.name}-${file.lastModified}-${idx}`}
                className="relative group rounded-xl overflow-hidden border border-[#262626] hover:border-[#3B82F6]/50 bg-[#161616] aspect-square transition-colors"
              >
                <img
                  src={previewUrls[idx]}
                  alt={file.name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-1.5 left-1.5 rounded-md bg-black/75 border border-white/10 px-1.5 py-0.5 text-[9px] font-mono font-bold text-[#93C5FD]">
                  #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
                  }}
                  aria-label={`Remove ${file.name}`}
                  className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-black/75 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
                <div className="absolute bottom-0 inset-x-0 bg-black/80 px-2 py-1 text-[9.5px] text-neutral-300 truncate font-mono">
                  {file.name}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExecuteUpload}
            className="w-full py-3 px-4 bg-[#3B82F6] hover:bg-[#2563EB] border border-blue-400/40 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-lg shadow-blue-500/20 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              Import {selectedFiles.length}{" "}
              {selectedFiles.length === 1 ? "Page" : "Pages"} into Studio
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
