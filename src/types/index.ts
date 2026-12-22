export interface Society {
  id: string;
  name: string;
  acronym: string;
  logo?: string;
  vision: string;
  mission: string;
  status: "Completed" | "Pending" | "Locked" | "Not Started";
  academicYear: string;
}

export interface ScopeMember {
  id: string;
  societyId: string;
  academicYear: string;
  name: string;
  email: string;
  role: "Chairperson" | "Coordinator" | "Member 1" | "Member 2" | "Member 3";
}

export interface QuarterStatus {
  q1: "Completed" | "Pending" | "Locked" | "Not Started";
  q2: "Completed" | "Pending" | "Locked" | "Not Started";
  q3: "Completed" | "Pending" | "Locked" | "Not Started";
  q4: "Completed" | "Pending" | "Locked" | "Not Started";
}
