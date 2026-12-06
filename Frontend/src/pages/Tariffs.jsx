import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { PageHead } from '../components/ui.jsx';
import { APP } from '../lib/config.js';
import { L } from '../lib/license.js';
import { money } from '../lib/utils.js';

export default function Tariffs() {
  const { t, plan, isFree, hasAccount, toast, recheck } = useApp();
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const buy = (key) => {
    if (L.isGuest()) { navigate('/auth'); return; }
    const u = String(APP.telegram || '')
      .trim()
      .replace(/^@/, '')
      .replace(/^https?:\/\/t\.me\//, '');
    if (!u) return toast(t('tgMissing'));
    const l = L.get() || {};
    const pl = t('plan_' + key) + ' (' + t('planTag_' + key) + ')';
    const msg = `${t('tariffs')}: ${pl}` + (l.login ? `\n${t('login')}: ${l.login}` : '') + (l.name ? `\n${l.name}` : '');
    window.open('https://t.me/' + encodeURIComponent(u) + '?text=' + encodeURIComponent(msg), '_blank');
  };

  const doRecheck = async () => {
    setBusy(true);
    await recheck(false);
    setBusy(false);
  };

  return (
    <>
      <PageHead title={t('tariffs')} sub={t('buyNote')} back="/home" />

      {plan === 'free' ? (
        <div className="flex items-center gap-3 rounded-2xl border border-secline bg-pric px-4 py-3">
          <Icon name="sparkle" className="text-acc" />
          <span className="flex-1">
            <b className="block font-fh text-sm font-bold leading-5">
              {t('curPlan')}: {t('plan_free')}
            </b>
            <small className="text-xs leading-4 text-mute">{t('freeNote')}</small>
          </span>
        </div>
      ) : null}

      <div className="grid gap-3.5 md:grid-cols-2 md:gap-4">
        {APP.plans.map((p) => {
          const best = p.video;
          const cur = p.key === plan;
          const feats = t('planF_' + p.key);
          return (
            <section
              key={p.key}
              className={
                'relative flex flex-col rounded-[20px] border p-5 ' +
                (best ? 'border-secline bg-pric' : 'border-line bg-low')
              }
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <b className="font-fh text-[22px] font-extrabold leading-7">{t('plan_' + p.key)}</b>
                <span
                  className={
                    'rounded-full border px-2.5 py-[3px] text-xs font-semibold leading-4 ' +
                    (best ? 'border-pri bg-pri text-onpri' : 'border-secline text-acc')
                  }
                >
                  {t('planTag_' + p.key)}
                </span>
              </div>
              {cur ? (
                <span className="absolute right-4 top-4 flex items-center gap-1 text-xs text-okc">
                  <Icon name="check" className="h-4 w-4" />
                  {t('curPlan')}
                </span>
              ) : null}
              <div className="my-3 mb-1 font-fh text-[32px] font-extrabold leading-10 tracking-[-.5px] tabular-nums text-acc">
                {money(p.price)} <small className="font-fb text-[15px] font-medium text-mute">{t('sum')}</small>
              </div>
              <ul className="my-2 mb-4 grid flex-1 list-none content-start gap-2 p-0">
                {feats.map((f, i) => {
                  const no = !p.video && i === 3;
                  return (
                    <li key={i} className={'flex items-start gap-2.5 text-[14.5px] ' + (no ? 'text-mute' : '')}>
                      <Icon name={no ? 'x' : 'check'} className={'h-5 w-5 ' + (no ? 'text-mute' : 'text-acc')} />
                      {f}
                    </li>
                  );
                })}
              </ul>
              <button
                onClick={() => buy(p.key)}
                className={
                  'inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border px-5 font-fh text-[15px] font-bold leading-5 transition-colors ' +
                  (best ? 'border-pri bg-pri text-onpri hover:bg-onpric' : 'border-line bg-card hover:bg-high')
                }
              >
                <Icon name="send" />
                {cur ? t('renew') : t('buy')}
              </button>
            </section>
          );
        })}
      </div>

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
    </>
  );
}
