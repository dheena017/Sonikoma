import { useCallback } from "react";
import * as api from "@/shared/api";
import { useProjectStore } from "@/features/platform/projects/store/useProjectStore";
import { getHumanEditorPath } from "@/shared/utils/workspaceNavigation";
import type { NotificationType } from "@/features/platform/notifications";

interface UseProjectConfirmationProps {
  saveProject: any;
  panels: any[];
  projectId: string | null;
  voiceActor: string;
  fetchWithInterceptor: any;
  addNotification: (message: string, type: NotificationType) => void;
  selectedModel: string;
  narrationStyle: string;
  appLogic: any;
  setSeriesTitle: (value: string) => void;
  setChapterNumber: (value: string) => void;
  setChapterTitle: (value: string) => void;
  setScrapedGenre: (value: string) => void;
  setSeriesAuthor: (value: string) => void;
  setSeriesCoverImage: (value: string) => void;
  setSeriesSynopsis: (value: string) => void;
  setPanels: (value: any) => void;
  setShowScrapeConfirmModal: (show: boolean) => void;
  seriesSlugState: string | null;
  chapterSlugState: string | null;
}

export function useProjectConfirmation({
  saveProject,
  panels,
  projectId,
  voiceActor,
  fetchWithInterceptor,
  addNotification,
  selectedModel,
  narrationStyle,
  appLogic,
  setSeriesTitle,
  setChapterNumber,
  setChapterTitle,
  setScrapedGenre,
  setSeriesAuthor,
  setSeriesCoverImage,
  setSeriesSynopsis,
  setPanels,
  setShowScrapeConfirmModal,
  seriesSlugState,
  chapterSlugState,
}: UseProjectConfirmationProps) {
  const handleProjectConfirm = useCallback(
    async (
      details: {
        seriesTitle: string;
        chapterNumber: string;
        chapterTitle: string;
        scrapedGenre: string;
        seriesAuthor: string;
        seriesCoverImage: string;
        seriesSynopsis: string;
        status: string;
        targetLayout: string;
        narrationTone: string;
        cropSensitivity: string;
        splitTallStrips: boolean;
        ageRating: string;
        primaryLanguage: string;
        subtitleLanguage: string;
        customTags: string[];
        workspaceFolder: string;
        episodePrefix: string;
        localCoverImage: string | null;
        aiTasks: {
          generateScript: boolean;
          generateVoice: boolean;
          generateSFX: boolean;
        };
      },
      shouldGenerate: boolean
    ) => {
      // Atomically update all metadata fields in a single store transaction
      const cur = useProjectStore.getState().activeProjectData;
      if (cur) {
        useProjectStore.getState().setActiveProject({
          ...cur,
          project: {
            ...cur.project,
            title: details.seriesTitle,
            chapterNumber: details.chapterNumber,
            chapterTitle: details.chapterTitle,
            genre: details.scrapedGenre,
            author: details.seriesAuthor,
            cover_image:
              details.seriesCoverImage ||
              details.localCoverImage ||
              cur.project.cover_image,
            synopsis: details.seriesSynopsis,
            status: details.status,
          },
        });
      }

      // Always save full project state: metadata, timeline panels, imported images, and production details.
      const saved = await saveProject(
        undefined,
        {
          savingMessage: "Saving project...",
          successMessage: "Project saved successfully!",
          errorMessage: "Failed to save project.",
        },
        {
          title: details.seriesTitle,
          genre: details.scrapedGenre,
          chapterNumber: details.chapterNumber,
          chapterTitle: details.chapterTitle,
          author: details.seriesAuthor,
          cover_image: details.seriesCoverImage || null,
          synopsis: details.seriesSynopsis || null,
          status: details.status,
        }
      );

      if (!saved) {
        return false;
      }

      // 🌟 Dynamically update browser address bar to clean human URL on save
      const activeProjId =
        cur?.project?.id || cur?.project?.project_id || undefined;
      const humanPath = getHumanEditorPath({
        projectId: activeProjId,
        seriesSlug: cur?.project?.series_slug || (seriesSlugState ?? undefined),
        chapterSlug:
          cur?.project?.chapter_slug || (chapterSlugState ?? undefined),
        seriesTitle: details.seriesTitle,
        chapterNumber: details.chapterNumber,
      });

      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, document.title, humanPath);
      }

      if (shouldGenerate) {
        setShowScrapeConfirmModal(false);

        // 1) Generate storyboard panels via central handler (ensures projectId/state correctness)
        try {
          await appLogic.handleGenerateStoryboardAI({
            title: details.seriesTitle,
            episode:
              details.chapterNumber && details.chapterTitle
                ? `Chapter ${details.chapterNumber} - ${details.chapterTitle}`
                : details.chapterNumber
                ? `Chapter ${details.chapterNumber}`
                : details.chapterTitle || undefined,
            genre: details.scrapedGenre,
            author: details.seriesAuthor,
            cover_image: details.seriesCoverImage,
            synopsis: details.seriesSynopsis,
          });

          // Wait a tick to allow panels to propagate through state
          await new Promise((res) => setTimeout(res, 50));

          // Use current panels from state after generation
          const currentPanels = panels || [];

          // 2) Optionally run sequence analysis (script extraction)
          if (details.aiTasks.generateScript && currentPanels.length > 0) {
            try {
              addNotification("Running script extraction...", "info");
              const seq = await api.analyzeAllPanels(fetchWithInterceptor, {
                urls: currentPanels.map((p: any) => p.image_url),
                model: selectedModel,
                narrationStyle,
                voice: voiceActor,
              });
              if (seq.success && seq.results) {
                const updated = currentPanels.map((p: any, index: number) => {
                  const res = seq.results[index];
                  return res && res.analysis
                    ? {
                        ...p,
                        speech_text: res.analysis.speech_text || p.speech_text,
                        sfx: res.analysis.sfx || p.sfx,
                        duration: Number(res.analysis.duration) || p.duration,
                        motion_type: res.analysis.motion_type || p.motion_type,
                        visual_description:
                          res.analysis.visual_description ||
                          p.visual_description,
                        narrative:
                          res.narrative ||
                          res.analysis?.narrative ||
                          p.narrative,
                        audio_url: res.audio_url || p.audio_url,
                      }
                    : p;
                });
                setPanels(updated);
                addNotification("Script extraction completed.", "success");
              } else {
                throw new Error(seq.error || "Sequence analysis failed");
              }
            } catch (err: any) {
              console.error("Script extraction failed:", err);
              addNotification(
                `Script extraction failed: ${err.message || String(err)}`,
                "error"
              );
            }
          }

          // 3) Optionally generate TTS audio per panel
          if (details.aiTasks.generateVoice) {
            try {
              addNotification("Generating voice audio (TTS)...", "info");
              const panelsWithSpeech = (panels || []).filter(
                (p: any) => p.speech_text && p.speech_text.trim()
              );
              const ttsPromises = panelsWithSpeech.map((p: any) =>
                api.generateTts(fetchWithInterceptor, {
                  project_id: projectId || undefined,
                  panel_id: p.id,
                  dialogue_list: [p.speech_text],
                  target_duration:
                    p.duration && p.duration > 0 ? p.duration : undefined,
                  voice: voiceActor || undefined,
                  return_base64: true,
                  speech_rate: appLogic.speechRate,
                  speech_pitch: appLogic.speechPitch,
                })
              );
              const ttsResults = await Promise.all(ttsPromises);
              const updated = (panels || []).map((p: any) => {
                const res = ttsResults.find(
                  (r: any) => r && r.panel_id === p.id
                );
                return res && res.success && res.audio_url
                  ? { ...p, audio_url: res.audio_url }
                  : p;
              });
              setPanels(updated);
              addNotification("Voice generation completed.", "success");
            } catch (err: any) {
              console.error("TTS generation failed:", err);
              addNotification(
                `TTS generation failed: ${err.message || String(err)}`,
                "error"
              );
            }
          }

          // 4) Optionally run SFX mapping/mix skill
          if (details.aiTasks.generateSFX) {
            try {
              addNotification("Mapping SFX for panels...", "info");
              const sfxRes = await api.runSfxAudioSkill(fetchWithInterceptor, {
                project_id: projectId || undefined,
                panels: (panels || []).map((p: any) => ({
                  id: p.id,
                  image_url: p.image_url,
                  visual_description: p.visual_description || null,
                })),
              });
              if (sfxRes.success && Array.isArray(sfxRes.panels)) {
                const updated = (panels || []).map((p: any) => {
                  const r = sfxRes.panels.find((x: any) => x.id === p.id);
                  return r ? { ...p, sfx: r.sfx || p.sfx } : p;
                });
                setPanels(updated);
                addNotification("SFX mapping completed.", "success");
              } else {
                throw new Error(sfxRes.error || "SFX skill failed");
              }
            } catch (err: any) {
              console.error("SFX mapping failed:", err);
              addNotification(
                `SFX mapping failed: ${err.message || String(err)}`,
                "error"
              );
            }
          }
        } catch (err: any) {
          console.error("Timeline generation failed:", err);
          addNotification(
            `Timeline generation failed: ${err.message || String(err)}`,
            "error"
          );
        }
      } else {
        setShowScrapeConfirmModal(false);
      }

      return true;
    },
    [
      saveProject,
      panels,
      projectId,
      voiceActor,
      fetchWithInterceptor,
      addNotification,
      selectedModel,
      narrationStyle,
      appLogic,
      setSeriesTitle,
      setChapterNumber,
      setChapterTitle,
      setScrapedGenre,
      setSeriesAuthor,
      setSeriesCoverImage,
      setSeriesSynopsis,
      setPanels,
      setShowScrapeConfirmModal,
    ]
  );

  return handleProjectConfirm;
}
