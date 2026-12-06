// UX deterrent only: users control their browser, so this is not an access-control boundary.
// Keep normal keyboard navigation and assistive technology working.
window.addEventListener('keydown', (event) => {
  const key = String(event.key || '').toLowerCase();
  const devtoolsShortcut = event.key === 'F12'
    || (event.ctrlKey && event.shiftKey && ['i', 'j', 'c'].includes(key))
    || (event.metaKey && event.altKey && ['i', 'j', 'c'].includes(key));
  if (devtoolsShortcut) event.preventDefault();
});
