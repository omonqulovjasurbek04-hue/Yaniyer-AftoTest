import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { PageHead, Switch } from '../components/ui.jsx';
import { APP } from '../lib/config.js';
import { S } from '../lib/store.js';
import { L } from '../lib/license.js';
import { updateQuestions } from '../lib/dataUpdate.js';
import { cx } from '../lib/utils.js';

function Seg({ items, current, onPick }) {
  return (
    <div className="flex rounded-full border border-line bg-bg p-[3px]">
      {items.map(([v, label]) => (
        <button
          key={String(v)}
          onClick={() => onPick(v)}
          className={cx(
            'flex-1 rounded-full px-1 py-2 text-[13px] font-semibold leading-[18px]',
            String(v) === String(current) ? 'bg-pri text-onpri' : 'text-mute'
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export default function Settings() {
  const {
    t,
    lang,
    setLang,
    languages,
    settings,
    updateSetting,
    setTheme,
    isFree,
    hasAccount,
    recheck,
    toast,
    qnew,
    setQnew,
    questions,
    qdata,
  } = useApp();
  const l = L.get() || {};
  const [busy, setBusy] = useState(false);
  const [qb, setQb] = useState(false);
  const [qlabel, setQlabel] = useState('');
  const [, force] = useState(0);

  const lc = l.lastCheck ? new Date(l.lastCheck).toLocaleString(lang === 'ru' ? 'ru-RU' : 'uz-UZ') : t('never');

  const doRecheck = async () => {
    setBusy(true);
    await recheck(false);
    setBusy(false);
  };

  const doQupd = async () => {
    if (!APP.contentBase) return toast(t('qErr'));
    setQb(true);
    setQlabel(t('checking'));
    try {
      const r = await updateQuestions((k, tot) => setQlabel(`${t('qLoading')} ${k}/${tot}`));
      if (r.status === 'latest') {
        setQnew(null);
        toast(t('qLatest'));
      } else {
        toast(t('qDone') + ': ' + r.count + ' ' + t('qN'));
        setTimeout(() => location.reload(), 900);
      }
    } catch (e) {
      toast(t('qErr'));
    } finally {
      setQb(false);
      setQlabel('');
    }
  };

  const wipe = () => {
    if (confirm(t('resetConfirm'))) {
      S.wipeProgress();
      toast(t('cleared'));
      force((x) => x + 1);
    }
  };

  return (
    <>
      <PageHead title={t('settings')} back="/profile" />

      <h2 className="mx-0.5 -mb-1 mt-2 text-xs font-bold uppercase tracking-[.6px] text-mute">{t('sTest')}</h2>
      <section className="divide-y divide-line rounded-2xl border border-line bg-low px-4">
        <Switch checked={settings.auto} onChange={(v) => updateSetting('auto', v)} label={t('sAuto')} note={t('sAutoNote')} />
        <Switch checked={settings.shufA} onChange={(v) => updateSetting('shufA', v)} label={t('sShufA')} />
        <Switch checked={settings.examView} onChange={(v) => updateSetting('examView', v)} label={t('sExam')} note={t('sExamNote')} />
      </section>

      <h2 className="mx-0.5 -mb-1 mt-2 text-xs font-bold uppercase tracking-[.6px] text-mute">{t('theme')}</h2>
      <section className="rounded-2xl border border-line bg-low px-4">
        <div className="flex flex-col gap-2.5 py-3.5">
          <Seg
            items={[
              ['dark', t('themeD')],
              ['light', t('themeL')],
            ]}
            current={settings.theme || 'dark'}
            onPick={(v) => setTheme(v)}
          />
        </div>
      </section>

      <h2 className="mx-0.5 -mb-1 mt-2 text-xs font-bold uppercase tracking-[.6px] text-mute">{t('lang')}</h2>
      <section className="rounded-2xl border border-line bg-low px-4">
        <div className="flex flex-col gap-2.5 py-3.5">
          <Seg items={languages} current={lang} onPick={(v) => setLang(v)} />
        </div>
      </section>

      <h2 className="mx-0.5 -mb-1 mt-2 text-xs font-bold uppercase tracking-[.6px] text-mute">{t('fontSize')}</h2>
      <section className="rounded-2xl border border-line bg-low px-4">
        <div className="flex flex-col gap-2.5 py-3.5">
          <Seg
            items={[
              [0.9, t('small')],
              [1, t('medium')],
              [1.15, t('large')],
            ]}
            current={settings.font}
            onPick={(v) => updateSetting('font', +v)}
          />
          <p className="mb-0 mt-0.5 text-on" style={{ fontSize: 'calc(17px * var(--fz))' }}>
            {t('fontPrev')}
          </p>
        </div>
      </section>

      <h2 className="mx-0.5 -mb-1 mt-2 text-xs font-bold uppercase tracking-[.6px] text-mute">{t('sQ')}</h2>
      <section className="rounded-2xl border border-line bg-low px-4">
        <div className="flex items-center gap-3 py-3.5 text-[15px]">
          <span className="flex-1">
            {t('qBase')}
            <small className="mt-0.5 block text-xs leading-4 text-mute">
              {questions.length} {t('qN')} · {qdata.built || ''}
            </small>
          </span>
          {qnew ? <b className="rounded-[20px] bg-pri px-2.5 py-1 text-xs font-bold text-onpri">{t('qNew')}</b> : null}
        </div>
      </section>
      <button
        disabled={qb}
        onClick={doQupd}
        className={
          'inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border px-5 font-fh text-[15px] font-bold leading-5 transition-colors disabled:opacity-50 ' +
          (qnew ? 'border-pri bg-pri text-onpri hover:bg-onpric' : 'border-line bg-card hover:bg-high')
        }
      >
        <Icon name="download" />
        {qb ? qlabel : t('qUpd')}
      </button>

      {isFree && !hasAccount ? null : (
        <>
          <h2 className="mx-0.5 -mb-1 mt-2 text-xs font-bold uppercase tracking-[.6px] text-mute">{t('update')}</h2>
          <button
            disabled={busy}
            onClick={doRecheck}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border border-pri bg-pri px-5 font-fh text-[15px] font-bold leading-5 text-onpri transition-colors hover:bg-onpric disabled:opacity-50"
          >
            <Icon name="refresh" />
            {busy ? t('checking') : t('update')}
          </button>
          <p className="-mt-2 mb-0 text-center text-xs leading-4 text-mute">
            {t('updateNote')}
            <br />
            {t('lastCheck')}: {lc}
          </p>
        </>
      )}

      <button
        onClick={wipe}
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] border border-errc bg-transparent px-5 font-fh text-[15px] font-bold leading-5 text-err"
      >
        <Icon name="trash" />
        {t('resetStats')}
      </button>
      <p className="mt-2 text-center font-mono text-[11px] font-medium leading-[14px] text-mute">
        {t('version')} {APP.version}
      </p>
    </>
  );
}
