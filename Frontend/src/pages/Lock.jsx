import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { Brand, LangSeg, ThemeBtn } from '../components/ui.jsx';
import { APP } from '../lib/config.js';
import { L } from '../lib/license.js';
import { S } from '../lib/store.js';

export default function Lock({ st }) {
  const { t, recheck, refresh } = useApp();
  const [busy, setBusy] = useState(false);
  const m = {
    expired: ['clock', t('lockExpired'), t('lockExpiredNote')],
    blocked: ['lock', t('lockBlocked'), t('lockBlockedNote')],
    clock: ['clock', t('lockClock'), t('lockClockNote')],
    revoked: ['user', t('lockRevoked'), t('lockRevokedNote')],
  }[st] || ['lock', t('lockExpired'), t('lockExpiredNote')];
  const l = L.get() || {};

  useEffect(() => {
    if (APP.wipeOnLock && (st === 'expired' || st === 'blocked')) S.wipeProgress();
  }, [st]);

  const doRecheck = async () => {
    setBusy(true);
    await recheck(false);
    setBusy(false);
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-bg pb-[var(--sb)] pt-[var(--st)]">
      <header className="container flex w-full items-center justify-between gap-3 px-4 py-4 desk:px-6">
        <Brand small to="/" />
        <div className="flex items-center gap-1.5 desk:gap-2">
          <LangSeg />
          <ThemeBtn />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-4 pt-2">
        <section className="flex w-full max-w-md animate-enter flex-col items-center gap-5 rounded-[20px] border border-line bg-low p-6 text-center sm:gap-6 sm:p-8">
          <div className="grid h-20 w-20 place-items-center rounded-full border border-secline bg-pric">
            <Icon name={m[0]} size={38} className="text-acc" />
          </div>
          <header>
            <h1 className="m-0 font-fh text-[28px] font-extrabold leading-[34px] tracking-[-.25px]">{m[1]}</h1>
            <p className="mt-1 text-mute">{m[2]}</p>
          </header>
          {l.name ? (
            <p className="m-0 text-on">
              {l.name} · {l.login || ''}
            </p>
          ) : null}
          {st === 'revoked' ? (
            <button
              onClick={async () => {
                await L.logout();
                refresh();
              }}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border border-pri bg-pri px-5 font-fh text-[15px] font-bold leading-5 text-onpri transition-colors hover:bg-onpric"
            >
              {t('relogin')}
            </button>
          ) : (
            <button
              disabled={busy}
              onClick={doRecheck}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border border-pri bg-pri px-5 font-fh text-[15px] font-bold leading-5 text-onpri transition-colors hover:bg-onpric disabled:opacity-50"
            >
              <Icon name="refresh" />
              {busy ? t('checking') : t('update')}
            </button>
          )}
        </section>
      </main>
    </div>
  );
}
