/* ============================================================
   Bayes figure 3: reporting delay (#viz-bayes-delay).
   At the end of week t some cases of the last weeks are not reported
   yet. The figure shows the cases reported so far (filled) and still
   to come (outlined), with the thresholds that
   surveillance::bodaDelay() gives for these partial counts
       with delay = TRUE  (adj: for the cases reported so far) and
       with delay = FALSE (raw: as if every count were complete);
   b = 4, w = 3, noPeriods = 10, pastWeeksNotIncluded = 26,
   alpha = 0.05, mc.munu = 1000, mc.y = 100, version 1.22.1.
   The data are simulated: five earlier years with about 10 cases a
   week (negative binomial, size 20), an outbreak from week 21, and
   34, 28, 18, 11, 6 and 3% of cases reported after 0 to 5 weeks.
   As the weeks pass, the outlined bars fill up and the threshold of
   each week rises to its final level.
   ============================================================ */

(function () {
  // cases of weeks 10 to 28 by reporting delay, 0 to 5 weeks
  const W0 = 10, TRI = [
    [3, 1, 2, 1, 0, 0], [3, 2, 3, 0, 0, 0], [0, 6, 1, 3, 0, 0], [2, 1, 4, 0, 0, 0], [4, 6, 2, 0, 1, 1],
    [2, 1, 3, 0, 0, 1], [3, 1, 4, 1, 0, 0], [3, 5, 1, 2, 0, 0], [1, 1, 0, 0, 2, 0], [0, 1, 3, 1, 0, 0],
    [2, 0, 0, 1, 1, 0], [6, 4, 0, 1, 1, 0], [7, 11, 2, 1, 0, 1], [10, 6, 6, 2, 3, 0], [2, 7, 2, 4, 1, 1],
    [7, 4, 2, 1, 1, 0], [4, 3, 1, 1, 0, 1], [3, 2, 3, 1, 0, 2], [4, 4, 3, 0, 0, 1]];
  // thresholds of weeks t - 11 to t, worked out at the end of week t
  const THR = {
    21: { adj: [14, 14, 14, 15, 17, 16, 17, 17, 17, 16, 13, 8], raw: [14, 14, 14, 15, 16, 16, 17, 17, 18, 19, 19, 19] },
    22: { adj: [14, 14, 15, 17, 16, 17, 17, 18, 18, 16, 13, 8], raw: [14, 14, 15, 16, 16, 17, 17, 18, 19, 19, 19, 19] },
    23: { adj: [14, 15, 17, 16, 17, 17, 18, 19, 18, 16, 14, 8], raw: [14, 15, 16, 16, 17, 17, 18, 19, 19, 19, 19, 19] },
    24: { adj: [15, 17, 16, 17, 17, 18, 19, 19, 18, 17, 13, 9], raw: [15, 16, 16, 17, 17, 18, 19, 19, 19, 19, 19, 20] },
    25: { adj: [17, 16, 17, 17, 18, 19, 19, 19, 18, 17, 14, 9], raw: [16, 16, 17, 17, 18, 19, 19, 19, 19, 19, 20, 21] },
    26: { adj: [16, 17, 17, 18, 19, 19, 19, 20, 18, 18, 14, 9], raw: [16, 17, 17, 18, 19, 19, 19, 19, 19, 20, 21, 21] },
    27: { adj: [17, 17, 18, 19, 19, 19, 20, 20, 19, 18, 14, 8], raw: [17, 17, 18, 19, 19, 19, 19, 19, 20, 21, 21, 19] },
    28: { adj: [17, 18, 19, 19, 19, 20, 20, 21, 20, 18, 14, 8], raw: [17, 18, 19, 19, 19, 19, 19, 20, 21, 21, 19, 19] }
  };
  const BACK = 11, D = 5, TMIN = 21, TMAX = 28, OPEN = 23, TOP = 29, SUM = TRI.map(r => r.reduce((s, v) => s + v, 0));

  const got = (s, t) => (s > t ? 0 : TRI[s - W0].slice(0, t - s + 1).reduce((a, v) => a + v, 0));    // cases of week s reported by week t
  const thr = (key, s, t) => (s > t ? null : THR[t][key][s - t + BACK]);                              // undefined before week t - 11
  const hits = (key, t) => d3.range(t - BACK, t + 1).filter(s => got(s, t) > thr(key, s, t));

  const TEXT = {
    en: {
      title: 'Thresholds for incomplete counts', cases: 'Weekly cases', made: 'simulated data', unit: 'week',
      done: 'reported', late: 'not reported yet', thr: v => `threshold of ${v}`, adj: 'allowing for delays', raw: 'ignoring delays',
      k: t => [`Cases of week ${t}`, 'Threshold ignoring delays', 'Threshold allowing for delays'], u: 'cases', end: 'reported so far',
      hit: w => (w.length ? `<b>signal</b> in week${w.length > 1 ? 's' : ''} ${w.join(', ')}` : 'no signal'),
      status: (t, on) => `End of week ${t}: ${on ? 'signal' : 'no signal'}`, say: (t, a, b) => `End of week ${t}. Ignoring delays: ${a}. Allowing for delays: ${b}`,
      right: 140, hint: 'Press Play, or drag the chart sideways, to let the weeks pass.'
    },
    vi: {
      title: 'Ngưỡng khi số liệu chưa đầy đủ', cases: 'Số ca mỗi tuần', made: 'số liệu mô phỏng', unit: 'tuần',
      done: 'đã báo cáo', late: 'chưa báo cáo', thr: v => `ngưỡng ${v} ca`, adj: 'có tính độ trễ', raw: 'không tính độ trễ',
      k: t => [`Số ca của tuần ${t}`, 'Ngưỡng không tính độ trễ', 'Ngưỡng có tính độ trễ'], u: 'ca', end: 'đã báo cáo đến hiện tại',
      hit: w => (w.length ? `<b>báo động</b> tuần ${w.join(', ')}` : 'không báo động'),
      status: (t, on) => `Cuối tuần ${t}: ${on ? 'báo động' : 'không báo động'}`, say: (t, a, b) => `Cuối tuần ${t}. Không tính độ trễ: ${a}. Có tính độ trễ: ${b}`,
      right: 124, hint: 'Bấm nút chạy hoặc kéo ngang biểu đồ để xem các tuần tiếp theo.'
    }
  };

  /* ---- the plot: pos is the week that has just ended, or a point on the way to the next one ---- */
  function scene(svg, W, o = {}) {
    const T = TEXT[BAYES.lang()], { bar, mix, ease } = BAYES, small = W < 520;
    const H = o.H || (small ? 203 : 232), A0 = small ? 60 : 40, A1 = A0 + H, Ht = A1 + 28, unit = H / TOP;
    const L = 34, Rw = small ? 34 : T.right, shown = small ? 9 : 12, step = (W - L - Rw) / shown, bw = step * 0.7, xr = L + shown * step;
    const y = v => A1 - v * unit, X = s => (s - W0) * step;
    svg.attr('width', W).attr('height', Ht).attr('viewBox', `0 0 ${W} ${Ht}`);
    const g = svg.append('g'), p = BAYES.pen(g);

    // headings, key and axis
    p.text('b-head', 0, 13, T.cases);
    p.text('b-sub', 0, 31, T.made);
    let kx = small ? 0 : xr, ky = small ? 51 : 13;
    const key = [['b-key is-week', T.done], ['b-late', T.late]].map(([cls, name]) => ({ cls, t: p.text('b-sub is-key', 0, ky, name) }));
    key.forEach(k => { k.w = 18 + k.t.node().getComputedTextLength(); });
    if (!small) kx -= key[0].w + 16 + key[1].w;
    key.forEach(k => {
      g.append('rect').attr('class', k.cls).attr('x', kx + 0.5).attr('y', ky - 10.5).attr('width', 11).attr('height', 11).attr('rx', 2.5);
      k.t.attr('x', kx + 18);
      kx += k.w + 16;
    });
    for (let v = 0; v <= 25; v += 5) {
      p.line(v ? 'b-grid' : 'b-base', L, xr, y(v), y(v));
      p.text('b-tick is-y', L - 7, y(v) + 4, v);
    }
    p.text('b-tick is-unit', 0, A1 + 19, T.unit);

    // one group moves with pos; the names of the two lines stay at their free end
    const move = g.append('g'), belt = move.append('g'), q = BAYES.pen(belt);
    BAYES.clip(svg, move, L, xr, Ht);
    const gap = q.path('b-gap');
    const weeks = TRI.map((r, k) => {
      const s = W0 + k, c = belt.append('g').attr('transform', `translate(${X(s)},0)`), e = BAYES.pen(c);
      return { s, all: SUM[k], late: e.path('b-late'), bar: e.path('b-bar is-week'), n: e.text('b-in', 0, A1 - 6), tick: e.text('b-tick', 0, A1 + 19, s), last: '' };
    });
    const raw = q.path('b-raw'), halo = q.path('b-adj is-under'), adj = q.path('b-adj');
    const tail = { raw: p.line('b-raw', xr, xr + 7, 0, 0), adj: p.line('b-adj', xr, xr + 7, 0, 0) }, xl = xr + (small ? 11 : 14);
    const names = {}, name = (k, cls, soft) => {
      names[k] = [p.text('b-label ' + cls + (small ? ' is-big' : ''), xl, 0)];
      if (!small) names[k].push(p.text('b-label is-soft ' + cls, xl, 0, soft));
    };
    name('raw', 'is-raw', T.raw);
    name('adj', 'is-thr', T.adj);

    function draw(pos) {
      const i = Math.floor(pos), n = Math.ceil(pos), m = ease(pos - i), from = i - shown + 1;
      belt.attr('transform', `translate(${xr - step / 2 - X(pos)},0)`);
      weeks.forEach(d => {
        const on = d.s >= from && d.s <= n, grow = d.s <= i ? 1 : m, a = mix(got(d.s, i), got(d.s, n), m), all = mix(0, d.all, grow);
        const sign = on ? `${a.toFixed(3)}|${all.toFixed(3)}` : '';
        if (sign === d.last) return;
        d.last = sign;
        d.bar.attr('d', on ? bar(-bw / 2, y(a), bw, A1, all - a > 0.02 ? 0.01 : 3) : null);
        d.late.attr('d', on && all - a > 0.02 ? outline(y(a), y(all)) : null);
        d.n.text(on && a >= 0.5 ? Math.round(a) : '').classed('is-out', y(0) - y(a) < 19).attr('y', y(0) - y(a) < 19 ? y(a) - 5 : A1 - 6);
      });

      // level of each line in each week: a week that ages moves to its next level, the new week starts where the last one was
      const at = (key, s) => {
        const a = s > i ? thr(key, i, i) : thr(key, s, i), b = thr(key, s, n);
        return a == null ? b : b == null ? a : mix(a, b, m);
      };
      const steps = (key, x1) => {
        let out = '';
        for (let s = Math.max(W0, Math.floor(x1 + 0.5)); s <= n; s++) {
          const a = Math.max(X(x1), X(s) - step / 2), v = at(key, s);
          if (v == null || a > X(s) + step / 2) continue;
          out += `${out ? 'L' : 'M'}${a},${y(v)}H${X(s) + step / 2}`;
        }
        return out;
      };
      const cut = pos + 0.5 - D, A = steps('adj', pos + 0.5 - shown), B = steps('raw', cut), C = steps('adj', cut);
      adj.attr('d', A);
      halo.attr('d', A);
      raw.attr('d', B);
      gap.attr('d', B + turn(C));
      const yr = y(at('raw', n)), ya = y(at('adj', n));
      tail.raw.attr('y1', yr).attr('y2', yr);
      tail.adj.attr('y1', ya).attr('y2', ya);
      [['raw', yr], ['adj', ya]].forEach(([k, v]) => names[k].forEach((t, j) => t.attr('y', small ? v + 5 : v + (j ? 13 : -4))));
    }
    // the open outline of the cases still to come
    const outline = (y1, y2) => { const a = bw / 2 - 0.6, r = Math.min(3, Math.max(0, y1 - y2)); return `M${-a},${y1}V${y2 + r}Q${-a},${y2} ${-a + r},${y2}H${a - r}Q${a},${y2} ${a},${y2 + r}V${y1}`; };
    // the same steps from right to left, to close the area between the two lines
    function turn(d) {
      const pts = [];
      d.replace(/[ML]([\d.-]+),([\d.-]+)H([\d.-]+)/g, (z, a, v, b) => { pts.push([a, v], [b, v]); });
      return pts.length ? pts.reverse().map(q => `L${q[0]},${q[1]}`).join('') + 'Z' : '';
    }

    function label(t) {
      const on = hits('adj', t);
      weeks.forEach(d => {
        const hot = on.includes(d.s);
        d.bar.classed('is-alarm', hot);
        d.n.classed('is-alarm', hot);
        d.tick.classed('is-now', d.s === t).classed('is-off', d.s > t || d.s < t - shown);
      });
      names.raw[0].text(small ? thr('raw', t, t) : T.thr(thr('raw', t, t)));
      names.adj[0].text(small ? thr('adj', t, t) : T.thr(thr('adj', t, t)));
    }
    return { draw, label, step: () => step, weekAt: (px, pos) => Math.round(pos - (xr - step / 2 - px) / step) };
  }

  let now = OPEN;
  BAYES.figure('#viz-bayes-delay', el => {
    const T = TEXT[BAYES.lang()];
    const card = VIZ.card(el, { title: T.title, status: ' ' });
    const strip = BAYES.strip(card.body);
    const chart = card.body.append('div').attr('class', 'bayes-chart is-drag');
    const svg = chart.append('svg').attr('role', 'img');
    const say = t => T.say(t, T.hit(hits('raw', t)), T.hit(hits('adj', t))).replace(/<\/?b>/g, '');
    let plot = null;
    const line = BAYES.timeline(card.body, {
      min: TMIN, max: TMAX, at: now, say,
      draw: pos => plot && plot.draw(pos),
      week(t) {
        const a = hits('raw', t), b = hits('adj', t), k = T.k(t);
        now = t;
        if (plot) plot.label(t);
        strip([
          { k: k[0], v: String(got(t, t)), u: T.u, s: T.end },
          { k: k[1], v: String(thr('raw', t, t)), u: T.u, s: T.hit(a), c: a.length ? 'is-hit' : '' },
          { k: k[2], v: String(thr('adj', t, t)), u: T.u, s: T.hit(b), c: 'is-thr' + (b.length ? ' is-hit' : '') }
        ]);
        card.setStatus(T.status(t, b.length), b.length ? 'alarm' : 'ok');
        svg.attr('aria-label', say(t));
      }
    });
    card.body.append('p').attr('class', 'bayes-hint').text(T.hint);
    BAYES.drag(svg, line, {
      step: () => plot.step(),
      weekAt(px) { const w = plot.weekAt(px, line.pos()); return w >= TMIN && w <= TMAX ? w : null; }
    });
    CUSUM.onWidth(chart.node(), w => {
      if (!w) return;
      svg.selectAll('*').remove();
      plot = scene(svg, Math.max(286, w));
      line.again();
    });
    return line.stop;
  });

  BAYES.frames.delay = (svg, W) => {
    const s = scene(svg, W, { H: 194 });
    s.label(OPEN);
    s.draw(OPEN);
  };
})();
