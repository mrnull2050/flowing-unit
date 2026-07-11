// components/Layout.jsx — Layout اصلی پروژه با سایدبار ثابت
import { useState, useEffect } from 'react';

export default function Layout({ children, token, setToken, currentView = 'new', setCurrentView }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (token) {
      // دیکد کردن توکن برای نمایش نام کاربر (اختیاری)
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUser(payload);
      } catch (e) {}
    }
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  const menuItems = [
    { key: 'new', label: 'ایجاد فرآیند جدید', icon: 'plus' },
    { key: 'pending', label: 'در انتظار تأیید', count: 12 },
    { key: 'completed', label: 'تأیید شده', count: 45 },
    { key: 'rejected', label: 'رد شده', count: 3 },
    { key: 'all', label: 'همه فرآیندها' },
  ];

  if (!token) {
    return <div style={styles.unauth}>دسترسی غیرمجاز — لطفاً وارد شوید</div>;
  }

  return (
    <div style={styles.container}>
      {/* سایدبار چپ ثابت */}
      <aside style={styles.sidebar}>
        <div style={styles.logo}>
          <span style={{ fontSize: '32px', fontWeight: 900 }}>WF</span>
          <p style={{ margin: '8px 0 0', fontSize: '14px', opacity: 0.9 }}>واگذاری برند</p>
        </div>

        <nav style={styles.nav}>
          {menuItems.map(item => (
            <button
              key={item.key}
              onClick={() => setCurrentView(item.key)}
              style={currentView === item.key ? styles.activeMenu : styles.menuItem}
            >
              <span style={styles.menuLabel}>{item.label}</span>
              {item.count !== undefined && (
                <span style={styles.badge}>{item.count}</span>
              )}
            </button>
          ))}
        </nav>

        <div style={styles.userSection}>
          <div style={styles.userInfo}>
            <div style={styles.avatar}>U</div>
            <div>
              <p style={{ margin: 0, fontWeight: 'bold' }}>{user?.username || 'کاربر'}</p>
              <small style={{ opacity: 0.8 }}>
                {user?.role === 'ADMIN' ? 'مدیر سیستم' : 'کاربر عادی'}
              </small>
            </div>
          </div>
          <button onClick={handleLogout} style={styles.logoutBtn}>خروج</button>
        </div>
      </aside>

      {/* محتوای اصلی */}
      <main style={styles.main}>
        {children}
      </main>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    minHeight: '100vh',
    background: '#f8fafc',
    direction: 'rtl',
    fontFamily: '"Vazirmatn", Tahoma, sans-serif'
  },
  unauth: {
    minHeight: '100vh',
    background: '#1e293b',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '28px'
  },
  sidebar: {
    width: '300px',
    background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
    color: 'white',
    padding: '30px 20px',
    position: 'fixed',
    top: 0,
    right: 0,
    height: '100%',
    zIndex: 1000,
    boxShadow: '-8px 0 30px rgba(0,0,0,0.3)',
    display: 'flex',
    flexDirection: 'column'
  },
  logo: {
    textAlign: 'center',
    marginBottom: '50px',
    color: '#60a5fa'
  },
  nav: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  menuItem: {
    width: '100%',
    padding: '16px 20px',
    background: 'transparent',
    border: 'none',
    borderRadius: '16px',
    color: '#cbd5e1',
    fontSize: '16px',
    fontWeight: '500',
    textAlign: 'right',
    cursor: 'pointer',
    transition: 'all 0.3s',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  activeMenu: {
    background: 'linear-gradient(90deg, #3b82f6, #2563eb)',
    color: 'white',
    fontWeight: 'bold',
    boxShadow: '0 8px 25px rgba(59,130,246,0.4)',
    transform: 'translateX(-4px)'
  },
  menuLabel: {
    flex: 1,
    textAlign: 'right'
  },
  badge: {
    background: '#ef4444',
    color: 'white',
    borderRadius: '12px',
    padding: '4px 10px',
    fontSize: '12px',
    fontWeight: 'bold',
    minWidth: '24px'
  },
  userSection: {
    marginTop: '30px',
    paddingTop: '20px',
    borderTop: '1px solid #334155'
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '20px'
  },
  avatar: {
    width: '48px',
    height: '48px',
    background: '#3b82f6',
    color: 'white',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '20px'
  },
  logoutBtn: {
    width: '100%',
    padding: '16px',
    background: '#dc2626',
    color: 'white',
    border: 'none',
    borderRadius: '16px',
    fontWeight: 'bold',
    fontSize: '16px',
    cursor: 'pointer',
    boxShadow: '0 8px 25px rgba(220,38,38,0.4)'
  },
  main: {
    flex: 1,
    marginRight: '300px',
    background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
    minHeight: '100vh',
    padding: '0'
  }
};