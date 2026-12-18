import React from 'react';
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  ApplicationRecord,
  ApplicationStatus,
  EligibilityTier,
  Internship,
  NavPage,
  StudentProfile,
} from '../types';
import {
  evaluateEligibility,
  formatCurrency,
  getDeadlineInfo,
} from '../utils/eligibility';
import { ApplicationPipelineChart, EligibilityDonutChart } from './DashboardCharts';
import { DeadlineIndicator, EligibilityIndicator } from './StatusBadge';

interface DashboardViewProps {
  profile: StudentProfile;
  internships: Internship[];
  applications: ApplicationRecord[];
  onNavigate: (page: NavPage) => void;
  onFilterInternshipsByTier: (tier: EligibilityTier) => void;
  onFilterApplicationsByStage: (stage: ApplicationStatus) => void;
  onOpenAddInternship: () => void;
  onQuickApply: (internship: Internship) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  internships,
  applications,
  onNavigate,
  onFilterInternshipsByTier,
  onFilterApplicationsByStage,
  onOpenAddInternship,
  onQuickApply,
}) => {
  const evaluated = internships.map((item) => ({
    internship: item,
    eligibility: evaluateEligibility(profile, item),
    deadline: getDeadlineInfo(item.deadline),
  }));

  const eligibleCount = evaluated.filter(
    (e) => e.eligibility.tier === 'Eligible'
  ).length;
  const almostCount = evaluated.filter(
    (e) => e.eligibility.tier === 'Almost Eligible'
  ).length;
  const notEligibleCount = evaluated.filter(
    (e) => e.eligibility.tier === 'Not Eligible'
  ).length;

  const avgSkillMatch =
    evaluated.length > 0
      ? Math.round(
          evaluated.reduce((acc, e) => acc + e.eligibility.skillMatchPercent, 0) /
            evaluated.length
        )
      : 0;

  const activeApps = applications.filter(
    (a) => a.status !== 'Rejected' && a.status !== 'Saved'
  ).length;

  const stageCounts: Record<ApplicationStatus, number> = {
    Saved: 0,
    Applied: 0,
    Assessment: 0,
    Interview: 0,
    Offer: 0,
    Rejected: 0,
  };
  for (const app of applications) {
    stageCounts[app.status] = (stageCounts[app.status] || 0) + 1;
  }

  const urgentDeadlines = evaluated
    .filter(
      (e) =>
        e.deadline.urgency === 'Critical' ||
        e.deadline.urgency === 'Upcoming' ||
        e.deadline.urgency === 'Overdue'
    )
    .sort((a, b) => a.deadline.daysRemaining - b.deadline.daysRemaining)
    .slice(0, 5);

  const recentInternships = [...evaluated]
    .sort((a, b) => b.internship.createdAt.localeCompare(a.internship.createdAt))
    .slice(0, 5);

  const appliedInternshipIds = new Set(applications.map((a) => a.internshipId));

  return (
    <div className="animate-page-enter space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
              Academic Cycle Overview
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
              Welcome back, {profile.fullName.split(' ')[0]}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              You meet full eligibility criteria for{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                {eligibleCount} of {internships.length}
              </span>{' '}
              tracked internships at{' '}
              <span className="font-mono font-medium text-violet-700 tabular-nums">
                {profile.cgpa.toFixed(2)} CGPA
              </span>
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('eligibility')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-violet-600"
            >
              <Sparkles className="h-4 w-4 text-violet-600" />
              Run Eligibility Check
            </button>
            <button
              type="button"
              onClick={onOpenAddInternship}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-violet-600"
            >
              <Plus className="h-4 w-4" />
              Add Internship
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onFilterInternshipsByTier('Eligible')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-all duration-150 hover:border-violet-300 focus-visible:outline-2 focus-visible:outline-violet-600"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Eligible Roles
            </span>
            <CheckCircle2 className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {eligibleCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            +{almostCount} almost eligible · {internships.length} total
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('applications')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-all duration-150 hover:border-violet-300 focus-visible:outline-2 focus-visible:outline-violet-600"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Active Applications
            </span>
            <FolderKanban className="h-4 w-4 text-[#0B1437]" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {activeApps}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {stageCounts.Interview} interviews · {stageCounts.Offer} offers
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('deadlines')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-all duration-150 hover:border-violet-300 focus-visible:outline-2 focus-visible:outline-violet-600"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Urgent Deadlines
            </span>
            <CalendarClock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {
              evaluated.filter(
                (e) =>
                  e.deadline.daysRemaining >= 0 && e.deadline.daysRemaining <= 7
              ).length
            }
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Due within 7 days ·{' '}
            {evaluated.filter((e) => e.deadline.urgency === 'Overdue').length}{' '}
            overdue
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-all duration-150 hover:border-violet-300 focus-visible:outline-2 focus-visible:outline-violet-600"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Avg. Skill Match
            </span>
            <Briefcase className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {avgSkillMatch}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {profile.skills.length} verified skills in profile
          </p>
        </button>
      </section>

      {/* Analytics Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EligibilityDonutChart
          eligible={eligibleCount}
          almost={almostCount}
          notEligible={notEligibleCount}
          onFilterSelect={onFilterInternshipsByTier}
        />
        <ApplicationPipelineChart
          counts={stageCounts}
          onStageClick={onFilterApplicationsByStage}
        />
      </section>

      {/* Recent Internships + Deadline Alerts */}
      <section className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-3">
        {/* Recent Internships */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Recent Internships
              </h3>
              <p className="text-xs text-slate-500">
                Latest roles evaluated against your academic & skill profile
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('internships')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-800 whitespace-nowrap"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentInternships.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                No internships added yet
              </p>
              <button
                type="button"
                onClick={onOpenAddInternship}
                className="mt-3 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
              >
                Add First Internship
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentInternships.map(({ internship, eligibility, deadline }) => {
                const alreadyTracked = appliedInternshipIds.has(internship.id);
                return (
                  <div
                    key={internship.id}
                    className="flex flex-col justify-between gap-3 px-6 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <p className="font-display text-sm font-semibold text-slate-900 truncate">
                          {internship.company} — {internship.role}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        {internship.location} · {internship.workMode} ·{' '}
                        {formatCurrency(
                          internship.stipendMonthly,
                          internship.currency
                        )}{' '}
                        · Min {internship.minCgpa.toFixed(1)} CGPA ·{' '}
                        {eligibility.skillMatchPercent}% skill fit
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
                      <div className="flex flex-col items-start sm:items-end gap-1">
                        <EligibilityIndicator tier={eligibility.tier} />
                        <DeadlineIndicator
                          urgency={deadline.urgency}
                          label={deadline.relativeLabel}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={alreadyTracked}
                        onClick={() => onQuickApply(internship)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          alreadyTracked
                            ? 'bg-slate-100 text-slate-500 cursor-default'
                            : 'bg-[#0B1437] text-white hover:bg-violet-600'
                        }`}
                      >
                        {alreadyTracked ? 'Tracked' : 'Track'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Deadline Alerts */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Deadline Alerts
              </h3>
              <p className="text-xs text-slate-500">
                Sorted by nearest submission cutoff
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('deadlines')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-800 whitespace-nowrap"
            >
              Timeline <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {urgentDeadlines.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                No urgent deadlines this week
              </p>
              <p className="mt-1 text-xs text-slate-500">
                All open applications have more than 7 days remaining.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {urgentDeadlines.map(({ internship, deadline, eligibility }) => (
                <div
                  key={internship.id}
                  className="flex items-start justify-between gap-3 px-6 py-3.5 transition-colors hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {internship.company}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {internship.role}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <DeadlineIndicator
                        urgency={deadline.urgency}
                        label={deadline.relativeLabel}
                      />
                      <span className="text-xs text-slate-300">·</span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {deadline.formattedDate}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 pt-0.5">
                    <EligibilityIndicator tier={eligibility.tier} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
