import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './WorkflowDetail.css';

const API = 'http://localhost:3009';

// 🗺️ نقشه‌راه دسترسی‌ها بر اساس شماره دقیق گام (ord) در فلوچارت ۲۴ مرحله‌ای جدید
const allowedRolesMap = {
  1: ['APPLICANT', 'ADMIN'],
  2: ['MARKETING', 'ADMIN'],
  3: ['USER_AFFAIRS', 'ADMIN'],
  4: ['MARKETING', 'ADMIN'],
  5: ['MARKETING', 'ADMIN'],
  6: ['MANAGEMENT', 'MARKETING', 'ADMIN'], // مشترک: مدیریت و مارکتینگ
  7: ['MARKETING', 'FINANCE', 'ADMIN'],    // مشترک: مارکتینگ و مالی
  8: ['MARKETING', 'EXECUTION', 'ADMIN'],  // مشترک: مارکتینگ و اجرایی
  9: ['EXECUTION', 'ADMIN'],
  10: ['EXECUTION', 'ADMIN'],
  11: ['LEGAL', 'EXECUTION', 'ADMIN'],     // مشترک: حقوقی و اجرایی
  12: ['USER_AFFAIRS', 'MARKETING', 'EXECUTION', 'FINANCE', 'LEGAL', 'ADMIN'], // مشترک: کل واحدها
  13: ['MANAGEMENT', 'USER_AFFAIRS', 'ADMIN'], // مشترک: مدیریت و امور کاربران
  14: ['LEGAL', 'MANAGEMENT', 'FINANCE', 'ADMIN'], // مشترک: حقوقی، مدیریت و مالی
  15: ['LEGAL', 'ADMIN'],
  16: ['EXECUTION', 'ADMIN'],
  17: ['USER_AFFAIRS', 'ADMIN'],
  18: ['USER_AFFAIRS', 'MAINTENANCE', 'ADMIN'], // مشترک: امور کاربران و تعمیرات
  19: ['USER_AFFAIRS', 'ADMIN'],
  20: ['USER_AFFAIRS', 'ADMIN'],
  21: ['MANAGEMENT', 'ADMIN'],
  22: ['MANAGEMENT', 'ADMIN'],
  23: ['USER_AFFAIRS', 'ADMIN'],
  24: ['USER_AFFAIRS', 'MANAGEMENT', 'ADMIN'] // مشترک: امور کاربران و مدیریت
};

export default function WorkflowDetail({ workflow: initialWorkflow, token, userRole }) {
  const [workflow, setWorkflow] = useState(initialWorkflow);
  const [loading, setLoading] = useState(false);
  const reportInputs = useRef({});

  useEffect(() => setWorkflow(initialWorkflow), [initialWorkflow]);

  const refresh = async () => {
    if (!workflow?.id) return;
    setLoading(true);
    try {
      const res = await axios.get(`${API}/workflows/${workflow.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWorkflow(res.data);
    } catch (err) {
      alert('خطا در بارگذاری مجدد اطلاعات');
    } finally {
      setLoading(false);
    }
  };

  // مدیریت: ثبت رای نهایی پرونده
  const handleFinalDecision = async (finalStatus) => {
    const confirmMsg = finalStatus === 'COMPLETED' 
      ? 'آیا از تایید نهایی و تکمیل کل این پرونده مطمئن هستید؟' 
      : 'آیا از رد نهایی و مختومه کردن این پرونده مطمئن هستید؟';
    if (!confirm(confirmMsg)) return;

    try {
      await axios.post(`${API}/workflows/${workflow.id}/final-decision`, 
        { status: finalStatus }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('رای نهایی مدیریت با موفقیت اعمال شد.');
      await refresh();
    } catch (err) {
      alert('خطا در ثبت تصمیم نهایی مدیریت');
    }
  };

  // واحدها: تایید مرحله
  const handleApprove = async (stepId) => {
    try {
      await axios.post(`${API}/workflows/${workflow.id}/steps/${stepId}/approve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await refresh();
    } catch (err) {
      alert('خطا در تایید مرحله');
    }
  };

  // واحدها: موافقت مشروط
  const handleConditionalApprove = async (stepId) => {
    const condition = prompt('لطفاً شروط موافقت خود را بنویسید:');
    if (condition === null) return;
    if (!condition.trim()) {
      alert('نوشتن شروط برای این نوع تایید الزامی است.');
      return;
    }

    try {
      await axios.post(`${API}/workflows/${workflow.id}/steps/${stepId}/conditional-approve`, 
        { condition: condition.trim() }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await refresh();
    } catch (err) {
      alert('خطا در ارسال موافقت مشروط');
    }
  };

  // واحدها: رد/ارجاع جهت اصلاح
  const handleReject = async (stepId) => {
    const reason = prompt('لطفاً دلیل عدم تایید یا نیاز به اصلاح را بنویسید:');
    if (reason === null) return;
    if (!reason.trim()) {
      alert('وارد کردن دلیل جهت ارجاع الزامی است.');
      return;
    }

    try {
      await axios.post(`${API}/workflows/${workflow.id}/steps/${stepId}/reject`, 
        { reason: reason.trim() }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await refresh();
    } catch (err) {
      alert('خطا در ارسال رد مرحله');
    }
  };

  // ارسال کامنت یا گزارش معمولی
  const handleAddReport = async (e, stepId) => {
    e.preventDefault();
    const input = reportInputs.current[stepId];
    if (!input?.value.trim()) return;
    try {
      await axios.post(`${API}/workflows/${workflow.id}/steps/${stepId}/report`, 
        { content: input.value.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      input.value = '';
      await refresh();
    } catch (err) {
      alert('خطا در ثبت گزارش');
    }
  };

  if (!workflow) return <div className="loading">در حال بارگذاری...</div>;

  // --- محاسبات درصدها بر اساس کل گام‌های موجود در دیتابیس ---
  const totalSteps = workflow.steps?.length || 1;
  const approvedCount = workflow.steps?.filter(s => s.status === 'APPROVED').length || 0;
  const conditionalCount = workflow.steps?.filter(s => s.status === 'CONDITIONALLY_APPROVED').length || 0;
  const rejectCount = workflow.steps?.filter(s => s.status === 'REJECTED').length || 0;

  const approveProgress = Math.round((approvedCount / totalSteps) * 100);
  const conditionalProgress = Math.round((conditionalCount / totalSteps) * 100);
  const rejectProgress = Math.round((rejectCount / totalSteps) * 100);

  // واژه‌نامه فارسی دپارتمان‌ها (نسخه جدید ۲۴ مرحله‌ای)
  const rolePersian = {
    APPLICANT: 'متقاضی', 
    MANAGEMENT: 'مدیریت', 
    MARKETING: 'مارکتینگ',
    LEGAL: 'حقوقی', 
    FINANCE: 'مالی', 
    EXECUTION: 'اجرایی',
    USER_AFFAIRS: 'امور کاربران',
    MAINTENANCE: 'تعمیر و نگهداری',
    ADMIN: 'مدیر سیستم'
  };

  return (
    <div className="page">
      {loading && <div className="overlay"><div className="spinner"></div></div>}
      
      {/* 👑 پنل تصمیم‌گیری نهایی کل پرونده مخصوص مدیریت و ادمین */}
      {(userRole === 'MANAGEMENT' || userRole === 'ADMIN') && (
        <div className="management-zone" style={{ background: '#f0fdf4', border: '2px dashed #16a34a', padding: '16px', borderRadius: '12px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h4 style={{ color: '#16a34a', margin: 0, fontSize: '16px' }}>پنل تصمیم‌گیری نهایی مدیریت</h4>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#15803d' }}>
              وضعیت فعلی فرآیند: <strong style={{color: '#1e293b'}}>{workflow.status === 'COMPLETED' ? 'تایید نهایی شده' : workflow.status === 'REJECTED' ? 'رد نهایی شده' : 'در جریان بررسی'}</strong>
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={() => handleFinalDecision('COMPLETED')} style={{ background: '#16a34a', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
              ✓ تایید نهایی فرآیند
            </button>
            <button onClick={() => handleFinalDecision('REJECTED')} style={{ background: '#dc2626', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
              ✕ رد نهایی فرآیند
            </button>
          </div>
        </div>
      )}

      <header className="header">
        <div>
          <h1>{workflow.title || 'بدون عنوان'}</h1>
          <p className="meta">شناسه فرآیند: #{workflow.id} • متقاضی: {workflow.applicantName || 'نامشخص'}</p>
        </div>
        
        {/* 📊 نمایش هر ۳ نوار وضعیت با رنگ‌های تفکیک شده ملایم */}
        <div className="progress-container" style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '250px' }}>
          <div className="progress">
            <span className="percent" style={{ color: '#10b981' }}>تأیید شده: {approveProgress}%</span>
            <div className="progress-bar" style={{ background: '#e2e8f0', height: '6px', borderRadius: '3px', overflow: 'hidden' }}>
              <div className="fill" style={{ width: `${approveProgress}%`, background: '#10b981', height: '100%' }}></div>
            </div>
          </div>
          
          <div className="progress">
            <span className="percent" style={{ color: '#f59e0b' }}>موافقت مشروط: {conditionalProgress}%</span>
            <div className="progress-bar" style={{ background: '#e2e8f0', height: '6px', borderRadius: '3px', overflow: 'hidden' }}>
              <div className="fill" style={{ width: `${conditionalProgress}%`, background: '#f59e0b', height: '100%' }}></div>
            </div>
          </div>
          
          <div className="progress">
            <span className="percent" style={{ color: '#ef4444' }}>رد شده / اصلاحات: {rejectProgress}%</span>
            <div className="progress-bar" style={{ background: '#e2e8f0', height: '6px', borderRadius: '3px', overflow: 'hidden' }}>
              <div className="fill" style={{ width: `${rejectProgress}%`, background: '#ef4444', height: '100%' }}></div>
            </div>
          </div>
        </div>
      </header>

      <div className="steps">
        {workflow.steps?.map((step, i) => {
          // 🛡️ بررسی سطح دسترسی نقش کاربر جاری به این گام خاص
          const allowedRoles = allowedRolesMap[step.ord] || [step.unitRole, 'ADMIN'];
          const hasAccess = allowedRoles.includes(userRole);

          // اگر کاربر جاری نقشش در لیست مجاز این گام نبود، کارت مخفی می‌شود
          if (!hasAccess) return null;

          // دکمه‌ها فقط زمانی نشان داده می‌شوند که وضعیت گام PENDING باشد
          const isActioned = step.status !== 'PENDING';
          
          // تنظیم کلاس رنگ حاشیه بالای کادر (Border Top) بر اساس وضعیت گام
          let borderClass = 'border-pending';
          if (step.status === 'APPROVED') borderClass = 'border-approved';       // نوار سبز ملایم
          if (step.status === 'CONDITIONALLY_APPROVED') borderClass = 'border-conditional'; // نوار نارنجی ملایم
          if (step.status === 'REJECTED') borderClass = 'border-rejected';       // نوار قرمز ملایم

          return (
            <div key={step.id} className={`step ${borderClass}`}>
              <div className="step-header">
                <span className="number">{step.ord || i + 1}</span>
                <h3>{step.name || 'مرحله بدون نام'}</h3>
                {/* 🏷️ نمایش دپارتمان اصلی تعریف شده روی این گام */}
                <span className="role">{rolePersian[step.unitRole] || step.unitRole}</span>
              </div>

              <div className="status">
                {step.status === 'APPROVED' && <span style={{ color: '#10b981', fontWeight: 'bold' }}>✓ تایید شده توسط واحد</span>}
                {step.status === 'CONDITIONALLY_APPROVED' && <span style={{ color: '#f59e0b', fontWeight: 'bold' }}>⚠ موافقت مشروط واحد</span>}
                {step.status === 'REJECTED' && <span style={{ color: '#ef4444', fontWeight: 'bold' }}>✕ نیازمند اصلاح (رد شده)</span>}
                {step.status === 'PENDING' && <span style={{ color: '#64748b' }}>در انتظار بررسی واحد</span>}
              </div>

              {/* نمایش سوابق گزارشات و شروط */}
              {step.reports && step.reports.length > 0 && (
                <div className="reports">
                  {step.reports.map(r => (
                    <div key={r.id} className="report">
                      <p>{r.content}</p>
                      <small>{rolePersian[r.author?.role] || r.author?.username || 'کاربر'} • {new Date(r.createdAt).toLocaleDateString('fa-IR')}</small>
                    </div>
                  ))}
                </div>
              )}

              {/* باکس ارسال پیام متنی معمولی */}
              <form onSubmit={(e) => handleAddReport(e, step.id)} className="add-report">
                <input ref={el => reportInputs.current[step.id] = el} placeholder="افزودن نظر یا گزارش..." />
                <button type="submit">ارسال</button>
              </form>

              {/* 🔘 اگر کارت قبلاً اکشن نگرفته باشد، دکمه‌های تایید/رد ظاهر می‌شوند */}
              {!isActioned && (
                <div className="actions" style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                  <button onClick={() => handleApprove(step.id)} className="approve">
                    تأیید مرحله
                  </button>
                  <button onClick={() => handleConditionalApprove(step.id)} className="conditional-btn" style={{ background: '#f59e0b', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
                    موافقت مشروط
                  </button>
                  <button onClick={() => handleReject(step.id)} className="reject">
                    رد / ارجاع برای اصلاح
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}