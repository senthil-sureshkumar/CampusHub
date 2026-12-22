import type { Achievement, Activity, FacultyMember, Grant, Meeting, StudentMember } from "./facultyDataStore";

/**
 * Converts between the frontend's display-oriented shapes ("Workshop",
 * "Professional Achievement") and the API's enum values ("WORKSHOP",
 * "PROFESSIONAL"). Fields that exist only in the browser (proof images etc.)
 * are not sent; the store keeps them locally.
 */

const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/** Accepts YYYY-MM-DD or DD-MM-YYYY (the importer's format); returns ISO or null. */
export function toIsoDate(value?: string | null): string | null {
  if (!value) return null;
  const v = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const m = v.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return null;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dayOf = (iso?: string | null) => (iso ? DAYS[new Date(`${iso}T00:00:00`).getDay()] : "");

// ── Activities ─────────────────────────────────────────────────────────────

export interface ActivityDto {
  id: number;
  category: string;
  title: string;
  description?: string;
  venue?: string;
  date?: string;
  time?: string;
  coordinator?: string;
  status: string;
  proofFileName?: string;
}

export const activityToApi = (a: Omit<Activity, "id">) => ({
  category: a.category.toUpperCase(),
  title: a.title,
  description: a.description,
  venue: a.venue,
  date: toIsoDate(a.date),
  time: a.time,
  coordinator: a.coordinator,
  status: a.status.toUpperCase(),
  proofFileName: a.proofFileName ?? null,
});

export const activityFromApi = (d: ActivityDto): Activity => ({
  id: String(d.id),
  category: cap(d.category) as Activity["category"],
  title: d.title,
  description: d.description ?? "",
  venue: d.venue ?? "",
  date: d.date ?? "",
  time: d.time ?? "",
  coordinator: d.coordinator ?? "",
  status: cap(d.status) as Activity["status"],
  proofFileName: d.proofFileName ?? undefined,
});

// ── Meetings ───────────────────────────────────────────────────────────────

export interface MeetingDto {
  id: number;
  meetingNo: string;
  description?: string;
  venue?: string;
  date?: string;
  time?: string;
  agenda?: string;
}

export const meetingToApi = (m: Omit<Meeting, "id">) => ({
  meetingNo: m.meetingNo,
  description: m.description,
  venue: m.venue,
  date: toIsoDate(m.date),
  time: m.time,
  agenda: m.agenda,
});

export const meetingFromApi = (d: MeetingDto): Meeting => ({
  id: String(d.id),
  meetingNo: d.meetingNo,
  description: d.description ?? "",
  venue: d.venue ?? "",
  date: d.date ?? "",
  day: dayOf(d.date),
  time: d.time ?? "",
  agenda: d.agenda ?? "",
});

// ── Grants ─────────────────────────────────────────────────────────────────

export interface GrantDto {
  id: number;
  type: string;
  name: string;
  appliedDate?: string;
  receivedDate?: string;
  amountInr?: number;
  proofFileName?: string;
}

export const grantToApi = (g: Omit<Grant, "id">) => ({
  type: g.type.toUpperCase(),
  name: g.name,
  appliedDate: toIsoDate(g.appliedDate),
  receivedDate: toIsoDate(g.receivedDate),
  amountInr: g.amountINR ?? null,
  proofFileName: g.proofName || null,
});

export const grantFromApi = (d: GrantDto): Omit<Grant, "proof"> => ({
  id: String(d.id),
  type: cap(d.type) as Grant["type"],
  name: d.name,
  appliedDate: d.appliedDate ?? "",
  receivedDate: d.receivedDate ?? undefined,
  amountINR: d.amountInr ?? undefined,
  proofName: d.proofFileName ?? "",
});

// ── Achievements ───────────────────────────────────────────────────────────

export interface AchievementDto {
  id: number;
  name: string;
  type: string;
  date?: string;
  amountInr?: number;
}

export const achievementToApi = (a: Omit<Achievement, "id">) => ({
  name: a.name,
  type: a.type === "Student Achievement" ? "STUDENT" : "PROFESSIONAL",
  date: toIsoDate(a.date),
  amountInr: a.amountINR ?? 0,
});

export const achievementFromApi = (d: AchievementDto): Omit<Achievement, "proof"> => ({
  id: String(d.id),
  name: d.name,
  type: d.type === "STUDENT" ? "Student Achievement" : "Professional Achievement",
  date: d.date ?? "",
  amountINR: d.amountInr ?? 0,
});

// ── Society profile ────────────────────────────────────────────────────────

export interface SocietyDto {
  id: number;
  vision?: string;
  mission?: string;
  swocStrengths?: string;
  swocWeaknesses?: string;
  swocOpportunities?: string;
  swocChallenges?: string;
  establishmentYear?: string;
}

// ── Members ────────────────────────────────────────────────────────────────

export interface MemberDto {
  id: number;
  college?: string | null;
  dept?: string | null;
  memberNo?: string | null;
  mobileNo?: string | null;
  joinDate?: string | null;
  paidDate?: string | null;
  endDate?: string | null;
}
export interface StudentMemberDto extends MemberDto {
  studentId?: string | null;
  studentName: string;
}
export interface StaffMemberDto extends MemberDto {
  staffId?: string | null;
  staffName: string;
}

// Imported spreadsheets can hold long or non-string cells; keep them inside the column limits.
const cut = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

const memberCommon = (m: Omit<StudentMember, "id" | "sno"> | Omit<FacultyMember, "id" | "sno">) => ({
  college: cut(m.college, 250),
  dept: cut(m.dept, 150),
  memberNo: cut(m.memberNo, 50),
  mobileNo: cut(m.mobileNo, 30),
  joinDate: cut(m.joinDate, 20),
  paidDate: cut(m.paidDate, 20),
  endDate: cut(m.endDate, 20),
});

const memberCommonFromApi = (d: MemberDto) => ({
  college: d.college ?? "",
  dept: d.dept ?? "",
  memberNo: d.memberNo ?? "",
  mobileNo: d.mobileNo ?? "",
  joinDate: d.joinDate ?? "",
  paidDate: d.paidDate ?? "",
  endDate: d.endDate ?? "",
});

export const studentToApi = (m: Omit<StudentMember, "id" | "sno">) => ({
  ...memberCommon(m),
  studentName: cut(m.studentName, 200),
  studentId: cut(m.studentId, 50),
});

export const studentFromApi = (d: StudentMemberDto, sno = 0): StudentMember => ({
  ...memberCommonFromApi(d),
  id: String(d.id),
  sno,
  studentName: d.studentName,
  studentId: d.studentId ?? "",
});

export const staffToApi = (m: Omit<FacultyMember, "id" | "sno">) => ({
  ...memberCommon(m),
  staffName: cut(m.staffName, 200),
  staffId: cut(m.staffId, 50),
});

export const staffFromApi = (d: StaffMemberDto, sno = 0): FacultyMember => ({
  ...memberCommonFromApi(d),
  id: String(d.id),
  sno,
  staffName: d.staffName,
  staffId: d.staffId ?? "",
});
