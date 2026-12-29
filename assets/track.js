// Page views and button clicks through GoatCounter (no cookies).
// Off until MA_SITE_CONFIG.goatcounter has a site code. Trial starts are recorded in the app itself.
(() => {
  const code = window.MA_SITE_CONFIG?.goatcounter;
  const KEY = 'ma-source';
  const clean = v => String(v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
  let source = '';
  try {
    const fromUrl = clean(new URLSearchParams(location.search).get('utm_source'));
    if (fromUrl) sessionStorage.setItem(KEY, fromUrl);
    source = sessionStorage.getItem(KEY) || '';
  } catch { /* storage blocked: clicks are still counted, without a source */ }

  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-track]');
    if (!el || !window.goatcounter?.count) return;
    window.goatcounter.count({ path: el.dataset.track + (source ? '-from-' + source : ''), title: el.dataset.track, event: true });
  });

  if (!code) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  document.head.append(s);
})();
