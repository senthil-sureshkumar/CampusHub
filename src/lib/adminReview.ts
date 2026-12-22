import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import type {
  Achievement, EstablishmentReport, EventDevelopmentReport, GrantApplication, MembersReport, ReceivedGrant,
  ReviewState,
} from "@/types/adminReview";

export interface ReviewItemDto {
  id: number;
  societyId: number;
  title?: string | null;
  description?: string | null;
  type?: string | null;
  date?: string | null;
  amountInr?: number | null;
  academicYear?: string | null;
  memberCount?: number | null;
  fileKey?: string | null;
  fileName?: string | null;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  remarks?: string | null;
  reviewedAt?: string | null;
}

export type ReviewKind = "achievements" | "grants" | "development-activities" | "member-reports" | "establishment";

const STATE: Record<ReviewItemDto["status"], ReviewState> = { PENDING: "Pending", VERIFIED: "Verified", REJECTED: "Rejected" };

const base = (d: ReviewItemDto) => ({
  id: String(d.id),
  societyId: String(d.societyId),
  remarks: d.remarks ?? "",
  fileKey: d.fileKey ?? undefined,
  fileName: d.fileName ?? undefined,
});

export const fromAchievementDto = (d: ReviewItemDto): Achievement => ({
  ...base(d),
  title: d.title ?? "",
  description: d.amountInr ? `Prize amount: ₹${d.amountInr.toLocaleString("en-IN")}` : "",
  type: d.type === "STUDENT" ? "Student" : "Professional",
  dateSubmitted: d.date ?? "",
  status: STATE[d.status],
});

export const fromAppliedGrantDto = (d: ReviewItemDto): GrantApplication => ({
  ...base(d),
  title: d.title ?? "",
  amount: Number(d.amountInr ?? 0),
  dateApplied: d.date ?? "",
  status: d.status === "VERIFIED" ? "Approved" : d.status === "REJECTED" ? "Rejected" : "Pending",
});

export const fromReceivedGrantDto = (d: ReviewItemDto): ReceivedGrant => ({
  ...base(d),
  title: d.title ?? "",
  amount: Number(d.amountInr ?? 0),
  receivedDate: d.date ?? "",
  status: STATE[d.status],
});

export const fromEstablishmentDto = (d: ReviewItemDto): EstablishmentReport => ({
  ...base(d),
  academicYear: d.academicYear ?? "",
  reviewedOn: d.reviewedAt ?? "",
  status: STATE[d.status],
});

export const fromDevelopmentDto = (d: ReviewItemDto): EventDevelopmentReport => ({
  ...base(d),
  title: d.title ?? "",
  objective: d.description ?? "",
  quarter: d.type ?? "",
  academicYear: d.academicYear ?? "",
  submittedDate: d.date ?? "",
  status: STATE[d.status],
});

export const fromMembersDto = (d: ReviewItemDto): MembersReport => ({
  ...base(d),
  academicYear: d.academicYear ?? "",
  memberCount: d.memberCount ?? 0,
  submittedDate: d.date ?? "",
  status: STATE[d.status],
});

export const adminReviewApi = {
  achievements: () => api.get<ReviewItemDto[]>("/api/admin/achievements"),
  grants: (type: "APPLIED" | "RECEIVED") => api.get<ReviewItemDto[]>(`/api/admin/grants?type=${type}`),
  developmentActivities: () => api.get<ReviewItemDto[]>("/api/admin/development-activities"),
  memberReports: (category: "MAGIC_MEMBERS" | "SCOPE_MEMBERS") =>
    api.get<ReviewItemDto[]>(`/api/admin/member-reports?category=${category}`),
  establishment: () => api.get<ReviewItemDto[]>("/api/admin/establishment"),
  decide: (kind: ReviewKind, id: string, verdict: "VERIFIED" | "REJECTED", remarks: string) =>
    api.post<ReviewItemDto>(`/api/admin/reviews/${kind}/${id}`, { status: verdict, remarks: remarks.trim() || null }),
};

/** "Approved" (grants) and "Verified" both mean the administrator accepted the item. */
export const verdictOf = (status: string): "VERIFIED" | "REJECTED" =>
  status === "Rejected" ? "REJECTED" : "VERIFIED";

/**
 * Loads one verification queue and lets the page record decisions. A decision is saved on the
 * server first; the row is only updated once the server has accepted it.
 */
export function useReviewQueue<T extends { id: string }>(
  load: () => Promise<ReviewItemDto[]>,
  map: (dto: ReviewItemDto) => T,
  kind: ReviewKind,
) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // The callers pass fresh arrow functions each render; keep the latest without re-running the effect.
  const loadRef = useRef(load);
  const mapRef = useRef(map);
  useEffect(() => {
    loadRef.current = load;
    mapRef.current = map;
  });

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems((await loadRef.current()).map(mapRef.current));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load this list. Is the server running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
    void reload();
  }, [reload]);

  /** Returns true when the server accepted the decision. */
  const decide = useCallback(async (id: string, status: string, remarks: string) => {
    try {
      const saved = await adminReviewApi.decide(kind, id, verdictOf(status), remarks);
      setItems((prev) => prev.map((i) => (i.id === id ? mapRef.current(saved) : i)));
      return true;
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not save the decision.");
      return false;
    }
  }, [kind]);

  return { items, loading, error, reload, decide };
}
