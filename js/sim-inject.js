/* Figure 1: additive injection, the design of Noufaily et al. (2013) as described by
   Bedubourg and Le Strat (2017), built in five steps on two years (104 weeks).
   One row per step (SIM.weekRows): the formula with the numbers of the selected week,
   the controls of that step, and its plot. 1 the mean, 2 the baseline counts,
   3 the outbreak sizes, 4 the delays of the cases, 5 the sum a method sees and the truth. */
(function () {
  'use strict';
  const mount = document.querySelector('#viz-sim-inject');
  if (!mount) return;
  const C = SIMCORE, { sym } = SIM;
  const T = 104, NOUT = 3;
  // the seven parameter blocks of the 42 scenarios, ordered by their level theta
  const BORD = [1, 0, 3, 2, 4, 5, 6];
  const state = { blk: 4, m: 1, trend: true, k: 3, seed: 23 };
  const scen = () => state.blk * 6 + (state.trend ? 3 : 0) + state.m + 1;
  let D = null, F = null;
  const cur = () => (F ? F.cur() : defWeek());

  /* ---- numbers as shown: every equation is worked with the rounded numbers it shows ---- */
  const tr = (v, dp) => SIM.minus(String(+(+v).toFixed(dp)));          // 2.50 -> 2.5
  const fx = (v, dp) => SIM.minus((+v).toFixed(dp));                    // 2.420 stays
  const rnd = (v, dp) => +(+v).toFixed(dp);
  const sumStr = (vals, dp) => vals.map((v, q) => (q === 0 ? tr(v, dp) : (v < 0 ? ' − ' : ' + ') + tr(Math.abs(v), dp))).join('');
  const muDp = v => (v < 10 ? 2 : 1);
  function logAt(w) {                              // the terms of log mu_w, as shown in row 1
    const sc = D.sc, th = sc.theta, bt = rnd(sc.beta * w, 3), se = rnd(D.lm[w] - D.lt[w], 3);
    const vals = [th], names = [sym('θ')];
    if (sc.trend) { vals.push(bt); names.push(sym('β') + sym('t')); }
    if (sc.m) { vals.push(se); names.push('Σ ' + sym('s', 'j') + '(' + sym('t') + ')'); }
    const tot = rnd(vals.reduce((a, b) => a + b, 0), 3), mu = Math.exp(tot);
    return { vals, names, tot, mu: rnd(mu, muDp(mu)) };
  }
  function sdAt(w) {                               // the baseline SD of week w, from the mean shown
    const m = logAt(w).mu, v = rnd(D.sc.phi * m, 4);
    return { mu: m, v, sd: rnd(Math.sqrt(v), 2) };
  }
  const plural = (n, a, b) => (n === 1 ? a : b);

  // the outbreak a week belongs to: the one whose cases reach it, else the one that starts nearest
  function outbreakOf(w) {
    const hit = D.obs.find(o => o.N && w >= o.s && w <= o.s + o.d[o.d.length - 1]);
    if (hit) return hit;
    return D.obs.reduce((a, o) => (Math.abs(o.s - w) < Math.abs(a.s - w) ? o : a), D.obs[0]);
  }

  // start on a week with cases that moved one week on
  function defWeek() { const o = D.obs[1], w1 = o.s + 1; return D.O[w1] > 0 ? w1 : o.s; }
  function compute() {
    D = C.injectSeries(scen(), state.k, state.seed, T, NOUT);
    D.tot = D.obs.reduce((a, o) => a + o.N, 0);
    D.nTruth = D.truth.filter(Boolean).length;
  }
  compute();

  const card = SIM.card(mount, 'How one series is made: additive injection');
  const L_ = String.raw;

  const ex = EXPL.create({
    terms: {
      mu: { aria: 'mu t, the mean count of week t', desc: () => { const w = cur(); return `${sym('μ', 't')}: the expected count in week ${sym('t')}, the solid line in rows 1 and 2. In week ${w} it is <b>${tr(logAt(w).mu, 2)}</b>.`; } },
      theta: { aria: 'theta, the level', desc: () => `${sym('θ')} = <b>${tr(D.sc.theta, 2)}</b>: the level on the log scale. Without the trend and the season the mean would be e<sup>θ</sup> = ${tr(Math.exp(D.sc.theta), 2)} cases a week. The dashed line starts there.` },
      beta: { aria: 'beta, the trend', desc: () => (D.sc.trend
        ? `${sym('β')} = <b>${D.sc.beta}</b> a week: the trend. Over ${T} weeks it raises the mean by a factor of e<sup>${T}β</sup> = ${tr(Math.exp(T * D.sc.beta), 2)}, so the dashed line rises a little.`
        : `${sym('β')} = <b>0</b>: this scenario has no trend, so the dashed line is flat. The scenarios with a trend in this block use ${sym('β')} = ${D.sc.betaOn}.`) },
      m: { aria: 'm, the number of seasonal terms', desc: () => `${sym('m')} = <b>${D.sc.m}</b>: ${['no season, so the mean follows the dashed line', 'one yearly wave', 'a yearly and a half-yearly wave'][D.sc.m]}. In each block of six scenarios, ${sym('m')} = 0, 1, 2 without a trend, then with one.` },
      g1: { aria: 'gamma 1, the weight of the cosine', desc: () => `${sym('γ', '1')} = <b>${tr(D.sc.g1, 2)}</b> and ${sym('γ', '2')} = ${tr(D.sc.g2, 2)}: the weights of the cosine and the sine. Together they set how far the season moves log ${sym('μ', 't')} and in which weeks it peaks. ${sym('ω')} = 2π/52 makes one cycle a year.` },
      g2: { aria: 'gamma 2, the weight of the sine', desc: () => `${sym('γ', '2')} = <b>${tr(D.sc.g2, 2)}</b> and ${sym('γ', '1')} = ${tr(D.sc.g1, 2)}: the weights of the sine and the cosine. Together they set how far the season moves log ${sym('μ', 't')} and in which weeks it peaks. ${sym('ω')} = 2π/52 makes one cycle a year.` },
      Y: { aria: 'Y t, the baseline count', desc: () => `${sym('Y', 't')}: the baseline count of week ${sym('t')}, one random draw per week around ${sym('μ', 't')}. In week ${cur()} it is <b>${D.Y[cur()]}</b>. The same bars are the teal part of row 5.` },
      phi: { aria: 'phi, the dispersion', desc: () => `${sym('φ')} = <b>${D.sc.phi}</b>: the variance is ${sym('φ')} times the mean. ${D.sc.phi === 1 ? 'With φ = 1 the counts are Poisson.' : 'Above 1, the counts spread more than Poisson counts.'} The blue whisker in row 2 is ${sym('μ', 't')} ± one SD.` },
      N: { aria: 'N, the number of cases of an outbreak', desc: () => `${sym('N')}: the number of cases of one outbreak, one draw per outbreak. Here ${sym('N')} = ${D.obs.map(o => o.N).join(', ')}: one pile of blocks each, one block per case.` },
      k: { aria: 'k, the size in standard deviations', desc: () => `${sym('k')} = <b>${state.k}</b>: the mean size of an outbreak, counted in standard deviations of the baseline in its start week. Bédubourg and Le Strat (2017) used ${sym('k')} = 0, 2, 3, 5 or 10 for the earlier outbreaks of a series.` },
      sd: { aria: 'the standard deviation in the start week', desc: () => { const o = outbreakOf(cur()), q = sdAt(o.s); return `√(${sym('φ')}${sym('μ', 's')}): the SD of the baseline count in the start week. For outbreak ${o.j + 1} it is √(${D.sc.phi} × ${tr(q.mu, 2)}) = <b>${fx(q.sd, 2)}</b>. A higher baseline gives a bigger outbreak for the same ${sym('k')}. The dashed tick marks ${sym('k')} × SD.`; } },
      s: { aria: 's, the start week', desc: () => `${sym('s')}: the start week of an outbreak, drawn at random. Here ${sym('s')} = ${D.obs.map(o => o.s).join(', ')}. This figure keeps the three outbreaks apart: each starts in its own third of the two years.` },
      d: { aria: 'd i, the delay of case i', desc: () => `${sym('d', 'i')}: the delay of case ${sym('i')} in whole weeks. About ${SIM.pc(C.delayProb(0), 0)} of cases have ${sym('d')} = 0, ${SIM.pc(C.delayProb(1), 0)} have ${sym('d')} = 1, ${SIM.pc(C.delayProb(2), 0)} have ${sym('d')} = 2 and ${SIM.pc(C.delayProb(3), 0)} have ${sym('d')} = 3.` },
      O: { aria: 'O t, the outbreak cases of week t', desc: () => `${sym('O', 't')}: the outbreak cases that land in week ${sym('t')}. In week ${cur()}, ${sym('O')} = <b>${D.O[cur()]}</b>. The same blocks are the amber part of row 5.` },
      X: { aria: 'X t, the count a method sees', desc: () => `${sym('X', 't')}: the count a method sees in week ${sym('t')}, baseline plus outbreak. In week ${cur()} it is <b>${D.X[cur()]}</b>.` },
      truth: { aria: 'the truth', desc: () => `The truth is 1 in the <b>${D.nTruth}</b> weeks that got at least one outbreak case, and 0 in the other ${T - D.nTruth}. These are the weeks a method should flag.` }
    },
    onFocus: k => { if (F) F.focus(k); }
  });

  const LIVE = [null,
    w => { const q = logAt(w);
      return `Week <b>${w}</b>: log ${sym('μ')} = ${q.names.join(' + ')}${q.vals.length > 1 ? ` = ${sumStr(q.vals, 3)}` : ''} = ${fx(q.tot, 3)}, so ${sym('μ')} = e<sup>${fx(q.tot, 3)}</sup> = <b>${tr(q.mu, 2)}</b>.`; },
    w => { const q = sdAt(w);
      return D.sc.phi === 1
        ? `${sym('Y')} = <b>${D.Y[w]}</b>, a Poisson draw with mean ${sym('μ')} = ${tr(q.mu, 2)}. Its variance is ${tr(q.mu, 2)} too, so SD = ${fx(q.sd, 2)}.`
        : `${sym('Y')} = <b>${D.Y[w]}</b>, a draw with mean ${sym('μ')} = ${tr(q.mu, 2)} and variance ${sym('φ')}${sym('μ')} = ${D.sc.phi} × ${tr(q.mu, 2)} = ${tr(q.v, 4)}, so SD = ${fx(q.sd, 2)}.`; },
    w => { const o = outbreakOf(w), q = sdAt(o.s), lam = rnd(state.k * q.sd, 2);
      const head = `Outbreak ${o.j + 1} starts in week ${sym('s')} = <b>${o.s}</b>, where SD = √(${D.sc.phi} × ${tr(q.mu, 2)}) = ${fx(q.sd, 2)}.`;
      if (state.k === 0) return `${head} With ${sym('k')} = 0 the mean size is 0, so ${sym('N')} = 0: no cases are added.`;
      return `${head} Its mean size is ${state.k} × ${fx(q.sd, 2)} = ${tr(lam, 2)}, and the draw gives ${sym('N')} = <b>${o.N}</b>${o.N === 0 ? ': this outbreak adds nothing, so no method can find it' : ''}.`; },
    w => { const O = D.O[w];
      if (!D.tot) return `No outbreak has any case, so ${sym('O')} = 0 in every week.`;
      if (O > 0) {
        const by = D.obs.map(o => ({ o, n: o.d.filter(dd => o.s + dd === w).length })).filter(x => x.n);
        if (by.length === 1) { const { o, n } = by[0], dd = w - o.s;
          const who = o.N === 1 ? `its only case has ${sym('d')} = ${dd} and lands here`
            : n === o.N ? `all ${n} of its cases have ${sym('d')} = ${dd} and land here`
            : `<b>${n}</b> of its ${o.N} cases ${plural(n, 'has', 'have')} ${sym('d')} = ${dd} and ${plural(n, 'lands', 'land')} here`;
          return `Week ${w} is ${sym('s')}${dd ? ' + ' + dd : ''} for outbreak ${o.j + 1}: ${who}, so ${sym('O')} = <b>${O}</b>.`; }
        return `Week ${w} gets ${by.map(x => `${x.n} ${plural(x.n, 'case', 'cases')} from outbreak ${x.o.j + 1}`).join(' and ')}, so ${sym('O')} = <b>${O}</b>.`;
      }
      const o = outbreakOf(w), dd = w - o.s;
      if (o.N && dd >= 0 && dd <= 3) return `No case of outbreak ${o.j + 1} has ${sym('d')} = ${dd}, so ${sym('O')} = 0 in week ${w}.`;
      return `No case lands in week ${w}, so ${sym('O')} = 0.`; },
    w => {
      return `${sym('X')} = ${sym('Y')} + ${sym('O')} = ${D.Y[w]} + ${D.O[w]} = <b>${D.X[w]}</b>, and truth = <b>${D.truth[w] ? 1 : 0}</b>${D.truth[w] ? ': an outbreak week' : ''}.`; }
  ];
  const TITLES = [null, 'The mean', 'Baseline counts', 'Outbreak sizes', 'When the cases happen', 'What a method sees'];
  const LINES = [null,
    [{ tex: L_`\log \class{t-mu}{\mu_t} = \class{t-theta}{\theta} + \class{t-beta}{\beta}\, t + \textstyle\sum_{j=1}^{\class{t-m}{m}} s_j(t)` },
     { tex: L_`s_j(t) = \class{t-g1}{\gamma_1} \cos(\omega j t) + \class{t-g2}{\gamma_2} \sin(\omega j t)` },
     { tex: L_`\omega = 2\pi/52`, muted: true }],
    [{ tex: L_`\class{t-Y}{Y_t} \sim \operatorname{NB}\left(\class{t-mu}{\mu_t},\ \class{t-phi}{\phi}\,\class{t-mu}{\mu_t}\right)` },
     { tex: L_`\text{mean } \class{t-mu}{\mu_t},\ \ \text{variance } \class{t-phi}{\phi}\,\class{t-mu}{\mu_t}`, muted: true }],
    [{ tex: L_`\class{t-N}{N} \sim \operatorname{Poisson}\left(\class{t-k}{k}\,\class{t-sd}{\sqrt{\phi\,\mu_s}}\right)` },
     { tex: L_`\class{t-s}{s} = \text{the start week}`, muted: true }],
    [{ tex: L_`\class{t-d}{d_i} = \lfloor D_i \rfloor,\quad \log D_i \sim \mathcal{N}\left(0,\ 0.5^2\right)` },
     { tex: L_`\class{t-O}{O_t} = \text{cases that land in week } t` }],
    [{ tex: L_`\class{t-X}{X_t} = \class{t-Y}{Y_t} + \class{t-O}{O_t}` },
     { tex: L_`\class{t-truth}{\text{truth}_t} = \mathbf{1}\left\{\class{t-O}{O_t} > 0\right\}` }]
  ];


  /* ---- the rows ---- */
  const ease = SIM.ease, clamp01 = v => Math.max(0, Math.min(1, v));
  const { linePath, barsPath, outlineBar: outline, pLabel } = SIM;
  // one block per case: [x, the bottom of the block in cases], as rectangles in one path
  function blocksPath(G, items, y) {
    const bh = y(0) - y(1), gap = bh >= 3 ? 0.8 : bh >= 2 ? 0.55 : 0;
    let p = '';
    items.forEach(([x, b]) => { const yy = y(b + 1) + gap / 2; p += `M${x.toFixed(1)},${yy.toFixed(1)}h${G.bw.toFixed(1)}v${Math.max(0.6, bh - gap).toFixed(1)}h${(-G.bw).toFixed(1)}Z`; });
    return p;
  }
  const axisC = (r, g, G) => { SIM.yAxis(g, G.yC(r), G.L, G.W - G.R, 2); g.append('line').attr('class', 'base').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', G.yb(r) + 0.5).attr('y2', G.yb(r) + 0.5); };
  function axisN(r, g, G) {                         // the start weeks under the axis, instead of week numbers
    SIM.yAxis(g, G.yN(r), G.L, G.W - G.R, 2);
    g.append('line').attr('class', 'base').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', G.yb(r) + 0.5).attr('y2', G.yb(r) + 0.5);
    const room = d3.min(D.obs.slice(1), (o, q) => (o.s - D.obs[q].s) * G.cw);
    D.obs.forEach(o => g.append('text').attr('class', 'ax ax-mid st-s').attr('x', G.xc(o.s)).attr('y', G.yb(r) + 15).text(room > 52 ? `s = ${o.s}` : o.s));
  }
  const ROWS = [
    { title: TITLES[1], lines: LINES[1], live: LIVE[1], h: 100, aria: 'The mean of every week', axis: axisC,
      controls: div => {
        syncB = SIM.range(div, { key: '<span class="w">baseline</span>', aria: 'baseline level: the parameter block of the scenario', min: 0, max: 6, step: 1,
          get: () => BORD.indexOf(state.blk), set: v => { state.blk = BORD[v]; fresh(); }, ticks: [0, 1, 2, 3, 4, 5, 6],
          fmt: v => `θ = ${tr(C.NOUF[BORD[v]][0], 2)}`, valueText: v => `theta ${C.NOUF[BORD[v]][0]}`,
          desc: () => { const sc = D.sc; return `Scenario <b>${sc.s}</b>: ${sym('γ', '1')} = ${tr(sc.g1, 2)}, ${sym('γ', '2')} = ${tr(sc.g2, 2)}, ${sym('φ')} = ${sc.phi}; with the trend on, ${sym('β')} = ${sc.betaOn}.`; } });
        syncM = SIM.seg(div, { key: sym('m'), aria: 'm, the number of seasonal terms', items: [[0, '0'], [1, '1'], [2, '2']], get: () => state.m, set: v => { state.m = v; fresh(); } });
        syncT = SIM.seg(div, { key: '<span class="w">trend</span>', aria: 'the trend', items: [[false, 'off'], [true, 'on']], get: () => state.trend, set: v => { state.trend = v; fresh(); } });
      },
      draw: (r, { g, v, G }) => {
        const y = G.yC(1), n1 = Math.ceil(T * clamp01(v * 2)), n2 = Math.ceil(T * clamp01(v * 2 - 1));
        g.append('path').attr('class', 'dimmable').attr('data-k', 'theta beta').attr('d', linePath(G, D.lt.map(Math.exp), y, n1))
          .attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.6).attr('stroke-dasharray', '5 4');
        if (n2) g.append('path').attr('class', 'dimmable').attr('data-k', 'mu m g1 g2').attr('d', linePath(G, D.mu, y, n2))
          .attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 2.2).attr('stroke-linejoin', 'round');
      },
      probe: (r, { g, w, G }) => {
        const y = G.yC(1), xc = G.xc(w), ym = y(D.mu[w]), yl = y(Math.exp(D.lt[w]));
        if (D.sc.m) g.append('circle').attr('cx', xc).attr('cy', yl).attr('r', 3.5).attr('fill', 'var(--bg)').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.5);
        g.append('circle').attr('cx', xc).attr('cy', ym).attr('r', 4.5).attr('fill', 'var(--cobalt)').attr('stroke', 'var(--bg)').attr('stroke-width', 1.5);
        pLabel(G, g, xc, Math.max(G.top + 10, ym - 8), `μ = ${tr(logAt(w).mu, 2)}`, 'c');
      } },
    { title: TITLES[2], lines: LINES[2], live: LIVE[2], h: 104, aria: 'The baseline count of every week', axis: axisC,
      draw: (r, { g, v, G }) => {
        const y = G.yC(2), f = v < 1 ? t => clamp01((v * (T + 24) - t) / 24) : null;
        g.append('path').attr('class', 'dimmable').attr('data-k', 'Y phi').attr('d', barsPath(G, D.Y, y, f)).attr('fill', 'var(--teal)').attr('opacity', .55);
        g.append('path').attr('class', 'dimmable').attr('data-k', 'mu').attr('d', linePath(G, D.mu, y, T)).attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.6);
      },
      probe: (r, { g, w, G }) => {
        const y = G.yC(2), q = sdAt(w), lo = y(Math.max(0, q.mu - q.sd)), hi = y(q.mu + q.sd), xc = G.xc(w);
        outline(g, G.x(w) + 1, G.yb(2), y(D.Y[w]), G.bw - 2);
        const wx = xc + Math.max(5, G.cw / 2 + 4);
        g.append('path').attr('d', `M${wx},${lo}V${hi}M${wx - 3},${lo}h6M${wx - 3},${hi}h6`).attr('stroke', 'var(--cobalt)').attr('stroke-width', 1.5).attr('fill', 'none');
        g.append('circle').attr('cx', wx).attr('cy', y(q.mu)).attr('r', 2.6).attr('fill', 'var(--cobalt)');
        pLabel(G, g, wx, Math.max(G.top + 10, Math.min(hi, y(D.Y[w])) - 6), `Y = ${D.Y[w]}`, 'c');
      } },
    { title: TITLES[3], lines: LINES[3], live: LIVE[3], h: 124, ticks: false, aria: 'The size of each outbreak: one pile of blocks, one block per case', axis: axisN,
      controls: div => {
        syncK = SIM.range(div, { key: sym('k'), aria: 'k, the mean size of an outbreak in SDs of the baseline', min: 0, max: 10, step: 1,
          get: () => state.k, set: v => { state.k = v; fresh(); }, ticks: [0, 2, 4, 6, 8, 10], tickFmt: v => v,
          fmt: v => `k = ${v}`, desc: 'Bédubourg and Le Strat (2017) used 0, 2, 3, 5 and 10' });
      },
      draw: (r, { g, gL, v, G }) => {
        const y = G.yN(3), items = [];
        D.obs.forEach(o => { const shown = v < 1 ? Math.min(o.N, Math.floor(o.N * clamp01(v * 1.15))) : o.N;
          for (let i = 0; i < shown; i++) items.push([G.x(o.s) + 0.5, i]); });
        g.append('path').attr('class', 'dimmable').attr('data-k', 'N').attr('d', blocksPath(G, items, y)).attr('fill', 'var(--amber)').attr('opacity', .95);
        const op = clamp01(v * 4);
        D.obs.forEach(o => {
          const yl = y(o.lam) + 0.5;
          g.append('line').attr('class', 'dimmable').attr('data-k', 'k sd').attr('x1', G.x(o.s) - 6).attr('x2', G.x(o.s + 1) + 6)
            .attr('y1', yl).attr('y2', yl).attr('stroke', 'var(--amberInk)').attr('stroke-width', 1.6).attr('stroke-dasharray', '3 2').attr('opacity', op);
          if (v < 1) return;
          const t = gL.append('text').attr('class', 'lab am halo dimmable').attr('data-k', 'N');   // on a phone just the number, above the pile
          if (G.small) t.attr('x', G.xc(o.s)).attr('y', Math.max(G.top + 9, Math.min(y(o.N), yl) - 5)).attr('text-anchor', 'middle').text(o.N);
          else {
            t.attr('x', G.x(o.s + 1) + 9).attr('y', Math.max(G.top + 9, Math.min(y(o.N), yl) + 4)).text(`N = ${o.N}`);
            const nx = D.obs[o.j + 1], tw = t.node().getComputedTextLength();
            if ((nx && G.x(o.s + 1) + 9 + tw > G.x(nx.s) - 8) || G.x(o.s + 1) + 9 + tw > G.W - G.R) t.attr('x', G.x(o.s) - 9).attr('text-anchor', 'end');
          }
        });
      },
      probe: (r, { g, w, G }) => { const o = outbreakOf(w), y = G.yN(3); if (o.N) outline(g, G.x(o.s) + 0.5, G.yb(3), y(o.N), G.bw); } },
    { title: TITLES[4], lines: LINES[4], live: LIVE[4], h: 124, ticks: false, aria: 'Each case moved to its week', axis: axisN,
      draw: (r, { g, v, G }) => {
        const y = G.yN(4), ghost = [], items = [];
        D.obs.forEach(o => { for (let i = 0; i < o.N; i++) ghost.push([G.x(o.s) + 0.5, i]); });
        g.append('path').attr('class', 'dimmable').attr('data-k', 'd').attr('d', blocksPath(G, ghost, y)).attr('fill', 'var(--amber)').attr('opacity', .16);
        D.cases.forEach(c => { if (c.land < 0) return;
          const o = D.obs[c.j], q = v < 1 ? ease(clamp01(v * 1.6 - 0.6 * (c.i / Math.max(1, o.N)))) : 1;
          items.push([G.x(o.s) + (G.x(c.w) - G.x(o.s)) * q + 0.5, c.i + (c.land - c.i) * q]); });
        g.append('path').attr('class', 'dimmable').attr('data-k', 'd O').attr('d', blocksPath(G, items, y)).attr('fill', 'var(--amber)').attr('opacity', .95);
      },
      probe: (r, { g, w, G }) => {
        const y = G.yN(4), O = D.O[w];
        if (O) outline(g, G.x(w) + 0.5, G.yb(4), y(O), G.bw);
        pLabel(G, g, G.xc(w) + G.cw / 2, Math.max(G.top + 10, y(O) - 6), `O = ${O}`, 'c');
      } },
    { title: TITLES[5], lines: LINES[5], live: LIVE[5], h: 122, bot: 40, tickDy: 33, aria: 'Baseline counts plus outbreak cases, with the truth under the axis',
      axis: (r, g, G) => { axisC(r, g, G); g.append('text').attr('class', 'ax ax-end').attr('x', G.L - 6).attr('y', G.yb(r) + 14).attr('dominant-baseline', 'middle').text('truth'); },
      draw: (r, { g, v, G }) => {
        const y = G.yC(5), a = v < 1 ? clamp01(v / 0.35) : 1, q = v < 1 ? ease(clamp01((v - 0.35) / 0.45)) : 1, t1 = v < 1 ? clamp01((v - 0.8) / 0.2) : 1;
        g.append('path').attr('class', 'dimmable').attr('data-k', 'Y X').attr('d', barsPath(G, D.Y, y)).attr('fill', 'var(--teal)').attr('opacity', .55 * a);
        if (q > 0) {
          let p = ''; const dy = (1 - q) * -26;
          for (let t = 1; t <= T; t++) if (D.O[t]) p += `M${G.x(t).toFixed(1)},${(y(D.Y[t]) + dy).toFixed(1)}V${(y(D.X[t]) + dy).toFixed(1)}h${G.bw.toFixed(1)}V${(y(D.Y[t]) + dy).toFixed(1)}Z`;
          g.append('path').attr('class', 'dimmable').attr('data-k', 'O X').attr('d', p).attr('fill', 'var(--amber)').attr('opacity', .95 * q);
        }
        if (t1 > 0) {
          let p = ''; const yt = G.yb(5) + 10;
          for (let t = 1; t <= T; t++) if (D.truth[t]) p += `M${G.x(t).toFixed(1)},${yt}h${G.bw.toFixed(1)}v8h${(-G.bw).toFixed(1)}Z`;
          g.append('path').attr('class', 'dimmable').attr('data-k', 'truth').attr('d', p).attr('fill', 'var(--amberInk)').attr('opacity', t1);
        }
      },
      probe: (r, { g, w, G }) => {
        const y = G.yC(5);
        outline(g, G.x(w) + 1, G.yb(5), y(D.X[w]), G.bw - 2);
        pLabel(G, g, G.xc(w) + G.cw / 2, Math.max(G.top + 10, y(D.X[w]) - 6), `X = ${D.X[w]}`, 'c');
      } }
  ];
  let syncB = null, syncM = null, syncT = null, syncK = null;
  const say = st => ({
    idle: 'Press <b>Show how</b> to build the series one step at a time.',
    1: `<b>Step 1 of 5.</b> The mean: the level ${sym('θ')}${D.sc.trend ? ', the trend' : ''}${D.sc.m ? ' and the season' : ''} give log ${sym('μ', 't')} for every week.`,
    2: `<b>Step 2 of 5.</b> One count per week, drawn around ${sym('μ', 't')}${D.sc.phi === 1 ? ': with φ = 1 the counts are Poisson.' : `: the variance is ${D.sc.phi} times the mean.`}`,
    3: `<b>Step 3 of 5.</b> Three start weeks ${sym('s')}, then a size for each outbreak: a Poisson draw whose mean is ${sym('k')} = ${state.k} SDs of the baseline in week ${sym('s')}.`,
    4: `<b>Step 4 of 5.</b> Each case gets a delay ${sym('d')}: about half stay in week ${sym('s')}, and most of the rest move on one week.`,
    5: '<b>Step 5 of 5.</b> The cases are added to the counts. The truth is 1 in every week that got a case.',
    done: 'Done. Point at any week to read its numbers in every row.'
  }[st] || '');
  F = SIM.weekRows({ card, ex, T, rows: ROWS, say, week: defWeek(), dur: [1500, 1500, 1500, 1700, 1500],
    newDraw: () => { state.seed++; fresh(); },
    ticks: G => (G.small ? [1, 53, 104] : [1, 27, 53, 79, 104]),
    geom: G => {
      const cmax = SIM.niceMax(Math.max(d3.max(D.X.slice(1)), d3.max(D.mu.slice(1))) * 1.04);
      // the case axis stops just above the tallest pile, so that each block stays tall enough to see;
      // on a phone the number of a pile goes above it, so the axis leaves room for it
      const nmax = Math.max(5, Math.ceil(d3.max(D.obs, o => Math.max(o.N, o.lam)) * (G.small ? 1.3 : 1.1)));
      G.yC = r => d3.scaleLinear().domain([0, cmax]).range([G.yb(r), G.top]);
      G.yN = r => d3.scaleLinear().domain([0, nmax]).range([G.yb(r), G.top]);
    } });
  SIM.legend(card.root, [[SIM.sw('var(--teal)', .55), 'baseline count'], [SIM.swLine('var(--tealInk)'), `mean ${sym('μ', 't')}`],
    [SIM.swLine('var(--tealInk)', '5 4'), 'level and trend'], [SIM.sw('var(--amber)', .95), 'outbreak case'],
    [SIM.swLine('var(--amberInk)', '3 2'), `mean size, ${sym('k')} × SD`], [SIM.sw('var(--amberInk)', 1), 'truth = 1'], [SIM.swLine('var(--cobalt)'), 'selected week']]);
  card.root.append('div').attr('class', 'hint').html('Point at a week (tap on a phone) to read its numbers in every row, or point at a <b>blue symbol</b> to see where it is in the plots. The controls sit in the row of the formula they change.');
  function status() {
    if (state.k === 0) card.status('k = 0: no outbreak cases');
    else card.status(`${D.tot} outbreak ${plural(D.tot, 'case', 'cases')} in ${D.nTruth} ${plural(D.nTruth, 'week', 'weeks')}`);
  }
  function sync() { syncB(); syncM(); syncT(); syncK(); status(); }
  function fresh() { compute(); sync(); F.refresh(defWeek()); }
  sync();
})();
