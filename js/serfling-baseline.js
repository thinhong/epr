/* ============================================================
   Serfling figure 1: the two parts of the baseline (#viz-serfling-baseline).
   Top: trend + season = baseline for one week, each number with a small
   chart of its part. The small charts have one scale, so the dark bar is
   as long in the season chart as from the trend to the baseline in the
   last one. Bottom: the data behind the baseline. The weeks of an epidemic
   are left out (amber), and the baseline goes on into 1969/70, the year
   to monitor. Hovering over, tapping or dragging picks a week.
   Data and fit come from js/serfling-core.js, 15% of the weeks left out.
   ============================================================ */

(function () {
  const mount = document.querySelector('#viz-serfling-baseline');
  if (!mount) return;
  if (typeof BAYES === 'undefined' || typeof SERFPLOT === 'undefined') {
    mount.innerHTML = '<div class="viz-missing">Figure did not load. Check the script list at the end of the chapter.</div>';
    return;
  }
  const { PAST, N, SEASONS } = SERF, F = SERF.fit(0.15), REST = SERF.CDC.from;     // at rest: week 1 of 1970

  const TEXT = {
    en: {
      title: 'The two parts of the baseline', when: w => `Week ${w.week} of ${w.year}`, count: v => `: ${v} deaths`, out: ', left out',
      k: ['Trend', 'Season', 'Baseline'], u: 'deaths', data: 'Deaths a week', kept: 'kept', left: 'left out', base: 'baseline',
      cut: (v, small) => (small ? `${v} deaths` : `left out above ${v} deaths`), next: ['year to', 'monitor'],
      hint: 'Hover over, tap or drag sideways to choose another week.', aria: 'Week'
    },
    vi: {
      title: 'Hai phần của mức nền', when: w => `Tuần ${w.week} năm ${w.year}`, count: v => `: ${v} ca`, out: ', bị loại',
      k: ['Xu hướng', 'Thành phần theo mùa', 'Mức nền'], u: 'ca', data: 'Số ca tử vong mỗi tuần', kept: 'giữ lại', left: 'bị loại', base: 'mức nền',
      cut: (v, small) => (small ? `${v} ca` : `loại tuần trên ${v} ca`), next: ['năm cần', 'theo dõi'],
      hint: 'Di chuột, chạm hoặc kéo ngang để chọn tuần khác.', aria: 'Tuần'
    }
  };

  /* ---- a small chart: part 0 is the trend, 1 the season, 2 their sum ----
     Each shows 250 deaths over the same height, so all three have one scale. */
  const LOW = [335, -125, 335], SPAN = 250, TICKS = [[400, 500], [-100, 0, 100], [400, 500]];
  function mini(svg, i, W, H, dates) {
    const L = 39, xr = W - 5, x = t => L + (t - 0.5) / N * (xr - L), y = v => H - (v - LOW[i]) / SPAN * H;
    const h = H + (dates ? 20 : 4);
    svg.attr('width', W).attr('height', h).attr('viewBox', `0 0 ${W} ${h}`);
    const p = BAYES.pen(svg.append('g')), curve = fn => d3.line()(d3.range(0.5, N + 0.6, 3).map(t => [x(t), y(fn(t))]));
    const col = p.line('s-now', 0, 0, 0, H);
    TICKS[i].forEach(v => {
      p.line(v ? 'b-grid' : 'b-base', L, xr, y(v), y(v));
      p.text('b-tick is-y', L - 6, y(v) + 4, i === 1 && v > 0 ? '+' + v : BAYES.num(v));
    });
    if (dates) {
      p.text('b-tick is-unit', L, H + 16, SERF.when(1).year);
      p.text('b-tick is-end', xr, H + 16, SERF.when(N).year);
    }
    if (i !== 1) p.path(i ? 's-trend is-thin' : 's-trend', curve(F.trend));
    if (i) p.path('s-base', curve(i === 1 ? F.season : F.base));
    const part = i ? p.line('s-part', 0, 0, 0, 0) : null, dot = svg.append('circle').attr('class', 'b-knob').attr('r', 3.6);
    return t => {
      const a = i === 1 ? 0 : F.trend(t), b = i === 1 ? F.season(t) : i ? F.base(t) : a;
      col.attr('x1', x(t)).attr('x2', x(t));
      if (part) part.attr('x1', x(t)).attr('x2', x(t)).attr('y1', y(a)).attr('y2', y(b));
      dot.attr('cx', x(t)).attr('cy', y(b));
    };
  }

  /* ---- the data ----------------------------------------------------- */
  function scene(svg, W) {
    const T = TEXT[BAYES.lang()], small = W < 520, top = small ? 52 : 34, h = small ? 150 : 180, H = top + h + 24;
    svg.attr('width', W).attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
    const g = svg.append('g'), p = BAYES.pen(g), next = SEASONS[5];
    SERFPLOT.heading(g, W, 13, T.data, '', [['b-key is-kept', T.kept], ['b-key is-left', T.left], ['s-base is-key', T.base]]);
    const area = g.append('rect').attr('class', 's-next'), col = g.append('rect').attr('class', 'b-col');
    const P = SERFPLOT.past(g, { W, top, h, last: N, cut: T.cut });
    area.attr('x', P.x(next.from)).attr('y', top).attr('width', P.x(N + 1) - P.x(next.from)).attr('height', h);
    const half = SERFPLOT.widest(g, 'b-sub', T.next) / 2;
    const soon = T.next.map((s, i) => p.text('b-sub is-mid', Math.min((P.x(next.from) + P.x(N + 1)) / 2, W - half), top + 34 + i * 16, s));
    P.fit(F);
    const cw = Math.max(5, P.step), bar = g.append('rect').attr('class', 's-pick').attr('width', Math.max(2.4, P.step)), dot = g.append('circle').attr('class', 'b-knob').attr('r', small ? 3.4 : 4), count = p.text('b-count', 0, 0);
    col.attr('y', top - 4).attr('height', h + 4).attr('width', cw);
    return {
      at: P.at,
      show(t) {
        const X = P.x(t + 0.5), v = t <= PAST ? SERF.y(t) : 0;
        col.attr('x', X - cw / 2);
        bar.attr('x', X - Math.max(2.4, P.step) / 2).attr('y', P.y(v)).attr('height', P.end - P.y(v));
        dot.attr('cx', X).attr('cy', P.y(F.base(t)));
        count.attr('x', BAYES.clamp(X, SERFPLOT.L + 18, W - 24)).attr('y', Math.max(top + 4, Math.min(P.y(v), P.y(F.base(t)) - 6) - 6)).text(v ? BAYES.num(v) : '');
        P.clear(v ? X : -99);
        soon.forEach(s => s.classed('is-off', v > 0 && X > P.x(next.from) - 26));     // room for the number beside it
      }
    };
  }

  /* ---- the card ----------------------------------------------------- */
  BAYES.figure('#viz-serfling-baseline', el => {
    el.classList.add('serf-fig');
    const T = TEXT[BAYES.lang()], f = (v, dp = 1) => BAYES.num(v, dp), minus = '\u2212';
    const card = VIZ.card(el, { title: T.title, status: ' ' });
    const strip = BAYES.strip(card.body);
    const chart = card.body.append('div').attr('class', 'bayes-chart is-pick');
    const svg = chart.append('svg').attr('role', 'slider').attr('aria-label', T.aria).attr('aria-valuemin', 1).attr('aria-valuemax', N);
    card.body.append('p').attr('class', 'bayes-hint').text(T.hint);
    const [b0, b1, b2, b3] = F.b, wave = `${f(b2)} sin <i>θ</i> ${b3 < 0 ? minus : '+'} ${f(Math.abs(b3))} cos <i>θ</i>`;
    let plot = null, minis = [], now = REST;

    function show(t) {
      // the trend is worked out with the coefficients as shown (1e-6: a half is rounded up), and the season
      // is what is left of the baseline, so every sum on screen adds up and the baseline is that of figure 2
      const w = SERF.when(t), a = +(+b0.toFixed(1) + b1.toFixed(3) * t + 1e-6).toFixed(1), c = +F.base(t).toFixed(1), b = +(c - a).toFixed(1), v = t <= PAST ? SERF.y(t) : null;
      const status = T.when(w) + (v == null ? '' : T.count(f(v, 0)) + (v > F.cut ? T.out : ''));
      now = t;
      if (plot) plot.show(t);
      minis.forEach(m => m(t));
      strip([
        { k: T.k[0], v: f(a), u: T.u, s: `${f(b0)} ${b1 < 0 ? minus : '+'} ${f(Math.abs(b1), 3)} × ${t}` },
        { k: T.k[1], v: (b < 0 ? '' : '+') + f(b), u: T.u, s: wave },
        { k: T.k[2], v: '= ' + f(c), u: T.u, s: `${f(a)} ${b < 0 ? minus : '+'} ${f(Math.abs(b))}`, c: 'is-ref' }
      ]);
      card.setStatus(status, 'idle');
      svg.attr('aria-valuenow', t).attr('aria-valuetext', `${status}. ${T.k[2]}: ${f(c)} ${T.u}`);
    }
    show(now);
    const cells = Array.from(el.querySelectorAll('.cell')), pics = cells.map(c => d3.select(c).append('svg').attr('class', 'serf-mini').attr('aria-hidden', 'true'));

    CUSUM.pick(svg, { count: () => N, at: px => plot.at(px) - 1, current: () => now - 1, onPick: i => show(i == null ? REST : i + 1) });
    CUSUM.onWidth(chart.node(), w => {
      if (!w) return;
      svg.selectAll('*').remove();
      plot = scene(svg, Math.max(236, w));
      const rows = cells[1].offsetTop > cells[0].offsetTop;       // on a phone the cells are rows, and one time axis is enough
      pics.forEach(s => s.attr('width', 10).selectAll('*').remove());
      minis = pics.map((s, i) => {
        const css = getComputedStyle(cells[i]), room = cells[i].clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
        return mini(s, i, Math.max(120, room), rows ? 60 : 84, !rows || i === 2);
      });
      show(now);
    });
  });
})();
