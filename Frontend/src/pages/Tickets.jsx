import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { PageHead, NumBadge } from '../components/ui.jsx';
import { tickets, ticketOpen as ticketOpenFn, FREE_T } from '../lib/questions.js';
import { S } from '../lib/store.js';
import { cx } from '../lib/utils.js';

export default function Tickets() {
  const { t, isFree } = useApp();
  const [filter, setFilter] = useState('all');
  const [, redraw] = useState(0);
  useEffect(() => {
    let active = true;
    const sync = () => S.refreshTickets().then(() => active && redraw(n => n + 1)).catch(() => {});
    sync();
    window.addEventListener('focus', sync);
    const timer = setInterval(() => { if (!document.hidden) sync(); }, 15000);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', sync); };
  }, []);
  const best = S.tickets();
  const free = isFree;
  const effFilter = !free && (filter === 'free' || filter === 'prem') ? 'all' : filter;
  const nextT = tickets.findIndex((_, k) => best[k + 1] == null && ticketOpenFn(k + 1)) + 1;
  const fl = free
    ? [
        ['all', `${t('fAll')} (${tickets.length})`],
        ['free', `${t('fFree')} (${Math.min(FREE_T, tickets.length)})`],
        ['prem', t('fPrem')],
      ]
    : [
        ['all', `${t('fAll')} (${tickets.length})`],
        ['done', `${t('fDone')} (${Object.keys(best).length})`],
      ];
  const show = (n) =>
    effFilter === 'free' ? ticketOpenFn(n) : effFilter === 'prem' ? !ticketOpenFn(n) : effFilter === 'done' ? best[n] != null : true;

  return (
    <>
      <PageHead
        title={t('tickets')}
        sub={`${tickets.length} ${t('ticketsHead')} · ${t('perTicket')}`}
        actions={
          <div className="inline-flex gap-1 rounded-full border border-line bg-low p-1" role="tablist">
            {fl.map(([k, label]) => (
              <button
                key={k}
                role="tab"
                onClick={() => setFilter(k)}
                aria-selected={effFilter === k}
                className={cx('h-7 rounded-full px-3 text-xs font-semibold', effFilter === k ? 'bg-pri text-onpri' : 'text-mute')}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      <section className="grid gap-2 sm:grid-cols-9 desk:grid-cols-11" aria-label={t('tickets')}>
        {tickets.map((ids, k) => {
          const n = k + 1;
          if (!show(n)) return null;
          const b = best[n];
          const tot = ids.length;
          const done = b != null;
          const pass = done && b >= tot - 2;
          const open = ticketOpenFn(n);
          const delay = { animationDelay: Math.min(k * 12, 200) + 'ms' };
          if (!open) {
            return (
              <Link
                key={n}
                to="/tariffs"
                style={delay}
                aria-label={`${t('ticket')} ${n} · ${t('fPrem')}`}
                className="relative flex animate-enter items-center gap-3 rounded-2xl border border-line bg-low px-4 py-3 text-mute transition-colors hover:border-secline hover:bg-card sm:h-12 sm:justify-center sm:rounded-[14px] sm:p-0 sm:text-sm sm:font-bold"
              >
                <NumBadge n={n} alt className="sm:h-auto sm:w-auto sm:bg-transparent sm:text-inherit" />
                <span className="min-w-0 flex-1 sm:hidden">
                  <b className="block font-fh text-base font-bold leading-[22px]">
                    {t('ticket')} {n}
                  </b>
                  <small className="block text-xs leading-4 text-mute">
                    {tot} {t('qN')} · {t('fPrem')}
                  </small>
                </span>
                <Icon name="lock" className="text-acc sm:hidden" />
                <Icon name="lock" className="hidden text-acc opacity-70 sm:absolute sm:right-1 sm:top-1 sm:block sm:h-[11px] sm:w-[11px]" />
              </Link>
            );
          }
          const cls = done
            ? pass
              ? 'sm:border-okc'
              : 'sm:border-err'
            : n === nextT
              ? 'sm:border-pri sm:bg-pri'
              : free
                ? 'sm:border-[rgba(168,149,90,.6)]'
                : '';
          const badge = done
            ? pass
              ? 'bg-okc text-white sm:bg-transparent sm:text-okc'
              : 'bg-err text-onerr sm:bg-transparent sm:text-err'
            : n === nextT
              ? 'bg-pri text-onpri sm:bg-transparent sm:text-onpri'
              : 'bg-pri text-onpri sm:bg-transparent sm:text-inherit';
          return (
            <Link
              key={n}
              to={`/quiz/ticket/${n}`}
              style={delay}
              aria-label={`${t('ticket')} ${n}${done ? ` · ${b} / ${tot}` : ''}`}
              className={cx(
                'relative flex animate-enter items-center gap-3 rounded-2xl border border-line bg-low px-4 py-3 transition-colors hover:border-secline hover:bg-card sm:h-12 sm:justify-center sm:rounded-[14px] sm:p-0 sm:text-sm sm:font-bold sm:tabular-nums sm:hover:-translate-y-0.5',
                cls
              )}
            >
              <NumBadge n={n} className={cx('sm:h-auto sm:w-auto', badge)} />
              {done && <small className="hidden text-xs tabular-nums sm:block">{b} / {tot}</small>}
              <span className="min-w-0 flex-1 sm:hidden">
                <b className="block font-fh text-base font-bold leading-[22px]">
                  {t('ticket')} {n}
                </b>
                <small className="block text-xs leading-4 tabular-nums text-mute">
                  {done ? b : 0} / {tot}
                  {free ? ' · ' + t('fFree') : ''}
                </small>
              </span>
              <Icon name="chev" className="text-acc sm:hidden" />
            </Link>
          );
        })}
      </section>

      <section className="hidden flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-low px-4 py-3 sm:flex">
        <ul className="m-0 flex list-none flex-wrap gap-4 p-0 text-xs leading-4 text-mute">
          {free ? (
            <>
              <li className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-pri" />
                {t('fFree')} (1–{FREE_T})
              </li>
              <li className="flex items-center gap-1.5">
                <Icon name="lock" className="h-3.5 w-3.5" />
                {t('fPrem')} ({FREE_T + 1}–{tickets.length})
              </li>
            </>
          ) : (
            <>
              <li className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-okc" />
                {t('tPassed')}
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-err" />
                {t('tFailed')}
              </li>
            </>
          )}
        </ul>
        {nextT ? (
          <Link
            to={`/quiz/ticket/${nextT}`}
            className="flex items-center justify-between gap-4 rounded-[14px] bg-pri px-4 py-2.5 font-fh text-[15px] font-bold leading-5 text-onpri transition-colors hover:bg-onpric"
          >
            <span className="flex-1">
              {t('ticket')} {nextT}
              {t('startT')}
            </span>
            <Icon name="chev" className="h-5 w-5" />
          </Link>
        ) : null}
      </section>

      {free ? (
        <Link to="/tariffs" className="flex items-center gap-3 rounded-2xl border border-secline bg-pric px-4 py-3">
          <Icon name="lock" className="text-acc" />
          <span className="flex-1">
            <b className="block font-fh text-sm font-bold leading-5">{t('plan_free')}</b>
            <small className="text-xs leading-4 text-mute">{t('freeNote')}</small>
          </span>
          <Icon name="chev" />
        </Link>
      ) : null}
    </>
  );
}
