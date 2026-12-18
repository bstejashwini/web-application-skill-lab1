import {
  DEFAULT_PROFILE,
  SEED_APPLICATIONS,
  SEED_INTERNSHIPS,
} from '../data/seedData';
import { ApplicationRecord, Internship, StudentProfile } from '../types';

const KEYS = {
  PROFILE: 'interntrack_v1_profile',
  INTERNSHIPS: 'interntrack_v1_internships',
  APPLICATIONS: 'interntrack_v1_applications',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const storageService = {
  loadProfile(): StudentProfile {
    const stored = safeRead<StudentProfile | null>(KEYS.PROFILE, null);
    if (!stored) {
      safeWrite(KEYS.PROFILE, DEFAULT_PROFILE);
      return DEFAULT_PROFILE;
    }
    return stored;
  },

  saveProfile(profile: StudentProfile): StudentProfile {
    const next: StudentProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    safeWrite(KEYS.PROFILE, next);
    return next;
  },

  loadInternships(): Internship[] {
    const stored = safeRead<Internship[] | null>(KEYS.INTERNSHIPS, null);
    if (!stored || !Array.isArray(stored)) {
      safeWrite(KEYS.INTERNSHIPS, SEED_INTERNSHIPS);
      return SEED_INTERNSHIPS;
    }
    return stored;
  },

  saveInternships(internships: Internship[]): Internship[] {
    safeWrite(KEYS.INTERNSHIPS, internships);
    return internships;
  },

  loadApplications(): ApplicationRecord[] {
    const stored = safeRead<ApplicationRecord[] | null>(KEYS.APPLICATIONS, null);
    if (!stored || !Array.isArray(stored)) {
      safeWrite(KEYS.APPLICATIONS, SEED_APPLICATIONS);
      return SEED_APPLICATIONS;
    }
    return stored;
  },

  saveApplications(applications: ApplicationRecord[]): ApplicationRecord[] {
    safeWrite(KEYS.APPLICATIONS, applications);
    return applications;
  },

  resetToDemo(): {
    profile: StudentProfile;
    internships: Internship[];
    applications: ApplicationRecord[];
  } {
    const profile = { ...DEFAULT_PROFILE, updatedAt: new Date().toISOString() };
    safeWrite(KEYS.PROFILE, profile);
    safeWrite(KEYS.INTERNSHIPS, SEED_INTERNSHIPS);
    safeWrite(KEYS.APPLICATIONS, SEED_APPLICATIONS);
    return {
      profile,
      internships: SEED_INTERNSHIPS,
      applications: SEED_APPLICATIONS,
    };
  },
};
