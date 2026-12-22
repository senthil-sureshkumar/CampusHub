export type GrantStatus = "Not Submitted" | "Approved" | "Rejected";

export interface GrantApplication {
  id: string;
  societyId: string;
  title: string;
  amount: number;
  dateApplied: string;
  status: GrantStatus;
  proofDocumentUrl: string;
  remarks: string;
}

export const initialGrants: GrantApplication[] = Array.from({ length: 44 }).map((_, i) => {
  const societyId = String(i + 1);
  
  return {
    id: `gp-${societyId}`,
    societyId,
    title: "-",
    amount: 0,
    dateApplied: "DD-MM-YYYY",
    status: "Not Submitted",
    proofDocumentUrl: "-",
    remarks: "-"
  };
});
