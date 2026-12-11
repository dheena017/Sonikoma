import React from "react";
import {
  Mic,
  Music,
  Volume2,
  VolumeX,
  Sliders,
  Sparkles,
  Save,
  X,
} from "lucide-react";
import {
  DEFAULT_AUDIO_SETTINGS,
  DEFAULT_TTS_VOICES,
  MUSIC_THEMES_CATALOG,
} from "@/features/workspace/shell/types/settings";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";

interface AudioSettingsPanelProps {
  appLogic: any;
  projectId?: string | null;
  fetchWithInterceptor?: any;
  addNotification?: (
    msg: string,
    type: "success" | "info" | "warning" | "error"
  ) => void;
  onClose: () => void;
}

export const AudioSettingsPanel: React.FC<AudioSettingsPanelProps> = ({
  appLogic,
  projectId,
  fetchWithInterceptor,
  addNotification,
  onClose,
}) => {
  const storedAudio = useProjectStore(
    (s) => s.activeProjectData?.project?.audio_settings
  );

  const [narrationVolume, setNarrationVolume] = React.useState<number>(
    storedAudio?.narrationVolume ?? DEFAULT_AUDIO_SETTINGS.narrationVolume
  );
  const [bgmVolume, setBgmVolume] = React.useState<number>(
    storedAudio?.bgmVolume ?? DEFAULT_AUDIO_SETTINGS.bgmVolume
  );
  const [sfxVolume, setSfxVolume] = React.useState<number>(
    storedAudio?.sfxVolume ?? DEFAULT_AUDIO_SETTINGS.sfxVolume
  );
  const [speechRate, setSpeechRate] = React.useState<number>(
    storedAudio?.speechRate ?? DEFAULT_AUDIO_SETTINGS.speechRate
  );
  const [speechPitch, setSpeechPitch] = React.useState<number>(
    storedAudio?.speechPitch ?? DEFAULT_AUDIO_SETTINGS.speechPitch
  );
  const [audioDucking, setAudioDucking] = React.useState<boolean>(
    storedAudio?.audioDucking ?? DEFAULT_AUDIO_SETTINGS.audioDucking
  );
  const [enableDialogueAudio, setEnableDialogueAudio] = React.useState<boolean>(
    storedAudio?.enableDialogueAudio ??
      DEFAULT_AUDIO_SETTINGS.enableDialogueAudio
  );
  const [enableNarrativeAudio, setEnableNarrativeAudio] =
    React.useState<boolean>(
      storedAudio?.enableNarrativeAudio ??
        DEFAULT_AUDIO_SETTINGS.enableNarrativeAudio
    );

  const voiceActor =
    appLogic?.voiceActor ??
    storedAudio?.voiceActor ??
    DEFAULT_AUDIO_SETTINGS.voiceActor;
  const musicTheme =
    appLogic?.musicTheme ??
    storedAudio?.musicTheme ??
    DEFAULT_AUDIO_SETTINGS.musicTheme;
  const volume =
    typeof appLogic?.volume === "number"
      ? Math.round(appLogic.volume <= 1 ? appLogic.volume * 100 : appLogic.volume)
      : storedAudio?.volume ?? DEFAULT_AUDIO_SETTINGS.volume;
  const isMuted = Boolean(appLogic?.isMuted);

  const handleSave = async () => {
    if (!projectId) {
      addNotification?.("Audio settings updated for current session.", "info");
      return;
    }
    const success = await useProjectStore.getState().updateAudioSettings(
      {
        volume,
        narrationVolume,
        bgmVolume,
        sfxVolume,
        speechRate,
        speechPitch,
        voiceActor,
        musicTheme,
        audioDucking,
        enableDialogueAudio,
        enableNarrativeAudio,
      },
      fetchWithInterceptor
    );
    if (success) {
      addNotification?.("Audio settings saved successfully!", "success");
    } else {
      addNotification?.("Failed to save audio settings", "error");
    }
  };

  return (
    <div className="w-full space-y-5 rounded-2xl border border-[#2F2F2F] bg-[#121212] shadow-xl p-4 sm:p-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#2F2F2F] pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#3B82F6]/10 text-[#60A5FA] rounded-xl border border-[#3B82F6]/25">
            <Mic className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Audio Settings
            </h2>
            <p className="text-xs text-neutral-400 font-mono mt-0.5">
              Kokoro-82M &amp; Edge-TTS voices, -14 LUFS mastering presets, and
              FFmpeg sidechain BGM ducking
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const p = new URLSearchParams(window.location.search);
              p.set("tab", "audio-studio");
              const nextUrl = `${window.location.pathname}?${p.toString()}`;
              window.history.pushState({}, "", nextUrl);
              window.dispatchEvent(new Event("popstate"));
              window.dispatchEvent(new Event("locationchange"));
            }}
            className="p-2 px-3 rounded-xl bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 border border-[#3B82F6]/30 text-[#60A5FA] transition-all flex items-center gap-1.5 cursor-pointer text-xs font-bold active:scale-95"
          >
            <Sliders className="h-3.5 w-3.5" />
            Open 6-Layer Audio Studio
          </button>
          <button
            onClick={handleSave}
            className="p-2 px-3 rounded-xl bg-[#2A2A2A] hover:bg-[#333333] text-white transition-all flex items-center gap-1.5 cursor-pointer text-xs font-bold active:scale-95 shadow-md"
          >
            <Save className="h-4 w-4" />
            Save Settings
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-white transition-all flex items-center gap-2 cursor-pointer text-xs font-bold font-mono active:scale-95 shadow-sm"
          >
            <X className="h-4 w-4" />
            Close Settings
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Voice & Narration */}
        <div className="rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-neutral-800">
            <div className="w-8 h-8 rounded-xl bg-[#3B82F6]/15 flex items-center justify-center flex-shrink-0">
              <Mic className="h-4 w-4 text-[#60A5FA]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Narrator &amp; TTS Voice
              </h3>
              <p className="text-[11px] text-neutral-400">
                Select voice actor, speech cadence, and synthesis toggles
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-neutral-400">
                TTS Voice Actor
              </label>
              <select
                value={voiceActor}
                onChange={(e) => appLogic?.setVoiceActor?.(e.target.value)}
                className="w-full rounded-xl bg-neutral-900 border border-neutral-800 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#3B82F6]"
              >
                {DEFAULT_TTS_VOICES.map((v) => (
                  <option key={v.code} value={v.code}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-neutral-400 font-semibold">
                  Speech Rate
                </span>
                <span className="font-mono text-[#60A5FA]">
                  {speechRate.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.05}
                value={speechRate}
                onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-neutral-400 font-semibold">
                  Speech Pitch
                </span>
                <span className="font-mono text-[#60A5FA]">
                  {speechPitch > 0 ? `+${speechPitch}` : speechPitch} Hz
                </span>
              </div>
              <input
                type="range"
                min={-20}
                max={20}
                step={1}
                value={speechPitch}
                onChange={(e) => setSpeechPitch(parseInt(e.target.value, 10))}
                className="w-full accent-blue-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-900/70 border border-neutral-800 cursor-pointer">
                <span className="text-xs font-medium text-neutral-200">
                  Enable Story Narrative Audio
                </span>
                <input
                  type="checkbox"
                  checked={enableNarrativeAudio}
                  onChange={(e) => setEnableNarrativeAudio(e.target.checked)}
                  className="accent-blue-500 h-4 w-4 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-900/70 border border-neutral-800 cursor-pointer">
                <span className="text-xs font-medium text-neutral-200">
                  Enable Character Dialogue Audio
                </span>
                <input
                  type="checkbox"
                  checked={enableDialogueAudio}
                  onChange={(e) => setEnableDialogueAudio(e.target.checked)}
                  className="accent-blue-500 h-4 w-4 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Card 2: Background Music & Mix */}
        <div className="rounded-2xl border border-[#2F2F2F] bg-[#141414] p-5 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-neutral-800">
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center flex-shrink-0">
              <Music className="h-4 w-4 text-blue-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Music &amp; Audio Mix
              </h3>
              <p className="text-[11px] text-neutral-400">
                Background soundtrack, channel volumes, and auto-ducking
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-neutral-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-blue-400" />
                Background Music Theme
              </label>
              <div className="grid grid-cols-1 gap-2">
                {MUSIC_THEMES_CATALOG.map((theme) => {
                  const active = musicTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => appLogic?.setMusicTheme?.(theme.id)}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer ${
                        active
                          ? "bg-blue-500/15 border-blue-500/50 text-white font-semibold"
                          : "bg-neutral-900/60 border-neutral-800 text-neutral-300 hover:border-neutral-700"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span>{theme.icon}</span>
                        <span>{theme.label}</span>
                      </span>
                      <span className="text-[10px] font-mono text-neutral-400">
                        {theme.mood}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-neutral-400 flex items-center gap-1.5">
                  {isMuted ? (
                    <VolumeX className="h-3.5 w-3.5 text-red-400" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-blue-400" />
                  )}
                  Master Volume
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => appLogic?.setIsMuted?.(!isMuted)}
                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 hover:text-white cursor-pointer"
                  >
                    {isMuted ? "Unmute" : "Mute"}
                  </button>
                  <span className="font-mono text-[11px] text-blue-400">
                    {volume}%
                  </span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={volume}
                onChange={(e) => {
                  const pct = parseInt(e.target.value, 10);
                  appLogic?.setVolume?.(pct / 100);
                }}
                className="w-full accent-blue-500 cursor-pointer"
              />

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-neutral-400 font-semibold">
                    Narration Volume
                  </span>
                  <span className="font-mono text-blue-400">
                    {narrationVolume}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={narrationVolume}
                  onChange={(e) =>
                    setNarrationVolume(parseInt(e.target.value, 10))
                  }
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-neutral-400 font-semibold">
                    BGM Volume
                  </span>
                  <span className="font-mono text-blue-400">{bgmVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={bgmVolume}
                  onChange={(e) => setBgmVolume(parseInt(e.target.value, 10))}
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-neutral-400 font-semibold">
                    SFX Volume
                  </span>
                  <span className="font-mono text-blue-400">{sfxVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={sfxVolume}
                  onChange={(e) => setSfxVolume(parseInt(e.target.value, 10))}
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-neutral-900/70 border border-neutral-800 cursor-pointer">
                <span className="text-xs font-medium text-neutral-200 flex items-center gap-2">
                  <Sliders className="h-3.5 w-3.5 text-blue-400" />
                  Auto-Duck BGM During Speech
                </span>
                <input
                  type="checkbox"
                  checked={audioDucking}
                  onChange={(e) => setAudioDucking(e.target.checked)}
                  className="accent-blue-500 h-4 w-4 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
