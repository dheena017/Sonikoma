import React from "react";
import { Users } from "lucide-react";
import type { CharacterDNA } from "@/features/intelligence/series/api/aiSeries";
import InspectorEmptyState from "./InspectorEmptyState";

export interface CastDNATabProps {
  cast: CharacterDNA[];
}

const CastDNATab: React.FC<CastDNATabProps> = ({ cast }) => (
  <div className="space-y-4 animate-in fade-in">
    <section className="overflow-hidden rounded-2xl border border-[#2A2A2A] bg-[#181818] shadow-md">
      <header className="flex items-center gap-2 border-b border-[#262626] bg-white/[0.02] px-4 py-3">
        <Users className="h-3.5 w-3.5 text-blue-400" />
        <div>
          <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-white">
            Character DNA Vault
          </h2>
          <p className="mt-0.5 text-[11px] text-neutral-400">
            Consistent styling and voice details for your cast
          </p>
        </div>
      </header>
      <div className="space-y-3 p-3">
        {cast.length > 0 ? (
          cast.map((character, characterIndex) => (
            <div
              key={character.id || character.character_id || characterIndex}
              className="flex items-start gap-3 rounded-xl border border-[#2A2A2A] bg-[#141414] p-3"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-sm font-bold text-blue-200">
                {character.name?.charAt(0) || "C"}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-white">{character.name}</span>
                  <span className="rounded-md border border-blue-500/25 bg-blue-600/15 px-2 py-0.5 font-mono text-[10px] text-blue-200">
                    {character.role}
                  </span>
                </div>
                {character.visual_summary && (
                  <p className="text-xs leading-relaxed text-neutral-300">
                    {character.visual_summary}
                  </p>
                )}
                {character.signature_traits?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {character.signature_traits.map((trait, traitIndex) => (
                      <span
                        key={`${character.id || characterIndex}-trait-${traitIndex}`}
                        className="rounded border border-[#2A2A2A] bg-white/[0.04] px-2 py-0.5 font-mono text-[9px] text-neutral-400"
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <InspectorEmptyState
            title="No character DNA yet"
            description="Character profiles will appear here once they are added to this series."
          />
        )}
      </div>
    </section>
  </div>
);

export default CastDNATab;
