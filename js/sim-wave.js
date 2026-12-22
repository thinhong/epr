/* Figure 4: a seasonal wave, built in five steps on 4 seasons (208 weeks). A teaching design:
   no published benchmark found draws the onset, the size and the number of waves at random
   for each season. One row per step (SIM.weekRows): 1 when each wave peaks and how wide it
   is; 2 how high it is, and its level; 3 the mean, the baseline plus the waves; 4 the counts;
   5 the truth of each wave, read from its own curve before any method runs. */
(function () {
  'use strict';
  const mount = document.querySelector('#viz-sim-wave');
  if (!mount) return;
  const C = SIMCORE, { sym } = SIM;
  const YEARS = 4, T = YEARS * 52, B = 10, HBAR = 40, LCYC = 3;
  const LEVEL = ['low', 'medium', 'high', 'very high'];
  const state = { mode: 1.5, sdP: 3, sdH: 0.5, cyc: 0.4, phi: 2, seed: 5 };
  const par = () => ({ years: YEARS, b: B, mode: state.mode, q2: 0.6, sdP: state.sdP, Hbar: HBAR, sdH: state.sdH, cyc: state.cyc, L: LCYC, phi: state.phi });
  let D = null, F = null;
  const cur = () => (F ? F.cur() : defWeek());

  /* ---- numbers as shown (the generator keeps every number at the rounding shown) ---- */
  const tr = (v, dp) => SIM.minus(String(+(+v).toFixed(dp) || 0));
  const rnd = (v, dp) => +(+v).toFixed(dp) || 0;
  const pm = (v, dp) => (v < 0 ? `(${tr(v, dp)})` : tr(v, dp));             // a negative factor in brackets
  const sg = (v, dp) => (v < 0 ? `− ${tr(-v, dp)}` : `+ ${tr(v, dp)}`);       // a term with its sign
  const plural = (n, a, b) => (n === 1 ? a : b);
  const seasonOf = t => Math.floor((t - 1) / 52) + 1, weekOf = t => ((t - 1) % 52) + 1;
  const wname = w => `wave ${w.j + 1} of season ${w.y}`, cap = s => s[0].toUpperCase() + s.slice(1);
  const LM = rnd(Math.log(HBAR), 3);
  const sy = y => rnd(Math.sin(2 * Math.PI * y / LCYC), 3);
  const typical = y => rnd(Math.exp(LM + rnd(state.cyc * sy(y), 3)), 2);   // the typical height of season y
  function compute() {
    D = C.waveSeries(par(), state.seed);
    D.g = D.waves.map(w => { const a = new Array(T + 1).fill(NaN);
      for (let t = Math.max(1, Math.floor(w.P - 6 * w.W)); t <= Math.min(T, Math.ceil(w.P + 6 * w.W)); t++) a[t] = C.waveG(w, t);
      return a; });
    D.nEpi = D.truth.filter(Boolean).length;
  }
  const nearest = t => D.waves.reduce((a, w) => (!a || Math.abs(t - w.P) < Math.abs(t - a.P) ? w : a), null);
  // the wave that adds most in week t, or null when none adds anything
  const largest = t => { let a = null; D.waves.forEach(w => { const g = D.g[w.q][t]; if (g > 0 && (!a || g > D.g[a.q][t])) a = w; }); return a; };
  const gAt = (w, t) => (D.g[w.q][t] > 0 ? D.g[w.q][t] : 0);
  // start on the peak week of the first wave
  const defWeek = () => (D.waves.length ? Math.max(1, Math.min(T, Math.round(D.waves[0].P))) : 18);
  compute();

  const card = SIM.card(mount, 'How one series is made: a seasonal wave');
  const L_ = String.raw;
  const nLev = l => D.waves.filter(w => w.level === l).length;
  const ex = EXPL.create({
    terms: {
      P: { aria: 'P w, the peak week', desc: () => `${sym('P', 'w')}: the peak week of wave ${sym('w')}. It is the usual week of its season (week 18 for the first wave, week 42 for the second: the open circles), moved by ${sym('σ', 'P')}${sym('z', 'w')} weeks (the amber dots). So the onset moves from year to year.` },
      sdP: { aria: 'sigma P, the spread of the peak week', desc: () => `${sym('σ', 'P')} = <b>${state.sdP}</b>: the SD of the peak week around its usual week, in weeks. ${state.sdP ? `About 95% of peaks fall within ${tr(1.96 * state.sdP, 1)} weeks of it.` : 'With 0, every season peaks in the same weeks.'}` },
      W: { aria: 'W w, the width', desc: () => `${sym('W', 'w')}: the width of wave ${sym('w')}, the SD of its bell, between 3 and 6 weeks. The bar across each bell runs from ${sym('P')} − ${sym('W')} to ${sym('P')} + ${sym('W')}.` },
      H: { aria: 'H w, the height', desc: () => `${sym('H', 'w')}: the height of wave ${sym('w')}, what it adds to the mean at its peak. This draw has ${D.waves.length} waves, with heights from ${tr(d3.min(D.waves, w => w.H), 1)} to ${tr(d3.max(D.waves, w => w.H), 1)}.` },
      c: { aria: 'c, the size of the cycle', desc: () => `${sym('c')} = <b>${state.cyc}</b>: the size of a cycle of 3 years. ${sym('s', 'y')} is ${tr(sy(1), 3)}, ${tr(sy(2), 3)} and ${tr(sy(3), 3)} in years 1, 2 and 3 of the cycle, so the typical height of a season, ${sym('H̄')}e<sup>c s<sub>y</sub></sup>, is ${tr(typical(1), 1)}, ${tr(typical(2), 1)} or ${tr(typical(3), 1)} (the dotted lines).${state.cyc ? '' : ' With 0 there is no cycle.'}` },
      sdH: { aria: 'sigma H, the spread of the heights', desc: () => `${sym('σ', 'H')} = <b>${state.sdH}</b>: the SD of log ${sym('H')} around the typical height of the season. The stems show how far each wave is from it.` },
      level: { aria: 'the level of a wave', desc: () => `The level of a wave comes from ${sym('F')}(${sym('H', 'w')}), the share of all waves the generator makes that are lower (the grey shape is their distribution): low up to 0.4, medium up to 0.9, high up to 0.975, very high above. So 60%, 10% and 2.5% of all waves are above the three cuts, ${D.cuts.map(v => tr(v, 1)).join(', ')} here. This draw: ${LEVEL.map((l, q) => `${nLev(q)} ${l}`).join(', ')}.` },
      mu: { aria: 'mu t, the mean', desc: () => `${sym('μ', 't')}: the expected count of week ${sym('t')}, the baseline plus what every wave adds. In week ${cur()} it is <b>${tr(D.mu[cur()], 2)}</b>.` },
      b: { aria: 'b, the baseline', desc: () => `${sym('b')} = <b>${B}</b>: the baseline, the expected count between the waves (the dashed line). A week is an epidemic week when one wave adds at least ${sym('b')}, so that the expected count is at least twice the baseline.` },
      g: { aria: 'g w of t, what wave w adds', desc: () => `${sym('g', 'w')}(${sym('t')}): what wave ${sym('w')} adds in week ${sym('t')}: a bell of height ${sym('H', 'w')} around ${sym('P', 'w')}, with width ${sym('W', 'w')}.` },
      Y: { aria: 'Y t, the count', desc: () => `${sym('Y', 't')}: the count of week ${sym('t')}, a negative binomial draw. In week ${cur()} it is <b>${D.y[cur()]}</b>.` },
      phi: { aria: 'phi, the dispersion', desc: () => `${sym('φ')} = <b>${state.phi}</b>: the variance of a count divided by its mean. ${state.phi === 1 ? 'With 1 the counts are Poisson.' : 'With 1 the counts would be Poisson; larger values make them noisier.'}` },
      epi: { aria: 'the epidemic weeks of a wave', desc: () => `The epidemic weeks of wave ${sym('w')}: the weeks in which it adds at least ${sym('b')} = ${B} (blue). The rule is a choice of the design, fixed before any method runs. This draw has ${D.nEpi} epidemic weeks${D.waves.some(w => w.on === null) ? `; ${D.waves.filter(w => w.on === null).length} ${plural(D.waves.filter(w => w.on === null).length, 'wave never adds', 'waves never add')} ${sym('b')}` : ''}.` },
      truth: { aria: 'the truth', desc: () => `The truth: 1 in the epidemic weeks of any wave (the blue strip), 0 in the other weeks. Here ${D.nEpi} of the ${T} weeks are epidemic weeks.` }
    },
    onFocus: k => { if (F) F.focus(k); }
  });

  const LIVE = [null,
    t => { const w = nearest(t); if (!w) return `Week <b>${t}</b>: no wave in this draw.`;
      return `Week <b>${t}</b> is week ${weekOf(t)} of season ${seasonOf(t)}. The nearest wave is ${wname(w)}: ${sym('P')} = 52 × ${w.y - 1} + ${C.WAVE_P[w.j]} + ${state.sdP} × ${pm(w.zP, 2)} = <b>${tr(w.P, 3)}</b>, and ${sym('W')} = 3 + 3 × ${tr(w.uW, 2)} = <b>${tr(w.W, 2)}</b>.`; },
    t => { const w = nearest(t); if (!w) return '';
      const lv = w.level === 3 ? 'above 0.975' : w.level === 2 ? 'between 0.9 and 0.975' : w.level === 1 ? 'between 0.4 and 0.9' : 'not above 0.4';
      return `Its height: log ${sym('H')} = ${LM} + ${state.cyc} × ${pm(w.s, 3)} + ${state.sdH} × ${pm(w.zH, 2)} = ${LM} ${sg(w.cs, 3)} ${sg(w.sz, 3)} = ${tr(w.lh, 3)}, so ${sym('H')} = e<sup>${tr(w.lh, 3)}</sup> = <b>${tr(w.H, 2)}</b>. ${sym('F')}(${sym('H')}) = ${tr(w.F, 3)}, ${lv}: <b>${LEVEL[w.level]}</b>.`; },
    t => { const terms = D.waves.filter(w => gAt(w, t) > 0), w = largest(t);
      if (!w) return `${sym('μ')} = ${sym('b')} = <b>${B}</b>: no wave adds anything in week ${t}.`;
      return `${sym('μ')} = ${B} + ${terms.map(v => tr(gAt(v, t), 2)).join(' + ')} = <b>${tr(D.mu[t], 2)}</b>. ${terms.length > 1 ? `The largest term: ${wname(w)}` : cap(wname(w))} adds ${tr(w.H, 2)} × e<sup>−½((${t} − ${tr(w.P, 3)})/${tr(w.W, 2)})²</sup> = ${tr(w.H, 2)} × ${tr(C.waveShape(w, t), 3)} = ${tr(gAt(w, t), 2)}.`; },
    t => `${sym('Y')} = <b>${D.y[t]}</b>, a negative binomial draw with mean ${sym('μ')} = ${tr(D.mu[t], 2)} and variance ${sym('φ')}${sym('μ')} = ${state.phi} × ${tr(D.mu[t], 2)} = ${tr(state.phi * D.mu[t], 2)}${state.phi === 1 ? ', so a Poisson draw' : ''}.`,
    t => { const w = largest(t) || nearest(t); if (!w) return 'No wave in this draw, so no epidemic week.';
      const g = gAt(w, t), on = w.on !== null;
      if (g >= B) return `${cap(wname(w))} adds ${sym('g')} = ${tr(g, 2)} ≥ ${sym('b')} = ${B}, so week ${t} is an <b>epidemic week</b>, one of weeks ${w.on} to ${w.end} of this ${LEVEL[w.level]} wave. truth = 1.`;
      return `${g > 0 ? `The largest term is ${sym('g')} = ${tr(g, 2)} < ${sym('b')} = ${B}` : 'No wave adds anything here'}, so week ${t} is <b>not</b> an epidemic week: truth = 0. ${on ? `The epidemic weeks of ${wname(w)} are weeks ${w.on} to ${w.end}.` : `${cap(wname(w))} never adds ${sym('b')}, so it has no epidemic weeks.`}`; }
  ];
  const LINES = [null,
    [{ tex: L_`\class{t-P}{P_w} = 52(y - 1) + p_j + \class{t-sdP}{\sigma_P}\, z_w` },
     { tex: L_`\class{t-W}{W_w} = 3 + 3\,u_w` },
     { tex: L_`p_1 = 18,\ \ p_2 = 42`, muted: true },
     { tex: L_`z_w \sim \mathcal{N}(0, 1),\ \ u_w \sim \operatorname{U}(0, 1)`, muted: true }],
    [{ tex: L_`\log \class{t-H}{H_w} = \log \bar{H} + \class{t-c}{c}\, s_y + \class{t-sdH}{\sigma_H}\, z'_w` },
     { tex: L_`s_y = \sin(2\pi y/3)` },
     { tex: L_`\class{t-level}{\text{level}_w}\text{: } F(H_w) > 0.4,\ 0.9,\ 0.975` },
     { tex: L_`\bar{H} = 40,\ \ z'_w \sim \mathcal{N}(0, 1)`, muted: true }],
    [{ tex: L_`\class{t-mu}{\mu_t} = \class{t-b}{b} + \sum_w \class{t-g}{g_w(t)}` },
     { tex: L_`\class{t-g}{g_w(t)} = \class{t-H}{H_w}\exp\left(-\tfrac{1}{2}\left(\tfrac{t - \class{t-P}{P_w}}{\class{t-W}{W_w}}\right)^{2}\right)` },
     { tex: L_`b = 10`, muted: true }],
    [{ tex: L_`\class{t-Y}{Y_t} \sim \operatorname{NB}\left(\class{t-mu}{\mu_t},\ \class{t-phi}{\phi}\,\class{t-mu}{\mu_t}\right)` },
     { tex: L_`\text{mean } \mu_t,\ \text{variance } \phi\,\mu_t`, muted: true }],
    [{ tex: L_`\class{t-epi}{\text{epidemic}_w} = \left\{t : \class{t-g}{g_w(t)} \ge \class{t-b}{b}\right\}` },
     { tex: L_`\class{t-truth}{\text{truth}_t} = 1 \text{ in every epidemic week}` }]
  ];

  /* ---- the rows ---- */
  const { lineTop, barsPath, stripPath, outlineBar, pLabel, rowAxis, stripLabel } = SIM;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  // faint lines between the seasons
  function seasonGrid(g, G, r) {
    for (let y = 1; y < YEARS; y++) { const x = G.x(52 * y + 1) + 0.5;
      g.append('line').attr('x1', x).attr('x2', x).attr('y1', G.top - 4).attr('y2', G.yb(r)).attr('stroke', 'var(--rule2)').attr('stroke-width', 1); }
  }
  function bLine(g, G, y, label, gL) {
    g.append('line').attr('class', 'dimmable').attr('data-k', 'b').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', y(B)).attr('y2', y(B))
      .attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.3).attr('stroke-dasharray', '5 4');
    if (label) gL.append('text').attr('class', 'lab tl halo dimmable').attr('data-k', 'b').attr('x', G.W - G.R - 3).attr('y', y(B) - 4).attr('text-anchor', 'end').text(`b = ${B}`);
  }
  const bell = (G, y, w) => { let p = ''; const t0 = Math.max(0.5, w.P - 4 * w.W), t1 = Math.min(T + 0.5, w.P + 4 * w.W);
    for (let t = t0; t <= t1 + 1e-9; t += 0.25) p += (p ? 'L' : 'M') + G.xc(t).toFixed(1) + ',' + y(Math.exp(-0.5 * Math.pow((t - w.P) / w.W, 2))).toFixed(1);
    return p; };
  // the density of log H: a mixture over the 3 years of the cycle; on its side at the right
  function density(G, y, upto) {
    const [lo, hi] = y.domain(), top = upto ? Math.min(upto, hi) : hi, dw = G.small ? 26 : 40, xr = G.W - G.R, n = 70;
    const f = x => { let a = 0; for (let k = 1; k <= LCYC; k++) a += Math.exp(-0.5 * Math.pow((x - LM - rnd(state.cyc * sy(k), 3)) / state.sdH, 2)); return a; };
    let fmax = 0; for (let i = 0; i <= n; i++) fmax = Math.max(fmax, f(Math.log(lo) + (Math.log(hi) - Math.log(lo)) * i / n));
    let p = `M${xr},${y(lo).toFixed(1)}`;
    for (let i = 0; i <= n; i++) { const x = Math.log(lo) + (Math.log(top) - Math.log(lo)) * i / n; p += `L${(xr - dw * f(x) / fmax).toFixed(1)},${y(Math.exp(x)).toFixed(1)}`; }
    return p + `L${xr},${y(top).toFixed(1)}Z`;
  }
  const CUTDASH = ['2 3', '6 4', null];
  let syncMode = null, syncP = null, syncH = null, syncC = null, syncPhi = null;
  const ROWS = [
    { title: 'When each wave peaks, and how wide it is', lines: LINES[1], live: LIVE[1], h: 108, aria: 'The shape of every wave: its peak week, moved from the usual week, and its width',
      axis: (r, g, G) => { const y = G.yS(r);
        [0, 1].forEach(v => { g.append('line').attr('class', 'grid').attr('stroke', 'var(--rule)').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', y(v) + 0.5).attr('y2', y(v) + 0.5);
          g.append('text').attr('class', 'ax ax-end').attr('x', G.L - 6).attr('y', y(v)).attr('dominant-baseline', 'middle').text(v); });
        g.append('line').attr('class', 'base').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', G.yb(r) + 0.5).attr('y2', G.yb(r) + 0.5);
        seasonGrid(g, G, r);
        for (let s = 1; s <= YEARS; s++) g.append('text').attr('class', 'ax ax-mid').attr('x', (G.x(52 * (s - 1) + 1) + G.x(52 * s + 1)) / 2).attr('y', G.top - 1).text(`season ${s}`); },
      controls: div => {
        syncMode = SIM.seg(div, { key: '<span class="w">waves a season</span>', aria: 'the number of waves a season', items: [[1, '1'], [1.5, '1 or 2'], [2, '2']],
          get: () => state.mode, set: v => { state.mode = v; fresh(); }, desc: v => (v === 1.5 ? 'a second wave in 60% of seasons' : '') });
        syncP = SIM.range(div, { key: sym('σ', 'P'), aria: 'sigma P, the spread of the peak week in weeks', min: 0, max: 6, step: 0.5,
          get: () => state.sdP, set: v => { state.sdP = v; fresh(); }, ticks: [0, 2, 4, 6], tickFmt: v => v, fmt: v => `σ<sub>P</sub> = ${v}`,
          desc: v => (v ? `95% of peaks within ${tr(1.96 * v, 1)} weeks of the usual week` : 'every season peaks in the usual weeks') });
      },
      draw: (r, { g, v, G }) => {
        const y = G.yS(r), k = v * D.waves.length, y1 = y(1), yw = y(Math.exp(-0.5));
        D.waves.forEach((w, q) => {
          const op = clamp01(k - q); if (op <= 0) return;
          const xu = G.xc((w.y - 1) * 52 + C.WAVE_P[w.j]), xp = G.xc(w.P);
          g.append('path').attr('class', 'dimmable').attr('data-k', 'P W').attr('d', bell(G, y, w)).attr('fill', 'none').attr('stroke', 'var(--amber)').attr('stroke-width', 1.8).attr('opacity', op);
          g.append('path').attr('class', 'dimmable').attr('data-k', 'W').attr('d', `M${G.xc(w.P - w.W).toFixed(1)},${(yw - 3).toFixed(1)}v6M${G.xc(w.P - w.W).toFixed(1)},${yw.toFixed(1)}H${G.xc(w.P + w.W).toFixed(1)}M${G.xc(w.P + w.W).toFixed(1)},${(yw - 3).toFixed(1)}v6`)
            .attr('fill', 'none').attr('stroke', 'var(--amberInk)').attr('stroke-width', 1.3).attr('opacity', op);
          g.append('line').attr('class', 'dimmable').attr('data-k', 'P sdP').attr('x1', xu).attr('x2', xp).attr('y1', y1).attr('y2', y1).attr('stroke', 'var(--muted)').attr('stroke-width', 1.2).attr('opacity', op);
          g.append('circle').attr('class', 'dimmable').attr('data-k', 'P sdP').attr('cx', xu).attr('cy', y1).attr('r', 3.2).attr('fill', 'var(--bg)').attr('stroke', 'var(--muted)').attr('stroke-width', 1.3).attr('opacity', op);
          g.append('circle').attr('class', 'dimmable').attr('data-k', 'P').attr('cx', xp).attr('cy', y1).attr('r', 4).attr('fill', 'var(--amber)').attr('stroke', 'var(--bg)').attr('stroke-width', 1.2).attr('opacity', op);
        });
      },
      probe: (r, { g, w, G }) => { const v = nearest(w); if (!v) return; const y = G.yS(r), xp = G.xc(v.P), yw = y(Math.exp(-0.5));
        g.append('path').attr('d', `M${G.xc(v.P - v.W).toFixed(1)},${yw.toFixed(1)}H${G.xc(v.P + v.W).toFixed(1)}`).attr('stroke', 'var(--cobalt)').attr('stroke-width', 2);
        g.append('circle').attr('cx', xp).attr('cy', y(1)).attr('r', 6.5).attr('fill', 'none').attr('stroke', 'var(--cobalt)').attr('stroke-width', 1.8);
        pLabel(G, g, xp + 3, y(1) + 16, G.small ? `P = ${tr(v.P, 3)}` : `P = ${tr(v.P, 3)}, W = ${tr(v.W, 2)}`); } },
    { title: 'How high each wave is, and its level', lines: LINES[2], live: LIVE[2], h: 156, aria: 'The height of every wave on a log axis, the typical height of each season, and the cuts between the levels',
      axis: (r, g, G) => { const y = G.yH(r);
        G.hTicks.forEach(v => { g.append('line').attr('class', 'grid').attr('stroke', 'var(--rule)').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', y(v) + 0.5).attr('y2', y(v) + 0.5);
          g.append('text').attr('class', 'ax ax-end').attr('x', G.L - 6).attr('y', y(v)).attr('dominant-baseline', 'middle').text(v); });
        g.append('line').attr('class', 'base').attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', G.yb(r) + 0.5).attr('y2', G.yb(r) + 0.5);
        seasonGrid(g, G, r); },
      controls: div => {
        syncH = SIM.range(div, { key: sym('σ', 'H'), aria: 'sigma H, the spread of log H', min: 0.1, max: 1, step: 0.05,
          get: () => state.sdH, set: v => { state.sdH = v; fresh(); }, ticks: [0.1, 0.5, 1], tickFmt: v => v, fmt: v => `σ<sub>H</sub> = ${v}`,
          desc: v => `one SD on the log scale is a factor of ${tr(Math.exp(v), 2)}` });
        syncC = SIM.range(div, { key: sym('c'), aria: 'c, the size of the cycle of 3 years', min: 0, max: 1, step: 0.1,
          get: () => state.cyc, set: v => { state.cyc = v; fresh(); }, ticks: [0, 0.5, 1], tickFmt: v => v, fmt: v => `c = ${v}`,
          desc: v => (v ? `the typical height of a season goes from ${tr(typical(2), 1)} to ${tr(typical(1), 1)}` : 'no cycle: every season has the typical height 40') });
      },
      draw: (r, { g, gL, v, G }) => {
        const y = G.yH(r), a = clamp01(v / 0.3), k = clamp01((v - 0.3) / 0.7) * D.waves.length, xr = G.W - G.R, dw = G.small ? 26 : 40;
        g.append('path').attr('class', 'dimmable').attr('data-k', 'level').attr('d', density(G, y)).attr('fill', 'var(--inactive)').attr('opacity', .45 * a);
        D.cuts.forEach((c, q) => g.append('line').attr('class', 'dimmable').attr('data-k', 'level').attr('x1', G.L).attr('x2', xr).attr('y1', y(c)).attr('y2', y(c))
          .attr('stroke', 'var(--amber)').attr('stroke-width', 1.4).attr('stroke-dasharray', CUTDASH[q]).attr('opacity', a));
        bLine(g, G, y);
        for (let s = 1; s <= YEARS; s++) g.append('line').attr('class', 'dimmable').attr('data-k', 'c').attr('x1', G.x(52 * (s - 1) + 1) + 3).attr('x2', G.x(52 * s + 1) - 3)
          .attr('y1', y(typical(s))).attr('y2', y(typical(s))).attr('stroke', 'var(--head)').attr('stroke-width', 1.3).attr('stroke-dasharray', '1.5 3').attr('opacity', .8 * a);
        D.waves.forEach((w, q) => {
          const f = clamp01(k - q); if (f <= 0) return;
          const t0 = typical(w.y), h = Math.exp(Math.log(t0) + f * (Math.log(w.H) - Math.log(t0))), x = G.xc(w.P);
          g.append('line').attr('class', 'dimmable').attr('data-k', 'H sdH').attr('x1', x).attr('x2', x).attr('y1', y(t0)).attr('y2', y(h)).attr('stroke', 'var(--amberInk)').attr('stroke-width', 1.6);
          g.append('circle').attr('class', 'dimmable').attr('data-k', 'H').attr('cx', x).attr('cy', y(h)).attr('r', 4.2).attr('fill', 'var(--amber)').attr('stroke', 'var(--bg)').attr('stroke-width', 1.2);
        });
        if (a < 1) return;
        // the names of the levels, at the right, each just above the cut where it starts (not on a phone:
        // there the label of the selected wave gives its level)
        const xl = xr - dw - 4, lab = (yy, text) => gL.append('text').attr('class', 'lab am halo dimmable').attr('data-k', 'level').attr('x', xl).attr('y', yy).attr('text-anchor', 'end').text(text);
        if (!G.small) { lab(y(D.cuts[0]) + 13, 'low'); lab(y(D.cuts[0]) - 4, 'medium'); lab(y(D.cuts[1]) - 4, 'high'); lab(y(D.cuts[2]) - 4, 'very high'); }
        gL.append('text').attr('class', 'lab tl halo dimmable').attr('data-k', 'b').attr('x', xl).attr('y', y(B) + 13).attr('text-anchor', 'end').text(`b = ${B}`);
      },
      probe: (r, { g, w, G }) => { const v = nearest(w); if (!v) return; const y = G.yH(r), x = G.xc(v.P), yh = y(v.H);
        g.append('path').attr('d', density(G, y, v.H)).attr('fill', 'var(--cobalt)').attr('opacity', .22);
        g.append('line').attr('x1', x + 6).attr('x2', G.W - G.R).attr('y1', yh).attr('y2', yh).attr('stroke', 'var(--cobalt)').attr('stroke-width', 1.2).attr('stroke-dasharray', '2 3');
        g.append('circle').attr('cx', x).attr('cy', yh).attr('r', 6.5).attr('fill', 'none').attr('stroke', 'var(--cobalt)').attr('stroke-width', 1.8);
        pLabel(G, g, x + 3, yh - 8, `H = ${tr(v.H, 2)}: ${LEVEL[v.level]}`); } },
    { title: 'The mean: the baseline plus the waves', lines: LINES[3], live: LIVE[3], h: 112, aria: 'The expected count of every week: the baseline plus the waves',
      axis: (r, g, G) => { rowAxis(g, G.yC(r), G, r); seasonGrid(g, G, r); },
      draw: (r, { g, gL, v, G }) => {
        const y = G.yC(r), n1 = Math.ceil(T * clamp01(v));
        let p = '';
        for (let t = 1; t <= n1; t++) p += `${t === 1 ? 'M' : 'L'}${G.xc(t).toFixed(1)},${y(D.mu[t]).toFixed(1)}`;
        if (n1) p += `L${G.xc(n1).toFixed(1)},${y(B).toFixed(1)}L${G.xc(1).toFixed(1)},${y(B).toFixed(1)}Z`;
        g.append('path').attr('class', 'dimmable').attr('data-k', 'g').attr('d', p).attr('fill', 'var(--amber)').attr('opacity', .3);
        bLine(g, G, y, true, gL);
        g.append('path').attr('class', 'dimmable').attr('data-k', 'mu').attr('d', lineTop(G, D.mu, y, n1)).attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.8).attr('stroke-linejoin', 'round');
      },
      probe: (r, { g, w, G }) => { const y = G.yC(r), ym = y(D.mu[w]);
        g.append('circle').attr('cx', G.xc(w)).attr('cy', ym).attr('r', 4.5).attr('fill', 'var(--cobalt)').attr('stroke', 'var(--bg)').attr('stroke-width', 1.5);
        pLabel(G, g, G.xc(w), ym - 8, `μ = ${tr(D.mu[w], 2)}`); } },
    { title: 'The counts', lines: LINES[4], live: LIVE[4], h: 112, aria: 'The count of every week',
      axis: (r, g, G) => { rowAxis(g, G.yC(r), G, r); seasonGrid(g, G, r); },
      controls: div => {
        syncPhi = SIM.range(div, { key: sym('φ'), aria: 'phi, the variance of a count divided by its mean', min: 1, max: 5, step: 0.5,
          get: () => state.phi, set: v => { state.phi = v; fresh(); }, ticks: [1, 2, 3, 4, 5], tickFmt: v => v, fmt: v => `φ = ${v}`,
          desc: v => (v === 1 ? 'Poisson counts' : `the variance of a count is ${v} times its mean`) });
      },
      draw: (r, { g, v, G }) => {
        const y = G.yC(r), f = v < 1 ? t => clamp01((v * (T + 40) - t) / 40) : null;
        g.append('path').attr('class', 'dimmable').attr('data-k', 'Y').attr('d', barsPath(G, D.y, y, f)).attr('fill', 'var(--teal)').attr('opacity', .6);
        g.append('path').attr('class', 'dimmable').attr('data-k', 'mu').attr('d', lineTop(G, D.mu, y, T)).attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.2).attr('opacity', .8);
      },
      probe: (r, { g, w, G }) => { const y = G.yC(r);
        outlineBar(g, G.x(w) + 0.5, G.yb(r), y(D.y[w]), G.bw - 1); pLabel(G, g, G.xc(w) + G.cw / 2, y(D.y[w]) - 6, `Y = ${D.y[w]}`); } },
    { title: 'The truth, from each wave’s own curve', lines: LINES[5], live: LIVE[5], h: 126, bot: 40, tickDy: 33, aria: 'What each wave adds, its epidemic weeks where it adds at least b, and the truth under the axis',
      axis: (r, g, G) => { rowAxis(g, G.yC(r), G, r); seasonGrid(g, G, r); stripLabel(g, G, r, 14, 'truth'); },
      draw: (r, { g, gL, v, G }) => {
        const y = G.yC(r), a = clamp01(v / 0.4), n1 = v < 1 ? Math.ceil(T * clamp01((v - 0.4) / 0.6)) : T;
        bLine(g, G, y, true, gL);
        let bars = '';
        D.waves.forEach(w => { if (w.on === null) return;
          for (let t = w.on; t <= Math.min(w.end, n1); t++) bars += `M${G.x(t).toFixed(1)},${y(0).toFixed(1)}V${y(gAt(w, t)).toFixed(1)}h${G.bw.toFixed(1)}V${y(0).toFixed(1)}Z`; });
        g.append('path').attr('class', 'dimmable').attr('data-k', 'epi').attr('d', bars).attr('fill', 'var(--cobalt)').attr('opacity', .35);
        D.waves.forEach(w => g.append('path').attr('class', 'dimmable').attr('data-k', 'g').attr('d', lineTop(G, D.g[w.q], y, T)).attr('fill', 'none')
          .attr('stroke', 'var(--amber)').attr('stroke-width', 1.8).attr('stroke-linejoin', 'round').attr('opacity', a));
        g.append('path').attr('class', 'dimmable').attr('data-k', 'truth epi').attr('d', stripPath(G, D.truth.map((x, t) => x && t <= n1), G.yb(r) + 10, 8)).attr('fill', 'var(--cobalt)');
        D.words = {};
        if (v < 1 || G.small) return;
        // the level of every wave with epidemic weeks, above its peak, unless it would cover the one before
        let last = -Infinity;
        D.waves.forEach(w => { if (w.on === null) return;
          const t = gL.append('text').attr('class', 'lab am halo dimmable').attr('data-k', 'level').attr('x', G.xc(w.P)).attr('y', Math.max(G.top + 10, y(w.H) - 7)).attr('text-anchor', 'middle').text(LEVEL[w.level]);
          const hw = t.node().getComputedTextLength() / 2, x = Math.max(G.L + hw, Math.min(G.W - G.R - hw, G.xc(w.P)));
          t.attr('x', x); if (x - hw < last + 4) t.remove(); else { last = x + hw; D.words[w.q] = t; } });
      },
      probe: (r, { g, w, G }) => { const v = largest(w), y = G.yC(r), epi = !!v && gAt(v, w) >= B; let lb = null;
        // the level of the wave under the line goes into its label, so its word above the peak steps aside
        Object.values(D.words || {}).forEach(t => t.style('display', null));
        if (v) { const gv = gAt(v, w);
          if (epi) { outlineBar(g, G.x(w) + 0.5, G.yb(r), y(gv), G.bw - 1); if (D.words && D.words[v.q]) D.words[v.q].style('display', 'none'); }
          else g.append('circle').attr('cx', G.xc(w)).attr('cy', y(gv)).attr('r', 4).attr('fill', 'var(--bg)').attr('stroke', 'var(--cobalt)').attr('stroke-width', 1.8);
          lb = pLabel(G, g, G.xc(w) + G.cw / 2, Math.min(y(gv), y(v.H)) - 7, epi ? `${LEVEL[v.level]} wave: g = ${tr(gv, 2)} ≥ b` : `g = ${tr(gv, 2)} < b`).node().getBBox();
          // a word that the label would cover steps aside too
          Object.values(D.words || {}).forEach(t => { const b = t.node().getBBox();
            if (b.x < lb.x + lb.width + 3 && lb.x < b.x + b.width + 3 && b.y < lb.y + lb.height && lb.y < b.y + b.height) t.style('display', 'none'); }); }
        const u = v || nearest(w);
        if (G.small && !epi && u && u.on !== null) {
          const t = g.append('text').attr('class', 'lab am halo').attr('x', Math.max(G.L + 20, Math.min(G.W - G.R - 20, G.xc(u.P)))).attr('y', Math.max(G.top + 10, y(u.H) - 7)).attr('text-anchor', 'middle').text(LEVEL[u.level]), b = t.node().getBBox();
          if (lb && b.x < lb.x + lb.width + 3 && lb.x < b.x + b.width + 3 && b.y < lb.y + lb.height && lb.y < b.y + b.height) t.remove(); } } }
  ];
  const say = st => ({
    idle: 'Press <b>Show how</b> to build the seasons one step at a time.',
    1: '<b>Step 1 of 5.</b> When each wave peaks, moved from the usual week of its season, and how wide it is.',
    2: '<b>Step 2 of 5.</b> How high each wave is: the typical height of its season, times a random factor. The cuts give its level.',
    3: '<b>Step 3 of 5.</b> The mean: the baseline plus every wave.',
    4: '<b>Step 4 of 5.</b> One negative binomial count per week, drawn around the mean.',
    5: '<b>Step 5 of 5.</b> The truth: the weeks in which a wave adds at least the baseline.',
    done: 'Done. Point at any week to read its numbers in every row.'
  }[st] || '');
  F = SIM.weekRows({ card, ex, T, rows: ROWS, say, week: defWeek(), dur: [2000, 2200, 1500, 1500, 1800], L: 40,
    newDraw: () => { state.seed++; fresh(); },
    ticks: G => (G.small ? [1, 105, 208] : [1, 53, 105, 157, 208]),
    geom: G => {
      const cmax = SIM.niceMax(Math.max(d3.max(D.y.slice(1)), d3.max(D.mu.slice(1))) * 1.04);
      const hs = D.waves.map(w => w.H), ts = d3.range(1, YEARS + 1).map(typical);
      const lo = Math.min(B, d3.min(hs) || B, d3.min(ts), D.cuts[0]) / 1.5, hi = Math.max(d3.max(hs) || 1, d3.max(ts), D.cuts[2]) * 1.3;
      let tk = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].filter(v => v >= lo && v <= hi);
      if (G.small && tk.length > 4) tk = tk.filter(v => String(v)[0] === '1' || tk.length < 3);
      G.hTicks = tk;
      G.yS = r => d3.scaleLinear().domain([0, 1.42]).range([G.yb(r), G.top]);
      G.yH = r => d3.scaleLog().domain([lo, hi]).range([G.yb(r), G.top]);
      G.yC = r => d3.scaleLinear().domain([0, cmax]).range([G.yb(r), G.top]);
    } });
  SIM.legend(card.root, [[SIM.swLine('var(--amber)'), 'a wave'], [SIM.swLine('var(--tealInk)', '5 4'), `baseline ${sym('b')}`],
    [SIM.swLine('var(--head)', '1.5 3'), 'typical height of a season'], [SIM.swLine('var(--amber)', '2 3'), 'cuts between the levels'],
    [SIM.sw('var(--teal)', .6), 'count'], [SIM.sw('var(--cobalt)', .6), 'epidemic week (the truth)']]);
  card.root.append('div').attr('class', 'hint').html('Point at a week (tap on a phone): the blue line marks it in every row, and the line under each formula works out its numbers for the nearest wave. The cuts are dotted, dashed and solid for 0.4, 0.9 and 0.975.');
  function status() {
    const n = D.waves.length, none = D.waves.filter(w => w.on === null).length;
    card.status(`${n} ${plural(n, 'wave', 'waves')}: ${LEVEL.map((l, q) => [nLev(q), l]).filter(x => x[0]).map(x => `${x[0]} ${x[1]}`).join(', ')}${none ? `; ${none} below ${sym('b')}` : ''}`);
  }
  function sync() { syncMode(); syncP(); syncH(); syncC(); syncPhi(); status(); }
  function fresh() { compute(); sync(); F.refresh(defWeek()); }
  sync();
})();
