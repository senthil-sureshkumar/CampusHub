import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", () => ({ api: { upload: vi.fn(), blob: vi.fn() } }));

import { api } from "@/lib/api";
import {
  achievementFromApi, achievementToApi, activityFromApi, activityToApi, grantFromApi, grantToApi, magicFromApi,
  meetingFromApi, recordFromApi, recordToApiAsync, scopeFromApi, staffToApi, studentFromApi, studentToApi, toIsoDate,
} from "./apiMappers";

describe("toIsoDate", () => {
  it("accepts ISO and the importer's DD-MM-YYYY", () => {
    expect(toIsoDate("2026-08-01")).toBe("2026-08-01");
    expect(toIsoDate("1-8-2026")).toBe("2026-08-01");
    expect(toIsoDate("01/08/2026")).toBe("2026-08-01");
  });

  it("returns null for empty or unrecognised input instead of sending garbage", () => {
    expect(toIsoDate("")).toBeNull();
    expect(toIsoDate(undefined)).toBeNull();
    expect(toIsoDate("next Tuesday")).toBeNull();
  });
});

describe("activities", () => {
  const form = {
    category: "Workshop" as const, title: "Git basics", description: "d", venue: "Lab 2", date: "05-09-2026",
    time: "10:00", coordinator: "Dr. A", status: "Upcoming" as const,
  };

  it("maps display values to API enums", () => {
    expect(activityToApi(form)).toMatchObject({ category: "WORKSHOP", status: "UPCOMING", date: "2026-09-05", proofFileKey: null });
  });

  it("maps back without touching the locally cached proof", () => {
    const a = activityFromApi({ id: 7, category: "WORKSHOP", title: "Git basics", status: "COMPLETED", proofFileKey: "k1" });
    expect(a).toMatchObject({ id: "7", category: "Workshop", status: "Completed", proofFileKey: "k1" });
    expect("proofImgUrl" in a).toBe(false);
  });
});

describe("meetings, grants and achievements", () => {
  it("works out the weekday from the date", () => {
    expect(meetingFromApi({ id: 1, meetingNo: "M1", date: "2026-08-01" }).day).toBe("Saturday");
    expect(meetingFromApi({ id: 1, meetingNo: "M1" }).day).toBe("");
  });

  it("round-trips a grant", () => {
    const body = grantToApi({ type: "Received", name: "Seed", appliedDate: "2026-01-02", amountINR: 5000, proof: "", proofName: "" });
    expect(body).toMatchObject({ type: "RECEIVED", amountInr: 5000, proofFileName: null });
    expect(grantFromApi({ id: 3, type: "RECEIVED", name: "Seed", appliedDate: "2026-01-02", amountInr: 5000 }))
      .toMatchObject({ id: "3", type: "Received", amountINR: 5000, proofName: "" });
  });

  it("maps achievement types both ways", () => {
    const a = { name: "Hackathon", type: "Student Achievement" as const, date: "2026-03-03", amountINR: 0, proof: "" };
    expect(achievementToApi(a)).toMatchObject({ type: "STUDENT", proofFileName: null });
    expect(achievementFromApi({ id: 1, name: "x", type: "PROFESSIONAL" }).type).toBe("Professional Achievement");
  });
});

describe("members", () => {
  const student = {
    college: "C".repeat(300), dept: " CSE ", memberNo: "M1", studentId: "S1", studentName: "  Asha  ",
    joinDate: "01-06-2026", paidDate: "", endDate: "", mobileNo: "98765",
  };

  it("trims values and cuts them to the column limits so the server never rejects an import for length", () => {
    const body = studentToApi(student);
    expect(body.studentName).toBe("Asha");
    expect(body.dept).toBe("CSE");
    expect(body.college).toHaveLength(250);
  });

  it("maps staff and student rows back with row numbers", () => {
    expect(studentFromApi({ id: 2, studentName: "Ravi" }, 5)).toMatchObject({ id: "2", sno: 5, studentName: "Ravi", dept: "" });
    expect(staffToApi({ ...student, staffId: "F1", staffName: "Dr. M" })).toMatchObject({ staffName: "Dr. M", staffId: "F1" });
  });
});

describe("records", () => {
  beforeEach(() => vi.mocked(api.upload).mockReset());

  it("uploads the file and maps the category", async () => {
    vi.mocked(api.upload).mockResolvedValue({ key: "rec-key", name: "s.csv", contentType: "text/csv", size: 3 });
    const body = await recordToApiAsync({
      category: "Staff Data", academicYear: "2026-27", fileName: "s.csv",
      fileData: `data:text/csv;base64,${btoa("a,b")}`, parsedData: [["a", "b"]], uploadDate: "2026-08-01T00:00:00Z",
    });
    expect(body).toMatchObject({ category: "STAFF_DATA", fileKey: "rec-key", parsedData: [["a", "b"]] });
  });

  it("keeps file bytes out of the server mapping", () => {
    const r = recordFromApi({ id: 4, category: "SCOPE_MEMBERS", academicYear: "2026-27", fileName: "t.csv", uploadedAt: "2026-08-01T10:00:00" });
    expect(r).toMatchObject({ id: "4", category: "SCOPE Members" });
    expect("fileData" in r).toBe(false);
  });
});

describe("teams", () => {
  const seats = (roles: string) =>
    [...roles].map((role) => ({ role, title: role, name: `n-${role}`, memberId: `id-${role}`, photoKey: null }));

  it("returns a team only when every seat is filled", () => {
    expect(magicFromApi(seats("MAGI"))).toBeNull();
    expect(scopeFromApi([])).toBeNull();
  });

  it("builds the role-keyed record the pages use", () => {
    const magic = magicFromApi(seats("MAGIC"))!;
    expect(Object.keys(magic).sort()).toEqual(["A", "C", "G", "I", "M"]);
    expect(magic.M).toMatchObject({ name: "n-M", studentId: "id-M", photoUrl: null });
    expect(scopeFromApi(seats("SCOPE"))!.S).toMatchObject({ facultyId: "id-S" });
  });
});
