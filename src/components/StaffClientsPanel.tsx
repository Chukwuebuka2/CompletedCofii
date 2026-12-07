import React, { useState } from 'react';
import { Users, Building2, Plus } from 'lucide-react';
import { api } from '../api';
import type { AuthUser, Client, Staff, StaffStatus } from '../types';

interface StaffClientsPanelProps {
  user: AuthUser;
  staff: Staff[];
  clients: Client[];
  onRefresh: () => Promise<void>;
}

const STAFF_STATUSES: StaffStatus[] = ['Available', 'Leave', 'Suspended', 'Sacked'];

export const StaffClientsPanel: React.FC<StaffClientsPanelProps> = ({
  user,
  staff,
  clients,
  onRefresh,
}) => {
  const canManage = user.roles.some((r) => ['SUPER_ADMIN', 'ADMIN'].includes(r));
  const [error, setError] = useState('');

  const [staffForm, setStaffForm] = useState({
    firstName: '',
    lastName: '',
    specialty: '',
    status: 'Available' as StaffStatus,
  });

  const [clientForm, setClientForm] = useState({
    clientName: '',
    clientEmail: '',
    phoneNumber: '',
  });

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.createStaff(staffForm);
      setStaffForm({ firstName: '', lastName: '', specialty: '', status: 'Available' });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.createClient(clientForm);
      setClientForm({ clientName: '', clientEmail: '', phoneNumber: '' });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Field Adjusters & Staff */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Field Adjusters & Staff ({staff.length})
              </h3>
            </div>
            <span className="text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">
              {staff.filter((s) => s.status === 'Available').length} Available
            </span>
          </div>

          {canManage && (
            <form
              onSubmit={handleAddStaff}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 p-3.5 rounded-lg border border-slate-200"
            >
              <input
                type="text"
                required
                placeholder="First name"
                value={staffForm.firstName}
                onChange={(e) => setStaffForm({ ...staffForm, firstName: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <input
                type="text"
                required
                placeholder="Last name"
                value={staffForm.lastName}
                onChange={(e) => setStaffForm({ ...staffForm, lastName: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <input
                type="text"
                placeholder="Specialty (e.g. Marine Cargo)"
                value={staffForm.specialty}
                onChange={(e) => setStaffForm({ ...staffForm, specialty: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Adjuster
              </button>
            </form>
          )}

          <div className="space-y-2">
            {staff.map((member) => (
              <div
                key={member.id}
                className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {member.firstName} {member.lastName}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {member.specialty || 'General Loss Adjusting'}
                  </div>
                </div>
                {canManage ? (
                  <select
                    value={member.status}
                    onChange={async (e) => {
                      await api.updateStaff(member.id, {
                        status: e.target.value as StaffStatus,
                      });
                      await onRefresh();
                    }}
                    className="text-xs border border-slate-200 rounded px-2 py-1 bg-slate-50"
                  >
                    {STAFF_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                    {member.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Insurers & Corporate Clients */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Corporate Insurers & Clients ({clients.length})
            </h3>
          </div>

          {canManage && (
            <form
              onSubmit={handleAddClient}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 p-3.5 rounded-lg border border-slate-200"
            >
              <input
                type="text"
                required
                placeholder="Insurer / Client name"
                value={clientForm.clientName}
                onChange={(e) => setClientForm({ ...clientForm, clientName: e.target.value })}
                className="sm:col-span-2 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <input
                type="email"
                required
                placeholder="Claims email"
                value={clientForm.clientEmail}
                onChange={(e) => setClientForm({ ...clientForm, clientEmail: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <input
                type="text"
                placeholder="Phone number"
                value={clientForm.phoneNumber}
                onChange={(e) => setClientForm({ ...clientForm, phoneNumber: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-slate-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Register Client
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {clients.map((client) => (
              <div
                key={client.id}
                className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900">{client.clientName}</div>
                  <div className="text-[11px] text-slate-500">{client.clientEmail}</div>
                </div>
                <div className="text-xs text-slate-600 font-mono">{client.phoneNumber}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
