import React, { useMemo, useState } from 'react';
import {
  Check,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ApplicationRecord,
  ApplicationStatus,
  Internship,
} from '../types';
import { ApplicationStageIndicator } from './StatusBadge';

interface ApplicationsViewProps {
  applications: ApplicationRecord[];
  internships: Internship[];
  initialStageFilter: ApplicationStatus | 'ALL';
  onClearInitialStageFilter: () => void;
  onAddApplication: (
    payload: Omit<ApplicationRecord, 'id' | 'updatedAt'>
  ) => void;
  onUpdateApplication: (
    id: string,
    updates: Partial<Omit<ApplicationRecord, 'id'>>
  ) => void;
  onDeleteApplication: (id: string) => void;
}

const STAGES: ApplicationStatus[] = [
  'Saved',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
];

export const ApplicationsView: React.FC<ApplicationsViewProps> = ({
  applications,
  internships,
  initialStageFilter,
  onClearInitialStageFilter,
  onAddApplication,
  onUpdateApplication,
  onDeleteApplication,
}) => {
  const [stageFilter, setStageFilter] = useState<ApplicationStatus | 'ALL'>(
    initialStageFilter
  );
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state for add/edit modal
  const [selectedInternshipId, setSelectedInternshipId] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('Applied');
  const [appliedDate, setAppliedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [interviewDate, setInterviewDate] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const openAddModal = () => {
    setEditingApp(null);
    setSelectedInternshipId('');
    setCompany('');
    setRole('');
    setStatus('Applied');
    setAppliedDate(new Date().toISOString().split('T')[0]);
    setInterviewDate('');
    setNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (app: ApplicationRecord) => {
    setEditingApp(app);
    setSelectedInternshipId(app.internshipId);
    setCompany(app.company);
    setRole(app.role);
    setStatus(app.status);
    setAppliedDate(app.appliedDate);
    setInterviewDate(app.interviewDate || '');
    setNotes(app.notes);
    setFormError('');
    setModalOpen(true);
  };

  const handleSelectExistingInternship = (id: string) => {
    setSelectedInternshipId(id);
    const found = internships.find((i) => i.id === id);
    if (found) {
      setCompany(found.company);
      setRole(found.role);
    }
  };

  const handleModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (company.trim().length < 2 || role.trim().length < 2) {
      setFormError('Please provide both company name and role title.');
      return;
    }
    if (!appliedDate) {
      setFormError('Applied / saved date is required.');
      return;
    }

    if (editingApp) {
      onUpdateApplication(editingApp.id, {
        company: company.trim(),
        role: role.trim(),
        status,
        appliedDate,
        interviewDate: interviewDate || undefined,
        notes: notes.trim(),
      });
    } else {
      onAddApplication({
        internshipId: selectedInternshipId || `custom-${Date.now()}`,
        company: company.trim(),
        role: role.trim(),
        status,
        appliedDate,
        interviewDate: interviewDate || undefined,
        notes: notes.trim(),
      });
    }
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications
      .filter((app) => {
        if (stageFilter !== 'ALL' && app.status !== stageFilter) return false;
        if (q) {
          const text = `${app.company} ${app.role} ${app.notes}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [applications, stageFilter, search]);

  const handleStageSelect = (next: ApplicationStatus | 'ALL') => {
    setStageFilter(next);
    if (initialStageFilter !== 'ALL') {
      onClearInitialStageFilter();
    }
  };

  return (
    <div className="animate-page-enter space-y-6">
      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tracked applications by company, role, or notes..."
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Log Application
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['ALL', ...STAGES] as const).map((st) => {
            const active = stageFilter === st;
            const count =
              st === 'ALL'
                ? applications.length
                : applications.filter((a) => a.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => handleStageSelect(st)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All' : st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Applications List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No applications in this stage
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Log an application or update an existing internship status to track progress here.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
          >
            Log First Application
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="divide-y divide-slate-100">
            {filtered.map((app) => {
              const isConfirming = confirmDeleteId === app.id;
              return (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-slate-50/70 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {app.company}
                      </h3>
                      <span className="text-slate-300" aria-hidden="true">
                        /
                      </span>
                      <span className="text-sm font-medium text-slate-700">
                        {app.role}
                      </span>
                    </div>

                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                      Logged: {app.appliedDate}
                      {app.interviewDate
                        ? ` · Next Interview: ${app.interviewDate}`
                        : ''}
                    </p>

                    {app.notes && (
                      <p className="text-sm text-slate-600">{app.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <ApplicationStageIndicator status={app.status} />

                    <select
                      aria-label={`Change stage for ${app.company}`}
                      value={app.status}
                      onChange={(e) =>
                        onUpdateApplication(app.id, {
                          status: e.target.value as ApplicationStatus,
                        })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-violet-600 focus:outline-none"
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => openEditModal(app)}
                      aria-label={`Edit ${app.company} application`}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-violet-700"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteApplication(app.id);
                            setConfirmDeleteId(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          <Check className="h-3.5 w-3.5" /> Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(app.id)}
                        aria-label={`Delete ${app.company} application`}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={editingApp ? 'Edit Application' : 'Log New Application'}
        >
          <div className="animate-fade-scale w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingApp ? 'Update Application' : 'Log New Application'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="p-6 space-y-4">
              {!editingApp && internships.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Link to Tracked Internship (Optional)
                  </label>
                  <select
                    value={selectedInternshipId}
                    onChange={(e) => handleSelectExistingInternship(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  >
                    <option value="">Custom / External Internship</option>
                    {internships.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.company} — {item.role}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Company <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Stripe"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Role <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. SWE Intern"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Stage
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as ApplicationStatus)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Date Logged
                  </label>
                  <input
                    type="date"
                    value={appliedDate}
                    onChange={(e) => setAppliedDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Interview Date
                  </label>
                  <input
                    type="date"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-violet-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Progress Notes
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Referral contact, assessment score, or interviewer feedback..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-violet-600 focus:outline-none"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-600">{formError}</p>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-700"
                >
                  {editingApp ? 'Save Changes' : 'Save Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
