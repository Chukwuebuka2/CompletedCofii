import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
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
} from '../src/types';

export interface StoredUser extends AuthUser {
  passwordHash: string;
}

export interface StoredFileBinary extends StoredFile {
  buffer: Buffer;
}

const VAT_RATE = 0.075; // 7.5% VAT per Income.java

export function computeVat(amount: number): { vatAmount: number; total: number } {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const vatAmount = Math.round(safeAmount * VAT_RATE * 100) / 100;
  const total = Math.round((safeAmount + vatAmount) * 100) / 100;
  return { vatAmount, total };
}

class InMemoryStore {
  users: StoredUser[] = [];
  clients: Client[] = [];
  staff: Staff[] = [];
  jobs: Job[] = [];
  incomes: Income[] = [];
  expenses: Expense[] = [];
  files: StoredFileBinary[] = [];

  private nextIds = {
    user: 1,
    client: 1,
    staff: 1,
    job: 1,
    income: 1,
    expense: 1,
    invoice: 1001,
    file: 1,
    docRef: 1,
  };

  constructor() {
    this.seed();
  }

  private seed() {
    const adminUsername = process.env.ADMIN_USERNAME || 'Udobi Ikechukwu';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    this.users = [
      {
        id: this.nextIds.user++,
        firstname: 'Udobi',
        lastname: 'Ikechukwu',
        username: adminUsername,
        passwordHash: bcrypt.hashSync(adminPassword, 10),
        roles: ['SUPER_ADMIN'],
      },
      {
        id: this.nextIds.user++,
        firstname: 'Amaka',
        lastname: 'Okafor',
        username: 'amaka.finance',
        passwordHash: bcrypt.hashSync('finance123', 10),
        roles: ['FINANCE'],
      },
      {
        id: this.nextIds.user++,
        firstname: 'Tunde',
        lastname: 'Balogun',
        username: 'tunde.field',
        passwordHash: bcrypt.hashSync('field123', 10),
        roles: ['FEILD_OFFICER'],
      },
      {
        id: this.nextIds.user++,
        firstname: 'Chidi',
        lastname: 'Nwosu',
        username: 'chidi.lead',
        passwordHash: bcrypt.hashSync('lead123', 10),
        roles: ['LEAD_ADJUSTER', 'ADMIN'],
      },
    ];

    this.clients = [
      {
        id: this.nextIds.client++,
        clientName: 'Leadway Assurance Co. Ltd',
        clientEmail: 'claims@leadway-assurance.example.com',
        phoneNumber: '+234 803 410 9200',
      },
      {
        id: this.nextIds.client++,
        clientName: 'AXA Mansard Marine Underwriters',
        clientEmail: 'marine.claims@axamansard.example.com',
        phoneNumber: '+234 809 772 1140',
      },
      {
        id: this.nextIds.client++,
        clientName: 'Custodian & Allied Insurance',
        clientEmail: 'corporate.loss@custodian.example.com',
        phoneNumber: '+234 802 554 3890',
      },
    ];

    this.staff = [
      {
        id: this.nextIds.staff++,
        firstName: 'Tunde',
        lastName: 'Balogun',
        status: 'Available',
        specialty: 'Marine Cargo & Port Survey',
      },
      {
        id: this.nextIds.staff++,
        firstName: 'Chidi',
        lastName: 'Nwosu',
        status: 'Available',
        specialty: 'Industrial Fire & Warehouse Loss',
      },
      {
        id: this.nextIds.staff++,
        firstName: 'Ngozi',
        lastName: 'Adeyemi',
        status: 'Leave',
        specialty: 'Engineering & Plant Machinery',
      },
      {
        id: this.nextIds.staff++,
        firstName: 'Ibrahim',
        lastName: 'Musa',
        status: 'Available',
        specialty: 'Commercial Property & Perils',
      },
    ];

    // Seed images from src/assets/images if present
    this.seedImageFile('claim_warehouse_inspection_1796684687688.jpg', 1);
    this.seedImageFile('claim_marine_cargo_1796684688467.jpg', 2);

    this.jobs = [
      {
        id: this.nextIds.job++,
        name: 'Apapa Cold-Storage Warehouse Fire Assessment',
        clientName: 'Leadway Assurance Co. Ltd',
        job: 'Commercial Fire Loss Survey',
        policyNo: 'POL-FIR-2026-0884',
        claimNo: 'CLM-LA-4410',
        clientId: 1,
        jobDescription:
          'On-site structural damage survey, inventory salvage valuation, and root-cause electrical assessment for Unit B cold-storage bay.',
        startDate: '2026-11-18',
        endDate: '2026-12-10',
        status: 'Completed',
        paymentStatus: 'Paid',
        staffId: 2,
        documents: this.files
          .filter((f) => f.jobId === 1)
          .map((f) => ({
            id: this.nextIds.docRef++,
            documentId: String(f.id),
            name: f.name,
            type: f.type,
          })),
      },
      {
        id: this.nextIds.job++,
        name: 'Tin Can Island Containerized Cargo Water Ingress',
        clientName: 'AXA Mansard Marine Underwriters',
        job: 'Marine Cargo Survey',
        policyNo: 'POL-MAR-2026-1920',
        claimNo: 'CLM-AXA-7732',
        clientId: 2,
        jobDescription:
          'Joint container unstuffing inspection, moisture meter testing, and consignee loss quantification for 4x 40ft containers.',
        startDate: '2026-11-26',
        endDate: '2026-12-18',
        status: 'Unpaid',
        paymentStatus: 'Unpaid',
        staffId: 1,
        documents: this.files
          .filter((f) => f.jobId === 2)
          .map((f) => ({
            id: this.nextIds.docRef++,
            documentId: String(f.id),
            name: f.name,
            type: f.type,
          })),
      },
      {
        id: this.nextIds.job++,
        name: 'Ikeja Industrial Turbine Mechanical Breakdown',
        clientName: 'Custodian & Allied Insurance',
        job: 'Engineering & Machinery Claim',
        policyNo: 'POL-ENG-2026-0512',
        claimNo: 'CLM-CUS-3109',
        clientId: 3,
        jobDescription:
          'Pending field adjuster dispatch for rotor bearing failure verification and OEM replacement cost benchmarking.',
        startDate: '2026-12-03',
        endDate: '2026-12-22',
        status: 'Suspended',
        paymentStatus: 'Unpaid',
        staffId: null,
        documents: [],
      },
    ];

    const inc1 = computeVat(2450000);
    const inc2 = computeVat(1850000);
    const inc3 = computeVat(960000);

    this.incomes = [
      {
        id: this.nextIds.income++,
        jobId: 1,
        title: 'Final Adjusting Fee — Apapa Warehouse Fire (CLM-LA-4410)',
        amount: 2450000,
        vatAmount: inc1.vatAmount,
        total: inc1.total,
        date: '2026-11-30T10:30:00Z',
        status: 'RECEIVED',
        category: 'WORK',
        invoice: {
          id: this.nextIds.invoice++,
          jobId: 1,
          description: 'Loss adjusting survey, forensic report & settlement schedule',
        },
      },
      {
        id: this.nextIds.income++,
        jobId: 2,
        title: 'Marine Cargo Survey Retainer — Tin Can Island (CLM-AXA-7732)',
        amount: 1850000,
        vatAmount: inc2.vatAmount,
        total: inc2.total,
        date: '2026-12-04T14:00:00Z',
        status: 'PENDING',
        category: 'WORK',
        invoice: {
          id: this.nextIds.invoice++,
          jobId: 2,
          description: 'Port inspection & moisture damage quantification fee',
        },
      },
      {
        id: this.nextIds.income++,
        jobId: 3,
        title: 'Preliminary Engineering Mobilization — Ikeja Turbine',
        amount: 960000,
        vatAmount: inc3.vatAmount,
        total: inc3.total,
        date: '2026-12-07T09:15:00Z',
        status: 'SCHEDULED',
        category: 'WORK',
        invoice: {
          id: this.nextIds.invoice++,
          jobId: 3,
          description: 'Initial engineering loss inspection mobilization',
        },
      },
    ];

    this.expenses = [
      {
        id: this.nextIds.expense++,
        title: 'Field Survey Vehicle Fleet Fuel & Toll Allowance',
        amount: 185000,
        date: '2026-12-01T08:45:00Z',
        status: 'PAID',
        category: 'FUEL',
      },
      {
        id: this.nextIds.expense++,
        title: 'Port Terminal Access & Cargo Handling Escort',
        amount: 142500,
        date: '2026-12-03T11:20:00Z',
        status: 'PAID',
        category: 'TRANSPORT',
      },
      {
        id: this.nextIds.expense++,
        title: 'December Lead & Field Adjuster Payroll',
        amount: 1650000,
        date: '2026-12-06T16:00:00Z',
        status: 'SCHEDULED',
        category: 'SALARY',
      },
      {
        id: this.nextIds.expense++,
        title: 'Lagos HQ Office Power & Cloud Backup Utilities',
        amount: 210000,
        date: '2026-12-05T13:10:00Z',
        status: 'PENDING',
        category: 'UTILITIES',
      },
    ];
  }

  private seedImageFile(filename: string, jobId: number) {
    const filePath = path.resolve(process.cwd(), 'src', 'assets', 'images', filename);
    if (!fs.existsSync(filePath)) return;
    const buffer = fs.readFileSync(filePath);
    const id = this.nextIds.file++;
    this.files.push({
      id,
      jobId,
      name: filename,
      type: 'image/jpeg',
      size: buffer.length,
      uploadedAt: new Date().toISOString(),
      url: `/Files/getimage/${id}`,
      buffer,
    });
  }

  getEnrichedJobs(): Job[] {
    return this.jobs.map((job) => ({
      ...job,
      staff: job.staffId != null ? this.staff.find((s) => s.id === job.staffId) ?? null : null,
      client: job.clientId != null ? this.clients.find((c) => c.id === job.clientId) ?? null : null,
    }));
  }

  getEnrichedJob(id: number): Job | undefined {
    const job = this.jobs.find((j) => j.id === id);
    if (!job) return undefined;
    return {
      ...job,
      staff: job.staffId != null ? this.staff.find((s) => s.id === job.staffId) ?? null : null,
      client: job.clientId != null ? this.clients.find((c) => c.id === job.clientId) ?? null : null,
    };
  }

  createUser(input: {
    firstname: string;
    lastname: string;
    username: string;
    password: string;
    roles: SystemRole[];
  }): AuthUser {
    const existing = this.users.find(
      (u) => u.username.toLowerCase() === input.username.trim().toLowerCase()
    );
    if (existing) {
      throw new Error('Username already exists');
    }
    const created: StoredUser = {
      id: this.nextIds.user++,
      firstname: input.firstname.trim(),
      lastname: input.lastname.trim(),
      username: input.username.trim(),
      passwordHash: bcrypt.hashSync(input.password, 10),
      roles: input.roles.length > 0 ? input.roles : ['FEILD_OFFICER'],
    };
    this.users.push(created);
    const { passwordHash: _, ...publicUser } = created;
    return publicUser;
  }

  createClient(input: Omit<Client, 'id'>): Client {
    const client: Client = {
      id: this.nextIds.client++,
      clientName: input.clientName.trim(),
      clientEmail: input.clientEmail.trim(),
      phoneNumber: input.phoneNumber.trim(),
    };
    this.clients.push(client);
    return client;
  }

  createStaff(input: { firstName: string; lastName: string; status?: StaffStatus; specialty?: string }): Staff {
    const member: Staff = {
      id: this.nextIds.staff++,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      status: input.status ?? 'Available',
      specialty: input.specialty?.trim() || 'General Loss Adjusting',
    };
    this.staff.push(member);
    return member;
  }

  createJob(input: {
    name: string;
    clientName?: string;
    job?: string;
    policyNo?: string;
    claimNo?: string;
    clientId?: number | null;
    jobDescription?: string;
    startDate: string;
    endDate: string;
    status?: JobStatus;
    paymentStatus?: PaymentStatus;
    temp?: number | null;
    staffId?: number | null;
  }): Job {
    if (input.startDate && input.endDate && input.startDate > input.endDate) {
      throw new Error('Invalid date input: startDate cannot be after endDate');
    }
    const resolvedStaffId = input.staffId ?? input.temp ?? null;
    if (resolvedStaffId != null && !this.staff.some((s) => s.id === resolvedStaffId)) {
      throw new Error('Staff not found');
    }
    const clientObj =
      input.clientId != null ? this.clients.find((c) => c.id === input.clientId) : undefined;

    const newJob: Job = {
      id: this.nextIds.job++,
      name: input.name.trim(),
      clientName: input.clientName?.trim() || clientObj?.clientName || 'Direct Corporate Client',
      job: input.job?.trim() || 'Loss Survey & Adjusting',
      policyNo: input.policyNo?.trim() || `POL-CG-${2026}-${100 + this.nextIds.job}`,
      claimNo: input.claimNo?.trim() || `CLM-CG-${4000 + this.nextIds.job}`,
      clientId: clientObj?.id ?? input.clientId ?? null,
      jobDescription: input.jobDescription?.trim() || 'Field loss assessment and claims documentation.',
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status ?? 'Unpaid',
      paymentStatus: input.paymentStatus ?? 'Unpaid',
      staffId: resolvedStaffId,
      documents: [],
    };
    this.jobs.unshift(newJob);
    return this.getEnrichedJob(newJob.id)!;
  }

  updateJob(
    id: number,
    patch: Partial<{
      name: string;
      startDate: string;
      endDate: string;
      status: JobStatus;
      paymentStatus: PaymentStatus;
      temp: number | null;
      staffId: number | null;
      jobDescription: string;
    }>
  ): Job {
    const job = this.jobs.find((j) => j.id === id);
    if (!job) {
      throw new Error('Job not found');
    }
    const nextStart = patch.startDate ?? job.startDate;
    const nextEnd = patch.endDate ?? job.endDate;
    if (nextStart && nextEnd && nextStart > nextEnd) {
      throw new Error('Invalid dates: startDate cannot be after endDate');
    }
    const nextStaffId = patch.staffId !== undefined ? patch.staffId : patch.temp;
    if (nextStaffId !== undefined) {
      if (nextStaffId !== null && !this.staff.some((s) => s.id === nextStaffId)) {
        throw new Error('Staff not found');
      }
      job.staffId = nextStaffId;
    }
    if (patch.name !== undefined && patch.name.trim()) {
      job.name = patch.name.trim();
    }
    if (patch.jobDescription !== undefined) {
      job.jobDescription = patch.jobDescription;
    }
    if (patch.status !== undefined) {
      job.status = patch.status;
    }
    if (patch.paymentStatus !== undefined) {
      job.paymentStatus = patch.paymentStatus;
    }
    job.startDate = nextStart;
    job.endDate = nextEnd;
    return this.getEnrichedJob(job.id)!;
  }

  addFile(input: {
    jobId: number | null;
    name: string;
    type: string;
    buffer: Buffer;
  }): StoredFile {
    const id = this.nextIds.file++;
    const fileRecord: StoredFileBinary = {
      id,
      jobId: input.jobId,
      name: input.name,
      type: input.type || 'application/octet-stream',
      size: input.buffer.length,
      uploadedAt: new Date().toISOString(),
      url: `/Files/getimage/${id}`,
      buffer: input.buffer,
    };
    this.files.unshift(fileRecord);

    if (input.jobId != null) {
      const job = this.jobs.find((j) => j.id === input.jobId);
      if (job) {
        job.documents.push({
          id: this.nextIds.docRef++,
          documentId: String(id),
          name: fileRecord.name,
          type: fileRecord.type,
        });
      }
    }

    const { buffer: _, ...meta } = fileRecord;
    return meta;
  }

  createIncome(input: {
    jobId?: number | null;
    title: string;
    amount: number;
    date?: string;
    status?: IncomeStatus;
    category?: Category;
    invoiceDescription?: string;
  }): Income {
    const { vatAmount, total } = computeVat(input.amount);
    const created: Income = {
      id: this.nextIds.income++,
      jobId: input.jobId ?? null,
      title: input.title.trim(),
      amount: input.amount,
      vatAmount,
      total,
      date: input.date || new Date().toISOString(),
      status: input.status ?? 'PENDING',
      category: input.category ?? 'WORK',
      invoice: {
        id: this.nextIds.invoice++,
        jobId: input.jobId ?? null,
        description:
          input.invoiceDescription?.trim() || `VAT-inclusive invoice for ${input.title.trim()}`,
      },
    };
    this.incomes.unshift(created);
    return created;
  }

  updateIncome(
    id: number,
    patch: Partial<{
      title: string;
      amount: number;
      status: IncomeStatus;
      category: Category;
      date: string;
    }>
  ): Income {
    const item = this.incomes.find((i) => i.id === id);
    if (!item) throw new Error('Income record not found');
    if (patch.title !== undefined) item.title = patch.title.trim();
    if (patch.amount !== undefined) {
      item.amount = patch.amount;
      const vat = computeVat(patch.amount);
      item.vatAmount = vat.vatAmount;
      item.total = vat.total;
    }
    if (patch.status !== undefined) item.status = patch.status;
    if (patch.category !== undefined) item.category = patch.category;
    if (patch.date !== undefined) item.date = patch.date;
    return item;
  }

  createExpense(input: {
    title: string;
    amount: number;
    date?: string;
    status?: ExpenseStatus;
    category?: Category;
  }): Expense {
    const created: Expense = {
      id: this.nextIds.expense++,
      title: input.title.trim(),
      amount: input.amount,
      date: input.date || new Date().toISOString(),
      status: input.status ?? 'PENDING',
      category: input.category ?? 'WORK',
    };
    this.expenses.unshift(created);
    return created;
  }

  updateExpense(
    id: number,
    patch: Partial<{
      title: string;
      amount: number;
      date: string;
      status: ExpenseStatus;
      category: Category;
    }>
  ): Expense {
    const item = this.expenses.find((e) => e.id === id);
    if (!item) throw new Error('Expense record not found');
    if (patch.title !== undefined) item.title = patch.title.trim();
    if (patch.amount !== undefined) item.amount = patch.amount;
    if (patch.date !== undefined) item.date = patch.date;
    if (patch.status !== undefined) item.status = patch.status;
    if (patch.category !== undefined) item.category = patch.category;
    return item;
  }
}

export const store = new InMemoryStore();
