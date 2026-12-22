import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { StateStorage } from "zustand/middleware";
import { get, set, del } from 'idb-keyval';
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { downloadAsDataUrl, isDataUrl, rememberFile, resolveFileKey } from "@/lib/files";
import {
  achievementFromApi, achievementToApiAsync, activityFromApi, activityToApiAsync, devActivityFromApi,
  devActivityToApi, grantFromApi, grantToApiAsync, magicFromApi, meetingFromApi, meetingToApi, momFromApi,
  momToApiAsync, recordFromApi, recordToApiAsync, scopeFromApi, staffFromApi, staffToApi, studentFromApi,
  studentToApi, teamToApiAsync,
  type AchievementDto, type ActivityDto, type DevActivityDto, type GrantDto, type MeetingDto, type MomDto,
  type RecordDto, type SocietyDto, type StaffMemberDto, type StudentMemberDto, type TeamSeatDto,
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
  /** Handle of the proof on the server (the bytes are cached in proofImgUrl). */
  proofFileKey?: string;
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
  proofFileKey?: string;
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
  proofFileKey?: string;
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
  proofFileKey?: string;
}

export type MagicRoleKey = 'M' | 'A' | 'G' | 'I' | 'C';
export interface MagicMember {
  role: MagicRoleKey;
  title: string;
  name: string;
  studentId: string;
  photoUrl: string | null;
  photoKey?: string;
}

export type ScopeRoleKey = 'S' | 'C' | 'O' | 'P' | 'E';
export interface ScopeMember {
  role: ScopeRoleKey;
  title: string;
  name: string;
  facultyId: string;
  photoUrl: string | null;
  photoKey?: string;
}

export type RecordCategory = 'Student Data' | 'Staff Data' | 'SCOPE Members' | 'MAGIC Members';
export interface SocietyRecord {
  id: string;
  category: RecordCategory;
  academicYear: string;
  fileName: string;
  fileData: string;
  fileKey?: string;
  parsedData?: string[][];
  uploadDate: string;
}

export interface EstablishmentData {
  societyName: string;
  establishmentYear: string;
  proof: string;
  proofName: string;
  proofKey?: string;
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
}

const uid = () => Math.random().toString(36).slice(2, 10);

// ── API write-through helpers ───────────────────────────────────────────────
// The UI updates instantly (optimistic); the change is then sent to the API.
// New rows get a temporary id until the server returns the real one. If a call
// fails we show a toast and re-load from the server so the UI never drifts.

type ListKey =
  | "activities" | "meetings" | "grants" | "achievements" | "studentMembers" | "facultyMembers"
  | "mom" | "devActivities" | "records";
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
    local: Item, payload: unknown | Promise<unknown>, fromApi: (d: Dto) => Item,
  ) {
    const tempId = `tmp-${uid()}`;
    patchList(societyId, key, (l) => [...l, { ...local, id: tempId }]);
    Promise.resolve(payload)
      .then((body) => api.post<Dto>(path, body))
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
    patch: object, toApi: (item: never) => unknown | Promise<unknown>,
  ) {
    patchList(societyId, key, (l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    if (!isServerId(id)) return;
    const merged = (get().data[societyId]?.[key] as unknown as Item[]).find((i) => i.id === id);
    if (!merged) return;
    Promise.resolve(toApi(merged as never))
      .then((body) => api.put(`${path}/${id}`, body))
      .catch((e) => recover(societyId, e));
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

  /** Sets fields on one row without touching the server (used when a proof download finishes). */
  const patchItem = (societyId: string, key: ListKey, id: string, patch: object) =>
    patchList(societyId, key, (l) => l.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  return { create, update, remove, bulkCreate, clear, patchItem };
}

/** Sends the society's profile fields (vision, mission, SWOC, year, establishment proof) to the API. */
function pushProfile(get: StoreGet, societyId: string) {
  const d = get().data[societyId];
  if (!d) return;
  const est = d.establishment;
  resolveFileKey(est?.proof, est?.proofName, est?.proofKey)
    .then((proofKey) =>
      api.put("/api/faculty/society", {
        vision: d.vision,
        mission: d.mission,
        swocStrengths: d.swoc.strengths,
        swocWeaknesses: d.swoc.weaknesses,
        swocOpportunities: d.swoc.opportunities,
        swocChallenges: d.swoc.challenges,
        establishmentYear: est?.establishmentYear ?? null,
        establishmentProofKey: proofKey,
        establishmentProofName: proofKey ? est?.proofName || "proof" : null,
      }),
    )
    .catch((e) => {
      toast.error(errMsg(e));
      void get().hydrate(societyId).catch(() => undefined);
    });
}

/** Saves a whole team (or clears it when {@code team} is null). */
function pushTeam(get: StoreGet, societyId: string, name: "MAGIC" | "SCOPE", team: Record<string, MagicMember | ScopeMember> | null) {
  const request = team ? teamToApiAsync(team).then((seats) => api.put(`/api/faculty/teams/${name}`, seats)) : api.delete(`/api/faculty/teams/${name}`);
  Promise.resolve(request).catch((e) => {
    toast.error(errMsg(e));
    void get().hydrate(societyId).catch(() => undefined);
  });
}

/** Keeps photos already held locally for seats whose server photo has not changed. */
function withLocalPhotos<T extends { photoUrl: string | null; photoKey?: string }>(
  server: Record<string, T> | null,
  local: Record<string, T> | null,
): Record<string, T> | null {
  if (!server) return null;
  return Object.fromEntries(
    Object.entries(server).map(([role, seat]) => {
      const had = local?.[role];
      return [role, had?.photoUrl && had.photoKey === seat.photoKey ? { ...seat, photoUrl: had.photoUrl } : seat];
    }),
  );
}

/**
 * After a load, fetches the proof files that are on the server but not in this browser
 * (a new device, or a file uploaded elsewhere) so previews and PDF export keep working offline of the API.
 */
async function downloadMissingFiles(
  get: StoreGet,
  set: StoreSet,
  societyId: string,
  patchItem: (societyId: string, key: ListKey, id: string, patch: object) => void,
) {
  const d = get().data[societyId];
  if (!d) return;
  const jobs: Promise<unknown>[] = [];
  const want = (key: string | undefined, have: string | null | undefined, apply: (dataUrl: string) => void) => {
    if (!key) return;
    if (isDataUrl(have)) {
      rememberFile(key, have); // already cached: never upload or download it again
      return;
    }
    jobs.push(downloadAsDataUrl(key).then(apply).catch(() => undefined));
  };

  d.activities.forEach((a) => want(a.proofFileKey, a.proofImgUrl, (u) => patchItem(societyId, "activities", a.id, { proofImgUrl: u })));
  d.mom.forEach((m) => want(m.proofFileKey, m.proofImgUrl, (u) => patchItem(societyId, "mom", m.id, { proofImgUrl: u })));
  d.grants.forEach((g) => want(g.proofFileKey, g.proof, (u) => patchItem(societyId, "grants", g.id, { proof: u })));
  d.achievements.forEach((a) => want(a.proofFileKey, a.proof, (u) => patchItem(societyId, "achievements", a.id, { proof: u })));
  d.records.forEach((r) => want(r.fileKey, r.fileData, (u) => patchItem(societyId, "records", r.id, { fileData: u })));
  want(d.establishment?.proofKey, d.establishment?.proof, (u) =>
    set((state) => {
      const cur = state.data[societyId];
      return cur?.establishment
        ? { data: { ...state.data, [societyId]: { ...cur, establishment: { ...cur.establishment, proof: u } } } }
        : {};
    }));
  (["magic", "scope"] as const).forEach((team) => {
    Object.values(d[team] ?? {}).forEach((seat) =>
      want(seat.photoKey, seat.photoUrl, (u) =>
        set((state) => {
          const cur = state.data[societyId];
          const seats = cur?.[team] as Record<string, typeof seat> | null | undefined;
          return cur && seats?.[seat.role]
            ? { data: { ...state.data, [societyId]: { ...cur, [team]: { ...seats, [seat.role]: { ...seats[seat.role], photoUrl: u } } } } }
            : {};
        })));
  });
  await Promise.all(jobs);
}

export const useFacultyDataStore = create<FacultyDataState>()(
  // ── PERSIST MIDDLEWARE ────────────────────────────────────────────────────
  // Wrapping the store with `persist` saves the entire `data` object to
  // localStorage under the key "faculty-data-store".
  // On page refresh, Zustand rehydrates the state automatically — so all
  // saved Vision & Mission, SWOC, Members, Activities etc. are restored.
  persist(
    (set, get) => {
      const { create, update, remove, bulkCreate, clear, patchItem } = listHelpers(set as StoreSet, get);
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
        const [soc, acts, meets, grants, achs, students, staff, moms, devs, records, magicSeats, scopeSeats] =
          await Promise.all([
          api.get<SocietyDto>("/api/faculty/society"),
          api.get<ActivityDto[]>("/api/faculty/activities"),
          api.get<MeetingDto[]>("/api/faculty/meetings"),
          api.get<GrantDto[]>("/api/faculty/grants"),
          api.get<AchievementDto[]>("/api/faculty/achievements"),
          api.get<StudentMemberDto[]>("/api/faculty/student-members"),
          api.get<StaffMemberDto[]>("/api/faculty/staff-members"),
          api.get<MomDto[]>("/api/faculty/mom"),
          api.get<DevActivityDto[]>("/api/faculty/development-activities"),
          api.get<RecordDto[]>("/api/faculty/records"),
          api.get<TeamSeatDto[]>("/api/faculty/teams/MAGIC"),
          api.get<TeamSeatDto[]>("/api/faculty/teams/SCOPE"),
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
                establishment: year || soc.establishmentProofKey
                  ? {
                      societyName: existing.establishment?.societyName ?? soc.name ?? "",
                      establishmentYear: year || existing.establishment?.establishmentYear || "",
                      proof: existing.establishment?.proofKey === soc.establishmentProofKey ? existing.establishment?.proof ?? "" : "",
                      proofName: soc.establishmentProofName ?? "",
                      proofKey: soc.establishmentProofKey ?? undefined,
                    }
                  : null,
                activities: merge(acts.map(activityFromApi), existing.activities),
                meetings: merge(meets.map(meetingFromApi), existing.meetings),
                grants: merge(grants.map(grantFromApi) as Grant[], existing.grants).map((g, i) => ({ ...g, sno: i + 1 })),
                achievements: merge(achs.map(achievementFromApi) as Achievement[], existing.achievements),
                mom: merge(moms.map(momFromApi), existing.mom),
                devActivities: devs.map(devActivityFromApi),
                records: merge(records.map(recordFromApi) as SocietyRecord[], existing.records),
                magic: withLocalPhotos(magicFromApi(magicSeats), existing.magic),
                scope: withLocalPhotos(scopeFromApi(scopeSeats), existing.scope),
                studentMembers: students.map((d, i) => studentFromApi(d, i + 1)),
                facultyMembers: staff.map((d, i) => staffFromApi(d, i + 1)),
              },
            },
          };
        });
        void downloadMissingFiles(get, set as StoreSet, societyId, patchItem);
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
        set((state) => {
          const existing = state.data[societyId] ?? defaultSocietyData();
          const proofKey = establishment.proofKey ?? existing.establishment?.proofKey;
          return { data: { ...state.data, [societyId]: { ...existing, establishment: { ...establishment, proofKey } } } };
        });
        pushProfile(get, societyId);
      },

      addActivity: (societyId, a) =>
        create<ActivityDto>(societyId, "activities", "/api/faculty/activities", { ...a, id: "" }, activityToApiAsync(a), activityFromApi),
      updateActivity: (societyId, id, a) =>
        update(societyId, "activities", "/api/faculty/activities", id, a, activityToApiAsync as (i: never) => unknown),
      deleteActivity: (societyId, id) => remove(societyId, "activities", "/api/faculty/activities", id),

      addMeeting: (societyId, m) =>
        create<MeetingDto>(societyId, "meetings", "/api/faculty/meetings", { ...m, id: "" }, meetingToApi(m), meetingFromApi),
      updateMeeting: (societyId, id, m) =>
        update(societyId, "meetings", "/api/faculty/meetings", id, m, meetingToApi as (i: never) => unknown),
      deleteMeeting: (societyId, id) => remove(societyId, "meetings", "/api/faculty/meetings", id),

      addGrant: (societyId, g) => {
        const sno = (get().data[societyId]?.grants.length ?? 0) + 1;
        create<GrantDto>(societyId, "grants", "/api/faculty/grants", { ...g, sno } as unknown as Item, grantToApiAsync(g),
          (d) => grantFromApi(d) as unknown as Item);
      },
      updateGrant: (societyId, id, g) =>
        update(societyId, "grants", "/api/faculty/grants", id, g, grantToApiAsync as (i: never) => unknown),
      deleteGrant: (societyId, id) => remove(societyId, "grants", "/api/faculty/grants", id, renumber),

      addAchievement: (societyId, a) =>
        create<AchievementDto>(societyId, "achievements", "/api/faculty/achievements", { ...a, id: "" }, achievementToApiAsync(a),
          (d) => achievementFromApi(d) as unknown as Item),
      updateAchievement: (societyId, id, a) =>
        update(societyId, "achievements", "/api/faculty/achievements", id, a, achievementToApiAsync as (i: never) => unknown),
      deleteAchievement: (societyId, id) => remove(societyId, "achievements", "/api/faculty/achievements", id),

      addMOM: (societyId, mom) =>
        create<MomDto>(societyId, "mom", "/api/faculty/mom", { ...mom, id: "" }, momToApiAsync(mom), momFromApi),
      updateMOM: (societyId, id, mom) =>
        update(societyId, "mom", "/api/faculty/mom", id, mom, momToApiAsync as (i: never) => unknown),
      deleteMOM: (societyId, id) => remove(societyId, "mom", "/api/faculty/mom", id),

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
        create<DevActivityDto>(societyId, "devActivities", "/api/faculty/development-activities", { ...activity, id: "" },
          devActivityToApi(activity), devActivityFromApi),
      updateDevActivity: (societyId, id, activity) =>
        update(societyId, "devActivities", "/api/faculty/development-activities", id, activity,
          devActivityToApi as (i: never) => unknown),
      deleteDevActivity: (societyId, id) => remove(societyId, "devActivities", "/api/faculty/development-activities", id),

      saveMagic: (societyId, magic) => {
        set((state) => ({ data: { ...state.data, [societyId]: { ...(state.data[societyId] ?? defaultSocietyData()), magic } } }));
        pushTeam(get, societyId, "MAGIC", magic);
      },

      saveScope: (societyId, scope) => {
        set((state) => ({ data: { ...state.data, [societyId]: { ...(state.data[societyId] ?? defaultSocietyData()), scope } } }));
        pushTeam(get, societyId, "SCOPE", scope);
      },

      addSocietyRecord: (societyId, record) =>
        create<RecordDto>(societyId, "records", "/api/faculty/records", { ...record, id: "" }, recordToApiAsync(record),
          (d) => recordFromApi(d) as unknown as Item),

      deleteSocietyRecord: (societyId, id) => remove(societyId, "records", "/api/faculty/records", id),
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
