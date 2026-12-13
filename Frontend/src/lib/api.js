import { APP } from './config.js';
import { fetchForApi } from './authFetch.js';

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
export const currentAccountId = () => accountId;
export function clearToken() { token = undefined; accountId = undefined; renewing = null; }
export async function fetchWithAuth(url, init = {}) {
  const response = await fetchForApi(url, APP.api, token, init);
  if (response.status !== 401 || init.signal?.aborted) return response;
  const api = new URL(APP.api, window.location.origin);
  const target = new URL(url, window.location.origin);
  const apiPath = api.pathname.replace(/\/$/, '');
  if (target.origin !== api.origin || (target.pathname !== apiPath && !target.pathname.startsWith(`${apiPath}/`))) return response;
  try {
    await renew();
  } catch {
    return response;
  }
  return fetchForApi(url, APP.api, token, init);
}
export function renew() {
  if (!renewing) renewing = request('/auth/refresh', 'POST').then(session => {
    if (accountId && accountId !== session.user.id) throw Object.assign(new Error("Session changed"), { status: 401 });
    token = session.token;
    return session;
  }).finally(() => { renewing = null; });
  return renewing;
}
