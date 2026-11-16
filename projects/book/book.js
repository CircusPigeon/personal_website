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
  const fabLabel = $('span', fab);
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
    fab.classList.toggle('marked', on);
    fabLabel.textContent = on ? 'Note on passage' : 'Note';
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

  function toast(text) {
    toastEl.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" '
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

  function closeSheet() {
    if (ctx && ctx.el) ctx.el.classList.remove('noted');
    sheet.hidden = true;
    fab.hidden = false;
    ctx = null;
  }

  $('.sheet-close', sheet).addEventListener('click', closeSheet);
  $('.unquote', sheet).addEventListener('click', () => { ctx.quote = ''; describe(); ta.focus(); });
  ta.addEventListener('input', () => store.set('book-note-draft', ta.value));
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) sheet.requestSubmit();
  });

  sheet.addEventListener('submit', async (e) => {
    e.preventDefault();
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

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!sheet.hidden) closeSheet();
    else if (!toc.hidden) showToc(false);
  });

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
