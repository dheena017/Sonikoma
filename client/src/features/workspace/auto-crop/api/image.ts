import { apiRequest } from "@/shared/api/client/request";
import { ApiResponse, FetchClient } from "@/shared/api/types";

/**
 * Checks whether a URL already points to the backend image proxy endpoint.
 */
export const isProxyUrl = (url: string): boolean =>
  !!(
    url &&
    typeof url === "string" &&
    (url.includes("/api/v1/proxy/image") || url.includes("/api/proxy"))
  );

/**
 * Checks whether a URL is already local/internal (backend API, data URI, blob URI, or mounted media path).
 */
export const isApiUrl = (url: string): boolean =>
  !!(
    url &&
    typeof url === "string" &&
    (url.includes("/api/") ||
      url.startsWith("data:") ||
      url.startsWith("blob:") ||
      url.startsWith("/media/") ||
      url.startsWith("/videos/"))
  );

/**
 * Wraps external image URLs in the backend proxy endpoint when needed.
 */
export const getProxyImageUrl = (url: string, referer?: string): string => {
  if (!url) return "";
  if (isProxyUrl(url) || isApiUrl(url)) {
    return url;
  }
  const base = `/api/v1/proxy/image?url=${encodeURIComponent(url)}`;
  return referer ? `${base}&referer=${encodeURIComponent(referer)}` : base;
};

const postImageAction = async <T = any>(
  fetchWithInterceptor: FetchClient,
  endpoint: string,
  data: any,
  options?: RequestInit
): Promise<ApiResponse<T>> => {
  return apiRequest<T>(fetchWithInterceptor, endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    ...options,
  });
};

/**
 * Applies rotation, flipping, margin trimming, and optional auto-trim edits to an image panel.
 */
export const submitImageEdits = async (
  fetchWithInterceptor: FetchClient,
  data: any,
  options?: RequestInit
): Promise<ApiResponse<any>> =>
  postImageAction(fetchWithInterceptor, "/api/v1/images/edit", data, options);

export const editImage = submitImageEdits;

/**
 * Restores the previous edit state recorded for an edited panel URL.
 */
export const undoImageEdit = async (
  fetchWithInterceptor: FetchClient,
  data: any,
  options?: RequestInit
): Promise<ApiResponse<any>> =>
  postImageAction(
    fetchWithInterceptor,
    "/api/v1/images/undo-edit",
    data,
    options
  );

export const undoCrop = undoImageEdit;

/**
 * Stitches multiple comic images together vertically or horizontally.
 */
export const mergeImages = async (
  fetchWithInterceptor: FetchClient,
  data: any,
  options?: RequestInit
): Promise<ApiResponse<any>> =>
  postImageAction(fetchWithInterceptor, "/api/v1/images/merge", data, options);

/**
 * Cleans speech bubbles from a single panel image via server-side inpainting.
 */
export const removeSpeechBubbles = async (
  fetchWithInterceptor: FetchClient,
  data: any,
  options?: RequestInit
): Promise<ApiResponse<any>> =>
  postImageAction(
    fetchWithInterceptor,
    "/api/v1/images/remove-speech-bubbles",
    data,
    options
  );

/**
 * Batch cleans speech bubbles across multiple panel image URLs.
 */
export const removeSpeechBubblesBatch = async (
  fetchWithInterceptor: FetchClient,
  data: any,
  options?: RequestInit
): Promise<ApiResponse<any>> =>
  postImageAction(
    fetchWithInterceptor,
    "/api/v1/images/remove-speech-bubbles-batch",
    data,
    options
  );

/**
 * Downloads a ZIP archive Blob containing the specified panel image URLs from the backend.
 */
export const downloadZipBlob = async (
  fetchWithInterceptor: FetchClient,
  data: { urls: string[]; url?: string },
  options?: RequestInit
): Promise<Blob> => {
  const res = await fetchWithInterceptor("/api/v1/images/download-zip", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    ...options,
  });
  if (!res.ok) {
    const errorText = await res.text().catch(() => res.statusText);
    throw new Error(`Server failed to package ZIP: ${errorText || res.status}`);
  }
  return res.blob();
};

/**
 * Downloads a ZIP archive and wraps the generated Blob in a local Object URL response.
 */
export const downloadZip = async (
  fetchWithInterceptor: FetchClient,
  data: { urls: string[]; url?: string },
  options?: RequestInit
): Promise<ApiResponse<any>> => {
  try {
    const blob = await downloadZipBlob(fetchWithInterceptor, data, options);
    const downloadUrl = URL.createObjectURL(blob);
    return {
      success: true,
      data: { downloadUrl, blob, filename: "comic_panels_archive.zip" },
      downloadUrl,
      filename: "comic_panels_archive.zip",
    } as any;
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Failed to download zip",
    } as any;
  }
};
