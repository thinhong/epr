/* ============================================================
   Bayes figure 1: the predictive distribution of one week, drawn
   upright beside the weekly cases so that both share the case axis
   (#viz-bayes-predictive).
   The method is surveillance::bayes() with its defaults: the 6 weeks
   before week t are the reference weeks (b = 0, w = 6, actY = TRUE),
   alpha = 0.05. With S their sum and n = 6,
       expected count ~ Gamma(S + 1/2, n), mean (S + 1/2)/n,
       y_t ~ NB(size = S + 1/2, prob = n/(n + 1)),
       U_t = smallest k with P(y_t <= k) >= 0.95,  signal if y_t > U_t.
   Checked against the package. The counts are simulated: Poisson
   with mean 8, plus an outbreak in weeks 20 to 25.
   The distribution is a quantile dotplot: 100 dots at its quantiles
   0.5%, 1.5%, ..., 99.5%, so each dot stands for 1% of the probability.
   P(y_t <= U_t) >= 0.95, so at most 5 dots lie above the threshold.
   ============================================================ */

(function () {
  const Y = [5, 9, 6, 7, 8, 8, 6, 10, 9, 7, 9, 7, 6, 12, 9, 6, 5, 11, 8, 9,
             17, 20, 18, 15, 13, 5, 9, 6, 7, 6];
  const N = Y.length, R = 6, LEVEL = 0.95, DOTS = 100, ROW = 14;         // ROW: the longest row of dots in any week

  const week = Y.map((y, i) => {
    if (i < R) return null;
    const ref = Y.slice(i - R, i), S = ref.reduce((s, v) => s + v, 0);
    const pmf = BAYES.nbPmf(S + 0.5, R / (R + 1), 80), U = BAYES.quantile(pmf, LEVEL), row = {};
    const dots = Array.from({ length: DOTS }, (v, d) => {
      const k = BAYES.quantile(pmf, (d + 0.5) / DOTS);
      row[k] = (row[k] || 0) + 1;
      return { k, c: row[k] - 1 };
    });
    return { y, ref, S, U, dots, mean: (S + 0.5) / R, lo: BAYES.gammaQ(0.025, S + 0.5, R), hi: BAYES.gammaQ(0.975, S + 0.5, R),
             upTo: BAYES.upTo(pmf, U), over: dots.filter(d => d.k > U).length, alarm: y > U };
  });
  const FIRST = week.findIndex(w => w && w.alarm);                        // week 21

  const TEXT = {
    en: {
      title: 'The predictive distribution of one week', cases: 'Weekly cases', made: 'simulated data', unit: 'week',
      dist: t => `Predictive distribution of week ${t}`, distShort: 'Predictive distribution', dot: '100 dots, each is 1%', dotShort: 'each dot is 1%',
      ref: '6 reference weeks', thr: u => `threshold of ${u}`, over: n => `${n} dots above the`,
      mean: m => `expected ${m} cases`, range: (a, b) => `95%: ${a} to ${b}`,
      k: ['6 reference weeks', 'Expected count', 'Epidemic threshold'], u: 'cases',
      status: (t, d) => `Week ${t}: ${d.y} cases, ${d.alarm ? 'signal' : 'no signal'}`,
      say: (t, d) => `Week ${t}: ${d.y} cases, threshold of ${d.U}, ${d.alarm ? 'signal' : 'no signal'}`,
      right: 146, hint: 'Drag the chart sideways, or use the slider, to see other weeks.'
    },
    vi: {
      title: 'Phân phối dự báo của một tuần', cases: 'Số ca mỗi tuần', made: 'số liệu mô phỏng', unit: 'tuần',
      dist: t => `Phân phối dự báo của tuần ${t}`, distShort: 'Phân phối dự báo', dot: '100 chấm, mỗi chấm là 1%', dotShort: 'mỗi chấm là 1%',
      ref: '6 tuần tham chiếu', thr: u => `ngưỡng ${u} ca`, over: n => `${n} chấm nằm trên`,
      mean: m => `kỳ vọng ${m} ca`, range: (a, b) => `95%: ${a} đến ${b}`,
      k: ['6 tuần tham chiếu', 'Số ca kỳ vọng', 'Ngưỡng dịch'], u: 'ca',
      status: (t, d) => `Tuần ${t}: ${d.y} ca, ${d.alarm ? 'báo động' : 'không báo động'}`,
      say: (t, d) => `Tuần ${t}: ${d.y} ca, ngưỡng ${d.U} ca, ${d.alarm ? 'báo động' : 'không báo động'}`,
      right: 142, hint: 'Kéo ngang biểu đồ hoặc dùng thanh trượt để xem các tuần khác.'
    }
  };

  /* ---- the plot -------------------------------------------------------
     Week t always stands at the same place, with the weeks before it on its
     left and its distribution on its right: what is not known yet is not
     drawn. The bars sit in one group that moves with pos (0 is week 1).
     o: { H: height of the plot, top: end of the case axis }, for print */
  function scene(svg, W, o = {}) {
    const T = TEXT[BAYES.lang()], f = BAYES.num, { bar, mix, ease } = BAYES, small = W < 520;
    const top = o.top || 29, H = o.H || (small ? 209 : 248), A0 = 40, A1 = A0 + H, Ht = A1 + 56;
    const unit = H / top, L = 34, gap = small ? 18 : 28, Dw = ROW * unit, Rw = small ? 34 : T.right;
    const shown = small ? 13 : 21, step = (W - L - gap - Dw - Rw) / shown, bw = step * (small ? 0.72 : 0.7);
    const xn = L + (shown - 0.5) * step, x0 = xn + step / 2 + gap, xi = x0 - gap / 2 - 1, xe = x0 + Dw;
    const y = v => A1 - v * unit;
    svg.attr('width', W).attr('height', Ht).attr('viewBox', `0 0 ${W} ${Ht}`);
    const g = svg.append('g'), p = BAYES.pen(g);

    // headings, axis and grid
    p.text('b-head', 0, 13, T.cases);
    p.text('b-sub', 0, 31, T.made);
    const head = p.text('b-head', small ? W : x0, 13), sub = p.text('b-sub', small ? W : x0, 31, small ? T.dotShort : T.dot);
    if (small) { head.classed('is-end', true).text(T.distShort); sub.classed('is-end', true); }
    for (let v = 0; v <= top - 1; v += 5) {
      p.line(v ? 'b-grid' : 'b-base', L, v ? xe : xn + step / 2, y(v), y(v));
      p.text('b-tick is-y', L - 7, y(v) + 4, v);
    }
    p.text('b-tick is-unit', 0, A1 + 19, T.unit);

    // the weeks
    const move = g.append('g'), belt = move.append('g'), q = BAYES.pen(belt);
    BAYES.clip(svg, move, L - 1, x0 - 4, Ht);
    const bars = Y.map((v, j) => ({ j, h: -1, el: q.path('b-bar').attr('transform', `translate(${j * step - bw / 2},0)`) }));
    const past = Y.map((v, j) => (week[j] && week[j].alarm ? belt.append('circle').attr('class', 'b-past').attr('cx', j * step).attr('cy', y(v) - 7).attr('r', small ? 2.4 : 3) : null));
    const ticks = Y.map((v, j) => (j === 0 || (j + 1) % 5 === 0 ? q.text('b-tick', j * step, A1 + 19, j + 1) : null));
    const now = p.text('b-tick is-now', xn, A1 + 19);

    // the six reference weeks: a bracket under their numbers
    const ra = xn - (R + 0.5) * step + 1.5, rb = xn - 0.5 * step - 1.5;
    p.path('b-bracket', `M${ra},${A1 + 28}v5H${rb}v-5`);
    p.text('b-label is-ref is-mid', (ra + rb) / 2, A1 + 50, T.ref);

    // the expected count: the mean of the reference weeks, and how uncertain it is
    const mean = p.line('b-mean', ra, xi, 0, 0), range = p.line('b-range', xi, xi, 0, 0), knob = g.append('circle').attr('class', 'b-knob').attr('cx', xi).attr('r', small ? 3.2 : 3.8);

    // the threshold, then the distribution: a dot on the line is not above it
    const spine = p.line('b-base', x0 - 1, x0 - 1, A1, 0);
    const lx = xn - step * 0.62, limits = [p.line('b-limit is-under', lx, xn + bw / 2 + 1, 0, 0), p.line('b-limit', lx, xe + (small ? 3 : 6), 0, 0)];
    const dots = d3.range(DOTS).map(() => g.append('circle').attr('class', 'b-dot').attr('r', unit * 0.41).node());
    // the count of the week, over the lines that may cross it
    const front = g.append('g'), count = BAYES.pen(front).text('b-count', 0, 0);
    const xl = small ? xe + 7 : xe + 13;
    const names = small
      ? { thr: p.text('b-label is-thr is-big', xl, 0) }
      : { over: p.text('b-label is-thr is-soft', xl, 0), thr: p.text('b-label is-thr', xl, 0), mean: p.text('b-label is-ref', xl, 0), range: p.text('b-label is-ref is-soft', xl, 0) };

    const rise = d => 1 - ease(d / 0.85);                   // height of a bar d weeks before its week has come
    let hot = null, lastT = -1, lastI = -1;

    function draw(pos) {
      const i = Math.floor(pos), t = pos - i, m = ease(t), a = week[i], b = week[Math.min(i + 1, N - 1)], w = Math.round(pos);
      [belt, front].forEach(n => n.attr('transform', `translate(${xn - pos * step},0)`));
      bars.forEach(d => {
        const h = rise(Math.max(0, d.j - pos));
        if (h !== d.h) { d.h = h; d.el.attr('d', bar(0, mix(A1, y(Y[d.j]), h), bw, A1)); }
      });
      const h = rise(Math.max(0, w - pos)), isHot = week[w].alarm && Y[w] * h > week[w].U;
      if (isHot !== hot) { hot = isHot; bars[w].el.classed('is-alarm', hot); }
      count.attr('x', w * step + (Y[w - 1] > Y[w] ? (small ? 2 : 3.5) : 0)).attr('y', mix(A1, y(Y[w]), h) - 7).attr('opacity', BAYES.clamp(1 - 2.6 * Math.abs(w - pos), 0, 1));
      if (t === lastT && i === lastI) return;
      lastT = t; lastI = i;
      for (let d = 0; d < DOTS; d++) {
        const u = a.dots[d], v = b.dots[d];
        dots[d].setAttribute('cx', x0 + (mix(u.c, v.c, m) + 0.5) * unit);
        dots[d].setAttribute('cy', y(mix(u.k, v.k, m)));
      }
      const yu = y(mix(a.U, b.U, m)), ym = y(mix(a.mean, b.mean, m));
      limits.forEach(l => l.attr('y1', yu).attr('y2', yu));
      mean.attr('y1', ym).attr('y2', ym);
      range.attr('y1', y(mix(a.lo, b.lo, m)) - 3).attr('y2', y(mix(a.hi, b.hi, m)) + 3);     // its round ends add 3 px
      knob.attr('cy', ym);
      spine.attr('y2', y(mix(a.dots[DOTS - 1].k, b.dots[DOTS - 1].k, m) + 1.4));
      names.thr.attr('y', yu + (small ? 5 : 4.5));
      if (small) return;
      names.over.attr('y', yu - 13);
      names.mean.attr('y', ym + 4.5);
      names.range.attr('y', ym + 22);
    }

    // what changes when another week is chosen
    function label(w) {
      const d = week[w];
      bars.forEach(b => b.el.attr('class', 'b-bar ' + (b.j >= w ? 'is-now' : b.j >= w - R ? 'is-ref' : 'is-old')));
      hot = null;
      past.forEach((c, j) => { if (c) c.classed('is-off', j >= w); });
      ticks.forEach((c, j) => { if (c) c.classed('is-off', j > w || (w - j) * step < 21 || xn - (w - j) * step < L + 5); });
      dots.forEach((n, k) => n.setAttribute('class', 'b-dot' + (d.dots[k].k > d.U ? ' is-over' : '')));
      now.text(w + 1);
      count.text(d.y).classed('is-alarm', d.alarm);
      if (small) { names.thr.text(d.U); return; }
      head.text(T.dist(w + 1));
      names.over.text(T.over(d.over));
      names.thr.text(T.thr(d.U));
      names.mean.text(T.mean(f(d.mean, 1)));
      names.range.text(T.range(f(d.lo, 1), f(d.hi, 1)));
    }
    return { draw, label, step: () => step, weekAt: (px, pos) => Math.round(pos - (xn - px) / step) };
  }

  /* ---- the card ---------------------------------------------------------- */
  let now = FIRST;
  BAYES.figure('#viz-bayes-predictive', el => {
    const T = TEXT[BAYES.lang()], f = BAYES.num, pc = v => f(v * 100, 1) + '%';
    const card = VIZ.card(el, { title: T.title, status: ' ' });
    const strip = BAYES.strip(card.body);
    const chart = card.body.append('div').attr('class', 'bayes-chart is-drag');
    const svg = chart.append('svg').attr('role', 'img');
    const say = w => T.say(w, week[w - 1]);
    let plot = null;
    const line = BAYES.timeline(card.body, {
      min: R + 1, max: N, at: now + 1, say, marks: d3.range(R, N).filter(i => week[i].alarm).map(i => i + 1),
      draw: pos => plot && plot.draw(pos - 1),
      week(w) {
        const d = week[w - 1];
        now = w - 1;
        if (plot) plot.label(now);
        strip([
          { k: T.k[0], v: String(d.S), u: T.u, s: d.ref.join(' + ') },
          { k: T.k[1], v: f(d.mean, 1), u: T.u, s: `(${d.S} + 1/2)/6<span class="is-phone">; ${T.range(f(d.lo, 1), f(d.hi, 1))}</span>`, c: 'is-ref' },
          { k: T.k[2], v: String(d.U), u: T.u, s: `P(y \u2264 ${d.U}) = ${pc(d.upTo)}`, c: 'is-thr' }
        ]);
        card.setStatus(T.status(w, d), d.alarm ? 'alarm' : 'ok');
        svg.attr('aria-label', say(w));
      }
    });
    card.body.append('p').attr('class', 'bayes-hint').text(T.hint);
    BAYES.drag(svg, line, {
      step: () => plot.step(),
      weekAt(px) { const w = plot.weekAt(px, line.pos() - 1); return w >= R && w <= line.pos() - 1 ? w + 1 : null; }
    });
    CUSUM.onWidth(chart.node(), w => {
      if (!w) return;
      svg.selectAll('*').remove();
      plot = scene(svg, Math.max(286, w));
      line.again();
    });
    return line.stop;
  });

  // the static frame for the PDF: the week of the first signal, on a shorter axis
  BAYES.frames.predictive = (svg, W) => {
    const s = scene(svg, W, { H: 182, top: 18.7 });
    s.label(FIRST);
    s.draw(FIRST);
  };
})();
