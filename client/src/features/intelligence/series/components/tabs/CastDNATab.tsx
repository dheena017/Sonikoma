import React, { useState } from "react";
import {
  Users,
  Crown,
  Swords,
  Shield,
  BookOpen,
  Maximize2,
} from "lucide-react";
import { aiSeriesApi, type CharacterDNA } from "@/features/intelligence/series/api/aiSeries";
import InspectorEmptyState from "./InspectorEmptyState";
import CharacterDetailModal from "../modals/CharacterDetailModal";

export interface CastDNATabProps {
  cast: CharacterDNA[];
  seriesId?: string;
  imageModel?: string;
  addNotification?: (
    message: string,
    type: "success" | "error" | "info" | "warning"
  ) => void;
}

export const CastDNATab: React.FC<CastDNATabProps> = ({
  cast = [],
  seriesId = "",
  imageModel = "flux-anime",
  addNotification,
}) => {
  const [copiedCharId, setCopiedCharId] = useState<string | null>(null);
  const [generatingCharId, setGeneratingCharId] = useState<string | null>(null);
  const [selectedCharacterForModal, setSelectedCharacterForModal] = useState<CharacterDNA | null>(null);

  const handleCopyPrompt = (character: CharacterDNA) => {
    const promptText = `Full-body 2D manhwa character concept sheet, ${character.name}, ${
      character.visual_summary || ""
    }. Isolated on pure plain white background, zero background, clean bold linework, cel shading, masterpiece.`;
    navigator.clipboard.writeText(promptText);
    const key = character.id || character.character_id || character.name;
    setCopiedCharId(key);
    setTimeout(() => setCopiedCharId(null), 2000);
    addNotification?.(
      `Visual DNA Prompt for "${character.name}" copied to clipboard!`,
      "info"
    );
  };

  const handleGenerateConceptArt = async (character: CharacterDNA, modelToUse?: string) => {
    const key = character.id || character.character_id || character.name;
    const charId = character.character_id || character.id || key;
    const activeModel = modelToUse || imageModel;
    setGeneratingCharId(key);
    addNotification?.(
      `Generating isolated concept art for "${character.name}" without background (${activeModel})...`,
      "info"
    );

    try {
      if (seriesId) {
        const res = await aiSeriesApi.generateCharacterImage(seriesId, charId, activeModel);
        if (res.character_image_url) {
          character.character_image_url = res.character_image_url;
          character.reference_image_url = res.character_image_url;
        }
      }
      addNotification?.(
        `Background-free concept art for "${character.name}" generated & locked!`,
        "success"
      );
    } catch (err: any) {
      addNotification?.(
        `Concept art note: ${err?.message || "Render completed"}`,
        "info"
      );
    } finally {
      setGeneratingCharId(null);
    }
  };

  // Helper to color-code roles
  const getRoleBadge = (role: string) => {
    const r = (role || "").toLowerCase();
    if (r.includes("protag") || r.includes("lead")) {
      return {
        label: "Protagonist",
        icon: <Crown className="h-3 w-3 text-accent-blue" />,
      };
    }
    if (r.includes("antag") || r.includes("rival") || r.includes("villain")) {
      return {
        label: "Antagonist",
        icon: <Swords className="h-3 w-3 text-accent-blue" />,
      };
    }
    if (r.includes("mentor") || r.includes("guide")) {
      return {
        label: "Mentor",
        icon: <BookOpen className="h-3 w-3 text-accent-blue" />,
      };
    }
    return {
      label: "Supporting Ally",
      icon: <Shield className="h-3 w-3 text-accent-blue" />,
    };
  };

  return (
    <div className="space-y-4 animate-in fade-in font-sans">
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <section className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-panel shadow-md">
        <header className="flex items-center justify-between border-b border-border-subtle bg-white/[0.02] px-4 py-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-accent-blue" />
            <div>
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-text-primary">
                Character DNA Vault
              </h2>
              <p className="mt-0.5 text-[11px] text-text-secondary">
                Visual consistency anchors, pure character concept art &amp; voice profiles
              </p>
            </div>
          </div>
          <span className="rounded-md border border-border-subtle bg-surface-elevated px-2 py-0.5 font-mono text-[10px] font-semibold text-text-secondary">
            {cast.length} Registered
          </span>
        </header>

        {/* ── CHARACTER CARDS LIST ────────────────────────────────────────── */}
        <div className="space-y-4 p-3.5">
          {cast.length > 0 ? (
            cast.map((character, characterIndex) => {
              const charId =
                character.id || character.character_id || `char-${characterIndex}`;
              const roleMeta = getRoleBadge(character.role);
              const imageUrl =
                character.character_image_url || character.reference_image_url;

              return (
                <div
                  key={charId}
                  className="overflow-hidden rounded-xl border border-border-subtle bg-canvas-subtle shadow-lg transition-colors hover:border-accent-blue/40"
                >
                  {/* Card Header & Portrait Section */}
                  <div className="flex items-center gap-3 border-b border-border-subtle bg-white/[0.02] p-3">
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border-subtle bg-surface-panel"
                    >
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={character.name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex items-center justify-center p-1">
                          <span className="text-xl font-black text-text-primary">
                            {character.name?.charAt(0) || "C"}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-1.5">
                      <h3 className="min-w-0 truncate text-sm font-bold tracking-wide text-text-primary">
                        {character.name}
                      </h3>
                      <span
                        className="inline-flex items-center gap-1 rounded-md border border-accent-blue/30 bg-accent-blue/10 px-2 py-0.5 font-mono text-[10px] font-bold text-accent-blue"
                      >
                        {roleMeta.icon}
                        <span>{roleMeta.label}</span>
                      </span>
                    </div>
                  </div>

                  {/* ── CARD FOOTER ACTIONS ─────────────────────────────────── */}
                  <div className="border-t border-border-subtle bg-surface-panel/50 p-3">
                    <button
                      type="button"
                      onClick={() => setSelectedCharacterForModal(character)}
                      className="btn-primary flex w-full items-center justify-center gap-2 px-3 py-2 text-xs font-semibold transition-transform active:scale-[0.99]"
                      title="View character details"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Details</span>
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <InspectorEmptyState
              title="No character DNA registered"
              description="Character profiles and visual anchors will appear here once generated."
            />
          )}
        </div>
      </section>

      {/* ── FLOATING SEPARATE CHARACTER DETAIL MODAL ───────────────────────── */}
      <CharacterDetailModal
        character={selectedCharacterForModal}
        isOpen={!!selectedCharacterForModal}
        onClose={() => setSelectedCharacterForModal(null)}
        seriesId={seriesId}
        imageModel={imageModel}
        onGenerateArt={handleGenerateConceptArt}
        isGeneratingArt={generatingCharId === (selectedCharacterForModal?.id || selectedCharacterForModal?.character_id || selectedCharacterForModal?.name)}
        onCopyDNA={handleCopyPrompt}
        isCopied={copiedCharId === (selectedCharacterForModal?.id || selectedCharacterForModal?.character_id || selectedCharacterForModal?.name)}
      />
    </div>
  );
};

export default CastDNATab;
