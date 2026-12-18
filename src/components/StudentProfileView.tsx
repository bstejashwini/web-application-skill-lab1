import React, { useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  Plus,
  Save,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AcademicYear,
  BranchCode,
  StudentProfile,
  WorkMode,
} from '../types';
import {
  BRANCH_LABELS,
  calculateProfileCompleteness,
  SUGGESTED_SKILLS,
  YEAR_LABELS,
} from '../utils/eligibility';

interface StudentProfileViewProps {
  profile: StudentProfile;
  eligibleCount: number;
  totalInternships: number;
  onSaveProfile: (updated: StudentProfile) => void;
  onShowToast: (
    type: 'success' | 'error' | 'info',
    title: string,
    description?: string
  ) => void;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  university?: string;
  cgpa?: string;
  backlogs?: string;
  resumeUrl?: string;
  githubUrl?: string;
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  profile,
  eligibleCount,
  totalInternships,
  onSaveProfile,
  onShowToast,
}) => {
  const [form, setForm] = useState<StudentProfile>(profile);
  const [skillInput, setSkillInput] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const completeness = calculateProfileCompleteness(form);

  const validate = (candidate: StudentProfile): FormErrors => {
    const next: FormErrors = {};
    if (candidate.fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate.email.trim())) {
      next.email = 'Enter a valid university or personal email address.';
    }
    if (candidate.university.trim().length < 2) {
      next.university = 'Enter your university or college name.';
    }
    if (Number.isNaN(candidate.cgpa) || candidate.cgpa < 0 || candidate.cgpa > 10) {
      next.cgpa = 'CGPA must be between 0.00 and 10.00.';
    }
    if (
      Number.isNaN(candidate.backlogs) ||
      candidate.backlogs < 0 ||
      !Number.isInteger(candidate.backlogs)
    ) {
      next.backlogs = 'Active backlogs must be a whole number (0 or greater).';
    }
    if (
      candidate.resumeUrl.trim() &&
      !/^https?:\/\/.+/i.test(candidate.resumeUrl.trim())
    ) {
      next.resumeUrl = 'Resume URL must start with http:// or https://';
    }
    if (
      candidate.githubUrl.trim() &&
      !/^https?:\/\/.+/i.test(candidate.githubUrl.trim())
    ) {
      next.githubUrl = 'GitHub URL must start with http:// or https://';
    }
    return next;
  };

  const handleAddSkill = (rawSkill?: string) => {
    const value = (rawSkill ?? skillInput).trim();
    if (!value) return;
    const exists = form.skills.some(
      (s) => s.toLowerCase() === value.toLowerCase()
    );
    if (exists) {
      onShowToast('info', 'Skill already added', `${value} is already in your profile.`);
      setSkillInput('');
      return;
    }
    setForm((prev) => ({
      ...prev,
      skills: [...prev.skills, value],
    }));
    if (!rawSkill) setSkillInput('');
  };

  const handleRemoveSkill = (skill: string) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const handleToggleMode = (mode: WorkMode) => {
    setForm((prev) => {
      const exists = prev.preferredModes.includes(mode);
      const nextModes = exists
        ? prev.preferredModes.filter((m) => m !== mode)
        : [...prev.preferredModes, mode];
      return {
        ...prev,
        preferredModes: nextModes.length > 0 ? nextModes : [mode],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      onShowToast(
        'error',
        'Please fix validation errors',
        'Check highlighted fields before saving your profile.'
      );
      return;
    }
    onSaveProfile({
      ...form,
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      university: form.university.trim(),
      degree: form.degree.trim() || 'B.Tech',
      targetRole: form.targetRole.trim(),
      resumeUrl: form.resumeUrl.trim(),
      githubUrl: form.githubUrl.trim(),
    });
  };

  return (
    <div className="animate-page-enter space-y-6">
      {/* Top Profile Summary Strip */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#0B1437] font-display text-lg font-bold text-white">
                {form.fullName
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase() || 'ST'}
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {form.fullName || 'Student Profile'}
                </h2>
                <p className="text-sm text-slate-600">
                  {form.degree} · {BRANCH_LABELS[form.branch]} ·{' '}
                  {YEAR_LABELS[form.year]}
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-slate-500">
                Profile Readiness
              </p>
              <p className="font-display text-2xl font-bold text-violet-700 tabular-nums">
                {completeness.percent}%
              </p>
            </div>
          </div>

          <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-violet-600 transition-all duration-300"
              style={{ width: `${completeness.percent}%` }}
            />
          </div>
          {completeness.missingItems.length > 0 && (
            <p className="mt-2 text-xs text-slate-500">
              Recommended to complete: {completeness.missingItems.join(', ')}
            </p>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#0B1437] p-6 text-white">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-violet-300">
                Live Qualification Impact
              </span>
              <UserCheck className="h-4 w-4 text-violet-300" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold tabular-nums">
              {eligibleCount} / {totalInternships}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Internships match your saved academic credentials and skill stack.
            </p>
          </div>
          <p className="mt-4 border-t border-white/10 pt-3 font-mono text-xs text-slate-300 tabular-nums">
            CGPA {profile.cgpa.toFixed(2)} · Backlogs {profile.backlogs} ·{' '}
            {profile.skills.length} skills
          </p>
        </div>
      </div>

      {/* Main Editable Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-8"
      >
        {/* Academic & Contact Details */}
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            Academic & Identity Details
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Used directly by the Eligibility Checker to validate CGPA, branch, and year cutoffs.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="fullName"
                className="block text-xs font-semibold text-slate-700"
              >
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="fullName"
                type="text"
                value={form.fullName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, fullName: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-600 focus:outline-none"
                placeholder="e.g. Aarav Sharma"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-700"
              >
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, email: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-600 focus:outline-none"
                placeholder="student@university.edu"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="university"
                className="block text-xs font-semibold text-slate-700"
              >
                University / Institute <span className="text-red-600">*</span>
              </label>
              <input
                id="university"
                type="text"
                value={form.university}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, university: e.target.value }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-600 focus:outline-none"
              />
              {errors.university && (
                <p className="mt-1 text-xs text-red-600">{errors.university}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="degree"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Degree
                </label>
                <input
                  id="degree"
                  type="text"
                  value={form.degree}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, degree: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-600 focus:outline-none"
                  placeholder="B.Tech"
                />
              </div>
              <div>
                <label
                  htmlFor="targetRole"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Target Role
                </label>
                <input
                  id="targetRole"
                  type="text"
                  value={form.targetRole}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, targetRole: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-600 focus:outline-none"
                  placeholder="SWE Intern"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="branch"
                className="block text-xs font-semibold text-slate-700"
              >
                Branch / Major
              </label>
              <select
                id="branch"
                value={form.branch}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    branch: e.target.value as BranchCode,
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-600 focus:outline-none"
              >
                {(Object.keys(BRANCH_LABELS) as BranchCode[]).map((code) => (
                  <option key={code} value={code}>
                    {BRANCH_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="year"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Academic Year
                </label>
                <select
                  id="year"
                  value={form.year}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      year: Number(e.target.value) as AcademicYear,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 transition-colors focus:border-violet-600 focus:outline-none"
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
                  htmlFor="cgpa"
                  className="block text-xs font-semibold text-slate-700"
                >
                  CGPA (0–10)
                </label>
                <input
                  id="cgpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={form.cgpa}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      cgpa: parseFloat(e.target.value) || 0,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm text-slate-900 tabular-nums transition-colors focus:border-violet-600 focus:outline-none"
                />
                {errors.cgpa && (
                  <p className="mt-1 text-xs text-red-600">{errors.cgpa}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="backlogs"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Backlogs
                </label>
                <input
                  id="backlogs"
                  type="number"
                  min="0"
                  max="20"
                  value={form.backlogs}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      backlogs: parseInt(e.target.value, 10) || 0,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm text-slate-900 tabular-nums transition-colors focus:border-violet-600 focus:outline-none"
                />
                {errors.backlogs && (
                  <p className="mt-1 text-xs text-red-600">{errors.backlogs}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Technical Skills */}
        <div className="border-t border-slate-200 pt-6">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Technical Skills & Preferences
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Skills are matched case-insensitively against internship requirements.
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="Add a skill (e.g. Rust, TensorFlow, AWS)"
              className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleAddSkill()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B1437] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-600 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Add Skill
            </button>
          </div>

          {form.skills.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {form.skills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-900 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  title={`Remove ${skill}`}
                >
                  <span>{skill}</span>
                  <X className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          )}

          <div className="mt-4">
            <p className="text-xs font-medium text-slate-500">
              Quick-add popular skills:
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SUGGESTED_SKILLS.filter(
                (s) =>
                  !form.skills.some(
                    (existing) => existing.toLowerCase() === s.toLowerCase()
                  )
              ).map((suggested) => (
                <button
                  key={suggested}
                  type="button"
                  onClick={() => handleAddSkill(suggested)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
                >
                  <Plus className="h-3 w-3" />
                  {suggested}
                </button>
              ))}
            </div>
          </div>

          {/* Work mode preferences */}
          <div className="mt-6">
            <p className="text-xs font-semibold text-slate-700">
              Preferred Work Modes
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(['Remote', 'Hybrid', 'On-site'] as WorkMode[]).map((mode) => {
                const active = form.preferredModes.includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleToggleMode(mode)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-violet-600 bg-violet-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Links */}
        <div className="border-t border-slate-200 pt-6">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Portfolio & Resume Links
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="resumeUrl"
                className="block text-xs font-semibold text-slate-700"
              >
                Resume URL
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="resumeUrl"
                  type="url"
                  value={form.resumeUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, resumeUrl: e.target.value }))
                  }
                  placeholder="https://drive.google.com/..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
                />
                {form.resumeUrl && /^https?:\/\//i.test(form.resumeUrl) && (
                  <a
                    href={form.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open resume URL"
                    className="rounded-lg border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
              {errors.resumeUrl && (
                <p className="mt-1 text-xs text-red-600">{errors.resumeUrl}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="githubUrl"
                className="block text-xs font-semibold text-slate-700"
              >
                GitHub / Portfolio URL
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="githubUrl"
                  type="url"
                  value={form.githubUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, githubUrl: e.target.value }))
                  }
                  placeholder="https://github.com/username"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
                />
                {form.githubUrl && /^https?:\/\//i.test(form.githubUrl) && (
                  <a
                    href={form.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open GitHub URL"
                    className="rounded-lg border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
              {errors.githubUrl && (
                <p className="mt-1 text-xs text-red-600">{errors.githubUrl}</p>
              )}
            </div>
          </div>
        </div>

        {/* Submit bar */}
        <div className="flex flex-col items-stretch justify-between gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            Last updated:{' '}
            <span className="font-mono tabular-nums">
              {new Date(profile.updatedAt).toLocaleString()}
            </span>
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setForm(profile);
                setErrors({});
              }}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Discard Changes
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-700"
            >
              <Save className="h-4 w-4" />
              Save Student Profile
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
