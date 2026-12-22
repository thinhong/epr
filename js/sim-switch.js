/* Figure 2: latent state switching, sim.pointSource() of the surveillance package (version
   1.27.0), built in three steps on 208 weeks. One row per step (SIM.weekRows):
   1 the hidden state, a chain of 0s and 1s; 2 the mean; 3 the counts and the truth.
   In the source code, p is the chance that a week without an outbreak is followed by
   another one without, and r the chance that an outbreak week is followed by another. */
(function () {
  'use strict';
  const mount = document.querySelector('#viz-sim-switch');
  if (!mount) return;
  const C = SIMCORE, { sym } = SIM;
  const T = 208;
  const state = { p: 0.99, r: 0.5, K: 1.7, A: 1, seed: 25 };
  let D = null, F = null;
  const cur = () => (F ? F.cur() : defWeek());

  /* ---- numbers as shown: every equation is worked with the rounded numbers it shows ---- */
  const tr = (v, dp) => SIM.minus(String(+(+v).toFixed(dp)));
  const fx = (v, dp) => SIM.minus((+v).toFixed(dp));
  const rnd = (v, dp) => +(+v).toFixed(dp);
  const muDp = v => (v < 10 ? 2 : 1);
  const plural = (n, a, b) => (n === 1 ? a : b);
  const chance = t => rnd(D.P[t], 3);                     // 1 - p or r, as shown
  const fmtU = u => SIM.minus(u.toPrecision(3));
  function logAt(w) {
    const a = rnd(D.sn[w], 3), kz = rnd(state.K * D.Z[w], 1), tot = rnd(a + 1 + kz, 3), mu = Math.exp(tot);
    return { a, kz, tot, mu: rnd(mu, muDp(mu)) };
  }
  function compute() {
    D = C.pointSource({ p: state.p, r: state.r, K: state.K, A: state.A, alpha: 1, beta: 0, phi: 0, length: T }, state.seed);
    D.starts = []; D.weeks = 0;
    for (let t = 1; t <= T; t++) { if (D.Z[t] && !D.Z[t - 1]) D.starts.push(t); D.weeks += D.Z[t]; }
  }
  // start on the first outbreak week, or on week 2 when there is none
  const defWeek = () => (D.starts.length ? D.starts[0] : 2);
  compute();

  const card = SIM.card(mount, 'How one series is made: latent state switching');
  const L_ = String.raw;
  const ex = EXPL.create({
    terms: {
      Z: { aria: 'Z t, the hidden state', desc: () => `${sym('Z', 't')}: the hidden state of week ${sym('t')}, 1 in an outbreak week and 0 otherwise. Here <b>${D.weeks}</b> of the ${T} weeks have ${sym('Z')} = 1, in ${D.starts.length} ${plural(D.starts.length, 'outbreak', 'outbreaks')}.` },
      p: { aria: 'p, the chance of staying without an outbreak', desc: () => `${sym('p')} = <b>${state.p}</b>: the chance that a week without an outbreak is followed by another week without one. So an outbreak starts with chance 1 − ${sym('p')} = ${rnd(1 - state.p, 3)}, about once in ${Math.round(1 / (1 - state.p))} weeks. The help page of <code>sim.pointSource()</code> describes ${sym('p')} and ${sym('r')} the other way round; this follows the code.` },
      r: { aria: 'r, the chance of staying in an outbreak', desc: () => `${sym('r')} = <b>${state.r}</b>: the chance that an outbreak week is followed by another outbreak week. Outbreaks last 1/(1 − ${sym('r')}) = ${tr(1 / (1 - state.r), 2)} weeks on average.` },
      U: { aria: 'U t, a uniform random number', desc: () => `${sym('U', 't')}: a random number between 0 and 1, one per week: the dots. A dot below the line makes the week an outbreak week. The axis is a square-root scale, so that a small chance such as ${rnd(1 - state.p, 3)} is visible.` },
      mu: { aria: 'mu t, the mean count', desc: () => `${sym('μ', 't')}: the expected count of week ${sym('t')}. In week ${cur()} it is <b>${tr(logAt(cur()).mu, 2)}</b>.` },
      A: { aria: 'A, the size of the yearly wave', desc: () => `${sym('A')} = <b>${state.A}</b>: the size of the yearly wave on the log scale. The dashed line is the mean without outbreaks, e to the power A sin(ω(t + φ)) + α + βt.` },
      K: { aria: 'K, the outbreak effect', desc: () => `${sym('K')} = <b>${state.K}</b>: the outbreak effect. An outbreak week has its mean multiplied by e<sup>K</sup> = ${tr(Math.exp(state.K), 2)}: the amber steps above the dashed line.` },
      Y: { aria: 'Y t, the count', desc: () => `${sym('Y', 't')}: the count of week ${sym('t')}, a Poisson draw with mean ${sym('μ', 't')}. In week ${cur()} it is <b>${D.y[cur()]}</b>.` },
      truth: { aria: 'the truth', desc: () => `The truth is the hidden state: 1 in the <b>${D.weeks}</b> outbreak weeks, 0 in the other ${T - D.weeks}.` }
    },
    onFocus: k => { if (F) F.focus(k); }
  });

  const LIVE = [null,
    w => {
      if (w === 1) return `Week <b>1</b>: the chain starts without an outbreak, so ${sym('Z')} = 0.`;
      const z0 = D.Z[w - 1], z = D.Z[w], P = chance(w), u = D.U[w];
      const tail = !z0 && z ? ': an outbreak starts' : z0 && z ? ': the outbreak goes on' : z0 && !z ? ': the outbreak ends' : '';
      return `Week <b>${w}</b>: last week ${sym('Z')} = ${z0}, so the chance of an outbreak is ${z0 ? sym('r') : '1 − ' + sym('p')} = ${P}. The draw ${sym('U')} = ${fmtU(u)} is ${u < P ? 'below' : 'above'} it, so ${sym('Z')} = <b>${z}</b>${tail}.`; },
    w => { const q = logAt(w);
      return `Week <b>${w}</b>: log ${sym('μ')} = ${sym('A')} sin(${sym('ω')}(${sym('t')} + ${sym('φ')})) + ${sym('α')} + ${sym('β')}${sym('t')} + ${sym('K')}${sym('Z')} = ${tr(q.a, 3)} + 1 + 0 + ${state.K} × ${D.Z[w]} = ${fx(q.tot, 3)}, so ${sym('μ')} = e<sup>${fx(q.tot, 3)}</sup> = <b>${tr(q.mu, 2)}</b>.`; },
    w => `${sym('Y')} = <b>${D.y[w]}</b>, a Poisson draw with mean ${sym('μ')} = ${tr(logAt(w).mu, 2)}; truth = ${sym('Z')} = <b>${D.Z[w]}</b>${D.Z[w] ? ': an outbreak week' : ''}.`
  ];
  const LINES = [null,
    [{ tex: L_`\class{t-Z}{Z_1} = 0` },
     { tex: L_`P(\class{t-Z}{Z_t} = 1 \mid Z_{t-1} = 0) = 1 - \class{t-p}{p}` },
     { tex: L_`P(\class{t-Z}{Z_t} = 1 \mid Z_{t-1} = 1) = \class{t-r}{r}` },
     { tex: L_`\class{t-Z}{Z_t} = 1 \text{ when } \class{t-U}{U_t} < \text{that chance}`, muted: true }],
    [{ tex: L_`\log \class{t-mu}{\mu_t} = \class{t-A}{A}\sin\left(\omega(t + \varphi)\right) + \alpha + \beta t` },
     { tex: L_`\phantom{\log \mu_t} + \class{t-K}{K}\,\class{t-Z}{Z_t}` },
     { tex: L_`\omega = 2\pi/52,\ \ \alpha = 1,\ \ \beta = 0,\ \ \varphi = 0`, muted: true }],
    [{ tex: L_`\class{t-Y}{Y_t} \sim \operatorname{Poisson}\left(\class{t-mu}{\mu_t}\right)` },
     { tex: L_`\class{t-truth}{\text{truth}_t} = \class{t-Z}{Z_t}` }]
  ];

  /* ---- the rows ---- */
  const { linePath, barsPath, stripPath, outlineBar, pLabel, rowAxis, stripLabel } = SIM;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const UT = [0.01, 0.1, 0.5, 1];                  // the ticks of the square-root axis of chances
  function dots(G, y, keep, n, rad) {               // small circles in one path
    let p = '';
    for (let t = 2; t <= n; t++) { if (!keep(t)) continue; const x = G.xc(t), yy = y(D.U[t]);
      p += `M${(x - rad).toFixed(1)},${yy.toFixed(1)}a${rad},${rad} 0 1,0 ${2 * rad},0a${rad},${rad} 0 1,0 ${-2 * rad},0`; }
    return p;
  }
  let syncP = null, syncR = null, syncK = null, syncA = null;
  const ROWS = [
    { title: 'The hidden state', lines: LINES[1], live: LIVE[1], h: 138, bot: 40, tickDy: 33, aria: 'The random number of each week against the chance of an outbreak, and the hidden state under the axis',
      axis: (r, g, G) => {
        const y = G.yU(r);
        UT.forEach(v => { g.append('line').attr('class', 'grid').attr('stroke', 'var(--rule)').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', y(v) + 0.5).attr('y2', y(v) + 0.5);
          g.append('text').attr('class', 'ax ax-end').attr('x', G.L - 6).attr('y', y(v)).attr('dominant-baseline', 'middle').text(String(v)); });
        g.append('line').attr('class', 'base').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', G.yb(r) + 0.5).attr('y2', G.yb(r) + 0.5);
        stripLabel(g, G, r, 14, 'Z');
      },
      controls: div => {
        syncP = SIM.range(div, { key: sym('p'), aria: 'p, the chance that a week without an outbreak is followed by another one without', min: 0.9, max: 0.995, step: 0.005,
          get: () => state.p, set: v => { state.p = v; fresh(); }, ticks: [0.9, 0.95, 0.99], tickFmt: v => v,
          fmt: v => `p = ${v}`, desc: v => `an outbreak starts in about 1 week in ${Math.round(1 / (1 - v))}` });
        syncR = SIM.range(div, { key: sym('r'), aria: 'r, the chance that an outbreak week is followed by another', min: 0, max: 0.9, step: 0.05,
          get: () => state.r, set: v => { state.r = v; fresh(); }, ticks: [0, 0.3, 0.6, 0.9], tickFmt: v => v,
          fmt: v => `r = ${v}`, desc: v => `an outbreak lasts ${tr(1 / (1 - v), 2)} ${plural(1 / (1 - v), 'week', 'weeks')} on average` });
      },
      draw: (r, { g, v, G }) => {
        const y = G.yU(r), n = v < 1 ? Math.max(1, Math.ceil(v * T)) : T, rad = Math.max(1.2, Math.min(2.3, G.cw / 2 - 0.2));
        let p = '';
        for (let t = 2; t <= n; t++) p += `${t === 2 ? 'M' : 'V'}${(t === 2 ? G.x(t).toFixed(1) + ',' : '')}${y(D.P[t]).toFixed(1)}H${G.x(t + 1).toFixed(1)}`;
        g.append('path').attr('class', 'dimmable').attr('data-k', 'p r').attr('d', p).attr('fill', 'none').attr('stroke', 'var(--head)').attr('stroke-width', 1.5).attr('opacity', .75);
        g.append('path').attr('class', 'dimmable').attr('data-k', 'U').attr('d', dots(G, y, t => !D.Z[t], n, rad)).attr('fill', 'var(--inactive)');
        g.append('path').attr('class', 'dimmable').attr('data-k', 'U Z').attr('d', dots(G, y, t => D.Z[t], n, rad + 0.4)).attr('fill', 'var(--amber)');
        g.append('path').attr('class', 'dimmable').attr('data-k', 'Z').attr('d', stripPath(G, D.Z.map((z, t) => z && t <= n), G.yb(r) + 10, 8)).attr('fill', 'var(--amber)');
      },
      probe: (r, { g, w, G }) => {
        if (w < 2) return;
        const y = G.yU(r), xc = G.xc(w);
        g.append('line').attr('x1', G.x(w) - 4).attr('x2', G.x(w + 1) + 4).attr('y1', y(D.P[w])).attr('y2', y(D.P[w])).attr('stroke', 'var(--cobalt)').attr('stroke-width', 2.5);
        g.append('circle').attr('cx', xc).attr('cy', y(D.U[w])).attr('r', 4.6).attr('fill', 'none').attr('stroke', 'var(--cobalt)').attr('stroke-width', 1.6);
        pLabel(G, g, xc + 3, y(D.U[w]) + (y(D.U[w]) < G.top + 20 ? 14 : -6), `U = ${fmtU(D.U[w])}`, 'c');
      } },
    { title: 'The mean', lines: LINES[2], live: LIVE[2], h: 112, aria: 'The mean of every week, with and without the outbreak effect',
      axis: (r, g, G) => rowAxis(g, G.yC(r), G, r),
      controls: div => {
        syncK = SIM.range(div, { key: sym('K'), aria: 'K, the outbreak effect on the log scale', min: 0, max: 3, step: 0.1,
          get: () => state.K, set: v => { state.K = v; fresh(); }, ticks: [0, 1, 2, 3], tickFmt: v => v,
          fmt: v => `K = ${v}`, desc: v => `an outbreak week has its mean multiplied by e<sup>K</sup> = ${tr(Math.exp(v), 2)}` });
        syncA = SIM.range(div, { key: sym('A'), aria: 'A, the size of the yearly wave', min: 0, max: 1.5, step: 0.1,
          get: () => state.A, set: v => { state.A = v; fresh(); }, ticks: [0, 0.5, 1, 1.5], tickFmt: v => v,
          fmt: v => `A = ${v}`, desc: 'the size of the yearly wave' });
      },
      draw: (r, { g, v, G }) => {
        const y = G.yC(r), n1 = Math.ceil(T * clamp01(v * 2)), n2 = Math.ceil(T * clamp01(v * 2 - 1));
        g.append('path').attr('class', 'dimmable').attr('data-k', 'A').attr('d', linePath(G, D.bg, y, n1)).attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.5).attr('stroke-dasharray', '5 4');
        if (!n2) return;
        let p = '';
        for (let t = 1; t <= n2; t++) if (D.Z[t]) p += `M${G.x(t).toFixed(1)},${y(D.bg[t]).toFixed(1)}V${y(D.mu[t]).toFixed(1)}h${G.bw.toFixed(1)}V${y(D.bg[t]).toFixed(1)}Z`;
        g.append('path').attr('class', 'dimmable').attr('data-k', 'K Z').attr('d', p).attr('fill', 'var(--amber)').attr('opacity', .85);
        g.append('path').attr('class', 'dimmable').attr('data-k', 'mu').attr('d', linePath(G, D.mu, y, n2)).attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.8).attr('stroke-linejoin', 'round');
      },
      probe: (r, { g, w, G }) => {
        const y = G.yC(r), xc = G.xc(w), ym = y(D.mu[w]);
        if (D.Z[w]) g.append('circle').attr('cx', xc).attr('cy', y(D.bg[w])).attr('r', 3.5).attr('fill', 'var(--bg)').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.5);
        g.append('circle').attr('cx', xc).attr('cy', ym).attr('r', 4.5).attr('fill', 'var(--cobalt)').attr('stroke', 'var(--bg)').attr('stroke-width', 1.5);
        pLabel(G, g, xc, ym - 8, `μ = ${tr(logAt(w).mu, 2)}`);
      } },
    { title: 'Counts and the truth', lines: LINES[3], live: LIVE[3], h: 122, bot: 40, tickDy: 33, aria: 'The count of every week, with the truth under the axis',
      axis: (r, g, G) => { rowAxis(g, G.yC(r), G, r); stripLabel(g, G, r, 14, 'truth'); },
      draw: (r, { g, v, G }) => {
        const y = G.yC(r), f = v < 1 ? t => clamp01((v * (T + 40) - t) / 40) : null;
        g.append('path').attr('class', 'dimmable').attr('data-k', 'Y').attr('d', barsPath(G, D.y, y, f, t => !D.Z[t])).attr('fill', 'var(--teal)').attr('opacity', .55);
        g.append('path').attr('class', 'dimmable').attr('data-k', 'Y Z').attr('d', barsPath(G, D.y, y, f, t => D.Z[t])).attr('fill', 'var(--amber)').attr('opacity', .95);
        g.append('path').attr('class', 'dimmable').attr('data-k', 'mu').attr('d', linePath(G, D.mu, y, T)).attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.2).attr('opacity', .8);
        const t1 = v < 1 ? clamp01((v - 0.8) / 0.2) : 1;
        if (t1 > 0) g.append('path').attr('class', 'dimmable').attr('data-k', 'truth Z').attr('d', stripPath(G, D.Z, G.yb(r) + 10, 8)).attr('fill', 'var(--amberInk)').attr('opacity', t1);
      },
      probe: (r, { g, w, G }) => {
        const y = G.yC(r);
        outlineBar(g, G.x(w) + 0.5, G.yb(r), y(D.y[w]), G.bw - 1);
        pLabel(G, g, G.xc(w) + G.cw / 2, y(D.y[w]) - 6, `Y = ${D.y[w]}`);
      } }
  ];
  const say = st => ({
    idle: 'Press <b>Show how</b> to build the series one step at a time.',
    1: `<b>Step 1 of 3.</b> The hidden chain, week by week: a random number ${sym('U')} below the chance of an outbreak makes the week an outbreak week.`,
    2: `<b>Step 2 of 3.</b> The mean: a yearly wave, multiplied by e<sup>K</sup> = ${tr(Math.exp(state.K), 2)} in the outbreak weeks.`,
    3: '<b>Step 3 of 3.</b> One Poisson count per week. The truth is the hidden state.',
    done: 'Done. Point at any week to read its numbers in every row.'
  }[st] || '');
  F = SIM.weekRows({ card, ex, T, rows: ROWS, say, week: defWeek(), dur: [2600, 1500, 1500], L: 40,
    newDraw: () => { state.seed++; fresh(); },
    ticks: G => (G.small ? [1, 105, 208] : [1, 53, 105, 157, 208]),
    geom: G => {
      const cmax = SIM.niceMax(Math.max(d3.max(D.y.slice(1)), d3.max(D.mu.slice(1))) * 1.04);
      G.yC = r => d3.scaleLinear().domain([0, cmax]).range([G.yb(r), G.top]);
      G.yU = r => d3.scaleSqrt().domain([0, 1]).range([G.yb(r), G.top]);
    } });
  SIM.legend(card.root, [[SIM.sw('var(--inactive)', 1, 'dot'), `${sym('U', 't')}, no outbreak`], [SIM.sw('var(--amber)', 1, 'dot'), `${sym('U', 't')}, outbreak`],
    [SIM.swLine('var(--head)'), 'chance of an outbreak'], [SIM.swLine('var(--tealInk)', '5 4'), 'mean without outbreaks'],
    [SIM.sw('var(--amber)', .95), 'outbreak week'], [SIM.swLine('var(--cobalt)'), 'selected week']]);
  card.root.append('div').attr('class', 'hint').html('Point at a week (tap on a phone) to read its numbers in every row, or point at a <b>blue symbol</b> to see where it is in the plots. The starting values are those of the examples in the package’s help pages.');
  function status() { const n = D.starts.length; card.status(n ? `${n} ${plural(n, 'outbreak', 'outbreaks')} in ${D.weeks} ${plural(D.weeks, 'week', 'weeks')}` : 'no outbreak in this draw'); }
  function sync() { syncP(); syncR(); syncK(); syncA(); status(); }
  function fresh() { compute(); sync(); F.refresh(defWeek()); }
  sync();
})();
