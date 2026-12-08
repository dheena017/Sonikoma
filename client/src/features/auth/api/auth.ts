import { apiRequest } from "@/shared/api/client/request";
import {
  FetchClient,
  ApiResponse,
  LoginCredentials,
  RegisterUserData,
  UpdateProfilePayload,
  UpdatePasswordPayload,
  CardData,
  CreateApiKeyPayload,
  RedeemRewardPayload,
} from "@/shared/api/types";

export const login = async (
  fetchWithInterceptor: FetchClient,
  credentials: LoginCredentials
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
};

export const register = async (
  fetchWithInterceptor: FetchClient,
  userData: RegisterUserData
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  });
};

let inFlightCurrentUserPromise: Promise<ApiResponse<any>> | null = null;
let lastCurrentUserCache: { data: ApiResponse<any>; timestamp: number } | null =
  null;

export const getCurrentUser = async (
  fetchWithInterceptor: FetchClient,
  force = false
): Promise<ApiResponse<any>> => {
  const now = Date.now();
  if (
    !force &&
    lastCurrentUserCache &&
    now - lastCurrentUserCache.timestamp < 3000
  ) {
    return lastCurrentUserCache.data;
  }
  if (!force && inFlightCurrentUserPromise) {
    return inFlightCurrentUserPromise;
  }

  inFlightCurrentUserPromise = apiRequest(
    fetchWithInterceptor,
    "/api/v1/auth/me"
  )
    .then((res) => {
      lastCurrentUserCache = { data: res, timestamp: Date.now() };
      return res;
    })
    .finally(() => {
      inFlightCurrentUserPromise = null;
    });

  return inFlightCurrentUserPromise;
};

export const forgotPassword = async (
  fetchWithInterceptor: FetchClient,
  email: string
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
};

export const googleLogin = async (
  fetchWithInterceptor: FetchClient,
  token: string
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
};

export const updateProfile = async (
  fetchWithInterceptor: FetchClient,
  data: UpdateProfilePayload
): Promise<ApiResponse<any>> => {
  lastCurrentUserCache = null;
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/profile", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
};

export const updatePassword = async (
  fetchWithInterceptor: FetchClient,
  data: UpdatePasswordPayload
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/password", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
};

export const getSessions = async (
  fetchWithInterceptor: FetchClient
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/sessions");
};

export const terminateSession = async (
  fetchWithInterceptor: FetchClient,
  sessionId: string
): Promise<ApiResponse<any>> => {
  return apiRequest(
    fetchWithInterceptor,
    `/api/v1/auth/sessions/${sessionId}`,
    {
      method: "DELETE",
    }
  );
};

export const upgradePlan = async (
  fetchWithInterceptor: FetchClient
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/upgrade-plan", {
    method: "POST",
  });
};

export const saveCard = async (
  fetchWithInterceptor: FetchClient,
  card: CardData
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/save-card", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(card),
  });
};

export const getApiKeys = async (
  fetchWithInterceptor: FetchClient
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/api-keys");
};

export const createApiKey = async (
  fetchWithInterceptor: FetchClient,
  data: CreateApiKeyPayload
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/api-keys", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
};

export const deleteApiKey = async (
  fetchWithInterceptor: FetchClient,
  keyId: string
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, `/api/v1/auth/api-keys/${keyId}`, {
    method: "DELETE",
  });
};

export const getInvoices = async (
  fetchWithInterceptor: FetchClient
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/invoices");
};

export const updateMfa = async (
  fetchWithInterceptor: FetchClient,
  enabled: boolean
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/mfa", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ mfa_enabled: enabled }),
  });
};

export const redeemReward = async (
  fetchWithInterceptor: FetchClient,
  data: RedeemRewardPayload
): Promise<ApiResponse<any>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/redeem-points", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
};

export const getAuditLogs = async (
  fetchWithInterceptor: any,
  query: string,
  page: number,
  limit: number
): Promise<ApiResponse<any>> => {
  return apiRequest(
    fetchWithInterceptor,
    `/api/v1/auth/audit-logs?query=${encodeURIComponent(
      query
    )}&page=${page}&limit=${limit}`
  );
};

export const deleteAccount = async (
  fetchWithInterceptor: FetchClient
): Promise<ApiResponse<any>> => {
  lastCurrentUserCache = null;
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/me", {
    method: "DELETE",
  });
};

export const uploadAvatar = async (
  fetchWithInterceptor: FetchClient,
  file: File
): Promise<ApiResponse<{ avatar_url?: string }>> => {
  lastCurrentUserCache = null;
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetchWithInterceptor("/api/v1/auth/avatar/upload", {
    method: "POST",
    body: formData,
  });
  return res.json();
};

export const getCreatorAnalytics = async (
  fetchWithInterceptor: FetchClient
): Promise<ApiResponse<{ analytics?: any }>> => {
  return apiRequest(fetchWithInterceptor, "/api/v1/auth/analytics");
};
