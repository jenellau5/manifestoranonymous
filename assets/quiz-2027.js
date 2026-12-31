// The 2027 quiz. Runs on this page only: no answers are sent. Finishing counts one click for the name, like any other button.
(() => {
  const box = document.getElementById('quiz'); if (!box) return;
  // Knowledge questions: the first answer is the right one (they get shuffled). They decide Sleeping, Waking or Rising.
  // Fire questions: answers are always match, smoke, ember, wild (also shuffled). They decide the second word.
  const QUESTIONS = [
    { q: 'According to Human Design, what ends in 2027?', a: ['The Cross of Planning, a cycle of about 400 years', 'The Cross of the Sleeping Phoenix', 'Manifestors', 'The world'],
      why: "Human Design says the Cross of Planning started in 1615 and ends in 2027. The Cross of the Sleeping Phoenix is what comes next." },
    { fire: true, q: "It's 11pm and you get an idea. What happens?", a: ["I've already started.", "I'm texting someone what I'm about to do.", "I write it down and go to bed. If it's real, it'll be there tomorrow.", 'Tomorrow is cancelled. This is what I do now.'] },
    { q: 'What is the new cycle supposed to be about?', a: ['The individual', 'The tribe and its deals', 'Everybody becoming a Manifestor', 'Better planning'],
      why: 'The old cycle was about the tribe: bargains, institutions and taking care of each other. The new one is described as individual. Standing on your own and trusting yourself.' },
    { fire: true, q: 'Someone wants you to explain yourself. You:', a: ["Can't. I'm busy doing it.", 'Already told them. That was the explanation.', 'Go quiet. They get nothing.', 'Ask who put them in charge.'] },
    { q: 'What happens to your chart in 2027?', a: ["Nothing. You're still a Manifestor and you still inform.", 'You turn into a new Type', 'Your Authority switches off', 'You need a new chart'],
      why: "Your chart comes from when you were born, so it doesn't change. Your Type, your Strategy and your Authority stay the same." },
    { q: 'The new cycle is described as busy. Everybody doing their own thing, right now. How does that fit Manifestors?', a: ["We start things, but we're not built to stay busy", 'Perfectly. We never get tired', "It doesn't. We wait to be invited", 'We have to turn into Generators'],
      why: "The busy part comes from two gates: Gate 34, Power, and Gate 20, The Now. Together they make a channel that runs on the Sacral, the center that keeps people going all day. Ours isn't defined, so no Manifestor has that whole channel. We start something, then we rest. You don't have to keep up." },
    { fire: true, q: 'What are you most ready to leave behind?', a: ['Waiting for somebody to say go.', 'Watering down what I say so nobody gets upset.', "Living on everybody else's schedule.", 'Every deal I only agreed to so there would be peace.'] },
  ];
  const FIRE = ['match', 'smoke', 'ember', 'wild'];
  const NAMES = {
    match: { name: 'Matchstick', line: 'You start it.', text: "You don't need the whole plan. You need something to strike. The hard part is that you're often three steps in before anybody knows there was a step one.", next: 'Before you light the next one, tell one person it affects.' },
    smoke: { name: 'Smoke Signal', line: 'They know you\'re coming.', text: "You say what you're about to do, and then you do it. The hard part is when telling people slowly turns into waiting for them to be okay with it.", next: "Tell somebody what you're doing, and don't add a question at the end." },
    ember: { name: 'Ember', line: "You look quiet. You're not out.", text: "You burn low until it's time, and people mistake that for nothing happening. The hard part is that they fill in the silence with their own story.", next: "Tell somebody you're resting before they decide you're mad." },
    wild: { name: 'Wildfire', line: "You didn't ask, and you're not going to.", text: "When something's done, it's done. The hard part is that there are usually people standing in what you're about to burn down.", next: "Before you torch it, tell whoever's inside." },
  };
  const LEVELS = [
    { name: 'Sleeping', text: "2027 wasn't really on your radar. That's fine. The Phoenix is asleep too." },
    { name: 'Waking', text: "You've heard about 2027 and some of it stuck." },
    { name: 'Rising', text: 'You know your 2027. You could have written this quiz.' },
  ];
  const TOTAL = QUESTIONS.filter(x => !x.fire).length;
  const URL_ = 'https://www.manifestoranonymous.com/2027';

  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const shuffle = list => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  let at, right, fires;

  const show = (...kids) => {
    box.replaceChildren(...kids);
    const h = box.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true });
    if (box.getBoundingClientRect().top < 0 || box.getBoundingClientRect().top > innerHeight / 2) box.scrollIntoView({ block: 'start', behavior: smooth });
  };

  const result = () => {
    const level = right <= 1 ? 0 : right < TOTAL ? 1 : 2;
    const tally = f => fires.filter(x => x === f).length;
    const fire = tally(fires[1]) > 1 ? fires[1] : fires[0]; // two the same wins, otherwise the first answer
    return { level: LEVELS[level], fire, ...NAMES[fire], full: LEVELS[level].name + ' ' + NAMES[fire].name, id: '2027-' + LEVELS[level].name.toLowerCase() + '-' + fire };
  };

  const finish = () => {
    const r = result(), said = el('p', { className: 'form-status' }); said.setAttribute('role', 'status');
    const share = el('button', { className: 'btn btn-secondary', type: 'button' }, 'Share my name'); share.dataset.track = '2027-share';
    share.addEventListener('click', async () => {
      const text = `My 2027 name is ${r.full}. What's yours?`;
      try {
        if (navigator.share) await navigator.share({ text, url: URL_ });
        else { await navigator.clipboard.writeText(text + ' ' + URL_); said.textContent = 'Copied. Paste it anywhere.'; said.className = 'form-status is-done'; }
      } catch (e) { if (e.name !== 'AbortError') { said.textContent = text + ' ' + URL_; said.className = 'form-status'; } }
    });
    const again = el('button', { className: 'text-link quiz-again', type: 'button' }, 'Take it again'); again.addEventListener('click', start);
    show(
      el('div', { className: 'quiz-result' }, el('p', { className: 'status-tag' }, 'Your 2027 name'), el('h2', {}, r.full), el('p', { className: 'quiz-line' }, r.line), el('p', {}, r.text),
        el('p', { className: 'quiz-score' }, el('strong', {}, `${right} out of ${TOTAL}. `), r.level.text)),
      el('p', { className: 'lead' }, el('strong', {}, 'Try this: '), r.next),
      el('div', { className: 'quiz-actions' }, share, again), said);
    document.getElementById('quiz-after').hidden = false;
    return r;
  };

  const ask = () => {
    const x = QUESTIONS[at], last = at === QUESTIONS.length - 1, list = el('div', { className: 'quiz-answers' }), after = el('div', { className: 'quiz-why' }); after.setAttribute('role', 'status');
    const go = () => { at++; if (at < QUESTIONS.length) ask(); else finish(); };
    shuffle(x.a.map((text, i) => ({ text, i }))).forEach(({ text, i }) => {
      const b = el('button', { type: 'button', className: 'quiz-answer' }, text);
      b.addEventListener('click', () => {
        if (x.fire) { fires.push(FIRE[i]); if (last) b.dataset.track = result().id; return go(); }
        const ok = i === 0; if (ok) right++;
        for (const o of list.children) { o.disabled = true; if (o.textContent === x.a[0]) o.classList.add('is-right'); }
        if (!ok) b.classList.add('is-picked');
        const next = el('button', { type: 'button', className: 'btn btn-primary' }, 'Next'); next.addEventListener('click', go);
        after.append(el('p', {}, el('strong', {}, ok ? 'Yep. ' : 'Nope. '), x.why)); after.after(next); next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest', behavior: smooth });
      });
      list.append(b);
    });
    show(el('p', { className: 'status-tag' }, `${at + 1} of ${QUESTIONS.length}`), el('h2', {}, x.q), list, after);
  };

  const start = () => { at = right = 0; fires = []; document.getElementById('quiz-after').hidden = true; ask(); };
  document.getElementById('quiz-start').addEventListener('click', start);
})();
