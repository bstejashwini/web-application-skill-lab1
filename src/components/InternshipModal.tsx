import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  AcademicYear,
  BranchCode,
  EligibleBranchOption,
  Internship,
  WorkMode,
} from '../types';
import { SHORT_BRANCH_LABELS, YEAR_LABELS } from '../utils/eligibility';

interface InternshipModalProps {
  isOpen: boolean;
  initialData: Internship | null;
  onClose: () => void;
  onSave: (data: Omit<Internship, 'id' | 'createdAt'>, existingId?: string) => void;
}

const ALL_BRANCH_OPTIONS: EligibleBranchOption[] = [
  'ALL',
  'CSE',
  'IT',
  'AI_ML',
  'DATA_SCIENCE',
  'ECE',
  'EEE',
  'MECH',
  'CIVIL',
];

function getDefaultDeadline(): string {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().split('T')[0];
}

export const InternshipModal: React.FC<InternshipModalProps> = ({
  isOpen,
  initialData,
  onClose,
  onSave,
}) => {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  const [stipendMonthly, setStipendMonthly] = useState(50000);
  const [currency, setCurrency] = useState('INR');
  const [durationMonths, setDurationMonths] = useState(6);
  const [minCgpa, setMinCgpa] = useState(7.5);
  const [maxBacklogs, setMaxBacklogs] = useState(0);
  const [eligibleBranches, setEligibleBranches] = useState<
    EligibleBranchOption[]
  >(['CSE', 'IT']);
  const [eligibleYears, setEligibleYears] = useState<AcademicYear[]>([3, 4]);
  const [requiredSkills, setRequiredSkills] = useState<string[]>([
    'TypeScript',
    'React',
  ]);
  const [skillInput, setSkillInput] = useState('');
  const [deadline, setDeadline] = useState(getDefaultDeadline());
  const [applyUrl, setApplyUrl] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setCompany(initialData.company);
      setRole(initialData.role);
      setLocation(initialData.location);
      setWorkMode(initialData.workMode);
      setStipendMonthly(initialData.stipendMonthly);
      setCurrency(initialData.currency);
      setDurationMonths(initialData.durationMonths);
      setMinCgpa(initialData.minCgpa);
      setMaxBacklogs(initialData.maxBacklogs);
      setEligibleBranches(initialData.eligibleBranches);
      setEligibleYears(initialData.eligibleYears);
      setRequiredSkills(initialData.requiredSkills);
      setDeadline(initialData.deadline);
      setApplyUrl(initialData.applyUrl);
      setDescription(initialData.description);
    } else {
      setCompany('');
      setRole('');
      setLocation('');
      setWorkMode('Hybrid');
      setStipendMonthly(60000);
      setCurrency('INR');
      setDurationMonths(6);
      setMinCgpa(7.5);
      setMaxBacklogs(0);
      setEligibleBranches(['CSE', 'IT']);
      setEligibleYears([3, 4]);
      setRequiredSkills(['TypeScript', 'React']);
      setDeadline(getDefaultDeadline());
      setApplyUrl('');
      setDescription('');
    }
    setSkillInput('');
    setErrors({});
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const toggleBranch = (branch: EligibleBranchOption) => {
    if (branch === 'ALL') {
      setEligibleBranches(['ALL']);
      return;
    }
    setEligibleBranches((prev) => {
      const withoutAll = prev.filter((b) => b !== 'ALL');
      const exists = withoutAll.includes(branch);
      const next = exists
        ? withoutAll.filter((b) => b !== branch)
        : [...withoutAll, branch];
      return next.length > 0 ? next : [branch as BranchCode];
    });
  };

  const toggleYear = (yr: AcademicYear) => {
    setEligibleYears((prev) => {
      const exists = prev.includes(yr);
      const next = exists ? prev.filter((y) => y !== yr) : [...prev, yr];
      return next.length > 0 ? next.sort() : [yr];
    });
  };

  const addSkill = () => {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    if (!requiredSkills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setRequiredSkills((prev) => [...prev, cleaned]);
    }
    setSkillInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (company.trim().length < 2) nextErrors.company = 'Company name is required.';
    if (role.trim().length < 2) nextErrors.role = 'Role title is required.';
    if (location.trim().length < 2) nextErrors.location = 'Location is required.';
    if (minCgpa < 0 || minCgpa > 10 || Number.isNaN(minCgpa)) {
      nextErrors.minCgpa = 'Minimum CGPA must be between 0 and 10.';
    }
    if (stipendMonthly < 0 || Number.isNaN(stipendMonthly)) {
      nextErrors.stipendMonthly = 'Stipend cannot be negative.';
    }
    if (!deadline) nextErrors.deadline = 'Deadline date is required.';
    if (applyUrl.trim() && !/^https?:\/\/.+/i.test(applyUrl.trim())) {
      nextErrors.applyUrl = 'URL must begin with http:// or https://';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave(
      {
        company: company.trim(),
        role: role.trim(),
        location: location.trim(),
        workMode,
        stipendMonthly: Number(stipendMonthly),
        currency,
        durationMonths: Math.max(1, Number(durationMonths) || 3),
        minCgpa: Number(minCgpa),
        eligibleBranches,
        eligibleYears,
        maxBacklogs: Math.max(0, Number(maxBacklogs) || 0),
        requiredSkills,
        deadline,
        applyUrl: applyUrl.trim(),
        description: description.trim(),
      },
      initialData?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={initialData ? 'Edit Internship' : 'Add New Internship'}
    >
      <div className="animate-fade-scale flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {initialData ? 'Edit Internship' : 'Add New Internship'}
            </h2>
            <p className="text-xs text-slate-500">
              Define eligibility cutoffs, required skills, and submission deadline.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Company Name <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Stripe"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
              {errors.company && (
                <p className="mt-1 text-xs text-red-600">{errors.company}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Role Title <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Software Engineering Intern"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
              {errors.role && (
                <p className="mt-1 text-xs text-red-600">{errors.role}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Location <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bengaluru / Remote"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
              {errors.location && (
                <p className="mt-1 text-xs text-red-600">{errors.location}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Work Mode
              </label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Monthly Stipend
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={stipendMonthly}
                onChange={(e) => setStipendMonthly(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-violet-600 focus:outline-none"
              />
              {errors.stipendMonthly && (
                <p className="mt-1 text-xs text-red-600">{errors.stipendMonthly}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Duration (Mos)
              </label>
              <input
                type="number"
                min="1"
                max="12"
                value={durationMonths}
                onChange={(e) => setDurationMonths(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Deadline <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-violet-600 focus:outline-none"
              />
              {errors.deadline && (
                <p className="mt-1 text-xs text-red-600">{errors.deadline}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Minimum CGPA (0–10)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={minCgpa}
                onChange={(e) => setMinCgpa(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-violet-600 focus:outline-none"
              />
              {errors.minCgpa && (
                <p className="mt-1 text-xs text-red-600">{errors.minCgpa}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Max Allowed Backlogs
              </label>
              <input
                type="number"
                min="0"
                max="10"
                value={maxBacklogs}
                onChange={(e) => setMaxBacklogs(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-violet-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Eligible Branches */}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Eligible Branches
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ALL_BRANCH_OPTIONS.map((b) => {
                const active = eligibleBranches.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBranch(b)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-violet-600 bg-violet-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {SHORT_BRANCH_LABELS[b]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Eligible Years */}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Eligible Academic Years
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {([1, 2, 3, 4] as AcademicYear[]).map((yr) => {
                const active = eligibleYears.includes(yr);
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => toggleYear(yr)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#0B1437] bg-[#0B1437] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {YEAR_LABELS[yr]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Required Skills */}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Required Skills
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Add skill (press Enter)"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={addSkill}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            {requiredSkills.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {requiredSkills.map((sk) => (
                  <button
                    key={sk}
                    type="button"
                    onClick={() =>
                      setRequiredSkills((prev) => prev.filter((item) => item !== sk))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-800 hover:bg-red-50 hover:text-red-700"
                  >
                    {sk} <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Application Portal URL
            </label>
            <input
              type="url"
              value={applyUrl}
              onChange={(e) => setApplyUrl(e.target.value)}
              placeholder="https://company.com/careers/internship"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
            />
            {errors.applyUrl && (
              <p className="mt-1 text-xs text-red-600">{errors.applyUrl}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Role Notes & Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key responsibilities, assessment notes, or referral details..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700"
            >
              {initialData ? 'Save Changes' : 'Add Internship'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
