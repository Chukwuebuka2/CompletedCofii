import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { store } from './server/store';
import type { AuthUser, StaffStatus, SystemRole } from './src/types';

const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret-in-production';

interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

function signToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.username,
      id: user.id,
      roles: user.roles,
    },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { sub: string; id: number };
    const found = store.users.find((u) => u.id === decoded.id || u.username === decoded.sub);
    if (!found) {
      return res.status(401).json({ error: 'User not found' });
    }
    const { passwordHash: _, ...publicUser } = found;
    req.user = publicUser;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRoles(...allowed: SystemRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const hasRole = req.user.roles.some((r) => allowed.includes(r));
    if (!hasRole) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowed.join(' or ')}`,
      });
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'cofii-global-api-gateway',
      timestamp: new Date().toISOString(),
    });
  });

  // ============================================================================
  // AUTH SECURITY ROUTES (/cofii/* & /api/auth/*)
  // ============================================================================
  const handleLogin = async (req: Request, res: Response) => {
    const { username, password } = req.body ?? {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    const user = store.users.find(
      (u) => u.username.toLowerCase() === String(username).trim().toLowerCase()
    );
    if (!user || !bcrypt.compareSync(String(password), user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    const { passwordHash: _, ...publicUser } = user;
    const token = signToken(publicUser);
    return res.json({ token, user: publicUser });
  };

  app.post('/cofii/login', handleLogin);
  app.post('/api/auth/login', handleLogin);

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  app.get(
    '/api/users',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN'),
    (_req, res) => {
      res.json(
        store.users.map(({ passwordHash: _, ...u }) => u)
      );
    }
  );

  const handleRegister = (req: AuthenticatedRequest, res: Response) => {
    const { firstname, lastname, username, password, roles, role } = req.body ?? {};
    if (!firstname || !lastname || !username || !password) {
      return res.status(400).json({ error: 'All user fields are required' });
    }
    try {
      const requestedRoles: SystemRole[] = Array.isArray(roles)
        ? roles
        : Array.isArray(role)
          ? role
          : role
            ? [role]
            : ['FEILD_OFFICER'];
      const created = store.createUser({
        firstname,
        lastname,
        username,
        password,
        roles: requestedRoles,
      });
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };

  app.post('/cofii/register', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN'), handleRegister);
  app.post('/api/auth/register', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN'), handleRegister);

  const handleChangePassword = (req: AuthenticatedRequest, res: Response) => {
    const { currentPassword, newPassword, confirmPassword } = req.body ?? {};
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    const target = store.users.find((u) => u.id === req.user!.id);
    if (!target) return res.status(404).json({ error: 'User not found' });

    if (!currentPassword || !bcrypt.compareSync(String(currentPassword), target.passwordHash)) {
      return res.status(400).json({ error: 'Wrong current password' });
    }
    if (!newPassword || newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New password and confirmation do not match' });
    }
    target.passwordHash = bcrypt.hashSync(String(newPassword), 10);
    res.json({ message: 'Password Changed' });
  };

  app.patch('/cofii/changepassword', requireAuth, handleChangePassword);
  app.patch('/api/auth/changepassword', requireAuth, handleChangePassword);

  // ============================================================================
  // CLIENT ROUTES (/client/* & /api/clients/*)
  // ============================================================================
  app.get('/client/all', requireAuth, (_req, res) => {
    res.json(store.clients);
  });
  app.get('/api/clients', requireAuth, (_req, res) => {
    res.json(store.clients);
  });

  app.get('/client/:id', requireAuth, (req, res) => {
    const client = store.clients.find((c) => c.id === Number(req.params.id));
    if (!client) return res.status(404).json({ error: 'Client not found' });
    res.json(client);
  });

  const handleCreateClient = (req: Request, res: Response) => {
    const { clientName, clientEmail, phoneNumber } = req.body ?? {};
    if (!clientName || !clientEmail) {
      return res.status(400).json({ error: 'Client name and email are required' });
    }
    const created = store.createClient({
      clientName,
      clientEmail,
      phoneNumber: phoneNumber || '',
    });
    res.status(201).json(created);
  };

  app.put('/client/create', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN'), handleCreateClient);
  app.post('/api/clients', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN'), handleCreateClient);

  // ============================================================================
  // STAFF ROUTES (/staff/* & /api/staff/*)
  // ============================================================================
  app.get('/staff', requireAuth, (_req, res) => res.json(store.staff));
  app.get('/staff/', requireAuth, (_req, res) => res.json(store.staff));
  app.get('/api/staff', requireAuth, (_req, res) => res.json(store.staff));

  app.get('/staff/availablestaff', requireAuth, (_req, res) => {
    res.json(store.staff.filter((s) => s.status === 'Available'));
  });
  app.get('/api/staff/available', requireAuth, (_req, res) => {
    res.json(store.staff.filter((s) => s.status === 'Available'));
  });

  app.get('/staff/:id', requireAuth, (req, res) => {
    const member = store.staff.find((s) => s.id === Number(req.params.id));
    if (!member) return res.status(404).json({ error: 'Staff not found' });
    res.json(member);
  });

  const handleCreateStaff = (req: Request, res: Response) => {
    const { firstName, lastName, status, specialty } = req.body ?? {};
    if (!firstName || !lastName) {
      return res.status(400).json({ error: 'First name and last name are required' });
    }
    const created = store.createStaff({ firstName, lastName, status, specialty });
    res.status(201).json(created);
  };

  app.post('/staff/createstaff', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN'), handleCreateStaff);
  app.post('/api/staff', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN'), handleCreateStaff);

  app.patch(
    '/api/staff/:id',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN'),
    (req, res) => {
      const member = store.staff.find((s) => s.id === Number(req.params.id));
      if (!member) return res.status(404).json({ error: 'Staff not found' });
      const { status, specialty } = req.body ?? {};
      if (status) member.status = status as StaffStatus;
      if (specialty !== undefined) member.specialty = specialty;
      res.json(member);
    }
  );

  // ============================================================================
  // JOB / CLAIMS ROUTES (/jobs/* & /api/jobs/*)
  // ============================================================================
  app.get('/jobs', requireAuth, (_req, res) => res.json(store.getEnrichedJobs()));
  app.get('/jobs/', requireAuth, (_req, res) => res.json(store.getEnrichedJobs()));
  app.get('/api/jobs', requireAuth, (_req, res) => res.json(store.getEnrichedJobs()));

  app.get('/jobs/assignedJob', requireAuth, (req, res) => {
    const assigned = String(req.query.assigned) === 'true';
    const jobs = store.getEnrichedJobs().filter((j) =>
      assigned ? j.staffId != null : j.staffId == null
    );
    res.json(jobs);
  });

  app.get('/jobs/:id', requireAuth, (req, res) => {
    const job = store.getEnrichedJob(Number(req.params.id));
    if (!job) return res.status(404).json({ error: "Couldn't find job" });
    res.json(job);
  });

  app.get('/jobs/job/:id', requireAuth, (req, res) => {
    const job = store.getEnrichedJob(Number(req.params.id));
    if (!job) return res.status(404).json({ error: "Couldn't find job" });
    res.json(job);
  });

  const handleCreateJob = (req: Request, res: Response) => {
    try {
      const { name, startDate, endDate } = req.body ?? {};
      if (!name || !startDate || !endDate) {
        return res.status(400).json({ error: 'Job name, startDate, and endDate are required' });
      }
      const created = store.createJob(req.body);
      res.status(201).json(created);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };

  app.post('/jobs', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'LEAD_ADJUSTER'), handleCreateJob);
  app.post('/api/jobs', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'LEAD_ADJUSTER'), handleCreateJob);

  const handleUpdateJob = (req: Request, res: Response) => {
    try {
      const updated = store.updateJob(Number(req.params.id), req.body ?? {});
      res.json(updated);
    } catch (err) {
      const msg = (err as Error).message;
      res.status(msg.includes('not found') ? 404 : 400).json({ error: msg });
    }
  };

  app.patch('/jobs/:id', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'LEAD_ADJUSTER'), handleUpdateJob);
  app.patch('/api/jobs/:id', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'LEAD_ADJUSTER'), handleUpdateJob);

  // ============================================================================
  // FINANCE ROUTES (/cofii/income/*, /expenses/*, /api/finance/*)
  // ============================================================================
  app.get(
    '/cofii/income/all',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'),
    (_req, res) => res.json(store.incomes)
  );
  app.get(
    '/api/finance/income',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'),
    (_req, res) => res.json(store.incomes)
  );

  app.get(
    '/cofii/income/:id',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'),
    (req, res) => {
      const item = store.incomes.find((i) => i.id === Number(req.params.id));
      if (!item) return res.status(404).json({ error: 'Income record not found' });
      res.json(item);
    }
  );

  const handleCreateIncome = (req: Request, res: Response) => {
    const { title, amount, jobId, status, category, date, invoiceDescription } = req.body ?? {};
    const resolvedJobId = req.params.jobId ? Number(req.params.jobId) : jobId ?? null;
    if (!title || amount == null || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Valid title and positive amount are required' });
    }
    const created = store.createIncome({
      jobId: resolvedJobId,
      title,
      amount: Number(amount),
      status,
      category,
      date,
      invoiceDescription,
    });
    res.status(201).json(created);
  };

  app.post('/cofii/newincome', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleCreateIncome);
  app.post('/cofii/newincome/:jobId', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleCreateIncome);
  app.post('/api/finance/income', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleCreateIncome);

  const handleUpdateIncome = (req: Request, res: Response) => {
    try {
      const updated = store.updateIncome(Number(req.params.id), req.body ?? {});
      res.json(updated);
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  };

  app.put('/cofii/income/:id', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleUpdateIncome);
  app.put('/api/finance/income/:id', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleUpdateIncome);

  const handleDeleteIncome = (req: Request, res: Response) => {
    const idx = store.incomes.findIndex((i) => i.id === Number(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Income record not found' });
    store.incomes.splice(idx, 1);
    res.status(204).send();
  };

  app.delete('/cofii/income/:id', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleDeleteIncome);
  app.delete('/api/finance/income/:id', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleDeleteIncome);

  app.get(
    '/expenses',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'),
    (_req, res) => res.json(store.expenses)
  );
  app.get(
    '/api/finance/expenses',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'),
    (_req, res) => res.json(store.expenses)
  );

  app.get(
    '/expenses/:id',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'),
    (req, res) => {
      const item = store.expenses.find((e) => e.id === Number(req.params.id));
      if (!item) return res.status(404).json({ error: 'Expense record not found' });
      res.json(item);
    }
  );

  const handleCreateExpense = (req: Request, res: Response) => {
    const { title, amount, status, category, date } = req.body ?? {};
    if (!title || amount == null || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Valid title and positive amount are required' });
    }
    const created = store.createExpense({
      title,
      amount: Number(amount),
      status,
      category,
      date,
    });
    res.status(201).json(created);
  };

  app.post('/expenses', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleCreateExpense);
  app.post('/api/finance/expenses', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleCreateExpense);

  const handleUpdateExpense = (req: Request, res: Response) => {
    try {
      const updated = store.updateExpense(Number(req.params.id), req.body ?? {});
      res.json(updated);
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  };

  app.put('/expenses/:id', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleUpdateExpense);
  app.put('/api/finance/expenses/:id', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleUpdateExpense);

  const handleDeleteExpense = (req: Request, res: Response) => {
    const idx = store.expenses.findIndex((e) => e.id === Number(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Expense record not found' });
    store.expenses.splice(idx, 1);
    res.status(204).send();
  };

  app.delete('/expenses/:id', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleDeleteExpense);
  app.delete('/api/finance/expenses/:id', requireAuth, requireRoles('SUPER_ADMIN', 'ADMIN', 'FINANCE'), handleDeleteExpense);

  // ============================================================================
  // STORAGE / DOCUMENT VAULT ROUTES (/Files/* & /api/files/*)
  // ============================================================================
  app.get('/api/files', requireAuth, (_req, res) => {
    res.json(
      store.files.map(({ buffer: _, ...meta }) => meta)
    );
  });

  const handleFileUpload = (req: AuthenticatedRequest, res: Response) => {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No document file provided' });
    }
    const rawJobId = req.body?.jobId ?? req.params?.id;
    const jobId = rawJobId ? Number(rawJobId) : null;
    const saved = store.addFile({
      jobId: Number.isFinite(jobId) ? jobId : null,
      name: file.originalname,
      type: file.mimetype,
      buffer: file.buffer,
    });
    res.status(201).json(saved);
  };

  app.post('/Files/upload', requireAuth, upload.single('document'), handleFileUpload);
  app.post('/api/files/upload', requireAuth, upload.single('document'), handleFileUpload);
  app.post(
    '/jobs/:id/uploadDocuments',
    requireAuth,
    requireRoles('SUPER_ADMIN', 'ADMIN', 'FEILD_OFFICER', 'LEAD_ADJUSTER'),
    upload.single('document'),
    handleFileUpload
  );

  app.get('/Files/getimage/:id', (req, res) => {
    const file = store.files.find((f) => f.id === Number(req.params.id));
    if (!file) {
      return res.status(404).json({ error: 'Document Not Found' });
    }
    res.setHeader('Content-Type', file.type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${file.name}"`);
    res.send(file.buffer);
  });

  // ============================================================================
  // VITE / STATIC FRONTEND SERVING
  // ============================================================================
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Server Error]', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cofii Global Loss Adjusters running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
