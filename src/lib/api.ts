import type { StaffMemberDto, StudentMemberDto } from "@/store/apiMappers";
import { API_URL } from "@/lib/config";
import { useAuthStore } from "@/store/authStore";

export { API_URL };

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type RefreshOutcome = "ok" | "denied" | "unreachable";

// One refresh at a time: parallel requests that all hit an expired token share a single call,
// which matters because each refresh token can be used only once.
let refreshing: Promise<RefreshOutcome> | null = null;

function refreshSession(): Promise<RefreshOutcome> {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) return Promise.resolve("denied");
  refreshing ??= (async (): Promise<RefreshOutcome> => {
    try {
      const res = await fetch(`${API_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return res.status === 401 || res.status === 400 ? "denied" : "unreachable";
      const session = (await res.json()) as LoginResponse;
      useAuthStore.getState().setTokens(session.token, session.refreshToken);
      return "ok";
    } catch {
      return "unreachable"; // offline or server down: keep the session, fail only this request
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** Sends an authenticated request; on 401 renews the access token once and retries. */
async function send(method: string, path: string, body?: unknown, retry = true): Promise<Response> {
  const token = useAuthStore.getState().token;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
  });

  if (res.status === 401 && token && !path.startsWith("/api/auth/")) {
    if (retry) {
      const outcome = await refreshSession();
      if (outcome === "ok") return send(method, path, body, false);
      if (outcome === "denied") useAuthStore.getState().logout();
    } else {
      useAuthStore.getState().logout();
    }
  }
  return res;
}

async function fail(res: Response): Promise<never> {
  const text = await res.text();
  let data: { detail?: string; message?: string; errors?: Record<string, string> } | undefined;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }
  const message =
    data?.detail || data?.message || (res.status === 401 ? "Invalid credentials" : `Request failed (${res.status})`);
  throw new ApiError(res.status, message, data?.errors);
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await send(method, path, body);
  if (!res.ok) return fail(res);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  delete: (path: string) => request<void>("DELETE", path),
  /** Uploads one file (multipart) and returns the server's handle for it. */
  upload: (file: Blob, name: string) => {
    const form = new FormData();
    form.append("file", file, name);
    return request<FileInfo>("POST", "/api/files", form);
  },
  /** Downloads a protected file; the browser cannot send the auth header from an <img>/<a>, so we fetch it. */
  blob: async (path: string) => {
    const res = await send("GET", path);
    if (!res.ok) return fail(res);
    return res.blob();
  },
};

export interface FileInfo {
  key: string;
  name: string;
  contentType: string;
  size: number;
}

// ── Auth ───────────────────────────────────────────────────────────────────

export interface LoginResponse {
  token: string;
  refreshToken: string;
  role: "ADMIN" | "FACULTY";
  email: string;
  name: string | null;
  societyId: number | null;
}

export const authApi = {
  login: (email: string, password: string) => api.post<LoginResponse>("/api/auth/login", { email, password }),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post<void>("/api/auth/change-password", { currentPassword, newPassword }),
};

// ── Admin ──────────────────────────────────────────────────────────────────

export interface SocietySummary {
  id: number;
  name: string;
  acronym: string;
  activities: number;
  upcomingActivities: number;
  completedActivities: number;
  meetings: number;
  grantsApplied: number;
  grantsReceived: number;
  grantReceivedAmount: number;
  achievements: number;
  studentMembers: number;
  staffMembers: number;
}

export type QuarterStatus = "NOT_SUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";

export interface QuarterSubmissionDto {
  id: number;
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  status: QuarterStatus;
  fileName?: string;
  fileKey?: string;
  fileUrl?: string;
  uploadedAt?: string;
  reviewerName?: string;
  reviewedAt?: string;
  comment?: string;
}

/** Member directories come back grouped by society id. */
export type MemberDirectory<T> = Record<string, T[]>;

export const adminApi = {
  societies: () => api.get<SocietySummary[]>("/api/admin/societies"),
  studentMembers: () => api.get<MemberDirectory<StudentMemberDto>>("/api/admin/student-members"),
  staffMembers: () => api.get<MemberDirectory<StaffMemberDto>>("/api/admin/staff-members"),
  quarters: (societyId: string | number) =>
    api.get<QuarterSubmissionDto[]>(`/api/admin/societies/${societyId}/quarters`),
  review: (societyId: string | number, quarter: string, status: "APPROVED" | "REJECTED", comment: string) =>
    api.post<QuarterSubmissionDto>(`/api/admin/societies/${societyId}/quarters/${quarter}/review`, {
      status,
      comment,
    }),
};

// ── Faculty ────────────────────────────────────────────────────────────────

export const facultyApi = {
  quarters: () => api.get<QuarterSubmissionDto[]>("/api/faculty/quarters"),
  submitQuarter: (quarter: string, fileName: string, fileKey: string) =>
    api.post<QuarterSubmissionDto>(`/api/faculty/quarters/${quarter}/submit`, { fileName, fileKey }),
};
