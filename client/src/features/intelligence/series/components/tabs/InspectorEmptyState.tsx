import React from "react";
import { Info } from "lucide-react";

export interface InspectorEmptyStateProps {
  title: string;
  description: string;
}

const InspectorEmptyState: React.FC<InspectorEmptyStateProps> = ({
  title,
  description,
}) => (
  <div
    role="status"
    className="rounded-xl border border-dashed border-[#2F2F2F] bg-[#141414] px-4 py-7 text-center"
  >
    <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#60A5FA]">
      <Info className="h-4 w-4" />
    </div>
    <h3 className="text-xs font-semibold text-neutral-200">{title}</h3>
    <p className="mt-1 text-[11px] leading-relaxed text-neutral-400">{description}</p>
  </div>
);

export default InspectorEmptyState;
