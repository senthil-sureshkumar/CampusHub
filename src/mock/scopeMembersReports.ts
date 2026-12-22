import { generateAcademicYears } from "@/lib/utils";

export type ScopeMembersReportStatus = "Not Submitted" | "Verified" | "Rejected";

export interface ScopeMembersReport {
  id: string;
  societyId: string;
  academicYear: string;
  memberCount: number;
  documentUrl: string;
  submittedDate: string;
  status: ScopeMembersReportStatus;
  remarks: string;
}

export const initialScopeMembersReports: ScopeMembersReport[] = Array.from({ length: 44 }).map((_, i) => {
  const societyId = String(i + 1);
  const years = generateAcademicYears(3);
  const year = years[i % 3];
  
  return {
    id: `scp-${societyId}`,
    societyId,
    academicYear: year,
    memberCount: 0,
    documentUrl: "-",
    submittedDate: "DD-MM-YYYY",
    status: "Not Submitted",
    remarks: "-"
  };
});
