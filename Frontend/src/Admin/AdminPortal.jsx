import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { request, acceptToken, clearToken, renew } from '../lib/api.js';
import QuestionBankEditor from './QuestionBankEditor.jsx';
import './admin-portal.css';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Umumiy ko‘rinish', icon: 'grid' },
  { key: 'users', label: 'Foydalanuvchilar', icon: 'users' },
  { key: 'courses', label: 'Kurslar', icon: 'book' },
  { key: 'tests', label: 'Mavzular va testlar', icon: 'check' },
  { key: 'orders', label: 'To‘lovlar', icon: 'card' },
  { key: 'reports', label: 'Hisobotlar', icon: 'chart' },
  { key: 'settings', label: 'Sozlamalar', icon: 'settings' },
];

const DEMO_ACTIVITY = [
  { name: 'Dilshod Karimov', detail: 'Ro‘yxatdan o‘tdi', time: '5 daqiqa oldin', tone: 'gold', initials: 'DK' },
  { name: 'Malika Ergasheva', detail: 'Sinov testini yakunladi', time: '18 daqiqa oldin', tone: 'violet', initials: 'ME' },
  { name: 'Azizbek Tursunov', detail: 'Kursga yozildi', time: '42 daqiqa oldin', tone: 'green', initials: 'AT' },
  { name: 'Nilufar Sobirova', detail: 'Profilini yangiladi', time: '1 soat oldin', tone: 'blue', initials: 'NS' },
];

const DEMO_STATS = [
  { label: 'Jami foydalanuvchilar', value: '2 486', change: '+12.8%', icon: 'users', tone: 'gold' },
  { label: 'Faol kurslar', value: '18', change: '+2 ta', icon: 'book', tone: 'blue' },
  { label: 'Yakunlangan testlar', value: '8 942', change: '+8.4%', icon: 'check', tone: 'green' },
  { label: 'Oylik tushum', value: '12.8 mln', change: '+16.2%', icon: 'card', tone: 'violet' },
];

function Icon({ name, size = 20 }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };
  const paths = {
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    users: <><path d="M16 20v-1.6a3.4 3.4 0 0 0-3.4-3.4H7.4A3.4 3.4 0 0 0 4 18.4V20" /><circle cx="10" cy="7.5" r="3.5" /><path d="M20 20v-1.6a3.4 3.4 0 0 0-2.6-3.3M16.2 4.2a3.5 3.5 0 0 1 0 6.7" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" /><path d="M4 5.5v16M8 7h8M8 11h7" /></>,
    check: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h3M8 16l2 2 5-5" /></>,
    card: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /></>,
    chart: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.7Z" transform="translate(-1 -1)" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...common}>{paths[name] ?? paths.grid}</svg>;
}

function StatCard({ stat }) {
  return (
    <article className="ap-stat-card">
      <div className={`ap-stat-icon ap-tone-${stat.tone}`}><Icon name={stat.icon} /></div>
      <p className="ap-stat-label">{stat.label}</p>
      <div className="ap-stat-bottom">
        <strong>{stat.value}</strong>
        <span className="ap-stat-change">{stat.change}</span>
      </div>
    </article>
  );
}

function Dashboard({ query }) {
  const activity = useMemo(
    () => DEMO_ACTIVITY.filter((item) => `${item.name} ${item.detail}`.toLowerCase().includes(query.toLowerCase())),
    [query]
  );

  return (
    <>
      <section className="ap-welcome">
        <div>
          <div className="ap-eyebrow"><Icon name="spark" size={16} /> ADMINISTRATOR WORKSPACE</div>
          <h1>Boshqaruv paneli</h1>
          <p>Yangiyer Avtotest platformasining umumiy ko‘rinishi.</p>
        </div>
        <span className="ap-demo-pill">DEMO MA’LUMOTLAR</span>
      </section>

      <section className="ap-stat-grid" aria-label="Asosiy ko‘rsatkichlar">
        {DEMO_STATS.map((stat) => <StatCard key={stat.label} stat={stat} />)}
      </section>

      <section className="ap-dashboard-grid">
        <article className="ap-panel ap-chart-panel">
          <div className="ap-panel-heading">
            <div>
              <h2>Foydalanuvchilar faolligi</h2>
              <p>Oxirgi 7 kun · namuna ko‘rinishi</p>
            </div>
            <span className="ap-period">So‘nggi hafta <span aria-hidden="true">⌄</span></span>
          </div>
          <div className="ap-chart-summary"><strong>1 284</strong><span>+12.8% <span aria-hidden="true">↗</span></span></div>
          <div className="ap-chart" role="img" aria-label="Hafta davomida faollikning namuna grafigi">
            <div className="ap-chart-grid"><span>1 500</span><span>1 000</span><span>500</span><span>0</span></div>
            <svg viewBox="0 0 720 190" preserveAspectRatio="none" aria-hidden="true">
              <defs><linearGradient id="ap-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#d5aa40" stopOpacity=".25" /><stop offset="100%" stopColor="#d5aa40" stopOpacity="0" /></linearGradient></defs>
              <path className="ap-chart-area" d="M0 148 C38 142 47 108 95 120 S151 142 192 104 S250 92 288 108 S346 76 384 82 S443 105 480 65 S540 88 576 57 S635 66 672 32 S704 42 720 18 V190 H0Z" />
              <path className="ap-chart-line" d="M0 148 C38 142 47 108 95 120 S151 142 192 104 S250 92 288 108 S346 76 384 82 S443 105 480 65 S540 88 576 57 S635 66 672 32 S704 42 720 18" />
              <circle cx="672" cy="32" r="5" className="ap-chart-dot" />
            </svg>
            <div className="ap-chart-days"><span>Du</span><span>Se</span><span>Ch</span><span>Pa</span><span>Ju</span><span>Sh</span><span>Ya</span></div>
          </div>
        </article>

        <article className="ap-panel ap-system-panel">
          <div className="ap-panel-heading">
            <div><h2>Tizim holati</h2><p>Ulanishlar haqida ma’lumot</p></div>
            <span className="ap-status-dot" aria-label="Ko‘rib chiqish rejimi" />
          </div>
          <div className="ap-system-note"><span className="ap-system-mark"><Icon name="spark" size={18} /></span><div><strong>Ko‘rib chiqish rejimi</strong><span>Bu maket real tizim holatini tekshirmaydi.</span></div></div>
          <div className="ap-system-row"><span>Backend API</span><b className="ap-status-label">Ulanmagan</b></div>
          <div className="ap-system-row"><span>Ma’lumotlar bazasi</span><b className="ap-status-label">Tekshirilmagan</b></div>
          <div className="ap-system-row"><span>Oxirgi yangilanish</span><b>—</b></div>
          <div className="ap-system-foot">API ulanishi yoqilmagan · demo ko‘rinish</div>
        </article>
      </section>

      <section className="ap-panel ap-activity-panel">
        <div className="ap-panel-heading ap-activity-heading">
          <div><h2>So‘nggi faollik</h2><p>Namuna yozuvlari · haqiqiy foydalanuvchi ma’lumotlari emas</p></div>
          <Link to="/admin/users" className="ap-text-button">Barchasini ko‘rish <Icon name="arrow" size={16} /></Link>
        </div>
        {activity.length ? (
          <div className="ap-activity-list">
            {activity.map((item) => (
              <div className="ap-activity-row" key={item.name}>
                <span className={`ap-avatar ap-avatar-${item.tone}`}>{item.initials}</span>
                <div className="ap-activity-person"><strong>{item.name}</strong><span>{item.detail}</span></div>
                <time>{item.time}</time>
                <span className="ap-activity-tag">Namuna</span>
              </div>
            ))}
          </div>
        ) : <div className="ap-empty">Qidiruv bo‘yicha namuna yozuv topilmadi.</div>}
      </section>
    </>
  );
}

function PreviewSection({ item }) {
  return (
    <section className="ap-section-view">
      <div className="ap-welcome">
        <div>
          <div className="ap-eyebrow"><Icon name={item.icon} size={16} /> ADMINISTRATOR WORKSPACE</div>
          <h1>{item.label}</h1>
          <p>{item.description}</p>
        </div>
        <span className="ap-demo-pill">DIZAYN KO‘RINISHI</span>
      </div>
      <article className="ap-panel ap-preview-message">
        <span className="ap-preview-icon"><Icon name="spark" size={22} /></span>
        <div>
          <h2>Bu sahifa hozircha dizayn maketi</h2>
          <p>Tanlangan rejimga ko‘ra backend/API ulanmagan. Bu yerda haqiqiy ma’lumotlar, tahrirlash va boshqaruv amallari bajarilmaydi.</p>
          <span className="ap-not-connected"><i /> Backend bilan integratsiya o‘chiq</span>
        </div>
      </article>
      <div className="ap-skeleton-table" aria-hidden="true">
        <div className="ap-skeleton-heading"><span /><span /><span /><span /></div>
        {[1, 2, 3, 4].map((row) => <div className="ap-skeleton-row" key={row}><i /><i /><i /><i /></div>)}
      </div>
    </section>
  );
}

function AdminWorkspace({ user, onSignOut }) {
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const sectionKey = location.pathname.replace(/^\/admin\/?/, '').split('/')[0] || 'dashboard';
  const selected = NAV_ITEMS.find((item) => item.key === sectionKey) ?? NAV_ITEMS[0];
  const isDashboard = selected.key === 'dashboard';

  return (
    <div className="ap-root">
      {mobileNavOpen && <button className="ap-mobile-scrim" type="button" aria-label="Navigatsiyani yopish" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`ap-sidebar${mobileNavOpen ? ' ap-sidebar-open' : ''}`}>
        <Link className="ap-brand" to="/admin" aria-label="Yangiyer Avtotest boshqaruv paneli">
          <span className="ap-brand-mark">Y<span>.</span></span>
          <span className="ap-brand-copy"><strong>YANGIYER</strong><small>AVTOTEST · ADMIN</small></span>
        </Link>
        <div className="ap-side-label">ISH MAYDONI</div>
        <nav className="ap-nav" aria-label="Admin navigatsiyasi">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              to={item.key === 'dashboard' ? '/admin' : `/admin/${item.key}`}
              className={`ap-nav-item${item.key === selected.key ? ' ap-nav-active' : ''}`}
              aria-current={item.key === selected.key ? 'page' : undefined}
              onClick={() => setMobileNavOpen(false)}
            >
              <Icon name={item.icon} size={19} /><span>{item.label}</span>
              {item.key === selected.key && <i className="ap-nav-indicator" />}
            </Link>
          ))}
        </nav>
        <div className="ap-sidebar-bottom">
          <div className="ap-sidebar-hint"><span className="ap-hint-icon"><Icon name="spark" size={16} /></span><div><strong>{user.name || 'Admin'}</strong><small>{user.role}</small></div></div>
          <button type="button" className="ap-return-button" onClick={onSignOut}>
            <span className="ap-return-avatar">{(user.name || 'A').slice(0, 1).toUpperCase()}</span><span><strong>Hisobdan chiqish</strong><small>Admin sessiyasini yopish</small></span><Icon name="arrow" size={17} />
          </button>
        </div>
      </aside>

      <div className="ap-workspace">
        <header className="ap-topbar">
          <button type="button" className="ap-menu-button" aria-label={mobileNavOpen ? 'Menyuni yopish' : 'Menyuni ochish'} onClick={() => setMobileNavOpen((open) => !open)}>
            <Icon name={mobileNavOpen ? 'close' : 'menu'} />
          </button>
          <div className="ap-breadcrumb"><span>Admin</span><b>/</b><strong>{selected.label}</strong></div>
          <div className="ap-topbar-actions">
            <label className="ap-search"><Icon name="search" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Qidirish..." aria-label="Namuna faoliyatdan qidirish" /></label>
            <span className="ap-topbar-divider" />
            <span className="ap-topbar-date">{new Intl.DateTimeFormat('uz-UZ', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())}</span>
            <span className="ap-admin-avatar" aria-label={user.role}>{(user.name || 'A').slice(0, 1).toUpperCase()}</span>
          </div>
        </header>
        <main className="ap-content" id="admin-main">
          <div className="ap-preview-banner"><span><i /> {selected.key === 'tests' ? 'KONTENT BOSHQARUVI' : 'KO‘RIB CHIQISH'}</span><p>{selected.key === 'tests' ? 'Mavzu va test o‘zgarishlari server bazasida saqlanadi' : 'Demo ma’lumotlar · boshqaruv amallari ulanmagan'}</p></div>
          {isDashboard ? <Dashboard query={query} /> : selected.key === 'tests' ? <QuestionBankEditor /> : <PreviewSection item={selected} />}
          <footer className="ap-footer"><span>Yangiyer Avtotest</span><span>{selected.key === 'tests' ? 'Mavzu va test kontenti' : 'Admin interfeysi · dizayn maketi'}</span></footer>
        </main>
      </div>
    </div>
  );
}

export default function AdminPortal() {
  const [auth, setAuth] = useState({ status: 'checking', user: null, error: '' });
  const [challengeToken, setChallengeToken] = useState('');
  const [busy, setBusy] = useState(false);

  const establishSession = async (session) => {
    acceptToken(session.token, session.user.id);
    if (!['ADMIN', 'SUPERADMIN'].includes(session.user.role)) {
      await request('/auth/logout', 'POST');
      clearToken();
      setAuth({ status: 'signed-out', user: null, error: 'Bu hisobda admin ruxsati yo‘q.' });
      return;
    }
    setAuth({ status: 'authenticated', user: session.user, error: '' });
    setChallengeToken('');
  };

  useEffect(() => {
    let active = true;
    renew()
      .then(async (session) => {
        if (!active) return;
        try {
          await establishSession(session);
        } catch (error) {
          if (active) setAuth({ status: 'signed-out', user: null, error: error.message || 'Sessiyani tekshirib bo‘lmadi.' });
        }
      })
      .catch((error) => {
        if (active) setAuth({ status: 'signed-out', user: null, error: error.status === 401 ? '' : error.message || 'Backend bilan ulanishda xatolik.' });
      });
    return () => { active = false; };
  }, []);

  const signIn = async ({ login, password, code }) => {
    setBusy(true);
    setAuth((current) => ({ ...current, error: '' }));
    try {
      if (challengeToken) {
        await establishSession(await request('/auth/2fa/login', 'POST', { challengeToken, code }));
      } else {
        const identifier = login.trim();
        const credentials = identifier.includes('@') ? { email: identifier } : { phone: identifier };
        const result = await request('/auth/login', 'POST', { ...credentials, password });
        if (result.twoFactorRequired) {
          setChallengeToken(result.challengeToken);
          setAuth({ status: 'two-factor', user: null, error: '' });
        } else {
          await establishSession(result);
        }
      }
    } catch (error) {
      setAuth((current) => ({ ...current, error: error.message || 'Kirish amalga oshmadi.' }));
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    try {
      await request('/auth/logout', 'POST');
      clearToken();
      setAuth({ status: 'signed-out', user: null, error: '' });
    } catch (error) {
      clearToken();
      setAuth({ status: 'signed-out', user: null, error: `Sessiyani yopishda xatolik: ${error.message}` });
    } finally {
      setBusy(false);
    }
  };

  if (auth.status === 'checking') {
    return <div className="ap-login-page"><div className="ap-login-card"><span className="ap-login-spinner" /><p>Admin sessiyasi tekshirilmoqda...</p></div></div>;
  }
  if (auth.status !== 'authenticated') {
    return <AdminLogin
      twoFactor={auth.status === 'two-factor'}
      busy={busy}
      error={auth.error}
      onSubmit={signIn}
      onCancelTwoFactor={() => { setChallengeToken(''); setAuth({ status: 'signed-out', user: null, error: '' }); }}
    />;
  }
  return <AdminWorkspace user={auth.user} onSignOut={signOut} />;
}

function AdminLogin({ twoFactor, busy, error, onSubmit, onCancelTwoFactor }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const submit = (event) => {
    event.preventDefault();
    void onSubmit({ login, password, code });
  };

  return (
    <div className="ap-login-page">
      <form className="ap-login-card" onSubmit={submit}>
        <Link className="ap-brand ap-login-brand" to="/admin" aria-label="Yangiyer Avtotest">
          <span className="ap-brand-mark">Y<span>.</span></span>
          <span className="ap-brand-copy"><strong>YANGIYER</strong><small>AVTOTEST · ADMIN</small></span>
        </Link>
        <div className="ap-login-heading">
          <div className="ap-eyebrow"><Icon name="spark" size={16} /> HIMOYALANGAN BO‘LIM</div>
          <h1>{twoFactor ? 'Ikki bosqichli tasdiqlash' : 'Admin paneliga kirish'}</h1>
          <p>Kontentni boshqarish uchun admin hisobingiz bilan kiring.</p>
        </div>
        {error && <div className="ap-login-error" role="alert">{error}</div>}
        {twoFactor ? (
          <>
            <label className="ap-login-field"><span>Tasdiqlash kodi</span><input value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" autoComplete="one-time-code" required autoFocus /></label>
            <button type="button" className="ap-login-back" onClick={onCancelTwoFactor}>Boshqa hisob bilan kirish</button>
          </>
        ) : (
          <>
            <label className="ap-login-field"><span>Telefon yoki email</span><input value={login} onChange={(event) => setLogin(event.target.value)} autoComplete="username" required autoFocus /></label>
            <label className="ap-login-field"><span>Parol</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>
          </>
        )}
        <button className="ap-login-submit" type="submit" disabled={busy}>{busy ? 'Tekshirilmoqda...' : twoFactor ? 'Tasdiqlash' : 'Kirish'}</button>
        <p className="ap-login-foot">Ruxsat serverda tekshiriladi. Faqat admin hisoblari davom eta oladi.</p>
      </form>
    </div>
  );
}
