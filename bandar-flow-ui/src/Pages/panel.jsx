// Pages/Panel.jsx - نسخه نهایی دارای فیلد دسته بندی و موتور جستجوی آنی
import { useEffect, useState } from 'react';
import axios from 'axios';
import WorkflowDetail from './components/WorkflowDetail';

const API = 'http://localhost:3009';

export default function Panel({ token, setToken }) {
  const [workflows, setWorkflows] = useState([]);
  const [view, setView] = useState('new');
  const [selectedWorkflow, setSelectedWorkflow] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // فیلدهای فرم ثبت واحد جدید
  const [newTitle, setNewTitle] = useState('');
  const [applicantName, setApplicantName] = useState(''); 
  const [category, setCategory] = useState('پوشاک'); 

  // 🆕 فیلد متنی برای مدیریت عبارت جستجو شده
  const [searchTerm, setSearchTerm] = useState('');

  // لیست دسته‌بندی‌های پیش‌فرض
  const categoriesList = ['پوشاک', 'مواد غذایی و کافه', 'آرایشی و بهداشتی', 'دیجیتال و الکترونیک', 'خدماتی', 'سایر'];

  // دریافت لیست فرآیندها از سرور
  const fetchWorkflows = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await axios.get(`${API}/workflows`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setWorkflows(res.data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('token');
        setToken(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, [token]);

  // ایجاد فرآیند و ثبت واحد جدید
  const handleCreate = async (e) => {
    e.preventDefault();

    if (!newTitle.trim() || !applicantName.trim()) {
      alert('لطفاً عنوان و نام متقاضی را وارد کنید');
      return;
    }

    try {
      await axios.post(`${API}/workflows`, 
        { 
          title: newTitle.trim(),
          applicantName: applicantName.trim(),
          category: category 
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setNewTitle('');
      setApplicantName('');
      setCategory('پوشاک'); 
      alert('واحد جدید با موفقیت ثبت شد!');
      fetchWorkflows();
      setView('pending');
    } catch (err) {
      alert(err.response?.data?.error || 'خطا در ثبت واحد');
    }
  };

  // باز کردن جزئیات فرآیند
  const openDetail = async (wf) => {
    try {
      const res = await axios.get(`${API}/workflows/${wf.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedWorkflow(res.data);
    } catch (err) {
      console.warn('جزئیات کامل بارگذاری نشد، از داده محلی استفاده می‌شود');
      setSelectedWorkflow(wf); 
      await fetchWorkflows(); 
    }
    setView('detail');
  };

  const goBack = () => {
    setView('pending');
    setSelectedWorkflow(null);
  };

  // تشخیص وضعیت فرآیند
  const getWorkflowStatus = (wf) => {
    if (wf.status === 'COMPLETED') return 'COMPLETED';
    if (wf.status === 'REJECTED') return 'REJECTED';
    return 'PENDING';
  };

  // ۱. ابتدا دسته‌بندی تب‌ها (در انتظار، تأیید شده، رد شده) انجام می‌شود
  const rawFiltered = {
    pending: workflows.filter(w => getWorkflowStatus(w) === 'PENDING'),
    completed: workflows.filter(w => getWorkflowStatus(w) === 'COMPLETED'),
    rejected: workflows.filter(w => getWorkflowStatus(w) === 'REJECTED'),
  };

  // ۲. 🆕 موتور فیلترینگ ثانویه بر اساس عبارت جستجوی کاربر (روی تب جاری اعمال می‌شود)
  const getFilteredList = () => {
    const currentList = rawFiltered[view] || [];
    if (!searchTerm.trim()) return currentList;

    const term = searchTerm.toLowerCase().trim();
    return currentList.filter(wf => {
      return (
        wf.title?.toLowerCase().includes(term) ||
        wf.applicantName?.toLowerCase().includes(term) ||
        wf.category?.toLowerCase().includes(term) ||
        String(wf.id).includes(term) // امکان سرچ بر اساس شماره ID کیس
      );
    });
  };

  const finalDisplayList = getFilteredList();

  if (!token) {
    return <div style={styles.unauthorized}>دسترسی غیرمجاز</div>;
  }

  return (
    <div style={styles.container}>
      {/* سایدبار */}
      <aside style={styles.sidebar}>
        <div style={styles.logo}>پنل واگذاری برند</div>
        <nav style={styles.nav}>
          <button onClick={() => { setView('new'); setSearchTerm(''); }} style={view === 'new' ? styles.active : styles.item}>
            ثبت واحد جدید
          </button>
          <button onClick={() => { setView('pending'); setSearchTerm(''); }} style={view === 'pending' ? styles.active : styles.item}>
            در انتظار ({rawFiltered.pending.length})
          </button>
          <button onClick={() => { setView('completed'); setSearchTerm(''); }} style={view === 'completed' ? styles.active : styles.item}>
            تأیید نهایی شده ({rawFiltered.completed.length})
          </button>
          <button onClick={() => { setView('rejected'); setSearchTerm(''); }} style={view === 'rejected' ? styles.active : styles.item}>
            رد نهایی شده ({rawFiltered.rejected.length})
          </button>
        </nav>
        <button onClick={() => { localStorage.removeItem('token'); setToken(null); }} style={styles.logout}>
          خروج
        </button>
      </aside>

      {/* محتوای اصلی پروژه */}
      <main style={styles.main}>
        {view === 'detail' && (
          <button onClick={goBack} style={styles.backBtn}>بازگشت</button>
        )}

        <h1 style={styles.pageTitle}>
          {view === 'new' && 'ثبت واحد جدید'}
          {view === 'pending' && 'فرآیندهای در انتظار بررسی'}
          {view === 'completed' && 'فرآیندهای تأیید شده نهایی'}
          {view === 'rejected' && 'فرآیندهای رد شده نهایی'}
          {view === 'detail' && `فرآیند: ${selectedWorkflow?.title || 'بدون عنوان'} #${selectedWorkflow?.id}`}
        </h1>

        {loading ? (
          <div style={styles.loading}>در حال بارگذاری...</div>
        ) : view === 'detail' && selectedWorkflow ? (
          <WorkflowDetail
            workflow={selectedWorkflow}
            token={token}
            onUpdate={fetchWorkflows}
            userRole={JSON.parse(atob(token.split('.')[1])).role} 
          />
        ) : view === 'new' ? (
          <div style={styles.formCard}>
            <form onSubmit={handleCreate}>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="عنوان واحد (مثال: شعبه تهران - پاسداران)"
                style={styles.input}
                required
              />
              <input
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                placeholder="نام و نام خانوادگی متقاضی"
                style={styles.input}
                required
              />
              
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', color: '#475569', fontWeight: 'bold' }}>دسته بندی برند:</label>
                <select 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)}
                  style={styles.select}
                >
                  {categoriesList.map((cat, index) => (
                    <option key={index} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <button type="submit" style={styles.createBtn}>
                ثبت فرآیند و واگذاری برند
              </button>
            </form>
          </div>
        ) : (
          /* نمایش کاتالوگ/لیست‌ها به همراه باکس جستجوی تعبیه شده */
          <div>
            {/* 🆕 باکس جستجوی مدرن و شیک در بالای لیست کیس‌ها */}
            <div style={styles.searchContainer}>
              <input 
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="🔍 جستجو بر اساس عنوان، نام متقاضی، دسته‌بندی یا شماره پرونده..."
                style={styles.searchInput}
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm('')} style={styles.clearSearchBtn}>✕ پاک کردن فیلتر</button>
              )}
            </div>

            <div style={styles.list}>
              {finalDisplayList.length === 0 ? (
                <p style={styles.empty}>هیچ پرونده‌ای با مشخصات وارد شده یافت نشد</p>
              ) : (
                finalDisplayList.map(wf => (
                  <div key={wf.id} style={styles.card} onClick={() => openDetail(wf)}>
                    <div style={styles.cardHeader}>
                      <h3>#{wf.id} – {wf.title || 'بدون عنوان'}</h3>
                      <span style={{
                        ...styles.badge,
                        color: getWorkflowStatus(wf) === 'COMPLETED' ? '#166534' : 
                               getWorkflowStatus(wf) === 'REJECTED' ? '#991b1b' : '#92400e'
                      }}>
                        {getWorkflowStatus(wf) === 'COMPLETED' ? 'تأیید نهایی' : 
                         getWorkflowStatus(wf) === 'REJECTED' ? 'رد نهایی' : 'در انتظار'}
                      </span>
                    </div>
                    
                    <div style={{ marginBottom: '10px' }}>
                      <span style={styles.categoryBadge}>{wf.category || 'عمومی'}</span>
                    </div>

                    <p style={styles.cardApplicant}>متقاضی: {wf.applicantName || 'نامشخص'}</p>
                    <p style={styles.cardDate}>
                      تاریخ ثبت: {new Date(wf.createdAt).toLocaleDateString('fa-IR')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  container: { display: 'flex', minHeight: '100vh', background: '#f8fafc', direction: 'rtl', fontFamily: 'Vazirmatn, sans-serif' },
  sidebar: { width: '280px', background: '#1e293b', color: 'white', padding: '40px 24px', position: 'fixed', height: '100%', zIndex: 10 },
  logo: { fontSize: '26px', fontWeight: 'bold', textAlign: 'center', marginBottom: '60px', color: '#60a5fa' },
  nav: { display: 'flex', flexDirection: 'column', gap: '12px' },
  item: { padding: '16px 20px', borderRadius: '14px', background: 'transparent', color: '#cbd5e1', textAlign: 'right', border: 'none', width: '100%', cursor: 'pointer', transition: '0.3s' },
  active: { background: '#334155', color: 'white', fontWeight: 'bold', padding: '16px 20px', borderRadius: '14px', border: 'none', width: '100%', textAlign: 'right', cursor: 'pointer' },
  logout: { marginTop: 'auto', background: '#dc2626', padding: '16px', borderRadius: '14px', border: 'none', color: 'white', fontWeight: 'bold', cursor: 'pointer', width: '100%' },
  main: { flex: 1, marginRight: '280px', padding: '40px' },
  backBtn: { padding: '10px 20px', background: '#64748b', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', marginBottom: '20px' },
  pageTitle: { fontSize: '28px', color: '#1e293b', marginBottom: '30px', fontWeight: 'bold' },
  formCard: { background: 'white', padding: '50px', borderRadius: '24px', boxShadow: '0 20px 60px rgba(0,0,0,0.1)', maxWidth: '600px', margin: '40px auto' },
  input: { width: '100%', padding: '18px', border: '2px solid #e2e8f0', borderRadius: '16px', fontSize: '18px', marginBottom: '20px', outline: 'none', boxSizing: 'border-box' },
  select: { width: '100%', padding: '18px', border: '2px solid #e2e8f0', borderRadius: '16px', fontSize: '18px', outline: 'none', background: '#fff', cursor: 'pointer', boxSizing: 'border-box' },
  createBtn: { width: '100%', padding: '18px', background: '#10b981', color: 'white', border: 'none', borderRadius: '16px', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' },
  list: { display: 'grid', gap: '24px', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))' },
  card: { background: 'white', padding: '28px', borderRadius: '18px', boxShadow: '0 8px 30px rgba(0,0,0,0.08)', cursor: 'pointer', transition: '0.3s', borderRight: '5px solid #3b82f6' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' },
  cardApplicant: { color: '#475569', fontSize: '15px', margin: '8px 0' },
  cardDate: { color: '#94a3b8', fontSize: '14px' },
  badge: { padding: '8px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 'bold' },
  categoryBadge: { background: '#eff6ff', color: '#2563eb', padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold', display: 'inline-block' },
  empty: { textAlign: 'center', padding: '100px 20px', color: '#94a3b8', fontSize: '20px', background: '#f8fafc', borderRadius: '20px', gridColumn: '1 / -1' },
  loading: { textAlign: 'center', padding: '100px', color: '#6366f1', fontSize: '20px' },
  unauthorized: { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#fef2f2', color: '#991b1b', fontSize: '28px' },

  // 🆕 استایل‌های مربوط به نوار سرچ
  searchContainer: { display: 'flex', gap: '12px', marginBottom: '24px', width: '100%', maxWidth: '600px', alignItems: 'center' },
  searchInput: { flex: 1, padding: '14px 20px', border: '2px solid #cbd5e1', borderRadius: '12px', fontSize: '15px', outline: 'none', background: '#fff', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', transition: 'all 0.2s' },
  clearSearchBtn: { padding: '12px 16px', background: '#e2e8f0', color: '#475569', border: 'none', borderRadius: '12px', fontSize: '14px', cursor: 'pointer', fontWeight: 'bold' }
};