/** Shapes the admin verification screens work with (built from the API in lib/adminReview.ts). */
export type ReviewState = "Pending" | "Verified" | "Rejected";

interface Reviewed {
  id: string;
  societyId: string;
  remarks: string;
  /** Stored file the faculty member attached, if any. */
  fileKey?: string;
  fileName?: string;
}

export type AchievementType = "Professional" | "Student";
export interface Achievement extends Reviewed {
  title: string;
  description: string;
  type: AchievementType;
  dateSubmitted: string;
  status: ReviewState;
}

export type GrantStatus = "Pending" | "Approved" | "Rejected";
export interface GrantApplication extends Reviewed {
  title: string;
  amount: number;
  dateApplied: string;
  status: GrantStatus;
}

export interface ReceivedGrant extends Reviewed {
  title: string;
  amount: number;
  receivedDate: string;
  status: ReviewState;
}

export interface EstablishmentReport extends Reviewed {
  /** The year the club says it was founded. */
  academicYear: string;
  reviewedOn: string;
  status: ReviewState;
}

export interface EventDevelopmentReport extends Reviewed {
  title: string;
  objective: string;
  quarter: string;
  academicYear: string;
  submittedDate: string;
  status: ReviewState;
}

export interface MembersReport extends Reviewed {
  academicYear: string;
  memberCount: number;
  submittedDate: string;
  status: ReviewState;
}
