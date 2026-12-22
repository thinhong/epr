/* Figure 5: a mechanistic design, built in five steps on 5 years (260 weeks) after a burn-in
   of 60 years. A seasonally forced chain-binomial SIR model with one-week generations, births
   and deaths at the same rate, and 1 imported infection a week; reports are a binomial share
   rho of the infections. One row per step (SIM.weekRows): 1 the seasonal transmission rate;
   2 the susceptibles; 3 the infections; 4 the reports; 5 the truth, read from a hidden quantity
   by a rule. A teaching model, not fitted to any disease. */
(function () {
  'use strict';
  const mount = document.querySelector('#viz-sim-sir');
  if (!mount) return;
  const C = SIMCORE, { sym } = SIM;
  const YRS = 5, T = YRS * 52, N = 1e6, T0 = 14;
  const state = { R0: 8, a: 0.25, nu: 0.02, rho: 0.15, rule: 'growth', seed: 5 };
  const par = () => ({ N, R0: state.R0, a: state.a, nu: state.nu, rho: state.rho, iota: 1, burn: 60, years: YRS, t0: T0 });
  let D = null, F = null;
  const cur = () => (F ? F.cur() : defWeek());

  /* ---- numbers as shown (the generator keeps beta, p, S/N and R at the rounding shown) ---- */
  const tr = (v, dp) => SIM.minus(String(+(+v).toFixed(dp) || 0));
  const big = v => SIM.minus(Math.round(v).toLocaleString('en-GB'));
  const pm = (v, dp) => (v < 0 ? `(${tr(v, dp)})` : tr(v, dp));
  const plural = (n, a, b) => (n === 1 ? a : b);
  const yearOf = t => Math.floor((t - 1) / 52) + 1, weekOf = t => ((t - 1) % 52) + 1;
  const kfmt = v => (v >= 1000 ? d3.format('~s')(v) : String(v));
  function compute() {
    D = C.sirSeries(par(), state.seed);
    D.nG = D.growth.filter(Boolean).length; D.nE = D.excess.filter(Boolean).length;
    D.nB = D.growth.filter((g, t) => g && D.excess[t]).length;
    D.peak = 1; for (let t = 2; t <= T; t++) if (D.I[t] > D.I[D.peak]) D.peak = t;
  }
  // start on the week with the most infections
  const defWeek = () => D.peak;
  compute();

  const card = SIM.card(mount, 'How one series is made: a transmission model');
  const L_ = String.raw;
  const ruleOn = (rule, t) => (rule === 'growth' ? D.growth[t] : D.excess[t]);
  const ex = EXPL.create({
    terms: {
      beta: { aria: 'beta t, the transmission rate', desc: () => `${sym('β', 't')}: how many people one infected person would infect in a week if everyone were susceptible. It moves with the season around ${sym('R', '0')}, highest in week ${T0} of each year. In week ${cur()} it is <b>${tr(D.beta[cur()], 3)}</b>.` },
      R0: { aria: 'R 0, the mean reproduction number', desc: () => `${sym('R', '0')} = <b>${state.R0}</b>: the mean of ${sym('β', 't')} over a year. A generation is one week here, so this is the number infected per infected person in a week, in a population with no immunity.` },
      a: { aria: 'a, the strength of the season', desc: () => `${sym('a')} = <b>${state.a}</b>: the strength of the season. ${sym('β', 't')} goes from ${tr(state.R0 * (1 - state.a), 2)} to ${tr(state.R0 * (1 + state.a), 2)}.${state.a ? '' : ' With 0 there is no season.'}` },
      S: { aria: 'S t, the susceptible people', desc: () => `${sym('S', 't')}: the people who can still be infected. An epidemic uses them up and births refill them, so a large epidemic is often followed by a small one. Where ${sym('S')}/${sym('N')} is above the dashed line 1/${sym('β', 't')}, each infection leads to more than one new one (${sym('R', 't')} > 1).` },
      births: { aria: 'the births of week t', desc: () => `Births: a Poisson number with mean ${sym('ν')}${sym('N')}/52 = ${big(state.nu * N / 52)} a week. Everyone is born susceptible.` },
      deaths: { aria: 'the deaths of week t', desc: () => `Deaths of susceptible people: each dies in a week with chance ${sym('ν')}/52, so the population stays near ${sym('N')} = 1,000,000.` },
      nu: { aria: 'nu, the birth and death rate', desc: () => `${sym('ν')} = <b>${state.nu}</b> a year: the birth rate, and the death rate. It sets how fast the susceptibles are refilled: ${big(state.nu * N / 52)} births a week.` },
      p: { aria: 'p t, the chance of infection', desc: () => `${sym('p', 't')}: the chance that a susceptible person is infected next week. It grows with the infected ${sym('I', 't')} and with ${sym('β', 't')}; ${sym('ι')} = 1 imported infection a week keeps the chain from dying out.` },
      I: { aria: 'I t, the infections', desc: () => `${sym('I', 't')}: the new infections of week ${sym('t')}, the infected people of that week. They recover after one week. In week ${cur()}: <b>${big(D.I[cur()])}</b>.` },
      C: { aria: 'C t, the reported cases', desc: () => `${sym('C', 't')}: the reported cases, the bars. This is the series a method sees. The line is ${sym('ρ')}${sym('I', 't')}, the reports to expect.` },
      rho: { aria: 'rho, the share reported', desc: () => `${sym('ρ')} = <b>${state.rho}</b>: the chance that an infection is reported. It changes the reports only, not the epidemic.` },
      Rt: { aria: 'R t, the reproduction number', desc: () => `${sym('R', 't')}: how many people one infected person infects in week ${sym('t')}. Above 1 the infections grow, below 1 they shrink. The generator knows it; no data show it.` },
      growth: { aria: 'the growth rule', desc: () => `The growth rule: week ${sym('t')} is an epidemic week when ${sym('R', 't')} > 1. It marks the rising part of each epidemic, and also quiet weeks in which few people are infected but the susceptibles have built up: <b>${D.nG}</b> of ${T} weeks here.` },
      excess: { aria: 'the excess rule', desc: () => `The excess rule: week ${sym('t')} is an epidemic week when its infections are above ${sym('Ī')} = ${big(D.Ibar)}, their mean over the 5 years. It marks the weeks around each peak, rising and falling: <b>${D.nE}</b> of ${T} weeks here. The two rules agree on ${D.nB} epidemic weeks.` }
    },
    onFocus: k => { if (F) F.focus(k); }
  });

  const LIVE = [null,
    t => `Week <b>${t}</b> (week ${weekOf(t)} of year ${yearOf(t)}): ${sym('β')} = ${state.R0} × (1 + ${state.a} × cos(2π(${t} − ${T0})/52)) = ${state.R0} × (1 + ${state.a} × ${pm(D.cs[t], 3)}) = <b>${tr(D.beta[t], 3)}</b>.`,
    t => `${sym('S')} = ${big(D.S[t])}, so ${sym('S')}/${sym('N')} = <b>${tr(D.sN[t], 3)}</b>. Next week: ${sym('S')} = ${big(D.S[t])} − ${big(D.I[t + 1])} + ${big(D.births[t])} − ${big(D.deaths[t])} = ${big(D.S[t + 1])}.`,
    t => `From week ${t - 1}: ${sym('p')} = 1 − e<sup>−${tr(D.beta[t - 1], 3)} × (${big(D.I[t - 1])} + 1)/1,000,000</sup> = ${String(D.p[t - 1])}, so ${sym('I')} ~ Bin(${big(D.S[t - 1])}, ${String(D.p[t - 1])}), with mean ${big(D.S[t - 1] * D.p[t - 1])}. The draw: ${sym('I')} = <b>${big(D.I[t])}</b>.`,
    t => (D.I[t] ? `${sym('C')} = <b>${big(D.C[t])}</b>: ${D.I[t] === 1 ? 'the one infection is' : `each of the ${big(D.I[t])} infections is`} reported with chance ${sym('ρ')} = ${state.rho}, so the mean is ${state.rho} × ${big(D.I[t])} = ${tr(state.rho * D.I[t], 2)}.` : `${sym('C')} = <b>0</b>: there are no infections in week ${t}.`),
    t => { const g = D.growth[t], e = D.excess[t], R = `${tr(D.beta[t], 3)} × ${tr(D.sN[t], 3)} = <b>${tr(D.R[t], 3)}</b>`;
      const yes = on => (on ? 'an <b>epidemic week</b>' : '<b>not</b> an epidemic week');
      return state.rule === 'growth'
        ? `${sym('R')} = ${sym('β')}${sym('S')}/${sym('N')} = ${R} ${g ? '>' : '≤'} 1: ${yes(g)} by the growth rule. The excess rule says ${e ? 'yes' : 'no'}: ${sym('I')} = ${big(D.I[t])} ${e ? '>' : '≤'} ${sym('Ī')} = ${big(D.Ibar)}.`
        : `${sym('I')} = <b>${big(D.I[t])}</b> ${e ? '>' : '≤'} ${sym('Ī')} = ${big(D.Ibar)}: ${yes(e)} by the excess rule. The growth rule says ${g ? 'yes' : 'no'}: ${sym('R')} = ${R.replace(/<\/?b>/g, '')}.`; }
  ];
  const LINES = [null,
    [{ tex: L_`\class{t-beta}{\beta_t} = \class{t-R0}{R_0}\left(1 + \class{t-a}{a}\cos\left(2\pi(t - 14)/52\right)\right)` }],
    [{ tex: L_`\class{t-S}{S_{t+1}} = S_t - \class{t-I}{I_{t+1}} + \class{t-births}{B_t} - \class{t-deaths}{D_t}` },
     { tex: L_`\class{t-births}{B_t} \sim \operatorname{Poisson}(\class{t-nu}{\nu} N/52)` },
     { tex: L_`\class{t-deaths}{D_t} \sim \operatorname{Bin}(S_t - I_{t+1},\ \class{t-nu}{\nu}/52)` },
     { tex: L_`N = 1{,}000{,}000`, muted: true }],
    [{ tex: L_`\class{t-p}{p_t} = 1 - e^{-\beta_t (I_t + \iota)/N}` },
     { tex: L_`\class{t-I}{I_{t+1}} \sim \operatorname{Bin}(\class{t-S}{S_t},\ \class{t-p}{p_t})` },
     { tex: L_`\iota = 1 \text{ imported infection a week}`, muted: true }],
    [{ tex: L_`\class{t-C}{C_t} \sim \operatorname{Bin}(\class{t-I}{I_t},\ \class{t-rho}{\rho})` }],
    [{ tex: L_`\class{t-Rt}{R_t} = \class{t-beta}{\beta_t}\,\class{t-S}{S_t}/N` },
     { tex: L_`\class{t-growth}{\text{growth rule: } R_t > 1}` },
     { tex: L_`\class{t-excess}{\text{excess rule: } I_t > \bar{I}}` },
     { tex: L_`\bar{I} = \text{mean of } I_t \text{ over the 5 years}`, muted: true }]
  ];

  /* ---- the rows ---- */
  const { lineTop, barsPath, stripPath, outlineBar, pLabel, rowAxis, stripLabel } = SIM;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  function yearGrid(g, G, r) {
    for (let y = 1; y < YRS; y++) { const x = G.x(52 * y + 1) + 0.5;
      g.append('line').attr('x1', x).attr('x2', x).attr('y1', G.top - 4).attr('y2', G.yb(r)).attr('stroke', 'var(--rule2)').attr('stroke-width', 1); }
  }
  const hline = (g, G, y, v, k, col, dash) => g.append('line').attr('class', 'dimmable').attr('data-k', k).attr('x1', G.L).attr('x2', G.W - G.R).attr('y1', y(v)).attr('y2', y(v))
    .attr('stroke', col).attr('stroke-width', 1.3).attr('stroke-dasharray', dash);
  const label = (gL, G, y, text, cls, k, below) => gL.append('text').attr('class', `lab ${cls} halo dimmable`).attr('data-k', k).attr('x', G.W - G.R - 3).attr('y', y + (below ? 13 : -4)).attr('text-anchor', 'end').text(text);
  // the weeks in which a value is above a line, as bars from the line up to the value
  function aboveBars(G, y, vals, line, keep, n) {
    let p = ''; const yl = y(line).toFixed(1);
    for (let t = 1; t <= n; t++) if (keep[t]) p += `M${G.x(t).toFixed(1)},${yl}V${y(vals[t]).toFixed(1)}h${G.bw.toFixed(1)}V${yl}Z`;
    return p;
  }
  let syncR0 = null, syncA = null, syncNu = null, syncRho = null, syncRule = null;
  const ROWS = [
    { title: 'The season: the transmission rate', lines: LINES[1], live: LIVE[1], h: 104, aria: 'The transmission rate of every week, around its mean R0',
      axis: (r, g, G) => { rowAxis(g, G.yB(r), G, r); yearGrid(g, G, r); },
      controls: div => {
        syncR0 = SIM.range(div, { key: sym('R', '0'), aria: 'R 0, the mean of the transmission rate', min: 2, max: 16, step: 0.5,
          get: () => state.R0, set: v => { state.R0 = v; fresh(); }, ticks: [2, 6, 10, 16], tickFmt: v => v, fmt: v => `R<sub>0</sub> = ${v}`,
          desc: v => `at the start of an epidemic, one infection makes about ${v} new ones a week` });
        syncA = SIM.range(div, { key: sym('a'), aria: 'a, the strength of the season', min: 0, max: 0.5, step: 0.05,
          get: () => state.a, set: v => { state.a = v; fresh(); }, ticks: [0, 0.25, 0.5], tickFmt: v => v, fmt: v => `a = ${v}`,
          desc: v => (v ? `${sym('β', 't')} goes from ${tr(state.R0 * (1 - v), 2)} to ${tr(state.R0 * (1 + v), 2)}` : 'no season') });
      },
      draw: (r, { g, gL, v, G }) => {
        const y = G.yB(r), n1 = Math.ceil(T * clamp01(v));
        for (let k = 1; k <= YRS; k++) gL.append('text').attr('class', 'ax ax-mid').attr('x', (G.x(52 * (k - 1) + 1) + G.x(52 * k + 1)) / 2).attr('y', G.top - 1).text(`year ${k}`);
        hline(g, G, y, state.R0, 'R0', 'var(--muted)', '5 4');
        // the label of R0 sits above its line where beta is lowest, in week 40 of year 1
        if (v >= 1 && !G.small) gL.append('text').attr('class', 'lab mu halo dimmable').attr('data-k', 'R0').attr('x', G.xc(T0 + 26)).attr('y', y(state.R0) - 5).attr('text-anchor', 'middle').text(`R₀ = ${state.R0}`);
        g.append('path').attr('class', 'dimmable').attr('data-k', 'beta a').attr('d', lineTop(G, D.beta, y, n1)).attr('fill', 'none').attr('stroke', 'var(--head)').attr('stroke-width', 1.8).attr('stroke-linejoin', 'round');
      },
      probe: (r, { g, w, G }) => { const y = G.yB(r), yy = y(D.beta[w]);
        g.append('circle').attr('cx', G.xc(w)).attr('cy', yy).attr('r', 4.5).attr('fill', 'var(--cobalt)').attr('stroke', 'var(--bg)').attr('stroke-width', 1.5);
        pLabel(G, g, G.xc(w), yy - 8, `β = ${tr(D.beta[w], 3)}`); } },
    { title: 'The susceptible people', lines: LINES[2], live: LIVE[2], h: 118, aria: 'The share of susceptible people, and the line 1 over beta above which the infections grow',
      axis: (r, g, G) => { rowAxis(g, G.yS(r), G, r, 3, d3.format('.2f')); yearGrid(g, G, r); },
      controls: div => {
        syncNu = SIM.range(div, { key: sym('ν'), aria: 'nu, the birth and death rate a year', min: 0.01, max: 0.05, step: 0.005,
          get: () => state.nu, set: v => { state.nu = v; fresh(); }, ticks: [0.01, 0.03, 0.05], tickFmt: v => v, fmt: v => `ν = ${v}`,
          desc: v => `${big(v * N / 52)} births a week, and the same share of deaths` });
      },
      draw: (r, { g, gL, v, G }) => {
        const y = G.yS(r), n1 = Math.ceil(T * clamp01(v)), inv = D.beta.map(b => 1 / b);
        g.append('path').attr('class', 'dimmable').attr('data-k', 'S Rt').attr('d', lineTop(G, inv, y, n1)).attr('fill', 'none').attr('stroke', 'var(--muted)').attr('stroke-width', 1.3).attr('stroke-dasharray', '5 4');
        g.append('path').attr('class', 'dimmable').attr('data-k', 'S').attr('d', lineTop(G, D.sN, y, n1)).attr('fill', 'none').attr('stroke', 'var(--head)').attr('stroke-width', 2).attr('stroke-linejoin', 'round');
        if (v >= 1) { const t = G.small ? 30 : 20;
          gL.append('text').attr('class', 'lab mu halo dimmable').attr('data-k', 'S Rt').attr('x', G.xc(t)).attr('y', y(inv[t]) + (inv[t] > D.sN[t] ? -5 : 14)).text('1/β'); }
      },
      probe: (r, { g, w, G }) => { const y = G.yS(r), yy = y(D.sN[w]);
        g.append('circle').attr('cx', G.xc(w)).attr('cy', yy).attr('r', 4.5).attr('fill', 'var(--cobalt)').attr('stroke', 'var(--bg)').attr('stroke-width', 1.5);
        pLabel(G, g, G.xc(w), yy - 8, `S/N = ${tr(D.sN[w], 3)}`); } },
    { title: 'The infections', lines: LINES[3], live: LIVE[3], h: 112, aria: 'The new infections of every week',
      axis: (r, g, G) => { rowAxis(g, G.yI(r), G, r, 2, kfmt); yearGrid(g, G, r); },
      draw: (r, { g, v, G }) => {
        const y = G.yI(r), f = v < 1 ? t => clamp01((v * (T + 40) - t) / 40) : null;
        g.append('path').attr('class', 'dimmable').attr('data-k', 'I').attr('d', barsPath(G, D.I, y, f)).attr('fill', 'var(--amber)').attr('opacity', .85);
      },
      probe: (r, { g, w, G }) => { const y = G.yI(r);
        outlineBar(g, G.x(w) + 0.5, G.yb(r), y(D.I[w]), G.bw - 1); pLabel(G, g, G.xc(w) + G.cw / 2, y(D.I[w]) - 6, `I = ${big(D.I[w])}`); } },
    { title: 'The reports', lines: LINES[4], live: LIVE[4], h: 112, aria: 'The reported cases of every week, and the reports to expect',
      axis: (r, g, G) => { rowAxis(g, G.yC(r), G, r, 2, kfmt); yearGrid(g, G, r); },
      controls: div => {
        syncRho = SIM.range(div, { key: sym('ρ'), aria: 'rho, the chance that an infection is reported', min: 0.05, max: 1, step: 0.05,
          get: () => state.rho, set: v => { state.rho = v; fresh(); }, ticks: [0.05, 0.5, 1], tickFmt: v => v, fmt: v => `ρ = ${v}`,
          desc: v => `${tr(v * 100, 0)}% of infections are reported` });
      },
      draw: (r, { g, v, G }) => {
        const y = G.yC(r), f = v < 1 ? t => clamp01((v * (T + 40) - t) / 40) : null;
        g.append('path').attr('class', 'dimmable').attr('data-k', 'C').attr('d', barsPath(G, D.C, y, f)).attr('fill', 'var(--teal)').attr('opacity', .6);
        g.append('path').attr('class', 'dimmable').attr('data-k', 'rho C').attr('d', lineTop(G, D.I.map(i => state.rho * i), y, T)).attr('fill', 'none').attr('stroke', 'var(--tealInk)').attr('stroke-width', 1.2).attr('opacity', .85);
      },
      probe: (r, { g, w, G }) => { const y = G.yC(r);
        outlineBar(g, G.x(w) + 0.5, G.yb(r), y(D.C[w]), G.bw - 1); pLabel(G, g, G.xc(w) + G.cw / 2, y(D.C[w]) - 6, `C = ${big(D.C[w])}`); } },
    { title: 'The truth, read from the model by a rule', lines: LINES[5], live: LIVE[5], h: 140, bot: 50, tickDy: 44,
      aria: 'The hidden quantity of the chosen rule, its line, and the epidemic weeks by both rules under the axis',
      axis: (r, g, G) => { const y = state.rule === 'growth' ? G.yR(r) : G.yI(r);
        rowAxis(g, y, G, r, state.rule === 'growth' ? 3 : 2, state.rule === 'growth' ? d3.format('.1f') : kfmt); yearGrid(g, G, r);
        stripLabel(g, G, r, 12, 'R > 1'); stripLabel(g, G, r, 26, 'I > Ī'); },
      controls: div => {
        syncRule = SIM.seg(div, { key: '<span class="w">rule</span>', aria: 'the rule that gives the truth', items: [['growth', 'growth: R<sub>t</sub> > 1'], ['excess', 'excess: I<sub>t</sub> > Ī']],
          get: () => state.rule, set: v => { state.rule = v; sync(); F.refresh(); } });
      },
      draw: (r, { g, gL, v, G }) => {
        const gr = state.rule === 'growth', y = gr ? G.yR(r) : G.yI(r), vals = gr ? D.R : D.I, line = gr ? 1 : D.Ibar, keep = gr ? D.growth : D.excess;
        const a = clamp01(v / 0.4), n1 = v < 1 ? Math.ceil(T * clamp01((v - 0.4) / 0.6)) : T, yb = G.yb(r);
        g.append('path').attr('class', 'dimmable').attr('data-k', gr ? 'growth Rt' : 'excess').attr('d', aboveBars(G, y, vals, line, keep, n1)).attr('fill', 'var(--cobalt)').attr('opacity', .35);
        hline(g, G, y, line, gr ? 'growth Rt' : 'excess', 'var(--head)', '5 4').attr('opacity', a);
        if (a >= 1) label(gL, G, y(line), gr ? 'R = 1' : `Ī = ${big(D.Ibar)}`, 'mu', gr ? 'growth' : 'excess');
        g.append('path').attr('class', 'dimmable').attr('data-k', gr ? 'Rt' : 'I').attr('d', lineTop(G, vals, y, T)).attr('fill', 'none')
          .attr('stroke', gr ? 'var(--head)' : 'var(--amber)').attr('stroke-width', 1.6).attr('stroke-linejoin', 'round').attr('opacity', a);
        // both truths under the axis; the chosen rule in blue, the other in grey
        g.append('path').attr('class', 'dimmable').attr('data-k', 'growth').attr('d', stripPath(G, D.growth.map((x, t) => x && t <= n1), yb + 8, 8)).attr('fill', gr ? 'var(--cobalt)' : 'var(--inactive)');
        g.append('path').attr('class', 'dimmable').attr('data-k', 'excess').attr('d', stripPath(G, D.excess.map((x, t) => x && t <= n1), yb + 22, 8)).attr('fill', gr ? 'var(--inactive)' : 'var(--cobalt)');
      },
      probe: (r, { g, w, G }) => { const gr = state.rule === 'growth', y = gr ? G.yR(r) : G.yI(r), val = gr ? D.R[w] : D.I[w], yy = y(val);
        g.append('circle').attr('cx', G.xc(w)).attr('cy', yy).attr('r', 4.5).attr('fill', ruleOn(state.rule, w) ? 'var(--cobalt)' : 'var(--bg)').attr('stroke', ruleOn(state.rule, w) ? 'var(--bg)' : 'var(--cobalt)').attr('stroke-width', 1.6);
        pLabel(G, g, G.xc(w), yy - 8, gr ? `R = ${tr(val, 3)}` : `I = ${big(val)}`); } }
  ];
  const say = st => ({
    idle: 'Press <b>Show how</b> to build the series one step at a time.',
    1: `<b>Step 1 of 5.</b> The season: the transmission rate is highest in week ${T0} of each year.`,
    2: '<b>Step 2 of 5.</b> The susceptibles: each epidemic uses them up, and births refill them.',
    3: '<b>Step 3 of 5.</b> The infections: each week’s come from the week before.',
    4: '<b>Step 4 of 5.</b> The reports: a share of the infections. This is what a method sees.',
    5: `<b>Step 5 of 5.</b> The truth, read from the model by the ${state.rule} rule.`,
    done: 'Done. Point at any week to read its numbers in every row.'
  }[st] || '');
  F = SIM.weekRows({ card, ex, T, rows: ROWS, say, week: defWeek(), dur: [1500, 1600, 1600, 1500, 1800], L: 44,
    newDraw: () => { state.seed++; fresh(); },
    ticks: G => (G.small ? [1, 131, 260] : [1, 53, 105, 157, 209, 260]),
    geom: G => {
      const sv = D.sN.slice(1, T + 1).concat(D.beta.slice(1, T + 1).map(b => 1 / b)), s0 = d3.min(sv), s1 = d3.max(sv), sp = (s1 - s0) * 0.08 || 0.01;
      const rv = D.R.slice(1, T + 1), r0 = Math.min(d3.min(rv), 0.9), r1 = Math.max(d3.max(rv), 1.1), rp = (r1 - r0) * 0.08;
      const imax = SIM.niceMax(d3.max(D.I.slice(1, T + 1)) * 1.04), cmax = SIM.niceMax(Math.max(d3.max(D.C), state.rho * d3.max(D.I.slice(1, T + 1))) * 1.04);
      G.yB = r => d3.scaleLinear().domain([Math.max(0, state.R0 * (1 - state.a - 0.15)), state.R0 * (1 + state.a + 0.15)]).range([G.yb(r), G.top]);
      G.yS = r => d3.scaleLinear().domain([s0 - sp, s1 + sp]).range([G.yb(r), G.top]);
      G.yI = r => d3.scaleLinear().domain([0, imax]).range([G.yb(r), G.top]);
      G.yC = r => d3.scaleLinear().domain([0, cmax]).range([G.yb(r), G.top]);
      G.yR = r => d3.scaleLinear().domain([r0 - rp, r1 + rp]).range([G.yb(r), G.top]);
    } });
  SIM.legend(card.root, [[SIM.sw('var(--amber)', .85), 'infections'], [SIM.sw('var(--teal)', .6), 'reports'], [SIM.sw('var(--cobalt)', 1), 'epidemic week by the chosen rule'], [SIM.sw('var(--inactive)', 1), 'by the other rule']]);
  card.root.append('div').attr('class', 'hint').html('Point at a week (tap on a phone): the blue line marks it in every row, and the line under each formula works out its numbers. Switch the <b>rule</b> in row 5: the two strips under its axis show where the two truths differ.');
  function status() { card.status(`${state.rule} rule: ${state.rule === 'growth' ? D.nG : D.nE} epidemic weeks`); }
  function sync() { syncR0(); syncA(); syncNu(); syncRho(); syncRule(); status(); }
  function fresh() { compute(); sync(); F.refresh(defWeek()); }
  sync();
})();
