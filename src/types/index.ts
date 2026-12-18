export type NavPage =
  | 'dashboard'
  | 'profile'
  | 'internships'
  | 'eligibility'
  | 'applications'
  | 'deadlines';

export type BranchCode =
  | 'CSE'
  | 'IT'
  | 'AI_ML'
  | 'DATA_SCIENCE'
  | 'ECE'
  | 'EEE'
  | 'MECH'
  | 'CIVIL';

export type EligibleBranchOption = BranchCode | 'ALL';

export type AcademicYear = 1 | 2 | 3 | 4;

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';

export type ApplicationStatus =
  | 'Saved'
  | 'Applied'
  | 'Assessment'
  | 'Interview'
  | 'Offer'
  | 'Rejected';

export type EligibilityTier = 'Eligible' | 'Almost Eligible' | 'Not Eligible';

export type DeadlineUrgency = 'Overdue' | 'Critical' | 'Upcoming' | 'Open';

export interface StudentProfile {
  fullName: string;
  email: string;
  university: string;
  degree: string;
  branch: BranchCode;
  year: AcademicYear;
  cgpa: number;
  backlogs: number;
  skills: string[];
  preferredModes: WorkMode[];
  targetRole: string;
  resumeUrl: string;
  githubUrl: string;
  updatedAt: string;
}

export interface Internship {
  id: string;
  company: string;
  role: string;
  location: string;
  workMode: WorkMode;
  stipendMonthly: number;
  currency: string;
  durationMonths: number;
  minCgpa: number;
  eligibleBranches: EligibleBranchOption[];
  eligibleYears: AcademicYear[];
  maxBacklogs: number;
  requiredSkills: string[];
  deadline: string; // YYYY-MM-DD
  applyUrl: string;
  description: string;
  createdAt: string;
}

export interface ApplicationRecord {
  id: string;
  internshipId: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  appliedDate: string; // YYYY-MM-DD
  interviewDate?: string; // YYYY-MM-DD
  notes: string;
  updatedAt: string;
}

export interface EligibilityBreakdown {
  tier: EligibilityTier;
  fitScore: number;
  cgpaPassed: boolean;
  cgpaDelta: number;
  branchPassed: boolean;
  yearPassed: boolean;
  backlogsPassed: boolean;
  matchedSkills: string[];
  missingSkills: string[];
  skillMatchPercent: number;
  blockers: string[];
  recommendations: string[];
}

export interface DeadlineSummary {
  daysRemaining: number;
  urgency: DeadlineUrgency;
  relativeLabel: string;
  formattedDate: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
