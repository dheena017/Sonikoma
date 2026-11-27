import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Crown,
  Swords,
  Shield,
  BookOpen,
  Sparkles,
  Wand2,
  Copy,
  Check,
  Eye,
  Scissors,
  Palette,
  Volume2,
  Loader2,
  Layers,
  Sparkle,
  User,
} from "lucide-react";
import { aiSeriesApi, type CharacterDNA } from "@/features/intelligence/series/api/aiSeries";
import { DIFFUSION_MODELS } from "@/features/intelligence/series/constants/seriesConfig";

export interface CharacterDetailModalProps {
  character: CharacterDNA | null;
  isOpen: boolean;
  onClose: () => void;
  seriesId?: string;
  imageModel?: string;
  onGenerateArt?: (character: CharacterDNA, model?: string) => Promise<void>;
  isGeneratingArt?: boolean;
  onCopyDNA?: (character: CharacterDNA) => void;
  isCopied?: boolean;
}

export const CharacterDetailModal: React.FC<CharacterDetailModalProps> = ({
  character,
  isOpen,
  onClose,
  seriesId = "",
  imageModel = "flux-anime",
  onGenerateArt,
  isGeneratingArt = false,
  onCopyDNA,
  isCopied = false,
}) => {
  const [activeTab, setActiveTab] = useState<"overview" | "diffusion">("overview");
  const [selectedModel, setSelectedModel] = useState<string>(imageModel || "flux-anime");
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    if (imageModel) setSelectedModel(imageModel);
  }, [imageModel]);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen || !character) return null;

  const app = character.visual_appearance || {};
  const accessories =
    app.accessories?.length ? app.accessories : character.accessories || [];
  const charName = character.character_name || character.name || "Unknown Character";
  const role = (character.role || "supporting").toLowerCase();
  const voiceId = character.voice_id || "Not specified";
  const hasPortrait = !!(character.character_image_url || character.reference_image_url);
  const portraitUrl = character.character_image_url || character.reference_image_url;

  // Role badges & styling
  const getRoleTheme = () => {
    if (role.includes("protag") || role.includes("lead")) {
      return {
        label: "Protagonist / Hero",
        icon: <Crown className="w-4 h-4 text-blue-400" />,
        badgeClass: "bg-blue-500/15 border-blue-500/40 text-blue-300",
      };
    }
    if (role.includes("antag") || role.includes("rival") || role.includes("villain")) {
      return {
        label: "Antagonist / Rival",
        icon: <Swords className="w-4 h-4 text-blue-400" />,
        badgeClass: "bg-blue-500/15 border-blue-500/40 text-blue-300",
      };
    }
    if (role.includes("mentor") || role.includes("guide")) {
      return {
        label: "Mentor / Strategist",
        icon: <BookOpen className="w-4 h-4 text-blue-400" />,
        badgeClass: "bg-blue-500/15 border-blue-500/40 text-blue-300",
      };
    }
    return {
      label: "Supporting Ally",
      icon: <Shield className="w-4 h-4 text-blue-400" />,
      badgeClass: "bg-blue-500/15 border-blue-500/40 text-blue-300",
    };
  };

  const theme = getRoleTheme();

  // Find active model details
  const activeModelMeta = DIFFUSION_MODELS.find((m) => m.id === selectedModel) || DIFFUSION_MODELS[0];
  const triggerPrefix = (activeModelMeta as any)?.trigger ? `${(activeModelMeta as any).trigger}, ` : "";

  // Full Diffusion prompt for character anchor
  const diffusionPrompt = `${triggerPrefix}full body character concept art, ${charName}, ${character.role}, ${
    app.face || "sharp features"
  }, ${app.hair || character.hair_color || "styled hair"}, ${app.eyes || character.eye_color || "striking eyes"}, ${
    app.build || "slender build"
  }, ${app.clothing || character.clothing_palette || "court attire"}, ${
    accessories.join(", ")
  }, ${character.visual_prompt || ""}, pure solid plain white background, isolated on pure white background, zero background scenery, clean 2D manhwa webtoon linework, high detail masterpiece`;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(diffusionPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handlePlayVoice = () => {
    setIsPlayingVoice(true);
    setTimeout(() => setIsPlayingVoice(false), 2200);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-canvas p-3 backdrop-blur-md animate-in fade-in duration-200 sm:p-6"
      onClick={onClose}
      data-modal="true"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="character-detail-title"
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface-panel text-text-primary shadow-2xl shadow-black/60"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Glow Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-accent-blue/30 via-accent-blue/10 to-transparent" />

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border-subtle bg-canvas-subtle px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-border-subtle bg-surface-elevated p-2 text-accent-blue">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 id="character-detail-title" className="text-xl font-bold text-neutral-100 tracking-tight">{charName}</h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${theme.badgeClass}`}
                >
                  {theme.icon}
                  {theme.label}
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Character DNA Vault & Multi-Episode Anchor Specification
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onCopyDNA ? onCopyDNA(character) : handleCopyPrompt()}
              className="hidden items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-panel sm:inline-flex"
            >
              {isCopied ? <Check className="w-3.5 h-3.5 text-blue-400" /> : <Copy className="w-3.5 h-3.5" />}
              {isCopied ? "DNA Copied" : "Copy DNA"}
            </button>

            <button
              onClick={onClose}
              className="rounded-lg p-2 text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Split Layout */}
        <div className="grid flex-1 grid-cols-1 gap-0 divide-y divide-border-subtle overflow-y-auto md:grid-cols-12 md:divide-x md:divide-y-0">
          {/* Left Column: Portrait & Quick Actions (md:col-span-4) */}
          <div className="flex flex-col items-center bg-canvas p-5 md:col-span-4">
            {/* Background-Free Concept Art Preview */}
            <div className="group relative flex aspect-[3/4] w-full max-w-[240px] items-center justify-center overflow-hidden rounded-2xl border-2 border-border-subtle bg-canvas-subtle shadow-xl">
              {hasPortrait ? (
                <img
                  src={portraitUrl}
                  alt={charName}
                  className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="text-center p-4 flex flex-col items-center justify-center">
                  <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-border-subtle bg-surface-elevated text-text-secondary shadow-inner">
                    <User className="w-8 h-8 opacity-60" />
                  </div>
                  <p className="text-xs font-semibold text-neutral-300">No Concept Art Yet</p>
                  <p className="text-[11px] text-neutral-500 mt-1 max-w-[160px]">
                    Generate background-free isolated portrait for visual lock
                  </p>
                </div>
              )}

              {/* Status Badge */}
              <div className="absolute top-2.5 left-2.5">
                <span className="rounded-full border border-border-subtle bg-surface-panel/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-text-secondary shadow">
                  {hasPortrait ? "Isolated Lock" : "Unrendered"}
                </span>
              </div>
            </div>

            {/* Quick Action Button */}
            <div className="w-full max-w-[240px] mt-4 space-y-2">
              <button
                onClick={() => onGenerateArt?.(character, selectedModel)}
                disabled={isGeneratingArt}
                className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-transform disabled:opacity-50"
              >
                {isGeneratingArt ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Diffusing No-BG Art...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4 text-blue-200" />
                    <span>{hasPortrait ? "Regenerate Art (No BG)" : "Generate Art (No BG)"}</span>
                  </>
                )}
              </button>

              <button
                onClick={handlePlayVoice}
                className="btn-secondary flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors"
              >
                <Volume2 className={`w-3.5 h-3.5 text-blue-400 ${isPlayingVoice ? "animate-pulse" : ""}`} />
                <span>{isPlayingVoice ? "Sample Playing..." : `Voice (${voiceId.split("-").pop() || "Neural"})`}</span>
              </button>
            </div>

            {/* Visual Summary Card */}
            <div className="mt-4 w-full max-w-[240px] rounded-xl border border-border-subtle bg-surface-panel p-3 text-left">
              <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">
                Visual Digest
              </div>
              {character.visual_summary ? (
                <p className="text-xs text-neutral-300 leading-relaxed italic">
                  {character.visual_summary}
                </p>
              ) : (
                <p className="text-xs text-neutral-500 italic">No appearance summary provided.</p>
              )}
            </div>
          </div>

          {/* Right Column: Tabbed Deep Specifications (md:col-span-8) */}
          <div className="flex flex-col bg-canvas-subtle p-6 md:col-span-8">
            {/* Tabs Bar */}
            <div className="mb-5 flex items-center gap-1 rounded-xl border border-border-subtle bg-canvas p-1">
              <button
                onClick={() => setActiveTab("overview")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === "overview"
                    ? "border border-border-subtle bg-surface-elevated text-accent-blue shadow-sm"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>All Details</span>
              </button>

              <button
                onClick={() => setActiveTab("diffusion")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === "diffusion"
                    ? "border border-border-subtle bg-surface-elevated text-accent-blue shadow-sm"
                    : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Diffusion Tokens</span>
              </button>
            </div>

            {/* All character details */}
            {activeTab === "overview" && (
              <div className="space-y-4">
                <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border-subtle bg-surface-panel p-3">
                    <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block mb-1">
                      Age & Build
                    </span>
                    <p className="text-sm font-semibold text-neutral-200">
                      {app.age || character.age || "Not specified"}
                    </p>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {app.build || character.build || "Not specified"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-surface-panel p-3">
                    <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block mb-1">
                      Gender & Role
                    </span>
                    <p className="text-sm font-semibold text-neutral-200 capitalize">
                      {character.gender || "Not specified"}
                    </p>
                    <p className="text-xs text-neutral-400 mt-0.5 capitalize">
                      {character.role || "Not specified"}
                    </p>
                  </div>
                </div>

                {/* Facial Features */}
                <div className="rounded-xl border border-border-subtle bg-surface-panel p-4">
                  <div className="flex items-center gap-2 mb-2 text-xs font-bold text-neutral-300">
                    <User className="w-4 h-4 text-blue-400" />
                    <span>Facial Structure & Expressions</span>
                  </div>
                  <p className="rounded-lg border border-border-subtle bg-canvas-subtle p-3 text-xs leading-relaxed text-neutral-300">
                    {app.face || "Not specified"}
                  </p>
                </div>

                {/* Hair & Eyes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border-subtle bg-surface-panel p-3.5">
                    <div className="flex items-center gap-2 mb-1.5 text-xs font-bold text-neutral-300">
                      <Scissors className="w-3.5 h-3.5 text-blue-400" />
                      <span>Hair Traits</span>
                    </div>
                    <p className="text-xs text-neutral-300 leading-relaxed">
                      {app.hair || character.hair_color || "Not specified"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-surface-panel p-3.5">
                    <div className="flex items-center gap-2 mb-1.5 text-xs font-bold text-neutral-300">
                      <Eye className="w-3.5 h-3.5 text-blue-400" />
                      <span>Eye Traits & Gaze</span>
                    </div>
                    <p className="text-xs text-neutral-300 leading-relaxed">
                      {app.eyes || character.eye_color || "Not specified"}
                    </p>
                  </div>
                </div>
                </div>

            {/* Wardrobe & Props */}
              <div className="space-y-4">
                <div className="rounded-xl border border-border-subtle bg-surface-panel p-4">
                  <div className="flex items-center gap-2 mb-2 text-xs font-bold text-neutral-300">
                    <Palette className="w-4 h-4 text-blue-400" />
                    <span>Primary Court Wardrobe & Attire</span>
                  </div>
                  <p className="rounded-lg border border-border-subtle bg-canvas-subtle p-3 text-xs leading-relaxed text-neutral-300">
                    {app.clothing || character.clothing_palette || "Not specified"}
                  </p>
                </div>

                {/* Accessories & Weapons */}
                <div className="rounded-xl border border-border-subtle bg-surface-panel p-4">
                  <div className="flex items-center gap-2 mb-3 text-xs font-bold text-neutral-300">
                    <Sparkle className="w-4 h-4 text-blue-400" />
                    <span>Signature Accessories & Relics</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {accessories.length > 0 ? (
                      accessories.map((acc, i) => (
                        <span
                          key={i}
                          className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas-subtle px-3 py-1.5 font-mono text-xs text-neutral-200 shadow-sm"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                          {acc}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-neutral-500 italic">None specified</span>
                    )}
                  </div>
                </div>

                {/* Signature Traits */}
                <div className="rounded-xl border border-border-subtle bg-surface-panel p-4">
                  <div className="flex items-center gap-2 mb-2.5 text-xs font-bold text-neutral-300">
                    <Crown className="w-4 h-4 text-blue-400" />
                    <span>Distinct Visual Signatures</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(character.signature_traits || []).map((trait, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-md text-xs font-medium border border-blue-500/30 bg-blue-950/40 text-blue-300"
                      >
                        {trait}
                      </span>
                    ))}
                    {(character.signature_traits || []).length === 0 && (
                      <span className="text-xs text-neutral-500 italic">None specified</span>
                    )}
                  </div>
                </div>
              </div>

            {/* Voice Profile */}
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface-panel p-4">
                  <div>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block">
                      Voice Profile
                    </span>
                    <p className="text-base font-bold text-neutral-200 mt-0.5">{voiceId}</p>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Assigned voice for this character
                    </p>
                  </div>
                  <button
                    onClick={handlePlayVoice}
                    className="btn-primary flex items-center gap-2 rounded-xl p-3 text-xs font-semibold transition-transform"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{isPlayingVoice ? "Playing..." : "Test Audio"}</span>
                  </button>
                </div>

              </div>
              </div>
            )}

            {/* Diffusion Tokens & Manhwa Model Selector */}
            {activeTab === "diffusion" && (
              <div className="space-y-4">
                {/* Dedicated Model Selector */}
                <div className="space-y-2 rounded-xl border border-border-subtle bg-surface-panel p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                      <span>Dedicated Manhwa & Webtoon Model</span>
                    </span>
                    <span className="rounded border border-accent-blue/30 bg-accent-blue/10 px-2 py-0.5 font-mono text-[10px] text-accent-blue">
                      {(activeModelMeta as any)?.architecture || "SDXL"}
                    </span>
                  </div>

                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full cursor-pointer rounded-lg border border-border-subtle bg-canvas-subtle px-3 py-2 text-xs text-text-primary focus:border-accent-blue focus:outline-none"
                  >
                    <optgroup label="⚡ Dedicated Manhwa & Webtoon (SDXL)">
                      <option value="John6666/toonystark-korean-webtoon-xl-pony10-sdxl">
                        ToonyStark Korean Webtoon XL (Pony V6) — Dynamic Poses
                      </option>
                      <option value="John6666/mam-max-manhwa-v1-sdxl">
                        MAM-MAX Manhwa V1 (SDXL) — Modern Action & Fantasy
                      </option>
                      <option value="yongjinchoi/sdxl-webtoon-model">
                        YongjinChoi SDXL Webtoon — Standard Characters & Scenes
                      </option>
                    </optgroup>
                    <optgroup label="🌟 FLUX.1 LoRAs (Next-Gen Quality)">
                      <option value="adarshnagrikar/studio-ai-manhwa">
                        FLUX.1 Studio AI Manhwa LoRA (Trigger: manhwa style)
                      </option>
                      <option value="dandaodn/webtoon">
                        FLUX.1 Webtoon Strip LoRA (Trigger: webtoon)
                      </option>
                      <option value="jinwook28/HF-manhwa-1">
                        FLUX.1 Jinwook Manhwa-1 — High-Res Webtoon
                      </option>
                    </optgroup>
                    <optgroup label="🔥 Anime & Manga Powerhouses">
                      <option value="cagliostrolab/animagine-xl-3.1">
                        Animagine XL 3.1 — Industry Standard Checkpoint
                      </option>
                      <option value="parsee-mizuhashi/mangaka">
                        Mangaka Monochrome Ink (SDXL) — B&W Comic Panels
                      </option>
                    </optgroup>
                    <optgroup label="🚀 Fast Free-Tier Default">
                      <option value="flux-anime">
                        Flux Anime 2D Webtoon (Pollinations Fast Tier)
                      </option>
                    </optgroup>
                  </select>

                  <p className="text-[11px] text-neutral-400 leading-relaxed pt-1">
                    {(activeModelMeta as any)?.trigger
                      ? `Target model active trigger phrase: "${(activeModelMeta as any).trigger}" automatically injected into diffusion pipeline.`
                      : "General high-definition manhwa prompt formulation."}
                  </p>
                </div>

                {character.visual_prompt && (
                  <div className="rounded-xl border border-border-subtle bg-surface-panel p-4">
                    <span className="text-xs font-bold text-neutral-300">
                      Character Visual Prompt
                    </span>
                    <p className="mt-2 break-words rounded-lg border border-border-subtle bg-canvas-subtle p-3 font-mono text-xs leading-relaxed text-neutral-300">
                      {character.visual_prompt}
                    </p>
                  </div>
                )}

                <div className="rounded-xl border border-border-subtle bg-surface-panel p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-400" />
                      <span>Consistent Character Diffusion Prompt</span>
                    </span>
                    <button
                      onClick={handleCopyPrompt}
                      className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface-elevated px-2.5 py-1 text-xs font-medium text-text-secondary transition-colors hover:text-text-primary"
                    >
                      {copiedPrompt ? <Check className="w-3 h-3 text-blue-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedPrompt ? "Copied" : "Copy Prompt"}</span>
                    </button>
                  </div>
                  <p className="select-all break-words rounded-lg border border-border-subtle bg-canvas p-3 font-mono text-xs leading-relaxed text-neutral-300">
                    {diffusionPrompt}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-2">
                    Inject this visual token sequence directly into Midjourney, Flux Anime, or Stable Diffusion for exact character consistency.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-border-subtle bg-canvas-subtle px-6 py-3.5">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <span className="h-2 w-2 rounded-full bg-accent-blue" />
            <span>Character locked in Project Memory Canon</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => onGenerateArt?.(character, selectedModel)}
              disabled={isGeneratingArt}
              className="btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-transform disabled:opacity-50"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{hasPortrait ? "Regenerate Art (No BG)" : "Generate Art (No BG)"}</span>
            </button>

            <button
              onClick={onClose}
              className="btn-secondary rounded-xl px-4 py-2 text-xs font-medium transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default CharacterDetailModal;
