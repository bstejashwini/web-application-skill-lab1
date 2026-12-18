import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
  XCircle,
} from 'lucide-react';
import {
  AcademicYear,
  BranchCode,
  Internship,
  StudentProfile,
} from '../types';
import {
  BRANCH_LABELS,
  evaluateEligibility,
  getDeadlineInfo,
  SHORT_BRANCH_LABELS,
  SUGGESTED_SKILLS,
  YEAR_LABELS,
} from '../utils/eligibility';
import { EligibilityIndicator } from './StatusBadge';

interface EligibilityCheckerViewProps {
  profile: StudentProfile;
  internships: Internship[];
  onApplyProfileChanges: (updated: StudentProfile) => void;
  onQuickApply: (internship: Internship) => void;
}

export const EligibilityCheckerView: React.FC<EligibilityCheckerViewProps> = ({
  profile,
  internships,
  onApplyProfileChanges,
  onQuickApply,
}) => {
  const [simCgpa, setSimCgpa] = useState(profile.cgpa);
  const [simBranch, setSimBranch] = useState<BranchCode>(profile.branch);
  const [simYear, setSimYear] = useState<AcademicYear>(profile.year);
  const [simBacklogs, setSimBacklogs] = useState(profile.backlogs);
  const [simSkills, setSimSkills] = useState<string[]>(profile.skills);
  const [skillInput, setSkillInput] = useState('');
  const [onlyShowChanges, setOnlyShowChanges] = useState(false);

  const simulatedProfile: StudentProfile = useMemo(
    () => ({
      ...profile,
      cgpa: simCgpa,
      branch: simBranch,
      year: simYear,
      backlogs: simBacklogs,
      skills: simSkills,
    }),
    [profile, simCgpa, simBranch, simYear, simBacklogs, simSkills]
  );

  const hasSimulationDiff =
    simCgpa !== profile.cgpa ||
    simBranch !== profile.branch ||
    simYear !== profile.year ||
    simBacklogs !== profile.backlogs ||
    simSkills.length !== profile.skills.length ||
    simSkills.some((s, i) => s !== profile.skills[i]);

  const results = useMemo(() => {
    return internships
      .map((item) => {
        const baseline = evaluateEligibility(profile, item);
        const simulated = evaluateEligibility(simulatedProfile, item);
        const deadline = getDeadlineInfo(item.deadline);
        return {
          internship: item,
          baseline,
          simulated,
          deadline,
          changed: baseline.tier !== simulated.tier,
        };
      })
      .filter((r) => (!onlyShowChanges ? true : r.changed))
      .sort((a, b) => b.simulated.fitScore - a.simulated.fitScore);
  }, [internships, profile, simulatedProfile, onlyShowChanges]);

  const simEligibleCount = results.filter(
    (r) => r.simulated.tier === 'Eligible'
  ).length;
  const baseEligibleCount = internships.filter(
    (i) => evaluateEligibility(profile, i).tier === 'Eligible'
  ).length;
  const deltaEligible = simEligibleCount - baseEligibleCount;

  const resetToProfile = () => {
    setSimCgpa(profile.cgpa);
    setSimBranch(profile.branch);
    setSimYear(profile.year);
    setSimBacklogs(profile.backlogs);
    setSimSkills(profile.skills);
  };

  const toggleSkill = (skill: string) => {
    const exists = simSkills.some(
      (s) => s.toLowerCase() === skill.toLowerCase()
    );
    if (exists) {
      setSimSkills((prev) =>
        prev.filter((s) => s.toLowerCase() !== skill.toLowerCase())
      );
    } else {
      setSimSkills((prev) => [...prev, skill]);
    }
  };

  const addCustomSkill = () => {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    if (!simSkills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setSimSkills((prev) => [...prev, cleaned]);
    }
    setSkillInput('');
  };

  return (
    <div className="animate-page-enter space-y-6">
      {/* Interactive Simulator Controls */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
              <SlidersHorizontal className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Interactive Eligibility Checker & What-If Simulator
              </h2>
              <p className="text-xs text-slate-500">
                Test how CGPA changes, branch, year, backlogs, or new skills unlock internships before updating your profile.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasSimulationDiff && (
              <>
                <button
                  type="button"
                  onClick={resetToProfile}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset to Saved
                </button>
                <button
                  type="button"
                  onClick={() => onApplyProfileChanges(simulatedProfile)}
                  className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
                >
                  Save Simulation to Profile
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* CGPA Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="sim-cgpa"
                className="text-xs font-semibold text-slate-700"
              >
                Simulated CGPA
              </label>
              <span className="font-mono text-sm font-bold text-violet-700 tabular-nums">
                {simCgpa.toFixed(2)}
              </span>
            </div>
            <input
              id="sim-cgpa"
              type="range"
              min="5.0"
              max="10.0"
              step="0.05"
              value={simCgpa}
              onChange={(e) => setSimCgpa(parseFloat(e.target.value))}
              className="w-full accent-violet-600"
            />
            <div className="flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
              <span>5.0</span>
              <span>Saved: {profile.cgpa.toFixed(2)}</span>
              <span>10.0</span>
            </div>
          </div>

          {/* Branch */}
          <div>
            <label
              htmlFor="sim-branch"
              className="block text-xs font-semibold text-slate-700"
            >
              Branch / Major
            </label>
            <select
              id="sim-branch"
              value={simBranch}
              onChange={(e) => setSimBranch(e.target.value as BranchCode)}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
            >
              {(Object.keys(BRANCH_LABELS) as BranchCode[]).map((code) => (
                <option key={code} value={code}>
                  {BRANCH_LABELS[code]}
                </option>
              ))}
            </select>
          </div>

          {/* Year & Backlogs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sim-year"
                className="block text-xs font-semibold text-slate-700"
              >
                Academic Year
              </label>
              <select
                id="sim-year"
                value={simYear}
                onChange={(e) =>
                  setSimYear(Number(e.target.value) as AcademicYear)
                }
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
              >
                {([1, 2, 3, 4] as AcademicYear[]).map((yr) => (
                  <option key={yr} value={yr}>
                    {YEAR_LABELS[yr]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="sim-backlogs"
                className="block text-xs font-semibold text-slate-700"
              >
                Backlogs
              </label>
              <input
                id="sim-backlogs"
                type="number"
                min="0"
                max="10"
                value={simBacklogs}
                onChange={(e) =>
                  setSimBacklogs(Math.max(0, parseInt(e.target.value, 10) || 0))
                }
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-violet-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Result summary box */}
          <div className="flex flex-col justify-center rounded-xl bg-[#0B1437] p-4 text-white">
            <p className="text-xs font-medium text-violet-300">
              Simulated Qualification
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold tabular-nums">
                {simEligibleCount} / {internships.length}
              </span>
              {deltaEligible !== 0 && (
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    deltaEligible > 0 ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  ({deltaEligible > 0 ? `+${deltaEligible}` : deltaEligible} vs
                  saved)
                </span>
              )}
            </div>
            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={onlyShowChanges}
                onChange={(e) => setOnlyShowChanges(e.target.checked)}
                className="rounded accent-violet-500"
              />
              Show only changed roles
            </label>
          </div>
        </div>

        {/* Simulated Skills */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-xs font-semibold text-slate-700">
              Simulated Skill Stack ({simSkills.length})
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomSkill();
                  }
                }}
                placeholder="Test adding a skill (e.g. PyTorch)"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-violet-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={addCustomSkill}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-600"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {Array.from(new Set([...simSkills, ...SUGGESTED_SKILLS.slice(0, 12)])).map(
              (skill) => {
                const active = simSkills.some(
                  (s) => s.toLowerCase() === skill.toLowerCase()
                );
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-violet-600 bg-violet-50 text-violet-900'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-800'
                    }`}
                  >
                    {active ? (
                      <X className="h-3 w-3 text-violet-600" />
                    ) : (
                      <Plus className="h-3 w-3" />
                    )}
                    {skill}
                  </button>
                );
              }
            )}
          </div>
        </div>
      </section>

      {/* Rule-by-rule verification matrix */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Criteria-by-Criteria Eligibility Matrix
          </h3>
          <p className="text-xs text-slate-500">
            Detailed pass/fail breakdown for CGPA, branch, academic year, backlogs, and required skills.
          </p>
        </div>

        {results.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No internships match the current filter. Uncheck &ldquo;Show only changed roles&rdquo; to see all opportunities.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Company & Role</th>
                  <th className="px-4 py-3 text-center">CGPA</th>
                  <th className="px-4 py-3 text-center">Branch</th>
                  <th className="px-4 py-3 text-center">Year</th>
                  <th className="px-4 py-3 text-center">Backlogs</th>
                  <th className="px-4 py-3 text-right">Skill Match</th>
                  <th className="px-4 py-3">Verdict</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map(({ internship, simulated, changed, deadline }) => (
                  <tr
                    key={internship.id}
                    className={`transition-colors hover:bg-slate-50/70 ${
                      changed ? 'bg-violet-50/30' : ''
                    }`}
                  >
                    <td className="px-5 py-4">
                      <p className="font-display font-semibold text-slate-900">
                        {internship.company}
                      </p>
                      <p className="text-xs text-slate-500">{internship.role}</p>
                      {simulated.missingSkills.length > 0 && (
                        <p className="mt-1 text-[11px] text-amber-700">
                          Missing: {simulated.missingSkills.join(', ')}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4 text-center">
                      <div className="inline-flex flex-col items-center">
                        {simulated.cgpaPassed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                          ≥{internship.minCgpa.toFixed(1)}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <div className="inline-flex flex-col items-center">
                        {simulated.branchPassed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="mt-0.5 text-[11px] text-slate-500">
                          {internship.eligibleBranches
                            .slice(0, 2)
                            .map((b) => SHORT_BRANCH_LABELS[b])
                            .join(', ')}
                          {internship.eligibleBranches.length > 2 ? '…' : ''}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <div className="inline-flex flex-col items-center">
                        {simulated.yearPassed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                          Yr {internship.eligibleYears.join(',')}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <div className="inline-flex flex-col items-center">
                        {simulated.backlogsPassed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                          ≤{internship.maxBacklogs}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums">
                      {simulated.skillMatchPercent}%
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-col gap-0.5">
                        <EligibilityIndicator tier={simulated.tier} />
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          Fit {simulated.fitScore}% · {deadline.relativeLabel}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => onQuickApply(internship)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 whitespace-nowrap"
                      >
                        Track
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
