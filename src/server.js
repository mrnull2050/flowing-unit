// server.js — نسخه نهایی، ۱۰۰٪ پایدار، هماهنگ با SQLite و اسکیما
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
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
    const user = await prisma.user.findUnique({ where: { id: payload.id } });
    if (!user) return res.status(401).json({ error: 'توکن نامعتبر' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'توکن منقضی یا نامعتبر است' });
  }
};
const workflowTemplate = [
  { name: 'مراجعه متقاضی', unitRole: 'APPLICANT', allowedRoles: ['APPLICANT', 'ADMIN'] }, 
  { name: 'تکمیل فرم متقاضی (واحد مارکتینگ)', unitRole: 'MARKETING', allowedRoles: ['MARKETING', 'ADMIN'] }, 
  { name: 'بازدید واحد (واحد امور کاربران)', unitRole: 'USER_AFFAIRS', allowedRoles: ['USER_AFFAIRS', 'ADMIN'] }, 
  { name: 'گزارش واحد مارکتینگ از فرد متقاضی', unitRole: 'MARKETING', allowedRoles: ['MARKETING', 'ADMIN'] }, 
  { name: 'ارائه به مدیریت (مارکتینگ)', unitRole: 'MARKETING', allowedRoles: ['MARKETING', 'ADMIN'] }, 
  
  // مرحله ۶: مشترک بین مدیریت و مارکتینگ
  { name: 'اعلام قیمت، تایید حضور متقاضی، ملاقات با متقاضی و واحد مارکتینگ', unitRole: 'MANAGEMENT', allowedRoles: ['MANAGEMENT', 'MARKETING', 'ADMIN'] }, 
  
  { name: 'واریز بیعانه، اعلام واحد مارکتینگ به واحد مالی', unitRole: 'MARKETING', allowedRoles: ['MARKETING', 'FINANCE', 'ADMIN'] }, 
  
  // مرحله ۸: مشترک بین مارکتینگ و اجرایی
  { name: 'اهدا فرم تقاضا + مدارک + فیش واریزی (مارکتینگ و اجرایی)', unitRole: 'MARKETING', allowedRoles: ['MARKETING', 'EXECUTION', 'ADMIN'] }, 
  
  { name: 'اعلام به واحد شرایط دکور (اجرایی)', unitRole: 'EXECUTION', allowedRoles: ['EXECUTION', 'ADMIN'] }, 
  { name: 'مهلت طراحی دکور ۲ هفته و ارائه طرح (اجرایی)', unitRole: 'EXECUTION', allowedRoles: ['EXECUTION', 'ADMIN'] }, 
  
  // مرحله ۱۱: مشترک بین اجرایی و حقوقی
  { name: 'اعلام واحد حقوقی برای داشتن دسته چک (اجرایی و حقوقی)', unitRole: 'LEGAL', allowedRoles: ['LEGAL', 'EXECUTION', 'ADMIN'] }, 
  
  { name: 'فرم ۱ اعلام نظر واحدها برای طراح واحد تکمیل توسط واحدهای مختلف', unitRole: 'USER_AFFAIRS', allowedRoles: ['USER_AFFAIRS', 'MARKETING', 'EXECUTION', 'FINANCE', 'LEGAL', 'ADMIN'] }, 
  
  // مرحله ۱۳: مشترک بین مدیریت و امور کاربران
  { name: 'فرم تقاضا + مدارک + فیش واریزی (مدیریت و امور کاربران)', unitRole: 'MANAGEMENT', allowedRoles: ['MANAGEMENT', 'USER_AFFAIRS', 'ADMIN'] }, 
  
  // مرحله ۱۴: مشترک بین مدیریت، حقوقی و مالی
  { name: 'تنظیم قرارداد (مدیریت، حقوقی و مالی)', unitRole: 'LEGAL', allowedRoles: ['LEGAL', 'MANAGEMENT', 'FINANCE', 'ADMIN'] }, 
  
  { name: 'تایید برای داشتن قرارداد (حقوقی)', unitRole: 'LEGAL', allowedRoles: ['LEGAL', 'ADMIN'] }, 
  { name: 'تحویل واحد فرم ۲ صورت‌جلسه واحد (اجرایی)', unitRole: 'EXECUTION', allowedRoles: ['EXECUTION', 'ADMIN'] }, 
  { name: 'شروع فرایند دکور (امور کاربران)', unitRole: 'USER_AFFAIRS', allowedRoles: ['USER_AFFAIRS', 'ADMIN'] }, 
  
  // مرحله ۱۸: مشترک بین امور کاربران و تعمیر و نگهداری
  { name: 'بازدید دوره‌ای و صحیح بودن انجام دکور (امور کاربران و تعمیر و نگهداری)', unitRole: 'USER_AFFAIRS', allowedRoles: ['USER_AFFAIRS', 'MAINTENANCE', 'ADMIN'] }, 
  
  { name: 'تکمیل واحد درخواست شروع فعالیت یک هفته قبل از تکمیل نهایی', unitRole: 'USER_AFFAIRS', allowedRoles: ['USER_AFFAIRS', 'ADMIN'] }, 
  { name: 'فرم شروع فعالیت توسط واحد امور کاربران', unitRole: 'USER_AFFAIRS', allowedRoles: ['USER_AFFAIRS', 'ADMIN'] }, 
  { name: 'نامه جناب آقای خالقی برای شروع فعالیت (مدیریت)', unitRole: 'MANAGEMENT', allowedRoles: ['MANAGEMENT', 'ADMIN'] }, 
  { name: 'اظهار نظر واحد شروع فعالیت جهت تغییرات (مدیریت)', unitRole: 'MANAGEMENT', allowedRoles: ['MANAGEMENT', 'ADMIN'] }, 
  { name: 'اعلام به واحد جهت تغییرات (امور کاربران)', unitRole: 'USER_AFFAIRS', allowedRoles: ['USER_AFFAIRS', 'ADMIN'] }, 
  
  // مرحله ۲۴: مشترک بین مدیریت و امور کاربران
  { name: 'گزارش اقدامات انجام شده به مدیریت (مدیریت و امور کاربران)', unitRole: 'USER_AFFAIRS', allowedRoles: ['USER_AFFAIRS', 'MANAGEMENT', 'ADMIN'] }
];

// لاگین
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

    const passwordHash = await bcrypt.hash(password, 12);
    const newUser = await prisma.user.create({
      data: { username: username.trim(), password: passwordHash, role: finalRole }
    });

    res.status(201).json({ message: 'ثبت‌نام با موفقیت انجام شد', token: signToken(newUser), user: { id: newUser.id, username: newUser.username, role: newUser.role } });
  } catch (err) {
    res.status(500).json({ error: 'خطای سرور در ثبت‌نام' });
  }
});

// ایجاد فرآیند
app.post('/workflows', authenticateToken, async (req, res) => {
  const { title, applicantName, category } = req.body; // <--- 🆕 دریافت دسته بندی از فرانت

  if (!title?.trim() || !applicantName?.trim()) {
    return res.status(400).json({ error: 'عنوان و نام متقاضی الزامی است' });
  }

  try {
    const workflow = await prisma.workflow.create({
      data: { 
        title: title.trim(), 
        applicantName: applicantName.trim(), 
        category: category?.trim() || 'عمومی', // <--- 🆕 ذخیره دسته بندی در دیتابیس
        applicant: req.user.username, 
        status: "IN_PROGRESS" 
      }
    });

    for (let i = 0; i < workflowTemplate.length; i++) {
      await prisma.step.create({
        data: { workflowId: workflow.id, name: workflowTemplate[i].name, unitRole: workflowTemplate[i].unitRole, ord: i + 1, status: 'PENDING' }
      });
    }
    res.json({ workflowId: workflow.id, message: 'فرآیند با موفقیت ایجاد شد' });
  } catch (err) {
    res.status(500).json({ error: 'خطا در ایجاد فرآیند' });
  }
});

// لیست فرآیندها
app.get('/workflows', authenticateToken, async (req, res) => {
  try {
    const workflows = await prisma.workflow.findMany({
      orderBy: { createdAt: 'desc' },
      include: { steps: { select: { status: true }, orderBy: { ord: 'asc' } } }
    });
    res.json(workflows);
  } catch (err) {
    res.status(500).json({ error: 'خطا در دریافت لیست' });
  }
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

  try {
    await prisma.reportVersion.create({
      data: { content: content.trim(), authorId: req.user.id, stepId: stepId, version: 1 }
    });
    res.json({ success: true, message: 'گزارش ثبت شد' });
  } catch (err) {
    res.status(500).json({ error: 'خطا در ثبت گزارش' });
  }
});

// ۱. تایید کامل مرحله توسط واحدها
app.post('/workflows/:id/steps/:stepId/approve', authenticateToken, async (req, res) => {
  const stepId = parseInt(req.params.stepId);
  try {
    await prisma.step.update({
      where: { id: stepId },
      data: { status: 'APPROVED', approvedBy: req.user.id }
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'خطا در تایید مرحله' });
  }
});

// ۲. موافقت مشروط مرحله توسط واحدها (تغییر فیلد status به وضعیت اختصاصی اسکیما)
app.post('/workflows/:id/steps/:stepId/conditional-approve', authenticateToken, async (req, res) => {
  const stepId = parseInt(req.params.stepId);
  const { condition } = req.body;
  const textContent = `[موافقت مشروط] شروط: ${condition || 'ذکر نشده'}`;

  try {
    await prisma.step.update({
      where: { id: stepId },
      data: { status: 'CONDITIONALLY_APPROVED', approvedBy: req.user.id }
    });

    await prisma.reportVersion.create({
      data: { content: textContent, authorId: req.user.id, stepId: stepId, version: 1 }
    });

    res.json({ success: true, message: 'موافقت مشروط با موفقیت ثبت شد.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'خطا در سرور هنگام ثبت موافقت مشروط' });
  }
});

// ۳. رد مرحله/ارجاع جهت اصلاح (پرونده در جریان می‌ماند ولی وضعیت مرحله REJECTED می‌شود تا دکمه‌ها غیب شوند)
app.post('/workflows/:id/steps/:stepId/reject', authenticateToken, async (req, res) => {
  const stepId = parseInt(req.params.stepId);
  const { reason } = req.body;
  const textContent = `[عدم تایید واحد] دلیل: ${reason || 'ذکر نشده'}`;

  try {
    await prisma.step.update({
      where: { id: stepId },
      data: { status: 'REJECTED', rejectedBy: req.user.id }
    });

    await prisma.reportVersion.create({
      data: { content: textContent, authorId: req.user.id, stepId: stepId, version: 1 }
    });

    res.json({ success: true, message: 'عدم تایید ثبت شد.' });
  } catch (err) {
    res.status(500).json({ error: 'خطا در رد مرحله' });
  }
});

// ۴. تصمیم‌گیری نهایی روی کل فرآیند (مخصوص MANAGEMENT و ADMIN)
app.post('/workflows/:id/final-decision', authenticateToken, async (req, res) => {
  const id = parseInt(req.params.id);
  const { status } = req.body; // 'COMPLETED' یا 'REJECTED'

  if (req.user.role !== 'MANAGEMENT' && req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'فقط مدیریت به این بخش دسترسی دارد.' });
  }

  try {
    await prisma.workflow.update({
      where: { id },
      data: { status: status } // وضعیت کل پروژه را تغییر می‌دهد
    });
    res.json({ success: true, message: 'رای نهایی مدیریت ثبت شد.' });
  } catch (err) {
    res.status(500).json({ error: 'خطا در ثبت رای نهایی مدیریت' });
  }
});

const PORT = 3009;
app.listen(PORT, () => {
  console.log(`سرور روی http://localhost:${PORT} فعال است.`);
});