// Counts page visits and button clicks in our own database. No cookies, no visitor id.
// Where you came from (like Instagram) is remembered only until the tab closes.
(() => {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  window.MA_API = local ? 'http://localhost:8788' : 'https://play.manifestoranonymous.com';
  const clean = v => String(v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
  let source = '';
  try {
    const fromUrl = clean(new URLSearchParams(location.search).get('utm_source'));
    if (fromUrl) sessionStorage.setItem('ma-source', fromUrl);
    source = sessionStorage.getItem('ma-source') || '';
  } catch { /* storage blocked: still counted, without a source */ }
  const count = (kind, name) => fetch(window.MA_API + '/api/public/count', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, name: clean(name), source }) }).catch(() => {});
  count('view', location.pathname.replace(/\.html$/, '').replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home');
  document.addEventListener('click', e => { const el = e.target.closest?.('[data-track]'); if (el) count('click', el.dataset.track); });
})();
