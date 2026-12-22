import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { StateStorage } from "zustand/middleware";
import { get, set, del } from 'idb-keyval';
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import {
  achievementFromApi, achievementToApi, activityFromApi, activityToApi, grantFromApi, grantToApi,
  meetingFromApi, meetingToApi, staffFromApi, staffToApi, studentFromApi, studentToApi,
  type AchievementDto, type ActivityDto, type GrantDto, type MeetingDto, type SocietyDto,
  type StaffMemberDto, type StudentMemberDto,
} from "./apiMappers";

const idbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return (await get(name)) || null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await set(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await del(name);
  },
};


// ── Types ──────────────────────────────────────────────────────────────────

export interface Activity {
  id: string;
  category: "Event" | "Workshop" | "Webinar" | "Symposium";
  title: string;
  description: string;
  venue: string;
  date: string;
  time: string;
  coordinator: string;
  status: "Upcoming" | "Completed" | "Cancelled";
  proofImgUrl?: string;
  proofFileName?: string;
}

export interface Meeting {
  id: string;
  meetingNo: string;
  description: string;
  venue: string;
  date: string;
  day: string;
  time: string;
  agenda: string;
}

export interface MOM {
  id: string;
  meetingNo: string;
  date: string;
  time: string;
  venueMode: string;
  host: string;
  agenda: string;
  attendees: string;
  followUp: string;
  topicOfDiscussion: string;
  actionItems: string;
  responsibility: string;
  proposedDate: string;
  completionStatus: string;
  proofImgUrl?: string;
  proofFileName?: string;
}

export interface Grant {
  id: string;
  type: "Received" | "Applied";
  name: string;
  appliedDate: string;
  receivedDate?: string;
  amountINR?: number;
  proof: string;
  proofName: string;
}

export interface StudentMember {
  id: string;
  sno: number;
  college: string;
  dept: string;
  memberNo: string;
  studentId: string;
  studentName: string;
  joinDate: string;
  paidDate: string;
  endDate: string;
  mobileNo: string;
}

export interface FacultyMember {
  id: string;
  sno: number;
  college: string;
  dept: string;
  memberNo: string;
  staffId: string;
  staffName: string;
  joinDate: string;
  paidDate: string;
  endDate: string;
  mobileNo: string;
}

export interface DevelopmentActivity {
  id: string;
  quarter: "1" | "2" | "3" | "4";
  durationFrom: string;
  durationTo: string;
  date: string;
  eventName: string;
  objective: string;
  description: string;
  outcome: string;
}

export interface Achievement {
  id: string;
  name: string;
  type: "Professional Achievement" | "Student Achievement";
  date: string;
  amountINR: number;
  proof: string;
}

export type MagicRoleKey = 'M' | 'A' | 'G' | 'I' | 'C';
export interface MagicMember {
  role: MagicRoleKey;
  title: string;
  name: string;
  studentId: string;
  photoUrl: string | null;
}

export type ScopeRoleKey = 'S' | 'C' | 'O' | 'P' | 'E';
export interface ScopeMember {
  role: ScopeRoleKey;
  title: string;
  name: string;
  facultyId: string;
  photoUrl: string | null;
}

export type RecordCategory = 'Student Data' | 'Staff Data' | 'SCOPE Members' | 'MAGIC Members';
export interface SocietyRecord {
  id: string;
  category: RecordCategory;
  academicYear: string;
  fileName: string;
  fileData: string;
  parsedData?: any[];
  uploadDate: string;
}

export interface EstablishmentData {
  societyName: string;
  establishmentYear: string;
  proof: string;
  proofName: string;
}

export type QuarterSubmissionStatus = "not_submitted" | "pending" | "approved" | "rejected";

export interface QuarterSubmission {
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  status: QuarterSubmissionStatus;
  fileUrl?: string;
  fileName?: string;
  fileSize?: string;
  uploadedAt?: string;
  reviewerId?: string;
  reviewerName?: string;
  reviewedAt?: string;
  comment?: string;
}

export interface SocietyData {
  vision: string;
  mission: string;
  swoc: {
    strengths: string;
    weaknesses: string;
    opportunities: string;
    challenges: string;
  };
  activities: Activity[];
  devActivities: DevelopmentActivity[];
  meetings: Meeting[];
  mom: MOM[];
  grants: Grant[];
  achievements: Achievement[];
  studentMembers: StudentMember[];
  facultyMembers: FacultyMember[];
  magic: Record<MagicRoleKey, MagicMember> | null;
  scope: Record<ScopeRoleKey, ScopeMember> | null;
  records: SocietyRecord[];
  establishment: EstablishmentData | null;
  quarterSubmissions?: Record<"Q1" | "Q2" | "Q3" | "Q4", QuarterSubmission>;
}

// ── Default empty data for a society ──────────────────────────────────────
const defaultSocietyData = (): SocietyData => ({
  vision: "",
  mission: "",
  swoc: { strengths: "", weaknesses: "", opportunities: "", challenges: "" },
  activities: [],
  devActivities: [],
  meetings: [],
  mom: [],
  grants: [],
  achievements: [],
  studentMembers: [],
  facultyMembers: [],
  magic: null,
  scope: null,
  records: [],
  establishment: null,
  quarterSubmissions: {
    Q1: { quarter: "Q1", status: "not_submitted" },
    Q2: { quarter: "Q2", status: "not_submitted" },
    Q3: { quarter: "Q3", status: "not_submitted" },
    Q4: { quarter: "Q4", status: "not_submitted" },
  },
});

// ── Store ──────────────────────────────────────────────────────────────────
interface FacultyDataState {
  data: Record<string, SocietyData>;

  getSocietyData: (societyId: string) => SocietyData;

  /** Loads this society's data from the API (server is the source of truth). */
  hydrate: (societyId: string) => Promise<void>;

  // V&M
  saveVisionMission: (societyId: string, vision: string, mission: string) => void;

  // SWOC
  saveSwoc: (societyId: string, swoc: SocietyData["swoc"]) => void;

  // Establishment
  saveEstablishment: (societyId: string, establishment: EstablishmentData) => void;

  // Activities
  addActivity: (societyId: string, activity: Omit<Activity, "id">) => void;
  updateActivity: (societyId: string, id: string, activity: Partial<Activity>) => void;
  deleteActivity: (societyId: string, id: string) => void;

  // Meetings
  addMeeting: (societyId: string, meeting: Omit<Meeting, "id">) => void;
  updateMeeting: (societyId: string, id: string, meeting: Partial<Meeting>) => void;
  deleteMeeting: (societyId: string, id: string) => void;


  // MOM
  addMOM: (societyId: string, mom: Omit<MOM, "id">) => void;
  updateMOM: (societyId: string, id: string, mom: Partial<MOM>) => void;
  deleteMOM: (societyId: string, id: string) => void;


  // Grants
  addGrant: (societyId: string, grant: Omit<Grant, "id" | "sno">) => void;
  updateGrant: (societyId: string, id: string, grant: Partial<Grant>) => void;
  deleteGrant: (societyId: string, id: string) => void;

  // Student Members
  addStudentMember: (societyId: string, member: Omit<StudentMember, "id" | "sno">) => void;
  addStudentMembers: (societyId: string, members: Omit<StudentMember, "id" | "sno">[]) => void;
  updateStudentMember: (societyId: string, id: string, member: Partial<StudentMember>) => void;
  deleteStudentMember: (societyId: string, id: string) => void;
  clearStudentMembers: (societyId: string) => void;

  // Faculty Members
  addFacultyMember: (societyId: string, member: Omit<FacultyMember, "id" | "sno">) => void;
  addFacultyMembers: (societyId: string, members: Omit<FacultyMember, "id" | "sno">[]) => void;
  updateFacultyMember: (societyId: string, id: string, member: Partial<FacultyMember>) => void;
  deleteFacultyMember: (societyId: string, id: string) => void;
  clearFacultyMembers: (societyId: string) => void;

  // MAGIC & SCOPE
  saveMagic: (societyId: string, magic: Record<MagicRoleKey, MagicMember> | null) => void;
  saveScope: (societyId: string, scope: Record<ScopeRoleKey, ScopeMember> | null) => void;

  // Records
  addSocietyRecord: (societyId: string, record: Omit<SocietyRecord, "id">) => void;
  deleteSocietyRecord: (societyId: string, id: string) => void;

  // Development Activities
  addDevActivity: (societyId: string, activity: Omit<DevelopmentActivity, "id">) => void;
  updateDevActivity: (societyId: string, id: string, activity: Partial<DevelopmentActivity>) => void;
  deleteDevActivity: (societyId: string, id: string) => void;

  // Achievements
  addAchievement: (societyId: string, achievement: Omit<Achievement, "id">) => void;
  updateAchievement: (societyId: string, id: string, achievement: Partial<Achievement>) => void;
  deleteAchievement: (societyId: string, id: string) => void;

  // Quarter Submissions
  submitQuarterReview: (
    societyId: string,
    quarter: "Q1" | "Q2" | "Q3" | "Q4",
    fileUrl: string,
    fileName: string,
    fileSize: string
  ) => void;

  evaluateQuarterReview: (
    societyId: string,
    quarter: "Q1" | "Q2" | "Q3" | "Q4",
    status: "approved" | "rejected",
    comment: string,
    reviewerName: string
  ) => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);

// ── API write-through helpers ───────────────────────────────────────────────
// The UI updates instantly (optimistic); the change is then sent to the API.
// New rows get a temporary id until the server returns the real one. If a call
// fails we show a toast and re-load from the server so the UI never drifts.

type ListKey = "activities" | "meetings" | "grants" | "achievements" | "studentMembers" | "facultyMembers";
type Item = { id: string };
const isServerId = (id: string) => /^\d+$/.test(id);
const errMsg = (e: unknown) =>
  e instanceof ApiError ? e.message : e instanceof TypeError ? "Cannot reach the server" : "Something went wrong";

type StoreSet = (fn: (state: FacultyDataState) => Partial<FacultyDataState>) => void;
type StoreGet = () => FacultyDataState;

function listHelpers(set: StoreSet, get: StoreGet) {
  const patchList = (societyId: string, key: ListKey, fn: (list: Item[]) => Item[]) =>
    set((state) => {
      const existing = state.data[societyId] ?? defaultSocietyData();
      const next = { ...existing, [key]: fn(existing[key] as unknown as Item[]) } as SocietyData;
      return { data: { ...state.data, [societyId]: next } };
    });

  const recover = (societyId: string, e: unknown) => {
    toast.error(errMsg(e));
    void get().hydrate(societyId).catch(() => undefined);
  };

  function create<Dto>(
    societyId: string, key: ListKey, path: string,
    local: Item, payload: unknown, fromApi: (d: Dto) => Item,
  ) {
    const tempId = `tmp-${uid()}`;
    patchList(societyId, key, (l) => [...l, { ...local, id: tempId }]);
    api.post<Dto>(path, payload)
      .then((dto) => {
        const saved = fromApi(dto);
        patchList(societyId, key, (l) => l.map((i) => (i.id === tempId ? { ...i, ...saved } : i)));
      })
      .catch((e) => {
        patchList(societyId, key, (l) => l.filter((i) => i.id !== tempId));
        toast.error(errMsg(e));
      });
  }

  function update(
    societyId: string, key: ListKey, path: string, id: string,
    patch: object, toApi: (item: never) => unknown,
  ) {
    patchList(societyId, key, (l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    if (!isServerId(id)) return;
    const merged = (get().data[societyId]?.[key] as unknown as Item[]).find((i) => i.id === id);
    if (!merged) return;
    api.put(`${path}/${id}`, toApi(merged as never)).catch((e) => recover(societyId, e));
  }

  function remove(societyId: string, key: ListKey, path: string, id: string, after?: (l: Item[]) => Item[]) {
    patchList(societyId, key, (l) => {
      const rest = l.filter((i) => i.id !== id);
      return after ? after(rest) : rest;
    });
    if (isServerId(id)) api.delete(`${path}/${id}`).catch((e) => recover(societyId, e));
  }

  /** Adds many rows at once: shown immediately, then swapped for the server's rows. */
  function bulkCreate<Dto>(
    societyId: string, key: ListKey, path: string,
    locals: Item[], payload: unknown[], fromApi: (d: Dto, sno: number) => Item,
  ) {
    const tempIds = new Set(locals.map((l) => l.id));
    patchList(societyId, key, (l) => [...l, ...locals]);
    api.post<Dto[]>(`${path}/bulk`, payload)
      .then((saved) => {
        patchList(societyId, key, (l) => {
          const kept = l.filter((i) => !tempIds.has(i.id));
          return [...kept, ...saved.map((d, i) => fromApi(d, kept.length + i + 1))];
        });
      })
      .catch((e) => {
        patchList(societyId, key, (l) => l.filter((i) => !tempIds.has(i.id)));
        toast.error(errMsg(e));
      });
  }

  function clear(societyId: string, key: ListKey, path: string) {
    patchList(societyId, key, () => []);
    api.delete(path).catch((e) => recover(societyId, e));
  }

  return { create, update, remove, bulkCreate, clear };
}

/** Sends the society's profile fields (vision, mission, SWOC, year) to the API. */
function pushProfile(get: StoreGet, societyId: string) {
  const d = get().data[societyId];
  if (!d) return;
  api.put("/api/faculty/society", {
    vision: d.vision,
    mission: d.mission,
    swocStrengths: d.swoc.strengths,
    swocWeaknesses: d.swoc.weaknesses,
    swocOpportunities: d.swoc.opportunities,
    swocChallenges: d.swoc.challenges,
    establishmentYear: d.establishment?.establishmentYear ?? null,
  }).catch((e) => {
    toast.error(errMsg(e));
    void get().hydrate(societyId).catch(() => undefined);
  });
}

export const useFacultyDataStore = create<FacultyDataState>()(
  // ── PERSIST MIDDLEWARE ────────────────────────────────────────────────────
  // Wrapping the store with `persist` saves the entire `data` object to
  // localStorage under the key "faculty-data-store".
  // On page refresh, Zustand rehydrates the state automatically — so all
  // saved Vision & Mission, SWOC, Members, Activities etc. are restored.
  persist(
    (set, get) => {
      const { create, update, remove, bulkCreate, clear } = listHelpers(set as StoreSet, get);
      const renumber = (l: Item[]) => l.map((g, i) => ({ ...g, sno: i + 1 }));
      return {
      data: {},

      getSocietyData: (societyId) => {
        // Merge stored data with defaults so any new fields added in future
        // schema changes are always present even for old persisted records.
        const stored = get().data[societyId];
        if (!stored) return defaultSocietyData();
        return { ...defaultSocietyData(), ...stored };
      },










      hydrate: async (societyId) => {
        const [soc, acts, meets, grants, achs, students, staff] = await Promise.all([
          api.get<SocietyDto>("/api/faculty/society"),
          api.get<ActivityDto[]>("/api/faculty/activities"),
          api.get<MeetingDto[]>("/api/faculty/meetings"),
          api.get<GrantDto[]>("/api/faculty/grants"),
          api.get<AchievementDto[]>("/api/faculty/achievements"),
          api.get<StudentMemberDto[]>("/api/faculty/student-members"),
          api.get<StaffMemberDto[]>("/api/faculty/staff-members"),
        ]);
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          // Keep browser-only fields (proof images, row numbers) of rows that still exist.
          const merge = <T extends Item>(server: T[], local: T[]): T[] =>
            server.map((s) => ({ ...local.find((l) => l.id === s.id), ...s }));
          const year = soc.establishmentYear ?? "";
          return {
            data: {
              ...state.data,
              [societyId]: {
                ...existing,
                vision: soc.vision ?? "",
                mission: soc.mission ?? "",
                swoc: {
                  strengths: soc.swocStrengths ?? "",
                  weaknesses: soc.swocWeaknesses ?? "",
                  opportunities: soc.swocOpportunities ?? "",
                  challenges: soc.swocChallenges ?? "",
                },
                establishment: existing.establishment
                  ? { ...existing.establishment, establishmentYear: year || existing.establishment.establishmentYear }
                  : year ? { societyName: "", establishmentYear: year, proof: "", proofName: "" } : null,
                activities: merge(acts.map(activityFromApi), existing.activities),
                meetings: merge(meets.map(meetingFromApi), existing.meetings),
                grants: merge(grants.map(grantFromApi) as Grant[], existing.grants).map((g, i) => ({ ...g, sno: i + 1 })),
                achievements: merge(achs.map(achievementFromApi) as Achievement[], existing.achievements),
                studentMembers: students.map((d, i) => studentFromApi(d, i + 1)),
                facultyMembers: staff.map((d, i) => staffFromApi(d, i + 1)),
              },
            },
          };
        });
      },

      saveVisionMission: (societyId, vision, mission) => {
        set((state) => ({
          data: { ...state.data, [societyId]: { ...(state.data[societyId] ?? defaultSocietyData()), vision, mission } },
        }));
        pushProfile(get, societyId);
      },

      saveSwoc: (societyId, swoc) => {
        set((state) => ({
          data: { ...state.data, [societyId]: { ...(state.data[societyId] ?? defaultSocietyData()), swoc } },
        }));
        pushProfile(get, societyId);
      },

      saveEstablishment: (societyId, establishment) => {
        set((state) => ({
          data: { ...state.data, [societyId]: { ...(state.data[societyId] ?? defaultSocietyData()), establishment } },
        }));
        pushProfile(get, societyId);
      },

      addActivity: (societyId, a) =>
        create<ActivityDto>(societyId, "activities", "/api/faculty/activities", { ...a, id: "" }, activityToApi(a), activityFromApi),
      updateActivity: (societyId, id, a) =>
        update(societyId, "activities", "/api/faculty/activities", id, a, activityToApi as (i: never) => unknown),
      deleteActivity: (societyId, id) => remove(societyId, "activities", "/api/faculty/activities", id),

      addMeeting: (societyId, m) =>
        create<MeetingDto>(societyId, "meetings", "/api/faculty/meetings", { ...m, id: "" }, meetingToApi(m), meetingFromApi),
      updateMeeting: (societyId, id, m) =>
        update(societyId, "meetings", "/api/faculty/meetings", id, m, meetingToApi as (i: never) => unknown),
      deleteMeeting: (societyId, id) => remove(societyId, "meetings", "/api/faculty/meetings", id),

      addGrant: (societyId, g) => {
        const sno = (get().data[societyId]?.grants.length ?? 0) + 1;
        create<GrantDto>(societyId, "grants", "/api/faculty/grants", { ...g, sno } as unknown as Item, grantToApi(g),
          (d) => grantFromApi(d) as unknown as Item);
      },
      updateGrant: (societyId, id, g) =>
        update(societyId, "grants", "/api/faculty/grants", id, g, grantToApi as (i: never) => unknown),
      deleteGrant: (societyId, id) => remove(societyId, "grants", "/api/faculty/grants", id, renumber),

      addAchievement: (societyId, a) =>
        create<AchievementDto>(societyId, "achievements", "/api/faculty/achievements", { ...a, id: "" }, achievementToApi(a),
          (d) => achievementFromApi(d) as unknown as Item),
      updateAchievement: (societyId, id, a) =>
        update(societyId, "achievements", "/api/faculty/achievements", id, a, achievementToApi as (i: never) => unknown),
      deleteAchievement: (societyId, id) => remove(societyId, "achievements", "/api/faculty/achievements", id),

      addMOM: (societyId, mom) =>
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          return {
            data: {
              ...state.data,
              [societyId]: { ...existing, mom: [...existing.mom, { ...mom, id: uid() }] },
            },
          };
        }),

      updateMOM: (societyId, id, mom) =>
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          return {
            data: {
              ...state.data,
              [societyId]: {
                ...existing,
                mom: existing.mom.map((m) => (m.id === id ? { ...m, ...mom } : m)),
              },
            },
          };
        }),

      deleteMOM: (societyId, id) =>
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          return {
            data: {
              ...state.data,
              [societyId]: { ...existing, mom: existing.mom.filter((m) => m.id !== id) },
            },
          };
        }),




      addStudentMember: (societyId, member) => {
        const sno = get().getSocietyData(societyId).studentMembers.length + 1;
        create(societyId, "studentMembers", "/api/faculty/student-members",
          { ...member, id: "", sno } as StudentMember, studentToApi(member), (d: StudentMemberDto) => studentFromApi(d, sno));
      },

      addStudentMembers: (societyId, members) => {
        let sno = get().getSocietyData(societyId).studentMembers.length;
        const locals = members.map((m) => ({ ...m, id: `tmp-${uid()}`, sno: ++sno }));
        bulkCreate(societyId, "studentMembers", "/api/faculty/student-members",
          locals as StudentMember[], members.map(studentToApi), studentFromApi);
      },

      updateStudentMember: (societyId, id, member) =>
        update(societyId, "studentMembers", "/api/faculty/student-members", id, member, studentToApi as (i: never) => unknown),

      deleteStudentMember: (societyId, id) =>
        remove(societyId, "studentMembers", "/api/faculty/student-members", id, renumber),

      clearStudentMembers: (societyId) => clear(societyId, "studentMembers", "/api/faculty/student-members"),

      addFacultyMember: (societyId, member) => {
        const sno = get().getSocietyData(societyId).facultyMembers.length + 1;
        create(societyId, "facultyMembers", "/api/faculty/staff-members",
          { ...member, id: "", sno } as FacultyMember, staffToApi(member), (d: StaffMemberDto) => staffFromApi(d, sno));
      },

      addFacultyMembers: (societyId, members) => {
        let sno = get().getSocietyData(societyId).facultyMembers.length;
        const locals = members.map((m) => ({ ...m, id: `tmp-${uid()}`, sno: ++sno }));
        bulkCreate(societyId, "facultyMembers", "/api/faculty/staff-members",
          locals as FacultyMember[], members.map(staffToApi), staffFromApi);
      },

      updateFacultyMember: (societyId, id, member) =>
        update(societyId, "facultyMembers", "/api/faculty/staff-members", id, member, staffToApi as (i: never) => unknown),

      deleteFacultyMember: (societyId, id) =>
        remove(societyId, "facultyMembers", "/api/faculty/staff-members", id, renumber),

      clearFacultyMembers: (societyId) => clear(societyId, "facultyMembers", "/api/faculty/staff-members"),

      addDevActivity: (societyId, activity) =>
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          return {
            data: {
              ...state.data,
              [societyId]: { ...existing, devActivities: [...existing.devActivities, { ...activity, id: uid() }] },
            },
          };
        }),

      updateDevActivity: (societyId, id, activity) =>
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          return {
            data: {
              ...state.data,
              [societyId]: {
                ...existing,
                devActivities: existing.devActivities.map((a) => (a.id === id ? { ...a, ...activity } : a)),
              },
            },
          };
        }),

      deleteDevActivity: (societyId, id) =>
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          return {
            data: {
              ...state.data,
              [societyId]: { ...existing, devActivities: existing.devActivities.filter((a) => a.id !== id) },
            },
          };
        }),




      saveMagic: (societyId, magic) =>
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          return {
            data: { ...state.data, [societyId]: { ...existing, magic } },
          };
        }),

      saveScope: (societyId, scope) =>
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          return {
            data: { ...state.data, [societyId]: { ...existing, scope } },
          };
        }),

      addSocietyRecord: (societyId, record) =>
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          return {
            data: {
              ...state.data,
              [societyId]: { ...existing, records: [...existing.records, { ...record, id: uid() }] },
            },
          };
        }),

      deleteSocietyRecord: (societyId, id) =>
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          return {
            data: {
              ...state.data,
              [societyId]: { ...existing, records: existing.records.filter((r) => r.id !== id) },
            },
          };
        }),

      submitQuarterReview: (societyId, quarter, fileUrl, fileName, fileSize) =>
        set((state) => {
          const society = state.data[societyId];
          if (!society) return state;

          const submissions = society.quarterSubmissions || defaultSocietyData().quarterSubmissions!;

          return {
            data: {
              ...state.data,
              [societyId]: {
                ...society,
                quarterSubmissions: {
                  ...submissions,
                  [quarter]: {
                    ...submissions[quarter],
                    status: "pending",
                    fileUrl,
                    fileName,
                    fileSize,
                    uploadedAt: new Date().toISOString(),
                    comment: undefined,
                  },
                },
              },
            },
          };
        }),

      evaluateQuarterReview: (societyId, quarter, status, comment, reviewerName) =>
        set((state) => {
          const society = state.data[societyId];
          if (!society) return state;

          const submissions = society.quarterSubmissions || defaultSocietyData().quarterSubmissions!;
          
          return {
            data: {
              ...state.data,
              [societyId]: {
                ...society,
                quarterSubmissions: {
                  ...submissions,
                  [quarter]: {
                    ...submissions[quarter],
                    status,
                    comment,
                    reviewerName,
                    reviewedAt: new Date().toISOString(),
                  },
                },
              },
            },
          };
        }),
      };
    },
    {
      name: "faculty-data-store-v3",           // idb key (rolled to v3 to wipe old data)
      storage: createJSONStorage(() => idbStorage),
      // Only persist the `data` slice — functions are recreated by Zustand
      partialize: (state) => ({ data: state.data }),
    }
  )
);
