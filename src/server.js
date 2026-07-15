// src/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const prisma = new PrismaClient();
const app = express();

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-2025';

const signToken = (user) => jwt.sign(
  { id: user.id, username: user.username, role: user.role },
  JWT_SECRET,
  { expiresIn: '8h' }
);

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'توکن لازم است' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const u = await prisma.user.findUnique({ where: { id: payload.id }});
    return u;
  } catch { return null; }
}

// middlewares
async function auth(req, res, next) {
  const user = await getUserFromToken(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  req.user = user;
  next();
}
function permit(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).send('unauth');
    if (req.user.role === 'ADMIN' || roles.includes(req.user.role)) return next();
    return res.status(403).json({ error: 'forbidden' });
  };
}

// simple workflow template based on flowchart you provided
const workflowTemplate = [
  { name: 'مراجعه متقاضی', unitRole: 'APPLICANT' },
  { name: 'تکمیل فرم درخواست', unitRole: 'MANAGEMENT' },
  { name: 'بررسی و انتخاب برند', unitRole: 'MANAGEMENT' },
  { name: 'ارجاع به واحد مارکتینگ', unitRole: 'MARKETING' },
  { name: 'اعلام شرایط اولیه جهت واگذاری', unitRole: 'MARKETING' },
  { name: 'بررسی و تحقیق در رابطه با برند', unitRole: 'MARKETING' },
  { name: 'تهیه مستندات و نتیجه تحقیق', unitRole: 'MARKETING' },
  { name: 'جلسه حضوری و اعلام شرایط و توافقات', unitRole: 'MANAGEMENT' },
  { name: 'ارجاع به واحد حقوقی جهت تنظیم قرارداد', unitRole: 'LEGAL' },
  { name: 'اعلام مدرک مورد نیاز جهت تنظیم قرارداد', unitRole: 'LEGAL' },
  { name: 'تنظیم قرارداد', unitRole: 'LEGAL' },
  { name: 'دریافت چک و ضمانت توسط مالی', unitRole: 'FINANCE' },
  { name: 'اعلام اتمام فرایند قرارداد', unitRole: 'FINANCE' },
  { name: 'صورت جلسه تحویل واحد', unitRole: 'EXECUTION' },
  { name: 'ارائه طرح سه بعدی برای شروع کار', unitRole: 'EXECUTION' },
  { name: 'صدور مجوز فعالیت', unitRole: 'MANAGEMENT' },
  { name: 'اعلام شروع به کار واحد به مدیریت', unitRole: 'MANAGEMENT' }
];

// Auth routes
app.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await prisma.user.findUnique({ where: { username } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'نام کاربری یا رمز عبور اشتباه است' });
    }

    res.json({
      token: signToken(user),
      user: { username: user.username, role: user.role }
    });
  } catch (err) {
    console.error('خطا در لاگین:', err);
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// ثبت‌نام
app.post('/auth/register', async (req, res) => {
  const { username, password, role } = req.body;
  if (!username?.trim()) return res.status(400).json({ error: 'نام کاربری الزامی است' });
  if (!password || password.length < 6) return res.status(400).json({ error: 'رمز عبور باید حداقل ۶ کاراکتر باشد' });

  const finalRole = role && role.trim() ? role.trim().toUpperCase() : 'APPLICANT';
  try {
    const existingUser = await prisma.user.findUnique({ where: { username: username.trim() } });
    if (existingUser) return res.status(409).json({ error: 'این نام کاربری قبلاً استفاده شده است' });

  // نقش پیش‌فرض اگر نفرستاده باشه
  const userRole = role && ['ADMIN','MANAGEMENT','MARKETING','LEGAL','FINANCE','EXECUTION','APPLICANT'].includes(role)
    ? role 
    : 'APPLICANT';

  const hashed = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      username,
      password: hashed,
      role: userRole
    }
  });

  const token = sign(user);

  res.json({
    message: 'یوزر با موفقیت ساخته شد',
    token,
    user: { id: user.id, username: user.username, role: user.role }
  });
});
// Create workflow (applicant or management can create initial request)
app.post('/workflows', auth, upload.single('file'), async (req, res) => {
  // For MVP allow MANAGEMENT or APPLICANT or ADMIN to create
  if (!['ADMIN','MANAGEMENT','APPLICANT'].includes(req.user.role)) return res.status(403).json({ error: 'not allowed' });

  const { title, applicant } = req.body;
  if (!title) return res.status(400).json({ error: 'title required' });

  const workflow = await prisma.workflow.create({
    data: {
      title,
      applicant: applicant || req.user.username
    }
  });

  // create steps from template
  for (let i = 0; i < workflowTemplate.length; i++) {
    const s = workflowTemplate[i];
    await prisma.step.create({
      data: {
        workflowId: workflow.id,
        name: s.name,
        unitRole: s.unitRole,
        ord: i + 1
      }
    });
  }

  res.json({ workflowId: workflow.id });
});

// list workflows (admin see all, others see all for now — refine later)
app.get('/workflows', auth, async (req, res) => {
  if (req.user.role === 'ADMIN') {
    const w = await prisma.workflow.findMany({ include: { steps: true }});
    return res.json(w);
  }
  // simple: return workflows where any step has your role OR you are applicant
  const list = await prisma.$queryRaw`
    SELECT DISTINCT w.* FROM Workflow w
    LEFT JOIN Step s ON s.workflowId = w.id
    WHERE w.applicant = ${req.user.username} OR s.unitRole = ${req.user.role}
    ORDER BY w.createdAt DESC
  `;
  return res.json(list);
});

// جزئیات فرآیند
app.get('/workflows/:id', authenticateToken, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const workflow = await prisma.workflow.findUnique({
      where: { id },
      include: {
        steps: {
          orderBy: { ord: 'asc' },
          include: {
            approver: { select: { username: true } },
            rejecter: { select: { username: true } },
            reports: { include: { author: { select: { username: true, role: true } } }, orderBy: { createdAt: 'asc' } }
          }
        }
      }
    });

    if (!workflow) return res.status(404).json({ error: 'فرآیند یافت نشد' });
    res.json(workflow);
  } catch (err) {
    res.status(500).json({ error: 'خطای سرور در دریافت جزئیات' });
  }
});

// افزودن گزارش معمولی
app.post('/workflows/:id/steps/:stepId/report', authenticateToken, async (req, res) => {
  const stepId = parseInt(req.params.stepId);
  const { content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'محتوای گزارش الزامی است' });

  const latest = await prisma.reportVersion.findFirst({
    where: { stepId },
    orderBy: { version: 'desc' }
  });
  const version = latest ? latest.version + 1 : 1;
  const fileUrl = req.file ? `/uploads/${path.basename(req.file.path)}` : null;

  const rv = await prisma.reportVersion.create({
    data: {
      stepId,
      authorId: req.user.id,
      content,
      fileUrl,
      version
    }
  });

  // keep step status pending until approved by role action
  await prisma.step.update({ where: { id: stepId }, data: { status: 'PENDING' }});

  res.json({ ok: true, reportVersion: rv });
});

// approve a step
app.post('/workflows/:workflowId/steps/:stepId/approve', auth, async (req, res) => {
  const stepId = parseInt(req.params.stepId);
  const step = await prisma.step.findUnique({ where: { id: stepId }, include: { workflow: true }});
  if (!step) return res.status(404).json({ error: 'step not found' });

  if (req.user.role !== 'ADMIN' && req.user.role !== step.unitRole) {
    return res.status(403).json({ error: 'not allowed to approve this step' });
  }

  await prisma.step.update({ where: { id: stepId }, data: { status: 'APPROVED' }});

  // check if there is a next step
  const next = await prisma.step.findFirst({
    where: { workflowId: step.workflowId, ord: { gt: step.ord } },
    orderBy: { ord: 'asc' }
  });

  if (!next) {
    // finished
    await prisma.workflow.update({ where: { id: step.workflowId }, data: { status: 'COMPLETED' }});
  }

  res.json({ ok: true, nextStep: next ? next.id : null });
});

// reject a step -> archive workflow
app.post('/workflows/:workflowId/steps/:stepId/reject', auth, async (req, res) => {
  const stepId = parseInt(req.params.stepId);
  const step = await prisma.step.findUnique({ where: { id: stepId }, include: { workflow: true }});
  if (!step) return res.status(404).json({ error: 'step not found' });

  if (req.user.role !== 'MANAGEMENT' && req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'فقط مدیریت به این بخش دسترسی دارد.' });
  }

  await prisma.step.update({ where: { id: stepId }, data: { status: 'REJECTED' }});
  await prisma.workflow.update({ where: { id: step.workflowId }, data: { status: 'REJECTED' }});

  res.json({ ok: true });
});

const PORT = 3009;
app.listen(PORT, () => {
  console.log(`سرور روی http://localhost:${PORT} فعال است.`);
});