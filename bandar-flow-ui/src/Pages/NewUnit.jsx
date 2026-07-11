// Pages/Dashboard.jsx - نسخه کاملاً بدون Tailwind + بدون خطا + فوق‌العاده زیبا
import { useEffect, useState } from 'react';
import axios from 'axios';

export default function Dashboard({ token, setToken }) {
  const [workflow, setWorkflow] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchWorkflow = async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
    // اول لیست همه فرآیندها رو بگیر و آخرین یا اولین رو نشون بده
const listRes = await axios.get('http://localhost:3009/workflows', {
  headers: { Authorization: `Bearer ${token}` }
});

if (listRes.data.length === 0) {
  setWorkflow(null);
  setLoading(false);
  return;
}

// آخرین فرآیند ساخته شده رو نشون بده (یا اولین، هر چی دوست داری)
const latestWorkflow = listRes.data[0]; // جدیدترین
const res = await axios.get(`http://localhost:3009/workflows/${latestWorkflow.id}`, {
  headers: { Authorization: `Bearer ${token}` }
});
setWorkflow(res.data);
      setWorkflow(res.data);
    } catch (err) {
      console.error('خطا در دریافت داده:', err);
      if (err.response?.status === 401) {
        localStorage.removeItem('token');
        setToken(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkflow();
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  const handleApprove = async (stepId) => {
    try {
      await axios.post(`http://localhost:3009/workflows/1/steps/${stepId}/approve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchWorkflow();
    } catch (err) {
      alert('خطا در تأیید مرحله');
    }
  };

  const handleReject = async (stepId) => {
    if (!window.confirm('آیا مطمئن هستید که می‌خواهید این مرحله را رد کنید؟')) return;
    try {
      await axios.post(`http://localhost:3009/workflows/1/steps/${stepId}/reject`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchWorkflow();
    } catch (err) {
      alert('خطا در رد مرحله');
    }
  };

  const handleAddReport = async (e, stepId) => {
    e.preventDefault();
    const content = e.target.report.value.trim();
    if (!content) return;
    try {
      await axios.post(`http://localhost:3009/workflows/1/steps/${stepId}/report`, { content }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      e.target.report.value = '';
      fetchWorkflow();
    } catch (err) {
      alert('خطا در ارسال گزارش');
    }
  };

  if (!token) {
    return (
      <div style={styles.unauthorized}>
        <div style={styles.card}>
          <div style={styles.iconWarning}>Warning</div>
          <h2>دسترسی غیرمجاز</h2>
          <p>لطفاً ابتدا وارد شوید</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={styles.loading}>
        <div style={styles.spinner}></div>
        <p style={styles.loadingText}>در حال بارگذاری فرآیند...</p>
      </div>
    );
  }

  if (!workflow) {
    return (
      <div style={styles.noWorkflow}>
        <div style={styles.card}>
          <div style={styles.iconEmpty}>Empty</div>
          <h2>هیچ فرآیندی یافت نشد</h2>
          <p>در حال حاضر فرآیند فعالی وجود ندارد</p>
        </div>
      </div>
    );
  }

  const totalSteps = workflow.steps.length;
  const approvedSteps = workflow.steps.filter(s => s.status === 'APPROVED').length;
  const progress = totalSteps > 0 ? (approvedSteps / totalSteps) * 100 : 0;

  const rolePersian = (role) => {
    const map = {
      APPLICANT: 'متقاضی',
      MANAGEMENT: 'مدیریت',
      MARKETING: 'مارکتینگ',
      LEGAL: 'حقوقی',
      FINANCE: 'مالی',
      EXECUTION: 'اجرایی'
    };
    return map[role] || role;
  };

  return (
    <>
      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <div style={styles.headerContent}>
            <div>
              <h1 style={styles.title}>نقشه راه فرآیند واگذاری برند</h1>
              <p style={styles.subtitle}>
                شناسه: #{workflow.id} • عنوان: {workflow.title || 'بدون عنوان'}
              </p>
            </div>
            <button onClick={handleLogout} style={styles.logoutBtn}>
              خروج
            </button>
          </div>

          {/* Progress Bar */}
          <div style={styles.progressContainer}>
            <div style={styles.progressInfo}>
              <span>پیشرفت فرآیند</span>
              <strong>{approvedSteps} از {totalSteps} مرحله</strong>
            </div>
            <div style={styles.progressBar}>
              <div style={{ ...styles.progressFill, width: `${progress}%` }}></div>
            </div>
            <div style={styles.progressPercent}>
              {Math.round(progress)}% تکمیل شده
            </div>
          </div>
        </header>

        {/* Steps Grid */}
        <div style={styles.grid}>
          {workflow.steps.map((step, index) => {
            const isApproved = step.status === 'APPROVED';
            const isRejected = step.status === 'REJECTED';
            const isPending = step.status === 'PENDING' || !step.status;
            const isCurrent = index === 0 || workflow.steps[index - 1]?.status === 'APPROVED';

            return (
              <div
                key={step.id}
                style={{
                  ...styles.stepCard,
                  background: isApproved ? '#f0fdf4' : isRejected ? '#fef2f2' : '#fffbeb',
                  border: `3px solid ${isApproved ? '#22c55e' : isRejected ? '#ef4444' : '#f59e0b'}`,
                  transform: 'translateY(0)',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                }}
              >
                <div style={styles.stepNumber}>مرحله {index + 1}</div>

                <div style={styles.statusIcon}>
                  {isApproved ? 'تایید' : isRejected ? 'رد شده' : 'در انتظار'}
                </div>

                <h3 style={styles.stepTitle}>{step.name}</h3>

                <div style={styles.stepMeta}>
                  <span style={styles.roleBadge}>
                    مسئول: {rolePersian(step.unitRole)}
                  </span>
                  <span style={{
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '13px',
                    fontWeight: 'bold',
                    background: isApproved ? '#dcfce7' : isRejected ? '#fee2e2' : '#fffbeb',
                    color: isApproved ? '#166534' : isRejected ? '#991b1b' : '#92400e',
                  }}>
                    {isApproved ? 'تأیید شده' : isRejected ? 'رد شده' : 'در انتظار'}
                  </span>
                </div>

                {/* Reports */}
                {step.reports?.length > 0 && (
                  <div style={styles.reports}>
                    <strong>گزارش‌ها ({step.reports.length})</strong>
                    {step.reports.map(r => (
                      <div key={r.id} style={styles.reportItem}>
                        <p style={{ margin: '4px 0', fontSize: '14px' }}>{r.content}</p>
                        {r.fileUrl && (
                          <a href={`http://localhost:3009${r.fileUrl}`} target="_blank" rel="noreferrer" style={styles.fileLink}>
                            دانلود فایل
                          </a>
                        )}
                        <small style={{ color: '#666' }}>نسخه {r.version} • کاربر {r.authorId}</small>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Report */}
                <form onSubmit={(e) => handleAddReport(e, step.id)} style={styles.reportForm}>
                  <input
                    name="report"
                    placeholder="گزارش جدید بنویسید..."
                    style={styles.reportInput}
                    required
                  />
                  <button type="submit" style={styles.reportBtn}>ارسال گزارش</button>
                </form>

                {/* Action Buttons */}
                <div style={styles.actionButtons}>
                  <button
                    onClick={() => handleApprove(step.id)}
                    disabled={!isPending}
                    style={{
                      ...styles.approveBtn,
                      opacity: isPending ? 1 : 0.5,
                      cursor: isPending ? 'pointer' : 'not-allowed'
                    }}
                  >
                    تأیید
                  </button>
                  <button
                    onClick={() => handleReject(step.id)}
                    disabled={!isPending}
                    style={{
                      ...styles.rejectBtn,
                      opacity: isPending ? 1 : 0.5,
                      cursor: isPending ? 'pointer' : 'not-allowed'
                    }}
                  >
                    رد
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style jsx>{`
        @import url('https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;700&display=swap');
        body { font-family: 'Vazirmatn', Tahoma, sans-serif; }
      `}</style>
    </>
  );
}

// استایل‌های کاملاً داخلی و بدون نیاز به Tailwind
const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
    direction: 'rtl',
    fontFamily: 'Vazirmatn, Tahoma, sans-serif',
  },
  header: {
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(10px)',
    borderBottom: '1px solid #e0e0e0',
    padding: '20px 40px',
    position: 'sticky',
    top: 0,
    zIndex: 100,
    boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
  },
  headerContent: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    maxWidth: '1400px',
    margin: '0 auto',
  },
  title: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#1e293b',
    margin: 0,
  },
  subtitle: {
    color: '#64748b',
    fontSize: '15px',
    margin: '8px 0 0',
  },
  logoutBtn: {
    background: '#dc2626',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
    fontSize: '16px',
    boxShadow: '0 4px 15px rgba(220, 38, 38, 0.3)',
  },
  progressContainer: {
    maxWidth: '1400px',
    margin: '30px auto 0',
  },
  progressInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '10px',
    fontSize: '15px',
    color: '#475569',
  },
  progressBar: {
    height: '20px',
    background: '#e2e8f0',
    borderRadius: '10px',
    overflow: 'hidden',
    boxShadow: 'inset 0 2px 5px rgba(0,0,0,0.1)',
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #22c55e, #16a34a)',
    borderRadius: '10px',
    transition: 'width 1s ease',
    position: 'relative',
    overflow: 'hidden',
  },
  progressPercent: {
    textAlign: 'center',
    marginTop: '10px',
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#16a34a',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: '30px',
    padding: '40px',
    maxWidth: '1600px',
    margin: '0 auto',
  },
  stepCard: {
    background: 'white',
    borderRadius: '20px',
    padding: '30px 24px',
    position: 'relative',
    transition: 'all 0.4s ease',
    overflow: 'hidden',
  },
  stepNumber: {
    position: 'absolute',
    top: '16px',
    left: '16px',
    background: 'white',
    padding: '8px 16px',
    borderRadius: '30px',
    fontWeight: 'bold',
    color: '#6366f1',
    boxShadow: '0 4px 15px rgba(99, 102, 241, 0.2)',
    fontSize: '14px',
  },
  statusIcon: {
    fontSize: '60px',
    textAlign: 'center',
    margin: '20px 0',
  },
  stepTitle: {
    fontSize: '20px',
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1e293b',
    margin: '10px 0',
  },
  stepMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    margin: '20px 0',
    flexWrap: 'wrap',
    gap: '10px',
  },
  roleBadge: {
    background: '#e0e7ff',
    color: '#4338ca',
    padding: '6px 14px',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: 'bold',
  },
  reports: {
    background: '#f8fafc',
    padding: '16px',
    borderRadius: '12px',
    margin: '20px 0',
    maxHeight: '200px',
    overflowY: 'auto',
  },
  reportItem: {
    background: 'white',
    padding: '12px',
    borderRadius: '10px',
    marginBottom: '10px',
    border: '1px solid #e2e8f0',
  },
  fileLink: {
    color: '#2563eb',
    textDecoration: 'underline',
    fontSize: '13px',
  },
  reportForm: {
    margin: '20px 0',
  },
  reportInput: {
    width: '100%',
    padding: '14px',
    border: '2px solid #e2e8f0',
    borderRadius: '12px',
    fontSize: '15px',
    marginBottom: '10px',
  },
  reportBtn: {
    width: '100%',
    padding: '14px',
    background: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  actionButtons: {
    display: 'flex',
    gap: '12px',
    marginTop: '20px',
  },
  approveBtn: {
    flex: 1,
    padding: '14px',
    background: '#22c55e',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  rejectBtn: {
    flex: 1,
    padding: '14px',
    background: '#ef4444',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
  unauthorized: {
    minHeight: '100vh',
    background: '#fef2f2',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noWorkflow: {
    minHeight: '100vh',
    background: '#f3f4f6',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    minHeight: '100vh',
    background: '#f0f9ff',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    width: '70px',
    height: '70px',
    border: '8px solid #e0e7ff',
    borderTop: '8px solid #6366f1',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '20px',
  },
  loadingText: {
    fontSize: '22px',
    color: '#6366f1',
    fontWeight: 'bold',
  },
  card: {
    background: 'white',
    padding: '50px',
    borderRadius: '20px',
    boxShadow: '0 20px 50px rgba(0,0,0,0.1)',
    textAlign: 'center',
  },
  iconWarning: {
    fontSize: '80px',
    marginBottom: '20px',
  },
  iconEmpty: {
    fontSize: '80px',
    marginBottom: '20px',
    opacity: 0.3,
  },
};

