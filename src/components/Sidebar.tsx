import React from 'react';
import {
  Briefcase,
  CalendarClock,
  CheckSquare,
  Cloud,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogIn,
  LogOut,
  RotateCcw,
  UserCircle2,
  X,
} from 'lucide-react';
import { User } from '../firebase';
import { NavPage, StudentProfile } from '../types';
import { SHORT_BRANCH_LABELS, YEAR_LABELS } from '../utils/eligibility';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  profile: StudentProfile;
  urgentDeadlineCount: number;
  eligibleCount: number;
  activeApplicationCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onResetDemo: () => void;
  authUser: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: {
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'profile', label: 'Student Profile', icon: UserCircle2 },
  { id: 'internships', label: 'Internships', icon: Briefcase },
  { id: 'eligibility', label: 'Eligibility Checker', icon: CheckSquare },
  { id: 'applications', label: 'Applications', icon: FolderKanban },
  { id: 'deadlines', label: 'Deadlines', icon: CalendarClock },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  profile,
  urgentDeadlineCount,
  eligibleCount,
  activeApplicationCount,
  mobileOpen,
  onCloseMobile,
  onResetDemo,
  authUser,
  authReady,
  onSignIn,
  onSignOut,
}) => {
  const getCount = (id: NavPage): number | null => {
    if (id === 'deadlines' && urgentDeadlineCount > 0) return urgentDeadlineCount;
    if (id === 'internships') return eligibleCount;
    if (id === 'applications' && activeApplicationCount > 0)
      return activeApplicationCount;
    return null;
  };

  const handleSelect = (id: NavPage) => {
    onNavigate(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1437] text-slate-200">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-violet-400"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-600 text-white shadow-sm shadow-violet-950/50">
            <Compass className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            InternTrack
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          const count = getCount(item.id);
          const isUrgent = item.id === 'deadlines' && urgentDeadlineCount > 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`group flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-violet-400 ${
                isActive
                  ? 'bg-violet-600 text-white shadow-sm shadow-violet-950/40'
                  : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-400 group-hover:text-violet-300'
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive
                      ? 'text-violet-100'
                      : isUrgent
                        ? 'font-semibold text-amber-300'
                        : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Cloud Auth & Student Summary Footer */}
      <div className="border-t border-white/10 p-4 space-y-2.5">
        <button
          type="button"
          onClick={() => handleSelect('profile')}
          className="flex w-full items-center gap-3 rounded-lg bg-white/[0.06] p-3 text-left transition-colors hover:bg-white/[0.1] focus-visible:outline-2 focus-visible:outline-violet-400"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/25 font-display text-sm font-bold text-violet-200">
            {profile.fullName
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')
              .toUpperCase() || 'ST'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {profile.fullName}
            </p>
            <p className="truncate text-xs text-slate-300 tabular-nums">
              {SHORT_BRANCH_LABELS[profile.branch]} · {YEAR_LABELS[profile.year]} ·{' '}
              {profile.cgpa.toFixed(2)} CGPA
            </p>
          </div>
        </button>

        {authReady && authUser ? (
          <div className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5 space-y-2">
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <Cloud className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate font-medium">
                Synced · {authUser.email}
              </span>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={!authReady}
            onClick={onSignIn}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500 disabled:opacity-50"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Sign in with Google</span>
          </button>
        )}

        <button
          type="button"
          onClick={onResetDemo}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Sample Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw] animate-slide-right">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
