// Master barrel: re-exports all shared API infrastructure AND
// every feature-domain endpoint so legacy @/api imports resolve.
export * from "./client/fetchWithInterceptor";
export * from "./client/request";
export * from "./client/audio";
export * from "./client/text";
export * from "./types";
export * from "./hooks/useBackendHealth";
// Feature domain endpoints (re-exported for backward compatibility)
export * from "@/features/auth/api/auth";
export * from "@/features/platform/projects/api/projects";
export * from "@/features/platform/jobs/api/jobs";
export * from "./client/system";
export * from "@/features/platform/scraper/api/scraper";
export * from "@/features/intelligence/core/api/ai";
export * from "@/features/intelligence/series/api/aiSeries";
export * from "@/features/intelligence/skills/api/skills";
export * from "@/features/creative/youtube/api/export";
export * from "@/features/workspace/auto-crop/api/image";
export * from "@/features/workspace/auto-crop/api/crop";
export * from "@/features/workspace/auto-crop/api/panels";
