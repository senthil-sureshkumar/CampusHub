import { generateAcademicYears } from "@/lib/utils";

export type MagicMembersReportStatus = "Not Submitted" | "Verified" | "Rejected";

export interface MagicMembersReport {
  id: string;
  societyId: string;
  academicYear: string;
  memberCount: number;
  documentUrl: string;
  submittedDate: string;
  status: MagicMembersReportStatus;
  remarks: string;
}

export const initialMagicMembersReports: MagicMembersReport[] = Array.from({ length: 44 }).map((_, i) => {
  const societyId = String(i + 1);
  const years = generateAcademicYears(3);
  const year = years[i % 3];
  
  return {
    id: `mgc-${societyId}`,
    societyId,
    academicYear: year,
    memberCount: 0,
    documentUrl: "-",
    submittedDate: "DD-MM-YYYY",
    status: "Not Submitted",
    remarks: "-"
  };
});
