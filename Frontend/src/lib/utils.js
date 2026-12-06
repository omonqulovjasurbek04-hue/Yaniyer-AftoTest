export const cx = (...a) => a.filter(Boolean).join(' ');

export const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const fmt = (s) => {
  s = Math.max(0, Math.round(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};

export const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export const newer = (a, b) => {
  const p = (v) => String(v || '0').split('.').map(Number);
  const x = p(a);
  const y = p(b);
  for (let i = 0; i < 3; i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  }
  return false;
};

export const errText = (t, c) =>
  ({
    taken: t('errTaken'),
    badLogin: t('errLogin'),
    badPass: t('errPassShort'),
    badName: t('errName'),
    hasAccount: t('errHasAccount'),
    creds: t('errCreds'),
    notfound: t('errCreds'),
    device: t('errDevice'),
    blocked: t('errBlocked'),
    expired: t('errExpired'),
    net: t('errNet'),
    api: t('errApi'),
  }[c] || t('errNet'));
