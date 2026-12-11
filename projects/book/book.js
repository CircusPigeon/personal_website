// The book page (/book): contents, reading position, and the note form.
// Notes go to the site-visits Worker (Website/Site_Visits, POST /note) and are
// read back with C:\Users\ethan\.cloudflare\book_notes.py.
(() => {
  const $ = (sel, el = document) => el.querySelector(sel);
  const book = $('.book');
  const chapters = [...document.querySelectorAll('.chapter')];
  const bar = $('.bar');
  const progress = $('.progress');
  const tocBtn = $('#toc-btn');
  const tocLabel = $('span', tocBtn);
  const toc = $('#toc');
  const fab = $('#note-btn');
  const chip = $('#sel-chip');
  const sheet = $('#note-sheet');
  const ta = $('textarea', sheet);
  const quoteBox = $('.quote', sheet);
  const quoteText = $('span', quoteBox);
  const whereTitle = $('.sheet-where b', sheet);
  const whereHint = $('.sheet-where small', sheet);
  const statusLine = $('.sheet-status', sheet);
  const sendBtn = $('.send', sheet);
  const edition = book.dataset.edition || '';
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // localStorage can be missing or throw (private windows); none of this is essential.
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* fine */ } },
    drop(k) { try { localStorage.removeItem(k); } catch { /* fine */ } },
  };

  const prose = (ch) => [...ch.querySelectorAll('p:not(.break)')];
  const snippet = (text, n = 70) => {
    const t = text.replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') : t;
  };

  // ---- contents ----

  const links = chapters.map((ch) => {
    const a = document.createElement('a');
    a.href = '#' + ch.id;
    a.textContent = ch.dataset.title;
    toc.append(a);
    return a;
  });

  function showToc(open) {
    toc.hidden = !open;
    tocBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      bar.classList.remove('away');
      const here = $('.here', toc);
      if (here) here.scrollIntoView({ block: 'nearest' });
    }
  }
  tocBtn.addEventListener('click', () => showToc(toc.hidden));
  toc.addEventListener('click', (e) => { if (e.target.closest('a')) showToc(false); });
  document.addEventListener('click', (e) => {
    if (!toc.hidden && !toc.contains(e.target) && !tocBtn.contains(e.target)) showToc(false);
  });

  // ---- where the reader is ----

  function currentChapter() {
    const line = innerHeight * 0.35;
    let cur = null;
    for (const ch of chapters) {
      if (ch.getBoundingClientRect().top <= line) cur = ch;
      else break;
    }
    return cur;
  }

  // the paragraph under a line near the top of the screen, numbered from 1
  function paragraphAt(ch, y = 110) {
    const ps = prose(ch);
    for (let i = 0; i < ps.length; i++) {
      if (ps[i].getBoundingClientRect().bottom > y) return { index: i + 1, el: ps[i] };
    }
    return ps.length ? { index: ps.length, el: ps[ps.length - 1] } : { index: 0, el: null };
  }

  let lastY = scrollY;
  let shown = null;
  let saveTimer = 0;
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    bar.classList.toggle('lifted', y > 4);
    if (toc.hidden && sheet.hidden) {
      if (y > lastY + 6 && y > 200) bar.classList.add('away');
      else if (y < lastY - 6 || y < 200) bar.classList.remove('away');
    }
    lastY = y;

    const ch = currentChapter();
    document.body.classList.toggle('at-cover', !ch);
    if (ch !== shown) {
      shown = ch;
      tocLabel.textContent = ch ? ch.dataset.title : 'Contents';
      links.forEach((a, i) => a.classList.toggle('here', chapters[i] === ch));
    }
    if (ch) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        const p = paragraphAt(ch);
        store.set('book-pos', { ch: ch.id, title: ch.dataset.title, para: p.index });
      }, 500);
    }
  }
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  addEventListener('resize', onScroll);
  addEventListener('load', onScroll);   // after the browser has jumped to a #chapter link
  onScroll();

  // "Start reading" picks up at the paragraph the reader was last at, and
  // only starts at chapter one the first time.
  const start = $('.start .primary');
  if (start) {
    start.addEventListener('click', (e) => {
      const pos = store.get('book-pos');
      const ch = pos && pos.ch && document.getElementById(pos.ch);
      if (!ch) return;                      // first visit: the link's own #ch1
      e.preventDefault();
      const ps = prose(ch);
      const target = ps[Math.min(Math.max(pos.para, 1), ps.length) - 1] || ch;
      target.scrollIntoView({ block: 'start' });
    });
  }

  // ---- marking a passage ----

  let marked = null;      // the selection, while there is one
  let held = null;        // what was marked when the note button was pressed
  let clearTimer = 0;

  function readSelection() {
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const quote = sel.toString().replace(/\s+/g, ' ').trim();
    if (!quote) return null;
    const range = sel.getRangeAt(0);
    const start = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
    const ch = start && start.closest('.chapter');
    if (!ch || !book.contains(ch)) return null;
    const p = start.closest('p');
    const i = p ? prose(ch).indexOf(p) : -1;
    return { quote: quote.slice(0, 1500), chapter: ch.dataset.title, para: i + 1, el: p, range };
  }

  function placeChip() {
    if (!finePointer || !marked || !sheet.hidden) { chip.hidden = true; return; }
    const rects = marked.range.getClientRects();
    const r = rects[rects.length - 1];
    if (!r) { chip.hidden = true; return; }
    chip.hidden = false;
    const w = chip.offsetWidth;
    const left = Math.min(Math.max(r.right - w / 2, 8), document.documentElement.clientWidth - w - 8);
    chip.style.left = left + scrollX + 'px';
    chip.style.top = r.bottom + scrollY + 8 + 'px';
  }

  function updateFab() {
    const on = !!marked;
    fab.classList.toggle('marked', on);   // colour alone says a passage is marked
  }

  document.addEventListener('selectionchange', () => {
    const s = readSelection();
    clearTimeout(clearTimer);
    if (s) {
      marked = s;
      updateFab();
      if (!finePointer) return;
      chip.hidden = true;   // shown again once the mouse is let go
    } else {
      // A tap on the note button can collapse the selection before its click
      // arrives, so let go of the passage a moment later rather than at once.
      clearTimer = setTimeout(() => { marked = null; updateFab(); chip.hidden = true; }, 350);
    }
  });
  document.addEventListener('mouseup', () => setTimeout(placeChip, 0));
  document.addEventListener('keyup', (e) => { if (e.shiftKey) placeChip(); });
  chip.addEventListener('mousedown', (e) => e.preventDefault()); // keep the selection
  chip.addEventListener('click', () => openSheet(marked));
  fab.addEventListener('pointerdown', () => { held = marked; });
  fab.addEventListener('click', () => { openSheet(held || marked); held = null; });

  // ---- the note form ----

  let ctx = null;

  function describe() {
    whereTitle.textContent = ctx.chapter || 'A general note';
    if (ctx.quote) whereHint.textContent = 'On the passage you marked';
    else if (ctx.near) whereHint.textContent = 'Near \u201c' + ctx.near + '\u2026\u201d';
    else whereHint.textContent = '';
    quoteBox.hidden = !ctx.quote;
    quoteText.textContent = ctx.quote;
  }

  function openSheet(m) {
    showToc(false);
    if (m) {
      ctx = { chapter: m.chapter, para: m.para, quote: m.quote, el: m.el,
              near: m.el ? snippet(m.el.textContent) : '' };
    } else {
      const ch = currentChapter();
      const p = ch ? paragraphAt(ch) : { index: 0, el: null };
      ctx = { chapter: ch ? ch.dataset.title : '', para: p.index, quote: '', el: p.el,
              near: p.el ? snippet(p.el.textContent) : '' };
    }
    describe();
    if (ctx.el) ctx.el.classList.add('noted');
    statusLine.textContent = '';
    if (!ta.value) ta.value = store.get('book-note-draft') || '';
    sheet.hidden = false;
    fab.hidden = true;
    chip.hidden = true;
    bar.classList.remove('away');
    ta.focus({ preventScroll: true });
  }

  const toastEl = document.createElement('div');
  toastEl.className = 'toast';
  toastEl.setAttribute('role', 'status');
  toastEl.hidden = true;
  document.body.append(toastEl);
  let toastTimer = 0;

  function toast(text, plain) {
    toastEl.innerHTML = plain ? '' : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" '
      + 'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    toastEl.append(text);
    toastEl.hidden = false;
    void toastEl.offsetWidth;               // so the fade-in runs from hidden
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      toastTimer = setTimeout(() => { toastEl.hidden = true; }, 250);
    }, 1800);
  }

  let afterSheet = null;    // the player resumes when a note it paused for is done

  function closeSheet() {
    if (rec) stopRecording(false);
    if (ctx && ctx.el) ctx.el.classList.remove('noted');
    sheet.hidden = true;
    fab.hidden = false;
    ctx = null;
    if (afterSheet) { const f = afterSheet; afterSheet = null; f(); }
  }

  $('.sheet-close', sheet).addEventListener('click', closeSheet);
  $('.unquote', sheet).addEventListener('click', () => { ctx.quote = ''; describe(); ta.focus(); });
  ta.addEventListener('input', () => store.set('book-note-draft', ta.value));
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) sheet.requestSubmit();
  });

  sheet.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (rec) { stopRecording(true); return; }       // Send while speaking: write it down first
    if (mic.classList.contains('busy')) return;
    const note = ta.value.trim();
    if (!note) { statusLine.textContent = 'Write a note first.'; ta.focus(); return; }
    sendBtn.disabled = true;
    statusLine.textContent = 'Sending\u2026';
    let res = null;
    try {
      // text/plain keeps this a simple request, so the browser sends no preflight
      res = await fetch(sheet.dataset.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ path: location.pathname, edition, chapter: ctx.chapter,
                               para: ctx.para, quote: ctx.quote, near: ctx.quote ? '' : ctx.near, note }),
      });
      if (!res.ok) throw new Error(String(res.status));
      ta.value = '';
      store.drop('book-note-draft');
      statusLine.textContent = '';
      const sel = getSelection();
      if (sel) sel.removeAllRanges();
      // Close at once. Left open, the sheet rode down the screen behind the
      // phone's keyboard as it closed, so the confirmation is a toast instead.
      ta.blur();
      closeSheet();
      toast('Note saved');
    } catch {
      statusLine.textContent = res && res.status === 429
        ? 'That\u2019s a lot of notes for one hour. Try again later.'
        : 'Couldn\u2019t send it. Your note is kept here; try again.';
    } finally {
      sendBtn.disabled = false;
    }
  });

  // ---- speaking a note ----
  // The mic records the note, the page turns it into the 16 kHz WAV Whisper
  // takes, the notes Worker (/transcribe) turns that into words, and the words
  // land in the box to be checked and sent like a typed note. The same box
  // opens from reading and from the player, so both get it.

  const mic = $('.mic', sheet);
  const micTime = $('.mic-time', mic);
  const MAX_SPEECH = 120;      // seconds, as the Worker allows
  const AC = window.AudioContext || window.webkitAudioContext;
  let rec = null;              // the recording under way

  if (sheet.dataset.transcribe && navigator.mediaDevices && navigator.mediaDevices.getUserMedia
      && window.MediaRecorder && AC && window.OfflineAudioContext) mic.hidden = false;

  mic.addEventListener('click', () => {
    if (mic.classList.contains('busy')) return;
    if (rec) stopRecording(true);
    else startRecording();
  });

  async function startRecording() {
    statusLine.textContent = '';
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
    } catch (err) {
      statusLine.textContent = err && err.name === 'NotAllowedError'
        ? 'The microphone is blocked. Allow it for this site to speak a note.'
        : 'Couldn’t start the microphone.';
      return;
    }
    if (sheet.hidden || rec) { stream.getTracks().forEach((t) => t.stop()); return; }
    const r = rec = { recorder: new MediaRecorder(stream), stream, chunks: [], started: Date.now(), keep: false };
    r.recorder.addEventListener('dataavailable', (e) => { if (e.data.size) r.chunks.push(e.data); });
    r.recorder.addEventListener('stop', () => finishRecording(r));
    r.recorder.start(1000);
    mic.classList.add('recording');
    mic.setAttribute('aria-label', 'Stop and write it down');
    const show = () => {
      const s = Math.floor((Date.now() - r.started) / 1000);
      micTime.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      if (s >= MAX_SPEECH) stopRecording(true);
    };
    show();
    r.timer = setInterval(show, 250);
  }

  function stopRecording(keep) {
    const r = rec;
    if (!r) return;
    rec = null;
    r.keep = keep;
    clearInterval(r.timer);
    mic.classList.remove('recording');
    mic.setAttribute('aria-label', 'Speak your note');
    micTime.textContent = '';
    if (r.recorder.state !== 'inactive') r.recorder.stop();
    else finishRecording(r);
  }

  async function finishRecording(r) {
    r.stream.getTracks().forEach((t) => t.stop());     // the phone's mic light goes off
    if (r.finished) return;
    r.finished = true;
    if (!r.keep || !r.chunks.length) return;
    mic.classList.add('busy');
    statusLine.textContent = 'Writing it down…';
    let res = null;
    try {
      const wav = await toWav(new Blob(r.chunks, { type: r.recorder.mimeType || 'audio/webm' }));
      // the WAV as base64 text: a simple request (no preflight), and the form Whisper takes
      res = await fetch(sheet.dataset.transcribe, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: await base64(wav),
      });
      if (!res.ok) throw new Error(String(res.status));
      const words = String((await res.json()).text || '').trim();
      if (!words) { statusLine.textContent = 'I didn’t catch any words. Try again?'; return; }
      const before = ta.value.replace(/\s+$/, '');
      ta.value = before ? before + ' ' + words : words;
      store.set('book-note-draft', ta.value);
      ta.scrollTop = ta.scrollHeight;
      statusLine.textContent = 'Check it, then send.';
    } catch {
      statusLine.textContent = res && res.status === 429
        ? 'Spoken notes are resting until tomorrow. You can still type one.'
        : 'Couldn’t write that down. Try again, or type it.';
    } finally {
      mic.classList.remove('busy');
    }
  }

  // whatever the browser recorded (webm, mp4...) -> 16 kHz mono 16-bit WAV
  async function toWav(blob) {
    const ac = new AC();
    let decoded;
    try { decoded = await ac.decodeAudioData(await blob.arrayBuffer()); } finally { if (ac.close) ac.close(); }
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * 16000)), 16000);
    const src = off.createBufferSource();
    src.buffer = decoded;
    src.connect(off.destination);
    src.start();
    const pcm = (await off.startRendering()).getChannelData(0);
    const out = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const put = (at, s) => { for (let i = 0; i < s.length; i++) out.setUint8(at + i, s.charCodeAt(i)); };
    put(0, 'RIFF'); out.setUint32(4, 36 + pcm.length * 2, true); put(8, 'WAVE');
    put(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, 16000, true); out.setUint32(28, 32000, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
    put(36, 'data'); out.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) {
      const s = Math.max(-1, Math.min(1, pcm[i]));
      out.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([out.buffer], { type: 'audio/wav' });
  }

  function base64(blob) {
    return new Promise((ok, fail) => {
      const fr = new FileReader();
      fr.onload = () => { const s = String(fr.result); ok(s.slice(s.indexOf(',') + 1)); };
      fr.onerror = () => fail(fr.error);
      fr.readAsDataURL(blob);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!sheet.hidden) closeSheet();
    else if (!toc.hidden) showToc(false);
  });

  // ---- listening ----
  // publish.py puts the audiobook's chapter list in #book-audio: for each
  // chapter its MP3 (under data.base) and the second each paragraph starts at,
  // in the same order as prose(ch). Without it the Listen buttons stay hidden.

  const audioData = (() => {
    try { return JSON.parse($('#book-audio').textContent); } catch { return null; }
  })();
  if (audioData && audioData.chapters && audioData.chapters.length) listening(audioData);

  function listening(data) {
    const player = $('#player');
    const scrub = $('.scrub', player);
    const whereEl = $('.player-where b', player);
    const leftEl = $('.player-where small', player);
    const playBtn = $('.play', player);
    const rateBtn = $('.rate', player);
    const follow = $('#follow-chip');
    const listenBtns = [$('#listen-btn'), $('.start .listen')].filter(Boolean);
    const byN = new Map(data.chapters.map((c) => [c.n, c]));
    const order = data.chapters.map((c) => c.n);
    const RATES = [1, 1.2, 1.4, 0.8];
    const audio = new Audio();
    audio.preload = 'auto';

    let rate = (store.get('book-audio') || {}).rate || 1;
    let cur = null;          // the chapter playing, from data.chapters
    let curEl = null;        // its section on the page
    let paraIdx = -2;
    let speakingEl = null;
    let userScrollAt = 0;    // the reader scrolled away from the voice
    let scrubbing = false;
    let saveAt = 0;

    listenBtns.forEach((b) => { b.hidden = false; });

    const sectionOf = (n) => document.getElementById('ch' + n);
    const nOf = (ch) => Number(ch.id.slice(2));
    const synced = (c, ch) => !!(c && ch && c.paras.length && c.paras.length === prose(ch).length);
    const clock = (s) => {
      s = Math.max(0, Math.round(s));
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
      return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
    };
    const showRate = () => { rateBtn.textContent = String(rate).replace(/^0/, '') + '×'; };
    showRate();

    function play() {
      audio.playbackRate = rate;
      const p = audio.play();
      if (p) p.catch(() => {});
    }

    // Start chapter n at second t. Called from a tap, so play() runs at once:
    // a phone only lets a page start sound in the tap itself. The #t= fragment
    // starts a new file at t without waiting for it to load first.
    function load(n, t, andPlay) {
      const c = byN.get(n);
      if (!c) return false;
      t = Math.max(0, Math.min(t || 0, c.dur - 0.5));
      if (cur === c && audio.readyState >= 1) {
        audio.currentTime = t;
      } else {
        cur = c;
        curEl = sectionOf(n);
        audio.src = (data.base || '') + c.file + '#t=' + t.toFixed(2);
        paraIdx = -2;
      }
      whereEl.textContent = c.title;
      metadata();
      if (andPlay) play();
      tick();
      return true;
    }

    function setSpeaking(el) {
      if (speakingEl) speakingEl.classList.remove('speaking');
      speakingEl = el;
      if (!el) return;
      el.classList.add('speaking');
      // (not only while playing: the first paragraph lights up before the sound starts)
      if (!player.hidden && Date.now() - userScrollAt > 6000) {
        const r = el.getBoundingClientRect();
        const room = innerHeight - (player.offsetHeight + 40);
        if (r.top < 70 || r.bottom > room) {
          scrollTo({ top: scrollY + r.top - Math.max(80, innerHeight * 0.22), behavior: 'smooth' });
        }
      }
    }

    function tick() {
      if (!cur || player.hidden) return;    // a last timeupdate can land after close()
      const t = audio.currentTime || 0;
      if (!scrubbing) {
        scrub.value = String(Math.round((1000 * t) / cur.dur));
        scrub.style.setProperty('--p', (100 * t) / cur.dur + '%');
      }
      leftEl.textContent = clock((cur.dur - t) / rate) + ' left in the chapter';
      let i = -1;
      if (synced(cur, curEl)) {
        while (i + 1 < cur.paras.length && cur.paras[i + 1] <= t + 0.05) i++;
      }
      if (i !== paraIdx) {
        paraIdx = i;
        setSpeaking(i >= 0 ? prose(curEl)[i] : null);
      }
      placeFollow();
      if (Date.now() - saveAt > 4000) {
        saveAt = Date.now();
        store.set('book-audio', { n: cur.n, t: Math.round(t * 10) / 10, rate });
      }
    }

    function placeFollow() {
      const off = speakingEl && !player.hidden && (() => {
        const r = speakingEl.getBoundingClientRect();
        return r.bottom < 0 || r.top > innerHeight - player.offsetHeight;
      })();
      follow.hidden = !off || Date.now() - userScrollAt > 6000 && !audio.paused;
    }

    // Where Listen starts: the paragraph being read, or (from the cover) where
    // the listener stopped last time, or where the reader was, or chapter one.
    function startPoint() {
      const saved = store.get('book-audio');
      const ch = currentChapter();
      if (ch && !byN.has(nOf(ch))) return null;     // not voiced yet
      if (ch && byN.has(nOf(ch))) {
        const c = byN.get(nOf(ch));
        if (!synced(c, ch)) return [c.n, saved && saved.n === c.n ? saved.t : 0];
        const i = paragraphAt(ch).index - 1;
        const from = c.paras[Math.max(i, 0)], to = c.paras[i + 1] ?? c.dur;
        if (saved && saved.n === c.n && saved.t >= from && saved.t < to) return [c.n, saved.t];
        return [c.n, i > 0 ? from : 0];
      }
      if (saved && byN.has(saved.n)) return [saved.n, saved.t];
      const pos = store.get('book-pos');
      const ch2 = pos && pos.ch && document.getElementById(pos.ch);
      if (ch2 && byN.has(nOf(ch2))) {
        const c = byN.get(nOf(ch2));
        return [c.n, synced(c, ch2) ? c.paras[Math.max(pos.para - 1, 0)] : 0];
      }
      return [order[0], 0];
    }

    // how tall the player is, for what stacks above it (the note box, the toast)
    function fitPlayer() {
      document.documentElement.style.setProperty('--player-h', player.offsetHeight + 'px');
    }
    // (re-measured whenever it changes size: its text fills in after it opens, and phones rotate)
    if (window.ResizeObserver) new ResizeObserver(() => { if (!player.hidden) fitPlayer(); }).observe(player);
    else addEventListener('resize', () => { if (!player.hidden) fitPlayer(); });

    function open() {
      const start = startPoint();
      if (!start) { toast('This chapter isn’t read aloud yet', true); return; }
      showToc(false);
      document.body.classList.add('listening');
      player.hidden = false;
      fitPlayer();
      userScrollAt = 0;
      load(start[0], start[1], true);
    }

    function close() {
      audio.pause();
      player.hidden = true;
      follow.hidden = true;
      document.body.classList.remove('listening');
      setSpeaking(null);
      paraIdx = -2;
      if (cur) store.set('book-audio', { n: cur.n, t: audio.currentTime || 0, rate });
    }

    listenBtns.forEach((b) => b.addEventListener('click', () => {
      if (player.hidden) open();
      else if (audio.paused) play();
      else audio.pause();
    }));
    $('.player-close', player).addEventListener('click', close);
    playBtn.addEventListener('click', () => { if (audio.paused) { userScrollAt = 0; play(); } else audio.pause(); });
    player.querySelectorAll('[data-skip]').forEach((b) => b.addEventListener('click', () => {
      if (!cur) return;
      audio.currentTime = Math.max(0, Math.min(cur.dur - 0.5, audio.currentTime + Number(b.dataset.skip)));
      tick();
    }));
    rateBtn.addEventListener('click', () => {
      rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length] || 1;
      audio.playbackRate = rate;
      showRate();
      saveAt = 0;
      tick();
    });
    scrub.addEventListener('input', () => {
      scrubbing = true;
      scrub.style.setProperty('--p', scrub.value / 10 + '%');
      if (cur) leftEl.textContent = clock((cur.dur * (1 - scrub.value / 1000)) / rate) + ' left in the chapter';
    });
    scrub.addEventListener('change', () => {
      scrubbing = false;
      if (cur) { userScrollAt = 0; audio.currentTime = (cur.dur * scrub.value) / 1000; tick(); }
    });

    // A note from the player is about the paragraph being read; the voice
    // waits while it's written, and goes on after.
    $('.player-note', player).addEventListener('click', () => {
      const wasPlaying = !audio.paused;
      audio.pause();
      openSheet({ chapter: curEl ? curEl.dataset.title : '', para: paraIdx + 1, quote: '', el: speakingEl });
      afterSheet = () => { if (wasPlaying && !player.hidden) play(); };
    });

    // While listening, a tap on a paragraph plays from there.
    book.addEventListener('click', (e) => {
      if (player.hidden || e.target.closest('a')) return;
      const p = e.target.closest('.chapter p');
      const sel = getSelection();
      if (!p || p.classList.contains('break') || (sel && !sel.isCollapsed)) return;
      const ch = p.closest('.chapter');
      const c = byN.get(nOf(ch));
      const i = prose(ch).indexOf(p);
      if (!synced(c, ch) || i < 0) return;
      userScrollAt = 0;
      load(c.n, c.paras[i], true);
    });

    follow.addEventListener('click', () => {
      userScrollAt = 0;
      follow.hidden = true;
      if (speakingEl) {
        const r = speakingEl.getBoundingClientRect();
        scrollTo({ top: scrollY + r.top - Math.max(80, innerHeight * 0.22), behavior: 'smooth' });
      }
    });
    // Only the reader's own scrolling counts, not the page following the voice.
    const away = () => { if (!player.hidden) userScrollAt = Date.now(); };
    addEventListener('wheel', away, { passive: true });
    addEventListener('touchmove', away, { passive: true });
    addEventListener('keydown', (e) => {
      if (/^(Arrow|Page|Home|End| )/.test(e.key) && !e.target.closest('textarea, input')) away();
    });
    addEventListener('scroll', () => { if (!player.hidden) placeFollow(); }, { passive: true });

    audio.addEventListener('timeupdate', tick);
    audio.addEventListener('loadedmetadata', () => { audio.playbackRate = rate; });
    audio.addEventListener('play', () => { player.classList.add('playing'); playBtn.setAttribute('aria-label', 'Pause'); });
    audio.addEventListener('pause', () => {
      player.classList.remove('playing');
      playBtn.setAttribute('aria-label', 'Play');
      if (cur) store.set('book-audio', { n: cur.n, t: audio.currentTime || 0, rate });
    });
    audio.addEventListener('waiting', () => player.classList.add('waiting'));
    audio.addEventListener('playing', () => player.classList.remove('waiting'));
    audio.addEventListener('error', () => {
      player.classList.remove('waiting');
      leftEl.textContent = 'Couldn’t load the audio. Try again in a moment.';
    });
    audio.addEventListener('ended', () => {
      const next = order[order.indexOf(cur.n) + 1];
      if (next) load(next, 0, true);
      else if (cur.n < chapters.length) leftEl.textContent = 'That’s all the audio so far';
      else { leftEl.textContent = 'The end'; store.set('book-audio', { n: order[0], t: 0, rate }); }
    });

    // The lock screen, headphones and car controls.
    function metadata() {
      if (!('mediaSession' in navigator) || !cur) return;
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: cur.title,
          artist: 'Ethan Mader',
          album: ($('h1') || {}).textContent || 'Someone in the Sandbox',
          artwork: [{ src: '/projects/book/cover.jpg', sizes: '900x1349', type: 'image/jpeg' }],
        });
      } catch { /* fine */ }
    }
    if ('mediaSession' in navigator) {
      const ms = navigator.mediaSession;
      const on = (a, f) => { try { ms.setActionHandler(a, f); } catch { /* unsupported */ } };
      on('play', () => play());
      on('pause', () => audio.pause());
      on('seekbackward', (d) => { audio.currentTime = Math.max(0, audio.currentTime - (d.seekOffset || 15)); });
      on('seekforward', (d) => { audio.currentTime = Math.min(cur ? cur.dur - 0.5 : 0, audio.currentTime + (d.seekOffset || 15)); });
      on('seekto', (d) => { audio.currentTime = d.seekTime; });
      on('previoustrack', () => {
        const prev = order[order.indexOf(cur.n) - 1];
        if (audio.currentTime > 5 || !prev) audio.currentTime = 0; else load(prev, 0, true);
      });
      on('nexttrack', () => { const next = order[order.indexOf(cur.n) + 1]; if (next) load(next, 0, true); });
    }
  }

  // On a phone the keyboard covers the bottom of the screen without moving
  // fixed elements (iOS), so lift the sheet by however much it takes.
  if (window.visualViewport) {
    const vv = window.visualViewport;
    const lift = () => {
      const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty('--kb', kb + 'px');
    };
    vv.addEventListener('resize', lift);
    vv.addEventListener('scroll', lift);
  }
})();
