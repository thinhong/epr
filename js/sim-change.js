/* Figure 3: a change point, built in two steps on 80 weeks. One row per step
   (SIM.weekRows): 1 the mean, in control until the change week tau, then a step, a
   linear drift or exponential growth; 2 the counts, with the truth under the axis:
   every week from tau on. */
(function () {
  'use strict';
  const mount = document.querySelector('#viz-sim-change');
  if (!mount) return;
  const C = SIMCORE, { sym } = SIM;
  const T = 80;
  const KINDS = ['step', 'drift', 'growth'];
  const DLIM = { step: [0, 2, 0.1, [0, 1, 2]], drift: [0, 0.3, 0.01, [0, 0.1, 0.2, 0.3]], growth: [0, 0.3, 0.01, [0, 0.1, 0.2, 0.3]] };
  const state = { type: 'growth', delta: { step: 0.5, drift: 0.05, growth: 0.15 }, mu0: 5, tau: 40, seed: 4 };
  let D = null, F = null;
  const cur = () => (F ? F.cur() : defWeek());

  /* ---- numbers as shown: every equation is worked with the rounded numbers it shows ---- */
  const tr = (v, dp) => SIM.minus(String(+(+v).toFixed(dp)));
  const rnd = (v, dp) => +(+v).toFixed(dp);
  const big = v => Math.round(v).toLocaleString('en-GB');          // a large number with commas
  const num = (v, dp) => (Math.abs(v) >= 1e5 ? big(v) : tr(v, dp));
  const dl = () => state.delta[state.type];
  const opts = () => ({ type: state.type, delta: dl(), r: dl(), mu0: state.mu0, tau: state.tau, T });
  // the mean of week w as row 1 shows it: g to 3 decimals (to a whole number when it is huge), then mu0 times g
  function gAt(w) {
    const d = w - state.tau, x = dl() * (d + 1);
    const g = state.type === 'step' ? 1 + dl() : state.type === 'drift' ? 1 + x : Math.exp(x);
    const gd = g >= 1e5 ? Math.round(g) : rnd(g, 3);
    return { d, g: gd, mu: w < state.tau ? state.mu0 : rnd(state.mu0 * gd, 2) };
  }
  function compute() {
    const o = opts(), u = C.rng(state.seed * 97 + 41);
    D = { mu: [NaN], y: [NaN] };
    for (let t = 1; t <= T; t++) { D.mu.push(C.changeMu(o, t)); D.y.push(C.poisson(u, D.mu[t])); }
    D.truth = D.mu.map((m, t) => t >= state.tau);
  }
  // start a few weeks after the change
  const defWeek = () => Math.min(T, state.tau + 4);
  compute();

  const card = SIM.card(mount, 'How one series is made: a change point');
  const L_ = String.raw;
  const kindName = { step: 'a step', drift: 'a linear drift', growth: 'exponential growth' };
  const gName = { step: `1 + ${sym('δ')}`, drift: `1 + ${sym('δ')}(${sym('d')} + 1)`, growth: `e<sup>δ(d + 1)</sup>` };
  const ex = EXPL.create({
    terms: {
      mu: { aria: 'mu t, the mean', desc: () => `${sym('μ', 't')}: the expected count of week ${sym('t')}. In week ${cur()} it is <b>${num(gAt(cur()).mu, 2)}</b>.` },
      mu0: { aria: 'mu 0, the in-control mean', desc: () => `${sym('μ', '0')} = <b>${state.mu0}</b>: the mean before the change, the in-control level.` },
      tau: { aria: 'tau, the change week', desc: () => `${sym('τ')} = <b>${state.tau}</b>: the first week of the change, the dashed line. It is the truth of this design: every week from ${sym('τ')} on is changed.` },
      delta: { aria: 'delta, the size of the change', desc: () => `${sym('δ')} = <b>${dl()}</b>: the size of the change. With ${kindName[state.type]}, week ${sym('τ')} + ${sym('d')} has the mean ${sym('μ', '0')} × ${gName[state.type]}.` },
      Y: { aria: 'Y t, the count', desc: () => `${sym('Y', 't')}: the count of week ${sym('t')}, a Poisson draw with mean ${sym('μ', 't')}. In week ${cur()} it is <b>${num(D.y[cur()], 0)}</b>.` },
      truth: { aria: 'the truth', desc: () => `The truth: 0 before ${sym('τ')}, 1 from ${sym('τ')} on (the strip under the counts). Here ${T - state.tau + 1} of the ${T} weeks are after the change.` }
    },
    onFocus: k => { if (F) F.focus(k); }
  });

  const LIVE = [null,
    w => { const q = gAt(w);
      if (w < state.tau) return `Week <b>${w}</b> is before ${sym('τ')} = ${state.tau}, so ${sym('μ')} = ${sym('μ', '0')} = <b>${state.mu0}</b>.`;
      const x = state.type === 'step' ? `(1 + ${dl()})` : state.type === 'drift' ? `(1 + ${dl()} × ${q.d + 1})` : `e<sup>${dl()} × ${q.d + 1}</sup>`;
      return `Week <b>${w}</b> is ${sym('τ')} + ${q.d}, so ${sym('d')} = ${q.d} and ${sym('μ')} = ${state.mu0} × ${x} = ${state.mu0} × ${num(q.g, 3)} = <b>${num(q.mu, 2)}</b>.`; },
    w => `${sym('Y')} = <b>${num(D.y[w], 0)}</b>, a Poisson draw with mean ${sym('μ')} = ${num(gAt(w).mu, 2)}. Week ${w} is ${w < state.tau ? `before ${sym('τ')} = ${state.tau}, so truth = <b>0</b>` : `${w === state.tau ? 'the change week' : `after ${sym('τ')} = ${state.tau}`}, so truth = <b>1</b>`}.`
  ];
  const LINES = [null,
    [{ tex: L_`\class{t-mu}{\mu_t} = \begin{cases} \class{t-mu0}{\mu_0}, & t < \class{t-tau}{\tau} \\ \class{t-mu0}{\mu_0}\, g(t - \class{t-tau}{\tau}), & t \ge \class{t-tau}{\tau} \end{cases}` },
     { tex: L_`\text{step: } g(d) = 1 + \class{t-delta}{\delta}` },
     { tex: L_`\text{drift: } g(d) = 1 + \class{t-delta}{\delta}\,(d + 1)` },
     { tex: L_`\text{growth: } g(d) = e^{\class{t-delta}{\delta}\,(d + 1)}` }],
    [{ tex: L_`\class{t-Y}{Y_t} \sim \operatorname{Poisson}\left(\class{t-mu}{\mu_t}\right)` },
     { tex: L_`\class{t-truth}{\text{truth}_t} = 1 \text{ when } t \ge \class{t-tau}{\tau}` }]
  ];

  /* ---- the rows ---- */
  const { stepTop, outlineBar, pLabel, rowAxis, stripPath, stripLabel } = SIM;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  function tauLine(g, G, r, gL) {
    const x = G.x(state.tau);
    g.append('line').attr('class', 'dimmable').attr('data-k', 'tau').attr('x1', x).attr('x2', x).attr('y1', G.top - 4).attr('y2', G.yb(r))
      .attr('stroke', 'var(--head)').attr('stroke-width', 1.2).attr('stroke-dasharray', '4 3').attr('opacity', .7);
    if (gL) gL.append('text').attr('class', 'lab halo dimmable').attr('data-k', 'tau').attr('x', x - 5).attr('y', G.top + 4).attr('text-anchor', 'end').attr('fill', 'var(--head)').text(`τ = ${state.tau}`);
  }
  // the counts as bars; a bar above the top of the axis is cut, drawn paler, with a white notch
  function countBars(g, G, y, f, keep, fill, op, k) {
    let p = '', pc = '', cut = ''; const top = y.domain()[1], y0 = y(0).toFixed(1), yt = y(top).toFixed(1);
    for (let t = 1; t <= T; t++) { if (!keep(t)) continue; const v = D.y[t] * (f ? f(t) : 1); if (!(v > 0)) continue;
      const x = G.x(t).toFixed(1);
      if (v <= top) p += `M${x},${y0}V${y(v).toFixed(1)}h${G.bw.toFixed(1)}V${y0}Z`;
      else { pc += `M${x},${y0}V${yt}h${G.bw.toFixed(1)}V${y0}Z`; cut += `M${x},${(y(top) + 6).toFixed(1)}h${G.bw.toFixed(1)}`; } }
    g.append('path').attr('class', 'dimmable').attr('data-k', k).attr('d', p).attr('fill', fill).attr('opacity', op);
    if (!pc) return;
    g.append('path').attr('class', 'dimmable').attr('data-k', k).attr('d', pc).attr('fill', fill).attr('opacity', op * .45);
    g.append('path').attr('class', 'dimmable').attr('data-k', k).attr('d', cut).attr('fill', 'none').attr('stroke', 'var(--bg)').attr('stroke-width', 2.5);
  }
  const syncD = {};
  let syncType = null, syncMu = null, syncTau = null;
  const ROWS = [
    { title: 'The mean', lines: LINES[1], live: LIVE[1], h: 112, aria: 'The mean of every week, in control before the change week', axis: (r, g, G) => rowAxis(g, G.yC(r), G, r),
      controls: div => {
        syncType = SIM.seg(div, { key: '<span class="w">change</span>', aria: 'the kind of change', items: KINDS.map(kd => [kd, kd]),
          get: () => state.type, set: v => { state.type = v; fresh(); } });
        KINDS.forEach(kd => {
          const [mn, mx, st, tk] = DLIM[kd];
          syncD[kd] = SIM.range(div.append('div').attr('class', 'sl-box').attr('data-kind', kd), { key: sym('δ'), aria: `delta, the size of the ${kd}`, min: mn, max: mx, step: st,
            get: () => state.delta[kd], set: v => { state.delta[kd] = v; fresh(); }, ticks: tk, tickFmt: v => v, fmt: v => `δ = ${v}`,
            desc: v => (!v ? `no change: the mean stays at ${sym('μ', '0')}`
              : kd === 'step' ? `from ${sym('τ')} on, the mean is ${tr(1 + v, 2)} times ${sym('μ', '0')}`
              : kd === 'drift' ? `the mean rises by ${tr(v * 100, 1)}% of ${sym('μ', '0')} each week`
              : `the mean grows by ${tr((Math.exp(v) - 1) * 100, 1)}% each week and doubles every ${tr(Math.LN2 / v, 1)} weeks`) });
        });
        syncTau = SIM.range(div, { key: sym('τ'), aria: 'tau, the change week', min: 5, max: 75, step: 1, get: () => state.tau, set: v => { state.tau = v; fresh(); },
          ticks: [5, 20, 40, 60, 75], tickFmt: v => v, fmt: v => `τ = ${v}`, desc: v => `the change starts in week ${v}, after ${v - 1} in-control weeks` });
        syncMu = SIM.seg(div, { key: sym('μ', '0'), aria: 'mu 0, the in-control mean', items: [[2, '2'], [5, '5'], [20, '20']], get: () => state.mu0, set: v => { state.mu0 = v; fresh(); } });
      },
      draw: (r, { g, gL, v, G }) => {
        const y = G.yC(r), n1 = Math.ceil(T * clamp01(v));
        g.append('path').attr('class', 'dimmable').attr('data-k', 'mu mu0').attr('d', stepTop(G, D.mu, y, Math.min(n1, state.tau - 1)))
          .attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 2.2);
        if (n1 >= state.tau) g.append('path').attr('class', 'dimmable').attr('data-k', 'mu delta').attr('d', stepTop(G, D.mu, y, n1, t => t >= state.tau, [[G.x(state.tau), state.mu0]]))
          .attr('fill', 'none').attr('stroke', 'var(--amber)').attr('stroke-width', 2.4).attr('stroke-linejoin', 'round');
        tauLine(g, G, r, gL);
      },
      probe: (r, { g, w, G }) => { const y = G.yC(r), ym = y(Math.min(D.mu[w], y.domain()[1]));
        g.append('circle').attr('cx', G.xc(w)).attr('cy', ym).attr('r', 4.5).attr('fill', 'var(--cobalt)').attr('stroke', 'var(--bg)').attr('stroke-width', 1.5);
        pLabel(G, g, G.xc(w), ym - 8, `μ = ${num(gAt(w).mu, 2)}`); } },
    { title: 'Counts and the truth', lines: LINES[2], live: LIVE[2], h: 126, bot: 40, tickDy: 33, aria: 'The count of every week, with the truth under the axis',
      axis: (r, g, G) => { rowAxis(g, G.yC(r), G, r); stripLabel(g, G, r, 14, 'truth'); },
      draw: (r, { g, v, G }) => {
        const y = G.yC(r), f = v < 1 ? t => clamp01((v * (T + 20) - t) / 20) : null;
        countBars(g, G, y, f, t => t < state.tau, 'var(--teal)', .6, 'Y');
        countBars(g, G, y, f, t => t >= state.tau, 'var(--amber)', .95, 'Y delta');
        g.append('path').attr('class', 'dimmable').attr('data-k', 'mu').attr('d', stepTop(G, D.mu, y, T))
          .attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.2).attr('opacity', .8);
        tauLine(g, G, r);
        const t1 = v < 1 ? clamp01((v - 0.8) / 0.2) : 1;
        if (t1 > 0) g.append('path').attr('class', 'dimmable').attr('data-k', 'truth tau').attr('d', stripPath(G, D.truth, G.yb(r) + 10, 8)).attr('fill', 'var(--amberInk)').attr('opacity', t1);
      },
      probe: (r, { g, w, G }) => { const y = G.yC(r), yy = y(Math.min(D.y[w], y.domain()[1]));
        outlineBar(g, G.x(w) + 0.5, G.yb(r), yy, G.bw - 1); pLabel(G, g, G.xc(w) + G.cw / 2, yy - 6, `Y = ${num(D.y[w], 0)}`); } }
  ];
  const say = st => ({
    idle: 'Press <b>Show how</b> to build the series one step at a time.',
    1: `<b>Step 1 of 2.</b> The mean is ${sym('μ', '0')} = ${state.mu0} until week ${sym('τ')} = ${state.tau}, then ${kindName[state.type]}.`,
    2: `<b>Step 2 of 2.</b> One Poisson count per week, drawn around the mean. The truth is every week from ${sym('τ')} on.`,
    done: 'Done. Point at any week to read its numbers in every row.'
  }[st] || '');
  F = SIM.weekRows({ card, ex, T, rows: ROWS, say, week: defWeek(), dur: [1600, 1800],
    newDraw: () => { state.seed++; fresh(); },
    ticks: G => (G.small ? [1, 40, 80] : [1, 20, 40, 60, 80]),
    geom: G => {
      // the count axis stops near 6 times the in-control mean: fast growth leaves the top of it
      const cmax = SIM.niceMax(Math.min(state.mu0 * 6 + 2, Math.max(d3.max(D.y.slice(1)), d3.max(D.mu.slice(1)))) * 1.04);
      G.yC = r => d3.scaleLinear().domain([0, cmax]).range([G.yb(r), G.top]);
    } });
  SIM.legend(card.root, [[SIM.swLine('var(--tealInk)'), 'mean in control'], [SIM.swLine('var(--amber)'), 'mean after the change'],
    [SIM.swLine('var(--head)', '4 3'), `change week ${sym('τ')}`], [SIM.sw('var(--teal)', .6), `count before ${sym('τ')}`], [SIM.sw('var(--amber)', .95), `count from ${sym('τ')} on`],
    [SIM.sw('var(--amberInk)', 1), 'truth']]);
  card.root.append('div').attr('class', 'hint').html('Point at a week (tap on a phone): the blue line marks it in every row, and the line under each formula works out its numbers. Move <b>τ</b>, or change the kind or the size of the change. Counts above the top of the axis are cut and drawn paler.');
  function status() { card.status(dl() ? `${state.type} from week ${state.tau}` : 'no change: δ = 0', dl() ? null : 'idle'); }
  function sync() {
    syncType(); KINDS.forEach(kd => { syncD[kd](); card.root.select(`.sl-box[data-kind="${kd}"]`).attr('hidden', kd === state.type ? null : true); });
    syncTau(); syncMu(); status();
    // the line of g that applies is dark, the other two are grey
    F.rows[1].strip.lines.forEach((l, i) => { if (i > 0) l.classed('off', KINDS[i - 1] !== state.type); });
  }
  function fresh() { compute(); sync(); F.refresh(defWeek()); }
  sync();
})();
