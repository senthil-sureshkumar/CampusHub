import type { StaffMemberDto, StudentMemberDto } from "@/store/apiMappers";
import { useAuthStore } from "@/store/authStore";

export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = useAuthStore.getState().token;
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    // An expired or invalid token on a protected call logs the user out.
    if (res.status === 401 && token && path !== "/api/auth/login") {
      useAuthStore.getState().logout();
    }
    const message =
      (data && (data.detail || data.message)) ||
      (res.status === 401 ? "Invalid credentials" : `Request failed (${res.status})`);
    throw new ApiError(res.status, message, data?.errors);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  delete: (path: string) => request<void>("DELETE", path),
};

// ── Auth ───────────────────────────────────────────────────────────────────

export interface LoginResponse {
  token: string;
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
