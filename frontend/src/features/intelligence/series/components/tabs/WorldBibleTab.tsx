import React from "react";
import { Globe } from "lucide-react";
import InspectorEmptyState from "./InspectorEmptyState";

export interface WorldBibleTabProps {
  logline?: string;
  worldBible?: Record<string, unknown>;
}

const WorldBibleTab: React.FC<WorldBibleTabProps> = ({ logline, worldBible }) => {
  const hasLogline = Boolean(logline?.trim());
  const hasWorldBible = Boolean(worldBible && Object.keys(worldBible).length > 0);

  return (
    <div className="space-y-4 animate-in fade-in">
      <section className="overflow-hidden rounded-2xl border border-[#2A2A2A] bg-[#181818] shadow-md">
        <header className="flex items-center gap-2 border-b border-[#262626] bg-white/[0.02] px-4 py-3">
          <Globe className="h-3.5 w-3.5 text-blue-400" />
          <div>
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
              World Bible & Setting Lore
            </h2>
            <p className="mt-0.5 text-[11px] text-neutral-400">
              Continuity rules, magic systems, and environmental atmosphere
            </p>
          </div>
        </header>
        <div className="space-y-3 p-3">
          {hasLogline ? (
            <div className="space-y-2 rounded-xl border border-[#2A2A2A] bg-[#141414] p-3">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-blue-400">
                Core Logline
              </span>
              <p className="text-xs leading-relaxed text-neutral-200">{logline}</p>
            </div>
          ) : hasWorldBible ? (
            <InspectorEmptyState
              title="No logline registered"
              description="Add a series logline to provide context for the world rules."
            />
          ) : null}

          {hasWorldBible ? (
            <div className="space-y-2 rounded-xl border border-[#2A2A2A] bg-[#141414] p-3">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-blue-400">
                Continuity & Lore Rules
              </span>
              <pre className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-neutral-300">
                {JSON.stringify(worldBible, null, 2)}
              </pre>
            </div>
          ) : hasLogline ? (
            <InspectorEmptyState
              title="No continuity rules yet"
              description="World lore and continuity rules will appear here when available."
            />
          ) : null}

          {!hasLogline && !hasWorldBible && (
            <InspectorEmptyState
              title="World Bible is empty"
              description="The series logline and continuity rules will appear here when available."
            />
          )}
        </div>
      </section>
    </div>
  );
};

export default WorldBibleTab;
