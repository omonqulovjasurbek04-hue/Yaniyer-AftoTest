import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp, btnDanger } from '../context/AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { PageHead, CB } from '../components/ui.jsx';
import { L } from '../lib/license.js';
import ProfileEditor from '../components/ProfileEditor.jsx';
import { APP } from '../lib/config.js';

export default function Profile() {
  const { t, toast, lang, plan, daysLeft, hasAccount, isFree, refresh, recheck, qdata } = useApp();
  const l = L.get() || {};
  const exp = l.expires ? new Date(l.expires).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'uz-UZ') : '—';
  const [editing, setEditing] = useState(false);
  const [, redraw] = useState(0);
  const [busy, setBusy] = useState(false);

  const doRecheck = async () => {
    setBusy(true);
    await recheck(false);
    setBusy(false);
  };

  return (
    <>
      <PageHead
        title={t('profile')}
        actions={
          <Link to="/settings" className={CB} aria-label={t('settings')}>
            <Icon name="gear" className="h-[19px] w-[19px] desk:h-[21px] desk:w-[21px]" />
          </Link>
        }
      />

      {L.isGuest() && <Link to="/auth" className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border border-pri bg-pri px-5 font-fh text-[15px] font-bold leading-5 text-onpri">{t('tabReg')}</Link>}
      {isFree && !hasAccount ? (
        <section className="flex items-center gap-3.5 rounded-2xl border border-line bg-low p-4">
          <span className="grid h-14 w-14 flex-none place-items-center rounded-full border border-secline bg-pric text-acc">
            <Icon name="user" size={28} />
          </span>
          <div>
            <b className="block font-fh text-lg font-extrabold leading-6">{t('plan_free')}</b>
            <small className="mt-0.5 block text-[12.5px] text-mute">{t('freeNote')}</small>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-line bg-low p-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full border border-secline bg-pric text-acc">
              {l.avatarUrl ? <img alt={t('profilePhoto')} src={l.avatarUrl.startsWith('/api/') ? APP.api + l.avatarUrl.slice(4) : l.avatarUrl} className="h-full w-full object-cover" /> : <Icon name="user" size={28} />}
            </span>
            <div className="min-w-0 flex-1 break-words">
              <b className="block text-lg">{l.name || t('student')}</b>
              <small className="block text-mute">{t('login')}: {l.nickname || '—'}</small>
              {l.phone && <small className="block text-mute">{t('phoneNumber')}: {l.phone}</small>}
              <small className="block text-mute">{isFree ? t('plan_free') + ' · ' + t('planTag_free') : t('validUntil') + ': ' + exp + ' · ' + daysLeft + ' ' + t('daysLeft')}</small>
            </div>
            {!editing && <button className="rounded-xl border border-line px-4 py-2 font-semibold text-acc" onClick={() => setEditing(true)}>{t('editProfile')}</button>}
          </div>
          {editing && <ProfileEditor account={l} onChange={() => redraw(n => n + 1)} close={() => setEditing(false)} />}
        </section>
      )}

      <div className="grid gap-2">
        <Link to="/tariffs" className="flex items-center gap-3 rounded-2xl border border-line bg-low px-4 py-3 transition-colors hover:border-secline hover:bg-card">
          <Icon name="crown" className="text-acc" />
          <div className="flex-1">
            <b className="block font-fh text-base font-bold leading-[22px]">
              {t('plan')}: {t('plan_' + plan)}
            </b>
            <small className="text-xs leading-4 text-mute">{t('planTag_' + plan)}</small>
          </div>
          <Icon name="chev" />
        </Link>
        <Link to="/special" className="flex items-center gap-3 rounded-2xl border border-line bg-low px-4 py-3 transition-colors hover:border-secline hover:bg-card">
          <Icon name="target" className="text-acc" />
          <div className="flex-1">
            <b className="block font-fh text-base font-bold leading-[22px]">{t('special')}</b>
            <small className="text-xs leading-4 text-mute">{t('specialSub')}</small>
          </div>
          <Icon name="chev" />
        </Link>
        <Link to="/settings" className="flex items-center gap-3 rounded-2xl border border-line bg-low px-4 py-3 transition-colors hover:border-secline hover:bg-card">
          <Icon name="gear" className="text-acc" />
          <div className="flex-1">
            <b className="block font-fh text-base font-bold leading-[22px]">{t('settings')}</b>
            <small className="text-xs leading-4 text-mute">
              {t('lang')} · {t('fontSize')} · {t('theme')}
            </small>
          </div>
          <Icon name="chev" />
        </Link>
      </div>

      {isFree && !hasAccount ? (
        <button
          onClick={() => {
            L.stopFree();
            refresh();
          }}
          className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border border-pri bg-pri px-5 font-fh text-[15px] font-bold leading-5 text-onpri transition-colors hover:bg-onpric"
        >
          <Icon name="user" />
          {t('toLogin')}
        </button>
      ) : null}

      {isFree && hasAccount ? (
        <>
          <button
            disabled={busy}
            onClick={doRecheck}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border border-line bg-card px-5 font-fh text-[15px] font-bold leading-5 transition-colors hover:bg-high disabled:opacity-50"
          >
            <Icon name="refresh" />
            {busy ? t('checking') : t('checkPlan')}
          </button>
          <p className="-mt-2 mb-0 text-center text-xs text-mute">{t('checkPlanNote')}</p>
        </>
      ) : null}

      {hasAccount && <button type="button" className={btnDanger} disabled={busy} onClick={async () => {
        setBusy(true);
        try { await L.logout(); refresh(); }
        catch { toast(t('errNet')); }
        finally { setBusy(false); }
      }}>{t('logout')}</button>}
      <p className="mt-2 text-center font-mono text-[11px] font-medium leading-[14px] text-mute">
        {t('version')} {APP.version} · {qdata.built}
      </p>
    </>
  );
}
