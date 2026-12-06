import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { MainLayout } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import Tickets from './pages/Tickets.jsx';
import Topics from './pages/Topics.jsx';
import Special from './pages/Special.jsx';
import Cheat from './pages/Cheat.jsx';
import Tariffs from './pages/Tariffs.jsx';
import Profile from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';
import Quiz from './pages/Quiz.jsx';
import Auth from './pages/Auth.jsx';
import Lock from './pages/Lock.jsx';
import { freeOk } from './lib/questions.js';
import AdminPortal from './Admin/AdminPortal.jsx';

function QuizKey() {
  const loc = useLocation();
  return <Quiz key={loc.pathname} />;
}

function RedirectTariffs() {
  const nav = useNavigate();
  const { toast, t } = useApp();
  useEffect(() => {
    toast(t('paidOnly'));
    nav('/tariffs', { replace: true });
  }, [nav, toast, t]);
  return null;
}

function Gate() {
  const { licState } = useApp();
  const loc = useLocation();
  const { closeSheet } = useApp();

  useEffect(() => {
    closeSheet();
  }, [loc.pathname, closeSheet]);

  if (licState === 'none') return <Auth />;
  if (licState !== 'ok' && licState !== 'free') return <Lock st={licState} />;
  if (loc.pathname === '/auth') return <Auth />;

  if (licState === 'free') {
    const seg = loc.pathname.split('/').filter(Boolean);
    if (!freeOk(seg[0], seg[1], seg[2])) return <RedirectTariffs />;
  }

  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/tickets" element={<Tickets />} />
        <Route path="/topics" element={<Topics />} />
        <Route path="/special" element={<Special />} />
        <Route path="/cheat" element={<Cheat />} />
        <Route path="/tariffs" element={<Tariffs />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="/quiz/:mode" element={<QuizKey />} />
      <Route path="/quiz/:mode/:arg" element={<QuizKey />} />
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}

function AppRoot() {
  const loc = useLocation();
  const isAdminPreview = loc.pathname === '/admin' || loc.pathname.startsWith('/admin/');

  if (isAdminPreview) return <AdminPortal />;
  return (
    <AppProvider>
      <Gate />
    </AppProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppRoot />
    </BrowserRouter>
  );
}
