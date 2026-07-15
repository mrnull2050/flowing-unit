import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './WorkflowDetail.css';

const API = 'http://localhost:3009';

// 🗺️ نقشه‌راه دسترسی‌ها با اعمال ادغام ۳ و ۴، جابه‌جایی ۱۳ و افزودن ۲۵
const allowedRolesMap = {
  1: ['APPLICANT', 'ADMIN'],
  2: ['USER_AFFAIRS', 'ADMIN'],
  3: ['MARKETING', 'ADMIN'], // 🔄 ادغام ۳ و ۴ سابق
  4: ['MARKETING', 'ADMIN'],
  5: ['MANAGEMENT', 'MARKETING', 'ADMIN'], 
  6: ['MARKETING', 'FINANCE', 'ADMIN'],    
  7: ['MARKETING', 'EXECUTION', 'ADMIN'],  
  8: ['EXECUTION', 'ADMIN'],
  9: ['EXECUTION', 'ADMIN'],
  10: ['MANAGEMENT', 'USER_AFFAIRS', 'ADMIN'], // 🔄 انتقال گام ۱۳ سابق به ردیف ۱۰ جدید
  11: ['LEGAL', 'EXECUTION', 'ADMIN'],     
  12: ['USER_AFFAIRS', 'MARKETING', 'EXECUTION', 'FINANCE', 'LEGAL', 'ADMIN'], 
  13: ['LEGAL', 'MANAGEMENT', 'FINANCE', 'ADMIN'], 
  14: ['LEGAL', 'ADMIN'],
  15: ['EXECUTION', 'ADMIN'],
  16: ['USER_AFFAIRS', 'ADMIN'],
  17: ['USER_AFFAIRS', 'MAINTENANCE', 'ADMIN'], 
  18: ['USER_AFFAIRS', 'ADMIN'],
  19: ['USER_AFFAIRS', 'ADMIN'],
  20: ['MANAGEMENT', 'ADMIN'],
  21: ['MANAGEMENT', 'ADMIN'],
  22: ['USER_AFFAIRS', 'ADMIN'],
  23: ['USER_AFFAIRS', 'MANAGEMENT', 'ADMIN'],
  24: ['USER_AFFAIRS', 'MANAGEMENT', 'ADMIN'] // ➕ گام ۲۵ جدید (چک تضمین دکور و نامه به آقای خالقی)
};

// ⏳ نقشه مهلت انجام کار هر گام (به‌روزرسانی شده بر اساس ساختار جدید)
const deadlineDaysMap = {
  1: 1, 2: 2, 3: 2, 4: 1, 5: 3, 6: 2, 7: 1, 8: 2, 9: 14, 10: 2,
  11: 2, 12: 5, 13: 3, 14: 1, 15: 2, 16: 7, 17: 10, 18: 7, 19: 2, 20: 1,
  21: 2, 22: 2, 23: 3, 24: 2
};

// ⏱️ کامپوننت شمارش معکوس زنده و ثانیه‌شمار
function CountdownTimer({ createdAt, deadlineDays, stepStatus }) {
  const [timeLeft, setTimeLeft] = useState('');
  const [isOverdue, setIsOverdue] = useState(false);

  useEffect(() => {
    if (stepStatus !== 'PENDING') {
      setTimeLeft('تکمیل شده');
      return;
    }

    const calculateTime = () => {
      const createdDate = new Date(createdAt).getTime();
      const targetDate = createdDate + deadlineDays * 24 * 60 * 60 * 1000;
      const now = new Date().getTime();
      const difference = targetDate - now;

      if (difference <= 0) {
        setTimeLeft('⚠️ مهلت زمان این مرحله به پایان رسیده!');
        setIsOverdue(true);
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setTimeLeft(`${days} روز و ${hours} ساعت و ${minutes} دقیقه و ${seconds} ثانیه`);
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);

    return () => clearInterval(interval);
  }, [createdAt, deadlineDays, stepStatus]);

  return (
    <span style={{ 
      fontSize: '13px', 
      color: stepStatus !== 'PENDING' ? '#10b981' : (isOverdue ? '#991b1b' : '#2563eb'), // 🎨 قرمز ملایم‌تر و تیره‌تر
      background: stepStatus !== 'PENDING' ? '#f0fdf4' : (isOverdue ? '#fef2f2' : '#eff6ff'),
      padding: '4px 10px', 
      borderRadius: '6px', 
      fontWeight: 'bold',
      display: 'inline-block',
      marginTop: '6px',
      border: `1px solid ${stepStatus !== 'PENDING' ? '#10b981' : (isOverdue ? '#fee2e2' : '#bfdbfe')}`
    }}>
      ⏳ {stepStatus !== 'PENDING' ? 'زمان بررسی: ' : 'زمان باقی‌مانده: '} {timeLeft}
    </span>
  );
}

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

  const totalSteps = workflow.steps?.length || 1;
  const approvedCount = workflow.steps?.filter(s => s.status === 'APPROVED').length || 0;
  const conditionalCount = workflow.steps?.filter(s => s.status === 'CONDITIONALLY_APPROVED').length || 0;
  const rejectCount = workflow.steps?.filter(s => s.status === 'REJECTED').length || 0;

  const approveProgress = Math.round((approvedCount / totalSteps) * 100);
  const conditionalProgress = Math.round((conditionalCount / totalSteps) * 100);
  const rejectProgress = Math.round((rejectCount / totalSteps) * 100);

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
            <button onClick={() => handleFinalDecision('REJECTED')} style={{ background: '#991b1b', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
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
            <span className="percent" style={{ color: '#991b1b' }}>رد شده / اصلاحات: {rejectProgress}%</span>
            <div className="progress-bar" style={{ background: '#e2e8f0', height: '6px', borderRadius: '3px', overflow: 'hidden' }}>
              <div className="fill" style={{ width: `${rejectProgress}%`, background: '#991b1b', height: '100%' }}></div>
            </div>
          </div>
        </div>
      </header>

      <div className="steps">
        {workflow.steps?.map((step, i) => {
          const allowedRoles = allowedRolesMap[step.ord] || [step.unitRole, 'ADMIN'];
          const hasAccess = allowedRoles.includes(userRole);

          if (!hasAccess) return null;

          const isActioned = step.status !== 'PENDING';
          
          let borderClass = 'border-pending';
          if (step.status === 'APPROVED') borderClass = 'border-approved';       
          if (step.status === 'CONDITIONALLY_APPROVED') borderClass = 'border-conditional'; 
          if (step.status === 'REJECTED') borderClass = 'border-rejected';       

          return (
            <div key={step.id} className={`step ${borderClass}`}>
              <div className="step-header">
                <span className="number">{step.ord || i + 1}</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <h3>{step.name || 'مرحله بدون نام'}</h3>
                  <CountdownTimer 
                    createdAt={step.createdAt} 
                    deadlineDays={deadlineDaysMap[step.ord] || 2} 
                    stepStatus={step.status} 
                  />
                </div>
                <span className="role">{rolePersian[step.unitRole] || step.unitRole}</span>
              </div>

              <div className="status">
                {step.status === 'APPROVED' && <span style={{ color: '#10b981', fontWeight: 'bold' }}>✓ تایید شده توسط واحد</span>}
                {step.status === 'CONDITIONALLY_APPROVED' && <span style={{ color: '#f59e0b', fontWeight: 'bold' }}>⚠ موافقت مشروط واحد</span>}
                {step.status === 'REJECTED' && <span style={{ color: '#991b1b', fontWeight: 'bold' }}>✕ نیازمند اصلاح (رد شده)</span>} {/* 🎨 قرمز ملایم */}
                {step.status === 'PENDING' && <span style={{ color: '#64748b' }}>در انتظار بررسی واحد</span>}
              </div>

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

              <form onSubmit={(e) => handleAddReport(e, step.id)} className="add-report">
                <input ref={el => reportInputs.current[step.id] = el} placeholder="افزودن نظر یا گزارش..." />
                <button type="submit">ارسال</button>
              </form>

              {!isActioned && (
                <div className="actions" style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                  <button onClick={() => handleApprove(step.id)} className="approve">
                    تأیید مرحله
                  </button>
                  <button onClick={() => handleConditionalApprove(step.id)} className="conditional-btn" style={{ background: '#f59e0b', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
                    موافقت مشروط
                  </button>
                  <button onClick={() => handleReject(step.id)} className="reject" style={{ background: '#991b1b' }}>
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