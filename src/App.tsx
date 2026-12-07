import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Receipt,
  Users,
  FolderLock,
  ShieldCheck,
  LogOut,
  Shield,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api';
import { LoginView } from './components/LoginView';
import { ClaimsPanel } from './components/ClaimsPanel';
import { FinancePanel } from './components/FinancePanel';
import { StaffClientsPanel } from './components/StaffClientsPanel';
import { VaultPanel } from './components/VaultPanel';
import { SecurityPanel } from './components/SecurityPanel';
import type {
  AuthUser,
  Client,
  Expense,
  Income,
  Job,
  Staff,
  StoredFile,
} from './types';

type TabKey = 'claims' | 'finance' | 'roster' | 'vault' | 'security';

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('claims');

  const [jobs, setJobs] = useState<Job[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);

  const loadWorkspaceData = useCallback(async (currentUser: AuthUser) => {
    const isFinance = currentUser.roles.some((r) =>
      ['SUPER_ADMIN', 'ADMIN', 'FINANCE'].includes(r)
    );
    const isAdmin = currentUser.roles.some((r) => ['SUPER_ADMIN', 'ADMIN'].includes(r));

    const [jobsRes, staffRes, clientsRes, filesRes] = await Promise.all([
      api.listJobs(),
      api.listStaff(),
      api.listClients(),
      api.listFiles(),
    ]);
    setJobs(jobsRes);
    setStaff(staffRes);
    setClients(clientsRes);
    setFiles(filesRes);

    if (isFinance) {
      const [incRes, expRes] = await Promise.all([
        api.listIncomes(),
        api.listExpenses(),
      ]);
      setIncomes(incRes);
      setExpenses(expRes);
    } else {
      setIncomes([]);
      setExpenses([]);
    }

    if (isAdmin) {
      setUsers(await api.listUsers());
    } else {
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .me()
      .then(async ({ user: meUser }) => {
        setUser(meUser);
        await loadWorkspaceData(meUser);
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setCheckingAuth(false));
  }, [loadWorkspaceData]);

  const handleLoginSuccess = async (token: string, loggedInUser: AuthUser) => {
    setStoredToken(token);
    setUser(loggedInUser);
    await loadWorkspaceData(loggedInUser);
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const refreshAll = async () => {
    if (!user) return;
    await loadWorkspaceData(user);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Initializing Cofii Global Operations Console...
      </div>
    );
  }

  if (!user) {
    return <LoginView onSuccess={handleLoginSuccess} />;
  }

  const navItems: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'claims', label: 'Claims & Jobs', icon: <Briefcase className="w-4 h-4" /> },
    { key: 'finance', label: 'Finance & VAT', icon: <Receipt className="w-4 h-4" /> },
    { key: 'roster', label: 'Adjusters & Clients', icon: <Users className="w-4 h-4" /> },
    { key: 'vault', label: 'Document Vault', icon: <FolderLock className="w-4 h-4" /> },
    { key: 'security', label: 'Access & Security', icon: <Shield className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold tracking-tight">
                Cofii Global Loss Adjusters
              </h1>
              <p className="text-[11px] text-slate-400">
                Claims Operations, Field Dispatch & VAT Finance
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-white">
                {user.firstname} {user.lastname}
              </div>
              <div className="text-[11px] text-amber-400 font-medium">
                {user.roles.join(', ')}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        <nav className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition ${
                activeTab === item.key
                  ? 'border-amber-400 text-amber-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'claims' && (
          <ClaimsPanel
            user={user}
            jobs={jobs}
            staff={staff}
            clients={clients}
            onRefresh={refreshAll}
          />
        )}
        {activeTab === 'finance' && (
          <FinancePanel
            user={user}
            incomes={incomes}
            expenses={expenses}
            jobs={jobs}
            onRefresh={refreshAll}
          />
        )}
        {activeTab === 'roster' && (
          <StaffClientsPanel
            user={user}
            staff={staff}
            clients={clients}
            onRefresh={refreshAll}
          />
        )}
        {activeTab === 'vault' && (
          <VaultPanel files={files} jobs={jobs} onRefresh={refreshAll} />
        )}
        {activeTab === 'security' && (
          <SecurityPanel user={user} users={users} onRefresh={refreshAll} />
        )}
      </main>
    </div>
  );
}

export default App;
