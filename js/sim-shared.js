/* Shared pieces for the figures of the simulation chapter (simulation.qmd).
   Needs D3, js/sim-core.js and js/mem-explore.js (the live formula strips).
   The figures reuse the MEM figure styles: each mount has the classes
   "mem-fig sim-fig", so the card, chips, steppers, sliders, formula strips,
   legend and play row look the same as in the MEM chapter. */
const SIM = (function () {
  'use strict';
  const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  const f0 = d3.format(',.0f'), f1 = d3.format(',.1f'), f2 = d3.format(',.2f'), f3 = d3.format('.3f');
  const minus = s => String(s).replace(/^-/, '−');
  const n0 = v => minus(f0(v)), n1 = v => minus(f1(v)), n2 = v => minus(f2(v)), n3 = v => minus(f3(v));
  const pc = (v, dp = 1) => minus((100 * v).toFixed(dp)) + '%';
  const sym = (b, sub, sup) => `<span class="sym">${b}${sup ? `<sup>${sup}</sup>` : ''}${sub ? `<sub>${sub}</sub>` : ''}</span>`;
  const ICON = {
    play: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.8v8.4L10.2 6z" fill="currentColor"/></svg>',
    skip: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2h3v8H2zM7 2h3v8H7z" fill="currentColor"/></svg>',
    stop: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5h7v7h-7z" fill="currentColor"/></svg>',
    dice: '<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="1.5" y="1.5" width="11" height="11" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="4.6" cy="4.6" r="1.1" fill="currentColor"/><circle cx="9.4" cy="9.4" r="1.1" fill="currentColor"/><circle cx="7" cy="7" r="1.1" fill="currentColor"/></svg>'
  };

  // the card: a heading row with a status pill, as in the MEM chapter
  function card(sel, title) {
    const root = d3.select(sel).classed('mem-fig', true).classed('sim-fig', true).classed('viz-card', true).html('');
    const head = root.append('div').attr('class', 'viz-head');
    head.append('h3').attr('class', 'viz-title').text(title);
    const st = head.append('span').attr('class', 'viz-status');
    st.append('span').attr('class', 'dot'); const lab = st.append('span');
    return { root, status: (html, state) => { st.attr('data-state', state || 'ok'); lab.html(html); } };
  }
  // a value with - and + buttons
  function stepper(parent, key, desc, get, set, lim, step, fmt) {
    const p = parent.append('div').attr('class', 'param');
    p.append('span').attr('class', 'k').html(key);
    const dec = p.append('button').attr('class', 'step').attr('type', 'button').attr('aria-label', 'decrease ' + (desc || '')).text('−');
    const val = p.append('span').attr('class', 'v').attr('aria-live', 'polite');
    const inc = p.append('button').attr('class', 'step').attr('type', 'button').attr('aria-label', 'increase ' + (desc || '')).text('+');
    const d = p.append('span').attr('class', 'd');
    const clamp = v => Math.max(lim[0], Math.min(lim[1], Math.round(v / step) * step));
    dec.on('click', () => set(clamp(get() - step)));
    inc.on('click', () => set(clamp(get() + step)));
    return (dtext) => { const v = get(); val.text(fmt ? fmt(v) : v); dec.property('disabled', v <= lim[0] + 1e-9); inc.property('disabled', v >= lim[1] - 1e-9);
      d.html(dtext || desc || ''); };
  }
  // a slider with step buttons: drag for big changes, tap a button for one step
  function slider(parent, key, desc, get, set, lim, step, fmt) {
    const p = parent.append('div').attr('class', 'param slide');
    p.append('span').attr('class', 'k').html(key);
    const dec = p.append('button').attr('class', 'step').attr('type', 'button').attr('aria-label', 'decrease ' + desc).text('−');
    const rng = p.append('input').attr('class', 'rng').attr('type', 'range').attr('min', lim[0]).attr('max', lim[1]).attr('step', step).attr('aria-label', desc);
    const inc = p.append('button').attr('class', 'step').attr('type', 'button').attr('aria-label', 'increase ' + desc).text('+');
    const val = p.append('span').attr('class', 'v').attr('aria-live', 'polite');
    p.append('span').attr('class', 'd').html(desc);
    const clamp = v => +Math.max(lim[0], Math.min(lim[1], Math.round(v / step) * step)).toFixed(6);
    dec.on('click', () => set(clamp(get() - step)));
    inc.on('click', () => set(clamp(get() + step)));
    let raf = 0, pending = null;      // the range input can fire faster than a redraw: draw once per frame
    rng.on('input', function () { pending = clamp(+this.value); if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; if (pending !== get()) set(pending); }); });
    return () => { const v = get(); val.text(fmt ? fmt(v) : v); rng.property('value', v);
      dec.property('disabled', v <= lim[0] + 1e-9); inc.property('disabled', v >= lim[1] - 1e-9); };
  }
  // a group of chips, one of them pressed
  function chips(parent, label, items, get, set, aria) {
    const g = parent.append('div').attr('class', 'chips').attr('role', 'group').attr('aria-label', aria || label);
    if (label) g.append('span').attr('class', 'lab').html(label);
    const b = items.map(([v, html, title]) => g.append('button').attr('class', 'chip').attr('type', 'button').attr('title', title || null).html(html).on('click', () => set(v)));
    return () => b.forEach((x, q) => x.attr('aria-pressed', items[q][0] === get()));
  }
  function button(parent, html, onClick, cls) {
    return parent.append('button').attr('class', 'chip ' + (cls || '')).attr('type', 'button').html(html).on('click', onClick);
  }
  // the play row: a dark button and one line of narration
  function playRow(parent, onClick) {
    const row = parent.append('div').attr('class', 'play-row');
    const btn = row.append('button').attr('class', 'chip play').attr('type', 'button').on('click', onClick);
    const narr = row.append('span').attr('class', 'narr').attr('aria-live', 'polite');
    return { row, btn, narr, set: (icon, label) => btn.html(`${ICON[icon]}<span>${label}</span>`), say: html => narr.html(html) };
  }
  function legend(parent, items) {
    return parent.append('div').attr('class', 'legend').html(items.map(([sw, text]) => `<span>${sw}${text}</span>`).join(''));
  }
  const sw = (col, op, cls) => `<i class="sw ${cls || ''}" style="background:${col};${op != null ? `opacity:${op}` : ''}"></i>`;
  const swLine = (col, dash) => `<svg class="sw-curve" viewBox="0 0 22 12" aria-hidden="true"><path d="M1 6H21" stroke="${col}" stroke-width="2" stroke-dasharray="${dash || ''}" fill="none"/></svg>`;
  function watchWidth(node, fn) {
    let last = 0;
    const run = () => { const w = node.clientWidth; if (w && Math.abs(w - last) > 4) { last = w; fn(w); } };
    run();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(run).observe(node);
  }
  // on a touch screen a reading stays after the finger lifts; a tap outside the figure clears it
  function outsideTap(node, fn) {
    document.addEventListener('pointerdown', ev => { if (ev.pointerType !== 'mouse' && !node.contains(ev.target)) fn(); }, { passive: true });
  }
  // an svg drawn in pixels at the panel's width, so text keeps its size on a phone
  // the svg element is kept across redraws, so a pointer capture held on it survives a redraw
  function svg(panel, W, H, aria) {
    let s = panel.select(':scope > svg');
    if (s.empty()) { panel.html(''); s = panel.append('svg'); } else s.selectAll('*').remove();
    return s.attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', aria);
  }
  /* One pointer model for every chart: a mouse hovers; a finger taps, or drags sideways
     to scrub (the svg has touch-action: pan-y, so up and down still scroll the page). */
  function probe(svgSel, o) {
    const node = svgSel.node();
    let down = null;
    const at = ev => { const r = node.getBoundingClientRect(), vb = node.viewBox.baseVal, s = vb && vb.width && r.width ? vb.width / r.width : 1;
      return o.at((ev.clientX - r.left) * s, (ev.clientY - r.top) * s); };
    svgSel.on('pointermove.probe', ev => {
      if (ev.pointerType === 'mouse') { o.pick(at(ev)); return; }
      if (!down || ev.pointerId !== down.id) return;
      if (!down.moved && Math.abs(ev.clientX - down.x) < 6) return;
      down.moved = true; o.pick(at(ev));
    }).on('pointerdown.probe', ev => { if (ev.pointerType !== 'mouse') down = { id: ev.pointerId, x: ev.clientX, moved: false }; })
      .on('pointerup.probe', ev => { if (down && ev.pointerId === down.id && !down.moved) o.pick(at(ev)); down = null; })
      .on('pointercancel.probe', () => { down = null; })
      .on('pointerleave.probe', ev => { if (ev.pointerType === 'mouse') o.pick(null); });
  }
  // animation: requestAnimationFrame with a cubic ease; instant under reduced motion
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function tween(ms, f) {
    return new Promise(res => {
      if (reduce || ms <= 0) { f(1); res(); return; }
      const t0 = performance.now();
      const step = now => { const p = Math.max(0, Math.min(1, (now - t0) / ms)); f(ease(p)); if (p < 1) requestAnimationFrame(step); else res(); };
      requestAnimationFrame(step);
    });
  }
  const wait = ms => new Promise(res => setTimeout(res, reduce ? Math.min(ms, 400) : ms));
  // a round upper limit for an axis
  const niceMax = v => { if (!(v > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(v)));
    return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(m => m * p).find(m => m >= v - 1e-9); };
  // SVG text with subscripts written as _{...}
  function rich(t, s) {
    t.text('');
    const fs = parseFloat(getComputedStyle(t.node()).fontSize) || 12.5, dy = Math.round(fs * 0.28 * 10) / 10;
    let low = false;
    String(s).split(/(_\{[^}]*\})/).forEach(p => {
      if (!p) return;
      if (p.startsWith('_{')) { t.append('tspan').attr('dy', low ? 0 : dy).style('font-size', Math.max(10.5, fs * 0.8) + 'px').text(p.slice(2, -1)); low = true; }
      else { t.append('tspan').attr('dy', low ? -dy : 0).text(p); low = false; }
    });
    return t;
  }
  // y axis: light gridlines and numbers at the left
  function yAxis(g, y, x0, x1, ticks, fmt) {
    const tk = y.ticks(ticks || 4);
    tk.forEach(v => {
      g.append('line').attr('class', 'grid').attr('x1', x0).attr('x2', x1).attr('y1', y(v) + 0.5).attr('y2', y(v) + 0.5).attr('stroke', 'var(--rule)');
      g.append('text').attr('class', 'ax ax-end').attr('x', x0 - 6).attr('y', y(v)).attr('dominant-baseline', 'middle').text(fmt ? fmt(v) : n0(v));
    });
  }
  // labels at one side that must not overlap: nudge apart by at least gap px
  function dodge(items, gap, lo, hi) {
    const a = items.slice().sort((p, q) => p.y - q.y);
    for (let q = 1; q < a.length; q++) if (a[q].y - a[q - 1].y < gap) a[q].y = a[q - 1].y + gap;
    if (a.length && a[a.length - 1].y > hi) { a[a.length - 1].y = hi; for (let q = a.length - 2; q >= 0; q--) if (a[q + 1].y - a[q].y < gap) a[q].y = a[q + 1].y - gap; }
    if (a.length && a[0].y < lo) { a[0].y = lo; for (let q = 1; q < a.length; q++) if (a[q].y - a[q - 1].y < gap) a[q].y = a[q - 1].y + gap; }
    return items;
  }
  // a word in a rounded box on the chart (for "alarm", "onset", ...), kept inside [lo, hi]
  function tag(g, x, y, text, col, lo, hi, fill) {
    const t = g.append('text').attr('class', 'lab').attr('x', x).attr('y', y).attr('text-anchor', 'middle').attr('fill', col).text(text);
    const w = t.node().getComputedTextLength(), cx = Math.max(lo + w / 2 + 5, Math.min(hi - w / 2 - 5, x));
    t.attr('x', cx);
    g.insert('rect', () => t.node()).attr('x', cx - w / 2 - 5).attr('y', y - 12.5).attr('width', w + 10).attr('height', 17).attr('rx', 8.5)
      .attr('fill', fill || 'var(--bg)').attr('stroke', col).attr('stroke-width', 1.1);
    return t;
  }

  /* ---- drawing helpers of the step rows (G is the geometry of SIM.weekRows) ---- */
  // a line through the middle of weeks 1 to n
  const linePath = (G, vals, y, n) => { let p = ''; for (let t = 1; t <= n; t++) { if (!isFinite(vals[t])) continue; p += (p ? 'L' : 'M') + G.xc(t).toFixed(1) + ',' + y(vals[t]).toFixed(1); } return p; };
  // one path for all weekly bars; f(t) scales a bar while it grows, keep(t) picks the weeks
  function barsPath(G, vals, y, f, keep, base) {
    let p = ''; const y0 = y(0);
    for (let t = 1; t <= G.T; t++) { if (keep && !keep(t)) continue; const v = vals[t] * (f ? f(t) : 1); if (!(v > 0)) continue;
      const b0 = base ? y(base[t]) : y0;
      p += `M${G.x(t).toFixed(1)},${b0.toFixed(1)}V${(base ? y(base[t] + v) : y(v)).toFixed(1)}h${G.bw.toFixed(1)}V${b0.toFixed(1)}Z`; }
    return p;
  }
  // a polyline in data units, cut where it goes above the top of the axis: it leaves at the top
  // and comes back where the values do; null in pts breaks the line
  function polyTop(pts, y) {
    const top = y.domain()[1], P = (x, v) => `${x.toFixed(1)},${y(v).toFixed(1)}`;
    let p = '', pen = false, prev = null;
    for (const q of pts) {
      if (!q || !isFinite(q[1])) { pen = false; prev = null; continue; }
      if (prev) {
        const [x0, v0] = prev, [x, v] = q, xi = () => x0 + (x - x0) * (top - v0) / (v - v0);
        if (v0 <= top && v <= top) { p += (pen ? 'L' : `M${P(x0, v0)}L`) + P(x, v); pen = true; }
        else if (v0 <= top) { p += (pen ? 'L' : `M${P(x0, v0)}L`) + P(xi(), top); pen = false; }
        else if (v <= top) { p += `M${P(xi(), top)}L${P(x, v)}`; pen = true; }
        else pen = false;
      }
      prev = q;
    }
    return p;
  }
  // through the middle of weeks 1 to n, or as steps over whole weeks; keep(t) picks the weeks
  const lineTop = (G, vals, y, n, keep) => polyTop(d3.range(1, n + 1).map(t => (!keep || keep(t) ? [G.xc(t), vals[t]] : null)), y);
  const stepTop = (G, vals, y, n, keep, lead) => polyTop((lead || []).concat(...d3.range(1, n + 1).map(t => (!keep || keep(t) ? [[G.x(t), vals[t]], [G.x(t + 1), vals[t]]] : [null]))), y);
  // a strip of weekly marks under the axis (the truth, the hidden state)
  function stripPath(G, on, y0, h) {
    let p = ''; for (let t = 1; t <= G.T; t++) if (on[t]) p += `M${G.x(t).toFixed(1)},${y0}h${G.bw.toFixed(1)}v${h}h${(-G.bw).toFixed(1)}Z`;
    return p;
  }
  // the outline of the selected bar
  function outlineBar(g, x, y0, y1, w) {
    g.append('rect').attr('x', x - 1.5).attr('y', Math.min(y0, y1) - 1.5).attr('width', w + 3).attr('height', Math.abs(y0 - y1) + 1.5)
      .attr('fill', 'none').attr('stroke', 'var(--cobalt)').attr('stroke-width', 1.4).attr('rx', 1.5);
  }
  // a label at the selected week: right of the line if it fits, else left of it
  function pLabel(G, g, x, y, text, cls) {
    const t = g.append('text').attr('class', `lab ${cls || 'c'} halo`).attr('x', x + 7).attr('y', Math.max(G.top + 10, y)).text(text);
    if (x + 7 + t.node().getComputedTextLength() > G.W - G.R) t.attr('x', x - 7).attr('text-anchor', 'end');
    return t;
  }
  // the y axis of a row and its base line
  function rowAxis(g, y, G, r, ticks, fmt) {
    yAxis(g, y, G.L, G.W - G.R, ticks || 2, fmt);
    g.append('line').attr('class', 'base').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', G.yb(r) + 0.5).attr('y2', G.yb(r) + 0.5);
  }
  // a word in the left margin, beside a strip under the axis
  const stripLabel = (g, G, r, y, text) => g.append('text').attr('class', 'ax ax-end').attr('x', G.L - 6).attr('y', G.yb(r) + y).attr('dominant-baseline', 'middle').text(text);

  /* ---- controls of the step rows ---- */
  // a slider: its symbol, a track filled up to the thumb, the value in a pill, and a line under it.
  // o: { key, aria, min, max, step, get, set, fmt(v), valueText(v), desc(v) or string, ticks: [v], tickFmt(v) }
  function range(parent, o) {
    const p = parent.append('div').attr('class', 'sl');
    p.append('span').attr('class', 'sl-k').html(o.key);
    const w = p.append('div').attr('class', 'sl-w');
    const inp = w.append('input').attr('class', 'sl-in').attr('type', 'range').attr('min', o.min).attr('max', o.max).attr('step', o.step).attr('aria-label', o.aria);
    const frac = v => (o.max > o.min ? (v - o.min) / (o.max - o.min) : 0);
    if (o.ticks) {
      const tk = w.append('div').attr('class', 'sl-ticks').attr('aria-hidden', 'true');
      o.ticks.forEach(v => tk.append('span').attr('class', 'sl-t').style('--f', frac(v)).append('span').html(o.tickFmt ? o.tickFmt(v) : ''));
    }
    const val = p.append('output').attr('class', 'sl-v');
    const d = o.desc ? p.append('div').attr('class', 'sl-d') : null;
    const clamp = v => +Math.max(o.min, Math.min(o.max, Math.round((v - o.min) / o.step) * o.step + o.min)).toFixed(6);
    const paint = v => { inp.style('--p', (100 * frac(v)).toFixed(2) + '%'); val.html(o.fmt ? o.fmt(v) : v);
      inp.attr('aria-valuetext', o.valueText ? o.valueText(v) : null); };
    let raf = 0, pending = null;            // the input can fire faster than a redraw: draw once per frame
    inp.on('input', function () { pending = clamp(+this.value); paint(pending); if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; if (pending !== o.get()) o.set(pending); }); });
    return () => { const v = o.get(); inp.property('value', v); paint(v); if (d) d.html(typeof o.desc === 'function' ? o.desc(v) : o.desc); };
  }
  // a segmented control for a small choice; the arrow keys move between its buttons
  function seg(parent, o) {
    const g = parent.append('div').attr('class', 'segw');
    if (o.key) g.append('span').attr('class', 'sl-k').html(o.key);
    const s = g.append('div').attr('class', 'seg').attr('role', 'radiogroup').attr('aria-label', o.aria);
    const b = o.items.map(([v, html, title]) => s.append('button').attr('type', 'button').attr('role', 'radio').attr('class', 'seg-b')
      .attr('title', title || null).html(html).on('click', () => { if (v !== o.get()) o.set(v); }));
    s.on('keydown', ev => {
      const q = o.items.findIndex(it => it[0] === o.get()), step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      if (!step) return;
      ev.preventDefault();
      const nq = Math.max(0, Math.min(o.items.length - 1, q + step));
      if (nq !== q) { o.set(o.items[nq][0]); b[nq].node().focus(); }
    });
    const d = o.desc ? g.append('div').attr('class', 'sl-d') : null;
    return () => { b.forEach((x, q) => { const on = o.items[q][0] === o.get(); x.attr('aria-checked', on).attr('tabindex', on ? 0 : -1).classed('on', on); });
      if (d) d.html(typeof o.desc === 'function' ? o.desc(o.get()) : o.desc); };
  }

  /* ---- step rows: a figure built as one row per step of a method ----
     Each row: its number and title, the formula strip with a live line that works the
     formula for the selected week, the controls of that step, then its plot. The rows
     share the week axis and one selected week, the blue line. A mouse hovers to preview a
     week and clicks to keep it; a finger taps, or drags sideways to scrub; the arrow keys
     move the week when the rows have focus. Show how adds the rows in order.
     cfg: { card, ex, T, rows: [spec], say(stage), newDraw(), dur: [ms per row], L, R, ticks(G), geom(G) }
     spec: { title, lines, live(w), controls(div), h(small) or h, bot, tickDy, ticks: false,
             axis(r, g, G), draw(r, ctx), probe(r, ctx), aria } */
  function weekRows(cfg) {
    const { card, ex, T } = cfg;
    const S = { week: cfg.week || 1, hover: null, pinned: false, stage: 99, prog: 1, run: 0, playing: false, played: false, focus: null };
    const cur = () => S.hover || S.week;
    const pr = playRow(card.root, () => (S.playing ? finish(false) : play()));
    if (cfg.newDraw) button(pr.row, `${ICON.dice}<span>New draw</span>`, cfg.newDraw, 'dice');
    const box = card.root.append('div').attr('class', 'srows').attr('tabindex', 0).attr('role', 'group')
      .attr('aria-label', 'The steps. The selected week is marked in every row; use the left and right arrow keys to move it.');
    const rows = [null];
    cfg.rows.forEach((sp, q) => {
      const row = box.append('div').attr('class', 'srow');
      const txt = row.append('div').attr('class', 'srow-txt');
      txt.append('div').attr('class', 'srow-h').html(`<span class="srow-n">${q + 1}</span><span>${sp.title}</span>`);
      const strip = ex.strip(txt, sp.lines, () => sp.live(cur()));
      if (sp.controls) sp.controls(row.append('div').attr('class', 'srow-ctl'));
      const panel = row.append('div').attr('class', 'panel');
      rows.push({ sp, row, strip, panel, svg: null, gA: null, gM: null, gP: null, gL: null });
    });
    const n = rows.length - 1;
    const vis = r => (r < S.stage ? 1 : r === S.stage ? S.prog : 0);
    let G = null;
    function geom() {
      const W = Math.max(280, rows[1].panel.node().clientWidth), small = W < 420;
      const L = cfg.L || 36, R = cfg.R || 8, top = 12, cw = (W - L - R) / T;
      G = { W, L, R, top, cw, small, T, x: t => L + (t - 1) * cw, xc: t => L + (t - 0.5) * cw,
            H: r => (typeof rows[r].sp.h === 'function' ? rows[r].sp.h(small) : rows[r].sp.h), bot: r => rows[r].sp.bot || 22 };
      G.yb = r => G.H(r) - G.bot(r);
      G.bw = Math.max(1, cw - (cw > 4 ? 1 : 0.5));             // the width of a weekly bar
      if (cfg.geom) cfg.geom(G);
    }
    const weekAt = px => (px < G.L - 8 || px > G.W - G.R + 8 ? null : Math.max(1, Math.min(T, Math.floor((px - G.L) / G.cw) + 1)));
    const tickY = r => G.yb(r) + (rows[r].sp.tickDy || 15);
    // a week number under the axis, kept inside the plot at both ends
    function weekLabel(g, t, r, cls) {
      const e = g.append('text').attr('class', `ax ax-mid ${cls}`).attr('x', G.xc(t)).attr('y', tickY(r)).text(t);
      const hw = e.node().getComputedTextLength() / 2;
      e.attr('x', Math.max(G.L + hw, Math.min(G.W - G.R - hw, G.xc(t))));
      return e;
    }
    function weekTicks(r) {
      if (rows[r].sp.ticks === false) return;
      const g = rows[r].gA, w = cur();
      g.selectAll('.wk-t').remove();
      (cfg.ticks ? cfg.ticks(G) : [1, T]).forEach(t => { if (Math.abs(G.xc(t) - G.xc(w)) < 20 && vis(r) > 0) return; weekLabel(g, t, r, 'wk-t'); });
    }
    function frame(r) {
      const rw = rows[r];
      rw.svg = svg(rw.panel, G.W, G.H(r), rw.sp.aria || rw.sp.title);
      rw.gA = rw.svg.append('g');
      if (rw.sp.axis) rw.sp.axis(r, rw.gA, G);
      weekTicks(r);
      rw.gM = rw.svg.append('g'); rw.gP = rw.svg.append('g'); rw.gL = rw.svg.append('g');
      wire(rw.svg);
    }
    function drawMarks(r) {
      const rw = rows[r], v = vis(r);
      rw.gM.selectAll('*').remove(); rw.gL.selectAll('*').remove();
      if (v > 0) rw.sp.draw(r, { g: rw.gM, gL: rw.gL, v, G, w: cur() });
      applyFocus();
    }
    function drawProbe(r) {
      const rw = rows[r], v = vis(r), w = cur(), xc = G.xc(w);
      rw.gP.selectAll('*').remove();
      rw.gL.selectChildren().style('display', null);
      if (v <= 0) return;
      rw.gP.append('line').attr('x1', xc).attr('x2', xc).attr('y1', G.top - 6).attr('y2', G.yb(r)).attr('stroke', 'var(--cobalt)').attr('stroke-width', 1.5).attr('opacity', .8);
      if (rw.sp.ticks !== false) {
        // the week numbers that the selected week's number would cover step aside
        const sb = weekLabel(rw.gP, w, r, 'wk-s').node().getBBox();
        rw.gA.selectAll('.wk-t').style('display', function () { const b = this.getBBox(); return b.x < sb.x + sb.width + 5 && sb.x < b.x + b.width + 5 ? 'none' : null; });
      }
      if (v >= 1 && rw.sp.probe) rw.sp.probe(r, { g: rw.gP, w, G });
      // a fixed label that the label of the selected week would cover steps aside
      const boxes = rw.gP.selectAll('text:not(.wk-s)').nodes().map(t => t.getBBox());
      if (boxes.length) rw.gL.selectChildren().each(function () {
        if (this.style.display === 'none') return;
        const b = this.getBBox();
        if (boxes.some(l => b.x < l.x + l.width + 2 && l.x < b.x + b.width + 2 && b.y < l.y + l.height && l.y < b.y + b.height)) this.style.display = 'none';
      });
    }
    function drawAll() { geom(); for (let r = 1; r <= n; r++) { frame(r); drawMarks(r); drawProbe(r); } }
    // a symbol in focus keeps its marks and dims the rest; a symbol with no marks dims nothing
    function applyFocus() {
      const f = S.focus; let any = false;
      box.selectAll('.dimmable').classed('keep', function () { const k = !!f && (this.dataset.k || '').split(' ').includes(f); any = any || k; return k; });
      box.classed('focusing', any);
    }
    // a new selected week: only the probes, the week numbers and the live lines change
    let raf = 0, hold = null;
    function redrawWeek() {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; for (let r = 1; r <= n; r++) { weekTicks(r); drawProbe(r); } ex.refresh(); holdReads(); });
    }
    // while the pointer scrubs the weeks, a live line may grow but not shrink, so the plots do not jump under it
    function holdReads() {
      if (!hold) return;
      for (let r = 1; r <= n; r++) { const nd = rows[r].strip.read.node(), h = nd.offsetHeight;
        if (h < (hold[r] || 0)) nd.style.minHeight = hold[r] + 'px'; else hold[r] = h; }
    }
    function release() { if (!hold) return; hold = null; for (let r = 1; r <= n; r++) rows[r].strip.read.node().style.minHeight = ''; }
    function hover(w) { if (w === S.hover) return; if (w && !hold) hold = []; S.hover = w; redrawWeek(); }
    function pin(w) { if (!w) return; S.week = w; S.pinned = true; S.hover = null; redrawWeek(); }
    function wire(svgSel) {
      const node = svgSel.node();
      let down = null;
      const wk = ev => { const rc = node.getBoundingClientRect(), vb = node.viewBox.baseVal, s = vb && vb.width && rc.width ? vb.width / rc.width : 1;
        return weekAt((ev.clientX - rc.left) * s); };
      svgSel.on('pointermove', ev => {
        if (ev.pointerType === 'mouse') { hover(wk(ev)); return; }
        if (!down || ev.pointerId !== down.id) return;
        if (!down.moved && Math.abs(ev.clientX - down.x) < 6) return;
        if (!down.moved && !hold) hold = [];
        down.moved = true; pin(wk(ev));
      }).on('pointerdown', ev => { if (ev.pointerType !== 'mouse') down = { id: ev.pointerId, x: ev.clientX, moved: false }; })
        .on('pointerup pointercancel', () => { if (down && down.moved) setTimeout(release, 0); down = null; })
        .on('pointerleave', ev => { if (ev.pointerType === 'mouse') hover(null); })
        .on('click', ev => pin(wk(ev)));
    }
    box.on('pointerleave', ev => { if (ev.pointerType === 'mouse') release(); });
    box.on('keydown', ev => {
      const step = { ArrowLeft: -1, ArrowRight: 1, PageDown: -13, PageUp: 13 }[ev.key];
      if (step) { ev.preventDefault(); pin(Math.max(1, Math.min(T, S.week + step))); }
      else if (ev.key === 'Home') { ev.preventDefault(); pin(1); }
      else if (ev.key === 'End') { ev.preventDefault(); pin(T); }
    });
    // Show how: the rows are added in order
    function syncRows() { for (let r = 1; r <= n; r++) rows[r].row.classed('off', S.playing && r > S.stage).classed('now', S.playing && r === S.stage); }
    const syncPlay = () => (S.playing ? pr.set('skip', 'Skip to the end') : pr.set('play', S.played ? 'Show again' : 'Show how'));
    async function play() {
      const id = ++S.run;
      S.playing = true; S.played = true; ex.reset(); syncPlay();
      for (let r = 1; r <= n; r++) {
        S.stage = r; S.prog = 0; syncRows(); drawAll(); pr.say(cfg.say(r));
        const ms = cfg.dur ? cfg.dur[r - 1] : 1500;
        await tween(ms, q => { if (id !== S.run) return; const first = !S.prog; S.prog = q; drawMarks(r); if (first) weekTicks(r); drawProbe(r); });
        if (id !== S.run) return;
        await wait(r === n ? 600 : 1100);
        if (id !== S.run) return;
      }
      finish(true);
    }
    function finish(done) {
      S.run++; S.playing = false; S.stage = 99; S.prog = 1;
      syncRows(); drawAll(); syncPlay(); pr.say(cfg.say(done ? 'done' : 'idle'));
    }
    // new data: stop a run of Show how, move to the figure's own week unless one was chosen, draw again
    function refresh(defWeek) {
      if (S.playing) { S.run++; S.playing = false; S.stage = 99; S.prog = 1; syncRows(); syncPlay(); pr.say(cfg.say('idle')); }
      if (!S.pinned && defWeek) S.week = defWeek;
      S.week = Math.max(1, Math.min(T, S.week));
      if (rows[1].panel.node().clientWidth) drawAll();
      ex.refresh();
    }
    function focus(k) { S.focus = k; applyFocus(); }
    syncPlay(); pr.say(cfg.say('idle'));
    watchWidth(box.node(), () => drawAll());
    outsideTap(card.root.node(), () => ex.reset());
    return { S, rows, cur, vis, refresh, focus, drawAll, get G() { return G; } };
  }

  return { reduce, f0, f1, f2, f3, n0, n1, n2, n3, pc, minus, sym, ICON, card, stepper, slider, chips, button, playRow, legend, sw, swLine,
           watchWidth, outsideTap, svg, probe, tween, wait, niceMax, rich, yAxis, dodge, tag, ease,
           range, seg, weekRows, linePath, polyTop, lineTop, stepTop, barsPath, stripPath, outlineBar, pLabel, rowAxis, stripLabel };
})();
