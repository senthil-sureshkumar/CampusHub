import { useState, useRef, useCallback } from "react";
import { Upload, Save, X, Loader2, BookUser, GraduationCap, AlertCircle, CheckCircle2, Trash2, Edit2, Check, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { normalizeDate } from "../../utils/dateNormalizer";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useAuthStore } from "@/store/authStore";
import { mockSocieties } from "@/mock/societies";
import { useFacultyDataStore, type StudentMember, type FacultyMember as StaffMember } from "@/store/facultyDataStore";

// ── Removed local types to use global store types ──────────────────────────

type UploadState = "idle" | "uploading" | "extracted" | "error";

// ── Install required libraries in project ─────────────────────────────────
// npm install xlsx pdfjs-dist mammoth papaparse
// These handle: xlsx/csv → SheetJS, pdf → pdfjs-dist, doc/docx → mammoth

// ── Raw text extraction per file type ─────────────────────────────────────
async function extractRawText(file: File, mode: "student" | "faculty"): Promise<string[][]> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";

  if (ext === "xlsx" || ext === "xls") {
    const XLSX = await import("xlsx");
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array", cellDates: true, cellText: true });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows: string[][] = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: "",
      raw: false,
      dateNF: "DD-MM-YYYY",
    }) as string[][];
    return rows;
  }

  if (ext === "csv") {
    const Papa = (await import("papaparse")).default;
    const text = await file.text();
    const result = Papa.parse<string[]>(text, {
      header: false,
      skipEmptyLines: true,
      dynamicTyping: false,
    });
    return result.data as string[][];
  }

  if (ext === "pdf") {
    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const allRows: string[][] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();

      const yMap = new Map<number, string[]>();
      for (const item of content.items as { str: string; transform: number[] }[]) {
        const y = Math.round(item.transform[5]); // Y coordinate
        const rounded = Math.round(y / 5) * 5;   // group within 5px bands
        if (!yMap.has(rounded)) yMap.set(rounded, []);
        if (item.str.trim()) yMap.get(rounded)!.push(item.str.trim());
      }

      const sortedYs = Array.from(yMap.keys()).sort((a, b) => b - a);
      for (const y of sortedYs) {
        const cells = yMap.get(y)!;
        if (cells.length > 0) allRows.push(cells);
      }
    }
    return allRows;
  }

  if (ext === "doc" || ext === "docx") {
    const { parseMemberFile } = await import("../../utils/memberFileParser");
    const result = await parseMemberFile(file, mode);
    if (!result.valid) throw new Error(result.error);

    // Convert Record<string, string>[] back to string[][] to match the expected format
    const headers = result.detectedColumns;
    const stringRows = [headers];
    for (const r of result.rows) {
        stringRows.push(headers.map(h => r[h] || ""));
    }
    return stringRows;
  }

  throw new Error(`Unsupported file type: .${ext}`);
}

// ── Map extracted rows → typed records ────────────────────────────────────
// Strategy: detect header row, then map columns by name similarity
function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const STUDENT_COL_MAP: Record<string, keyof Omit<StudentMember, "id">> = {
  studentname: "studentName", name: "studentName",
  studentid: "studentId", id: "studentId", rollno: "studentId", rollnumber: "studentId",
  memberno: "memberNo", membershipno: "memberNo", ieeememberno: "memberNo",
  mobileno: "mobileNo", mobile: "mobileNo", phone: "mobileNo", contact: "mobileNo",
  college: "college", institution: "college", school: "college",
  department: "dept", dept: "dept", branch: "dept",
  joindate: "joinDate", dateofjoining: "joinDate", joined: "joinDate",
  paiddate: "paidDate", paymentdate: "paidDate", datepaid: "paidDate",
  enddate: "endDate", expirydate: "endDate", expiry: "endDate", validupto: "endDate",
};

const STAFF_COL_MAP: Record<string, keyof Omit<StaffMember, "id">> = {
  staffname: "staffName", facultyname: "staffName", name: "staffName",
  staffid: "staffId", facultyid: "staffId", employeeid: "staffId", id: "staffId",
  memberno: "memberNo", membershipno: "memberNo", ieeememberno: "memberNo",
  mobileno: "mobileNo", mobile: "mobileNo", phone: "mobileNo", contact: "mobileNo",
  college: "college", institution: "college", school: "college",
  department: "dept", dept: "dept", branch: "dept",
  joindate: "joinDate", dateofjoining: "joinDate",
  paiddate: "paidDate", paymentdate: "paidDate",
  enddate: "endDate", expirydate: "endDate", expiry: "endDate",
};

function rowsToStudents(rows: string[][]): StudentMember[] {
  if (rows.length < 2) return [];

  // Discriminator check: Reject if Staff headers are found
  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const row = rows[i];
    const hasStaffKey = row.some(c => {
      const norm = normalizeHeader(c);
      return norm === "staffid" || norm === "staffname" || norm === "facultyid" || norm === "facultyname" || norm === "employeeid";
    });
    if (hasStaffKey) {
      throw new Error("The upload file does not contain the Student Data");
    }
  }

  // Find header row — first row with recognizable column names
  let headerRowIdx = 0;
  let colIndexMap: Partial<Record<keyof Omit<StudentMember, "id">, number>> = {};

  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const row = rows[i];
    const map: Partial<Record<keyof Omit<StudentMember, "id">, number>> = {};
    for (let j = 0; j < row.length; j++) {
      const key = normalizeHeader(row[j]);
      const mapped = STUDENT_COL_MAP[key];
      if (mapped) map[mapped] = j;
    }
    if (Object.keys(map).length >= 3) {
      headerRowIdx = i;
      colIndexMap = map;
      break;
    }
  }

  // If header not found by name, assume positional order:
  // studentName, studentId, memberNo, mobileNo, college, dept, joinDate, paidDate, endDate
  if (Object.keys(colIndexMap).length < 3) {
    colIndexMap = {
      studentName: 0, studentId: 1, memberNo: 2, mobileNo: 3,
      college: 4, dept: 5, joinDate: 6, paidDate: 7, endDate: 8,
    };
    headerRowIdx = 0;
  }

  const dataRows = rows.slice(headerRowIdx + 1).filter((r) => r.some((c) => c.trim()));

  return dataRows.map((row, i) => ({
    id: `s-${Date.now()}-${i}`,
    sno: i + 1,
    studentName:  row[colIndexMap.studentName  ?? 0] ?? "",
    studentId:    row[colIndexMap.studentId    ?? 1] ?? "",
    memberNo:     row[colIndexMap.memberNo     ?? 2] ?? "",
    mobileNo:     row[colIndexMap.mobileNo     ?? 3] ?? "",
    college:      row[colIndexMap.college      ?? 4] ?? "",
    dept:         row[colIndexMap.dept         ?? 5] ?? "",
    joinDate:     normalizeDate(row[colIndexMap.joinDate     ?? 6] ?? ""),
    paidDate:     normalizeDate(row[colIndexMap.paidDate     ?? 7] ?? ""),
    endDate:      normalizeDate(row[colIndexMap.endDate      ?? 8] ?? ""),
  })).filter((m) => m.studentName || m.studentId);
}

function rowsToStaff(rows: string[][]): StaffMember[] {
  if (rows.length < 2) return [];

  // Discriminator check: Reject if Student headers are found
  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const row = rows[i];
    const hasStudentKey = row.some(c => {
      const norm = normalizeHeader(c);
      return norm === "studentid" || norm === "studentname" || norm === "rollno" || norm === "rollnumber";
    });
    if (hasStudentKey) {
      throw new Error("The upload file does not contain the Faculty Data");
    }
  }

  let headerRowIdx = 0;
  let colIndexMap: Partial<Record<keyof Omit<StaffMember, "id">, number>> = {};

  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const row = rows[i];
    const map: Partial<Record<keyof Omit<StaffMember, "id">, number>> = {};
    for (let j = 0; j < row.length; j++) {
      const key = normalizeHeader(row[j]);
      const mapped = STAFF_COL_MAP[key];
      if (mapped) map[mapped] = j;
    }
    if (Object.keys(map).length >= 3) {
      headerRowIdx = i;
      colIndexMap = map;
      break;
    }
  }

  if (Object.keys(colIndexMap).length < 3) {
    colIndexMap = {
      staffName: 0, staffId: 1, memberNo: 2, mobileNo: 3,
      college: 4, dept: 5, joinDate: 6, paidDate: 7, endDate: 8,
    };
    headerRowIdx = 0;
  }

  const dataRows = rows.slice(headerRowIdx + 1).filter((r) => r.some((c) => c.trim()));

  return dataRows.map((row, i) => ({
    id: `f-${Date.now()}-${i}`,
    sno: i + 1,
    staffName:   row[colIndexMap.staffName   ?? 0] ?? "",
    staffId:     row[colIndexMap.staffId     ?? 1] ?? "",
    memberNo:    row[colIndexMap.memberNo    ?? 2] ?? "",
    mobileNo:    row[colIndexMap.mobileNo   ?? 3] ?? "",
    college:     row[colIndexMap.college    ?? 4] ?? "",
    dept:        row[colIndexMap.dept       ?? 5] ?? "",
    joinDate:    normalizeDate(row[colIndexMap.joinDate   ?? 6] ?? ""),
    paidDate:    normalizeDate(row[colIndexMap.paidDate   ?? 7] ?? ""),
    endDate:     normalizeDate(row[colIndexMap.endDate    ?? 8] ?? ""),
  })).filter((m) => m.staffName || m.staffId);
}

// ── Upload Drop Zone ───────────────────────────────────────────────────────
const ACCEPT = ".pdf,.xlsx,.xls,.csv,.doc,.docx";
const ACCEPT_LABEL = "PDF, Excel (XLSX/XLS), CSV, Word (DOC/DOCX)";

function UploadZone({ onFile, expectedHeaders }: { onFile: (f: File) => void, expectedHeaders?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  }, [onFile]);

  return (
    <div className="flex flex-col gap-4">
      {expectedHeaders && (
        <div className="text-sm font-semibold">
          <span className="text-black dark:text-white">Expected column headers: </span>
          <span className="text-red-500">{expectedHeaders}</span>
        </div>
      )}
      <div
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors
          ${dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/40"}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input ref={inputRef} type="file" accept={ACCEPT} className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
        <Upload className="mx-auto mb-3 text-muted-foreground" size={36} />
        <p className="font-semibold text-foreground mb-1">Drop your file here or click to browse</p>
        <p className="text-sm text-muted-foreground mb-2">Supports {ACCEPT_LABEL}</p>
      </div>
    </div>
  );
}


// ── Reusable member table ──────────────────────────────────────────────────
function MemberTable<T extends StudentMember | StaffMember>({
  members, headers, cells, keys, onDelete, onEdit
}: {
  members: T[];
  headers: string[];
  cells: (m: T) => string[];
  keys?: (keyof T)[];
  onDelete: (id: string) => void;
  onEdit?: (id: string, updatedRecord: Partial<T>) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<T>>({});
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 100;
  const totalPages = Math.ceil(members.length / itemsPerPage);
  const clampedPage = Math.max(1, Math.min(currentPage, totalPages));
  const currentMembers = members.slice((clampedPage - 1) * itemsPerPage, clampedPage * itemsPerPage);

  const startEditing = (m: T) => {
    setEditingId(m.id);
    setEditValues(m);
  };

  const handleSave = () => {
    if (editingId && onEdit) {
      onEdit(editingId, editValues);
      setEditingId(null);
    }
  };

  return (
    <div className="border rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted text-muted-foreground">
            <tr>
              {[...headers, ""].map((h, i) => (
                <th key={i} className="px-4 py-3 text-left font-medium whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {currentMembers.map((m, i) => (
              <tr key={m.id} className={`border-t ${i % 2 === 0 ? "bg-background" : "bg-muted/20"} hover:bg-primary/5 transition-colors`}>
                {editingId === m.id && keys ? (
                  keys.map((k, j) => (
                    <td key={j} className="px-4 py-2.5 whitespace-nowrap">
                      <Input 
                        value={String(editValues[k] || "")}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditValues(prev => {
                            if (k === 'joinDate' || k === 'paidDate' || k === 'endDate') {
                              return { ...prev, [k]: normalizeDate(val) };
                            }
                            return { ...prev, [k]: val };
                          });
                        }}
                        className="h-8 min-w-[100px] text-xs"
                      />
                    </td>
                  ))
                ) : (
                  cells(m).map((val, j) => (
                    <td key={j} className="px-4 py-2.5 whitespace-nowrap">{val || "—"}</td>
                  ))
                )}
                <td className="px-4 py-2.5 flex items-center gap-2">
                  {editingId === m.id ? (
                    <>
                      <button onClick={handleSave} className="text-green-600 hover:text-green-700 transition-colors"><Check size={16} /></button>
                      <button onClick={() => setEditingId(null)} className="text-muted-foreground hover:text-foreground transition-colors"><X size={16} /></button>
                    </>
                  ) : (
                    <>
                      {onEdit && <button onClick={() => startEditing(m)} className="text-muted-foreground hover:text-primary transition-colors"><Edit2 size={15} /></button>}
                      <button onClick={() => { if (confirm('Are you sure you want to delete?')) onDelete(m.id); }} className="text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={15} /></button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-between p-4 bg-muted/10 border-t">
          <span className="text-sm text-muted-foreground">
            Showing {(clampedPage - 1) * itemsPerPage + 1} to {Math.min(clampedPage * itemsPerPage, members.length)} of {members.length} records
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={clampedPage === 1}>Previous</Button>
            <span className="text-sm font-medium px-2">Page {clampedPage} of {totalPages}</span>
            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={clampedPage === totalPages}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}

const STUDENT_HEADERS = ["Student Name","Student ID","Member No","Mobile No","College","Dept","Join Date","Paid Date","End Date"];
const STAFF_HEADERS   = ["Staff Name","Staff ID","Member No","Mobile No","College","Dept","Join Date","Paid Date","End Date"];

// ── Student Members Tab ────────────────────────────────────────────────────
function StudentMembersTab() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "default";
  const { getSocietyData, addStudentMembers, updateStudentMember, deleteStudentMember, clearStudentMembers } = useFacultyDataStore();
  
  const saved = getSocietyData(societyId).studentMembers || [];
  
  const [extracted, setExtracted] = useState<StudentMember[]>([]);
  const [state, setState] = useState<UploadState>("idle");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  const handleFile = async (file: File) => {
    setFileName(file.name);
    setState("uploading");
    setError("");
    try {
      const rows = await extractRawText(file, "student");
      const members = rowsToStudents(rows);
      if (members.length === 0) throw new Error("No student records could be parsed. Check column headers match: Student Name, Student ID, Member No, Mobile No, College, Dept, Join Date, Paid Date, End Date.");
      setExtracted(members);
      setState("extracted");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed.");
      setState("error");
    }
  };

  return (
    <div>
      {(state === "idle" || state === "error") && (
        <div className="mb-6">
          <UploadZone onFile={handleFile} expectedHeaders="Student Name · Student ID · Member No · Mobile No · College · Dept · Join Date · Paid Date · End Date" />
          {state === "error" && (
            <div className="mt-3 flex items-start gap-2 text-destructive text-sm bg-destructive/10 px-4 py-3 rounded-lg">
              <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
            </div>
          )}
        </div>
      )}

      {state === "uploading" && (
        <div className="mb-6 border rounded-xl p-10 text-center bg-muted/30">
          <Loader2 className="mx-auto mb-3 text-primary animate-spin" size={36} />
          <p className="font-semibold mb-1">Parsing file…</p>
          <p className="text-sm text-muted-foreground">{fileName}</p>
        </div>
      )}

      {state === "extracted" && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-green-600" />
              <span className="font-semibold">
                {extracted.length} student{extracted.length !== 1 ? "s" : ""} extracted from{" "}
                <span className="text-primary">{fileName}</span>
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setExtracted([]); setState("idle"); setFileName(""); }} className="gap-1">
                <X size={15} /> Discard
              </Button>
              <Button onClick={() => { 
                  const membersToAdd = extracted.map(({ id, ...rest }) => rest);
                  addStudentMembers(societyId, membersToAdd); 
                  setExtracted([]); 
                  setState("idle"); 
                  setFileName(""); 
                }}
                className="gap-1 bg-[#0d2137] hover:bg-[#1a3a5c] text-white">
                <Save size={15} /> Save {extracted.length} Record{extracted.length !== 1 ? "s" : ""}
              </Button>
            </div>
          </div>
          <MemberTable
            members={extracted}
            headers={STUDENT_HEADERS}
            cells={(m) => [m.studentName, m.studentId, m.memberNo, m.mobileNo, m.college, m.dept, m.joinDate, m.paidDate, m.endDate]}
            onDelete={(id) => setExtracted(p => p.filter(m => m.id !== id))}
          />
        </div>
      )}

      {saved.length > 0 ? (
        <div>
          <div className="flex items-center justify-between px-1 mb-3">
            <div className="flex items-center gap-2">
              <GraduationCap size={17} className="text-primary" />
              <span className="font-semibold">Student Members List</span>
              <Badge variant="secondary">{saved.length} records</Badge>
            </div>
            <Button variant="destructive" size="sm" onClick={() => { if (confirm("Are you sure you want to delete all student records?")) clearStudentMembers(societyId); }} className="gap-2 h-8 text-xs">
              <Trash2 size={14} /> Clear All
            </Button>
          </div>
          <MemberTable
            members={saved}
            headers={STUDENT_HEADERS}
            cells={(m) => [m.studentName, m.studentId, m.memberNo, m.mobileNo, m.college, m.dept, m.joinDate, m.paidDate, m.endDate]}
            keys={["studentName", "studentId", "memberNo", "mobileNo", "college", "dept", "joinDate", "paidDate", "endDate"]}
            onDelete={(id) => deleteStudentMember(societyId, id)}
            onEdit={(id, updated) => updateStudentMember(societyId, id, updated)}
          />
        </div>
      ) : state === "idle" && (
        <div className="border rounded-xl p-16 text-center text-muted-foreground">
          <GraduationCap size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium mb-1">No student members yet.</p>
          <p className="text-sm">Upload a file above to extract and populate the list.</p>
        </div>
      )}
    </div>
  );
}

// ── Faculty Members Tab ────────────────────────────────────────────────────
function FacultyMembersTab() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "default";
  const { getSocietyData, addFacultyMembers, updateFacultyMember, deleteFacultyMember, clearFacultyMembers } = useFacultyDataStore();
  
  const saved = getSocietyData(societyId).facultyMembers || [];

  const [extracted, setExtracted] = useState<StaffMember[]>([]);
  const [state, setState] = useState<UploadState>("idle");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  const handleFile = async (file: File) => {
    setFileName(file.name);
    setState("uploading");
    setError("");
    try {
      const rows = await extractRawText(file, "faculty");
      const members = rowsToStaff(rows);
      if (members.length === 0) throw new Error("No staff records could be parsed. Check column headers match: Staff Name, Staff ID, Member No, Mobile No, College, Dept, Join Date, Paid Date, End Date.");
      setExtracted(members);
      setState("extracted");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraction failed.");
      setState("error");
    }
  };

  return (
    <div>
      {(state === "idle" || state === "error") && (
        <div className="mb-6">
          <UploadZone onFile={handleFile} expectedHeaders="Staff Name · Staff ID · Member No · Mobile No · College · Dept · Join Date · Paid Date · End Date" />
          {state === "error" && (
            <div className="mt-3 flex items-start gap-2 text-destructive text-sm bg-destructive/10 px-4 py-3 rounded-lg">
              <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
            </div>
          )}
        </div>
      )}

      {state === "uploading" && (
        <div className="mb-6 border rounded-xl p-10 text-center bg-muted/30">
          <Loader2 className="mx-auto mb-3 text-primary animate-spin" size={36} />
          <p className="font-semibold mb-1">Parsing file…</p>
          <p className="text-sm text-muted-foreground">{fileName}</p>
        </div>
      )}

      {state === "extracted" && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-green-600" />
              <span className="font-semibold">
                {extracted.length} staff member{extracted.length !== 1 ? "s" : ""} extracted from{" "}
                <span className="text-primary">{fileName}</span>
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => { setExtracted([]); setState("idle"); setFileName(""); }} className="gap-1">
                <X size={15} /> Discard
              </Button>
              <Button onClick={() => { 
                  const membersToAdd = extracted.map(({ id, ...rest }) => rest);
                  addFacultyMembers(societyId, membersToAdd); 
                  setExtracted([]); 
                  setState("idle"); 
                  setFileName(""); 
                }}
                className="gap-1 bg-[#0d2137] hover:bg-[#1a3a5c] text-white">
                <Save size={15} /> Save {extracted.length} Record{extracted.length !== 1 ? "s" : ""}
              </Button>
            </div>
          </div>
          <MemberTable
            members={extracted}
            headers={STAFF_HEADERS}
            cells={(m) => [m.staffName, m.staffId, m.memberNo, m.mobileNo, m.college, m.dept, m.joinDate, m.paidDate, m.endDate]}
            onDelete={(id) => setExtracted(p => p.filter(m => m.id !== id))}
          />
        </div>
      )}

      {saved.length > 0 ? (
        <div>
          <div className="flex items-center justify-between px-1 mb-3">
            <div className="flex items-center gap-2">
              <BookUser size={17} className="text-primary" />
              <span className="font-semibold">Faculty Members List</span>
              <Badge variant="secondary">{saved.length} records</Badge>
            </div>
            <Button variant="destructive" size="sm" onClick={() => { if (confirm("Are you sure you want to delete all faculty records?")) clearFacultyMembers(societyId); }} className="gap-2 h-8 text-xs">
              <Trash2 size={14} /> Clear All
            </Button>
          </div>
          <MemberTable
            members={saved}
            headers={STAFF_HEADERS}
            cells={(m) => [m.staffName, m.staffId, m.memberNo, m.mobileNo, m.college, m.dept, m.joinDate, m.paidDate, m.endDate]}
            keys={["staffName", "staffId", "memberNo", "mobileNo", "college", "dept", "joinDate", "paidDate", "endDate"]}
            onDelete={(id) => deleteFacultyMember(societyId, id)}
            onEdit={(id, updated) => updateFacultyMember(societyId, id, updated)}
          />
        </div>
      ) : state === "idle" && (
        <div className="border rounded-xl p-16 text-center text-muted-foreground">
          <BookUser size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium mb-1">No faculty members yet.</p>
          <p className="text-sm">Upload a file above to extract and populate the list.</p>
        </div>
      )}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function MembersList() {
  const [activeTab, setActiveTab] = useState<"students" | "faculty">("students");
  const { user } = useAuthStore();
  const societyName = mockSocieties.find((s) => s.id === user?.societyId)?.name ?? "Your Society";

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <UserCog className="w-6 h-6 text-primary" /> Student & Faculty List
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Society: <span className="font-medium text-foreground">{societyName}</span>
        </p>
      </div>
      <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 text-blue-800 text-sm px-4 py-3 rounded-lg mb-6">
        <AlertCircle size={15} className="shrink-0" />
        <span>
          {activeTab === "students"
            ? "Upload the Student Data in PDF/Excel/CSV/Word file format."
            : "Upload the Staff Data in PDF/Excel/CSV/Word file format."}
        </span>
      </div>

      <div className="flex border-b mb-6">
        {(["students", "faculty"] as const).map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors
              ${activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {tab === "students" ? <><GraduationCap size={16} /> Student Members</> : <><BookUser size={16} /> Faculty Members</>}
          </button>
        ))}
      </div>

      {activeTab === "students" ? <StudentMembersTab /> : <FacultyMembersTab />}
    </div>
  );
}
