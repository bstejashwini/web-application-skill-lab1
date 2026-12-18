import React, { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ApplicationRecord,
  EligibilityTier,
  Internship,
  StudentProfile,
  WorkMode,
} from '../types';
import {
  evaluateEligibility,
  formatCurrency,
  getDeadlineInfo,
  SHORT_BRANCH_LABELS,
  YEAR_LABELS,
} from '../utils/eligibility';
import {
  ApplicationStageIndicator,
  DeadlineIndicator,
  EligibilityIndicator,
} from './StatusBadge';

interface InternshipsViewProps {
  profile: StudentProfile;
  internships: Internship[];
  applications: ApplicationRecord[];
  initialTierFilter: EligibilityTier | 'ALL';
  onClearInitialTierFilter: () => void;
  onAddClick: () => void;
  onEditClick: (internship: Internship) => void;
  onDelete: (id: string) => void;
  onQuickApply: (internship: Internship) => void;
}

type SortKey = 'deadline' | 'fit' | 'stipend' | 'cgpa';

export const InternshipsView: React.FC<InternshipsViewProps> = ({
  profile,
  internships,
  applications,
  initialTierFilter,
  onClearInitialTierFilter,
  onAddClick,
  onEditClick,
  onDelete,
  onQuickApply,
}) => {
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<EligibilityTier | 'ALL'>(
    initialTierFilter
  );
  const [modeFilter, setModeFilter] = useState<WorkMode | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('deadline');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const appByInternshipId = useMemo(() => {
    const map = new Map<string, ApplicationRecord>();
    for (const app of applications) {
      map.set(app.internshipId, app);
    }
    return map;
  }, [applications]);

  const enriched = useMemo(() => {
    return internships.map((item) => ({
      internship: item,
      eligibility: evaluateEligibility(profile, item),
      deadline: getDeadlineInfo(item.deadline),
    }));
  }, [internships, profile]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched
      .filter(({ internship, eligibility }) => {
        if (tierFilter !== 'ALL' && eligibility.tier !== tierFilter) return false;
        if (modeFilter !== 'ALL' && internship.workMode !== modeFilter)
          return false;
        if (q) {
          const haystack = [
            internship.company,
            internship.role,
            internship.location,
            ...internship.requiredSkills,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'deadline') {
          return a.deadline.daysRemaining - b.deadline.daysRemaining;
        }
        if (sortBy === 'fit') {
          return b.eligibility.fitScore - a.eligibility.fitScore;
        }
        if (sortBy === 'stipend') {
          return b.internship.stipendMonthly - a.internship.stipendMonthly;
        }
        return a.internship.minCgpa - b.internship.minCgpa;
      });
  }, [enriched, search, tierFilter, modeFilter, sortBy]);

  const handleTierSelect = (next: EligibilityTier | 'ALL') => {
    setTierFilter(next);
    if (initialTierFilter !== 'ALL') {
      onClearInitialTierFilter();
    }
  };

  return (
    <div className="animate-page-enter space-y-6">
      {/* Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, role, location, or skill (e.g. Stripe, React, Python)..."
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <select
              aria-label="Filter by work mode"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as WorkMode | 'ALL')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 focus:border-violet-600 focus:outline-none"
            >
              <option value="ALL">All Modes</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="On-site">On-site</option>
            </select>

            <select
              aria-label="Sort internships"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 focus:border-violet-600 focus:outline-none"
            >
              <option value="deadline">Sort: Earliest Deadline</option>
              <option value="fit">Sort: Highest Fit Score</option>
              <option value="stipend">Sort: Highest Stipend</option>
              <option value="cgpa">Sort: Lowest CGPA Cutoff</option>
            </select>

            <button
              type="button"
              onClick={onAddClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Add Internship
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['ALL', 'Eligible', 'Almost Eligible', 'Not Eligible'] as const).map(
              (tier) => {
                const active = tierFilter === tier;
                const count =
                  tier === 'ALL'
                    ? enriched.length
                    : enriched.filter((e) => e.eligibility.tier === tier).length;

                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => handleTierSelect(tier)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tier === 'ALL' ? 'All Roles' : tier} ({count})
                  </button>
                );
              }
            )}
          </div>

          <p className="text-xs text-slate-500 tabular-nums">
            Showing {filtered.length} of {internships.length} internships
          </p>
        </div>
      </div>

      {/* Results List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No matching internships found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search query or switching eligibility filters, or add a new opportunity.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setTierFilter('ALL');
                setModeFilter('ALL');
              }}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear Filters
            </button>
            <button
              type="button"
              onClick={onAddClick}
              className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
            >
              Add Internship
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map(({ internship, eligibility, deadline }) => {
            const existingApp = appByInternshipId.get(internship.id);
            const isConfirmingDelete = confirmDeleteId === internship.id;

            return (
              <article
                key={internship.id}
                className="rounded-xl border border-slate-200 bg-white p-6 transition-all duration-150 hover:border-slate-300"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="font-display text-lg font-bold text-slate-900">
                        {internship.company}
                      </h3>
                      <span className="text-slate-300" aria-hidden="true">
                        /
                      </span>
                      <span className="text-sm font-medium text-slate-700">
                        {internship.role}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 tabular-nums">
                      {internship.location} · {internship.workMode} ·{' '}
                      {formatCurrency(
                        internship.stipendMonthly,
                        internship.currency
                      )}{' '}
                      · {internship.durationMonths} months · Min{' '}
                      {internship.minCgpa.toFixed(1)} CGPA · Branches:{' '}
                      {internship.eligibleBranches
                        .map((b) => SHORT_BRANCH_LABELS[b])
                        .join(', ')}{' '}
                      · Years:{' '}
                      {internship.eligibleYears
                        .map((y) => YEAR_LABELS[y])
                        .join(', ')}
                    </p>

                    {internship.description && (
                      <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
                        {internship.description}
                      </p>
                    )}

                    <div className="pt-1 text-xs text-slate-600">
                      <span className="font-semibold text-slate-700">
                        Required skills ({eligibility.matchedSkills.length}/
                        {internship.requiredSkills.length}):
                      </span>{' '}
                      {internship.requiredSkills.length === 0
                        ? 'None specified'
                        : internship.requiredSkills.map((sk, idx) => {
                            const matched = eligibility.matchedSkills.includes(sk);
                            return (
                              <span key={sk}>
                                {idx > 0 && ', '}
                                <span
                                  className={
                                    matched
                                      ? 'font-medium text-emerald-700'
                                      : 'text-slate-500'
                                  }
                                >
                                  {sk}
                                </span>
                              </span>
                            );
                          })}
                    </div>

                    {eligibility.blockers.length > 0 && (
                      <p className="text-xs font-medium text-red-700">
                        Gap: {eligibility.blockers.join(' · ')}
                      </p>
                    )}
                  </div>

                  {/* Right Action & Status Column */}
                  <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 lg:w-64 lg:shrink-0 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 lg:flex-col lg:items-start">
                      <div className="flex items-center gap-3">
                        <EligibilityIndicator tier={eligibility.tier} />
                        <span className="font-mono text-xs font-semibold text-violet-700 tabular-nums">
                          {eligibility.fitScore}% fit
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DeadlineIndicator
                          urgency={deadline.urgency}
                          label={deadline.relativeLabel}
                        />
                        <span className="font-mono text-xs text-slate-400 tabular-nums">
                          ({deadline.formattedDate})
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {existingApp ? (
                        <div className="flex flex-1 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                          <ApplicationStageIndicator status={existingApp.status} />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onQuickApply(internship)}
                          className="flex-1 rounded-lg bg-[#0B1437] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-600 whitespace-nowrap"
                        >
                          Track Application
                        </button>
                      )}

                      {internship.applyUrl && (
                        <a
                          href={internship.applyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open career portal"
                          aria-label={`Apply externally at ${internship.company}`}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => onEditClick(internship)}
                        aria-label={`Edit ${internship.company}`}
                        title="Edit internship"
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-violet-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(internship.id);
                              setConfirmDeleteId(null);
                            }}
                            aria-label={`Confirm delete ${internship.company}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-200 px-2 py-2 text-xs text-slate-600 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(internship.id)}
                          aria-label={`Delete ${internship.company}`}
                          title="Delete internship"
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
