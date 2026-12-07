import React, { useState } from 'react';
import { Plus, Trash2, Receipt, TrendingUp, TrendingDown } from 'lucide-react';
import { api } from '../api';
import type {
  AuthUser,
  Category,
  Expense,
  ExpenseStatus,
  Income,
  IncomeStatus,
  Job,
} from '../types';

interface FinancePanelProps {
  user: AuthUser;
  incomes: Income[];
  expenses: Expense[];
  jobs: Job[];
  onRefresh: () => Promise<void>;
}

const CATEGORIES: Category[] = [
  'WORK',
  'SALARY',
  'BONUS',
  'FUEL',
  'TRANSPORT',
  'UTILITIES',
  'HOUSING',
  'FOOD',
  'HEALTH',
];

const INCOME_STATUSES: IncomeStatus[] = ['RECEIVED', 'PENDING', 'SCHEDULED', 'DELAYED'];
const EXPENSE_STATUSES: ExpenseStatus[] = ['PAID', 'PENDING', 'SCHEDULED', 'DELAYED'];

function formatNaira(n: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(n);
}

export const FinancePanel: React.FC<FinancePanelProps> = ({
  user,
  incomes,
  expenses,
  jobs,
  onRefresh,
}) => {
  const canAccess = user.roles.some((r) => ['SUPER_ADMIN', 'ADMIN', 'FINANCE'].includes(r));
  const [error, setError] = useState('');

  const [incForm, setIncForm] = useState({
    title: '',
    amount: '',
    jobId: '',
    status: 'PENDING' as IncomeStatus,
    category: 'WORK' as Category,
    invoiceDescription: '',
  });

  const [expForm, setExpForm] = useState({
    title: '',
    amount: '',
    status: 'PENDING' as ExpenseStatus,
    category: 'FUEL' as Category,
  });

  if (!canAccess) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <h3 className="text-sm font-bold text-slate-900">Finance Ledger Restricted</h3>
        <p className="text-xs text-slate-500 mt-1">
          Only SUPER_ADMIN, ADMIN, or FINANCE roles can view or modify VAT invoices and expenses.
        </p>
      </div>
    );
  }

  const totalGrossIncome = incomes.reduce((sum, i) => sum + i.total, 0);
  const totalVat = incomes.reduce((sum, i) => sum + i.vatAmount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  const previewAmount = Number(incForm.amount) || 0;
  const previewVat = Math.round(previewAmount * 0.075 * 100) / 100;
  const previewTotal = Math.round((previewAmount + previewVat) * 100) / 100;

  const handleAddIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.createIncome({
        title: incForm.title,
        amount: Number(incForm.amount),
        jobId: incForm.jobId ? Number(incForm.jobId) : null,
        status: incForm.status,
        category: incForm.category,
        invoiceDescription: incForm.invoiceDescription,
      });
      setIncForm({ ...incForm, title: '', amount: '', invoiceDescription: '' });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.createExpense({
        title: expForm.title,
        amount: Number(expForm.amount),
        status: expForm.status,
        category: expForm.category,
      });
      setExpForm({ ...expForm, title: '', amount: '' });
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Gross Billed (incl. 7.5% VAT)</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {formatNaira(totalGrossIncome)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            VAT Portion: {formatNaira(totalVat)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Operating Expenses</span>
            <TrendingDown className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {formatNaira(totalExpenses)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {expenses.length} recorded ledger entries
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Net Operating Position</span>
            <Receipt className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {formatNaira(totalGrossIncome - totalExpenses)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Across {incomes.length} VAT invoices
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income & 7.5% VAT Invoices */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Income & 7.5% VAT Invoicing
          </h3>

          <form onSubmit={handleAddIncome} className="space-y-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="Fee / Invoice title"
                value={incForm.title}
                onChange={(e) => setIncForm({ ...incForm, title: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <input
                type="number"
                required
                min="1"
                step="0.01"
                placeholder="Base Amount (NGN)"
                value={incForm.amount}
                onChange={(e) => setIncForm({ ...incForm, amount: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <select
                value={incForm.jobId}
                onChange={(e) => setIncForm({ ...incForm, jobId: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              >
                <option value="">Link Claim Job (Optional)</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.claimNo} — {j.name}
                  </option>
                ))}
              </select>
              <select
                value={incForm.status}
                onChange={(e) =>
                  setIncForm({ ...incForm, status: e.target.value as IncomeStatus })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              >
                {INCOME_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
              <span>
                VAT (7.5%): <strong>{formatNaira(previewVat)}</strong> · Total:{' '}
                <strong>{formatNaira(previewTotal)}</strong>
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-1 bg-slate-900 text-white px-3 py-1.5 rounded-lg font-semibold hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Issue VAT Invoice
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {incomes.map((inc) => (
              <div
                key={inc.id}
                className="p-3 rounded-lg border border-slate-200 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {inc.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Base {formatNaira(inc.amount)} + VAT {formatNaira(inc.vatAmount)} ={' '}
                    <span className="font-semibold text-slate-800">
                      {formatNaira(inc.total)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={inc.status}
                    onChange={async (e) => {
                      await api.updateIncome(inc.id, {
                        status: e.target.value as IncomeStatus,
                      });
                      await onRefresh();
                    }}
                    className="text-[11px] border border-slate-200 rounded px-1.5 py-1 bg-slate-50"
                  >
                    {INCOME_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={async () => {
                      await api.deleteIncome(inc.id);
                      await onRefresh();
                    }}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    title="Delete invoice"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Operating Expenses */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Operating Expenses</h3>

          <form onSubmit={handleAddExpense} className="space-y-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder="Expense title"
                value={expForm.title}
                onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <input
                type="number"
                required
                min="1"
                step="0.01"
                placeholder="Amount (NGN)"
                value={expForm.amount}
                onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <select
                value={expForm.category}
                onChange={(e) =>
                  setExpForm({ ...expForm, category: e.target.value as Category })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={expForm.status}
                onChange={(e) =>
                  setExpForm({ ...expForm, status: e.target.value as ExpenseStatus })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              >
                {EXPENSE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1 bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Record Expense
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="p-3 rounded-lg border border-slate-200 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {exp.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {exp.category} ·{' '}
                    <span className="font-semibold text-slate-800">
                      {formatNaira(exp.amount)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={exp.status}
                    onChange={async (e) => {
                      await api.updateExpense(exp.id, {
                        status: e.target.value as ExpenseStatus,
                      });
                      await onRefresh();
                    }}
                    className="text-[11px] border border-slate-200 rounded px-1.5 py-1 bg-slate-50"
                  >
                    {EXPENSE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={async () => {
                      await api.deleteExpense(exp.id);
                      await onRefresh();
                    }}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    title="Delete expense"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
