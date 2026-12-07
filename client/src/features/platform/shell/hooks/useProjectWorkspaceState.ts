import { useCallback, useMemo } from "react";
import type { GeneratedPanel } from "@/shared/types";
import {
  useProjectStore,
  type WorkspaceContext,
  scheduleAutoSave,
} from "@/features/platform/projects/store/useProjectStore";

function useFieldSetter<T>(
  field: string,
  setProjectField: (field: string, value: unknown) => void
) {
  return useCallback(
    (value: T) => setProjectField(field, value),
    [field, setProjectField]
  );
}

export function useProjectWorkspaceState(
  scraperImages: string[],
  setScraperImages: (images: string[]) => void
) {
  const activeProjectData = useProjectStore((state) => state.activeProjectData);

  const panels = useMemo<GeneratedPanel[]>(
    () => (activeProjectData?.panels as unknown as GeneratedPanel[]) ?? [],
    [activeProjectData]
  );
  const scrapedImages = useMemo(
    () => activeProjectData?.scrapedImages ?? scraperImages,
    [activeProjectData?.scrapedImages, scraperImages]
  );

  const setScrapedImages = useCallback(
    (value: string[] | ((previous: string[]) => string[])) => {
      const current = useProjectStore.getState().activeProjectData;
      const next =
        typeof value === "function"
          ? value(current?.scrapedImages ?? [])
          : value;

      setScraperImages(next);
      if (current) {
        useProjectStore.getState().setActiveProject({
          ...current,
          scrapedImages: next,
        });
      }
    },
    [setScraperImages]
  );

  const setPanels = useCallback(
    (
      value:
        | GeneratedPanel[]
        | ((previous: GeneratedPanel[]) => GeneratedPanel[])
    ) => {
      const current = useProjectStore.getState().activeProjectData;
      const next =
        typeof value === "function"
          ? value((current?.panels as unknown as GeneratedPanel[]) ?? [])
          : value;
      useProjectStore.getState().setActiveProject({
        project: current?.project ?? { project_id: "", title: "", url: "" },
        panels: next as any,
        scrapedImages: current?.scrapedImages ?? [],
      });
      scheduleAutoSave(undefined, 2000);
    },
    []
  );

  const projectId = activeProjectData?.project?.project_id ?? null;
  const jobId = activeProjectData?.project?.job_id ?? null;
  const workspaceContext = useMemo<WorkspaceContext>(
    () => ({ projectId, jobId }),
    [projectId, jobId]
  );

  const setProjectField = useCallback((field: string, value: unknown) => {
    const current = useProjectStore.getState().activeProjectData;
    useProjectStore.getState().setActiveProject({
      project: {
        ...(current?.project ?? { project_id: "", title: "", url: "" }),
        [field]: value,
      },
      panels: current?.panels ?? [],
      scrapedImages: current?.scrapedImages ?? [],
    });
  }, []);

  const setProjectId = useCallback((value: string | null) => {
    const current = useProjectStore.getState().activeProjectData;
    if (!value) {
      useProjectStore.getState().clearActiveProject();
      return;
    }

    const changed = current?.project?.project_id !== value;
    useProjectStore.getState().setActiveProject({
      project: {
        ...(current?.project ?? { project_id: "", title: "", url: "" }),
        project_id: value,
        job_id: changed ? null : current?.project?.job_id ?? null,
      },
      panels: changed ? [] : current?.panels ?? [],
      scrapedImages: changed ? [] : current?.scrapedImages ?? [],
    });
  }, []);

  const setJobId = useCallback((value: string | null) => {
    const current = useProjectStore.getState().activeProjectData;
    if (!current) return;
    useProjectStore.getState().setActiveProject({
      ...current,
      project: { ...current.project, job_id: value },
    });
  }, []);

  const setWorkspaceContext = useCallback((context: WorkspaceContext) => {
    useProjectStore.getState().setWorkspaceContext(context);
  }, []);

  const setSlug = useCallback(
    (field: "series_slug" | "chapter_slug", value: string | null) => {
      const current = useProjectStore.getState().activeProjectData;
      if (!current) return;
      useProjectStore.getState().setActiveProject({
        ...current,
        project: { ...current.project, [field]: value },
      });
    },
    []
  );

  const seriesSlugState = activeProjectData?.project?.series_slug ?? null;
  const chapterSlugState = activeProjectData?.project?.chapter_slug ?? null;
  const setSeriesSlugState = useCallback(
    (value: string | null) => setSlug("series_slug", value),
    [setSlug]
  );
  const setChapterSlugState = useCallback(
    (value: string | null) => setSlug("chapter_slug", value),
    [setSlug]
  );

  const setTargetUrl = useFieldSetter<string>("url", setProjectField);
  const setScrapedTitle = useFieldSetter<string>("title", setProjectField);
  const setScrapedGenre = useFieldSetter<string>("genre", setProjectField);
  const setSeriesTitle = useFieldSetter<string>("title", setProjectField);
  const setChapterNumber = useFieldSetter<string>(
    "chapterNumber",
    setProjectField
  );
  const setChapterTitle = useFieldSetter<string>(
    "chapterTitle",
    setProjectField
  );
  const setSeriesAuthor = useFieldSetter<string>("author", setProjectField);
  const setSeriesCoverImage = useFieldSetter<string>(
    "cover_image",
    setProjectField
  );
  const setSeriesSynopsis = useFieldSetter<string>("synopsis", setProjectField);
  const setVideoUrl = useCallback((value: string | null) => {
    const current = useProjectStore.getState().activeProjectData;
    if (!current) return;
    useProjectStore.getState().setActiveProject({
      ...current,
      project: { ...current.project, video_url: value },
    });
  }, []);

  return {
    panels,
    setPanels,
    scrapedImages,
    setScrapedImages,
    projectId,
    jobId,
    setProjectId,
    setJobId,
    setWorkspaceContext,
    workspaceContext,
    seriesSlugState,
    setSeriesSlugState,
    chapterSlugState,
    setChapterSlugState,
    targetUrl: activeProjectData?.project?.url || "",
    setTargetUrl,
    scrapedTitle:
      activeProjectData?.project?.title || "Overpowered S-Rank Recap",
    setScrapedTitle,
    scrapedGenre: activeProjectData?.project?.genre ?? "Fantasy Action",
    setScrapedGenre,
    seriesTitle: activeProjectData?.project?.title ?? "",
    setSeriesTitle,
    chapterNumber: activeProjectData?.project?.chapterNumber ?? "",
    setChapterNumber,
    chapterTitle: activeProjectData?.project?.chapterTitle ?? "",
    setChapterTitle,
    seriesAuthor: activeProjectData?.project?.author ?? "",
    setSeriesAuthor,
    seriesCoverImage: activeProjectData?.project?.cover_image ?? "",
    setSeriesCoverImage,
    seriesSynopsis: activeProjectData?.project?.synopsis ?? "",
    setSeriesSynopsis,
    videoUrl: activeProjectData?.project?.video_url ?? null,
    setVideoUrl,
  };
}
