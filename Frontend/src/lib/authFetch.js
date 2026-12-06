/** Attach API credentials only to the configured API origin and path. */
export function fetchForApi(url, apiBase, bearer, init = {}, pageOrigin = window.location.origin) {
  const api = new URL(apiBase, pageOrigin);
  const target = new URL(url, pageOrigin);
  const apiPath = api.pathname.replace(/\/$/, '');
  const trusted = target.origin === api.origin && (target.pathname === apiPath || target.pathname.startsWith(`${apiPath}/`));
  const headers = new Headers(init.headers || {});

  if (trusted) {
    headers.set('X-Requested-With', 'XMLHttpRequest');
    if (bearer) headers.set('Authorization', `Bearer ${bearer}`);
    return fetch(target.toString(), { ...init, headers, credentials: 'include', redirect: 'error' });
  }

  headers.delete('Authorization');
  headers.delete('Cookie');
  headers.delete('X-Requested-With');
  return fetch(target.toString(), { ...init, headers, credentials: 'omit', redirect: 'error' });
}
