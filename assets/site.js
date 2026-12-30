// Waitlist forms, what's open right now, the Inform Your Design form and the "take me off" page.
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
      el('p', { className: 'price-fine' }, "I'll only email you about this. You can take yourself off any time."), status);
    form.addEventListener('submit', async e => {
      e.preventDefault(); button.disabled = true; status.textContent = 'Adding you…'; status.className = 'form-status';
      try { await api('waitlist', { email: email.value, topic: box.dataset.waitlist, website: trap.value }); form.replaceChildren(status); status.textContent = box.dataset.done || "You're on the list. I'll email you when it opens."; status.className = 'form-status is-done'; }
      catch (err) { button.disabled = false; status.textContent = err.message || FAIL; status.className = 'form-status is-bad'; }
    });
    box.replaceChildren(form);
  });

  // ---------- what's open ----------
  // data-exp + data-when="status status" shows a block only in those states. The page is written for "waitlist open", so it still makes sense if this can't load.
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

  // ---------- Inform Your Design ----------
  const design = document.getElementById('design-form');
  if (design) design.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(design), status = document.getElementById('design-status'), button = design.querySelector('button'), answers = {};
    for (const [k, v] of f) if (!['consent', 'adult', 'website'].includes(k) && v) k === 'differs' ? (answers.differs ||= []).push(v) : answers[k] = v;
    button.disabled = true; status.textContent = 'Sending…'; status.className = 'form-status';
    try {
      const r = await api('design', { answers, consent: f.has('consent'), adult: f.has('adult'), website: f.get('website') });
      document.getElementById('design-code').textContent = r.code; design.hidden = true;
      const done = document.getElementById('design-done'); done.hidden = false; done.focus();
    } catch (err) { button.disabled = false; status.textContent = err.message || FAIL; status.className = 'form-status is-bad'; }
  });
  const withdraw = document.getElementById('withdraw-form');
  if (withdraw) withdraw.addEventListener('submit', async e => {
    e.preventDefault(); const status = document.getElementById('withdraw-status');
    try { await api('design/withdraw', { code: new FormData(withdraw).get('code') }); withdraw.reset(); status.textContent = 'Your answers are deleted.'; status.className = 'form-status is-done'; }
    catch (err) { status.textContent = err.message || FAIL; status.className = 'form-status is-bad'; }
  });

  // ---------- take me off a waitlist ----------
  const leave = document.getElementById('leave-button');
  if (leave) leave.addEventListener('click', async () => {
    const status = document.getElementById('leave-status');
    try { await api('leave', { code: new URLSearchParams(location.search).get('c') || '' }); leave.hidden = true; status.textContent = "Done. You're off the list."; status.className = 'form-status is-done'; }
    catch (err) { status.textContent = err.message || FAIL; status.className = 'form-status is-bad'; }
  });
})();
