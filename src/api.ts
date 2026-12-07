import type {
  AuthUser,
  Category,
  Client,
  Expense,
  ExpenseStatus,
  Income,
  IncomeStatus,
  Job,
  JobStatus,
  PaymentStatus,
  Staff,
  StaffStatus,
  StoredFile,
  SystemRole,
} from './types';

const TOKEN_KEY = 'cofii_jwt_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, { ...options, headers });
  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  me: () => request<{ user: AuthUser }>('/api/auth/me'),

  listUsers: () => request<AuthUser[]>('/api/users'),

  registerUser: (payload: {
    firstname: string;
    lastname: string;
    username: string;
    password: string;
    roles: SystemRole[];
  }) =>
    request<AuthUser>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    request<{ message: string }>('/api/auth/changepassword', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listJobs: () => request<Job[]>('/api/jobs'),

  createJob: (payload: {
    name: string;
    clientName?: string;
    job?: string;
    policyNo?: string;
    claimNo?: string;
    clientId?: number | null;
    jobDescription?: string;
    startDate: string;
    endDate: string;
    staffId?: number | null;
  }) =>
    request<Job>('/api/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateJob: (
    id: number,
    payload: Partial<{
      name: string;
      startDate: string;
      endDate: string;
      status: JobStatus;
      paymentStatus: PaymentStatus;
      staffId: number | null;
      jobDescription: string;
    }>
  ) =>
    request<Job>(`/api/jobs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listClients: () => request<Client[]>('/api/clients'),

  createClient: (payload: Omit<Client, 'id'>) =>
    request<Client>('/api/clients', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listStaff: () => request<Staff[]>('/api/staff'),

  createStaff: (payload: {
    firstName: string;
    lastName: string;
    status?: StaffStatus;
    specialty?: string;
  }) =>
    request<Staff>('/api/staff', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStaff: (id: number, payload: { status?: StaffStatus; specialty?: string }) =>
    request<Staff>(`/api/staff/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listIncomes: () => request<Income[]>('/api/finance/income'),

  createIncome: (payload: {
    jobId?: number | null;
    title: string;
    amount: number;
    status?: IncomeStatus;
    category?: Category;
    invoiceDescription?: string;
  }) =>
    request<Income>('/api/finance/income', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateIncome: (
    id: number,
    payload: Partial<{
      title: string;
      amount: number;
      status: IncomeStatus;
      category: Category;
    }>
  ) =>
    request<Income>(`/api/finance/income/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteIncome: (id: number) =>
    request<void>(`/api/finance/income/${id}`, { method: 'DELETE' }),

  listExpenses: () => request<Expense[]>('/api/finance/expenses'),

  createExpense: (payload: {
    title: string;
    amount: number;
    status?: ExpenseStatus;
    category?: Category;
  }) =>
    request<Expense>('/api/finance/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateExpense: (
    id: number,
    payload: Partial<{
      title: string;
      amount: number;
      status: ExpenseStatus;
      category: Category;
    }>
  ) =>
    request<Expense>(`/api/finance/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteExpense: (id: number) =>
    request<void>(`/api/finance/expenses/${id}`, { method: 'DELETE' }),

  listFiles: () => request<StoredFile[]>('/api/files'),

  uploadFile: (file: File, jobId?: number | null) => {
    const form = new FormData();
    form.append('document', file);
    if (jobId != null) {
      form.append('jobId', String(jobId));
    }
    return request<StoredFile>('/api/files/upload', {
      method: 'POST',
      body: form,
    });
  },
};
