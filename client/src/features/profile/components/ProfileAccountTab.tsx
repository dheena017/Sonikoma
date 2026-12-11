import React from "react";
import {
  User,
  Mail,
  Lock,
  Check,
  ChevronDown,
  Clock3,
  Globe,
  Briefcase,
  Camera,
  Loader2,
  Sliders,
  Activity,
  FolderKanban,
  Layers,
  Clapperboard,
  Timer,
  Plus,
  Sparkles,
  Brain,
  ArrowUpRight,
  RotateCcw,
} from "lucide-react";
import type {
  ProfileUserFormState,
  StudioDefaultsState,
  CreatorAnalyticsSummary,
} from "../hooks/useProfileState";

interface ProfileAccountTabProps {
  profileUser: ProfileUserFormState;
  setProfileUser: React.Dispatch<React.SetStateAction<ProfileUserFormState>>;
  isDirty: boolean;
  savingProfile: boolean;
  handleProfileSave: (e: React.FormEvent) => void;
  handleResetProfile: () => void;
  saveSuccess: boolean;
  avatarUploading: boolean;
  onUploadAvatarClick: () => void;

  studioDefaults: StudioDefaultsState;
  setStudioDefaults: React.Dispatch<React.SetStateAction<StudioDefaultsState>>;
  isDefaultsDirty: boolean;
  savingDefaults: boolean;
  defaultsSuccess: boolean;
  handleSaveStudioDefaults: (e?: React.FormEvent) => void;

  projectsList: any[];
  analytics: CreatorAnalyticsSummary;
  navigateTo?: (path: string) => void;
}

const ROLE_OPTIONS = [
  { value: "creator", label: "Creator" },
  { value: "writer", label: "Scriptwriter" },
  { value: "illustrator", label: "Panel Artist" },
  { value: "producer", label: "Video Producer" },
  { value: "admin", label: "Channel Admin" },
];

const LANGUAGE_OPTIONS = [
  { value: "en", label: "English (US)" },
  { value: "ko", label: "Korean (한국어)" },
  { value: "ja", label: "Japanese (日本語)" },
  { value: "zh", label: "Chinese (中文)" },
  { value: "fr", label: "French (Français)" },
  { value: "es", label: "Spanish (Español)" },
];

const TIMEZONE_OPTIONS = [
  { value: "UTC", label: "UTC" },
  { value: "Asia/Kolkata", label: "India Standard Time (IST)" },
  { value: "America/Los_Angeles", label: "Pacific Time (US & Canada)" },
  { value: "America/New_York", label: "Eastern Time (US & Canada)" },
  { value: "Europe/London", label: "London (GMT)" },
  { value: "Europe/Berlin", label: "Central Europe (CET)" },
  { value: "Asia/Tokyo", label: "Tokyo (JST)" },
  { value: "Asia/Seoul", label: "Seoul (KST)" },
  { value: "Australia/Sydney", label: "Sydney (AEST)" },
];

const ASPECT_OPTIONS: { id: "9:16" | "16:9" | "auto"; label: string; hint: string }[] = [
  { id: "9:16", label: "9:16 Vertical", hint: "Shorts / Reels" },
  { id: "16:9", label: "16:9 Widescreen", hint: "YouTube" },
  { id: "auto", label: "Auto Match", hint: "Panel ratio" },
];

const STUDIO_SHORTCUTS = [
  { label: "New Scrape", hint: "Import chapter", path: "/scraper", icon: Plus },
  { label: "All Projects", hint: "Manage library", path: "/projects", icon: FolderKanban },
  { label: "Creative Suite", hint: "Dub & audio studio", path: "/creative-suite/audio-studio", icon: Sparkles },
  { label: "AI Models", hint: "Select 1 engine per task", path: "/profile?tab=ai-models", icon: Brain },
];

const formatDuration = (seconds: number): string => {
  if (!seconds || seconds <= 0) return "0m";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
};

export default function ProfileAccountTab({
  profileUser,
  setProfileUser,
  isDirty,
  savingProfile,
  handleProfileSave,
  handleResetProfile,
  saveSuccess,
  avatarUploading,
  onUploadAvatarClick,
  studioDefaults,
  setStudioDefaults,
  isDefaultsDirty,
  savingDefaults,
  defaultsSuccess,
  handleSaveStudioDefaults,
  projectsList,
  analytics,
  navigateTo,
}: ProfileAccountTabProps) {
  const totalPanels = React.useMemo(
    () =>
      projectsList.reduce(
        (sum, p) => sum + (p?.panels_count || p?.imported_assets_count || 0),
        0
      ),
    [projectsList]
  );

  return (
    <div className="space-y-6 text-left">
      {/* 1. Account Identity & Localization */}
      <div className="bg-[#121212] border border-[#262626] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-[#222222]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-[#3B82F6]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white leading-tight">
                Account Identity & Localization
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Configure your display name, role, avatar, and regional studio settings
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onUploadAvatarClick}
            disabled={avatarUploading}
            className="h-9 px-3.5 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            {avatarUploading ? (
              <Loader2 className="w-3.5 h-3.5 text-[#3B82F6] animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5 text-[#3B82F6]" />
            )}
            <span>{avatarUploading ? "Uploading..." : "Change Photo"}</span>
          </button>
        </div>

        {saveSuccess && (
          <div className="mb-5 px-3.5 py-2.5 bg-[#161616] border border-[#3B82F6]/40 text-[#93C5FD] text-xs font-semibold rounded-xl flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Profile details saved.</span>
          </div>
        )}

        <form noValidate onSubmit={handleProfileSave} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Full Display Name */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-neutral-300 tracking-wider uppercase flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Full Display Name</span>
              </label>
              <input
                type="text"
                required
                value={profileUser.fullName}
                onChange={(e) =>
                  setProfileUser((prev) => ({
                    ...prev,
                    fullName: e.target.value,
                  }))
                }
                placeholder="Your creator name"
                className="w-full h-10 bg-[#0D0D0D] border border-[#262626] hover:border-[#383838] focus:border-[#3B82F6] rounded-xl px-3.5 text-xs font-medium text-white focus:outline-none transition-colors"
              />
            </div>

            {/* Fixed Email */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-neutral-400 tracking-wider uppercase flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Email Address</span>
                </span>
                <span className="text-[9px] bg-[#1E1E1E] text-neutral-400 px-2 py-0.5 rounded border border-[#2F2F2F] font-mono">
                  FIXED
                </span>
              </label>
              <div className="relative flex items-center">
                <div className="w-full h-10 bg-[#0A0A0A] border border-[#222222] rounded-xl pl-3.5 pr-9 text-xs font-mono text-neutral-400 flex items-center truncate select-all cursor-not-allowed">
                  {profileUser.email}
                </div>
                <Lock className="w-3.5 h-3.5 text-neutral-600 absolute right-3.5 pointer-events-none" />
              </div>
            </div>

            {/* Creator Role Dropdown */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-neutral-300 tracking-wider uppercase flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Studio Role</span>
              </label>
              <div className="relative flex items-center">
                <select
                  value={profileUser.role || "creator"}
                  onChange={(e) =>
                    setProfileUser((prev) => ({
                      ...prev,
                      role: e.target.value,
                    }))
                  }
                  className="w-full h-10 bg-[#0D0D0D] border border-[#262626] hover:border-[#383838] focus:border-[#3B82F6] rounded-xl pl-3.5 pr-9 text-xs font-medium text-white focus:outline-none transition-colors appearance-none cursor-pointer"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-[#141414] text-white"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-neutral-500 absolute right-3 pointer-events-none" />
              </div>
            </div>

            {/* Default Language */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-neutral-300 tracking-wider uppercase flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Default Script Language</span>
              </label>
              <div className="relative flex items-center">
                <select
                  value={profileUser.language || "en"}
                  onChange={(e) =>
                    setProfileUser((prev) => ({
                      ...prev,
                      language: e.target.value,
                    }))
                  }
                  className="w-full h-10 bg-[#0D0D0D] border border-[#262626] hover:border-[#383838] focus:border-[#3B82F6] rounded-xl pl-3.5 pr-9 text-xs font-medium text-white focus:outline-none transition-colors appearance-none cursor-pointer"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-[#141414] text-white"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-neutral-500 absolute right-3 pointer-events-none" />
              </div>
            </div>

            {/* Timezone */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-[11px] font-semibold text-neutral-300 tracking-wider uppercase flex items-center gap-1.5">
                <Clock3 className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Workspace Timezone</span>
              </label>
              <div className="relative flex items-center">
                <select
                  value={profileUser.timezone || "UTC"}
                  onChange={(e) =>
                    setProfileUser((prev) => ({
                      ...prev,
                      timezone: e.target.value,
                    }))
                  }
                  className="w-full h-10 bg-[#0D0D0D] border border-[#262626] hover:border-[#383838] focus:border-[#3B82F6] rounded-xl pl-3.5 pr-9 text-xs font-medium text-white focus:outline-none transition-colors appearance-none cursor-pointer"
                >
                  {TIMEZONE_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-[#141414] text-white"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-neutral-500 absolute right-3 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="border-t border-[#222222] pt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <span
                className={`w-2 h-2 rounded-full ${
                  isDirty ? "bg-[#3B82F6]" : "bg-neutral-600"
                }`}
              />
              <span>
                {isDirty ? "Unsaved changes ready" : "All profile changes saved"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isDirty && (
                <>
                  <button
                    type="button"
                    onClick={handleResetProfile}
                    disabled={savingProfile}
                    className="h-9 px-3.5 rounded-xl bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>Discard</span>
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="h-9 px-4 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] border border-[#3B82F6] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {savingProfile ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>{savingProfile ? "Saving..." : "Save Changes"}</span>
                  </button>
                </>
              )}
              {!isDirty && (
                <div className="h-9 px-3.5 rounded-xl border border-[#2F2F2F] bg-[#1E1E1E] text-neutral-300 text-xs font-semibold inline-flex items-center gap-1.5 select-none">
                  <Check className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span>Synced</span>
                </div>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* 2. Bottom Row: Studio Export Defaults + Workspace Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Left: Studio & Export Defaults */}
        <form
          onSubmit={handleSaveStudioDefaults}
          className="bg-[#121212] border border-[#262626] rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#222222]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                <Sliders className="w-4 h-4 text-[#3B82F6]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white leading-tight">
                  Studio & Export Defaults
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Default aspect ratio, video export quality, and narration pace
                </p>
              </div>
            </div>
          </div>

          {defaultsSuccess && (
            <div className="px-3.5 py-2 bg-[#161616] border border-[#3B82F6]/40 text-[#93C5FD] text-xs font-semibold rounded-xl flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>Studio defaults saved to your account.</span>
            </div>
          )}

          {/* Default Aspect Ratio Pills */}
          <div className="space-y-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-300 block">
              Default Video Aspect Ratio
            </label>
            <div className="grid grid-cols-3 gap-2">
              {ASPECT_OPTIONS.map((opt) => {
                const isSelected = studioDefaults.aspectRatio === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setStudioDefaults((prev) => ({
                        ...prev,
                        aspectRatio: opt.id,
                      }))
                    }
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#3B82F6] hover:bg-[#2563EB] border-[#3B82F6] text-white"
                        : "bg-[#1E1E1E] hover:bg-[#2A2A2A] border-[#2F2F2F] hover:border-neutral-600 text-white"
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        isSelected ? "text-blue-100" : "text-neutral-400"
                      }`}
                    >
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Export Resolution + Framerate + Audio + Narration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Export Resolution
              </label>
              <div className="relative">
                <select
                  value={studioDefaults.resolution}
                  onChange={(e) =>
                    setStudioDefaults((prev) => ({
                      ...prev,
                      resolution: e.target.value as StudioDefaultsState["resolution"],
                    }))
                  }
                  className="w-full h-9 bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] rounded-xl pl-3 pr-8 text-xs text-white focus:outline-none appearance-none cursor-pointer"
                >
                  <option value="720p" className="bg-[#141414]">720p HD</option>
                  <option value="1080p" className="bg-[#141414]">1080p Full HD</option>
                  <option value="4k" className="bg-[#141414]">4K Ultra HD</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-neutral-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Framerate
              </label>
              <div className="relative">
                <select
                  value={studioDefaults.framerate}
                  onChange={(e) =>
                    setStudioDefaults((prev) => ({
                      ...prev,
                      framerate: e.target.value as StudioDefaultsState["framerate"],
                    }))
                  }
                  className="w-full h-9 bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] rounded-xl pl-3 pr-8 text-xs text-white focus:outline-none appearance-none cursor-pointer"
                >
                  <option value="24fps" className="bg-[#141414]">24 FPS (Cinematic)</option>
                  <option value="30fps" className="bg-[#141414]">30 FPS (Standard)</option>
                  <option value="60fps" className="bg-[#141414]">60 FPS (Smooth)</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-neutral-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Audio Output Format
              </label>
              <div className="relative">
                <select
                  value={studioDefaults.audioFormat}
                  onChange={(e) =>
                    setStudioDefaults((prev) => ({
                      ...prev,
                      audioFormat: e.target.value as StudioDefaultsState["audioFormat"],
                    }))
                  }
                  className="w-full h-9 bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] rounded-xl pl-3 pr-8 text-xs text-white focus:outline-none appearance-none cursor-pointer"
                >
                  <option value="mp3" className="bg-[#141414]">MP3 (Balanced)</option>
                  <option value="wav" className="bg-[#141414]">WAV (Lossless)</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-neutral-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Narration Pacing
              </label>
              <div className="relative">
                <select
                  value={studioDefaults.narrationStyle}
                  onChange={(e) =>
                    setStudioDefaults((prev) => ({
                      ...prev,
                      narrationStyle: e.target.value as StudioDefaultsState["narrationStyle"],
                    }))
                  }
                  className="w-full h-9 bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] rounded-xl pl-3 pr-8 text-xs text-white focus:outline-none appearance-none cursor-pointer"
                >
                  <option value="concise" className="bg-[#141414]">Concise (Shorts)</option>
                  <option value="balanced" className="bg-[#141414]">Balanced (Recap)</option>
                  <option value="detailed" className="bg-[#141414]">Detailed (Deep Dive)</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-neutral-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#222222] flex items-center justify-between gap-3">
            <span className="text-[11px] text-neutral-400">
              Applies to new editor and export sessions
            </span>
            <button
              type="submit"
              disabled={!isDefaultsDirty || savingDefaults}
              className={`h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                isDefaultsDirty
                  ? "bg-[#3B82F6] hover:bg-[#2563EB] border-[#3B82F6] text-white cursor-pointer"
                  : "bg-[#1E1E1E] border-[#2F2F2F] text-neutral-400 cursor-default"
              }`}
            >
              {savingDefaults ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              <span>
                {savingDefaults
                  ? "Saving..."
                  : isDefaultsDirty
                  ? "Save Defaults"
                  : "Saved"}
              </span>
            </button>
          </div>
        </form>

        {/* Right: Production Overview & Studio Shortcuts */}
        <div className="bg-[#121212] border border-[#262626] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-[#222222]">
            <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 text-[#3B82F6]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white leading-tight">
                Workspace Overview
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Live production metrics and recent account activity
              </p>
            </div>
          </div>

          {/* Real Production KPIs */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#161616] border border-[#242424] rounded-xl p-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                <FolderKanban className="w-4 h-4 text-[#3B82F6]" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                  Projects
                </div>
                <div className="text-base font-bold text-white tabular-nums">
                  {projectsList.length}
                </div>
              </div>
            </div>

            <div className="bg-[#161616] border border-[#242424] rounded-xl p-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4 text-[#3B82F6]" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                  Total Panels
                </div>
                <div className="text-base font-bold text-white tabular-nums">
                  {totalPanels.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="bg-[#161616] border border-[#242424] rounded-xl p-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                <Clapperboard className="w-4 h-4 text-[#3B82F6]" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                  Videos Rendered
                </div>
                <div className="text-base font-bold text-white tabular-nums">
                  {analytics.videos_completed}
                </div>
              </div>
            </div>

            <div className="bg-[#161616] border border-[#242424] rounded-xl p-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                <Timer className="w-4 h-4 text-[#3B82F6]" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                  Total Runtime
                </div>
                <div className="text-base font-bold text-white tabular-nums">
                  {formatDuration(analytics.total_duration_sec)}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Account Activity */}
          <div className="space-y-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block">
              Recent Activity
            </span>
            <div className="space-y-2">
              {(analytics.activities || []).slice(0, 3).length > 0 ? (
                analytics.activities.slice(0, 3).map((act, idx) => (
                  <div
                    key={idx}
                    className="bg-[#161616] border border-[#242424] rounded-xl px-3 py-2 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {act.title}
                        </div>
                        <div className="text-[10px] text-neutral-400 truncate">
                          {act.desc}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-500 shrink-0">
                      {act.time}
                    </span>
                  </div>
                ))
              ) : (
                <div className="bg-[#161616] border border-[#242424] rounded-xl px-3 py-3 text-xs text-neutral-500">
                  No recent studio events recorded yet.
                </div>
              )}
            </div>
          </div>

          {/* Studio Shortcuts */}
          {navigateTo && (
            <div className="pt-3 border-t border-[#222222] space-y-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 block">
                Studio Shortcuts
              </span>
              <div className="grid grid-cols-2 gap-2">
                {STUDIO_SHORTCUTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => navigateTo(item.path)}
                      className="bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {item.label}
                          </div>
                          <div className="text-[10px] text-neutral-400 truncate">
                            {item.hint}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-neutral-500 group-hover:text-white shrink-0 transition-colors" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
