import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: { get: vi.fn(), post: vi.fn() },
}));

import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import {
  fromAchievementDto, fromAppliedGrantDto, fromDevelopmentDto, fromEstablishmentDto, fromMembersDto, adminReviewApi,
  useReviewQueue, verdictOf, type ReviewItemDto,
} from "./adminReview";

const dto = (extra: Partial<ReviewItemDto> = {}): ReviewItemDto => ({ id: 1, societyId: 3, status: "PENDING", ...extra });

describe("mapping API items to the admin screens", () => {
  it("shows pending, verified and rejected achievements with their type and prize", () => {
    const a = fromAchievementDto(dto({ title: "Hackathon", type: "STUDENT", amountInr: 15000, date: "2026-03-03", status: "VERIFIED", remarks: "ok" }));
    expect(a).toMatchObject({ id: "1", societyId: "3", title: "Hackathon", type: "Student", status: "Verified", remarks: "ok" });
    expect(a.description).toContain("15,000");
    expect(fromAchievementDto(dto({ type: "PROFESSIONAL" })).status).toBe("Pending");
    expect(fromAchievementDto(dto({ status: "REJECTED" })).status).toBe("Rejected");
  });

  it("calls an accepted grant application 'Approved'", () => {
    expect(fromAppliedGrantDto(dto({ status: "VERIFIED" })).status).toBe("Approved");
    expect(fromAppliedGrantDto(dto({ amountInr: 20000 })).amount).toBe(20000);
  });

  it("keeps the stored file so the admin can open it", () => {
    expect(fromEstablishmentDto(dto({ academicYear: "2015", fileKey: "k", fileName: "charter.pdf" })))
      .toMatchObject({ academicYear: "2015", fileKey: "k", fileName: "charter.pdf" });
  });

  it("carries development-activity and member-count details", () => {
    expect(fromDevelopmentDto(dto({ title: "Bootcamp", type: "Q3", academicYear: "2026-27" })))
      .toMatchObject({ title: "Bootcamp", quarter: "Q3", academicYear: "2026-27" });
    expect(fromMembersDto(dto({ memberCount: 12 })).memberCount).toBe(12);
    expect(fromMembersDto(dto()).memberCount).toBe(0);
  });

  it("treats Approved and Verified as the same decision", () => {
    expect(verdictOf("Approved")).toBe("VERIFIED");
    expect(verdictOf("Verified")).toBe("VERIFIED");
    expect(verdictOf("Rejected")).toBe("REJECTED");
  });
});

describe("useReviewQueue", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(toast.error).mockReset();
  });

  it("loads the list and replaces a row with the server's answer after a decision", async () => {
    vi.mocked(api.get).mockResolvedValue([dto({ id: 1, title: "A" }), dto({ id: 2, title: "B" })]);
    vi.mocked(api.post).mockResolvedValue(dto({ id: 2, title: "B", status: "VERIFIED", remarks: "fine" }));

    const { result } = renderHook(() => useReviewQueue(adminReviewApi.achievements, fromAchievementDto, "achievements"));
    await waitFor(() => expect(result.current.items).toHaveLength(2));
    expect(result.current.loading).toBe(false);

    let ok = false;
    await act(async () => { ok = await result.current.decide("2", "Verified", " fine "); });

    expect(ok).toBe(true);
    expect(api.post).toHaveBeenCalledWith("/api/admin/reviews/achievements/2", { status: "VERIFIED", remarks: "fine" });
    expect(result.current.items.map((i) => i.status)).toEqual(["Pending", "Verified"]);
  });

  it("leaves the row alone and says why when the server refuses the decision", async () => {
    vi.mocked(api.get).mockResolvedValue([dto({ id: 1 })]);
    vi.mocked(api.post).mockRejectedValue(new ApiError(404, "Not found"));

    const { result } = renderHook(() => useReviewQueue(adminReviewApi.achievements, fromAchievementDto, "achievements"));
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    let ok = true;
    await act(async () => { ok = await result.current.decide("1", "Rejected", ""); });

    expect(ok).toBe(false);
    expect(result.current.items[0].status).toBe("Pending");
    expect(toast.error).toHaveBeenCalledWith("Not found");
  });

  it("reports a failed load and can try again", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new ApiError(500, "Server error"));
    const { result } = renderHook(() => useReviewQueue(adminReviewApi.achievements, fromAchievementDto, "achievements"));
    await waitFor(() => expect(result.current.error).toBe("Server error"));

    vi.mocked(api.get).mockResolvedValueOnce([dto()]);
    await act(async () => { await result.current.reload(); });
    expect(result.current.error).toBeNull();
    expect(result.current.items).toHaveLength(1);
  });
});
