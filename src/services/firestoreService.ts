import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_PROFILE,
  SEED_APPLICATIONS,
  SEED_INTERNSHIPS,
} from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AcademicYear,
  ApplicationRecord,
  ApplicationStatus,
  BranchCode,
  EligibleBranchOption,
  Internship,
  StudentProfile,
  WorkMode,
} from '../types';

function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function clampNumber(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function toIsoDate(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function serializeProfileFields(uid: string, profile: StudentProfile) {
  return {
    uid,
    fullName: clampString(profile.fullName || 'Student', 120),
    email: clampString(profile.email || 'student@university.edu', 160),
    university: clampString(profile.university || 'University', 160),
    degree: clampString(profile.degree || 'B.Tech', 60),
    branch: profile.branch,
    year: profile.year,
    cgpa: clampNumber(profile.cgpa, 0, 10),
    backlogs: Math.round(clampNumber(profile.backlogs, 0, 50)),
    skills: profile.skills.slice(0, 40).map((s) => clampString(s, 60)),
    preferredModes: (profile.preferredModes.length > 0
      ? profile.preferredModes
      : ['Remote']
    ).slice(0, 3) as WorkMode[],
    targetRole: clampString(profile.targetRole || '', 120),
    resumeUrl: clampString(profile.resumeUrl || '', 500),
    githubUrl: clampString(profile.githubUrl || '', 500),
  };
}

function serializeInternshipFields(
  uid: string,
  item: Omit<Internship, 'id' | 'createdAt'>
) {
  return {
    ownerId: uid,
    company: clampString(item.company, 120),
    role: clampString(item.role, 160),
    location: clampString(item.location, 120),
    workMode: item.workMode,
    stipendMonthly: clampNumber(item.stipendMonthly, 0, 10000000),
    currency: item.currency || 'INR',
    durationMonths: Math.round(clampNumber(item.durationMonths, 1, 24)),
    minCgpa: clampNumber(item.minCgpa, 0, 10),
    eligibleBranches: (item.eligibleBranches.length > 0
      ? item.eligibleBranches
      : ['ALL']
    ).slice(0, 9) as EligibleBranchOption[],
    eligibleYears: (item.eligibleYears.length > 0
      ? item.eligibleYears
      : [3]
    ).slice(0, 4) as AcademicYear[],
    maxBacklogs: Math.round(clampNumber(item.maxBacklogs, 0, 50)),
    requiredSkills: item.requiredSkills.slice(0, 25).map((s) => clampString(s, 60)),
    deadline: item.deadline.slice(0, 10),
    applyUrl: clampString(item.applyUrl || '', 500),
    description: clampString(item.description || '', 2000),
  };
}

export const firestoreService = {
  async loadOrSeedUserWorkspace(
    uid: string,
    authName?: string | null,
    authEmail?: string | null
  ): Promise<{
    profile: StudentProfile;
    internships: Internship[];
    applications: ApplicationRecord[];
  }> {
    const profilePath = `users/${uid}/private/profile`;
    const internshipsPath = `users/${uid}/internships`;
    const applicationsPath = `users/${uid}/applications`;

    let profileSnap;
    try {
      profileSnap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }

    if (!profileSnap.exists()) {
      // Initial onboarding seed once on first authenticated sign-in
      const initialProfile: StudentProfile = {
        ...DEFAULT_PROFILE,
        fullName:
          authName && authName.trim().length >= 2
            ? authName.trim()
            : DEFAULT_PROFILE.fullName,
        email:
          authEmail && authEmail.includes('@')
            ? authEmail
            : DEFAULT_PROFILE.email,
        updatedAt: new Date().toISOString(),
      };

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'users', uid, 'private', 'profile'), {
          ...serializeProfileFields(uid, initialProfile),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        for (const item of SEED_INTERNSHIPS) {
          batch.set(doc(db, 'users', uid, 'internships', item.id), {
            ...serializeInternshipFields(uid, item),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const appItem of SEED_APPLICATIONS) {
          batch.set(doc(db, 'users', uid, 'applications', appItem.id), {
            ownerId: uid,
            internshipId: appItem.internshipId,
            company: clampString(appItem.company, 120),
            role: clampString(appItem.role, 160),
            status: appItem.status,
            appliedDate: appItem.appliedDate.slice(0, 10),
            interviewDate: appItem.interviewDate ? appItem.interviewDate.slice(0, 10) : '',
            notes: clampString(appItem.notes || '', 2000),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, profilePath);
      }

      return {
        profile: initialProfile,
        internships: SEED_INTERNSHIPS,
        applications: SEED_APPLICATIONS,
      };
    }

    const rawProfile = profileSnap.data();
    const profile: StudentProfile = {
      fullName: String(rawProfile.fullName ?? DEFAULT_PROFILE.fullName),
      email: String(rawProfile.email ?? DEFAULT_PROFILE.email),
      university: String(rawProfile.university ?? DEFAULT_PROFILE.university),
      degree: String(rawProfile.degree ?? DEFAULT_PROFILE.degree),
      branch: (rawProfile.branch as BranchCode) ?? DEFAULT_PROFILE.branch,
      year: (Number(rawProfile.year) as AcademicYear) ?? DEFAULT_PROFILE.year,
      cgpa: Number(rawProfile.cgpa ?? DEFAULT_PROFILE.cgpa),
      backlogs: Number(rawProfile.backlogs ?? 0),
      skills: Array.isArray(rawProfile.skills)
        ? rawProfile.skills.map(String)
        : [],
      preferredModes: Array.isArray(rawProfile.preferredModes)
        ? (rawProfile.preferredModes as WorkMode[])
        : ['Remote'],
      targetRole: String(rawProfile.targetRole ?? ''),
      resumeUrl: String(rawProfile.resumeUrl ?? ''),
      githubUrl: String(rawProfile.githubUrl ?? ''),
      updatedAt: toIsoDate(rawProfile.updatedAt),
    };

    let internshipsSnap;
    try {
      const q = query(
        collection(db, 'users', uid, 'internships'),
        where('ownerId', '==', uid),
        limit(100)
      );
      internshipsSnap = await getDocs(q);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, internshipsPath);
    }

    const internships: Internship[] = internshipsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        company: String(data.company ?? ''),
        role: String(data.role ?? ''),
        location: String(data.location ?? ''),
        workMode: (data.workMode as WorkMode) ?? 'Hybrid',
        stipendMonthly: Number(data.stipendMonthly ?? 0),
        currency: String(data.currency ?? 'INR'),
        durationMonths: Number(data.durationMonths ?? 3),
        minCgpa: Number(data.minCgpa ?? 0),
        eligibleBranches: Array.isArray(data.eligibleBranches)
          ? (data.eligibleBranches as EligibleBranchOption[])
          : ['ALL'],
        eligibleYears: Array.isArray(data.eligibleYears)
          ? (data.eligibleYears.map(Number) as AcademicYear[])
          : [3],
        maxBacklogs: Number(data.maxBacklogs ?? 0),
        requiredSkills: Array.isArray(data.requiredSkills)
          ? data.requiredSkills.map(String)
          : [],
        deadline: String(data.deadline ?? ''),
        applyUrl: String(data.applyUrl ?? ''),
        description: String(data.description ?? ''),
        createdAt: toIsoDate(data.createdAt).split('T')[0],
      };
    });

    let applicationsSnap;
    try {
      const q = query(
        collection(db, 'users', uid, 'applications'),
        where('ownerId', '==', uid),
        limit(100)
      );
      applicationsSnap = await getDocs(q);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, applicationsPath);
    }

    const applications: ApplicationRecord[] = applicationsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        internshipId: String(data.internshipId ?? ''),
        company: String(data.company ?? ''),
        role: String(data.role ?? ''),
        status: (data.status as ApplicationStatus) ?? 'Applied',
        appliedDate: String(data.appliedDate ?? ''),
        interviewDate: data.interviewDate ? String(data.interviewDate) : undefined,
        notes: String(data.notes ?? ''),
        updatedAt: toIsoDate(data.updatedAt),
      };
    });

    return { profile, internships, applications };
  },

  async saveProfile(uid: string, profile: StudentProfile): Promise<StudentProfile> {
    const path = `users/${uid}/private/profile`;
    const ref = doc(db, 'users', uid, 'private', 'profile');
    try {
      await updateDoc(ref, {
        ...serializeProfileFields(uid, profile),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return { ...profile, updatedAt: new Date().toISOString() };
  },

  async createInternship(
    uid: string,
    payload: Omit<Internship, 'id' | 'createdAt'>
  ): Promise<Internship> {
    const id = `int-${Date.now()}`;
    const path = `users/${uid}/internships/${id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'internships', id), {
        ...serializeInternshipFields(uid, payload),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString().split('T')[0],
    };
  },

  async updateInternship(
    uid: string,
    id: string,
    payload: Omit<Internship, 'id' | 'createdAt'>
  ): Promise<void> {
    const path = `users/${uid}/internships/${id}`;
    try {
      const fields = serializeInternshipFields(uid, payload);
      const { ownerId: _omitOwner, ...updatable } = fields;
      await updateDoc(doc(db, 'users', uid, 'internships', id), {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteInternship(uid: string, id: string): Promise<void> {
    const path = `users/${uid}/internships/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'internships', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async createApplication(
    uid: string,
    payload: Omit<ApplicationRecord, 'id' | 'updatedAt'>
  ): Promise<ApplicationRecord> {
    const id = `app-${Date.now()}`;
    const path = `users/${uid}/applications/${id}`;
    const safeInternshipId = payload.internshipId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || id;
    try {
      await setDoc(doc(db, 'users', uid, 'applications', id), {
        ownerId: uid,
        internshipId: safeInternshipId,
        company: clampString(payload.company, 120),
        role: clampString(payload.role, 160),
        status: payload.status,
        appliedDate: payload.appliedDate.slice(0, 10),
        interviewDate: payload.interviewDate ? payload.interviewDate.slice(0, 10) : '',
        notes: clampString(payload.notes || '', 2000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return {
      ...payload,
      internshipId: safeInternshipId,
      id,
      updatedAt: new Date().toISOString(),
    };
  },

  async updateApplication(
    uid: string,
    id: string,
    updates: Partial<Omit<ApplicationRecord, 'id'>>
  ): Promise<void> {
    const path = `users/${uid}/applications/${id}`;
    try {
      const payload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (updates.status !== undefined) payload.status = updates.status;
      if (updates.company !== undefined)
        payload.company = clampString(updates.company, 120);
      if (updates.role !== undefined) payload.role = clampString(updates.role, 160);
      if (updates.appliedDate !== undefined)
        payload.appliedDate = updates.appliedDate.slice(0, 10);
      if ('interviewDate' in updates) {
        payload.interviewDate = updates.interviewDate
          ? updates.interviewDate.slice(0, 10)
          : '';
      }
      if (updates.notes !== undefined)
        payload.notes = clampString(updates.notes, 2000);

      await updateDoc(doc(db, 'users', uid, 'applications', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteApplication(uid: string, id: string): Promise<void> {
    const path = `users/${uid}/applications/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'applications', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async resetDemoData(
    uid: string,
    authName?: string | null,
    authEmail?: string | null
  ): Promise<{
    profile: StudentProfile;
    internships: Internship[];
    applications: ApplicationRecord[];
  }> {
    const path = `users/${uid}`;
    try {
      const [intSnap, appSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'users', uid, 'internships'),
            where('ownerId', '==', uid),
            limit(100)
          )
        ),
        getDocs(
          query(
            collection(db, 'users', uid, 'applications'),
            where('ownerId', '==', uid),
            limit(100)
          )
        ),
      ]);

      const batch = writeBatch(db);
      for (const d of intSnap.docs) batch.delete(d.ref);
      for (const d of appSnap.docs) batch.delete(d.ref);

      const initialProfile: StudentProfile = {
        ...DEFAULT_PROFILE,
        fullName:
          authName && authName.trim().length >= 2
            ? authName.trim()
            : DEFAULT_PROFILE.fullName,
        email:
          authEmail && authEmail.includes('@')
            ? authEmail
            : DEFAULT_PROFILE.email,
        updatedAt: new Date().toISOString(),
      };

      batch.update(doc(db, 'users', uid, 'private', 'profile'), {
        ...serializeProfileFields(uid, initialProfile),
        updatedAt: serverTimestamp(),
      });

      for (const item of SEED_INTERNSHIPS) {
        batch.set(doc(db, 'users', uid, 'internships', item.id), {
          ...serializeInternshipFields(uid, item),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const appItem of SEED_APPLICATIONS) {
        batch.set(doc(db, 'users', uid, 'applications', appItem.id), {
          ownerId: uid,
          internshipId: appItem.internshipId,
          company: clampString(appItem.company, 120),
          role: clampString(appItem.role, 160),
          status: appItem.status,
          appliedDate: appItem.appliedDate.slice(0, 10),
          interviewDate: appItem.interviewDate
            ? appItem.interviewDate.slice(0, 10)
            : '',
          notes: clampString(appItem.notes || '', 2000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      return {
        profile: initialProfile,
        internships: SEED_INTERNSHIPS,
        applications: SEED_APPLICATIONS,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
};
