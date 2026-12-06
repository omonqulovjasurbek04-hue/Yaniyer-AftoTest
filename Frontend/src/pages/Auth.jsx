import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp, btn, btnPrimary } from '../context/AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { Brand, LangSeg, ThemeBtn } from '../components/ui.jsx';
import { APP } from '../lib/config.js';
import { L } from '../lib/license.js';
import { errText } from '../lib/utils.js';

const inputClass = 'h-12 w-full rounded-[14px] border border-line bg-card px-4 text-[15px] text-on focus:border-pri focus:outline-none';
function PasswordField({ label, name, complete }) {
  const { t } = useApp();
  const [show, setShow] = useState(false);
  return <label className="flex flex-col gap-1.5">{label}
    <span className="relative"><input name={name} className={inputClass + ' pr-12'} required type={show ? 'text' : 'password'} autoComplete={complete} />
      <button type="button" onClick={() => setShow(!show)} aria-label={t('showPass')} aria-pressed={show} className="absolute right-3 top-3"><Icon name={show ? 'eyeoff' : 'eye'} /></button>
    </span>
  </label>;
}
export default function Auth() {
  const { t, refresh, toast } = useApp();
  const navigate = useNavigate();
  const [reg, setReg] = useState(() => L.isGuest());
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const change = value => { setReg(value); setErr(''); };
  const enter = () => { refresh(); navigate('/home'); };
  async function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const login = data.get('identity').trim();
    const password = data.get('password');
    const name = data.get('name')?.trim() || '';
    if (!login || !password) return setErr(t('errFill'));
    if (reg) {
      if (!/^[a-zа-яёўқғҳ][a-zа-яёўқғҳ0-9_'’‘ʻʼ-]{2,31}$/iu.test(login)) return setErr(t('errLogin'));
      if (name.split(/\s+/).length < 2) return setErr(t('errName'));
      if (password.length < 8 || !/[a-z]/i.test(password) || !/\d/.test(password)) return setErr(t('errPassShort'));
      if (password !== data.get('confirmation')) return setErr(t('errPass2'));
    }
    setBusy(true);
    setErr('');
    try {
      if (reg) { await L.register(login, password, name); toast(t('regDone')); }
      else await L.login(login, password);
      enter();
    } catch (error) { setErr(errText(t, error.code)); }
    finally { setBusy(false); }
  }
  return <div className="flex h-full flex-col overflow-y-auto bg-bg pb-[var(--sb)] pt-[var(--st)]">
    <header className="container flex w-full items-center justify-between gap-3 px-4 py-4 desk:px-6">
      <Brand small to="/" /><div className="flex items-center gap-2"><LangSeg /><ThemeBtn /></div>
    </header>
    <main className="flex flex-1 items-center justify-center px-4 pb-4 pt-2">
      <section className="flex w-full max-w-md animate-enter flex-col gap-5 rounded-[20px] border border-line bg-low p-6 sm:p-8">
        <div className="grid grid-cols-2 rounded-full border border-line bg-bg p-1" role="tablist">
          {[false,true].map(value => <button key={String(value)} role="tab" aria-selected={reg === value} onClick={() => change(value)} className={'h-9 rounded-full ' + (reg === value ? 'bg-pri text-onpri' : 'text-mute')}>{t(value ? 'tabReg' : 'tabLogin')}</button>)}
        </div>
        <header><h1 className="font-fh text-[28px] font-extrabold">{t(reg ? 'regTitle' : 'loginTitle')}</h1><p className="text-mute">{t(reg ? 'regIntro' : 'loginSub')}</p></header>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {reg && <label>{t('fullName')}<input className={inputClass} name="name" autoComplete="name" required /></label>}
          <label>{t('login')}<input className={inputClass} name="identity" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder={t('loginHint')} required /></label>
          <PasswordField label={t('password')} name="password" complete={reg ? 'new-password' : 'current-password'} />
          {reg && <PasswordField label={t('password2')} name="confirmation" complete="new-password" />}
          <p role="alert" className="text-center text-sm text-err">{err}</p>
          <button className={btnPrimary} disabled={busy}>{t(busy ? 'checking' : reg ? 'regBtn' : 'enter')}<Icon name="chev" /></button>
          <small className="text-center text-mute">{t(reg ? 'regNote' : 'loginIntro')}</small>
        </form>
        <small className="text-center text-mute">{t('or')}</small>
        {!L.hasAccount() && <button className={btn} disabled={busy} onClick={async () => {
          setBusy(true); setErr('');
          try { await L.guest(); enter(); }
          catch (error) { setErr(errText(t, error.code)); }
          finally { setBusy(false); }
        }}><Icon name="user" />{t('guestBtn')}</button>}
        {!L.hasAccount() && <small className="text-center text-mute">{t('guestNote')}</small>}
        <small className="text-center">{t(reg ? 'haveAccount' : 'noAcc')} <button onClick={() => change(!reg)} className="text-acc">{t(reg ? 'tabLogin' : 'tabReg')}</button></small>
      </section>
    </main>
    <footer className="p-4 text-center text-xs text-mute">Avtotest · {t('version')} {APP.version}</footer>
  </div>;
}
