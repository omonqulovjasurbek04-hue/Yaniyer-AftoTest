import { useState } from 'react';
import { useApp, btn, btnPrimary } from '../context/AppContext.jsx';
import { L } from '../lib/license.js';

import { resizePhoto } from '../lib/profilePhoto.js';

const field = 'mt-1 block w-full rounded-xl border border-line bg-card px-3 py-2 text-on';
export default function ProfileEditor({ account, close, onChange }) {
  const { t } = useApp();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function save(action, success, fallback) {
    setBusy(true);
    setMessage('');
    try { await action(); onChange(); setMessage(t(success)); }
    catch (err) {
      setMessage(t(err.status === 409 ? 'profileConflict' : err.status === 400 && success === 'passwordSaved' ? 'currentPassError' : fallback));
    } finally { setBusy(false); }
  }
  function details(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = form.get('name').trim(), nickname = form.get('nickname').trim(), phone = form.get('phone').trim();
    if (phone && !/^(?:998\d{9}|8\d{9}|\d{9})$/.test(phone.replace(/[+ ()-]/g,''))) return setMessage(t('phoneError'));
    const changes = { name };
    if (nickname || account.nickname) changes.nickname = nickname;
    if (phone || account.phone) changes.phone = phone;
    save(() => L.updateProfile(changes), 'profileSaved', 'invalidProfile');
  }
  function password(event) {
    event.preventDefault();
    const form = event.currentTarget, values = new FormData(form);
    const next = values.get('next');
    if (next !== values.get('repeat')) return setMessage(t('errPass2'));
    if (next.length < 8 || !/[a-z]/i.test(next) || !/\d/.test(next)) return setMessage(t('errPassShort'));
    save(async () => { await L.changePassword(values.get('current'), next); form.reset(); }, 'passwordSaved', 'errNet');
  }
  return <fieldset disabled={busy} className="mt-4 grid gap-4 border-t border-line pt-4">
    <label className="text-sm font-semibold">{t('photoHint')}
      <input type="file" accept="image/jpeg,image/png,image/webp" className={field} onChange={e => {
        const file = e.target.files[0]; e.target.value = '';
        if (file) save(async () => L.updateAvatar(await resizePhoto(file)), 'profileSaved', 'photoError');
      }} />
    </label>
    <form className="grid gap-3" onSubmit={details}>
      <label>{t('fullName')}<input name="name" className={field} required minLength={2} maxLength={100} defaultValue={account.name} autoComplete="name" /></label>
      <label>{t('login')}<input name="nickname" className={field} defaultValue={account.nickname || ''} required={!!account.nickname} minLength={3} maxLength={32} autoCapitalize="none" autoComplete="username" /></label>
      <label>{t('phoneNumber')}<input name="phone" className={field} type="tel" defaultValue={account.phone || ''} placeholder="+998" autoComplete="tel" /></label>
      <button className={btnPrimary}>{t('saveProfile')}</button>
    </form>
    <details><summary className="cursor-pointer font-semibold text-acc">{t('changePassword')}</summary>
      <form className="mt-3 grid gap-3" onSubmit={password}>
        {[['current','currentPassword'],['next','newPassword'],['repeat','password2']].map(([name,key]) =>
          <label key={name}>{t(key)}<input className={field} type="password" name={name} required maxLength={100} autoComplete={name === 'current' ? 'current-password' : 'new-password'} /></label>)}
        <button className={btnPrimary}>{t('changePassword')}</button>
      </form>
    </details>
    <p role="status" aria-live="polite" className="text-sm">{busy ? t('checking') : message}</p>
    <button type="button" className={btn} onClick={close}>{t('closeEditor')}</button>
  </fieldset>;
}
