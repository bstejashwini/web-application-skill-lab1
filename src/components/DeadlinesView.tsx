import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Pencil,
} from 'lucide-react';
import {
  ApplicationRecord,
  DeadlineUrgency,
  Internship,
  StudentProfile,
} from '../types';
import {
  evaluateEligibility,
  formatCurrency,
  getDeadlineInfo,
} from '../utils/eligibility';
import {
  ApplicationStageIndicator,
  DeadlineIndicator,
  EligibilityIndicator,
} from './StatusBadge';

interface DeadlinesViewProps {
  profile: StudentProfile;
  internships: Internship[];
  applications: ApplicationRecord[];
  onQuickApply: (internship: Internship) => void;
  onEditInternship: (internship: Internship) => void;
}

const BUCKET_META: {
  urgency: DeadlineUrgency;
  title: string;
  description: string;
}[] = [
  {
    urgency: 'Critical',
    title: 'Critical — Due Within 3 Days',
    description: 'Immediate action required to avoid missing portal cutoffs.',
  },
  {
    urgency: 'Upcoming',
    title: 'Upcoming — Due Within 4 to 7 Days',
    description: 'Prepare tailored resumes and referral outreach this week.',
  },
  {
    urgency: 'Open',
    title: 'Open Window — 8+ Days Remaining',
    description: 'Healthy runway to upskill or complete portfolio projects.',
  },
  {
    urgency: 'Overdue',
    title: 'Closed / Past Deadline',
    description: 'Submission window has elapsed; update deadline if extended.',
  },
];

export const DeadlinesView: React.FC<DeadlinesViewProps> = ({
  profile,
  internships,
  applications,
  onQuickApply,
  onEditInternship,
}) => {
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [hideSubmitted, setHideSubmitted] = useState(false);

  const appMap = useMemo(() => {
    const map = new Map<string, ApplicationRecord>();
    for (const app of applications) {
      map.set(app.internshipId, app);
    }
    return map;
  }, [applications]);

  const items = useMemo(() => {
    return internships
      .map((item) => {
        const deadline = getDeadlineInfo(item.deadline);
        const eligibility = evaluateEligibility(profile, item);
        const application = appMap.get(item.id);
        return { internship: item, deadline, eligibility, application };
      })
      .filter((entry) => {
        if (onlyEligible && entry.eligibility.tier !== 'Eligible') return false;
        if (
          hideSubmitted &&
          entry.application &&
          entry.application.status !== 'Saved'
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.deadline.daysRemaining - b.deadline.daysRemaining);
  }, [internships, profile, appMap, onlyEligible, hideSubmitted]);

  const criticalCount = items.filter(
    (i) => i.deadline.urgency === 'Critical'
  ).length;
  const upcomingCount = items.filter(
    (i) => i.deadline.urgency === 'Upcoming'
  ).length;

  return (
    <div className="animate-page-enter space-y-6">
      {/* Alert Banner + Filter Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              {criticalCount > 0 ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <CalendarClock className="h-5 w-5" />
              )}
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Automatic Deadline Radar
              </h2>
              <p className="text-sm text-slate-600 tabular-nums">
                {criticalCount} critical (≤3 days) and {upcomingCount} upcoming
                (4–7 days) deadlines calculated from today&apos;s date.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={onlyEligible}
                onChange={(e) => setOnlyEligible(e.target.checked)}
                className="rounded accent-violet-600"
              />
              Eligible only
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={hideSubmitted}
                onChange={(e) => setHideSubmitted(e.target.checked)}
                className="rounded accent-violet-600"
              />
              Hide already applied
            </label>
          </div>
        </div>
      </div>

      {/* Grouped Deadline Buckets */}
      {items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
          <p className="mt-3 font-display text-base font-semibold text-slate-900">
            No deadlines match these filters
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Adjust the filter checkboxes above or add new internship deadlines.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {BUCKET_META.map((bucket) => {
            const bucketItems = items.filter(
              (i) => i.deadline.urgency === bucket.urgency
            );
            if (bucketItems.length === 0) return null;

            return (
              <section
                key={bucket.urgency}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-3.5">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      {bucket.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {bucket.description}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    {bucketItems.length} role{bucketItems.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {bucketItems.map(
                    ({ internship, deadline, eligibility, application }) => (
                      <div
                        key={internship.id}
                        className="flex flex-col justify-between gap-4 px-6 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <p className="font-display text-sm font-bold text-slate-900">
                              {internship.company}
                            </p>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <p className="text-sm text-slate-700">
                              {internship.role}
                            </p>
                          </div>
                          <p className="text-xs text-slate-500 tabular-nums">
                            Cutoff:{' '}
                            <span className="font-mono font-medium text-slate-700">
                              {deadline.formattedDate}
                            </span>{' '}
                            · {internship.workMode} ·{' '}
                            {formatCurrency(
                              internship.stipendMonthly,
                              internship.currency
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 shrink-0">
                          <DeadlineIndicator
                            urgency={deadline.urgency}
                            label={deadline.relativeLabel}
                          />
                          <EligibilityIndicator tier={eligibility.tier} />

                          {application ? (
                            <ApplicationStageIndicator
                              status={application.status}
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => onQuickApply(internship)}
                              className="rounded-lg bg-[#0B1437] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-violet-600 whitespace-nowrap"
                            >
                              Mark Applied
                            </button>
                          )}

                          <div className="flex items-center gap-1.5">
                            {internship.applyUrl && (
                              <a
                                href={internship.applyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open ${internship.company} portal`}
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => onEditInternship(internship)}
                              aria-label={`Edit ${internship.company} deadline`}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-violet-700"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
