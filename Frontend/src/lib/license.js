import { APP } from './config.js';
import { S, useProgress } from './store.js';
import { acceptToken, renew, request } from './api.js';

let account;
function applyProfile(user) {
  Object.assign(account, { name: user.name, nickname: user.nickname, phone: user.phone, avatarUrl: user.avatarUrl,
    login: user.nickname || user.phone || user.email });
  if (APP.offlineAccount) S.setJ('backendProfile', account);
}
async function load(session) {
  acceptToken(session.token, session.user.id);
  const [progress, plan] = await Promise.all([request('/me/avtotest'), request('/me/avtotest-plan')]);
  useProgress(session.user.id, progress);
  account = { id: session.user.id, guest: !!session.user.guest, ...plan, lastCheck: Date.now() };
  applyProfile(session.user);
  S.raw.set('backendSession', '1');
  S.raw.del('free');
  return account;
}
async function signIn(action, login, password, name) {
  const identity = action === 'register' ? { nickname: login }
    : login.includes('@') ? { email: login }
    : /^[+\d][\d ()-]+$/.test(login) ? { phone: login } : { nickname: login };
  let session = await request('/auth/' + action, 'POST', { ...identity, password, name });
  if (session.twoFactorRequired) {
    const code = window.prompt('2FA kodini kiriting');
    if (!code) throw { code: 'creds' };
    session = await request('/auth/2fa/login', 'POST', { challengeToken: session.challengeToken, code });
  }
  return load(session);
}
export const L = {
  get: () => account,
  state: () => account ? (L.plan() === 'free' ? 'free' : 'ok') : 'none',
  plan: () => account && (!account.expires || account.expires > Date.now()) ? account.plan : 'free',
  hasAccount: () => !!account,
  startFree: () => L.guest(),
  stopFree: () => S.raw.del('free'),
  guest: async () => load(await request('/auth/guest', 'POST')),
  isGuest: () => !!account?.guest,
  hasVideo: () => L.plan() === 'video',
  daysLeft: () => account?.expires ? Math.max(0, Math.ceil((account.expires - Date.now()) / 86400000)) : 0,
  touch() {},
  due: () => account && Date.now() - account.lastCheck > APP.checkEveryHours * 3600000,
  login: (login, pass) => signIn('login', login, pass),
  register: (login, pass, name) => signIn(account?.guest ? 'guest/upgrade' : 'register', login, pass, name),
  async updateProfile(changes) {
    const { user } = await request('/users/me', 'PUT', changes);
    applyProfile(user);
  },
  async updateAvatar(file) {
    applyProfile(await request('/users/me/avatar', 'PUT', file));
  },
  async changePassword(currentPassword, newPassword) {
    const session = await renew();
    const result = await request('/auth/password', 'PUT', { currentPassword, newPassword });
    acceptToken(result.token, session.user.id);
  },
  async check() {
    try { return await load(await renew()); }
    catch (err) { if (err.status === 401 || err.status === 403) clear(); throw err; }
  },
  async restore() {
    if (!S.raw.get('backendSession')) return;
    try { await L.check(); }
    catch (err) {
      const cached = APP.offlineAccount && S.getJ('backendProfile', null);
      if (err.status || !cached?.id) throw err;
      account = cached;
      acceptToken(null, cached.id);
      useProgress(cached.id, null);
    }
  },
  async logout() { await request('/auth/logout', 'POST'); clear(); }
};
function clear() {
  account = null;
  acceptToken(null);
  useProgress('');
  S.raw.del('backendProfile');
  S.raw.del('backendSession');
}
export default L;
