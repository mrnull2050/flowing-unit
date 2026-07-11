// components/WorkflowDetail.jsx - نسخه نهایی + فوق‌العاده زیبا + بدون Tailwind + نام کاربری
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const API = 'http://localhost:3009';

export default function WorkflowDetail({ workflow: initialWorkflow, token }) {
  const [workflow, setWorkflow] = useState(initialWorkflow);
  const [loading, setLoading] = useState(false);
  const reportInputs = useRef({});

  useEffect(() => {
    setWorkflow(initialWorkflow);
  }, [initialWorkflow]);

  const refresh = async () => {
    if (!workflow?.id) return;
    setLoading(true);
    try {
      const res = await axios.get(`${API}/workflows/${workflow.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWorkflow(res.data);
    } catch (err) {
      console.error(err);
      alert('خطا در بروزرسانی فرآیند');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (stepId) => {
    await axios.post(`${API}/workflows/${workflow.id}/steps/${stepId}/approve`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    await refresh();
  };

  const handleReject = async (stepId) => {
    if (!confirm('آیا مطمئن هستید که می‌خواهید این مرحله را رد کنید؟')) return;
    await axios.post(`${API}/workflows/${workflow.id}/steps/${stepId}/reject`, {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
    await refresh();
  };

  const handleAddReport = async (e, stepId) => {
    e.preventDefault();
    const input = reportInputs.current[stepId];
    if (!input || !input.value.trim()) return;

    await axios.post(`${API}/workflows/${workflow.id}/steps/${stepId}/report`, 
      { content: input.value.trim() }, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    input.value = '';
    await refresh();
  };

  if (!workflow) {
    return <div style={styles.loadingBig}>در حال بارگذاری فرآیند...</div>;
  }

  const totalSteps = workflow.steps?.length || 0;
  const approvedSteps = workflow.steps?.filter(s => s.status === 'APPROVED').length || 0;
  const progress = totalSteps > 0 ? Math.round((approvedSteps / totalSteps) * 100) : 0;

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
    <div style={styles.page}>
      {/* لودینگ تمام صفحه */}
      {loading && (
        <div style={styles.overlay}>
          <div style={styles.spinner}></div>
          <p style={styles.loadingText}>در حال بروزرسانی...</p>
        </div>
      )}

      {/* هدر اصلی */}
      <div style={styles.headerCard}>
        <div style={styles.headerTop}>
          <div>
            <h1 style={styles.mainTitle}>{workflow.title || 'بدون عنوان'}</h1>
            <p style={styles.subtitle}>
              شناسه: #{workflow.id} • ایجاد شده در {new Date(workflow.createdAt).toLocaleDateString('fa-IR')}
            </p>
          </div>
          <div style={styles.progressCircle}>
            <span style={styles.progressNumber}>{progress}%</span>
            <span style={styles.progressLabel}>تکمیل</span>
          </div>
        </div>

        <div style={styles.progressBarContainer}>
          <div style={styles.progressBarBg}>
            <div style={{ ...styles.progressBarFill, width: `${progress}%` }}></div>
            <span style={styles.progressBarText}>{progress}% تکمیل شده</span>
          </div>
        </div>
      </div>

      {/* کارت‌های مراحل */}
      <div style={styles.grid}>
        {workflow.steps?.map((step, index) => {
          const isApproved = step.status === 'APPROVED';
          const isRejected = step.status === 'REJECTED';
          const isPending = !step.status || step.status === 'PENDING';

          return (
            <div key={step.id} style={{
              ...styles.stepCard,
              border: `5px solid ${isApproved ? '#10b981' : isRejected ? '#ef4444' : '#f59e0b'}`,
              boxShadow: isApproved ? '0 20px 40px rgba(16,185,129,0.3)' :
                        isRejected ? '0 20px 40px rgba(239,68,68,0.3)' :
                        '0 20px 40px rgba(245,158,11,0.3)',
              transform: 'translateY(0)',
              transition: 'all 0.4s ease'
            }}>
              {/* نوار رنگی بالا */}
              <div style={{
                height: '8px',
                background: isApproved ? 'linear-gradient(to right, #10b981, #059669)' :
                           isRejected ? 'linear-gradient(to right, #ef4444, #dc2626)' :
                           'linear-gradient(to right, #f59e0b, #d97706)'
              }}></div>

              {/* شماره مرحله */}
              <div style={styles.stepNumberBadge}>
                {index + 1}
              </div>

              <h3 style={styles.stepTitle}>{step.name}</h3>

              {/* اطلاعات مرحله */}
              <div style={styles.stepInfo}>
                <span style={styles.roleTag}>
                  {rolePersian(step.unitRole)}
                </span>
                <div style={{ textAlign: 'left' }}>
                  <span style={{
                    ...styles.statusTag,
                    background: isApproved ? '#dcfce7' : isRejected ? '#fee2e2' : '#fffbeb',
                    color: isApproved ? '#166534' : isRejected ? '#991b1b' : '#92400e'
                  }}>
                    {isApproved ? 'تأیید شده' : isRejected ? 'رد شده' : 'در انتظار'}
                  </span>

                  {/* نمایش نام کاربری تأیید/رد کننده */}
                  {(isApproved || isRejected) && (
                    <div style={{ marginTop: '12px', fontSize: '14px' }}>
                      <strong style={{ color: isApproved ? '#059669' : '#dc2626' }}>
                        توسط {isApproved ? step.approvedByUser?.username : step.rejectedByUser?.username || 'نامشخص'}
                      </strong>
                      <br />
                      <small style={{ color: '#6b7280' }}>
                        {isApproved && step.approvedAt && new Date(step.approvedAt).toLocaleString('fa-IR')}
                        {isRejected && step.rejectedAt && new Date(step.rejectedAt).toLocaleString('fa-IR')}
                      </small>
                    </div>
                  )}
                </div>
              </div>

              {/* گزارش‌ها */}
              {step.reports && step.reports.length > 0 && (
                <div style={styles.reportsSection}>
                  <p style={styles.reportsTitle}>گزارش‌ها ({step.reports.length})</p>
                  <div style={styles.reportsList}>
                    {step.reports.map(report => (
                      <div key={report.id} style={styles.reportBox}>
                        <p style={styles.reportText}>{report.content}</p>
                        <div style={styles.reportFooter}>
                          <span style={styles.reportAuthor}>
                            {report.author?.username || 'نامشخص'}
                          </span>
                          <span style={styles.reportDate}>
                            {new Date(report.createdAt).toLocaleString('fa-IR')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* فرم گزارش جدید */}
              <form onSubmit={(e) => handleAddReport(e, step.id)} style={styles.reportForm}>
                <input
                  ref={el => reportInputs.current[step.id] = el}
                  placeholder="نظر یا گزارش خود را اینجا بنویسید..."
                  style={styles.reportInput}
                />
                <button type="submit" style={styles.sendButton}>
                  ارسال
                </button>
              </form>

              {/* دکمه‌های تأیید و رد */}
              <div style={styles.actionRow}>
                <button
                  onClick={() => handleApprove(step.id)}
                  disabled={!isPending}
                  style={{
                    ...styles.approveButton,
                    opacity: isPending ? 1 : 0.5,
                    cursor: isPending ? 'pointer' : 'not-allowed'
                  }}
                >
                  تأیید مرحله
                </button>
                <button
                  onClick={() => handleReject(step.id)}
                  disabled={!isPending}
                  style={{
                    ...styles.rejectButton,
                    opacity: isPending ? 1 : 0.5,
                    cursor: isPending ? 'pointer' : 'not-allowed'
                  }}
                >
                  رد مرحله
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// تمام استایل‌ها — فوق‌العاده زیبا و حرفه‌ای
const styles = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
    padding: '30px',
    fontFamily: 'Vazirmatn, Tahoma, sans-serif',
    direction: 'rtl'
  },
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(255,255,255,0.95)',
    backdropFilter: 'blur(8px)',
    zIndex: 9999,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'column'
  },
  spinner: {
    width: '80px',
    height: '80px',
    border: '8px solid #f3f4f6',
    borderTop: '8px solid #3b82f6',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '20px'
  },
  loadingText: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#1e40af'
  },
  loadingBig: {
    textAlign: 'center',
    padding: '100px',
    fontSize: '28px',
    color: '#64748b'
  },
  headerCard: {
    background: 'white',
    borderRadius: '32px',
    padding: '40px',
    marginBottom: '40px',
    boxShadow: '0 25px 50px rgba(0,0,0,0.15)',
    border: '1px solid #e0e7ff'
  },
  headerTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '30px'
  },
  mainTitle: {
    fontSize: '42px',
    fontWeight: '900',
    color: '#1e293b',
    margin: 0,
    lineHeight: '1.2'
  },
  subtitle: {
    fontSize: '18px',
    color: '#64748b',
    marginTop: '12px'
  },
  progressCircle: {
    background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
    color: 'white',
    width: '140px',
    height: '140px',
    borderRadius: '50%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 15px 35px rgba(59,130,246,0.4)'
  },
  progressNumber: {
    fontSize: '48px',
    fontWeight: '900',
    lineHeight: '1'
  },
  progressLabel: {
    fontSize: '16px',
    fontWeight: 'bold',
    marginTop: '8px'
  },
  progressBarContainer: {
    marginTop: '30px'
  },
  progressBarBg: {
    height: '50px',
    background: '#e2e8f0',
    borderRadius: '25px',
    overflow: 'hidden',
    position: 'relative',
    boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.1)'
  },
  progressBarFill: {
    height: '100%',
    background: 'linear-gradient(to right, #10b981, #059669)',
    borderRadius: '25px',
    position: 'relative',
    transition: 'width 1.2s cubic-bezier(0.65, 0, 0.35, 1)',
    boxShadow: '0 10px 20px rgba(16,185,129,0.4)'
  },
  progressBarText: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    fontSize: '20px',
    fontWeight: '900',
    color: 'white',
    textShadow: '2px 2px 4px rgba(0,0,0,0.5)'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))',
    gap: '32px'
  },
  stepCard: {
    background: 'white',
    borderRadius: '32px',
    overflow: 'hidden',
    position: 'relative',
    transition: 'all 0.4s ease'
  },
  stepNumberBadge: {
    position: 'absolute',
    top: '-20px',
    right: '-20px',
    width: '80px',
    height: '80px',
    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
    color: 'white',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '36px',
    fontWeight: '900',
    boxShadow: '0 10px 30px rgba(99,102,241,0.4)'
  },
  stepTitle: {
    fontSize: '24px',
    fontWeight: 'bold',
    textAlign: 'center',
    margin: '20px 0 30px',
    color: '#1e293b',
    padding: '0 20px'
  },
  stepInfo: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '25px',
    padding: '0 10px'
  },
  roleTag: {
    background: 'linear-gradient(135deg, #e0e7ff, #c7d2fe)',
    color: '#4338ca',
    padding: '10px 20px',
    borderRadius: '25px',
    fontSize: '15px',
    fontWeight: 'bold',
    boxShadow: '0 4px 15px rgba(67,56,202,0.2)'
  },
  statusTag: {
    padding: '12px 24px',
    borderRadius: '30px',
    fontWeight: 'bold',
    fontSize: '15px'
  },
  reportsSection: {
    background: '#f8fafc',
    borderRadius: '20px',
    padding: '20px',
    margin: '25px 0',
    border: '1px solid #e2e8f0'
  },
  reportsTitle: {
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: '15px',
    fontSize: '18px'
  },
  reportsList: {
    maxHeight: '300px',
    overflowY: 'auto'
  },
  reportBox: {
    background: 'white',
    padding: '16px',
    borderRadius: '16px',
    marginBottom: '12px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 4px 10px rgba(0,0,0,0.05)'
  },
  reportText: {
    margin: 0,
    lineHeight: '1.6',
    color: '#374151'
  },
  reportFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '12px',
    fontSize: '13px'
  },
  reportAuthor: {
    fontWeight: 'bold',
    color: '#2563eb'
  },
  reportDate: {
    color: '#6b7280'
  },
  reportForm: {
    display: 'flex',
    gap: '12px',
    margin: '25px 0'
  },
  reportInput: {
    flex: 1,
    padding: '18px',
    border: '2px solid #e2e8f0',
    borderRadius: '20px',
    fontSize: '16px',
    outline: 'none',
    transition: 'border 0.3s',
    ':focus': { borderColor: '#3b82f6' }
  },
  sendButton: {
    background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
    color: 'white',
    border: 'none',
    padding: '18px 32px',
    borderRadius: '20px',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'pointer',
    boxShadow: '0 8px 20px rgba(59,130,246,0.4)',
    transition: 'all 0.3s'
  },
  actionRow: {
    display: 'flex',
    gap: '16px'
  },
  approveButton: {
    flex: 1,
    padding: '18px',
    background: 'linear-gradient(135deg, #10b981, #059669)',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    fontWeight: 'bold',
    fontSize: '17px',
    cursor: 'pointer',
    boxShadow: '0 10px 25px rgba(16,185,129,0.4)',
    transition: 'all 0.3s'
  },
  rejectButton: {
    flex: 1,
    padding: '18px',
    background: 'linear-gradient(135deg, #ef4444, #dc2626)',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    fontWeight: 'bold',
    fontSize: '17px',
    cursor: 'pointer',
    boxShadow: '0 10px 25px rgba(239,68,68,0.4)',
    transition: 'all 0.3s'
  }
};

// برای انیمیشن چرخش اسپینر
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);