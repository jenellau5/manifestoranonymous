// Story maker: talk, get a 1080x1920 video with the sound wave, share it. Everything happens on the phone. Nothing is uploaded.
(() => {
const $ = id => document.getElementById(id);
const say = (msg, bad = false) => { $('status').textContent = msg; $('status').classList.toggle('bad', bad); };
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const TYPE = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus'].find(t => window.MediaRecorder?.isTypeSupported(t));
const MAX = 180; // seconds

/* ---------- sound: trim the ends, even out the volume, measure loudness ---------- */
const RATE = 48000, FPS = 30, HOP = RATE / 50, END = .4;
async function prepare(blob) {
  const off = new OfflineAudioContext(1, 1, RATE);
  const buf = await off.decodeAudioData(await blob.arrayBuffer());
  const raw = new Float32Array(buf.length);
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) raw[i] += d[i] / buf.numberOfChannels; }
  const loud = x => { const o = new Float32Array(Math.ceil(x.length / HOP)); for (let i = 0; i < o.length; i++) { let s = 0, n = 0; for (let j = i * HOP; j < Math.min(x.length, (i + 1) * HOP); j++, n++) s += x[j] * x[j]; o[i] = Math.sqrt(s / n); } return o; };
  let env = loud(raw);
  const sorted = [...env].sort((a, b) => a - b), high = sorted[Math.floor(sorted.length * .9)] || 0;
  if (high < .0008) throw new Error('quiet');
  const gate = high * .15;
  let a = env.findIndex(v => v > gate), b = env.findLastIndex(v => v > gate);
  a = Math.max(0, a - 8); b = Math.min(env.length, b + 20);
  const pcm = raw.slice(a * HOP, b * HOP), gain = Math.min(12, .2 / high);
  for (let i = 0; i < pcm.length; i++) { const v = pcm[i] * gain; pcm[i] = Math.abs(v) < .7 ? v : Math.sign(v) * (.7 + .28 * Math.tanh((Math.abs(v) - .7) / .28)); }
  env = loud(pcm);
  return { pcm, env: env.map(v => Math.min(1, v / .26)), length: pcm.length / RATE };
}


/* ---------- drawing ---------- */
const art = new Image(); art.src = 'images/story-lady.jpg?v=1';
const FONT = 'Inter, "Segoe UI", system-ui, sans-serif', X = 540, THROAT = 1282;
const layouts = new Map();
function layout(g, text) {
  if (layouts.has(text)) return layouts.get(text);
  const cut = text.indexOf('|'), white = (cut < 0 ? text : text.slice(0, cut)).trim().split(/\s+/), grey = cut < 0 ? [] : text.slice(cut + 1).trim().split(/\s+/);
  let made;
  for (let size = 84; size >= 44; size -= 4) {
    g.font = `800 ${size}px ${FONT}`; g.letterSpacing = `${-size * .045}px`;
    const lines = [];
    const wrap = (part, max) => {
      const o = []; let line = '';
      for (const w of part) { const next = line ? line + ' ' + w : w; if (line && g.measureText(next).width > max) { o.push(line); line = w; } else line = next; }
      if (line) o.push(line); return o;
    };
    for (const [part, tone] of [[white, 0], [grey, 1]]) {
      // narrow the lines until they're even, so no word sits alone
      let best = wrap(part, 900);
      for (let m = 880; m > 200; m -= 20) { const o = wrap(part, m); if (o.length > best.length || o.some(l => g.measureText(l).width > m)) break; best = o; }
      lines.push(...best.map(l => [l, tone]));
    }
    made = { size, lines };
    if (lines.length * size * 1.05 <= 190 && lines.every(l => g.measureText(l[0]).width <= 900)) break;
  }
  layouts.set(text, made); return made;
}

// level(k) = how loud it is at 1/50 second number k
function drawFrame(g, t, level, text) {
  if (!art.complete || !art.naturalWidth) return;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.shadowBlur = 0; g.textAlign = 'left';
  g.drawImage(art, 0, 0, 1080, 1920);
  // the light at the throat follows the voice
  const now = (level(t * 50 - 2) + level(t * 50 - 1) + level(t * 50) + level(t * 50 + 1) + level(t * 50 + 2)) / 5, r = 150 + now * 330;
  const glow = g.createRadialGradient(X, THROAT, 0, X, THROAT, r);
  glow.addColorStop(0, `rgba(120,255,120,${.08 + now * .65})`); glow.addColorStop(.35, `rgba(57,255,136,${now * .32})`); glow.addColorStop(1, 'rgba(57,255,136,0)');
  g.globalCompositeOperation = 'lighter'; g.fillStyle = glow; g.fillRect(X - r, THROAT - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
  // sound wave
  const shade = g.createLinearGradient(0, 1380, 0, 1920);
  shade.addColorStop(0, 'rgba(2,2,3,0)'); shade.addColorStop(.25, 'rgba(2,2,3,.6)'); shade.addColorStop(1, 'rgba(2,2,3,.9)');
  g.fillStyle = shade; g.fillRect(0, 1380, 1080, 540);
  g.fillStyle = '#39ff88'; g.shadowColor = 'rgba(57,255,136,.65)'; g.shadowBlur = 14;
  for (let i = -26; i <= 26; i++) {
    const k = t * 50 + i * 2.5, v = (level(k - 1) + level(k) + level(k + 1)) / 3, edge = Math.cos(i / 27 * Math.PI / 2), h = 8 + v * 200 * edge;
    g.globalAlpha = .25 + .75 * edge; g.beginPath(); g.roundRect(540 + i * 17 - 4.5, 1530 - h / 2, 9, h, 4.5); g.fill();
  }
  g.globalAlpha = 1; g.shadowBlur = 0;
  g.font = `700 26px ${FONT}`; g.letterSpacing = '4px'; g.textBaseline = 'middle';
  const w = g.measureText('MANIFESTOR ANONYMOUS').width + 74, x = 540 - w / 2;
  g.beginPath(); g.roundRect(x, 250, w, 52, 26); g.fillStyle = 'rgba(57,255,136,.1)'; g.fill(); g.strokeStyle = 'rgba(57,255,136,.45)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#39ff88'; g.beginPath(); g.arc(x + 27, 276, 7, 0, 7); g.fill(); g.fillText('MANIFESTOR ANONYMOUS', x + 50, 278);
  if (text) {
    const l = layout(g, text); g.font = `800 ${l.size}px ${FONT}`; g.letterSpacing = `${-l.size * .045}px`; g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.fillStyle = '#f5f7fb'; g.shadowColor = '#020203'; g.shadowBlur = 24;
    l.lines.forEach(([s], i) => g.fillText(s, 540, 334 + l.size * .8 + i * l.size * 1.05)); g.shadowBlur = 0; g.textAlign = 'left';
  }
}
const idle = k => .2 + .25 * Math.abs(Math.sin(k * .33) * Math.sin(k * .11));
const words = () => $('words').value.trim().replaceAll('|', ' ');
const show = (t = 0, level = idle) => drawFrame($('preview').getContext('2d'), t, level, words());

/* ---------- MP4 file ---------- */
const u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], u16 = n => [n >> 8 & 255, n & 255], str = s => [...s].map(c => c.charCodeAt(0)), zero = n => Array(n).fill(0);
function box(type, ...parts) {
  const size = 8 + parts.reduce((a, p) => a + p.length, 0), o = new Uint8Array(size); o.set(u32(size)); o.set(str(type), 4);
  let at = 8; for (const p of parts) { o.set(p, at); at += p.length; } return o;
}
const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32);
const table = v => { const o = new Uint8Array(v.length * 4), d = new DataView(o.buffer); v.forEach((n, i) => d.setUint32(i * 4, n)); return o; };
function mp4(video, sound) {
  const tracks = [
    { ...video, scale: 15360, step: 512, per: FPS, entry: box('avc1', zero(6), u16(1), zero(16), u16(1080), u16(1920), u32(0x480000), u32(0x480000), zero(4), u16(1), zero(32), u16(24), [255, 255], box('avcC', video.config)) },
    { ...sound, scale: RATE, step: 1024, per: 47 },
  ];
  const c = sound.config, dec = [4, 13 + 2 + c.length, 0x40, 0x15, 0, 0, 0, ...u32(128000), ...u32(128000), 5, c.length, ...c];
  tracks[1].entry = box('mp4a', zero(6), u16(1), zero(8), u16(1), u16(16), zero(4), u32(RATE * 65536 >>> 0), box('esds', zero(4), [3, 3 + dec.length + 3, 0, 1, 0, ...dec, 6, 1, 2]));
  // one second of picture, one second of sound, and so on
  const order = [];
  for (let s = 0; tracks.some(t => s * t.per < t.data.length); s++) tracks.forEach(t => { const part = t.data.slice(s * t.per, (s + 1) * t.per); if (part.length) order.push([t, part]); });
  const build = start => {
    tracks.forEach(t => { t.offsets = []; t.counts = []; }); let at = start;
    for (const [t, part] of order) { t.offsets.push(at); t.counts.push(part.length); for (const d of part) at += d.length; }
    const secs = Math.max(...tracks.map(t => t.data.length * t.step / t.scale)), ms = Math.round(secs * 1000);
    return box('moov', box('mvhd', zero(12), u32(1000), u32(ms), u32(0x10000), u16(0x100), zero(10), MATRIX, zero(24), u32(3)), ...tracks.map((t, n) => {
      const dur = t.data.length * t.step, stsc = []; t.counts.forEach((k, i) => { if (k !== t.counts[i - 1]) stsc.push(i + 1, k, 1); });
      return box('trak',
        box('tkhd', [0, 0, 0, 3], zero(8), u32(n + 1), zero(4), u32(Math.round(dur / t.scale * 1000)), zero(8), zero(4), u16(n ? 0x100 : 0), zero(2), MATRIX, u32(n ? 0 : 1080 * 65536), u32(n ? 0 : 1920 * 65536)),
        box('mdia', box('mdhd', zero(12), u32(t.scale), u32(dur), u16(0x55c4), zero(2)),
          box('hdlr', zero(8), str(n ? 'soun' : 'vide'), zero(12), str(n ? 'Sound' : 'Video'), [0]),
          box('minf', n ? box('smhd', zero(8)) : box('vmhd', [0, 0, 0, 1], zero(8)), box('dinf', box('dref', zero(4), u32(1), box('url ', [0, 0, 0, 1]))),
            box('stbl', box('stsd', zero(4), u32(1), t.entry), box('stts', zero(4), u32(1), u32(t.data.length), u32(t.step)),
              ...(t.keys ? [box('stss', zero(4), u32(t.keys.length), table(t.keys))] : []),
              box('stsc', zero(4), u32(stsc.length / 3), table(stsc)), box('stsz', zero(8), u32(t.data.length), table(t.data.map(d => d.length))), box('stco', zero(4), u32(t.offsets.length), table(t.offsets))))));
    }));
  };
  const head = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41')), size = head.length + build(0).length + 8;
  const total = order.reduce((a, [, p]) => a + p.reduce((x, d) => x + d.length, 0), 0);
  return new Blob([head, build(size), new Uint8Array([...u32(total + 8), ...str('mdat')]), ...order.flatMap(o => o[1])], { type: 'video/mp4' });
}


/* ---------- make the video ---------- */
// A.config says AAC-LC, 48000 Hz, one channel. It's written by hand because Safari hands back the wrong bytes, which makes a silent video (webkit.org/b/302253).
async function encode(words, sound, progress) {
  let failed = null; const error = e => { failed ??= e; };
  const V = { data: [], keys: [], config: null }, A = { data: [], config: new Uint8Array([0x11, 0x88]) }; let last = -1;
  const bytes = c => { const b = new Uint8Array(c.byteLength); c.copyTo(b); return b; };
  const ve = new VideoEncoder({ error, output: (c, m) => {
    if (m?.decoderConfig?.description && !V.config) V.config = new Uint8Array(m.decoderConfig.description.slice?.(0) ?? m.decoderConfig.description);
    if (c.timestamp <= last) error(new Error('frames out of order')); last = c.timestamp;
    V.data.push(bytes(c)); if (c.type === 'key') V.keys.push(V.data.length);
  } });
  const ae = new AudioEncoder({ error, output: (c, m) => {
    A.data.push(bytes(c));
  } });
  try {
    ve.configure({ codec: 'avc1.640028', width: 1080, height: 1920, bitrate: 5e6, framerate: FPS, avc: { format: 'avc' } });
    ae.configure({ codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 1, bitrate: 128000 });
    const frames = Math.ceil((sound.length + END) * FPS), full = new Float32Array(Math.round(frames / FPS * RATE)); full.set(sound.pcm.subarray(0, full.length));
    for (let i = 0; i < full.length; i += RATE) {
      const d = full.subarray(i, i + RATE), a = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: d.length, numberOfChannels: 1, timestamp: Math.round(i / RATE * 1e6), data: d.slice() });
      ae.encode(a); a.close();
    }
    const canvas = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }), g = canvas.getContext('2d', { alpha: false });
    for (let n = 0; n < frames; n++) {
      if (failed) throw failed;
      drawFrame(g, n / FPS, k => sound.env[Math.round(k)] ?? 0, words);
      const f = new VideoFrame(canvas, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      ve.encode(f, { keyFrame: n % 60 === 0 }); f.close();
      while (ve.encodeQueueSize > 8 && !failed) await new Promise(ok => { ve.addEventListener('dequeue', ok, { once: true }); setTimeout(ok, 1000); });
      if (n % 15 === 0) { progress(n / frames); await new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); }); }
    }
    await Promise.all([ve.flush(), ae.flush()]);
    if (failed) throw failed;
    if (V.data.length !== frames || !V.config || !A.data.length) throw new Error('incomplete video');
    return mp4(V, A);
  } finally { for (const e of [ve, ae]) if (e.state !== 'closed') e.close(); }
}

// For phones that can't do it the fast way: plays the recording silently and films it, so it takes as long as the recording.
async function film(words, sound, progress) {
  const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t));
  if (!type) throw new Error('old phone');
  const canvas = $('preview'), g = canvas.getContext('2d'), level = k => sound.env[Math.round(k)] ?? 0;
  drawFrame(g, 0, level, words);
  const buf = ctx.createBuffer(1, sound.pcm.length, RATE); buf.copyToChannel(sound.pcm, 0);
  const src = ctx.createBufferSource(), out = ctx.createMediaStreamDestination(); src.buffer = buf; src.connect(out);
  const r = new MediaRecorder(new MediaStream([...canvas.captureStream(FPS).getVideoTracks(), ...out.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: 5e6, audioBitsPerSecond: 128000 }), parts = [];
  r.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  await ctx.resume();
  // let the picture start flowing first, or the video can come out as sound only
  for (let i = 0; i < 20; i++) { drawFrame(g, i / FPS - 1, level, words); await new Promise(ok => setTimeout(ok, 33)); }
  return new Promise((ok, no) => {
    let on = true; const from = ctx.currentTime;
    const stop = () => { if (on) { on = false; document.removeEventListener('visibilitychange', away); src.stop(); if (r.state !== 'inactive') r.stop(); } };
    const away = () => { if (document.hidden) { r.onstop = null; stop(); no(new Error('left')); } };
    document.addEventListener('visibilitychange', away);
    r.onerror = e => { stop(); no(e.error); }; r.onstop = () => ok(new Blob(parts, { type: 'video/mp4' }));
    r.start(1000); src.start();
    const go = () => { if (!on) return; const t = ctx.currentTime - from; if (t > sound.length + END) return stop(); drawFrame(g, t, level, words); progress(t / sound.length); requestAnimationFrame(go); };
    go();
  });
}
// both answer true, false, or null when this browser can't tell
async function hasPicture(blob) {
  const v = document.createElement('video'), u = URL.createObjectURL(blob); v.muted = v.playsInline = true; v.preload = 'metadata';
  try { return await new Promise(ok => { v.onloadedmetadata = () => ok(v.videoWidth > 0); v.onerror = () => ok(false); setTimeout(() => ok(null), 6000); v.src = u; v.load(); }); } finally { v.removeAttribute('src'); URL.revokeObjectURL(u); }
}
async function hasSound(blob) {
  try {
    const d = (await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer())).getChannelData(0); let top = 0;
    for (let i = 0; i < d.length; i += 7) top = Math.max(top, Math.abs(d[i]));
    return top > .02;
  } catch { return null; }
}
const fast = async () => {
  try {
    return !!window.VideoEncoder && !!window.AudioEncoder && (await VideoEncoder.isConfigSupported({ codec: 'avc1.640028', width: 1080, height: 1920, bitrate: 5e6, framerate: FPS, avc: { format: 'avc' } })).supported
      && (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 1, bitrate: 128000 })).supported;
  } catch { return false; }
};

/* ---------- the last recording is kept on this phone in case the page closes ---------- */
const db = new Promise((ok, no) => { const r = indexedDB.open('ma-story', 1); r.onupgradeneeded = () => r.result.createObjectStore('takes'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
db.catch(() => {});
const store = async (mode, fn) => { const tx = (await db).transaction('takes', mode), q = fn(tx.objectStore('takes')); return new Promise((ok, no) => { tx.oncomplete = () => ok(q.result); tx.onerror = tx.onabort = () => no(tx.error); }); };
const keep = blob => store('readwrite', s => s.put(blob, 'last')).catch(() => {});

/* ---------- screens: ready, talking, review, making, done ---------- */
let state = 'ready', audio = null, video = null, url = '', ctx = null, rec = null, wake = null, heard = '';
// iPhones keep the sound off or very quiet after recording unless the page says it's playing now
const mode = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* not needed here */ } };
// call this straight from a tap, or iPhones keep the sound switched off
const wakeSound = () => { ctx?.close().catch(() => {}); mode('playback'); ctx = new AudioContext(); ctx.resume(); };
function go(next) {
  state = next; document.body.dataset.state = next;
  for (const b of document.querySelectorAll('[data-on]')) b.hidden = !b.dataset.on.split(' ').includes(next);
  if (next === 'review') { if (heard) URL.revokeObjectURL(heard); $('listen').src = heard = URL.createObjectURL(audio); } else $('listen').pause();
  const script = $('script').value.trim();
  document.body.toggleAttribute('data-script', !!script);
  $('read').hidden = !(next === 'talking' && script);
  if (next === 'talking') { $('read').textContent = script; $('read').scrollTop = 0; scrollTo(0, 0); }
  $('words').disabled = next === 'talking' || next === 'making';
}
async function record() {
  if (!TYPE) return say("This browser can't record. Open this page in Safari or Chrome.", true);
  let stream; $('listen').pause(); ctx?.close().catch(() => {}); mode('play-and-record'); ctx = new AudioContext(); ctx.resume();
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, autoGainControl: true, echoCancellation: false } }); }
  catch { return say("The microphone is blocked. Allow it for this page, then try again. If you opened this inside Instagram, open it in Safari or Chrome.", true); }
  clear(); audio = null; const chunks = [], env = [], start = performance.now(); let saved = 0;
  const secs = () => (performance.now() - start) / 1000, blob = () => new Blob(chunks, { type: TYPE.split(';')[0] });
  rec = new MediaRecorder(stream, { mimeType: TYPE, audioBitsPerSecond: 128000 });
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); if (rec.state === 'recording' && secs() - saved > 8) { saved = secs(); keep(blob()); } };
  rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); mic.disconnect(); wake?.release(); wake = null; audio = blob(); mode('playback'); if (!audio.size) { audio = null; go('ready'); show(); return say('Nothing was recorded. Try again.', true); } keep(audio); go('review'); show(); say('Listen to it first. Nothing is made yet.'); };
  stream.getTracks()[0].onended = () => { if (rec.state !== 'inactive') rec.stop(); };
  const mic = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(), data = new Uint8Array(an.fftSize = 1024); mic.connect(an);
  rec.start(1000); go('talking'); say('');
  const live = () => {
    if (rec.state !== 'recording') return;
    an.getByteTimeDomainData(data); const s = secs(), k = Math.floor(s * 50), v = Math.min(1, Math.sqrt(data.reduce((a, b) => a + (b - 128) ** 2, 0) / data.length) / 128 / .16);
    for (let i = env.length; i <= k; i++) env[i] = v;
    show(s - .6, n => env[Math.round(n)] ?? 0);
    $('timer').textContent = clock(s); $('timer').classList.toggle('over', s > 60);
    $('hint').textContent = s > 60 ? 'Past a minute. Instagram may split it into parts.' : 'Just talk.';
    if (s > MAX) return rec.stop(); requestAnimationFrame(live);
  };
  live(); wake = await navigator.wakeLock?.request('screen').catch(() => null);
}
async function make() {
  go('making'); say('Getting your recording ready.');
  try {
    await art.decode(); await Promise.race([document.fonts.load('800 60px Inter'), new Promise(ok => setTimeout(ok, 3000))]).catch(() => {}); layouts.clear();
    const sound = await prepare(audio), took = async v => { if (await hasSound(v) === false) throw new Error('silent'); return v; }, quick = await fast(), pct = f => say(`Making your story: ${Math.min(99, Math.round(f * 100))}%. Keep this page open.`);
    try { if (!quick) throw 0; video = await took(await encode(words(), sound, pct)); if (await hasSound(video) === null) throw new Error('unreadable sound'); } catch (e) { if (e) console.error(e); wake = await navigator.wakeLock?.request('screen').catch(() => null); video = await film(words(), sound, pct); if (await hasPicture(video) === false) video = await film(words(), sound, pct); await took(video); wake?.release(); wake = null; }
    clear(true); url = URL.createObjectURL(video); $('video').src = url;
    await new Promise((ok, no) => { $('video').onloadedmetadata = ok; $('video').onerror = () => no(new Error('bad video')); setTimeout(ok, 8000); $('video').load(); });
    if ($('video').readyState && !$('video').videoWidth) throw new Error('no picture');
    $('video').hidden = false; $('preview').hidden = true;
    go('done'); $('share').hidden = !navigator.canShare?.({ files: [asFile()] }); $('save').className = $('share').hidden ? 'main' : '';
    say('Your story is ready.');
  } catch (e) {
    console.error(e);
    go('review'); show();
    say(e.message === 'quiet' ? "I couldn't hear anything in this one. Record it again and hold your phone closer." : e.message === 'silent' ? "The sound didn't make it into the video, so I didn't keep it. Your recording is safe. Press Make the story to try again." : e.message === 'old phone' ? "This phone's browser can't make videos. Update your phone and try again. Your recording is safe." : "The video didn't finish. Your recording is safe, so press the button to try again.", true);
  }
}
const asFile = () => new File([video], 'manifestor-story.mp4', { type: 'video/mp4' });
function clear(keepVideo) { if (url) URL.revokeObjectURL(url); url = ''; if (!keepVideo) video = null; $('video').hidden = true; $('video').removeAttribute('src'); $('preview').hidden = false; }
$('record').onclick = $('redo').onclick = record; $('finish').onclick = () => rec.stop();
$('make').onclick = () => { wakeSound(); make(); };
$('back').onclick = () => { clear(); go('review'); show(); say('Your recording is still here.'); };
$('share').onclick = async () => { try { await navigator.share({ files: [asFile()] }); } catch (e) { if (e.name !== 'AbortError') say("Sharing didn't open. Press Save, then add it to your story from your photos.", true); } };
$('save').onclick = () => { const a = Object.assign(document.createElement('a'), { href: url, download: 'manifestor-story.mp4' }); document.body.append(a); a.click(); a.remove(); say('Saved.'); };
// The script stays on this phone until you clear it.
try { $('script').value = localStorage.getItem('ma-story-script') || ''; } catch { /* starts empty */ }
$('script').oninput = () => { try { localStorage.setItem('ma-story-script', $('script').value); } catch { /* not kept */ } };
$('words').oninput = () => { if (state === 'ready' || state === 'review') show(); };
addEventListener('beforeunload', e => { if (state === 'talking' || state === 'making') e.preventDefault(); });
go('ready');
art.decode().then(() => document.fonts.load('800 60px Inter').catch(() => {})).then(() => { layouts.clear(); if (state === 'ready' || state === 'review') show(); });
store('readonly', s => s.get('last')).then(b => { if (b && state === 'ready' && !audio) { audio = b; go('review'); show(); say('Your last recording is still here.'); } }).catch(() => {});
})();
