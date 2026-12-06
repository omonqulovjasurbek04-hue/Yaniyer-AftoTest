import { APP } from './config.js';

let token;
let accountId;
let renewing;
export async function request(path, method = 'GET', body, retry = true) {
  const headers = { 'X-Requested-With': 'XMLHttpRequest' };
  const binary = body instanceof Blob;
  if (body !== undefined) headers['Content-Type'] = binary ? body.type : 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(APP.api + path, {
    method, headers, credentials: 'include', body: binary ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(20000)
  });
  if (response.status === 401 && retry && (!path.startsWith('/auth/') || path === '/auth/me')) {
    const previous = accountId;
    const session = await renew();
    if (previous !== session.user.id) throw new Error("Session changed");
    return request(path, method, body, false);
  }
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.message), { status: response.status, code: response.status === 401 ? 'creds' : response.status === 409 ? 'taken' : 'api' });
  return result.data;
}
export function acceptToken(value, id) { token = value; accountId = id; }
export function clearToken() { token = undefined; accountId = undefined; renewing = null; }
export function fetchWithAuth(url, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (token) headers.set('Authorization', 'Bearer ' + token);
  return fetch(url, { ...init, headers, credentials: 'include' });
}
export function renew() {
  if (!renewing) renewing = request('/auth/refresh', 'POST').then(session => {
    if (accountId && accountId !== session.user.id) throw Object.assign(new Error("Session changed"), { status: 401 });
    token = session.token;
    return session;
  }).finally(() => { renewing = null; });
  return renewing;
}
