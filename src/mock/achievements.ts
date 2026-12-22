export type AchievementType = "Professional" | "Student" | "-";
export type AchievementStatus = "Not Submitted" | "Verified" | "Rejected";

export interface Achievement {
  id: string;
  societyId: string;
  title: string;
  description: string;
  type: AchievementType;
  dateSubmitted: string;
  status: AchievementStatus;
  proofUrl: string;
  remarks: string;
}

export const initialAchievements: Achievement[] = Array.from({ length: 44 }).map((_, i) => {
  const societyId = String(i + 1);
  

  return {
    id: `ach-${societyId}`,
    societyId,
    title: "-",
    description: "-",
    type: "-",
    dateSubmitted: "DD-MM-YYYY",
    status: "Not Submitted",
    proofUrl: "-",
    remarks: "-"
  };
});
