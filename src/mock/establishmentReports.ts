import { generateAcademicYears } from "@/lib/utils";

export type EstablishmentReportStatus = "Not Submitted" | "Verified" | "Rejected";

export interface EstablishmentReport {
  id: string;
  societyId: string;
  academicYear: string;
  reportUrl: string;
  proofUrl: string;
  submittedDate: string;
  status: EstablishmentReportStatus;
  remarks: string;
}

export const initialEstablishmentReports: EstablishmentReport[] = Array.from({ length: 44 }).map((_, i) => {
  const societyId = String(i + 1);
  const years = generateAcademicYears(3);
  const year = years[i % 3];
  
  return {
    id: `er-${societyId}`,
    societyId,
    academicYear: year,
    reportUrl: "-",
    proofUrl: "-",
    submittedDate: "DD-MM-YYYY",
    status: "Not Submitted",
    remarks: "-"
  };
});
