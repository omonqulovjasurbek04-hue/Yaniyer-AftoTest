import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { settingsText } from '../lib/runtimeSettings.js';
import { APP } from '../lib/config.js';
import { S } from '../lib/store.js';
import { L } from '../lib/license.js';
import { T, LANGS, LSHORT, toCyr } from '../lib/i18n.js';
import { questions, tickets, topics, getQD, loadImgs, isFree as isFreeFn } from '../lib/questions.js';
import { checkQuestions as checkQ, qNew as getQNew } from '../lib/dataUpdate.js';
import { errText, newer } from '../lib/utils.js';
import Icon from '../components/Icon.jsx';
import Lightbox from '../components/Lightbox.jsx';

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [lang, setLangState] = useState(() => (T[S.lang] ? S.lang : 'uz'));
  const [settings, setSettingsState] = useState(() => S.settings());
  const [licState, setLicState] = useState(() => L.state());
  const [plan, setPlan] = useState(() => L.plan());
  const [daysLeft, setDaysLeft] = useState(() => L.daysLeft());
  const [hasAccount, setHasAccount] = useState(() => L.hasAccount());
  const [imgsReady, setImgsReady] = useState(false);
  const [qnew, setQnew] = useState(() => getQNew());
  const [toastMsg, setToastMsg] = useState('');
  const [sheet, setSheet] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const toastT = useRef(null);
  const tRef = useRef(null);

  const t = useCallback(
    key => settingsText(key, T[lang]?.[key] ?? key, tickets.length),
    [lang]
  );
  tRef.current = t;

  const tx = useCallback((s) => (lang === 'kr' ? toCyr(s) : s), [lang]);

  const topicName = useCallback(
    (tp) => (lang === 'ru' ? tp.ru : lang === 'kr' ? toCyr(tp.uz) : tp.uz),
    [lang]
  );

  const toast = useCallback((m) => {
    setToastMsg(m);
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToastMsg(''), 2200);
  }, []);

  const openSheet = useCallback((node) => setSheet(node), []);
  const closeSheet = useCallback(() => setSheet(null), []);
  const openLightbox = useCallback((src) => setLightbox(src), []);
  const closeLightbox = useCallback(() => setLightbox(null), []);

  const refresh = useCallback(() => {
    setLicState(L.state());
    setPlan(L.plan());
    setDaysLeft(L.daysLeft());
    setHasAccount(L.hasAccount());
  }, []);

  const setLang = useCallback((v) => {
    if (!T[v]) return;
    S.lang = v;
    setLangState(v);
  }, []);

  const setSettings = useCallback((v) => {
    S.setSettings(v);
    setSettingsState(v);
  }, []);

  const updateSetting = useCallback(
    (k, v) => {
      const s = { ...S.settings(), [k]: v };
      S.setSettings(s);
      setSettingsState(s);
    },
    []
  );

  const setTheme = useCallback(
    (v) => updateSetting('theme', v === 'light' ? 'light' : 'dark'),
    [updateSetting]
  );

  const isLight = settings.theme === 'light';

  const showUpdate = useCallback(
    (u) => {
      openSheet(
        <div>
          <h3 className="mb-1.5 flex items-center justify-center gap-2 text-center font-fh text-[22px] font-extrabold leading-7">
            <Icon name="download" /> {t('newVersion')}: {u.version}
          </h3>
          {u.message ? <p className="text-mute">{u.message}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button className={btn + ' flex-1'} onClick={closeSheet}>
              {t('later')}
            </button>
            {u.url ? (
              <a className={btnPrimary + ' flex-1'} href={u.url} target="_blank" rel="noopener">
                {t('download')}
              </a>
            ) : null}
          </div>
        </div>
      );
    },
    [openSheet, closeSheet, t]
  );

  const recheck = useCallback(
    async (quiet = false) => {
      const before = L.state();
      const planBefore = L.plan();
      try {
        const l = await L.check();
        refresh();
        if (planBefore === 'free' && L.plan() !== 'free') toast(t('planOn') + ': ' + t('plan_' + L.plan()));
        else if (!quiet) {
          if (l.update && newer(l.update.version, APP.version)) showUpdate(l.update);
          else toast(L.plan() === 'free' ? t('planNotYet') : t('upToDate'));
        }
        return true;
      } catch (x) {
        if (!quiet) toast(errText(t, x.code));
        if (L.state() !== before) refresh();
        return false;
      }
    },
    [refresh, toast, t, showUpdate]
  );

  useEffect(() => {
    document.documentElement.dataset.theme = isLight ? 'light' : 'dark';
    document.documentElement.lang = lang === 'ru' ? 'ru' : 'uz';
    document.documentElement.style.setProperty('--fz', settings.font || 1);
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = isLight ? '#FFFFFF' : '#080706';
  }, [isLight, lang, settings.font]);

  useEffect(() => {
    let alive = true;
    loadImgs()
      .catch(() => {})
      .finally(() => alive && setImgsReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const run = async () => {
      const changed = await checkQ();
      if (alive) setQnew(getQNew());
      return changed;
    };
    const onOnline = () => run();
    const onVis = () => {
      if (!document.hidden) {
        L.touch();
        refresh();
        run();
      }
    };
    run();
    L.touch();
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVis);
    const timer = setInterval(() => {
      L.touch();
      const d = L.daysLeft();
      setDaysLeft((prev) => (prev === d ? prev : d));
    }, 60000);
    const bg = () => {
      if (navigator.onLine && L.get() && L.due()) recheck(true);
    };
    bg();
    window.addEventListener('online', bg);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('online', bg);
      document.removeEventListener('visibilitychange', onVis);
      clearTimeout(toastT.current);
    };
  }, [refresh, recheck]);

  useEffect(() => {
    const AppP = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (!AppP) return;
    const handler = AppP.addListener('backButton', () => {
      if (lightbox) return closeLightbox();
      if (sheet) return closeSheet();
      if (location.pathname === '/home' || !['ok', 'free'].includes(L.state())) return AppP.exitApp();
      const b = document.querySelector('[data-go]');
      navigate(b ? b.dataset.go : '/home');
    });
    return () => handler && handler.remove && handler.remove();
  }, [lightbox, sheet, closeLightbox, closeSheet, location.pathname, navigate]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      languages: LANGS,
      lshort: LSHORT,
      t,
      tx,
      topicName,
      settings,
      setSettings,
      updateSetting,
      setTheme,
      isLight,
      licState,
      plan,
      daysLeft,
      hasAccount,
      refresh,
      recheck,
      toast,
      openSheet,
      closeSheet,
      openLightbox,
      closeLightbox,
      showUpdate,
      qnew,
      setQnew,
      imgsReady,
      questions,
      topics,
      qdata: getQD(),
      isFree: plan === 'free',
      isFreeFn,
      app: APP,
    }),
    [
      lang,
      setLang,
      t,
      tx,
      topicName,
      settings,
      setSettings,
      updateSetting,
      setTheme,
      isLight,
      licState,
      plan,
      daysLeft,
      hasAccount,
      refresh,
      recheck,
      toast,
      openSheet,
      closeSheet,
      openLightbox,
      closeLightbox,
      showUpdate,
      qnew,
      imgsReady,
    ]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <Toast message={toastMsg} />
      <Sheet node={sheet} onClose={closeSheet} />
      {lightbox ? <Lightbox src={lightbox} onClose={closeLightbox} /> : null}
    </Ctx.Provider>
  );
}

function Toast({ message }) {
  return (
    <div
      role="status"
      className={
        'pointer-events-none fixed bottom-[calc(84px+var(--sb))] left-1/2 z-40 max-w-[90vw] -translate-x-1/2 rounded-[14px] border border-line bg-highest px-4 py-2.5 text-center text-on transition duration-200 ' +
        (message ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0')
      }
    >
      {message}
    </div>
  );
}

function Sheet({ node, onClose }) {
  if (!node) return null;
  return (
    <div
      className="fixed inset-0 z-20 flex items-end justify-center bg-scrim sm:items-center"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-[560px] animate-up rounded-t-[20px] border border-line bg-low px-5 pb-[calc(20px+var(--sb))] pt-6 sm:rounded-[20px] sm:border-b">
        {node}
      </div>
    </div>
  );
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used within AppProvider');
  return v;
}

export const btn =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] border border-line bg-card px-5 font-fh text-[15px] font-bold leading-5 transition-colors hover:bg-high disabled:opacity-50';
export const btnPrimary = btn + ' border-pri bg-pri text-onpri hover:bg-onpric';
export const btnBig = 'w-full min-h-[52px]';
export const btnDanger = 'inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-[14px] border border-errc bg-transparent px-5 font-fh text-[15px] font-bold leading-5 text-err';
