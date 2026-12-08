import { apiRequest } from "@/shared/api/client/request";
import { ApiResponse, FetchClient } from "@/shared/api/types";

export interface SpeechBubbleMetadata {
  bubble_id: string;
  parent_panel_id?: string;
  label: string;
  category: string;
  sub_type?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  polygon?: number[][];
  dialogue_text?: string;
  confidence: number;
  reading_order: number;
  is_bound: boolean;
}

export interface PanelBox {
  id?: string | number;
  panel_id?: string;
  index?: number;
  x: number;
  y: number;
  w?: number;
  h?: number;
  width?: number;
  height?: number;
  confidence?: number;
  label?: string;
  category?: string;
  type?: string;
  sub_type?: string;
  has_bound_bubbles?: boolean;
  speech_bubbles_count?: number;
  speech_bubbles?: SpeechBubbleMetadata[];
}

export interface DetectSmallPanelsPayload {
  url?: string;
  image_base64?: string;
  aspect_ratio?: string;
  auto_trim?: boolean;
  snap_to_frame?: boolean;
  merge_speech_bubbles?: boolean;
  filter_gutter_sfx?: boolean;
  bleed_padding_px?: number;
}

export interface DetectSmallPanelsResponse {
  success: boolean;
  crop_type: string;
  image_width: number;
  image_height: number;
  panel?: PanelBox;
  panels: PanelBox[];
  speech_bubbles: SpeechBubbleMetadata[];
  total_speech_bubbles_count: number;
  bound_speech_bubbles_count: number;
  margins: {
    crop_top?: number;
    crop_bottom?: number;
    crop_left?: number;
    crop_right?: number;
    unit?: string;
  };
  message?: string;
}

export interface DetectLongPanelsPayload {
  url?: string;
  image_base64?: string;
  sensitivity?: number;
  background_mode?: string;
  min_panel_height?: number;
  overlap_merge_threshold?: number;
  auto_split?: boolean;
  bleed_padding_px?: number;
}

export interface DetectLongPanelsResponse {
  success: boolean;
  crop_type: string;
  total_panels: number;
  total_speech_bubbles_count: number;
  image_width: number;
  image_height: number;
  reading_flow: string;
  panels: PanelBox[];
  gutter_count?: number;
  message?: string;
}

const postPanelDetect = async <T = any>(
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
 * Detects frame boundaries and bound speech bubbles on a single comic page or small frame.
 */
export const detectSmallPanels = async (
  fetchWithInterceptor: FetchClient,
  data: DetectSmallPanelsPayload,
  options?: RequestInit
): Promise<ApiResponse<DetectSmallPanelsResponse>> =>
  postPanelDetect<DetectSmallPanelsResponse>(
    fetchWithInterceptor,
    "/api/v1/panels/detect/small-panels",
    data,
    options
  );

/**
 * Detects stacked panels separated by horizontal gutters in a tall webtoon strip.
 */
export const detectLongPanels = async (
  fetchWithInterceptor: FetchClient,
  data: DetectLongPanelsPayload,
  options?: RequestInit
): Promise<ApiResponse<DetectLongPanelsResponse>> =>
  postPanelDetect<DetectLongPanelsResponse>(
    fetchWithInterceptor,
    "/api/v1/panels/detect/long-panels",
    data,
    options
  );

/**
 * Detects panels across ultra-long continuous webtoon chapter scrolls.
 */
export const detectUltraLongPanels = async (
  fetchWithInterceptor: FetchClient,
  data: DetectLongPanelsPayload,
  options?: RequestInit
): Promise<ApiResponse<DetectLongPanelsResponse>> =>
  postPanelDetect<DetectLongPanelsResponse>(
    fetchWithInterceptor,
    "/api/v1/panels/detect/ultra-long-panels",
    data,
    options
  );

/**
 * Runs fast local computer-vision panel detection on a single image URL.
 */
export const detectPanelsCVYOLO = async (
  fetchWithInterceptor: FetchClient,
  data: any,
  options?: RequestInit
): Promise<ApiResponse<any>> =>
  postPanelDetect(
    fetchWithInterceptor,
    "/api/v1/panels/detect/cv-yolo",
    data,
    options
  );

/**
 * Runs batch panel boundary detection across multiple comic image URLs.
 */
export const detectPanelsBatch = async (
  fetchWithInterceptor: FetchClient,
  data: { urls: string[]; [key: string]: any },
  options?: RequestInit
): Promise<ApiResponse<any>> =>
  postPanelDetect(
    fetchWithInterceptor,
    "/api/v1/panels/detect/batch",
    data,
    options
  );

export const detectPanelsByUrl = detectPanelsCVYOLO;
