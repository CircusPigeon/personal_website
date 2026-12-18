// ethan-mader.com/chess: draws the report from window.__CHESS_DATA (data.js), written by
// scripts/report_data.py and scripts/publish.py in the Chess folder.
// Every chart is a "drawing": dash.draw(name, fn) runs fn on each element with data-draw="name",
// once the page is ready and again whenever the page's width changes.
window.dash = (() => {
  const draws = [];
  const data = (id) => {
    const rows = (window.__CHESS_DATA || {})[id];
    return rows ? {status: 'ok', data: rows} : {status: 'missing', data: []};
  };
  const run = () => draws.forEach(([name, fn]) => document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
    try { fn(el); } catch (e) { console.error('drawing ' + name, e); }
  }));
  let lastW = 0, timer = null;
  const onResize = () => {
    const w = document.documentElement.clientWidth;
    if (w === lastW) return;
    lastW = w;
    clearTimeout(timer);
    timer = setTimeout(run, 120);
  };
  const start = () => { lastW = document.documentElement.clientWidth; run(); window.addEventListener('resize', onResize); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start);
  return {colors: ['var(--c0)', 'var(--c1)'], data, draw: (name, fn) => draws.push([name, fn]), redraw: run};
})();

window.CR = (() => {
  const loc = d3.formatLocale({decimal: '.', thousands: ',', grouping: [3], currency: ['$', ''], minus: '-'});
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const F = {
    int: loc.format(','),
    f1: loc.format('.1f'),
    pct0: (v) => loc.format('.0f')(v) + '%',
    pct1: (v) => loc.format('.1f')(v) + '%',
    signed1: (v) => (v > 0 ? '+' : '') + loc.format('.1f')(v),
    signed0: (v) => (v > 0 ? '+' : '') + loc.format(',.0f')(v),
    s1: (v) => loc.format('.1f')(v) + 's',
    date: (v) => { const p = String(v).split('-'); return p.length === 3 ? `${MONTHS[+p[1] - 1]} ${+p[2]}, ${p[0]}` : String(v); },
    raw: (v) => String(v),
  };
  const fmt = (name) => F[name] || F.raw;
  const colors = () => dash.colors;
  const MUTED = 'var(--muted-mark)';
  function findRow(rows, where) {
    const c = (where || '').split('&').filter(Boolean).map((p) => p.split('=').map((s) => decodeURIComponent(s)));
    return rows.find((r) => c.every(([k, v]) => String(r[k]) === v));
  }
  function rowsOr(el, id) {
    const d = dash.data(id);
    if (d.status === 'ok') return d.data;
    el.replaceChildren();
    const p = document.createElement('p'); p.className = 'cr-fail'; p.textContent = 'This part did not load.'; el.append(p);
    return null;
  }
  function tip(el) {
    let t = el.querySelector(':scope > .cr-tip');
    if (!t) { t = document.createElement('div'); t.className = 'cr-tip'; t.hidden = true; el.append(t); }
    return {
      show(ev, lines) {
        t.replaceChildren();
        lines.forEach(([txt, cls]) => { const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = txt; t.append(d); });
        t.hidden = false;
        const box = el.getBoundingClientRect();
        let x = ev.clientX - box.left + 12, y = ev.clientY - box.top + 12;
        const w = t.offsetWidth, h = t.offsetHeight;
        if (x + w > box.width) x = Math.max(0, ev.clientX - box.left - w - 12);
        if (y + h > box.height + 40) y = Math.max(0, ev.clientY - box.top - h - 12);
        t.style.left = x + 'px'; t.style.top = y + 'px';
      },
      hide() { t.hidden = true; },
    };
  }
  function svgIn(el, height, label) {
    el.querySelectorAll(':scope > svg, :scope > .cr-fail').forEach((s) => s.remove());
    const w = Math.max(200, el.clientWidth);
    const svg = d3.select(el).insert('svg', ':first-child').attr('width', w).attr('height', height)
      .attr('viewBox', `0 0 ${w} ${height}`).attr('role', 'img').attr('aria-label', label);
    return {svg, w};
  }
  function textWidth(svg, texts, cls) {
    const g = svg.append('g').attr('class', cls || 'cr-axis');
    let m = 0;
    texts.forEach((t) => { m = Math.max(m, g.append('text').text(t).node().getComputedTextLength()); });
    g.remove();
    return m;
  }
  function roundTop(x, yv, bw, y0) {
    const hgt = Math.max(0, y0 - yv), rad = Math.min(4, bw / 2, hgt);
    const p = d3.path();
    p.moveTo(x, y0); p.lineTo(x, yv + rad); p.quadraticCurveTo(x, yv, x + rad, yv);
    p.lineTo(x + bw - rad, yv); p.quadraticCurveTo(x + bw, yv, x + bw, yv + rad); p.lineTo(x + bw, y0); p.closePath();
    return p.toString();
  }
  // Vertical grouped bars from long-format rows: one bar per (category, series), value printed on top.
  function groupedBars(el, {rows, cat, cats, series, value, label, fmtV, height = 220, tipExtra}) {
    const {svg, w} = svgIn(el, height, label);
    const c = colors();
    const y = d3.scaleLinear().domain([0, (d3.max(rows, (r) => r[value]) || 1) * 1.15]).nice().range([height - 26, 8]);
    const m = {l: textWidth(svg, y.ticks(4).map(fmtV)) + 10, r: 4};
    const x0 = d3.scaleBand().domain(cats).range([m.l, w - m.r]).paddingInner(0.28).paddingOuter(0.1);
    const x1 = d3.scaleBand().domain(series.map((s) => s.key)).range([0, x0.bandwidth()]).padding(0.08);
    svg.append('g').attr('class', 'cr-gridlines').attr('transform', `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(4).tickSize(-(w - m.l - m.r)).tickFormat(''));
    svg.append('g').attr('class', 'cr-axis').attr('transform', `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(6).tickFormat(fmtV)).call((g) => g.select('.domain').remove());
    svg.append('g').attr('class', 'cr-axis').attr('transform', `translate(0,${height - 26})`)
      .call(d3.axisBottom(x0).tickSize(0).tickPadding(8)).call((g) => g.select('.domain').style('stroke', 'var(--axis)'));
    const tt = tip(el);
    const bw = Math.min(x1.bandwidth(), 44);
    rows.forEach((r) => {
      const si = series.findIndex((s) => s.key === r.who);
      if (si < 0 || !cats.includes(r[cat])) return;
      const x = x0(r[cat]) + x1(series[si].key) + (x1.bandwidth() - bw) / 2;
      svg.append('path').attr('d', roundTop(x, y(r[value]), bw, y(0))).style('fill', c[si])
        .on('pointerenter pointermove', (ev) => tt.show(ev, [[`${r[cat]}, ${series[si].label.toLowerCase()}`, null], [fmtV(r[value]) + (tipExtra ? tipExtra(r) : ''), 'cr-muted']]))
        .on('pointerleave', () => tt.hide());
      svg.append('text').attr('class', 'cr-lab-muted').attr('x', x + bw / 2).attr('y', y(r[value]) - 5).attr('text-anchor', 'middle').text(fmtV(r[value]));
    });
  }
  // Lines over a numeric or month x, with a crosshair tooltip and the series named at the right end.
  function lines(el, {rows, x, xType, series, label, fmtY, fmtX, height = 220, yDomain, endLabels}) {
    const {svg, w} = svgIn(el, height, label);
    const c = colors();
    const xs = rows.map((r) => (xType === 'month' ? new Date(r[x] + '-15T00:00:00Z') : r[x]));
    const ally = rows.flatMap((r) => series.map((s) => r[s.key])).filter((v) => v != null);
    const y = d3.scaleLinear().domain(yDomain || d3.extent(ally)).nice().range([height - 24, 8]);
    const endW = endLabels ? textWidth(svg, series.map((s) => s.label), 'cr-axis') + 10 : 0;
    const m = {l: textWidth(svg, y.ticks(5).map(fmtY)) + 10, r: 10 + endW};
    const xsc = (xType === 'month' ? d3.scaleUtc() : d3.scaleLinear()).domain(d3.extent(xs)).range([m.l, w - m.r]);
    svg.append('g').attr('class', 'cr-gridlines').attr('transform', `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(5).tickSize(-(w - m.l - m.r)).tickFormat(''));
    svg.append('g').attr('class', 'cr-axis').attr('transform', `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(6).tickFormat(fmtY)).call((g) => g.select('.domain').remove());
    svg.append('g').attr('class', 'cr-axis').attr('transform', `translate(0,${height - 24})`)
      .call(d3.axisBottom(xsc).ticks(Math.max(2, Math.floor((w - m.l - m.r) / 85))).tickSize(0).tickPadding(8).tickFormat((v) => fmtX(v, false)))
      .call((g) => g.select('.domain').style('stroke', 'var(--axis)'));
    const ends = [];
    series.forEach((s, si) => {
      const pts = rows.map((r, i) => ({x: xs[i], y: r[s.key]})).filter((p) => p.y != null);
      const segs = [];
      pts.forEach((p, i) => {
        const prev = pts[i - 1];
        if (!prev || (xType === 'month' && p.x - prev.x > 45 * 864e5)) segs.push([]);
        segs[segs.length - 1].push(p);
      });
      segs.forEach((sg) => {
        svg.append('path').datum(sg).attr('fill', 'none').style('stroke', c[si]).attr('stroke-width', 2).attr('stroke-linejoin', 'round')
          .attr('d', d3.line().x((p) => xsc(p.x)).y((p) => y(p.y)));
        if (sg.length === 1) svg.append('circle').attr('cx', xsc(sg[0].x)).attr('cy', y(sg[0].y)).attr('r', 2.5).style('fill', c[si]);
      });
      if (pts.length) ends.push({s, si, y: y(pts[pts.length - 1].y)});
    });
    if (endLabels) {
      ends.sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
      ends.forEach((e) => svg.append('text').attr('class', 'cr-lab').attr('x', w - m.r + 8).attr('y', e.y).attr('dy', '0.35em').text(e.s.label));
    }
    const tt = tip(el);
    const hair = svg.append('line').attr('class', 'cr-ref').attr('y1', 8).attr('y2', height - 24).attr('visibility', 'hidden');
    const dots = series.map((s, si) => svg.append('circle').attr('r', 4).style('fill', c[si]).style('stroke', 'var(--surface)').attr('stroke-width', 2).attr('visibility', 'hidden'));
    svg.append('rect').attr('x', m.l).attr('y', 0).attr('width', Math.max(0, w - m.l - m.r)).attr('height', height).attr('fill', 'transparent')
      .on('pointermove', (ev) => {
        const xv = xsc.invert(d3.pointer(ev)[0]);
        let bi = 0, bd = Infinity;
        xs.forEach((v, i) => { const d = Math.abs(v - xv); if (d < bd) { bd = d; bi = i; } });
        const r = rows[bi];
        hair.attr('x1', xsc(xs[bi])).attr('x2', xsc(xs[bi])).attr('visibility', 'visible');
        series.forEach((s, si) => { if (r[s.key] != null) dots[si].attr('cx', xsc(xs[bi])).attr('cy', y(r[s.key])).attr('visibility', 'visible'); });
        tt.show(ev, [[fmtX(xs[bi], true), null], ...series.map((s) => [`${s.label} ${r[s.key] == null ? '—' : fmtY(r[s.key])}`, 'cr-muted'])]);
      })
      .on('pointerleave', () => { tt.hide(); hair.attr('visibility', 'hidden'); dots.forEach((d) => d.attr('visibility', 'hidden')); });
  }
  // Horizontal dot-and-whisker rows around zero. rows: [{label, value, ci, n, tip}]
  function dotCI(el, {rows, label, rowH = 30, fmtV, sub}) {
    const height = rows.length * rowH + 30;
    const {svg, w} = svgIn(el, height, label);
    const c = colors();
    const m = {l: textWidth(svg, rows.map((r) => r.label)) + 12, r: textWidth(svg, rows.map(sub)) + 14};
    const ext = d3.max(rows, (r) => Math.abs(r.value) + r.ci) || 1;
    const x = d3.scaleLinear().domain([-ext, ext]).nice().range([m.l, w - m.r]);
    svg.append('g').attr('class', 'cr-gridlines').attr('transform', `translate(0,${height - 22})`)
      .call(d3.axisBottom(x).ticks(5).tickSize(-(height - 30)).tickFormat(''));
    svg.append('g').attr('class', 'cr-axis').attr('transform', `translate(0,${height - 22})`)
      .call(d3.axisBottom(x).ticks(5).tickSize(0).tickPadding(6).tickFormat(fmtV)).call((g) => g.select('.domain').remove());
    svg.append('line').attr('class', 'cr-ref').attr('x1', x(0)).attr('x2', x(0)).attr('y1', 0).attr('y2', height - 22);
    const tt = tip(el);
    rows.forEach((r, i) => {
      const cy = i * rowH + rowH / 2;
      svg.append('text').attr('class', 'cr-lab').attr('x', m.l - 10).attr('y', cy).attr('dy', '0.35em').attr('text-anchor', 'end').text(r.label);
      svg.append('text').attr('class', 'cr-lab-muted').attr('x', w - m.r + 10).attr('y', cy).attr('dy', '0.35em').text(sub(r));
      svg.append('line').attr('x1', x(r.value - r.ci)).attr('x2', x(r.value + r.ci)).attr('y1', cy).attr('y2', cy)
        .style('stroke', c[0]).attr('stroke-width', 2).attr('stroke-linecap', 'round').attr('opacity', 0.45);
      svg.append('circle').attr('cx', x(r.value)).attr('cy', cy).attr('r', 5).style('fill', c[0]).style('stroke', 'var(--surface)').attr('stroke-width', 2);
      svg.append('rect').attr('x', 0).attr('y', cy - rowH / 2).attr('width', w).attr('height', rowH).attr('fill', 'transparent')
        .on('pointerenter pointermove', (ev) => tt.show(ev, r.tip)).on('pointerleave', () => tt.hide());
    });
  }
  // Horizontal bars with the value printed at the end. rows: [{label, value, tip}]
  function hbars(el, {rows, label, fmtV, rowH = 30}) {
    const height = rows.length * rowH + 6;
    const {svg, w} = svgIn(el, height, label);
    const c = colors();
    const m = {l: textWidth(svg, rows.map((r) => r.label)) + 12, r: textWidth(svg, rows.map((r) => fmtV(r.value))) + 12};
    const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.value) || 1]).range([m.l, w - m.r]);
    const tt = tip(el);
    rows.forEach((r, i) => {
      const cy = i * rowH + rowH / 2, bh = Math.min(16, rowH - 10);
      const len = Math.max(0, x(r.value) - m.l), rad = Math.min(4, bh / 2, len);
      const x0 = m.l, y0 = cy - bh / 2, x1 = m.l + len;
      const p = d3.path();
      p.moveTo(x0, y0); p.lineTo(x1 - rad, y0); p.quadraticCurveTo(x1, y0, x1, y0 + rad); p.lineTo(x1, y0 + bh - rad);
      p.quadraticCurveTo(x1, y0 + bh, x1 - rad, y0 + bh); p.lineTo(x0, y0 + bh); p.closePath();
      svg.append('text').attr('class', 'cr-lab').attr('x', m.l - 10).attr('y', cy).attr('dy', '0.35em').attr('text-anchor', 'end').text(r.label);
      svg.append('path').attr('d', p.toString()).style('fill', c[0])
        .on('pointerenter pointermove', (ev) => tt.show(ev, r.tip || [[r.label, null], [fmtV(r.value), 'cr-muted']])).on('pointerleave', () => tt.hide());
      svg.append('text').attr('class', 'cr-lab-muted').attr('x', x1 + 6).attr('y', cy).attr('dy', '0.35em').text(fmtV(r.value));
    });
  }
  // 100% stacked horizontal bars. rows: [{label, total, parts: [{label, value, color, ink}]}]
  function stacked(el, {rows, label, rowH = 34, unit}) {
    const height = rows.length * rowH + 22;
    const {svg, w} = svgIn(el, height, label);
    const m = {l: textWidth(svg, rows.map((r) => r.label)) + 12, r: 6};
    const x = d3.scaleLinear().domain([0, 100]).range([m.l, w - m.r]);
    svg.append('g').attr('class', 'cr-axis').attr('transform', `translate(0,${height - 20})`)
      .call(d3.axisBottom(x).ticks(4).tickSize(0).tickPadding(6).tickFormat((v) => v + '%')).call((g) => g.select('.domain').remove());
    const tt = tip(el);
    rows.forEach((r, i) => {
      const cy = i * rowH + rowH / 2, bh = Math.min(22, rowH - 10);
      svg.append('text').attr('class', 'cr-lab').attr('x', m.l - 10).attr('y', cy).attr('dy', '0.35em').attr('text-anchor', 'end').text(r.label);
      let acc = 0;
      r.parts.forEach((p) => {
        const share = r.total ? 100 * p.value / r.total : 0;
        const xa = x(acc), wd = Math.max(0, x(acc + share) - xa - 2);
        svg.append('rect').attr('x', xa).attr('y', cy - bh / 2).attr('width', wd).attr('height', bh).attr('rx', 3).style('fill', p.color)
          .on('pointerenter pointermove', (ev) => tt.show(ev, [[`${r.label}, ${p.label.toLowerCase()}`, null],
            [unit === 'pct' ? F.pct1(share) : `${F.pct0(share)} (${F.int(p.value)} games)`, 'cr-muted']]))
          .on('pointerleave', () => tt.hide());
        if (wd > 34) svg.append('text').attr('class', 'cr-lab-on').attr('x', xa + wd / 2).attr('y', cy).attr('dy', '0.35em')
          .attr('text-anchor', 'middle').style('fill', p.ink || '#fff').text(F.pct0(share));
        acc += share;
      });
    });
  }
  // A chess board from a FEN, seen from the player's side, with an optional arrow for a move.
  const GLYPH = {k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'};
  function board(container, fen, uci, flip, label) {
    const S = 40, N = 8 * S;
    const svg = d3.select(container).append('svg').attr('class', 'cr-board').attr('viewBox', `0 0 ${N} ${N}`).attr('role', 'img').attr('aria-label', label);
    const sq = (f, r) => [(flip ? 7 - f : f) * S, (flip ? r : 7 - r) * S];
    for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) {
      const [x, y] = sq(f, r);
      svg.append('rect').attr('x', x).attr('y', y).attr('width', S).attr('height', S).attr('fill', (f + r) % 2 ? '#ece3d3' : '#b29a7c');
    }
    let from = null, to = null;
    if (uci && uci.length >= 4) {
      from = [uci.charCodeAt(0) - 97, +uci[1] - 1];
      to = [uci.charCodeAt(2) - 97, +uci[3] - 1];
      [from, to].forEach(([f, r]) => { const [x, y] = sq(f, r); svg.append('rect').attr('x', x).attr('y', y).attr('width', S).attr('height', S).attr('fill', 'rgba(240, 200, 40, 0.45)'); });
    }
    for (let i = 0; i < 8; i++) {
      const [fx, fy] = sq(i, flip ? 7 : 0);
      svg.append('text').attr('x', fx + S - 3).attr('y', fy + S - 3).attr('text-anchor', 'end').attr('font-size', 8).attr('fill', '#5a4a36').attr('font-family', 'sans-serif').text(String.fromCharCode(97 + i));
      const [rx, ry] = sq(flip ? 7 : 0, i);
      svg.append('text').attr('x', rx + 3).attr('y', ry + 9).attr('font-size', 8).attr('fill', '#5a4a36').attr('font-family', 'sans-serif').text(String(i + 1));
    }
    fen.split(' ')[0].split('/').forEach((row, ri) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) { f += +ch; continue; }
        const [x, y] = sq(f, 7 - ri);
        const white = ch === ch.toUpperCase();
        pieceAt(svg.append('text'), GLYPH[ch.toLowerCase()], x + S / 2, y + S / 2, S * 0.98)
          .attr('font-size', S * 0.98).attr('font-family', PIECE_FONT)
          .attr('fill', white ? '#fbfaf7' : '#1d1a16').attr('stroke', white ? '#1d1a16' : 'none').attr('stroke-width', white ? 1.1 : 0)
          .attr('paint-order', 'stroke').text(GLYPH[ch.toLowerCase()] + '︎');
        f++;
      }
    });
    if (from && to) {
      const [x1, y1] = sq(...from), [x2, y2] = sq(...to);
      const ax = x1 + S / 2, ay = y1 + S / 2, bx = x2 + S / 2, by = y2 + S / 2;
      const len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
      const ex = bx - ux * 12, ey = by - uy * 12, px = -uy, py = ux;
      svg.append('line').attr('x1', ax).attr('y1', ay).attr('x2', ex).attr('y2', ey).attr('stroke', 'rgba(30, 110, 200, 0.8)').attr('stroke-width', 7).attr('stroke-linecap', 'round');
      svg.append('path').attr('d', `M${bx},${by} L${ex + px * 11},${ey + py * 11} L${ex - px * 11},${ey - py * 11} Z`).attr('fill', 'rgba(30, 110, 200, 0.8)');
    }
  }
  const safeUrl = (u) => (typeof u === 'string' && /^https?:\/\//.test(u) ? u : null);
  const tcName = (t) => ({'60': '1+0', '60+1': '1+1', '120+1': '2+1', '30': '30 seconds', '120': '2+0'}[t] || t);
  return {F, fmt, MUTED, findRow, rowsOr, tip, svgIn, groupedBars, lines, dotCI, hbars, stacked, board, safeUrl, tcName, colors};
})();

// Any single number in the text: data-source, data-field, data-where and data-fmt say which cell and how.
dash.draw('num', (el) => {
  const d = dash.data(el.dataset.source);
  const row = d.status === 'ok' ? CR.findRow(d.data, el.dataset.where) : null;
  const v = row ? row[el.dataset.field] : null;
  el.textContent = v == null || v === '' ? '—' : CR.fmt(el.dataset.fmt)(v);
});

// The all-time record as a donut: won, drawn and lost, with the score in the middle and each part labeled beside it.
dash.draw('wld', (el) => {
  const d = dash.data('summary');
  const get = (m) => { const r = d.status === 'ok' ? CR.findRow(d.data, 'metric=' + m) : null; return r ? +r.value : null; };
  const parts = [['Won', get('wins'), 'var(--c0)'], ['Drawn', get('draws'), 'var(--muted-mark)'], ['Lost', get('losses'), 'var(--c1)']];
  const total = parts.reduce((t, p) => t + (p[1] || 0), 0);
  el.replaceChildren();
  if (!total) { el.textContent = '—'; return; }
  const S = 96, r0 = 30, r1 = 46;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${S} ${S}`).attr('class', 'cr-wld-donut').attr('role', 'img')
    .attr('aria-label', parts.map(([l, v]) => `${l} ${CR.F.int(v)}`).join(', '));
  const g = svg.append('g').attr('transform', `translate(${S / 2},${S / 2})`);
  const arcs = d3.pie().sort(null).value((p) => p[1] || 0).padAngle(0.02)(parts);
  g.selectAll('path').data(arcs).join('path').attr('d', d3.arc().innerRadius(r0).outerRadius(r1).cornerRadius(1.5)).style('fill', (a) => a.data[2]);
  const score = get('score_pct');
  g.append('text').attr('class', 'cr-wld-score').attr('text-anchor', 'middle').attr('dy', '0.05em').text(score == null ? '' : CR.F.pct0(score));
  g.append('text').attr('class', 'cr-wld-cap').attr('text-anchor', 'middle').attr('dy', '1.45em').text('score');
  const list = document.createElement('div'); list.className = 'cr-wld-list';
  parts.forEach(([label, v, color]) => {
    const row = document.createElement('div'); row.className = 'cr-wld-row';
    const dot = document.createElement('span'); dot.className = 'cr-wld-dot'; dot.style.background = color;
    const name = document.createElement('span'); name.className = 'cr-wld-name'; name.textContent = label;
    const n = document.createElement('span'); n.className = 'cr-wld-n'; n.textContent = CR.F.int(v || 0);
    const pc = document.createElement('span'); pc.className = 'cr-wld-pct'; pc.textContent = CR.F.pct0(100 * (v || 0) / total);
    row.append(dot, name, n, pc); list.append(row);
  });
  el.append(list);
});

dash.draw('rating', (el) => {
  const rows = CR.rowsOr(el, 'rating'); if (!rows) return;
  CR.lines(el, {rows, x: 'month', xType: 'month', series: [{key: 'rating', label: 'Rating'}], label: 'Bullet rating at the end of each month',
    fmtY: CR.F.int, fmtX: (v, long) => d3.utcFormat(long ? '%B %Y' : '%Y')(v), height: 230});
});

dash.draw('phase', (el) => {
  const rows = CR.rowsOr(el, 'phase'); if (!rows) return;
  CR.groupedBars(el, {rows, cat: 'phase', cats: ['opening', 'middlegame', 'endgame'],
    series: [{key: 'you', label: 'Me'}, {key: 'opponents', label: 'Opponents'}], value: 'blunders',
    label: 'Blunders per 100 moves by phase, for me and my opponents', fmtV: CR.F.f1,
    tipExtra: (r) => ` per 100 moves (${CR.F.int(r.moves)} moves)`});
});

dash.draw('clockBl', (el) => {
  const rows = CR.rowsOr(el, 'clock'); if (!rows) return;
  CR.groupedBars(el, {rows, cat: 'bucket', cats: ['over 30s', '15-30s', '7-15s', '3-7s', 'under 3s'],
    series: [{key: 'you', label: 'Me'}, {key: 'opponents', label: 'Opponents'}], value: 'blunders',
    label: 'Blunders per 100 moves by time left, for me and my opponents', fmtV: CR.F.f1,
    tipExtra: (r) => ` per 100 moves (${CR.F.int(r.moves)} moves)`});
});

dash.draw('clockMove', (el) => {
  const rows = CR.rowsOr(el, 'clock_by_move'); if (!rows) return;
  CR.lines(el, {rows, x: 'move', series: [{key: 'you', label: 'Me'}, {key: 'opponents', label: 'Opponents'}],
    label: 'Average seconds left after each move number in 1+0 games, for me and my opponents',
    fmtY: (v) => CR.F.int(v) + 's', fmtX: (v) => 'move ' + Math.round(v), yDomain: [0, 60], endLabels: true});
});

dash.draw('flags', (el) => {
  const rows = CR.rowsOr(el, 'flags'); if (!rows) return;
  const c = CR.colors();
  const parts = [['you were winning', 'I was winning', c[0], '#fff'], ['about even', 'About even', CR.MUTED, 'var(--ink)'], ['you were losing', 'I was losing', c[1], '#fff']];
  CR.stacked(el, {label: 'Who was winning when the flag fell, for my losses and wins on time',
    rows: ['you ran out', 'opponent ran out'].map((who) => {
      const sub = rows.filter((r) => r.flagged === who);
      return {label: who === 'you ran out' ? 'I ran out' : 'Opponent ran out', total: d3.sum(sub, (r) => r.games),
        parts: parts.map(([k, l, col, ink]) => ({label: l, color: col, ink, value: (sub.find((r) => r.position === k) || {}).games || 0}))};
    })});
});

dash.draw('kinds', (el) => {
  const rows = CR.rowsOr(el, 'blunder_kinds'); if (!rows) return;
  const name = {'hung material': 'Hung material', 'allowed mate': 'Allowed mate', 'missed threat / positional': 'Other'};
  CR.hbars(el, {label: 'Share of my blunders by kind', fmtV: CR.F.pct0,
    rows: rows.map((r) => ({label: name[r.kind] || r.kind, value: r.share,
      tip: [[name[r.kind] || r.kind, null], [`${CR.F.pct0(r.share)} of my blunders (${CR.F.int(r.blunders)})`, 'cr-muted']]}))});
});

dash.draw('length', (el) => {
  const rows = CR.rowsOr(el, 'length'); if (!rows) return;
  const c = CR.colors();
  CR.stacked(el, {label: 'Win, draw and loss shares by game length', unit: 'pct',
    rows: ['1-20', '21-30', '31-40', '41-50', '51-60', '61+'].map((k) => rows.find((r) => r.length === k)).filter(Boolean).map((r) => ({
      label: r.length + ' moves', total: 100,
      parts: [{label: 'Win', value: r.win, color: c[0]}, {label: 'Draw', value: r.draw, color: CR.MUTED, ink: 'var(--ink)'}, {label: 'Loss', value: r.loss, color: c[1]}]}))});
});

function openingRows(rows, side) {
  return rows.filter((r) => r.side === side).sort((a, b) => b.over_per100 - a.over_per100).map((r) => ({
    label: r.opening, value: r.over_per100, ci: r.ci95, n: r.games,
    tip: [[r.opening, null], [`${CR.F.signed1(r.over_per100)} per 100 games against the rating prediction (±${CR.F.f1(r.ci95)})`, 'cr-muted'],
      [`Won ${CR.F.pct0(r.win_pct)} and lost ${CR.F.pct0(r.loss_pct)} of ${CR.F.int(r.games)} games`, 'cr-muted'],
      ...(r.ev10 != null ? [[`Median eval after move 10 is ${CR.F.signed1(r.ev10)}`, 'cr-muted']] : [])]}));
}
['white', 'black'].forEach((side) => dash.draw(side === 'white' ? 'openWhite' : 'openBlack', (el) => {
  const rows = CR.rowsOr(el, 'openings'); if (!rows) return;
  CR.dotCI(el, {rows: openingRows(rows, side), label: `Score against the rating prediction by opening, as ${side === 'white' ? 'White' : 'Black'}`,
    fmtV: CR.F.signed1, sub: (r) => CR.F.int(r.n) + ' games'});
}));

dash.draw('firstMoves', (tb) => {
  const d = dash.data('first_moves');
  tb.replaceChildren();
  if (d.status !== 'ok') return;
  d.data.forEach((r) => {
    const tr = document.createElement('tr');
    [[r.setup, ''], [CR.F.int(r.games), 'cr-num'], [CR.F.pct0(r.win_pct), 'cr-num'], [CR.F.pct0(r.loss_pct), 'cr-num'],
      [CR.F.signed1(r.over_per100), 'cr-num'], [CR.F.f1(r.ci95), 'cr-num']].forEach(([t, cls], i) => {
      const td = document.createElement('td'); td.textContent = t; if (cls) td.className = cls;
      if (i === 4 && Math.abs(r.over_per100) > r.ci95) td.classList.add(r.over_per100 > 0 ? 'cr-good' : 'cr-bad');
      tr.append(td);
    });
    tb.append(tr);
  });
});

dash.draw('sessions', (el) => {
  const rows = CR.rowsOr(el, 'sessions'); if (!rows) return;
  CR.dotCI(el, {label: 'Score against the rating prediction by game number in a session', fmtV: CR.F.signed1, sub: (r) => CR.F.int(r.n) + ' games',
    rows: rows.slice().sort((a, b) => a.order - b.order).map((r) => ({label: r.game_in_session + ' game', value: r.over_per100, ci: r.ci95, n: r.games,
      tip: [[`${r.game_in_session} game of a session`, null], [`${CR.F.signed1(r.over_per100)} per 100 games (±${CR.F.f1(r.ci95)})`, 'cr-muted'], [`${CR.F.int(r.games)} games`, 'cr-muted']]}))});
});

dash.draw('tilt', (el) => {
  const rows = CR.rowsOr(el, 'tilt'); if (!rows) return;
  CR.dotCI(el, {label: 'Score against the rating prediction after a win, loss or draw', fmtV: CR.F.signed1, sub: (r) => CR.F.int(r.n) + ' games',
    rows: ['after a win', 'after a loss', 'after a draw'].map((k) => rows.find((r) => r.after === k)).filter(Boolean).map((r) => ({
      label: r.after.replace(/^a/, 'A'), value: r.over_per100, ci: r.ci95, n: r.games,
      tip: [[r.after.replace(/^a/, 'A'), null], [`${CR.F.signed1(r.over_per100)} per 100 games (±${CR.F.f1(r.ci95)})`, 'cr-muted'], [`${CR.F.int(r.games)} games`, 'cr-muted']]}))});
});

dash.draw('matePatterns', (el) => {
  const rows = CR.rowsOr(el, 'mate_patterns'); if (!rows) return;
  CR.hbars(el, {label: 'Checkmates I delivered by pattern', fmtV: CR.F.int,
    rows: rows.map((r) => ({label: r.pattern.charAt(0).toUpperCase() + r.pattern.slice(1), value: r.mates}))});
});

dash.draw('mateCards', (el) => {
  const rows = CR.rowsOr(el, 'long_mates'); if (!rows) return;
  el.replaceChildren();
  rows.forEach((r) => {
    const card = document.createElement('article');
    card.className = 'cr-card cr-move';
    puzzleCard(card, {fen: r.start_fen, tokens: r.line.split(' ').filter(Boolean), side: r.color,
      title: `Mate in ${r.forced_len}`, prompt: `Find the mate in ${r.forced_len}.`, tree: r.tree,
      done: `I played ${r.move_no}${r.color === 'white' ? '.' : '...'} ${r.line}`});
    const meta = document.createElement('div'); meta.className = 'cr-meta';
    const clk = r.clock_at_start == null ? '' : `, with ${CR.F.f1(r.clock_at_start)} seconds left`;
    meta.textContent = `Against ${r.opp_name} (${r.opp_rating}) on ${CR.F.date(r.date)}, ${CR.tcName(r.time_control)}${clk}`;
    card.append(meta);
    const u = CR.safeUrl(r.url);
    if (u) { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.className = 'cr-meta'; a.textContent = 'Open the game on chess.com'; card.append(a); }
    el.append(card);
  });
});

// ---------------------------------------------------------------- playable puzzles
// The rules come from chess.js (vendor/chess-rules.js), loaded the first time a puzzle is drawn.
const loadRules = (() => {
  let p = null;
  return () => p || (p = import('./vendor/chess-rules.js?v=1.4.0').then((m) => m.Chess));
})();
const PIECE_FONT = '"Segoe UI Symbol","Apple Symbols","Noto Sans Symbols2","DejaVu Sans",serif';
// Piece glyphs sit differently in every font: some are drawn left of centre, low, or high. So measure each glyph's
// ink on a canvas in the same font, once per device, and place the text so the ink's centre lands on the square's centre.
const PIECE_INK = {};
function pieceAt(sel, ch, cx, cy, size) {
  if (!(ch in PIECE_INK)) {
    let m = null;
    try {
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.font = `100px ${PIECE_FONT}`;
      const t = ctx.measureText(ch + '︎');
      const w = t.actualBoundingBoxLeft + t.actualBoundingBoxRight, h = t.actualBoundingBoxAscent + t.actualBoundingBoxDescent;
      if (w > 1 && h > 1 && isFinite(w) && isFinite(h)) m = {x: (t.actualBoundingBoxRight - t.actualBoundingBoxLeft) / 200, y: (t.actualBoundingBoxDescent - t.actualBoundingBoxAscent) / 200};
    } catch (e) { m = null; }
    PIECE_INK[ch] = m;
  }
  const m = PIECE_INK[ch];
  if (!m) return sel.attr('x', cx).attr('y', cy).attr('dy', '0.36em').attr('text-anchor', 'middle');
  return sel.attr('x', cx - m.x * size).attr('y', cy - m.y * size).attr('dy', null).attr('text-anchor', 'start');
}
const sqName = (f, r) => String.fromCharCode(97 + f) + (r + 1);

// An SVG board you can move pieces on, by tapping a piece and then a square, or by dragging.
// game is a chess.js game; onTry(from, to) is called for every legal-looking attempt.
function playBoard(container, flip, label) {
  const S = 40, N = 8 * S;
  const svg = d3.select(container).append('svg').attr('class', 'cr-board cr-play').attr('viewBox', `0 0 ${N} ${N}`)
    .attr('role', 'application').attr('aria-label', label);
  const xy = (sq) => { const f = sq.charCodeAt(0) - 97, r = +sq[1] - 1; return [(flip ? 7 - f : f) * S, (flip ? r : 7 - r) * S]; };
  const at = (ev) => {
    const b = svg.node().getBoundingClientRect();
    const x = (ev.clientX - b.left) / b.width * N, y = (ev.clientY - b.top) / b.height * N;
    if (x < 0 || y < 0 || x >= N || y >= N) return null;
    const c = Math.floor(x / S), rr = Math.floor(y / S);
    return sqName(flip ? 7 - c : c, flip ? rr : 7 - rr);
  };
  const st = {game: null, sel: null, last: null, hint: null, bad: null, mover: null, locked: true, onTry: null, drag: null};
  function draw() {
    svg.selectAll('*').remove();
    for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) {
      const [x, y] = xy(sqName(f, r));
      svg.append('rect').attr('x', x).attr('y', y).attr('width', S).attr('height', S).attr('fill', (f + r) % 2 ? '#ece3d3' : '#b29a7c');
    }
    const mark = (sq, fill) => { if (!sq) return; const [x, y] = xy(sq); svg.append('rect').attr('x', x).attr('y', y).attr('width', S).attr('height', S).attr('fill', fill); };
    if (st.last) { mark(st.last[0], 'rgba(235, 195, 50, 0.38)'); mark(st.last[1], 'rgba(235, 195, 50, 0.5)'); }
    mark(st.hint, 'rgba(40, 120, 210, 0.42)');
    (st.bad || []).forEach((sq, i) => mark(sq, i ? 'rgba(215, 55, 45, 0.55)' : 'rgba(215, 55, 45, 0.3)'));
    mark(st.sel, 'rgba(70, 140, 60, 0.5)');
    for (let i = 0; i < 8; i++) {
      const [fx, fy] = xy(sqName(i, flip ? 7 : 0));
      svg.append('text').attr('x', fx + S - 3).attr('y', fy + S - 3).attr('text-anchor', 'end').attr('font-size', 8).attr('fill', '#5a4a36').attr('font-family', 'sans-serif').text(String.fromCharCode(97 + i));
      const [rx, ry] = xy(sqName(flip ? 7 : 0, i));
      svg.append('text').attr('x', rx + 3).attr('y', ry + 9).attr('font-size', 8).attr('fill', '#5a4a36').attr('font-family', 'sans-serif').text(String(i + 1));
    }
    if (!st.game) return;
    if (st.sel) st.game.moves({square: st.sel, verbose: true}).forEach((m) => {
      const [x, y] = xy(m.to);
      if (m.captured) svg.append('circle').attr('cx', x + S / 2).attr('cy', y + S / 2).attr('r', S * 0.43).attr('fill', 'none').attr('stroke', 'rgba(20, 30, 20, 0.24)').attr('stroke-width', S * 0.1);
      else svg.append('circle').attr('cx', x + S / 2).attr('cy', y + S / 2).attr('r', S * 0.16).attr('fill', 'rgba(20, 30, 20, 0.24)');
    });
    st.game.board().forEach((row) => row.forEach((pc) => {
      if (!pc) return;
      const [x, y] = xy(pc.square);
      const dragging = st.drag && st.drag.moved && st.drag.from === pc.square;
      pieceText(x + S / 2, y + S / 2, pc).style('opacity', dragging ? 0.25 : 1);
    }));
    if (st.drag && st.drag.moved) {
      const pc = st.game.get(st.drag.from);
      if (pc) pieceAt(pieceText(st.drag.x, st.drag.y, pc), GLYPH2[pc.type], st.drag.x, st.drag.y, S * 1.15).attr('font-size', S * 1.15).style('pointer-events', 'none');
    }
  }
  function pieceText(cx, cy, pc) {
    const white = pc.color === 'w';
    return pieceAt(svg.append('text'), GLYPH2[pc.type], cx, cy, S * 0.98)
      .attr('font-size', S * 0.98).attr('font-family', PIECE_FONT)
      .attr('fill', white ? '#fbfaf7' : '#1d1a16').attr('stroke', white ? '#1d1a16' : 'none').attr('stroke-width', white ? 1.1 : 0)
      .attr('paint-order', 'stroke').text(GLYPH2[pc.type] + '︎');
  }
  const mine = (sq) => { const pc = sq && st.game.get(sq); return pc && pc.color === st.game.turn() && pc.color === st.mover; };
  function attempt(from, to) {
    st.sel = null;
    if (from !== to && st.game.moves({square: from, verbose: true}).some((m) => m.to === to)) st.onTry(from, to);
    draw();
  }
  const node = svg.node();
  node.addEventListener('pointerdown', (ev) => {
    if (st.locked || !st.game) return;
    const sq = at(ev); if (!sq) return;
    if (st.sel && !mine(sq)) { ev.preventDefault(); attempt(st.sel, sq); return; }
    if (mine(sq)) {
      ev.preventDefault();
      st.sel = sq; st.bad = null;
      st.drag = {from: sq, moved: false, x: 0, y: 0, id: ev.pointerId};
      node.setPointerCapture(ev.pointerId);
      draw();
    }
  });
  node.addEventListener('pointermove', (ev) => {
    if (!st.drag || ev.pointerId !== st.drag.id) return;
    const b = node.getBoundingClientRect();
    st.drag.x = (ev.clientX - b.left) / b.width * N; st.drag.y = (ev.clientY - b.top) / b.height * N;
    st.drag.moved = true;
    draw();
  });
  const end = (ev) => {
    if (!st.drag || ev.pointerId !== st.drag.id) return;
    const d = st.drag; st.drag = null;
    const sq = at(ev);
    if (d.moved && sq && sq !== d.from) attempt(d.from, sq); else draw();
  };
  node.addEventListener('pointerup', end);
  node.addEventListener('pointercancel', (ev) => { st.drag = null; draw(); });
  draw();
  return {
    set(game, opts = {}) { Object.assign(st, {game, sel: null, hint: null, bad: null}, opts); draw(); },
    lock(v) { st.locked = v; st.sel = null; draw(); },
    mark(opts) { Object.assign(st, opts); draw(); },
  };
}
const GLYPH2 = {k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'};

// Turn a list of moves, written either way (e2e4 or Nf3), into chess.js moves from a position.
function readLine(Chess, fen, tokens) {
  const g = new Chess(fen), out = [];
  for (const t of tokens) {
    let m = null;
    try { m = /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(t) ? g.move({from: t.slice(0, 2), to: t.slice(2, 4), promotion: t[4] || 'q'}) : g.move(t); }
    catch (e) { break; }
    if (!m) break;
    out.push(m);
  }
  return out;
}

// A puzzle on a card: the reader plays one side, the other side answers.
// spec: {fen, tokens, side, title, prompt, done (text shown once solved), tree}
// tree (from scripts/puzzle_trees.py) lists every answer as good as the game's line at each
// step, with the defender's reply: {main, m: {uci: {r: reply, n: next node}}}. Without a tree
// the card falls back to the line in tokens. A move that mates on the spot is always right.
function puzzleCard(card, spec) {
  const flip = spec.side === 'black';
  const side = flip ? 'b' : 'w';
  const toMove = flip ? 'Black to move' : 'White to move';
  card.classList.add('cr-pz');
  const head = document.createElement('div'); head.className = 'cr-pz-head';
  const h = document.createElement('h3'); h.textContent = spec.title;
  const turn = document.createElement('span'); turn.className = 'cr-turn';
  const dot = document.createElement('i'); dot.className = 'cr-dot cr-dot-' + side;
  turn.append(dot, document.createTextNode(toMove));
  head.append(h, turn); card.append(head);
  const holder = document.createElement('div'); holder.className = 'cr-pz-board'; card.append(holder);
  const pb = playBoard(holder, flip, `${toMove}. Tap or drag a piece to move it.`);
  const status = document.createElement('div'); status.className = 'cr-status'; status.setAttribute('aria-live', 'polite'); card.append(status);
  const bar = document.createElement('div'); bar.className = 'cr-buttons'; card.append(bar);
  const btn = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', fn); bar.append(b); return b; };
  const done = document.createElement('p'); done.className = 'cr-pz-done'; done.hidden = true; card.append(done);
  const say = (t, cls) => { status.textContent = t; status.className = 'cr-status' + (cls ? ' ' + cls : ''); };
  let Chess = null, root = null, node = null, game = null, busy = false, solved = false, hints = 0, timer = 0;
  const bHint = btn('Hint', () => hint());
  const bSol = btn('Solution', () => solution());
  const bReset = btn('Restart', () => reset());

  // Turn a plain line into the same shape as a tree with one answer per step.
  function lineTree(line) {
    let next = null;
    for (let i = (line.length - 1) - ((line.length - 1) % 2); i >= 0; i -= 2) {
      const u = uci(line[i]);
      next = {main: u, m: {[u]: {r: line[i + 1] ? uci(line[i + 1]) : null, n: next}}};
    }
    return next;
  }
  const uci = (m) => m.from + m.to + (m.promotion || '');
  const sanOf = (u) => { try { const g = new Chess(game.fen()); return g.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]}).san; } catch (e) { return u; } };

  let badTimer = null;
  // The moves played from the puzzle position, numbered: "Solution: 47...c4 48.Kxb5 c3".
  function lineText() {
    const f = spec.fen.split(' '); let n = +f[5] || 1, white = f[1] !== 'b';
    const parts = game.history().map((san, i) => {
      const t = white ? `${n}.${san}` : (i === 0 ? `${n}...${san}` : san);
      if (!white) n++; white = !white; return t;
    });
    return 'Solution: ' + parts.join(' ');
  }
  function reset() {
    clearTimeout(timer); clearTimeout(badTimer);
    game = new Chess(spec.fen); node = root; busy = false; solved = false; hints = 0;
    pb.set(game, {mover: side, last: null}); pb.lock(false);
    say(spec.prompt);
    done.hidden = true; bHint.disabled = false; bSol.disabled = false;
  }
  function finish(text) {
    solved = true; pb.lock(true);
    say(text, 'cr-ok');
    done.textContent = spec.done || ''; done.hidden = !spec.done;
    bHint.disabled = true; bSol.disabled = true;
  }
  function play(u) {
    const m = game.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined});
    pb.set(game, {last: [m.from, m.to]});
    return m;
  }
  // After the reader's move: the defender answers, or the puzzle is over.
  function answer(branch, m) {
    const over = game.isCheckmate() || !branch || !branch.r;
    if (over) { finish(game.isCheckmate() ? `${m.san} is checkmate. Solved!` : `${m.san} wins. Solved!`); return; }
    busy = true; pb.lock(true);
    timer = setTimeout(() => {
      const r = play(branch.r);
      node = branch.n; busy = false;
      if (!node) { finish('Solved!'); return; }
      pb.lock(false); hints = 0;
      say(`${r.san} was the reply. Your move.`);
    }, 450);
  }
  function tryMove(from, to) {
    if (busy || solved || !node) return;
    const keys = Object.keys(node.m);
    const key = keys.find((k) => k.slice(0, 4) === from + to && (k.length === 4 || k[4] === 'q')) || keys.find((k) => k.slice(0, 4) === from + to);
    const m = game.move({from, to, promotion: key && key[4] ? key[4] : 'q'});
    if (key || game.isCheckmate()) {
      pb.set(game, {last: [m.from, m.to], hint: null});
      const alt = key && key !== node.main;
      if (!game.isCheckmate()) say(alt ? `${m.san} works too. Good.` : `${m.san} is right. Good.`, 'cr-ok');
      answer(key ? node.m[key] : null, m);
      return;
    }
    game.undo();
    pb.set(game, {bad: [from, to], hint: null});
    clearTimeout(badTimer); badTimer = setTimeout(() => pb.mark({bad: null}), 1400);
    say(`${m.san} doesn't work. Try again.`, 'cr-bad');
  }
  function hint() {
    if (solved || busy || !node) return;
    hints++;
    pb.mark({hint: node.main.slice(0, 2), bad: null});
    say(hints > 1 ? `The move is ${sanOf(node.main)}.` : 'Move the highlighted piece. Tap Hint again for the move.');
  }
  function solution() {
    if (solved || busy || !node) return;
    busy = true; pb.lock(true); bHint.disabled = true; bSol.disabled = true;
    const step = () => {
      const branch = node.m[node.main];
      play(node.main);
      say(lineText());
      if (game.isCheckmate() || !branch.r) { timer = setTimeout(() => { finish(lineText() + (game.isCheckmate() ? ' Checkmate.' : '.')); status.className = 'cr-status'; }, 500); return; }
      timer = setTimeout(() => {
        play(branch.r); say(lineText());
        node = branch.n;
        if (!node) { timer = setTimeout(() => { finish(lineText() + '.'); status.className = 'cr-status'; }, 500); return; }
        timer = setTimeout(step, 700);
      }, 700);
    };
    step();
  }
  say('Loading the board…');
  pb.mark({onTry: (f, t) => tryMove(f, t)});
  loadRules().then((C) => {
    Chess = C;
    if (spec.tree && spec.tree.main) root = spec.tree;
    else {
      let line = readLine(Chess, spec.fen, spec.tokens);
      // A line that doesn't end in mate stops after the reader's third move.
      const ends = line.length && (() => { const g = new Chess(spec.fen); line.forEach((m) => g.move(m.san)); return g.isCheckmate(); })();
      if (!ends) { line = line.slice(0, 5); if (line.length % 2 === 0) line = line.slice(0, -1); }
      root = lineTree(line);
    }
    if (!root) { say('This puzzle could not be loaded.'); return; }
    reset();
  }).catch(() => say('The board could not load. ' + (spec.done || '')));
}

function moveCard(r, puzzle) {
  const card = document.createElement('article');
  card.className = 'cr-card cr-move';
  const meta = document.createElement('div'); meta.className = 'cr-meta';
  const clk = r.clock == null ? '' : `, with ${CR.F.f1(r.clock)} seconds left`;
  meta.textContent = `Against ${r.opp_name} (${r.opp_rating}) on ${CR.F.date(r.date)}, ${CR.tcName(r.time_control)}${clk}`;
  if (puzzle) {
    const mate = /mate in (\d)/i.exec(r.title);
    puzzleCard(card, {fen: r.fen, tokens: (r.pv || '').split(' ').filter(Boolean), side: r.color,
      title: r.title.replace(/^Puzzle of the month: f/, 'Puzzle of the month: F'),
      prompt: mate ? `Find the mate in ${mate[1]}.` : /line/i.test(r.title) ? 'Find the winning line.' : 'Find the only winning move.', done: r.note, tree: r.tree});
    card.append(meta);
  } else {
    CR.board(card, r.fen, r.played, r.color === 'black', `Position before ${r.label}`);
    const h = document.createElement('h3'); h.textContent = r.title; card.append(h);
    const s = document.createElement('div'); s.className = 'cr-san'; s.textContent = r.label; card.append(s);
    card.append(meta);
    const p = document.createElement('p'); p.className = 'cr-note'; p.textContent = r.note; card.append(p);
  }
  const u = CR.safeUrl(r.url);
  if (u) { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.className = 'cr-meta'; a.textContent = 'Open the game on chess.com'; card.append(a); }
  return card;
}
function moveCards(el, id, puzzle) {
  const rows = CR.rowsOr(el, id); if (!rows) return;
  el.replaceChildren();
  rows.slice().sort((a, b) => a.rank - b.rank).forEach((r) => el.append(moveCard(r, puzzle)));
}
dash.draw('topMoves', (el) => moveCards(el, 'top_moves', false));
dash.draw('puzzles', (el) => moveCards(el, 'puzzles', true));

// ---------------------------------------------------------------- lately
// A tile value turns green or red with the sign of a summary number.
dash.draw('sign', (el) => {
  const d = dash.data('summary');
  const row = d.status === 'ok' ? CR.findRow(d.data, 'metric=' + el.dataset.metric) : null;
  el.classList.remove('cr-good', 'cr-bad');
  if (row && row.value > 0) el.classList.add('cr-good');
  if (row && row.value < 0) el.classList.add('cr-bad');
});

dash.draw('recentCards', (el) => {
  el.replaceChildren();
  dash.data('recent_best').data.forEach((r) => el.append(moveCard(r, false)));
  dash.data('recent_puzzle').data.forEach((r) => el.append(moveCard(r, true)));
  el.hidden = !el.children.length;
});

// Each recent game as a small chart of Stockfish's eval from my side (pawns, capped at 5), blue above 0 and orange below.
dash.draw('recentGames', (el) => {
  const rows = CR.rowsOr(el, 'recent_games'); if (!rows) return;
  el.replaceChildren();
  const W = 120, H = 44, mid = H / 2;
  const said = {W: 'Won', L: 'Lost', D: 'Drew'};
  const how = {timeout: 'on time', checkmated: 'by mate', resigned: 'by resignation', abandoned: 'by abandonment',
    repetition: 'by repetition', stalemate: 'by stalemate', insufficient: 'on material', timevsinsufficient: 'on time vs material', agreed: 'by agreement'};
  rows.forEach((r) => {
    const u = CR.safeUrl(r.url);
    const box = document.createElement(u ? 'a' : 'div');
    box.className = 'cr-game cr-game-' + r.outcome;
    if (u) { box.href = u; box.target = '_blank'; box.rel = 'noopener'; }
    const result = `${said[r.outcome] || r.outcome} ${how[r.how] || ''}`.trim();
    box.title = `${result} as ${r.color} against ${r.opp_name} (${r.opp_rating}), ${r.moves} moves, ${CR.F.date(r.date)}`;
    const c = r.curve || [];
    const x = d3.scaleLinear().domain([0, Math.max(1, c.length - 1)]).range([1, W - 1]);
    const y = d3.scaleLinear().domain([-5, 5]).range([H - 2, 2]);
    const id = 'g' + String(r.uuid).replace(/[^a-z0-9]/gi, '').slice(0, 12);
    const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'none')
      .attr('role', 'img').attr('aria-label', `${result} against ${r.opp_name}, Stockfish's eval over the game`);
    const defs = svg.append('defs');
    defs.append('clipPath').attr('id', id + 'u').append('rect').attr('x', 0).attr('y', 0).attr('width', W).attr('height', mid);
    defs.append('clipPath').attr('id', id + 'd').append('rect').attr('x', 0).attr('y', mid).attr('width', W).attr('height', mid);
    const area = d3.area().x((v, i) => x(i)).y0(mid).y1((v) => y(v)).curve(d3.curveMonotoneX);
    svg.append('path').attr('d', area(c)).attr('clip-path', `url(#${id}u)`).style('fill', 'var(--c0)').attr('opacity', 0.55);
    svg.append('path').attr('d', area(c)).attr('clip-path', `url(#${id}d)`).style('fill', 'var(--c1)').attr('opacity', 0.55);
    svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', mid).attr('y2', mid).attr('class', 'cr-ref').attr('stroke-dasharray', '2 3')
      .attr('vector-effect', 'non-scaling-stroke');
    svg.append('path').attr('d', d3.line().x((v, i) => x(i)).y((v) => y(v)).curve(d3.curveMonotoneX)(c))
      .attr('fill', 'none').style('stroke', 'var(--ink)').attr('stroke-width', 1.3).attr('vector-effect', 'non-scaling-stroke').attr('opacity', 0.8);
    const t1 = document.createElement('div'); t1.className = 'cr-game-res'; t1.textContent = result; box.append(t1);
    const t2 = document.createElement('div'); t2.className = 'cr-game-opp'; t2.textContent = `${r.opp_name} (${r.opp_rating})`; box.append(t2);
    const t3 = document.createElement('div'); t3.className = 'cr-game-opp'; t3.textContent = `${CR.F.date(r.date).replace(/, \d{4}$/, '')}, ${CR.tcName(r.time_control)}`; box.append(t3);
    el.append(box);
  });
});

// ---------------------------------------------------------------- when I play best
dash.draw('when', (el) => {
  const rows = CR.rowsOr(el, 'when'); if (!rows) return;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const blocks = ['0-6', '6-9', '9-12', '12-15', '15-18', '18-21', '21-24'];
  const names = {'0-6': '12-6a', '6-9': '6-9a', '9-12': '9a-12p', '12-15': '12-3p', '15-18': '3-6p', '18-21': '6-9p', '21-24': '9p-12a'};
  const long = {'0-6': 'midnight to 6 am', '6-9': '6 to 9 am', '9-12': '9 am to noon', '12-15': 'noon to 3 pm', '15-18': '3 to 6 pm', '18-21': '6 to 9 pm', '21-24': '9 pm to midnight'};
  const MIN = 40, rowH = 32, top = 22;
  const height = top + days.length * rowH + 2;
  const {svg, w} = CR.svgIn(el, height, 'Score against the rating prediction by weekday and time of day');
  const lw = 38, cw = (w - lw) / blocks.length;
  const solid = rows.filter((r) => r.games >= MIN);
  const ext = Math.min(15, d3.max(solid, (r) => Math.abs(r.over_per100)) || 1);
  const tt = CR.tip(el);
  blocks.forEach((b, j) => svg.append('text').attr('class', 'cr-lab-muted').attr('x', lw + j * cw + cw / 2).attr('y', 12)
    .attr('text-anchor', 'middle').style('font-size', cw < 46 ? '10px' : '12px').text(names[b]));
  days.forEach((d, i) => {
    const cy = top + i * rowH;
    svg.append('text').attr('class', 'cr-lab').attr('x', 0).attr('y', cy + rowH / 2).attr('dy', '0.35em').text(d);
    blocks.forEach((b, j) => {
      const r = rows.find((q) => q.weekday === d && q.block === b);
      const x = lw + j * cw;
      const thin = !r || r.games < MIN;
      const v = r ? r.over_per100 : 0;
      svg.append('rect').attr('x', x + 1.5).attr('y', cy + 1.5).attr('width', Math.max(0, cw - 3)).attr('height', rowH - 3).attr('rx', 4)
        .style('fill', thin ? 'var(--muted-mark)' : v >= 0 ? 'var(--c0)' : 'var(--c1)')
        .attr('opacity', thin ? 0.25 : 0.18 + 0.82 * Math.min(1, Math.abs(v) / ext))
        .on('pointerenter pointermove', (ev) => tt.show(ev, r ? [[`${d}, ${long[b]}`, null],
          [`${CR.F.signed1(v)} per 100 games against my rating`, 'cr-muted'], [`Scored ${CR.F.pct0(r.score_pct)} in ${CR.F.int(r.games)} games`, 'cr-muted']]
          : [[`${d}, ${long[b]}`, null], ['No games', 'cr-muted']]))
        .on('pointerleave', () => tt.hide());
      if (r && cw > 30) svg.append('text').attr('class', 'cr-lab-on').attr('x', x + cw / 2).attr('y', cy + rowH / 2).attr('dy', '0.35em')
        .attr('text-anchor', 'middle').style('fill', 'var(--ink)').style('font-weight', 500).style('font-size', '11px')
        .attr('opacity', thin ? 0.55 : 0.9).text(CR.F.int(r.games));
    });
  });
});
