try {
  const settings = JSON.parse(localStorage.getItem('pm_set') || '{}');
  if (settings.theme === 'light') document.documentElement.dataset.theme = 'light';
} catch (_) {
  // Ignore malformed local preferences and let the app use its default theme.
}
