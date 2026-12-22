import { generateAcademicYears } from "@/lib/utils";

export type EventDevelopmentReportStatus = "Not Submitted" | "Verified" | "Rejected";

export interface EventDevelopmentReport {
  id: string;
  societyId: string;
  academicYear: string;
  reportUrl: string;
  proofUrl: string;
  submittedDate: string;
  status: EventDevelopmentReportStatus;
  remarks: string;
}

export const initialEventDevelopmentReports: EventDevelopmentReport[] = Array.from({ length: 44 }).map((_, i) => {
  const societyId = String(i + 1);
  const years = generateAcademicYears(3);
  const year = years[i % 3];
  
  return {
    id: `evt-${societyId}`,
    societyId,
    academicYear: year,
    reportUrl: "-",
    proofUrl: "-",
    submittedDate: "DD-MM-YYYY",
    status: "Not Submitted",
    remarks: "-"
  };
});
