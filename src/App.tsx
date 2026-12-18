import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { ApplicationsView } from './components/ApplicationsView';
import { DashboardView } from './components/DashboardView';
import { DeadlinesView } from './components/DeadlinesView';
import { EligibilityCheckerView } from './components/EligibilityCheckerView';
import { InternshipModal } from './components/InternshipModal';
import { InternshipsView } from './components/InternshipsView';
import { Sidebar } from './components/Sidebar';
import { StudentProfileView } from './components/StudentProfileView';
import { ToastContainer } from './components/ToastContainer';
import {
  auth,
  googleProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from './firebase';
import { firestoreService } from './services/firestoreService';
import { storageService } from './services/storageService';
import {
  ApplicationRecord,
  ApplicationStatus,
  EligibilityTier,
  Internship,
  NavPage,
  StudentProfile,
  ToastMessage,
} from './types';
import { evaluateEligibility, getDeadlineInfo } from './utils/eligibility';

const PAGE_TITLES: Record<NavPage, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of eligibility, active pipeline, and submission alerts',
  },
  profile: {
    title: 'Student Profile',
    subtitle: 'Academic credentials, verified skills, and target preferences',
  },
  internships: {
    title: 'Internships',
    subtitle: 'Browse, filter, and manage tracked internship opportunities',
  },
  eligibility: {
    title: 'Eligibility Checker',
    subtitle: 'Criteria-by-criteria verification and What-If simulator',
  },
  applications: {
    title: 'Applications',
    subtitle: 'Track submissions, assessments, interviews, and offers',
  },
  deadlines: {
    title: 'Deadlines',
    subtitle: 'Automatic countdowns and prioritized submission windows',
  },
};

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Auth & Cloud Sync state
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);

  const [profile, setProfile] = useState<StudentProfile>(() =>
    storageService.loadProfile()
  );
  const [internships, setInternships] = useState<Internship[]>(() =>
    storageService.loadInternships()
  );
  const [applications, setApplications] = useState<ApplicationRecord[]>(() =>
    storageService.loadApplications()
  );

  // Cross-page drill-down filters
  const [internshipTierFilter, setInternshipTierFilter] = useState<
    EligibilityTier | 'ALL'
  >('ALL');
  const [applicationStageFilter, setApplicationStageFilter] = useState<
    ApplicationStatus | 'ALL'
  >('ALL');

  // Internship add/edit modal state
  const [internshipModalOpen, setInternshipModalOpen] = useState(false);
  const [editingInternship, setEditingInternship] = useState<Internship | null>(
    null
  );

  // Reset confirmation modal state
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Auth readiness listener + Firestore hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!authUser) {
      setProfile(storageService.loadProfile());
      setInternships(storageService.loadInternships());
      setApplications(storageService.loadApplications());
      return;
    }

    let cancelled = false;
    const syncWorkspace = async () => {
      setCloudLoading(true);
      try {
        const cloudData = await firestoreService.loadOrSeedUserWorkspace(
          authUser.uid,
          authUser.displayName,
          authUser.email
        );
        if (!cancelled) {
          setProfile(cloudData.profile);
          setInternships(cloudData.internships);
          setApplications(cloudData.applications);
        }
      } catch (err) {
        if (!cancelled) {
          showToast(
            'error',
            'Cloud sync failed',
            err instanceof Error ? err.message : 'Could not load Firestore data.'
          );
        }
      } finally {
        if (!cancelled) setCloudLoading(false);
      }
    };

    syncWorkspace();
    return () => {
      cancelled = true;
    };
  }, [authReady, authUser, showToast]);

  const handleSignIn = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      showToast(
        'success',
        'Signed in with Google',
        `Syncing workspace for ${result.user.email ?? result.user.displayName}.`
      );
    } catch (err) {
      showToast(
        'error',
        'Sign-in failed',
        err instanceof Error ? err.message : 'Popup closed or blocked.'
      );
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('info', 'Signed out', 'Switched to local browser storage.');
    } catch (err) {
      showToast(
        'error',
        'Sign-out error',
        err instanceof Error ? err.message : 'Unable to sign out.'
      );
    }
  };

  // Derived sidebar badges
  const { eligibleCount, urgentDeadlineCount, activeApplicationCount } =
    useMemo(() => {
      let eligible = 0;
      let urgent = 0;
      for (const item of internships) {
        if (evaluateEligibility(profile, item).tier === 'Eligible') {
          eligible += 1;
        }
        const dl = getDeadlineInfo(item.deadline);
        if (dl.daysRemaining >= 0 && dl.daysRemaining <= 7) {
          urgent += 1;
        }
      }
      const activeApps = applications.filter(
        (a) => a.status !== 'Rejected' && a.status !== 'Saved'
      ).length;
      return {
        eligibleCount: eligible,
        urgentDeadlineCount: urgent,
        activeApplicationCount: activeApps,
      };
    }, [profile, internships, applications]);

  // CRUD Handlers (Firestore when authenticated, localStorage when signed out)
  const handleSaveProfile = async (updated: StudentProfile) => {
    if (authUser) {
      try {
        const saved = await firestoreService.saveProfile(authUser.uid, updated);
        setProfile(saved);
        showToast(
          'success',
          'Profile saved to cloud',
          'Eligibility scores recalculated across all internships.'
        );
      } catch (err) {
        showToast(
          'error',
          'Could not save profile',
          err instanceof Error ? err.message : 'Firestore write error.'
        );
      }
      return;
    }

    const saved = storageService.saveProfile(updated);
    setProfile(saved);
    showToast(
      'success',
      'Profile saved',
      'Eligibility scores recalculated across all internships.'
    );
  };

  const handleSaveInternship = async (
    payload: Omit<Internship, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (authUser) {
      try {
        if (existingId) {
          await firestoreService.updateInternship(
            authUser.uid,
            existingId,
            payload
          );
          setInternships((prev) =>
            prev.map((item) =>
              item.id === existingId ? { ...item, ...payload } : item
            )
          );
          showToast(
            'success',
            'Internship updated',
            `${payload.company} — ${payload.role} synced to cloud.`
          );
        } else {
          const created = await firestoreService.createInternship(
            authUser.uid,
            payload
          );
          setInternships((prev) => [created, ...prev]);
          showToast(
            'success',
            'Internship added',
            `${payload.company} — ${payload.role} saved to cloud.`
          );
        }
        setInternshipModalOpen(false);
        setEditingInternship(null);
      } catch (err) {
        showToast(
          'error',
          'Could not save internship',
          err instanceof Error ? err.message : 'Firestore write error.'
        );
      }
      return;
    }

    if (existingId) {
      const next = internships.map((item) =>
        item.id === existingId ? { ...item, ...payload } : item
      );
      setInternships(storageService.saveInternships(next));
      showToast(
        'success',
        'Internship updated',
        `${payload.company} — ${payload.role} saved.`
      );
    } else {
      const created: Internship = {
        ...payload,
        id: `int-${Date.now()}`,
        createdAt: new Date().toISOString().split('T')[0],
      };
      const next = [created, ...internships];
      setInternships(storageService.saveInternships(next));
      showToast(
        'success',
        'Internship added',
        `${payload.company} — ${payload.role} added to tracker.`
      );
    }
    setInternshipModalOpen(false);
    setEditingInternship(null);
  };

  const handleDeleteInternship = async (id: string) => {
    const target = internships.find((i) => i.id === id);
    if (authUser) {
      try {
        await firestoreService.deleteInternship(authUser.uid, id);
        setInternships((prev) => prev.filter((i) => i.id !== id));
        showToast(
          'info',
          'Internship removed',
          target ? `${target.company} removed from cloud.` : undefined
        );
      } catch (err) {
        showToast(
          'error',
          'Could not delete internship',
          err instanceof Error ? err.message : 'Firestore delete error.'
        );
      }
      return;
    }

    const nextInternships = internships.filter((i) => i.id !== id);
    setInternships(storageService.saveInternships(nextInternships));
    showToast(
      'info',
      'Internship removed',
      target ? `${target.company} removed from list.` : undefined
    );
  };

  const handleQuickApply = async (internship: Internship) => {
    const existing = applications.find(
      (a) => a.internshipId === internship.id
    );
    if (existing) {
      showToast(
        'info',
        'Already tracked',
        `${internship.company} is already in ${existing.status}.`
      );
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    const payload: Omit<ApplicationRecord, 'id' | 'updatedAt'> = {
      internshipId: internship.id,
      company: internship.company,
      role: internship.role,
      status: 'Applied',
      appliedDate: today,
      notes: `Tracked from InternTrack (${internship.workMode}, ${internship.location}).`,
    };

    if (authUser) {
      try {
        const created = await firestoreService.createApplication(
          authUser.uid,
          payload
        );
        setApplications((prev) => [created, ...prev]);
        showToast(
          'success',
          'Application tracked',
          `${internship.company} marked as Applied.`
        );
      } catch (err) {
        showToast(
          'error',
          'Could not track application',
          err instanceof Error ? err.message : 'Firestore write error.'
        );
      }
      return;
    }

    const created: ApplicationRecord = {
      ...payload,
      id: `app-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    const next = [created, ...applications];
    setApplications(storageService.saveApplications(next));
    showToast(
      'success',
      'Application tracked',
      `${internship.company} marked as Applied.`
    );
  };

  const handleAddApplication = async (
    payload: Omit<ApplicationRecord, 'id' | 'updatedAt'>
  ) => {
    if (authUser) {
      try {
        const created = await firestoreService.createApplication(
          authUser.uid,
          payload
        );
        setApplications((prev) => [created, ...prev]);
        showToast(
          'success',
          'Application logged',
          `${payload.company} added under ${payload.status}.`
        );
      } catch (err) {
        showToast(
          'error',
          'Could not log application',
          err instanceof Error ? err.message : 'Firestore write error.'
        );
      }
      return;
    }

    const created: ApplicationRecord = {
      ...payload,
      id: `app-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    const next = [created, ...applications];
    setApplications(storageService.saveApplications(next));
    showToast(
      'success',
      'Application logged',
      `${payload.company} added under ${payload.status}.`
    );
  };

  const handleUpdateApplication = async (
    id: string,
    updates: Partial<Omit<ApplicationRecord, 'id'>>
  ) => {
    if (authUser) {
      try {
        await firestoreService.updateApplication(authUser.uid, id, updates);
        setApplications((prev) =>
          prev.map((app) =>
            app.id === id
              ? { ...app, ...updates, updatedAt: new Date().toISOString() }
              : app
          )
        );
        showToast('success', 'Application updated');
      } catch (err) {
        showToast(
          'error',
          'Could not update application',
          err instanceof Error ? err.message : 'Firestore update error.'
        );
      }
      return;
    }

    const next = applications.map((app) =>
      app.id === id
        ? { ...app, ...updates, updatedAt: new Date().toISOString() }
        : app
    );
    setApplications(storageService.saveApplications(next));
    showToast('success', 'Application updated');
  };

  const handleDeleteApplication = async (id: string) => {
    if (authUser) {
      try {
        await firestoreService.deleteApplication(authUser.uid, id);
        setApplications((prev) => prev.filter((a) => a.id !== id));
        showToast('info', 'Application removed');
      } catch (err) {
        showToast(
          'error',
          'Could not delete application',
          err instanceof Error ? err.message : 'Firestore delete error.'
        );
      }
      return;
    }

    const next = applications.filter((a) => a.id !== id);
    setApplications(storageService.saveApplications(next));
    showToast('info', 'Application removed');
  };

  const handleConfirmResetDemo = async () => {
    if (authUser) {
      setCloudLoading(true);
      try {
        const fresh = await firestoreService.resetDemoData(
          authUser.uid,
          authUser.displayName,
          authUser.email
        );
        setProfile(fresh.profile);
        setInternships(fresh.internships);
        setApplications(fresh.applications);
        setInternshipTierFilter('ALL');
        setApplicationStageFilter('ALL');
        setResetConfirmOpen(false);
        showToast(
          'info',
          'Cloud workspace reset',
          'Sample internships, profile, and applications restored.'
        );
      } catch (err) {
        showToast(
          'error',
          'Reset failed',
          err instanceof Error ? err.message : 'Firestore error.'
        );
      } finally {
        setCloudLoading(false);
      }
      return;
    }

    const fresh = storageService.resetToDemo();
    setProfile(fresh.profile);
    setInternships(fresh.internships);
    setApplications(fresh.applications);
    setInternshipTierFilter('ALL');
    setApplicationStageFilter('ALL');
    setResetConfirmOpen(false);
    showToast(
      'info',
      'Sample data restored',
      'Profile, internships, and applications reset to defaults.'
    );
  };

  const pageMeta = PAGE_TITLES[activePage];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        profile={profile}
        urgentDeadlineCount={urgentDeadlineCount}
        eligibleCount={eligibleCount}
        activeApplicationCount={activeApplicationCount}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onResetDemo={() => setResetConfirmOpen(true)}
        authUser={authUser}
        authReady={authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Title/Context — 1 Primary Action */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur-xs sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display truncate text-lg font-bold text-slate-900 sm:text-xl">
                {pageMeta.title}
              </h1>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingInternship(null);
                setInternshipModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1437] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-600 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-violet-600"
            >
              <Plus className="h-4 w-4" />
              <span>New Internship</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8">
          {cloudLoading ? (
            <div className="space-y-6">
              <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
              <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
            </div>
          ) : (
            <>
              {activePage === 'dashboard' && (
                <DashboardView
                  profile={profile}
                  internships={internships}
                  applications={applications}
                  onNavigate={setActivePage}
                  onFilterInternshipsByTier={(tier) => {
                    setInternshipTierFilter(tier);
                    setActivePage('internships');
                  }}
                  onFilterApplicationsByStage={(stage) => {
                    setApplicationStageFilter(stage);
                    setActivePage('applications');
                  }}
                  onOpenAddInternship={() => {
                    setEditingInternship(null);
                    setInternshipModalOpen(true);
                  }}
                  onQuickApply={handleQuickApply}
                />
              )}

              {activePage === 'profile' && (
                <StudentProfileView
                  profile={profile}
                  eligibleCount={eligibleCount}
                  totalInternships={internships.length}
                  onSaveProfile={handleSaveProfile}
                  onShowToast={showToast}
                />
              )}

              {activePage === 'internships' && (
                <InternshipsView
                  profile={profile}
                  internships={internships}
                  applications={applications}
                  initialTierFilter={internshipTierFilter}
                  onClearInitialTierFilter={() => setInternshipTierFilter('ALL')}
                  onAddClick={() => {
                    setEditingInternship(null);
                    setInternshipModalOpen(true);
                  }}
                  onEditClick={(item) => {
                    setEditingInternship(item);
                    setInternshipModalOpen(true);
                  }}
                  onDelete={handleDeleteInternship}
                  onQuickApply={handleQuickApply}
                />
              )}

              {activePage === 'eligibility' && (
                <EligibilityCheckerView
                  profile={profile}
                  internships={internships}
                  onApplyProfileChanges={(updated) => {
                    handleSaveProfile(updated);
                    setActivePage('profile');
                  }}
                  onQuickApply={handleQuickApply}
                />
              )}

              {activePage === 'applications' && (
                <ApplicationsView
                  applications={applications}
                  internships={internships}
                  initialStageFilter={applicationStageFilter}
                  onClearInitialStageFilter={() =>
                    setApplicationStageFilter('ALL')
                  }
                  onAddApplication={handleAddApplication}
                  onUpdateApplication={handleUpdateApplication}
                  onDeleteApplication={handleDeleteApplication}
                />
              )}

              {activePage === 'deadlines' && (
                <DeadlinesView
                  profile={profile}
                  internships={internships}
                  applications={applications}
                  onQuickApply={handleQuickApply}
                  onEditInternship={(item) => {
                    setEditingInternship(item);
                    setInternshipModalOpen(true);
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      <InternshipModal
        isOpen={internshipModalOpen}
        initialData={editingInternship}
        onClose={() => {
          setInternshipModalOpen(false);
          setEditingInternship(null);
        }}
        onSave={handleSaveInternship}
      />

      {resetConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm reset sample data"
        >
          <div className="animate-fade-scale w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Reset to Sample Data?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              This will restore the default student profile, sample internships,
              and initial applications, replacing your current{' '}
              {authUser ? 'cloud' : 'local'} records.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResetDemo}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Reset Data
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
