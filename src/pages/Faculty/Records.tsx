import { useState, useRef, type ChangeEvent, useMemo } from "react";
import { useAuthStore } from "@/store/authStore";
import { useFacultyDataStore, type RecordCategory, type SocietyRecord } from "@/store/facultyDataStore";
import { mockSocieties } from "@/mock/societies";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Upload, Trash2, Download, FileText, FileSpreadsheet, Archive, Eye, ChevronLeft, ChevronRight, LayoutDashboard } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

const CATEGORIES: RecordCategory[] = ["Student Data", "Staff Data", "SCOPE Members", "MAGIC Members"];
const ALLOWED_EXTENSIONS = [".pdf", ".xlsx", ".csv", ".doc", ".docx"];

const HEADERS_INFO = {
  "Student Data": "Student Name · Student ID · Member No · Mobile No · College · Dept · Join Date · Paid Date · End Date",
  "Staff Data": "Staff Name · Staff ID · Member No · Mobile No · College · Dept · Join Date · Paid Date · End Date",
  "SCOPE Members": "Strategist · Captain · Organizer · Propagator · Executor",
  "MAGIC Members": "Mastermind · Advocate · Guide · Influencer · Communicator"
};

const ACADEMIC_YEARS = [
  "2020-2021",
  "2021-2022",
  "2022-2023",
  "2023-2024",
  "2024-2025"
];

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const STUDENT_COL_MAP: Record<string, string> = {
  studentname: "Student Name", name: "Student Name",
  studentid: "Student ID", id: "Student ID", rollno: "Student ID", rollnumber: "Student ID",
  memberno: "Member No", membershipno: "Member No", ieeememberno: "Member No",
  mobileno: "Mobile No", mobile: "Mobile No", phone: "Mobile No", contact: "Mobile No",
  college: "College", institution: "College", school: "College",
  department: "Dept", dept: "Dept", branch: "Dept",
  joindate: "Join Date", dateofjoining: "Join Date", joined: "Join Date",
  paiddate: "Paid Date", paymentdate: "Paid Date", datepaid: "Paid Date",
  enddate: "End Date", expirydate: "End Date", expiry: "End Date", validupto: "End Date",
};

const STAFF_COL_MAP: Record<string, string> = {
  staffname: "Staff Name", facultyname: "Staff Name", name: "Staff Name",
  staffid: "Staff ID", facultyid: "Staff ID", employeeid: "Staff ID", id: "Staff ID",
  memberno: "Member No", membershipno: "Member No", ieeememberno: "Member No",
  mobileno: "Mobile No", mobile: "Mobile No", phone: "Mobile No", contact: "Mobile No",
  college: "College", institution: "College", school: "College",
  department: "Dept", dept: "Dept", branch: "Dept",
  joindate: "Join Date", dateofjoining: "Join Date",
  paiddate: "Paid Date", paymentdate: "Paid Date",
  enddate: "End Date", expirydate: "End Date", expiry: "End Date",
};

const SCOPE_COL_MAP: Record<string, string> = {
  strategist: "Strategist", captain: "Captain", organizer: "Organizer", propagator: "Propagator", executor: "Executor"
};

const MAGIC_COL_MAP: Record<string, string> = {
  mastermind: "Mastermind", advocate: "Advocate", guide: "Guide", influencer: "Influencer", communicator: "Communicator"
};

async function extractRawText(file: File, mode: "student" | "faculty" | "scope" | "magic"): Promise<string[][]> {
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
        const y = Math.round(item.transform[5]); 
        const rounded = Math.round(y / 5) * 5;   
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

    const headers = result.detectedColumns;
    const stringRows = [headers];
    for (const r of result.rows) {
        stringRows.push(headers.map(h => r[h] || ""));
    }
    return stringRows;
  }

  throw new Error(`Unsupported file type: .${ext}`);
}

const validateAndParse = async (file: File, category: RecordCategory): Promise<{ error: string | null, parsedData?: string[][] }> => {
  try {
    let mode: "student" | "faculty" | "scope" | "magic" = "student";
    let colMap: Record<string, string> = STUDENT_COL_MAP;
    let expectedCols: string[] = [];
    let errorMsg = "";

    if (category === "Student Data") {
      mode = "student";
      colMap = STUDENT_COL_MAP;
      expectedCols = ["Student Name", "Student ID", "Member No", "Mobile No", "College", "Dept", "Join Date", "Paid Date", "End Date"];
      errorMsg = "The upload file does not contain the Student Data";
    } else if (category === "Staff Data") {
      mode = "faculty";
      colMap = STAFF_COL_MAP;
      expectedCols = ["Staff Name", "Staff ID", "Member No", "Mobile No", "College", "Dept", "Join Date", "Paid Date", "End Date"];
      errorMsg = "The upload file does not contain the Staff Data";
    } else if (category === "SCOPE Members") {
      mode = "scope";
      colMap = SCOPE_COL_MAP;
      expectedCols = ["Strategist", "Captain", "Organizer", "Propagator", "Executor"];
      errorMsg = "The upload file does not contain the SCOPE Data";
    } else if (category === "MAGIC Members") {
      mode = "magic";
      colMap = MAGIC_COL_MAP;
      expectedCols = ["Mastermind", "Advocate", "Guide", "Influencer", "Communicator"];
      errorMsg = "The upload file does not contain the MAGIC Data";
    }

    const rows = await extractRawText(file, mode);
    if (rows.length < 2) throw new Error(errorMsg);

    // Discriminator Check - ensuring we don't upload the WRONG file type
    for (let i = 0; i < Math.min(5, rows.length); i++) {
      const row = rows[i];
      if (category === "Student Data" && row.some(c => ["staffid", "staffname", "facultyid", "facultyname"].includes(normalizeHeader(c)))) throw new Error(errorMsg);
      if (category === "Staff Data" && row.some(c => ["studentid", "studentname", "rollno"].includes(normalizeHeader(c)))) throw new Error(errorMsg);
      if (category === "SCOPE Members" && row.some(c => ["studentid", "staffid", "mastermind"].includes(normalizeHeader(c)))) throw new Error(errorMsg);
      if (category === "MAGIC Members" && row.some(c => ["studentid", "staffid", "strategist"].includes(normalizeHeader(c)))) throw new Error(errorMsg);
    }

    // Find header row and map columns
    let headerRowIdx = 0;
    let colIndexMap: Partial<Record<string, number>> = {};

    for (let i = 0; i < Math.min(5, rows.length); i++) {
      const row = rows[i];
      const map: Partial<Record<string, number>> = {};
      for (let j = 0; j < row.length; j++) {
        const key = normalizeHeader(row[j]);
        const mapped = colMap[key];
        if (mapped) map[mapped] = j;
      }
      if (Object.keys(map).length >= 3) {
        headerRowIdx = i;
        colIndexMap = map;
        break;
      }
    }

    // If headers are missing, fallback to explicit order
    if (Object.keys(colIndexMap).length < 3) {
      expectedCols.forEach((col, idx) => {
        colIndexMap[col] = idx;
      });
      headerRowIdx = 0;
    }

    const dataRows = rows.slice(headerRowIdx + 1).filter((r) => r.some((c) => c && String(c).trim()));
    
    // Convert to a clean 2D string array where the first row is standard headers
    const structuredRows = [expectedCols];
    for (const r of dataRows) {
      const cleanRow = expectedCols.map(colName => {
        const idx = colIndexMap[colName];
        return (idx !== undefined && r[idx]) ? String(r[idx]).trim() : "";
      });
      if (cleanRow.some(val => val !== "")) {
        structuredRows.push(cleanRow);
      }
    }

    if (structuredRows.length < 2) throw new Error(errorMsg);

    return { error: null, parsedData: structuredRows };
  } catch (err) {
    console.error("File parsing error", err);
    return { error: (err instanceof Error && err.message) || `Could not parse the file to validate columns.` };
  }
};

export default function Records() {
  const { user } = useAuthStore();
  const societyId = user?.societyId || "";
  const societyName = mockSocieties.find(s => s.id === societyId)?.name || societyId;

  const { getSocietyData, addSocietyRecord, deleteSocietyRecord } = useFacultyDataStore();
  const records = getSocietyData(societyId)?.records || [];

  const [activeTab, setActiveTab] = useState<RecordCategory>("Student Data");
  const [selectedYear, setSelectedYear] = useState<string>("2024-2025");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pagination and View State
  const [viewingRecord, setViewingRecord] = useState<SocietyRecord | null>(null);
  const [page, setPage] = useState(1);
  const ROWS_PER_PAGE = 50;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileNameLower = file.name.toLowerCase();
    const isAllowed = ALLOWED_EXTENSIONS.some(ext => fileNameLower.endsWith(ext));

    if (!isAllowed) {
      toast.error(`Invalid file type. Supported types: ${ALLOWED_EXTENSIONS.join(", ")}`);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const loadingToast = toast.loading(`Parsing and validating ${file.name}...`);
    const { error, parsedData } = await validateAndParse(file, activeTab);
    toast.dismiss(loadingToast);

    if (error) {
      toast.error(error);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const fileData = event.target?.result as string;
      addSocietyRecord(societyId, {
        category: activeTab,
        academicYear: selectedYear,
        fileName: file.name,
        fileData,
        parsedData,
        uploadDate: new Date().toISOString()
      });
      toast.success(`${file.name} uploaded successfully!`);
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.onerror = () => {
      toast.error("Failed to read file.");
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsDataURL(file);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure want to delete?")) {
      deleteSocietyRecord(societyId, id);
      toast.success("Record deleted successfully.");
    }
  };

  const handleView = (record: SocietyRecord) => {
    if (!record.parsedData || record.parsedData.length === 0) {
      toast.error("This file has no readable text data to display.");
      return;
    }
    setViewingRecord(record);
    setPage(1);
  };

  const activeRecords = records.filter(r => r.category === activeTab);

  const getIcon = (fileName: string) => {
    if (fileName.toLowerCase().endsWith(".pdf")) return <FileText className="w-5 h-5 text-red-500" />;
    if (fileName.toLowerCase().includes(".xls") || fileName.toLowerCase().includes(".csv")) return <FileSpreadsheet className="w-5 h-5 text-green-600" />;
    return <FileText className="w-5 h-5 text-blue-500" />;
  };

  // Data Table logic
  const currentData = useMemo(() => {
    if (!viewingRecord || !viewingRecord.parsedData || !Array.isArray(viewingRecord.parsedData)) return { headers: [], rows: [], totalPages: 1 };
    
    const pd = viewingRecord.parsedData as string[][];
    if (pd.length === 0) return { headers: [], rows: [], totalPages: 1 };
    
    // Find the first row with at least 3 non-empty values to use as header
    let headerIdx = 0;
    for (let i = 0; i < Math.min(10, pd.length); i++) {
      if (pd[i].filter(c => c && String(c).trim()).length >= 3) {
        headerIdx = i;
        break;
      }
    }
    
    const headers = pd[headerIdx] || [];
    const rows = pd.slice(headerIdx + 1).filter(r => r.some(c => c && String(c).trim()));
    const totalPages = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
    return { headers, rows, totalPages };
  }, [viewingRecord]);

  const pagedRows = useMemo(() => {
    const start = (page - 1) * ROWS_PER_PAGE;
    return currentData.rows.slice(start, start + ROWS_PER_PAGE);
  }, [currentData, page]);

  return (
    <div className="max-w-5xl mx-auto space-y-3 sm:space-y-6 py-2 sm:py-4">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold flex items-center gap-1 sm:gap-2">
          <Archive className="w-4 h-4 sm:w-6 sm:h-6 text-primary" /> Society Records
        </h1>
        <p className="text-[9px] sm:text-sm text-muted-foreground mt-0.5 truncate">
          Society: <span className="font-medium text-foreground">{societyName}</span>
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as RecordCategory)}>
        <TabsList className="mb-2 sm:mb-4 h-6 sm:h-10 p-0.5 sm:p-1 w-full flex">
          {CATEGORIES.map(cat => (
            <TabsTrigger key={cat} value={cat} className="flex-1 text-[7px] sm:text-sm px-0.5 sm:px-3 py-0.5 sm:py-1.5 h-full data-[state=active]:shadow-sm">
              <span className="truncate">{cat}</span>
            </TabsTrigger>
          ))}
        </TabsList>

        <Card className="mb-3 sm:mb-6">
          <CardHeader className="bg-muted/30 pb-2 sm:pb-4 px-3 sm:px-6 pt-3 sm:pt-6">
            <CardTitle className="text-[10px] sm:text-sm text-primary">Required Columns for {activeTab}</CardTitle>
            <p className="text-[8px] sm:text-xs text-muted-foreground leading-relaxed mt-1">
              When uploading structured data for {activeTab}, ensure your file contains the following headers:
              <br/>
              <span className="font-medium text-red-600">{HEADERS_INFO[activeTab]}</span>
            </p>
          </CardHeader>
          <CardContent className="pt-2 sm:pt-4 px-3 sm:px-6 pb-3 sm:px-6 flex flex-row items-end gap-2 sm:gap-4">
            <div className="space-y-0.5 sm:space-y-1 w-1/3">
              <Label className="text-[9px] sm:text-sm">Academic Year</Label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="h-6 sm:h-10 text-[9px] sm:text-sm px-1.5 sm:px-3">
                  <SelectValue placeholder="Select Year" />
                </SelectTrigger>
                <SelectContent>
                  {ACADEMIC_YEARS.map(yr => (
                    <SelectItem key={yr} value={yr} className="text-[9px] sm:text-sm">{yr}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex-1">
              <input 
                type="file" 
                className="hidden" 
                ref={fileInputRef} 
                onChange={handleFileChange}
                accept={ALLOWED_EXTENSIONS.join(",")} 
              />
              <Button onClick={() => fileInputRef.current?.click()} className="w-full gap-1 sm:gap-2 bg-[#1e3a5f] hover:bg-[#152a46] h-6 sm:h-10 text-[9px] sm:text-sm px-1 sm:px-4">
                <Upload className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" /> <span className="truncate">Upload {activeTab} File</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-2 sm:space-y-4">
          <h3 className="text-[11px] sm:text-lg font-semibold border-b pb-1 sm:pb-2">Uploaded Records</h3>
          {activeRecords.length === 0 ? (
            <div className="text-center py-6 sm:py-10 bg-muted/10 rounded-lg border border-dashed">
              <FileText className="w-6 h-6 sm:w-10 sm:h-10 mx-auto text-muted-foreground opacity-20 mb-1.5 sm:mb-3" />
              <p className="text-[9px] sm:text-sm text-muted-foreground">No records uploaded for {activeTab} yet.</p>
            </div>
          ) : (
            <div className="grid gap-2 sm:gap-3">
              {activeRecords.sort((a,b) => b.academicYear.localeCompare(a.academicYear)).map(record => (
                <div key={record.id} className="flex items-center justify-between p-2 sm:p-3 border rounded-lg bg-card shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-1.5 sm:gap-3 overflow-hidden">
                    <div className="scale-75 sm:scale-100 shrink-0">{getIcon(record.fileName)}</div>
                    <div className="truncate">
                      <p className="text-[10px] sm:text-sm font-medium truncate" title={record.fileName}>{record.fileName}</p>
                      <p className="text-[8px] sm:text-xs text-muted-foreground flex gap-1 sm:gap-2">
                        <span className="font-semibold text-primary">{record.academicYear}</span>
                        <span>•</span>
                        <span>{new Date(record.uploadDate).toLocaleDateString()}</span>
                        {record.parsedData && <span className="truncate">• {Math.max(0, record.parsedData.length - 1)} rows</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-0.5 sm:gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50" onClick={() => handleView(record)} title="View Data">
                      <Eye className="w-3 h-3 sm:w-4 sm:h-4" />
                    </Button>
                    <a href={record.fileData} download={record.fileName} className="inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium h-6 w-6 sm:h-8 sm:w-8 text-primary hover:bg-primary/10" title="Download">
                      <Download className="w-3 h-3 sm:w-4 sm:h-4" />
                    </a>
                    <Button variant="ghost" size="icon" className="h-6 w-6 sm:h-8 sm:w-8 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleDelete(record.id)} title="Delete">
                      <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Tabs>

      {/* Viewing Modal for 10,000 Records */}
      <Dialog open={!!viewingRecord} onOpenChange={(open) => !open && setViewingRecord(null)}>
        <DialogContent className="max-w-7xl w-[95vw] h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-white">
          <DialogHeader className="p-4 border-b bg-muted/20 shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="flex items-center gap-2 text-xl">
                  <LayoutDashboard className="w-5 h-5 text-primary" />
                  {viewingRecord?.fileName}
                </DialogTitle>
                <DialogDescription className="mt-1 flex gap-2 text-sm">
                  <span className="font-medium">{viewingRecord?.category}</span>
                  <span>•</span>
                  <span>Academic Year: {viewingRecord?.academicYear}</span>
                  <span>•</span>
                  <span className="text-primary font-medium">{currentData.rows.length} total records</span>
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto bg-gray-50 p-4">
            <div className="bg-white border rounded-xl shadow-sm overflow-x-auto w-full">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted/40 sticky top-0 z-10 backdrop-blur-md">
                  <tr>
                    <th className="px-4 py-3 font-semibold w-16 whitespace-nowrap border-b text-muted-foreground">S.No</th>
                    {currentData.headers.map((h, i) => (
                      <th key={i} className="px-4 py-3 font-semibold whitespace-nowrap border-b">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {pagedRows.map((row, i) => (
                    <tr key={i} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{(page - 1) * ROWS_PER_PAGE + i + 1}</td>
                      {currentData.headers.map((_, colIdx) => (
                        <td key={colIdx} className="px-4 py-3 whitespace-nowrap text-foreground">{row[colIdx] || "—"}</td>
                      ))}
                    </tr>
                  ))}
                  {pagedRows.length === 0 && (
                    <tr>
                      <td colSpan={currentData.headers.length + 1} className="py-12 text-center text-muted-foreground">
                        No rows found in this file.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-4 border-t bg-muted/10 shrink-0 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {(page - 1) * ROWS_PER_PAGE + 1} to {Math.min(page * ROWS_PER_PAGE, currentData.rows.length)} of {currentData.rows.length} records
            </p>
            <div className="flex items-center gap-4">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Prev
              </Button>
              <span className="text-sm font-medium">Page {page} of {currentData.totalPages}</span>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.min(currentData.totalPages, p + 1))}
                disabled={page === currentData.totalPages}
              >
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
