import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Icon from './Icon.jsx';
import { byId } from '../lib/questions.js';
import { S } from '../lib/store.js';
import { cx } from '../lib/utils.js';

export const CB =
  'inline-grid h-9 w-9 flex-none place-items-center rounded-full border border-line bg-card text-on transition-colors hover:border-secline hover:text-acc active:bg-high desk:h-10 desk:w-10';

export function Brand({ small = false, to = '/home' }) {
  return (
    <Link to={to} className="inline-flex flex-none items-center gap-2" aria-label="Avtotest">
      <span
        className={cx(
          'grid place-items-center rounded-full bg-pri text-onpri transition-colors',
          small ? 'h-9 w-9' : 'h-9 w-9 desk:h-10 desk:w-10'
        )}
      >
        <Icon name="car" size={small ? 20 : 22} />
      </span>
      <span className="hidden font-fh text-base font-extrabold leading-[22px] desk:block">Avtotest</span>
    </Link>
  );
}

export function LangSeg() {
  const { lang, setLang, languages, lshort } = useApp();
  return (
    <div className="inline-flex items-center gap-0.5 rounded-full border border-line bg-low p-[3px]" role="group" aria-label="Til">
      {languages.map(([k]) => (
        <button
          key={k}
          onClick={() => setLang(k)}
          aria-pressed={k === lang}
          className={cx(
            'h-[26px] min-w-[34px] rounded-full px-2 text-xs font-semibold transition-colors hover:text-on desk:h-7 desk:px-3',
            k === lang ? 'bg-pri text-onpri' : 'text-mute'
          )}
        >
          {lshort[k] || k}
        </button>
      ))}
    </div>
  );
}

export function ThemeBtn() {
  const { isLight, setTheme, t } = useApp();
  return (
    <button
      className={cx(CB, 'text-mute')}
      onClick={() => setTheme(isLight ? 'dark' : 'light')}
      aria-label={isLight ? t('themeDark') : t('themeLight')}
      aria-pressed={isLight}
    >
      <Icon name={isLight ? 'moon' : 'sun'} className="h-[19px] w-[19px] desk:h-[21px] desk:w-[21px]" />
    </button>
  );
}

export function TopBar() {
  const { t } = useApp();
  return (
    <header className="relative z-10 flex-none border-b border-line bg-hdr pt-[var(--st)]">
      <div className="container flex items-center justify-between gap-2 px-4 py-3 desk:gap-3 desk:px-6">
        <Brand />
        <LangSeg />
        <div className="flex flex-none items-center gap-1.5 desk:gap-2">
          <Link
            to="/tariffs"
            className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-full border border-secline bg-pric px-2.5 font-fh text-xs font-bold leading-4 text-acc transition-colors hover:border-pri sm:px-3"
          >
            <Icon name="crown" className="h-4 w-4" />
            <span className="hidden sm:inline">{t('buyCourse')}</span>
            <span className="sm:hidden max-[359px]:hidden">{t('buyShort')}</span>
          </Link>
          <ThemeBtn />
          <Link to="/profile" className={CB} aria-label={t('profile')}>
            <Icon name="user" className="h-[19px] w-[19px] desk:h-[21px] desk:w-[21px]" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Tabs() {
  const { t } = useApp();
  const loc = useLocation();
  const mist = S.mistakes().filter((id) => byId[id]).length;
  const tabs = [
    ['home', 'home', 'home'],
    ['tickets', 'car', 'tickets'],
    ['topics', 'book', 'topics'],
    ['mistakes', 'alert', 'mistakes'],
    ['profile', 'user', 'profile'],
  ];
  const path = loc.pathname;
  const active = (k) => {
    if (k === 'home') return path === '/' || path === '/home';
    if (k === 'mistakes') return path === '/quiz/mistakes';
    return path.startsWith('/' + k);
  };
  return (
    <nav className="flex-none border-t border-line bg-lowest pb-[var(--sb)]" aria-label={t('home')}>
      <div className="container grid grid-cols-5 px-1 py-1.5">
        {tabs.map(([k, ic, key]) => {
          const href = k === 'mistakes' ? '/quiz/mistakes' : '/' + k;
          const on = active(k);
          return (
            <Link
              key={k}
              to={href}
              className={cx(
                'relative flex flex-col items-center gap-1 px-0.5 py-1 text-xs font-semibold transition-colors hover:text-on',
                on ? 'text-acc' : 'text-mute'
              )}
              aria-current={on ? 'page' : undefined}
            >
              <Icon name={ic} className="h-[22px] w-[22px]" />
              <span>{t(key)}</span>
              {k === 'mistakes' && mist ? (
                <b className="absolute left-[calc(50%+6px)] top-0 h-[18px] min-w-[18px] rounded-[9px] bg-err px-1.5 text-center text-[11px] font-bold leading-[18px] text-onerr">
                  {mist > 99 ? '99+' : mist}
                </b>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function MainLayout() {
  const loc = useLocation();
  const bodyRef = useRef(null);
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [loc.pathname]);
  return (
    <div className="flex h-full flex-col bg-bg">
      <TopBar />
      <main id="app-body" ref={bodyRef} className="flex-1 overflow-y-auto">
        <div className="container flex flex-col gap-4 px-4 pb-8 pt-4 desk:gap-6 desk:px-6 desk:pb-12 desk:pt-8">
          <Outlet />
        </div>
      </main>
      <Tabs />
    </div>
  );
}

export function PageHead({ title, sub, back, actions }) {
  const { t } = useApp();
  return (
    <section className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        {back ? (
          <Link to={back} className={CB} aria-label={t('back')} data-go={back}>
            <Icon name="arrowl" className="h-[19px] w-[19px] desk:h-[21px] desk:w-[21px]" />
          </Link>
        ) : null}
        <div>
          <h1 className="m-0 font-fh text-[28px] font-extrabold leading-[34px] tracking-[-.25px] desk:text-4xl desk:leading-[42px] desk:tracking-[-.5px]">
            {title}
          </h1>
          {sub ? <p className="mt-1 text-mute">{sub}</p> : null}
        </div>
      </div>
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </section>
  );
}

export function NumBadge({ n, alt = false, className = '' }) {
  return (
    <span
      className={cx(
        'grid h-9 w-9 flex-none place-items-center rounded-full font-fh text-sm font-bold tabular-nums',
        alt ? 'bg-onsecc text-onpri' : 'bg-pri text-onpri',
        className
      )}
    >
      {n}
    </span>
  );
}

export function Switch({ checked, onChange, label, note }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-3.5 text-[15px]">
      <span className="flex-1">
        {label}
        {note ? <small className="mt-0.5 block text-xs leading-4 text-mute">{note}</small> : null}
      </span>
      <input type="checkbox" className="peer sr-only" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-7 w-12 flex-none rounded-[14px] bg-highest transition-colors after:absolute after:left-[3px] after:top-[3px] after:h-[22px] after:w-[22px] after:rounded-full after:bg-white after:transition-all peer-checked:bg-pri peer-checked:after:left-[23px] peer-checked:after:bg-onpri" />
    </label>
  );
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-mute" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="h-11 w-full rounded-full border border-line bg-low pl-[42px] pr-4 text-on placeholder:text-mute focus:border-pri focus:outline-none"
      />
    </div>
  );
}
