import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), upload: vi.fn(), blob: vi.fn() },
}));

import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useFacultyDataStore } from "./facultyDataStore";

const SOC = "1";
const store = () => useFacultyDataStore.getState();
const data = () => store().data[SOC];
const settle = () => new Promise((r) => setTimeout(r, 0));

const pdf = (text: string) => `data:application/pdf;base64,${btoa(text)}`;
const png = (text: string) => `data:image/png;base64,${btoa(text)}`;

/** Routes GETs to canned lists; anything unlisted returns an empty list. */
function serve(routes: Record<string, unknown> = {}) {
  vi.mocked(api.get).mockImplementation(async (path: string) => (path in routes ? routes[path] : []) as never);
}

beforeEach(() => {
  for (const fn of Object.values(api)) vi.mocked(fn as never as ReturnType<typeof vi.fn>).mockReset();
  vi.mocked(toast.error).mockReset();
  useFacultyDataStore.setState({ data: {} });
  serve({ "/api/faculty/society": { id: 1, name: "Computer Science Club" } });
});

describe("minutes of meeting", () => {
  const mom = {
    meetingNo: "M1", date: "01-08-2026", time: "10:00", venueMode: "Online", host: "Prof. K", agenda: "Plan",
    attendees: "All", followUp: "", topicOfDiscussion: "Budget", actionItems: "", responsibility: "",
    proposedDate: "", completionStatus: "Open", proofImgUrl: png("img-1"), proofFileName: "mom.png",
  };

  it("uploads the proof, posts the record, and swaps the temporary id for the server's", async () => {
    vi.mocked(api.upload).mockResolvedValue({ key: "proof-key", name: "mom.png", contentType: "image/png", size: 5 });
    vi.mocked(api.post).mockResolvedValue({ id: 42, meetingNo: "M1", date: "2026-08-01", proofFileName: "mom.png", proofFileKey: "proof-key" });

    store().addMOM(SOC, mom);
    expect(data().mom).toHaveLength(1); // visible immediately
    expect(data().mom[0].id).toMatch(/^tmp-/);
    await settle();

    expect(api.post).toHaveBeenCalledWith("/api/faculty/mom", expect.objectContaining({
      meetingNo: "M1", date: "2026-08-01", proofFileKey: "proof-key",
    }));
    expect(data().mom[0]).toMatchObject({ id: "42", proofFileKey: "proof-key", proofImgUrl: mom.proofImgUrl });
  });

  it("removes the optimistic row and tells the user when the server refuses it", async () => {
    vi.mocked(api.upload).mockResolvedValue({ key: "k", name: "x", contentType: "image/png", size: 1 });
    vi.mocked(api.post).mockRejectedValue(new ApiError(400, "Validation failed"));

    store().addMOM(SOC, { ...mom, proofImgUrl: png("img-2") });
    await settle();

    expect(data().mom).toHaveLength(0);
    expect(toast.error).toHaveBeenCalledWith("Validation failed");
  });

  it("only calls the server to delete rows the server knows about", async () => {
    useFacultyDataStore.setState({
      data: { [SOC]: { ...store().getSocietyData(SOC), mom: [{ ...mom, id: "7" }, { ...mom, id: "tmp-local" }] } },
    });
    vi.mocked(api.delete).mockResolvedValue(undefined as never);

    store().deleteMOM(SOC, "tmp-local");
    store().deleteMOM(SOC, "7");
    await settle();

    expect(api.delete).toHaveBeenCalledTimes(1);
    expect(api.delete).toHaveBeenCalledWith("/api/faculty/mom/7");
    expect(data().mom).toHaveLength(0);
  });
});

describe("development activities and records", () => {
  it("saves a development activity with ISO dates", async () => {
    vi.mocked(api.post).mockResolvedValue({ id: 5, quarter: "2", eventName: "Hack Night" });
    store().addDevActivity(SOC, {
      quarter: "2", durationFrom: "01-09-2026", durationTo: "02-09-2026", date: "01-09-2026", eventName: "Hack Night",
      objective: "", description: "", outcome: "",
    });
    await settle();
    expect(api.post).toHaveBeenCalledWith("/api/faculty/development-activities", expect.objectContaining({
      quarter: "2", durationFrom: "2026-09-01", eventName: "Hack Night",
    }));
    expect(data().devActivities[0]).toMatchObject({ id: "5", eventName: "Hack Night" });
  });

  it("uploads a record's file, saves its rows, and keeps the file bytes locally", async () => {
    const fileData = `data:text/csv;base64,${btoa("Name,ID\nAsha,S1")}`;
    vi.mocked(api.upload).mockResolvedValue({ key: "rec-key", name: "s.csv", contentType: "text/csv", size: 15 });
    vi.mocked(api.post).mockResolvedValue({
      id: 9, category: "STUDENT_DATA", academicYear: "2026-27", fileName: "s.csv", fileKey: "rec-key", uploadedAt: "2026-08-01T10:00:00",
    });

    store().addSocietyRecord(SOC, {
      category: "Student Data", academicYear: "2026-27", fileName: "s.csv", fileData,
      parsedData: [["Name", "ID"], ["Asha", "S1"]], uploadDate: "2026-08-01T10:00:00Z",
    });
    await settle();

    expect(api.post).toHaveBeenCalledWith("/api/faculty/records", expect.objectContaining({
      category: "STUDENT_DATA", fileKey: "rec-key", parsedData: [["Name", "ID"], ["Asha", "S1"]],
    }));
    expect(data().records[0]).toMatchObject({ id: "9", fileKey: "rec-key", fileData });
  });
});

describe("member lists", () => {
  it("imports many students in one request and shows the server's rows", async () => {
    vi.mocked(api.post).mockResolvedValue([
      { id: 1, studentName: "Asha" }, { id: 2, studentName: "Ravi" },
    ]);
    const row = (studentName: string) => ({
      college: "", dept: "", memberNo: "", studentId: "", studentName, joinDate: "", paidDate: "", endDate: "", mobileNo: "",
    });

    store().addStudentMembers(SOC, [row("Asha"), row("Ravi")]);
    expect(data().studentMembers).toHaveLength(2);
    await settle();

    expect(api.post).toHaveBeenCalledTimes(1);
    expect(vi.mocked(api.post).mock.calls[0][0]).toBe("/api/faculty/student-members/bulk");
    expect(data().studentMembers.map((m) => [m.id, m.studentName, m.sno])).toEqual([["1", "Asha", 1], ["2", "Ravi", 2]]);
  });

  it("rolls a failed import back", async () => {
    vi.mocked(api.post).mockRejectedValue(new ApiError(400, "Row 2: studentName must not be blank"));
    store().addStudentMembers(SOC, [{
      college: "", dept: "", memberNo: "", studentId: "", studentName: "A", joinDate: "", paidDate: "", endDate: "", mobileNo: "",
    }]);
    await settle();
    expect(data().studentMembers).toHaveLength(0);
    expect(toast.error).toHaveBeenCalledWith("Row 2: studentName must not be blank");
  });
});

describe("MAGIC and SCOPE teams", () => {
  const seat = (role: "M" | "A" | "G" | "I" | "C", photoUrl: string | null) => ({
    role, title: role, name: `Name ${role}`, studentId: `S-${role}`, photoUrl,
  });
  const team = () => ({
    M: seat("M", png("photo-M")), A: seat("A", png("photo-A")), G: seat("G", png("photo-G")),
    I: seat("I", png("photo-I")), C: seat("C", png("photo-C")),
  });

  it("uploads each photo and saves all five seats at once", async () => {
    let n = 0;
    vi.mocked(api.upload).mockImplementation(async () => ({ key: `photo-${++n}`, name: "photo", contentType: "image/png", size: 1 }));
    vi.mocked(api.put).mockResolvedValue([] as never);

    store().saveMagic(SOC, team());
    await settle();

    expect(api.upload).toHaveBeenCalledTimes(5);
    const [path, seats] = vi.mocked(api.put).mock.calls[0] as [string, { role: string; memberId: string; photoKey: string }[]];
    expect(path).toBe("/api/faculty/teams/MAGIC");
    expect(seats.map((s) => s.role).sort()).toEqual(["A", "C", "G", "I", "M"]);
    expect(seats.find((s) => s.role === "M")).toMatchObject({ memberId: "S-M" });
    expect(seats.every((s) => /^photo-\d$/.test(s.photoKey))).toBe(true);
  });

  it("clears the team on the server when it is removed", async () => {
    vi.mocked(api.delete).mockResolvedValue(undefined as never);
    store().saveScope(SOC, null);
    await settle();
    expect(api.delete).toHaveBeenCalledWith("/api/faculty/teams/SCOPE");
  });
});

describe("hydrate", () => {
  it("loads every kind of data and restores proof files that are only on the server", async () => {
    serve({
      "/api/faculty/society": {
        id: 1, name: "Computer Science Club", vision: "V", mission: "M", establishmentYear: "2015",
        establishmentProofKey: "hyd-est-key", establishmentProofName: "charter.pdf",
      },
      "/api/faculty/activities": [{ id: 1, category: "EVENT", title: "Fest", status: "COMPLETED", proofFileName: "a.png", proofFileKey: "hyd-act-key" }],
      "/api/faculty/mom": [{ id: 2, meetingNo: "M1", proofFileName: "m.png", proofFileKey: "hyd-mom-key" }],
      "/api/faculty/development-activities": [{ id: 3, quarter: "1", eventName: "Bootcamp" }],
      "/api/faculty/records": [{ id: 4, category: "STAFF_DATA", academicYear: "2026-27", fileName: "f.csv", fileKey: "hyd-rec-key" }],
      "/api/faculty/student-members": [{ id: 5, studentName: "Asha" }],
      "/api/faculty/staff-members": [{ id: 6, staffName: "Dr. M" }],
      "/api/faculty/teams/MAGIC": ["M", "A", "G", "I", "C"].map((role) => ({ role, title: role, name: `n${role}`, memberId: `i${role}`, photoKey: `hyd-ph-${role}` })),
      "/api/faculty/teams/SCOPE": [],
    });
    vi.mocked(api.blob).mockImplementation(async (path: string) => new Blob([path], { type: path.includes("hyd-ph-") ? "image/png" : "application/pdf" }));

    await store().hydrate(SOC);
    expect(data()).toMatchObject({ vision: "V", mission: "M" });
    expect(data().activities[0]).toMatchObject({ id: "1", proofFileKey: "hyd-act-key" });
    expect(data().mom[0].id).toBe("2");
    expect(data().devActivities[0].eventName).toBe("Bootcamp");
    expect(data().records[0]).toMatchObject({ category: "Staff Data", fileKey: "hyd-rec-key" });
    expect(data().studentMembers[0].studentName).toBe("Asha");
    expect(data().facultyMembers[0].staffName).toBe("Dr. M");
    expect(Object.keys(data().magic ?? {})).toHaveLength(5);
    expect(data().scope).toBeNull(); // an empty team is "not set up yet"
    expect(data().establishment).toMatchObject({ establishmentYear: "2015", proofKey: "hyd-est-key", proofName: "charter.pdf" });

    // Proof files arrive in the background and land on the right rows.
    await vi.waitFor(() => {
      expect(data().activities[0].proofImgUrl).toMatch(/^data:application\/pdf/);
      expect(data().mom[0].proofImgUrl).toMatch(/^data:application\/pdf/);
      expect(data().records[0].fileData).toMatch(/^data:application\/pdf/);
      expect(data().establishment?.proof).toMatch(/^data:application\/pdf/);
      expect(data().magic?.M.photoUrl).toMatch(/^data:image\/png/);
    });
  });

  it("does not download a file again when this browser already has it", async () => {
    const cached = pdf("already-here");
    useFacultyDataStore.setState({
      data: { [SOC]: { ...store().getSocietyData(SOC), activities: [
        { id: "1", category: "Event", title: "Fest", description: "", venue: "", date: "", time: "", coordinator: "", status: "Completed", proofImgUrl: cached, proofFileKey: "hyd-act-key" },
      ] } },
    });
    serve({
      "/api/faculty/society": { id: 1 },
      "/api/faculty/activities": [{ id: 1, category: "EVENT", title: "Fest", status: "COMPLETED", proofFileKey: "hyd-act-key" }],
    });

    await store().hydrate(SOC);
    await settle();

    expect(api.blob).not.toHaveBeenCalled();
    expect(data().activities[0].proofImgUrl).toBe(cached);
  });
});
