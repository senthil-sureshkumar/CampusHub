import { proofNameFor, resolveFileKey } from "@/lib/files";
import type {
  Achievement, Activity, DevelopmentActivity, FacultyMember, Grant, MagicMember, MagicRoleKey, Meeting, MOM,
  RecordCategory, ScopeMember, ScopeRoleKey, SocietyRecord, StudentMember,
} from "./facultyDataStore";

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
  proofFileKey?: string | null;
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
  proofFileKey: a.proofFileKey ?? null,
});

/** Like {@link activityToApi} but uploads a new proof first and sends its key. */
export const activityToApiAsync = async (a: Omit<Activity, "id">) => ({
  ...activityToApi(a),
  proofFileKey: await resolveFileKey(a.proofImgUrl, a.proofFileName, a.proofFileKey),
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
  proofFileKey: d.proofFileKey ?? undefined,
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
  proofFileKey?: string | null;
}

export const grantToApi = (g: Omit<Grant, "id">) => ({
  type: g.type.toUpperCase(),
  name: g.name,
  appliedDate: toIsoDate(g.appliedDate),
  receivedDate: toIsoDate(g.receivedDate),
  amountInr: g.amountINR ?? null,
  proofFileName: g.proofName || null,
  proofFileKey: g.proofFileKey ?? null,
});

export const grantToApiAsync = async (g: Omit<Grant, "id">) => ({
  ...grantToApi(g),
  proofFileKey: await resolveFileKey(g.proof, g.proofName, g.proofFileKey),
});

export const grantFromApi = (d: GrantDto): Omit<Grant, "proof"> => ({
  id: String(d.id),
  type: cap(d.type) as Grant["type"],
  name: d.name,
  appliedDate: d.appliedDate ?? "",
  receivedDate: d.receivedDate ?? undefined,
  amountINR: d.amountInr ?? undefined,
  proofName: d.proofFileName ?? "",
  proofFileKey: d.proofFileKey ?? undefined,
});

// ── Achievements ───────────────────────────────────────────────────────────

export interface AchievementDto {
  id: number;
  name: string;
  type: string;
  date?: string;
  amountInr?: number;
  proofFileName?: string | null;
  proofFileKey?: string | null;
}

export const achievementToApi = (a: Omit<Achievement, "id">) => ({
  name: a.name,
  type: a.type === "Student Achievement" ? "STUDENT" : "PROFESSIONAL",
  date: toIsoDate(a.date),
  amountInr: a.amountINR ?? 0,
  proofFileName: a.proof ? proofNameFor(a.proof) : null,
  proofFileKey: a.proofFileKey ?? null,
});

export const achievementToApiAsync = async (a: Omit<Achievement, "id">) => ({
  ...achievementToApi(a),
  proofFileKey: await resolveFileKey(a.proof, a.proof ? proofNameFor(a.proof) : "", a.proofFileKey),
});

export const achievementFromApi = (d: AchievementDto): Omit<Achievement, "proof"> => ({
  id: String(d.id),
  name: d.name,
  type: d.type === "STUDENT" ? "Student Achievement" : "Professional Achievement",
  date: d.date ?? "",
  amountINR: d.amountInr ?? 0,
  proofFileKey: d.proofFileKey ?? undefined,
});

// ── Society profile ────────────────────────────────────────────────────────

export interface SocietyDto {
  id: number;
  name?: string;
  acronym?: string;
  establishmentProofKey?: string | null;
  establishmentProofName?: string | null;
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

// ── Minutes of meeting ─────────────────────────────────────────────────────

export interface MomDto {
  id: number;
  meetingNo: string;
  date?: string | null;
  time?: string | null;
  venueMode?: string | null;
  host?: string | null;
  agenda?: string | null;
  attendees?: string | null;
  followUp?: string | null;
  topicOfDiscussion?: string | null;
  actionItems?: string | null;
  responsibility?: string | null;
  proposedDate?: string | null;
  completionStatus?: string | null;
  proofFileName?: string | null;
  proofFileKey?: string | null;
}

export const momToApi = (m: Omit<MOM, "id">) => ({
  meetingNo: m.meetingNo,
  date: toIsoDate(m.date),
  time: m.time,
  venueMode: m.venueMode,
  host: m.host,
  agenda: m.agenda,
  attendees: m.attendees,
  followUp: m.followUp,
  topicOfDiscussion: m.topicOfDiscussion,
  actionItems: m.actionItems,
  responsibility: m.responsibility,
  proposedDate: toIsoDate(m.proposedDate),
  completionStatus: m.completionStatus,
  proofFileName: m.proofFileName ?? null,
  proofFileKey: m.proofFileKey ?? null,
});

export const momToApiAsync = async (m: Omit<MOM, "id">) => ({
  ...momToApi(m),
  proofFileKey: await resolveFileKey(m.proofImgUrl, m.proofFileName, m.proofFileKey),
});

export const momFromApi = (d: MomDto): MOM => ({
  id: String(d.id),
  meetingNo: d.meetingNo,
  date: d.date ?? "",
  time: d.time ?? "",
  venueMode: d.venueMode ?? "",
  host: d.host ?? "",
  agenda: d.agenda ?? "",
  attendees: d.attendees ?? "",
  followUp: d.followUp ?? "",
  topicOfDiscussion: d.topicOfDiscussion ?? "",
  actionItems: d.actionItems ?? "",
  responsibility: d.responsibility ?? "",
  proposedDate: d.proposedDate ?? "",
  completionStatus: d.completionStatus ?? "",
  proofFileName: d.proofFileName ?? undefined,
  proofFileKey: d.proofFileKey ?? undefined,
});

// ── Development activities ─────────────────────────────────────────────────

export interface DevActivityDto {
  id: number;
  quarter: string;
  durationFrom?: string | null;
  durationTo?: string | null;
  date?: string | null;
  eventName: string;
  objective?: string | null;
  description?: string | null;
  outcome?: string | null;
}

export const devActivityToApi = (a: Omit<DevelopmentActivity, "id">) => ({
  quarter: a.quarter,
  durationFrom: toIsoDate(a.durationFrom),
  durationTo: toIsoDate(a.durationTo),
  date: toIsoDate(a.date),
  eventName: a.eventName,
  objective: a.objective,
  description: a.description,
  outcome: a.outcome,
});

export const devActivityFromApi = (d: DevActivityDto): DevelopmentActivity => ({
  id: String(d.id),
  quarter: d.quarter as DevelopmentActivity["quarter"],
  durationFrom: d.durationFrom ?? "",
  durationTo: d.durationTo ?? "",
  date: d.date ?? "",
  eventName: d.eventName,
  objective: d.objective ?? "",
  description: d.description ?? "",
  outcome: d.outcome ?? "",
});

// ── Records ────────────────────────────────────────────────────────────────

export interface RecordDto {
  id: number;
  category: string;
  academicYear: string;
  fileName: string;
  fileKey?: string | null;
  parsedData?: string[][] | null;
  uploadedAt?: string | null;
}

const RECORD_CATEGORIES: Record<RecordCategory, string> = {
  "Student Data": "STUDENT_DATA",
  "Staff Data": "STAFF_DATA",
  "SCOPE Members": "SCOPE_MEMBERS",
  "MAGIC Members": "MAGIC_MEMBERS",
};
const recordCategoryLabel = (api: string) =>
  (Object.entries(RECORD_CATEGORIES).find(([, v]) => v === api)?.[0] ?? "Student Data") as RecordCategory;

/** Uploads the file first (if it is new) and returns the request body. */
export const recordToApiAsync = async (r: Omit<SocietyRecord, "id">) => ({
  category: RECORD_CATEGORIES[r.category],
  academicYear: r.academicYear,
  fileName: r.fileName,
  fileKey: await resolveFileKey(r.fileData, r.fileName, r.fileKey),
  parsedData: r.parsedData ?? null,
  uploadedAt: null,
});

/** The file bytes stay in the browser (fileData); only server-owned fields are returned. */
export const recordFromApi = (d: RecordDto): Omit<SocietyRecord, "fileData"> => ({
  id: String(d.id),
  category: recordCategoryLabel(d.category),
  academicYear: d.academicYear,
  fileName: d.fileName,
  fileKey: d.fileKey ?? undefined,
  parsedData: (d.parsedData ?? undefined) as string[][] | undefined,
  uploadDate: d.uploadedAt ? new Date(d.uploadedAt).toISOString() : new Date().toISOString(),
});

// ── MAGIC and SCOPE teams ──────────────────────────────────────────────────

export interface TeamSeatDto {
  role: string;
  title?: string | null;
  name?: string | null;
  memberId?: string | null;
  photoKey?: string | null;
}

/** Converts a whole team to seats, uploading any new photos. */
export async function teamToApiAsync(
  team: Record<string, MagicMember | ScopeMember>,
): Promise<TeamSeatDto[]> {
  return Promise.all(
    Object.values(team).map(async (m) => ({
      role: m.role,
      title: m.title,
      name: m.name,
      memberId: "studentId" in m ? m.studentId : m.facultyId,
      photoKey: await resolveFileKey(m.photoUrl, "", m.photoKey),
    })),
  );
}

export function magicFromApi(seats: TeamSeatDto[]): Record<MagicRoleKey, MagicMember> | null {
  return seats.length === 5
    ? (Object.fromEntries(seats.map((s) => [s.role, {
        role: s.role as MagicRoleKey, title: s.title ?? "", name: s.name ?? "", studentId: s.memberId ?? "",
        photoUrl: null, photoKey: s.photoKey ?? undefined,
      }])) as Record<MagicRoleKey, MagicMember>)
    : null;
}

export function scopeFromApi(seats: TeamSeatDto[]): Record<ScopeRoleKey, ScopeMember> | null {
  return seats.length === 5
    ? (Object.fromEntries(seats.map((s) => [s.role, {
        role: s.role as ScopeRoleKey, title: s.title ?? "", name: s.name ?? "", facultyId: s.memberId ?? "",
        photoUrl: null, photoKey: s.photoKey ?? undefined,
      }])) as Record<ScopeRoleKey, ScopeMember>)
    : null;
}
