/* Figure 6: season resampling, the design of Bracher and Littek (2025), built in three steps.
   1 the pool of past seasons; 2 a draw of m of them, with replacement (a seasonal block
   bootstrap): the past seasons a method is given; 3 the truth: the level of every season of
   the pool, from the place of its peak among all the peaks. Nothing is added to the data, so
   no week has a truth. The pool is simulated for the figure (40 seasons of 33 weeks, scaled
   so that the mean peak is 100); the study used real data. The rows follow one season:
   point at it in any row. */
(function () {
  'use strict';
  const mount = document.querySelector('#viz-sim-resample');
  if (!mount) return;
  const C = SIMCORE, { sym } = SIM, M = 40, MMAX = 15;
  const ALPHA = ['0.4', '0.9', '0.975'];
  const LEVEL = ['low', 'medium', 'high', 'very high'];
  const LCOL = [['var(--inactive)', 1], ['var(--amber)', .45], ['var(--amber)', .9], ['var(--amberInk)', 1]];
  const CUTDASH = ['2 3', '6 4', null];
  const tr = (v, dp) => SIM.minus(String(+(+v).toFixed(dp) || 0));
  const rnd = (v, dp) => +(+v).toFixed(dp) || 0;
  const plural = (n, a, b) => (n === 1 ? a : b);
  const ord = k => `${k}${k % 100 >= 11 && k % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] || 'th'}`;
  const clamp01 = v => Math.max(0, Math.min(1, v));

  /* ---- the pool, at the rounding the figure shows (1 decimal), and its truth ---- */
  const pool = C.seasonPool(M, 2026).map(s => { const x = s.x.map(v => rnd(v, 1)), peak = d3.max(x);
    return { j: s.j, x, peak, pw: x.indexOf(peak) + 1 }; });
  const cuts = C.trueCuts(pool), truth = C.trueLevels(pool);
  const rankOf = j => 1 + pool.filter(s => s.peak > pool[j].peak).length;
  const nAbove = cuts.map(c => pool.filter(s => s.peak > c).length);
  const nLev = l => truth.filter(v => v === l).length;

  const state = { m: 5, seed: 1 };
  let D = null;
  function deal() {
    const u = C.rng(9000 + state.seed * 131), pick15 = [];
    for (let i = 0; i < MMAX; i++) pick15.push(Math.floor(u() * M));     // the first m are used, so a larger m adds seasons
    D = { pick: pick15.slice(0, state.m) };
  }
  deal();
  const S = { sel: pool.reduce((a, s, j) => (s.peak > pool[a].peak ? j : a), 0), hover: null, stage: 99, prog: 1, run: 0, playing: false, played: false, focus: null };
  const cur = () => (S.hover != null ? S.hover : S.sel);

  const card = SIM.card(mount, 'How the data are made: season resampling');
  const L_ = String.raw;
  const ex = EXPL.create({
    terms: {
      peak: { aria: 'the peak of a season', desc: () => `peak<sub>j</sub>: the highest weekly value of season ${sym('j')}, the dot on each card. The pool is scaled so that the mean of the ${M} peaks is 100.` },
      m: { aria: 'm, the number of seasons drawn', desc: () => `${sym('m')} = <b>${state.m}</b>: the number of past seasons drawn from the pool, at random and with replacement, so a season can be drawn twice. They are the past seasons a method is given. Bracher and Littek used ${sym('m')} = 5 to 15.` },
      c: { aria: 'c alpha, the cuts of the truth', desc: () => `${sym('c', 'α')}: the α quantile of the ${M} peaks, the peak in place ⌈${M}α⌉ from the bottom: the ${ord(Math.ceil(0.4 * M))}, ${ord(Math.ceil(0.9 * M))} and ${ord(Math.ceil(0.975 * M))} (${cuts.map(v => tr(v, 1)).join(', ')}). So ${nAbove[0]}, ${nAbove[1]} and ${nAbove[2]} of the ${M} peaks are above them: 60%, 10% and 2.5%.` },
      level: { aria: 'the true level of a season', desc: () => `The true level of a season: low up to ${sym('c', '0.4')}, medium up to ${sym('c', '0.9')}, high up to ${sym('c', '0.975')}, very high above. Here ${LEVEL.map((l, q) => `${nLev(q)} ${l}`).join(', ')}. It is a truth per season, not per week.` }
    },
    onFocus: k => { S.focus = k; applyFocus(); }
  });

  const LIVE = [null,
    j => { const s = pool[j], k = rankOf(j); return `Season <b>${j + 1}</b>: its peak is <b>${tr(s.peak, 1)}</b>, in week ${s.pw}, the ${k === 1 ? '' : ord(k) + ' '}highest of the ${M} peaks.`; },
    j => { const k = D.pick.filter(v => v === j).length, cnt = d3.rollup(D.pick, v => v.length, v => v), twice = [...cnt].filter(x => x[1] > 1).map(x => x[0] + 1);
      return `The draw: seasons ${D.pick.map(v => v + 1).join(', ')}. ${twice.length ? `Season ${twice.join(' and ')} ${twice.length > 1 ? 'are' : 'is'} drawn more than once. ` : ''}Season ${j + 1} is ${k ? (k === 1 ? 'drawn once' : `drawn ${k} times`) : 'not drawn'}.`; },
    j => { const p = pool[j].peak, l = truth[j], c = q => `${sym('c', ALPHA[q])} = ${tr(cuts[q], 1)}`;
      const why = l === 3 ? `above ${c(2)}` : l === 0 ? `not above ${c(0)}` : `above ${c(l - 1)} but not above ${c(l)}`;
      return `Season ${j + 1}: its peak ${tr(p, 1)} is ${why}, so its true level is <b>${LEVEL[l]}</b>.`; }
  ];
  const LINES = [null,
    [{ tex: L_`x_{j,t}\text{: week } t \text{ of season } j` },
     { tex: L_`\class{t-peak}{\text{peak}_j} = \max_t\, x_{j,t}` },
     { tex: L_`j = 1, \ldots, 40,\ \ t = 1, \ldots, 33`, muted: true },
     { tex: L_`\text{scaled so that the mean peak is } 100`, muted: true }],
    [{ tex: L_`J_1, \ldots, J_{\class{t-m}{m}} \sim \operatorname{U}\{1, \ldots, 40\}` },
     { tex: L_`\text{drawn with replacement}`, muted: true }],
    [{ tex: L_`\class{t-c}{c_\alpha}\text{: the } \alpha \text{ quantile of the 40 peaks}` },
     { tex: L_`\class{t-level}{\text{level}_j}\text{: peak}_j \text{ against the } c_\alpha` },
     { tex: L_`\alpha = 0.4,\ 0.9,\ 0.975`, muted: true }]
  ];

  /* ---- layout ---- */
  const pr = SIM.playRow(card.root, () => (S.playing ? finish(false) : play()));
  SIM.button(pr.row, `${SIM.ICON.dice}<span>New draw</span>`, () => { state.seed++; deal(); fresh(); }, 'dice');
  const box = card.root.append('div').attr('class', 'srows').attr('tabindex', 0).attr('role', 'group')
    .attr('aria-label', 'The steps. The selected season is marked in every row; use the left and right arrow keys to move to another season.');
  let G = null, syncM = null;
  const rows = [null];
  function geom() {
    const W = Math.max(280, rows[1].panel.node().clientWidth), small = W < 420;
    G = { W, small, L: 46, R: 10, top: 10 };
    // step 1: the pool as cards; step 2: the drawn seasons as cards
    G.cols = small ? 8 : 10; G.gap = small ? 3 : 4;
    G.cw = (W - (G.cols - 1) * G.gap) / G.cols; G.ch = small ? 30 : 36;
    G.per = small ? 8 : 15; G.sw = Math.min(64, (W - (G.per - 1) * G.gap) / G.per); G.sh = small ? 36 : 42;
    // step 3: the peaks on a log axis
    G.X = d3.scaleLog().domain([d3.min(pool, s => s.peak) / 1.15, d3.max(pool, s => s.peak) * 1.12]).range([G.L, W - G.R]);
    G.ymax = d3.max(pool, s => s.peak);
  }
  const H = [null, () => Math.ceil(M / G.cols) * (G.ch + G.gap), () => Math.ceil(state.m / G.per) * (G.sh + G.gap), () => 140];
  // a small sparkline of a season inside a card, with its peak
  function spark(g, s, x0, y0, w, h, col, width, dot) {
    const sx = d3.scaleLinear().domain([1, 33]).range([x0 + 3, x0 + w - 3]), sy = d3.scaleLinear().domain([0, G.ymax]).range([y0 + h - 4, y0 + 13]);
    g.append('path').attr('d', d3.line().x((v, q) => sx(q + 1)).y(v => sy(v))(s.x)).attr('fill', 'none').attr('stroke', col).attr('stroke-width', width).attr('stroke-linejoin', 'round');
    g.append('circle').attr('cx', sx(s.pw)).attr('cy', sy(s.peak)).attr('r', 2.3).attr('fill', dot);
  }
  function cardAt(g, x, y, w, h, s, j, fill) {
    g.append('rect').attr('x', x + 0.5).attr('y', y + 0.5).attr('width', w - 1).attr('height', h - 1).attr('rx', 5).attr('fill', fill).attr('stroke', 'var(--rule2)');
    g.append('text').attr('class', 'ax').attr('x', x + 4).attr('y', y + 11).style('font-size', '11px').text(j + 1);
    spark(g, s, x, y, w, h, 'var(--tealInk)', 1.2, 'var(--amber)');
  }
  function selCard(g, x, y, w, h, s, j) {
    g.append('rect').attr('x', x + 0.5).attr('y', y + 0.5).attr('width', w - 1).attr('height', h - 1).attr('rx', 5).attr('fill', 'var(--bg)');
    g.append('rect').attr('x', x + 0.5).attr('y', y + 0.5).attr('width', w - 1).attr('height', h - 1).attr('rx', 5).attr('fill', 'var(--cobaltFaint)').attr('stroke', 'var(--cobalt)').attr('stroke-width', 2);
    g.append('text').attr('class', 'ax').attr('x', x + 4).attr('y', y + 11).style('font-size', '11px').attr('fill', 'var(--cobalt)').style('font-weight', 700).text(j + 1);
    spark(g, s, x, y, w, h, 'var(--cobalt)', 1.6, 'var(--cobalt)');
  }
  const cardXY = j => [(j % G.cols) * (G.cw + G.gap), Math.floor(j / G.cols) * (G.ch + G.gap)];
  const slotXY = i => [(i % G.per) * (G.sw + G.gap), Math.floor(i / G.per) * (G.sh + G.gap)];
  // dots that would overlap are stacked upward
  function stack(xs, r) {
    const lev = [], idx = xs.map((x, i) => i).sort((a, b) => xs[a] - xs[b]), out = new Array(xs.length);
    idx.forEach(i => { let k = 0; while (lev[k] != null && xs[i] - lev[k] < 2 * r + 0.6) k++; lev[k] = xs[i]; out[i] = k; });
    return out;
  }
  const yb3 = () => H[3]() - 44;

  const ROWS = [
    { title: 'The pool of past seasons', aria: `The ${M} seasons of the pool, as small cards`,
      draw: (r, { g, v }) => {
        pool.forEach((s, j) => { const op = clamp01(v * M * 1.2 - j); if (op <= 0) return; const [x, y] = cardXY(j);
          cardAt(g.append('g').attr('class', 'dimmable').attr('data-k', 'peak').attr('opacity', op), x, y, G.cw, G.ch, s, j, 'var(--bg)'); });
      },
      probe: (r, { g, j }) => { const [x, y] = cardXY(j); selCard(g, x, y, G.cw, G.ch, pool[j], j); },
      hit: (px, py) => { const c = Math.floor(px / (G.cw + G.gap)), rw = Math.floor(py / (G.ch + G.gap)), j = rw * G.cols + c; return c >= 0 && c < G.cols && j >= 0 && j < M ? j : null; } },
    { title: 'Draw m seasons, with replacement', aria: 'The seasons of this draw, as cards',
      controls: div => {
        syncM = SIM.range(div, { key: sym('m'), aria: 'm, the number of seasons drawn', min: 5, max: MMAX, step: 1, get: () => state.m, set: v => { state.m = v; deal(); fresh(); },
          ticks: [5, 10, 15], tickFmt: v => v, fmt: v => `m = ${v}`, desc: v => `${v} past seasons, drawn from the ${M}` });
      },
      draw: (r, { g, v }) => {
        D.pick.forEach((j, i) => { const op = clamp01(v * state.m * 1.15 - i); if (op <= 0) return; const [x, y] = slotXY(i);
          cardAt(g.append('g').attr('class', 'dimmable').attr('data-k', 'm').attr('opacity', op), x, y, G.sw, G.sh, pool[j], j, 'var(--surf)'); });
      },
      probe: (r, { g, j }) => D.pick.forEach((p, i) => { if (p !== j) return; const [x, y] = slotXY(i); selCard(g, x, y, G.sw, G.sh, pool[j], j); }),
      hit: (px, py) => { const c = Math.floor(px / (G.sw + G.gap)), rw = Math.floor(py / (G.sh + G.gap)), i = rw * G.per + c; return c >= 0 && c < G.per && i >= 0 && i < state.m ? D.pick[i] : null; } },
    { title: 'The truth: the level of every season', aria: 'The 40 peaks of the pool on a log axis, coloured by their true level, with the cuts between the levels and the levels as a strip under the axis',
      draw: (r, { g, gL, v }) => {
        const yb = yb3(), rad = G.small ? 3 : 3.6, xs = pool.map(s => G.X(s.peak)), lv = stack(xs, rad);
        g.append('line').attr('class', 'base').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', yb + 0.5).attr('y2', yb + 0.5);
        [10, 20, 50, 100, 200, 500].filter(t => t >= G.X.domain()[0] && t <= G.X.domain()[1]).forEach(t => {
          g.append('line').attr('x1', G.X(t)).attr('x2', G.X(t)).attr('y1', yb).attr('y2', yb + 4).attr('stroke', 'var(--inactive)');
          g.append('text').attr('class', 'ax ax-mid').attr('x', G.X(t)).attr('y', yb + 34).text(t); });
        g.append('text').attr('class', 'ax ax-end').attr('x', G.L - 5).attr('y', yb + 12).attr('dominant-baseline', 'middle').text('level');
        D.peakX = xs; D.peakY = lv.map(k => yb - rad - 1.5 - k * (2 * rad + 0.8));
        const a1 = clamp01(v / 0.6), a2 = clamp01((v - 0.6) / 0.4), drawn = new Set(D.pick);
        pool.forEach((s, j) => { if (j / M >= a1 * 1.0001) return; const c = LCOL[truth[j]];
          g.append('circle').attr('class', 'dimmable').attr('data-k', 'level peak').attr('cx', xs[j]).attr('cy', D.peakY[j]).attr('r', rad)
            .attr('fill', c[0]).attr('fill-opacity', c[1]).attr('stroke', drawn.has(j) ? 'var(--head)' : 'var(--bg)').attr('stroke-width', drawn.has(j) ? 1.5 : 0.8); });
        if (a2 <= 0) return;
        // the cuts, and the levels between them as a strip under the axis
        const sg = g.append('g').attr('opacity', a2), [d0, d1] = G.X.domain(), edges = [d0].concat(cuts, [d1]);
        cuts.forEach((c, l) => sg.append('line').attr('class', 'dimmable').attr('data-k', 'c').attr('x1', G.X(c)).attr('x2', G.X(c)).attr('y1', 20).attr('y2', yb)
          .attr('stroke', l === 2 ? 'var(--amberInk)' : 'var(--amber)').attr('stroke-width', 1.8).attr('stroke-dasharray', CUTDASH[l]));
        for (let l = 0; l < 4; l++) { const a = G.X(edges[l]), b = G.X(edges[l + 1]);
          sg.append('rect').attr('class', 'dimmable').attr('data-k', 'level').attr('x', a).attr('y', yb + 8).attr('width', Math.max(0, b - a)).attr('height', 8).attr('fill', LCOL[l][0]).attr('opacity', LCOL[l][1]); }
        if (a2 < 1) return;
        // the labels of the cuts, in up to two lines so that they do not overlap
        const used = [];
        cuts.forEach(c => { const t = gL.append('text').attr('class', 'lab am halo dimmable').attr('data-k', 'c').attr('text-anchor', 'middle').text(tr(c, 1));
          const w = t.node().getComputedTextLength(), x = Math.max(G.L + w / 2, Math.min(G.W - G.R - w / 2, G.X(c))), a = x - w / 2 - 3, b = x + w / 2 + 3;
          let row = 0; while (used.some(u => u.row === row && !(b < u.a || a > u.b))) row++; used.push({ a, b, row });
          t.attr('x', x).attr('y', 11 + row * 15); });
      },
      probe: (r, { g, j }) => { if (!D.peakX) return; const rad = G.small ? 3 : 3.6, x = D.peakX[j], y = D.peakY[j], yb = yb3();
        g.append('line').attr('x1', x).attr('x2', x).attr('y1', y + rad + 1).attr('y2', yb + 16).attr('stroke', 'var(--cobalt)').attr('stroke-width', 1.4);
        g.append('circle').attr('cx', x).attr('cy', y).attr('r', rad + 3).attr('fill', 'none').attr('stroke', 'var(--cobalt)').attr('stroke-width', 2);
        SIM.pLabel(G, g, x, y - rad - 6, `${tr(pool[j].peak, 1)}: ${LEVEL[truth[j]]}`); },
      hit: (px, py) => { if (!D.peakX) return null; let best = null, bd = 9; D.peakX.forEach((x, i) => { const d = Math.hypot(x - px, D.peakY[i] - py); if (d < bd) { bd = d; best = i; } }); return best; } }
  ];

  /* ---- the rows (after SIM.weekRows, with a season in place of a week) ---- */
  ROWS.forEach((sp, q) => {
    const row = box.append('div').attr('class', 'srow'), txt = row.append('div').attr('class', 'srow-txt');
    txt.append('div').attr('class', 'srow-h').html(`<span class="srow-n">${q + 1}</span><span>${sp.title}</span>`);
    const strip = ex.strip(txt, LINES[q + 1], () => LIVE[q + 1](cur()));
    if (sp.controls) sp.controls(row.append('div').attr('class', 'srow-ctl'));
    rows.push({ sp, row, strip, panel: row.append('div').attr('class', 'panel'), svg: null, gM: null, gP: null, gL: null });
  });
  const n = ROWS.length;
  const vis = r => (r < S.stage ? 1 : r === S.stage ? S.prog : 0);
  function frame(r) {
    const rw = rows[r];
    rw.svg = SIM.svg(rw.panel, G.W, H[r](), rw.sp.aria);
    rw.gM = rw.svg.append('g'); rw.gP = rw.svg.append('g'); rw.gL = rw.svg.append('g');
    if (rw.sp.hit) wire(rw.svg, rw.sp.hit);
  }
  function drawMarks(r) { const rw = rows[r], v = vis(r); rw.gM.selectAll('*').remove(); rw.gL.selectAll('*').remove(); if (v > 0) rw.sp.draw(r, { g: rw.gM, gL: rw.gL, v }); applyFocus(); }
  function drawProbe(r) {
    const rw = rows[r]; rw.gP.selectAll('*').remove(); rw.gL.selectChildren().style('display', null);
    if (vis(r) < 1 || !rw.sp.probe) return;
    rw.sp.probe(r, { g: rw.gP, j: cur() });
    // a fixed label that the label of the selected season would cover steps aside
    const boxes = rw.gP.selectAll('text').nodes().map(t => t.getBBox());
    if (boxes.length) rw.gL.selectChildren().each(function () { const b = this.getBBox();
      if (boxes.some(l => b.x < l.x + l.width + 2 && l.x < b.x + b.width + 2 && b.y < l.y + l.height && l.y < b.y + b.height)) this.style.display = 'none'; });
  }
  function drawAll() { geom(); for (let r = 1; r <= n; r++) { frame(r); drawMarks(r); drawProbe(r); } }
  function applyFocus() {
    const f = S.focus; let any = false;
    box.selectAll('.dimmable').classed('keep', function () { const k = !!f && (this.dataset.k || '').split(' ').includes(f); any = any || k; return k; });
    box.classed('focusing', any);
  }
  let raf = 0, hold = null;
  function redrawSel() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; for (let r = 1; r <= n; r++) drawProbe(r); ex.refresh(); holdReads(); });
  }
  function holdReads() {
    if (!hold) return;
    for (let r = 1; r <= n; r++) { const nd = rows[r].strip.read.node(), h = nd.offsetHeight; if (h < (hold[r] || 0)) nd.style.minHeight = hold[r] + 'px'; else hold[r] = h; }
  }
  function release() { if (!hold) return; hold = null; for (let r = 1; r <= n; r++) rows[r].strip.read.node().style.minHeight = ''; }
  function hover(j) { if (j === S.hover) return; if (j != null && !hold) hold = []; S.hover = j; redrawSel(); }
  function pin(j) { if (j == null) return; S.sel = j; S.hover = null; redrawSel(); }
  function wire(svgSel, hit) {
    const node = svgSel.node();
    const at = ev => { const rc = node.getBoundingClientRect(), vb = node.viewBox.baseVal, s = vb && vb.width && rc.width ? vb.width / rc.width : 1; return hit((ev.clientX - rc.left) * s, (ev.clientY - rc.top) * s); };
    svgSel.on('pointermove', ev => { if (ev.pointerType === 'mouse') { const j = at(ev); if (j != null) hover(j); } })
      .on('pointerleave', ev => { if (ev.pointerType === 'mouse') hover(null); })
      .on('click', ev => pin(at(ev)));
  }
  box.on('pointerleave', ev => { if (ev.pointerType === 'mouse') release(); });
  box.on('keydown', ev => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
    if (step) { ev.preventDefault(); pin(Math.max(0, Math.min(M - 1, S.sel + step))); }
    else if (ev.key === 'Home') { ev.preventDefault(); pin(0); } else if (ev.key === 'End') { ev.preventDefault(); pin(M - 1); }
  });
  // Show how: the rows are added in order
  const say = st => ({
    idle: 'Press <b>Show how</b> to go through the design one step at a time.',
    1: `<b>Step 1 of 3.</b> The pool: ${M} past seasons, here simulated.`,
    2: `<b>Step 2 of 3.</b> Draw ${state.m} of them at random, with replacement: the past seasons a method is given.`,
    3: '<b>Step 3 of 3.</b> The truth: each season’s level, from the place of its peak among all the peaks.',
    done: 'Done. Point at any season to follow it through the rows.'
  }[st] || '');
  function syncRows() { for (let r = 1; r <= n; r++) rows[r].row.classed('off', S.playing && r > S.stage).classed('now', S.playing && r === S.stage); }
  const syncPlay = () => (S.playing ? pr.set('skip', 'Skip to the end') : pr.set('play', S.played ? 'Show again' : 'Show how'));
  async function play() {
    const id = ++S.run, dur = [1400, 1500, 2000];
    S.playing = true; S.played = true; ex.reset(); syncPlay();
    for (let r = 1; r <= n; r++) {
      S.stage = r; S.prog = 0; syncRows(); drawAll(); pr.say(say(r));
      await SIM.tween(dur[r - 1], q => { if (id !== S.run) return; S.prog = q; drawMarks(r); drawProbe(r); });
      if (id !== S.run) return;
      await SIM.wait(r === n ? 600 : 1100);
      if (id !== S.run) return;
    }
    finish(true);
  }
  function finish(done) { S.run++; S.playing = false; S.stage = 99; S.prog = 1; syncRows(); drawAll(); syncPlay(); pr.say(say(done ? 'done' : 'idle')); ex.refresh(); }
  function stopPlay() { if (S.playing) { S.run++; S.playing = false; S.stage = 99; S.prog = 1; syncRows(); syncPlay(); pr.say(say('idle')); } }

  SIM.legend(card.root, [...LEVEL.map((l, q) => [SIM.sw(LCOL[q][0], LCOL[q][1]), l]), [SIM.swLine('var(--amber)', '2 3'), `cuts: dotted, dashed, solid for ${sym('c', '0.4')}, ${sym('c', '0.9')}, ${sym('c', '0.975')}`],
    [`<i class="sw dot" style="background:var(--inactive);box-shadow:inset 0 0 0 1.5px var(--head)"></i>`, 'a season of this draw']]);
  card.root.append('div').attr('class', 'hint').html('Point at a season in any row (tap on a phone): its card, its draws and its peak are marked in every row, and the lines under the formulas follow it. <b>New draw</b> draws other seasons; change <b>m</b> to draw more or fewer.');
  function status() { card.status(LEVEL.map((l, q) => `${nLev(q)} ${l}`).join(', ')); }
  function fresh() { stopPlay(); syncM(); status(); if (rows[1].panel.node().clientWidth) drawAll(); ex.refresh(); }
  syncPlay(); pr.say(say('idle')); syncM(); status();
  SIM.watchWidth(box.node(), () => drawAll());
  SIM.outsideTap(card.root.node(), () => ex.reset());
})();
