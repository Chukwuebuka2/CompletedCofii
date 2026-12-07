import React, { useState } from 'react';
import {
  Briefcase,
  Plus,
  UserCheck,
  FileUp,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api';
import type { AuthUser, Client, Job, JobStatus, PaymentStatus, Staff } from '../types';

interface ClaimsPanelProps {
  user: AuthUser;
  jobs: Job[];
  staff: Staff[];
  clients: Client[];
  onRefresh: () => Promise<void>;
}

const JOB_STATUSES: JobStatus[] = ['Completed', 'Suspended', 'Unpaid', 'Paid'];
const PAYMENT_STATUSES: PaymentStatus[] = ['Paid', 'Unpaid'];

export const ClaimsPanel: React.FC<ClaimsPanelProps> = ({
  user,
  jobs,
  staff,
  clients,
  onRefresh,
}) => {
  const [filter, setFilter] = useState<'all' | 'assigned' | 'unassigned'>('all');
  const [showForm, setShowForm] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    name: '',
    clientId: '',
    job: 'Commercial Loss Survey',
    policyNo: '',
    claimNo: '',
    jobDescription: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    staffId: '',
  });

  const canManageJobs = user.roles.some((r) =>
    ['SUPER_ADMIN', 'ADMIN', 'LEAD_ADJUSTER'].includes(r)
  );
  const canUploadDocs = user.roles.some((r) =>
    ['SUPER_ADMIN', 'ADMIN', 'LEAD_ADJUSTER', 'FEILD_OFFICER'].includes(r)
  );

  const filteredJobs = jobs.filter((j) => {
    if (filter === 'assigned') return j.staffId != null;
    if (filter === 'unassigned') return j.staffId == null;
    return true;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const clientObj = clients.find((c) => c.id === Number(form.clientId));
      await api.createJob({
        name: form.name,
        clientId: form.clientId ? Number(form.clientId) : null,
        clientName: clientObj?.clientName,
        job: form.job,
        policyNo: form.policyNo || undefined,
        claimNo: form.claimNo || undefined,
        jobDescription: form.jobDescription,
        startDate: form.startDate,
        endDate: form.endDate,
        staffId: form.staffId ? Number(form.staffId) : null,
      });
      setForm({
        ...form,
        name: '',
        policyNo: '',
        claimNo: '',
        jobDescription: '',
        staffId: '',
      });
      setShowForm(false);
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async (
    jobId: number,
    patch: Partial<{ status: JobStatus; paymentStatus: PaymentStatus; staffId: number | null }>
  ) => {
    setError('');
    try {
      const updated = await api.updateJob(jobId, patch);
      if (selectedJob?.id === jobId) {
        setSelectedJob(updated);
      }
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleUpload = async (jobId: number, file: File | undefined) => {
    if (!file) return;
    setError('');
    try {
      await api.uploadFile(file, jobId);
      await onRefresh();
      const refreshed = jobs.find((j) => j.id === jobId);
      if (refreshed) setSelectedJob(refreshed);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Claims & Field Jobs</h2>
          <p className="text-xs text-slate-500">
            Track loss adjusting assignments, adjuster dispatch, and claim evidence.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex bg-white border border-slate-200 rounded-lg p-1 text-xs">
            {(['all', 'assigned', 'unassigned'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-md font-medium capitalize transition ${
                  filter === tab
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          {canManageJobs && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs px-3.5 py-2 rounded-lg transition"
            >
              <Plus className="w-4 h-4" />
              New Claim Job
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3.5 py-2.5 rounded-lg flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {showForm && canManageJobs && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-sm"
        >
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Claim / Job Title *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Port Harcourt Refinery Tank Inspection"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Insurer / Client
            </label>
            <select
              value={form.clientId}
              onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="">Direct Corporate Client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.clientName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Policy No</label>
            <input
              type="text"
              value={form.policyNo}
              onChange={(e) => setForm({ ...form, policyNo: e.target.value })}
              placeholder="POL-2026-..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Claim No</label>
            <input
              type="text"
              value={form.claimNo}
              onChange={(e) => setForm({ ...form, claimNo: e.target.value })}
              placeholder="CLM-2026-..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Assign Field Adjuster
            </label>
            <select
              value={form.staffId}
              onChange={(e) => setForm({ ...form, staffId: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="">Unassigned</option>
              {staff
                .filter((s) => s.status === 'Available')
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName} ({s.specialty})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Start Date *</label>
            <input
              type="date"
              required
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">End Date *</label>
            <input
              type="date"
              required
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Survey Type</label>
            <input
              type="text"
              value={form.job}
              onChange={(e) => setForm({ ...form, job: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Scope & Loss Description
            </label>
            <textarea
              rows={2}
              value={form.jobDescription}
              onChange={(e) => setForm({ ...form, jobDescription: e.target.value })}
              placeholder="Outline loss cause, site inspection scope, and salvage requirements..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-60"
            >
              {busy ? 'Creating...' : 'Create Claim Job'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 font-semibold">Claim & Insurer</th>
                  <th className="py-3 px-4 font-semibold">Adjuster</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredJobs.map((job) => (
                  <tr
                    key={job.id}
                    onClick={() => setSelectedJob(job)}
                    className={`cursor-pointer transition ${
                      selectedJob?.id === job.id ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{job.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {job.claimNo} · {job.clientName}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {job.staff ? (
                        <span className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                          {job.staff.firstName} {job.staff.lastName}
                        </span>
                      ) : (
                        <span className="text-amber-700 font-medium">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                          job.status === 'Completed' || job.status === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : job.status === 'Suspended'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {job.status === 'Completed' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {job.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded font-medium ${
                          job.paymentStatus === 'Paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {job.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredJobs.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                      No claims match this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          {selectedJob ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {selectedJob.claimNo} · {selectedJob.policyNo}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">
                    {selectedJob.name}
                  </h3>
                </div>
                <Briefcase className="w-5 h-5 text-amber-500 shrink-0" />
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {selectedJob.jobDescription}
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div>
                  <div className="text-slate-400">Start Date</div>
                  <div className="font-medium text-slate-800">{selectedJob.startDate}</div>
                </div>
                <div>
                  <div className="text-slate-400">Target Close</div>
                  <div className="font-medium text-slate-800">{selectedJob.endDate}</div>
                </div>
              </div>

              {canManageJobs && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Assigned Field Adjuster
                    </label>
                    <select
                      value={selectedJob.staffId ?? ''}
                      onChange={(e) =>
                        handleUpdate(selectedJob.id, {
                          staffId: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                    >
                      <option value="">Unassigned</option>
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.firstName} {s.lastName} ({s.status})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Job Status
                      </label>
                      <select
                        value={selectedJob.status}
                        onChange={(e) =>
                          handleUpdate(selectedJob.id, {
                            status: e.target.value as JobStatus,
                          })
                        }
                        className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                      >
                        {JOB_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Payment
                      </label>
                      <select
                        value={selectedJob.paymentStatus}
                        onChange={(e) =>
                          handleUpdate(selectedJob.id, {
                            paymentStatus: e.target.value as PaymentStatus,
                          })
                        }
                        className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                      >
                        {PAYMENT_STATUSES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Evidence & Documents ({selectedJob.documents.length})
                  </span>
                  {canUploadDocs && (
                    <label className="cursor-pointer inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:text-amber-600">
                      <FileUp className="w-3.5 h-3.5" />
                      Upload
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => handleUpload(selectedJob.id, e.target.files?.[0])}
                      />
                    </label>
                  )}
                </div>
                <div className="space-y-1.5">
                  {selectedJob.documents.map((doc) => (
                    <a
                      key={doc.id}
                      href={`/Files/getimage/${doc.documentId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-xs px-2.5 py-1.5 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 truncate"
                    >
                      {doc.name}
                    </a>
                  ))}
                  {selectedJob.documents.length === 0 && (
                    <p className="text-xs text-slate-400">No inspection documents attached yet.</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center text-slate-400 text-xs">
              <Briefcase className="w-8 h-8 mb-2 text-slate-300" />
              Select a claim from the table to inspect details, dispatch staff, or attach evidence.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
