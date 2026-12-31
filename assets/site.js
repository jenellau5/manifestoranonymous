// Waitlist forms, what's open right now, the Manifestor Case Files page and the "take me off" page.
(() => {
  const api = async (path, body) => {
    const res = await fetch(window.MA_API + '/api/public/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || '');
    return data;
  };
  const FAIL = "That didn't go through. Try again in a minute.";
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  // ---------- waitlists ----------
  document.querySelectorAll('[data-waitlist]').forEach((box, i) => {
    const id = 'wl-' + i, email = el('input', { id, type: 'email', name: 'email', autocomplete: 'email', required: true, maxLength: 254 });
    const trap = el('input', { type: 'text', name: 'website', tabIndex: -1, autocomplete: 'off' }), hidden = el('div', { className: 'form-trap' }, trap);
    hidden.setAttribute('aria-hidden', 'true');
    const button = el('button', { className: 'btn ' + (box.dataset.quiet !== undefined ? 'btn-secondary' : 'btn-primary') }, box.dataset.button || 'Join the waitlist'), status = el('p', { className: 'form-status' });
    status.setAttribute('role', 'status');
    const form = el('form', { className: 'signup' }, el('label', { htmlFor: id }, 'Your email'), el('div', { className: 'signup-row' }, email, button), hidden,
      el('p', { className: 'price-fine' }, "This adds you to the Manifestor Anonymous email list. I'll email you about this and anything else I'm up to. Unsubscribe any time."), status);
    form.addEventListener('submit', async e => {
      e.preventDefault(); button.disabled = true; status.textContent = 'Adding you…'; status.className = 'form-status';
      try { await api('waitlist', { email: email.value, topic: box.dataset.waitlist, website: trap.value }); form.replaceChildren(status); status.textContent = box.dataset.done || "You're on the list. I'll email you when it opens."; status.className = 'form-status is-done'; }
      catch (err) { button.disabled = false; status.textContent = err.message || FAIL; status.className = 'form-status is-bad'; }
    });
    box.replaceChildren(form);
  });

  // ---------- what's open ----------
  // data-exp + data-when="status status" shows a block only in those states. The page is written for "Inform the Universe is open", so it still makes sense if this can't load.
  const LABEL = { coming_soon: 'Coming soon', waitlist_open: 'Waitlist open', early_access: 'Early access', registration_open: 'Open now', registration_closed: 'Registration closed', archived: 'Archived' };
  const day = v => new Date(v).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  if (document.querySelector('[data-exp],[data-voice]')) api('status').then(s => {
    document.querySelectorAll('[data-exp]').forEach(n => {
      const x = s.experiments[n.dataset.exp]; if (!x) return;
      if (n.dataset.when) n.hidden = !n.dataset.when.split(' ').includes(x.status);
      if ('label' in n.dataset) n.textContent = LABEL[x.status];
      if (n.dataset.date && x[n.dataset.date]) n.textContent = day(x[n.dataset.date]);
      if ('buy' in n.dataset && x.buyUrl) n.href = x.buyUrl;
    });
    document.querySelectorAll('[data-voice]').forEach(n => { n.hidden = (n.dataset.voice === 'open') !== s.voiceNotes.available; });
  }).catch(() => {});

  // ---------- Manifestor Case Files ----------
  const files = document.getElementById('files-form');
  if (files) {
    const cards = [...files.querySelectorAll('.file-card')], panel = c => document.getElementById(c.getAttribute('aria-controls'));
    const answered = p => [...p.querySelectorAll('select, textarea, input')].some(i => i.type === 'checkbox' ? i.checked : i.value.trim());
    const label = c => { c.querySelector('em').textContent = c.getAttribute('aria-expanded') === 'true' ? 'Open now' : answered(panel(c)) ? 'Answered' : 'Open file'; };
    for (const card of cards) card.addEventListener('click', () => {
      for (const c of cards) { c.setAttribute('aria-expanded', c === card); panel(c).hidden = c !== card; label(c); }
      const title = panel(card).querySelector('h2'); title.focus({ preventScroll: true }); title.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    files.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(files), status = document.getElementById('files-status'), button = files.querySelector('.btn-primary'), out = {};
      for (const [k, v] of f) {
        const [group, id] = k.split('.');
        if (!id || !v) continue;
        const to = out[group] ||= {};
        if (files.querySelector(`[data-any="${k}"]`)) (to[id] ||= []).push(v); else to[id] = v;
      }
      const { chart = {}, ...answers } = out;
      button.disabled = true; status.textContent = 'Sending…'; status.className = 'form-status';
      try {
        await api('files', { chart, files: answers, consent: f.has('consent'), adult: f.has('adult'), website: f.get('website') });
        files.hidden = true;
        const done = document.getElementById('files-done'); done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center' });
      } catch (err) { button.disabled = false; status.textContent = err.message || FAIL; status.className = 'form-status is-bad'; }
    });
  }

  // ---------- unsubscribe ----------
  const leave = document.getElementById('leave-button');
  if (leave) leave.addEventListener('click', async () => {
    const status = document.getElementById('leave-status');
    try { await api('leave', { code: new URLSearchParams(location.search).get('c') || '' }); leave.hidden = true; status.textContent = "Done. You're unsubscribed."; status.className = 'form-status is-done'; }
    catch (err) { status.textContent = err.message || FAIL; status.className = 'form-status is-bad'; }
  });
})();
