export type SystemRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'FINANCE'
  | 'FEILD_OFFICER'
  | 'LEAD_ADJUSTER';

export type JobStatus = 'Completed' | 'Suspended' | 'Unpaid' | 'Paid';
export type PaymentStatus = 'Paid' | 'Unpaid';
export type StaffStatus = 'Suspended' | 'Leave' | 'Available' | 'Sacked';
export type IncomeStatus = 'RECEIVED' | 'PENDING' | 'SCHEDULED' | 'DELAYED';
export type ExpenseStatus = 'PAID' | 'PENDING' | 'SCHEDULED' | 'DELAYED';
export type Category =
  | 'SALARY'
  | 'BONUS'
  | 'WORK'
  | 'FOOD'
  | 'TRANSPORT'
  | 'FUEL'
  | 'HOUSING'
  | 'UTILITIES'
  | 'HEALTH';

export interface AuthUser {
  id: number;
  firstname: string;
  lastname: string;
  username: string;
  roles: SystemRole[];
}

export interface Client {
  id: number;
  clientName: string;
  clientEmail: string;
  phoneNumber: string;
}

export interface Staff {
  id: number;
  firstName: string;
  lastName: string;
  status: StaffStatus;
  specialty?: string;
}

export interface JobDocumentRef {
  id: number;
  documentId: string;
  name: string;
  type: string;
}

export interface Job {
  id: number;
  name: string;
  clientName: string;
  job: string;
  policyNo: string;
  claimNo: string;
  clientId: number | null;
  jobDescription: string;
  startDate: string;
  endDate: string;
  status: JobStatus;
  paymentStatus: PaymentStatus;
  staffId: number | null;
  staff?: Staff | null;
  client?: Client | null;
  documents: JobDocumentRef[];
}

export interface InvoiceRef {
  id: number;
  jobId: number | null;
  description: string;
}

export interface Income {
  id: number;
  jobId: number | null;
  title: string;
  amount: number;
  vatAmount: number;
  total: number;
  date: string;
  status: IncomeStatus;
  category: Category;
  invoice: InvoiceRef | null;
}

export interface Expense {
  id: number;
  title: string;
  amount: number;
  date: string;
  status: ExpenseStatus;
  category: Category;
}

export interface StoredFile {
  id: number;
  jobId: number | null;
  name: string;
  type: string;
  size: number;
  uploadedAt: string;
  url: string;
}
