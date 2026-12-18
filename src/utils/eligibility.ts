import {
  AcademicYear,
  BranchCode,
  DeadlineSummary,
  DeadlineUrgency,
  EligibilityBreakdown,
  EligibilityTier,
  Internship,
  StudentProfile,
} from '../types';

export const BRANCH_LABELS: Record<BranchCode, string> = {
  CSE: 'Computer Science (CSE)',
  IT: 'Information Technology (IT)',
  AI_ML: 'AI & Machine Learning',
  DATA_SCIENCE: 'Data Science',
  ECE: 'Electronics & Comm. (ECE)',
  EEE: 'Electrical Engineering (EEE)',
  MECH: 'Mechanical Engineering',
  CIVIL: 'Civil Engineering',
};

export const SHORT_BRANCH_LABELS: Record<BranchCode | 'ALL', string> = {
  ALL: 'All Branches',
  CSE: 'CSE',
  IT: 'IT',
  AI_ML: 'AI/ML',
  DATA_SCIENCE: 'Data Sci',
  ECE: 'ECE',
  EEE: 'EEE',
  MECH: 'Mech',
  CIVIL: 'Civil',
};

export const YEAR_LABELS: Record<AcademicYear, string> = {
  1: '1st Year',
  2: '2nd Year',
  3: '3rd Year',
  4: '4th Year',
};

export const SUGGESTED_SKILLS = [
  'TypeScript',
  'React',
  'Python',
  'Node.js',
  'SQL',
  'Java',
  'C++',
  'Docker',
  'AWS',
  'Machine Learning',
  'PyTorch',
  'Next.js',
  'Go',
  'Kubernetes',
  'Figma',
  'Data Structures',
  'GraphQL',
  'PostgreSQL',
];

function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

export function evaluateEligibility(
  profile: StudentProfile,
  internship: Internship
): EligibilityBreakdown {
  const cgpaDelta = Number((profile.cgpa - internship.minCgpa).toFixed(2));
  const cgpaPassed = profile.cgpa >= internship.minCgpa;
  const branchPassed =
    internship.eligibleBranches.includes('ALL') ||
    internship.eligibleBranches.includes(profile.branch);
  const yearPassed = internship.eligibleYears.includes(profile.year);
  const backlogsPassed = profile.backlogs <= internship.maxBacklogs;

  const studentSkillsSet = new Set(profile.skills.map(normalizeSkill));
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const reqSkill of internship.requiredSkills) {
    if (studentSkillsSet.has(normalizeSkill(reqSkill))) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  const skillMatchPercent =
    internship.requiredSkills.length === 0
      ? 100
      : Math.round((matchedSkills.length / internship.requiredSkills.length) * 100);

  const blockers: string[] = [];
  const recommendations: string[] = [];

  if (!cgpaPassed) {
    blockers.push(
      `CGPA ${profile.cgpa.toFixed(2)} is ${Math.abs(cgpaDelta).toFixed(2)} below minimum ${internship.minCgpa.toFixed(2)}`
    );
    if (Math.abs(cgpaDelta) <= 0.35) {
      recommendations.push(
        `Raise CGPA by ${Math.abs(cgpaDelta).toFixed(2)} points to clear the academic cutoff.`
      );
    }
  }

  if (!branchPassed) {
    const allowed = internship.eligibleBranches
      .map((b) => SHORT_BRANCH_LABELS[b])
      .join(', ');
    blockers.push(`Branch ${SHORT_BRANCH_LABELS[profile.branch]} not in (${allowed})`);
  }

  if (!yearPassed) {
    const allowedYears = internship.eligibleYears
      .map((y) => YEAR_LABELS[y])
      .join(', ');
    blockers.push(`${YEAR_LABELS[profile.year]} not eligible (requires ${allowedYears})`);
  }

  if (!backlogsPassed) {
    blockers.push(
      `${profile.backlogs} active backlog(s) exceed maximum allowed (${internship.maxBacklogs})`
    );
    recommendations.push('Clear pending backlogs before the assessment window.');
  }

  if (missingSkills.length > 0) {
    recommendations.push(`Add or learn: ${missingSkills.slice(0, 3).join(', ')}`);
  }

  const academicAllPassed = cgpaPassed && branchPassed && yearPassed && backlogsPassed;
  const nearCgpa = !cgpaPassed && Math.abs(cgpaDelta) <= 0.3 && branchPassed && yearPassed && backlogsPassed;

  let tier: EligibilityTier;
  if (academicAllPassed && skillMatchPercent >= 50) {
    tier = 'Eligible';
  } else if (
    (academicAllPassed && skillMatchPercent < 50) ||
    (nearCgpa && skillMatchPercent >= 50)
  ) {
    tier = 'Almost Eligible';
  } else {
    tier = 'Not Eligible';
  }

  // Deterministic weighted fit score (0-100)
  let score = 0;
  score += cgpaPassed ? 30 : Math.max(0, 30 - Math.abs(cgpaDelta) * 25);
  score += branchPassed ? 20 : 0;
  score += yearPassed ? 15 : 0;
  score += backlogsPassed ? 10 : 0;
  score += Math.round((skillMatchPercent / 100) * 25);

  const fitScore = Math.max(0, Math.min(100, Math.round(score)));

  return {
    tier,
    fitScore,
    cgpaPassed,
    cgpaDelta,
    branchPassed,
    yearPassed,
    backlogsPassed,
    matchedSkills,
    missingSkills,
    skillMatchPercent,
    blockers,
    recommendations,
  };
}

export function getDeadlineInfo(
  deadlineIso: string,
  referenceDate: Date = new Date()
): DeadlineSummary {
  const [year, month, day] = deadlineIso.split('-').map(Number);
  const deadlineMidnight = new Date(year, (month || 1) - 1, day || 1);
  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  const diffMs = deadlineMidnight.getTime() - todayMidnight.getTime();
  const daysRemaining = Math.round(diffMs / (1000 * 60 * 60 * 24));

  let urgency: DeadlineUrgency;
  if (daysRemaining < 0) {
    urgency = 'Overdue';
  } else if (daysRemaining <= 3) {
    urgency = 'Critical';
  } else if (daysRemaining <= 7) {
    urgency = 'Upcoming';
  } else {
    urgency = 'Open';
  }

  let relativeLabel: string;
  if (daysRemaining < -1) {
    relativeLabel = `${Math.abs(daysRemaining)} days overdue`;
  } else if (daysRemaining === -1) {
    relativeLabel = '1 day overdue';
  } else if (daysRemaining === 0) {
    relativeLabel = 'Due today';
  } else if (daysRemaining === 1) {
    relativeLabel = 'Due tomorrow';
  } else {
    relativeLabel = `${daysRemaining} days left`;
  }

  const formattedDate = deadlineMidnight.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return {
    daysRemaining,
    urgency,
    relativeLabel,
    formattedDate,
  };
}

export function formatCurrency(amount: number, currency: string): string {
  if (amount <= 0) return 'Unpaid';
  if (currency === 'INR') {
    return `₹${amount.toLocaleString('en-IN')}/mo`;
  }
  if (currency === 'USD') {
    return `$${amount.toLocaleString('en-US')}/mo`;
  }
  return `${currency} ${amount.toLocaleString()}/mo`;
}

export function calculateProfileCompleteness(profile: StudentProfile): {
  percent: number;
  missingItems: string[];
} {
  const checks = [
    { ok: profile.fullName.trim().length >= 2, label: 'Full Name' },
    { ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email), label: 'Valid Email' },
    { ok: profile.university.trim().length >= 2, label: 'University' },
    { ok: profile.cgpa > 0 && profile.cgpa <= 10, label: 'CGPA' },
    { ok: profile.skills.length >= 3, label: 'At least 3 skills' },
    { ok: profile.targetRole.trim().length >= 2, label: 'Target Role' },
    { ok: profile.resumeUrl.trim().length >= 5, label: 'Resume Link' },
  ];
  const passed = checks.filter((c) => c.ok).length;
  const missingItems = checks.filter((c) => !c.ok).map((c) => c.label);
  return {
    percent: Math.round((passed / checks.length) * 100),
    missingItems,
  };
}
