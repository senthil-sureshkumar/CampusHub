export type ReceivedGrantStatus = "Not Submitted" | "Verified" | "Rejected";

export interface ReceivedGrant {
  id: string;
  societyId: string;
  title: string;
  amount: number;
  receivedDate: string;
  status: ReceivedGrantStatus;
  proofDocumentUrl: string;
  remarks: string;
}

export const initialReceivedGrants: ReceivedGrant[] = Array.from({ length: 44 }).map((_, i) => {
  const societyId = String(i + 1);
  
  return {
    id: `rg-${societyId}`,
    societyId,
    title: "-",
    amount: 0,
    receivedDate: "DD-MM-YYYY",
    status: "Not Submitted",
    proofDocumentUrl: "-",
    remarks: "-"
  };
});
