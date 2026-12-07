import React, { useState } from 'react';
import { Shield, KeyRound, UserPlus } from 'lucide-react';
import { api } from '../api';
import type { AuthUser, SystemRole } from '../types';

interface SecurityPanelProps {
  user: AuthUser;
  users: AuthUser[];
  onRefresh: () => Promise<void>;
}

const ALL_ROLES: SystemRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'FINANCE',
  'LEAD_ADJUSTER',
  'FEILD_OFFICER',
];

export const SecurityPanel: React.FC<SecurityPanelProps> = ({ user, users, onRefresh }) => {
  const isAdmin = user.roles.some((r) => ['SUPER_ADMIN', 'ADMIN'].includes(r));
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [newUser, setNewUser] = useState({
    firstname: '',
    lastname: '',
    username: '',
    password: '',
    role: 'FEILD_OFFICER' as SystemRole,
  });

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.registerUser({
        firstname: newUser.firstname,
        lastname: newUser.lastname,
        username: newUser.username,
        password: newUser.password,
        roles: [newUser.role],
      });
      setNewUser({
        firstname: '',
        lastname: '',
        username: '',
        password: '',
        role: 'FEILD_OFFICER',
      });
      setMsg('User account provisioned.');
      await onRefresh();
    } catch (e2) {
      setErr((e2 as Error).message);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const res = await api.changePassword(pwForm);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMsg(res.message || 'Password updated.');
    } catch (e2) {
      setErr((e2 as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-3 py-2 rounded-lg">
          {msg}
        </div>
      )}
      {err && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2 rounded-lg">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900">Change My Password</h3>
          </div>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <input
              type="password"
              required
              placeholder="Current password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <input
              type="password"
              required
              placeholder="New password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <input
              type="password"
              required
              placeholder="Confirm new password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800"
            >
              Update Password
            </button>
          </form>
        </div>

        {isAdmin && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Provision User & System Role
              </h3>
            </div>
            <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="First name"
                value={newUser.firstname}
                onChange={(e) => setNewUser({ ...newUser, firstname: e.target.value })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Last name"
                value={newUser.lastname}
                onChange={(e) => setNewUser({ ...newUser, lastname: e.target.value })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Username"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
              <input
                type="password"
                required
                placeholder="Initial password"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value as SystemRole })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-lg px-3 py-2 text-xs"
              >
                Create User
              </button>
            </form>
          </div>
        )}
      </div>

      {isAdmin && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Shield className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900">Active Directory ({users.length})</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {users.map((u) => (
              <div
                key={u.id}
                className="p-3 rounded-lg border border-slate-200 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {u.firstname} {u.lastname}
                  </div>
                  <div className="text-[11px] text-slate-500">@{u.username}</div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {u.roles.map((r) => (
                    <span
                      key={r}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
