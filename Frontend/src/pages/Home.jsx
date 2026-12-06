import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { NumBadge } from '../components/ui.jsx';
import { byId, tickets, topics, all, progress, freeOk } from '../lib/questions.js';
import { L } from '../lib/license.js';
import { APP } from '../lib/config.js';
import { S } from '../lib/store.js';
import { newer } from '../lib/utils.js';

export default function Home() {
  const { t, isFree, daysLeft, showUpdate, qnew } = useApp();
  const l = L.get() || {};
  const p = progress(all);
  const days = daysLeft;
  const mist = S.mistakes().filter((id) => byId[id]).length;
  const sv = S.saved().filter((id) => byId[id]).length;
  const done = S.tickets();
  const nextT = tickets.findIndex((_, k) => done[k + 1] == null && (!isFree || k + 1 <= (APP.freeTickets || 2))) + 1;
  const upd =
    l.update && newer(l.update.version, APP.version) ? (
      <button
        onClick={() => showUpdate(l.update)}
        className="flex w-full items-center gap-3 rounded-2xl border border-secline bg-pric px-4 py-3 text-left"
      >
        <Icon name="download" className="text-acc" />
        <span className="flex-1">
          <b className="block font-fh text-sm font-bold leading-5">
            {t('newVersion')}: {l.update.version}
          </b>
          {l.update.message ? <small className="text-xs leading-4 text-mute">{l.update.message}</small> : null}
        </span>
        <Icon name="chev" />
      </button>
    ) : null;

  let items = [
    ['/tickets', 'car', t('tickets'), tickets.length + ' ' + t('ticket').toLowerCase() + ' · ' + t('ticketsSub')],
    ['/topics', 'book', t('topics'), topics.length + ' · ' + t('topicsSub')],
    ['/quiz/exam', 'clip', t('exam'), t('examRule'), '', true],
    ['/quiz/marathon', 'inf', t('marathon'), all.length + ' ' + t('qN') + ' · ' + t('marathonRule')],
    ['/quiz/mistakes', 'alert', t('mistakes'), t('mistSub'), mist],
    ['/quiz/saved', 'bookmark', t('saved'), sv + ' ' + t('qN')],
    ['/quiz/topic/sign', 'warn', t('signs'), t('signsSub')],
    ['/cheat', 'bolt', t('cheat'), t('cheatSub')],
  ];
  items = items.map((it) => {
    const [, nm, a] = it[0].split('/');
    if (isFree && !freeOk(nm, a)) return [ '/tariffs', 'lock', it[2], it[3], it[4], it[5], true ];
    return it;
  });

  const name = (l.name || '').split(' ')[0];
  const sub = isFree ? `${t('plan_free')} · ${t('planTag_free')}` : name ? t('homeTitle') : '';

  return (
    <>
      {upd}
      {qnew ? (
        <Link to="/settings" className="flex items-center gap-3 rounded-2xl border border-secline bg-pric px-4 py-3">
          <Icon name="sparkle" className="text-acc" />
          <span className="flex-1">
            <b className="block font-fh text-sm font-bold leading-5">{t('qNew')}</b>
            <small className="text-xs leading-4 text-mute">{t('qNewNote')}</small>
          </span>
          <Icon name="chev" />
        </Link>
      ) : null}

      <section className="flex flex-col gap-3">
        <div>
          <h1 className="m-0 font-fh text-[28px] font-extrabold leading-[34px] tracking-[-.25px] text-balance desk:text-4xl desk:leading-[42px] desk:tracking-[-.5px]">
            {name ? t('hi') + ', ' + name + '!' : t('homeTitle')}
          </h1>
          {sub ? <p className="mt-1 text-mute">{sub}</p> : null}
        </div>
        <div className="flex items-end gap-3 pt-2">
          <div className="flex-1">
            <b className="block font-fh text-[28px] font-extrabold leading-[34px] tabular-nums text-acc">{p.pct}%</b>
            <small className="mt-1 block text-xs leading-4 tabular-nums text-mute">
              {t('progress')} · {p.ok}/{all.length} {t('correctAns')}
            </small>
          </div>
          {APP.devSkipLicense || isFree ? null : (
            <div className={'rounded-[14px] border border-line bg-low px-3.5 py-1.5 text-center ' + (days <= 3 ? 'border-err' : '')}>
              <b className={'block font-fh text-[22px] font-extrabold leading-7 ' + (days <= 3 ? 'text-err' : 'text-acc')}>{days}</b>
              <small className="text-xs leading-4 text-mute">{t('daysLeft')}</small>
            </div>
          )}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-high" role="progressbar" aria-valuenow={p.pct} aria-valuemin="0" aria-valuemax="100">
          <i className="block h-full rounded-full bg-pri transition-[width] duration-300" style={{ width: p.pct + '%' }} />
        </div>
        {nextT ? (
          <Link
            to={`/quiz/ticket/${nextT}`}
            className="flex items-center justify-between gap-4 rounded-[14px] bg-pri px-6 py-4 font-fh text-[15px] font-bold leading-5 text-onpri transition-colors hover:bg-onpric"
          >
            <span className="flex-1">
              {t('ticket')} {nextT}
            </span>
            <Icon name="chev" className="h-5 w-5" />
          </Link>
        ) : isFree ? (
          <Link
            to="/tariffs"
            className="flex items-center justify-between gap-4 rounded-[14px] bg-pri px-6 py-4 font-fh text-[15px] font-bold leading-5 text-onpri transition-colors hover:bg-onpric"
          >
            <Icon name="lock" className="h-5 w-5" />
            <span className="flex-1">{t('ctaMore')}</span>
            <Icon name="chev" className="h-5 w-5" />
          </Link>
        ) : (
          <Link
            to="/quiz/ticket/1"
            className="flex items-center justify-between gap-4 rounded-[14px] bg-pri px-6 py-4 font-fh text-[15px] font-bold leading-5 text-onpri transition-colors hover:bg-onpric"
          >
            <span className="flex-1">
              {t('ticket')} 1
            </span>
            <Icon name="chev" className="h-5 w-5" />
          </Link>
        )}
      </section>

      <ul className="m-0 grid list-none gap-2 p-0 md:grid-cols-2 md:gap-3">
        {items.map(([href, ic, label, sub2, badge, feat, lk], i) => (
          <li key={label + i}>
            <Link
              to={href}
              className={
                'flex h-full items-center gap-3 rounded-2xl border px-4 py-3 transition-colors animate-enter ' +
                (feat ? 'border-secline bg-pric hover:border-pri' : 'border-line bg-low hover:border-secline hover:bg-card active:bg-high')
              }
              style={{ animationDelay: Math.min(i * 35, 200) + 'ms' }}
            >
              <NumBadge n={i + 1} alt={!!lk} />
              <span className="min-w-0 flex-1">
                <strong className={'block font-fh text-base font-bold leading-[22px] ' + (lk ? 'text-mute' : '')}>
                  {label}
                  {badge ? (
                    <span className="ml-1.5 whitespace-nowrap rounded-full bg-pri px-2 py-px align-[2px] text-xs font-bold text-onpri">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  ) : null}
                </strong>
                <small className="block text-xs leading-4 tabular-nums text-mute">{sub2}</small>
              </span>
              <Icon name={ic} className="text-acc" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="m-0 text-center font-mono text-[11px] font-medium leading-[14px] text-mute">
        {all.length} {t('qN')} · {t('version')} {APP.version}
      </p>
    </>
  );
}
