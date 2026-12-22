/* ============================================================
   Farrington figure 2: 2006 week by week (#viz-farr-watch).
   Each week has its own expected count and threshold, worked out from the
   same weeks of earlier years, so both lines go on week by week, as the
   reports come in. The curve on its side beside the chosen week is the
   distribution of its count if there is no outbreak: the count to the
   power 2/3 is taken as normal, so 97.5% of the area is below the
   threshold and 2.5% above it. A week above the threshold signals.
   Play, the slider and a drag on the plot all move one number (the week).
   Data and method come from js/farrington-core.js.
   ============================================================ */

(function () {
  const FIRST = 4, LAST = 35, REST = 26, FROM = 16, MAX = 22;       // at rest: the week worked out in the text. Play starts before the first signal

  const TEXT = {
    en: {
      title: 'Monitoring 2006 week by week', state: (w, on) => `Week ${w}: ${on ? 'signal' : 'no signal'}`,
      k: ['Expected count', 'Safety margin', 'Threshold'], u: 'cases', s: ['from the regression line', 'for random variation', 'expected + margin'],
      data: 'Weekly cases', hot: 'above the threshold', bell: ['if there is no outbreak', 'no outbreak'],
      base: 'expected', limit: 'threshold', later: 'no reports yet', alarm: 'signal', week: 'week',
      say: [(w, v, u) => `Week ${w} has ${v} ${v === 1 ? 'case' : 'cases'}, not above the threshold of ${u}.`,
            (w, v, u) => `Week ${w} has ${v} cases, <b>above the threshold</b> of ${u}, so Farrington signals.`,
            (w, v, u, n) => `Week ${w} has ${v} cases, <b>above the threshold</b> of ${u}. This is the ${n}${['th', 'st', 'nd', 'rd'][n > 3 && n < 21 ? 0 : n % 10] || 'th'} week in a row with a signal.`],
      hint: 'Press Play, drag the chart sideways or use the slider to follow the year.'
    },
    vi: {
      title: 'Theo dõi từng tuần của năm 2006', state: (w, on) => `Tuần ${w}: ${on ? 'báo động' : 'không báo động'}`,
      k: ['Số ca kỳ vọng', 'Biên an toàn', 'Ngưỡng'], u: 'ca', s: ['theo đường hồi quy', 'cho dao động ngẫu nhiên', 'kỳ vọng + biên an toàn'],
      data: 'Số ca mỗi tuần', hot: 'vượt ngưỡng', bell: ['phân phối nếu không có dịch', 'nếu không có dịch'],
      base: 'kỳ vọng', limit: 'ngưỡng', later: 'chưa có báo cáo', alarm: 'báo động', week: 'tuần',
      say: [(w, v, u) => `Tuần ${w} có ${v}\u00a0ca, không vượt ngưỡng ${u}\u00a0ca.`,
            (w, v, u) => `Tuần ${w} có ${v}\u00a0ca, <b>vượt ngưỡng</b> ${u}\u00a0ca nên Farrington báo động.`,
            (w, v, u, n) => `Tuần ${w} có ${v}\u00a0ca, <b>vượt ngưỡng</b> ${u}\u00a0ca. Đây đã là tuần báo động thứ ${n} liên tiếp.`],
      hint: 'Bấm Chạy, kéo ngang biểu đồ hoặc dùng thanh trượt để theo dõi từng tuần trong năm.'
    }
  };

  /* ---- the plot ------------------------------------------------------ */
  function scene(svg, W, weeks, first) {
    const T = TEXT[BAYES.lang()], { mix, ease, clamp } = BAYES, small = W < 520, all = d3.range(FIRST, LAST + 1);
    const L = small ? 22 : 28, top = small ? 48 : 30, H = small ? 200 : 246, end = top + H, Ht = end + 26;
    svg.attr('width', W).attr('height', Ht).attr('viewBox', `0 0 ${W} ${Ht}`);
    const g = svg.append('g'), p = BAYES.pen(g), wide = small ? 50 : 84, room = wide + 11 + FARRPLOT.widest(g, 'b-label', [T.base, T.limit]);      // beside the last week: the curve and the names of the lines
    const xr = W - room, step = (xr - L) / all.length, bw = step * 0.74, x = w => L + (w - FIRST + 0.5) * step, y = v => end - v / MAX * H;
    FARRPLOT.heading(g, W, 13, T.data, [['b-key is-hot', T.hot], ['b-key is-bell', T.bell[+small]]]);
    const col = g.append('rect').attr('class', 'b-col').attr('y', top).attr('height', H).attr('width', step + 2);
    FARRPLOT.axis(g, L, xr, y, [0, 5, 10, 15, 20]);
    const unit = p.text('b-tick is-unit', 0, end + 18, T.week), unitW = unit.node().getComputedTextLength();
    const ticks = d3.range(small ? 10 : 5, LAST + 1, 5).map(w => ({ w, el: p.text('b-tick', x(w), end + 18, w) })), now = p.text('b-tick is-now', 0, end + 18);

    const bars = all.map(w => ({ w, v: weeks[w].x, h: -1, el: p.path('b-bar is-week' + (weeks[w].signal ? ' is-alarm' : '')) }));
    // the two lines, up to the chosen week; from there they go straight on through the curve, to their names
    const id = `farr-${Math.random().toString(36).slice(2, 8)}`, lines = p.group().attr('clip-path', `url(#${id})`), q = BAYES.pen(lines);
    const seen = svg.append('clipPath').attr('id', id).append('rect').attr('x', L - 2).attr('y', 0).attr('height', Ht);
    [['mu', 'f-base'], ['U', 'f-limit']].forEach(([k, cls]) => {
      const d = FARRPLOT.steps(FIRST, LAST, w => weeks[w][k], x, y, step);
      q.path('f-halo', d);
      q.path(cls, d);
    });
    const bell = ['f-bell is-low', 'f-bell is-high', 'f-bell is-line'].map(c => p.path(c));
    const level = ['f-base', 'f-limit'].map(c => p.line(c, 0, 0, 0, 0));
    const names = [p.text('b-label is-ref', 0, 0, T.base), p.text('b-label is-thr', 0, 0, T.limit)];
    const share = [p.text('b-label is-ref', 0, 0, BAYES.num(97.5, 1) + '%'), p.text('b-label is-thr is-halo', 0, 0, BAYES.num(2.5, 1) + '%')];
    const later = p.text('b-sub is-mid', 0, y(MAX * 0.72), T.later), laterW = later.node().getComputedTextLength() + 24;
    const flag = p.group('f-flag'), X0 = x(first) - bw / 2, y0 = y(weeks[first].x);      // the first signal
    BAYES.pen(flag).line('f-pole', X0 - 11, X0 - 2, y0 + 4, y0 + 4);
    BAYES.pen(flag).text('b-label is-thr is-end is-halo', X0 - 15, y0 + 8.5, T.alarm);
    const count = p.text('b-count', 0, 0);

    const rise = d => 1 - ease(d / 0.85);                  // height of a bar d weeks before its report comes in
    function draw(pos) {
      const t = Math.round(pos), X = x(pos), i = Math.floor(pos), a = weeks[i], b = weeks[Math.min(i + 1, LAST)], u = pos - i;
      bars.forEach(k => {
        const r = rise(Math.max(0, k.w - pos));
        if (r !== k.h) { k.h = r; k.el.attr('d', BAYES.bar(x(k.w) - bw / 2, y(k.v * r), bw, end, 2)); }
      });

      // the curve: the density of the count when its power 2/3 is normal, with centre m and sd s
      const m = mix(a.root.m, b.root.m, u), s = mix(a.root.s, b.root.s, u), U = Math.pow(m + FARR.Z * s, 1.5), hi = Math.pow(m + 3.3 * s, 1.5);
      const dens = v => { const q = Math.max(v, 0.12), z = (Math.pow(q, 2 / 3) - m) / s; return Math.exp(-z * z / 2) / Math.cbrt(q); };
      const vs = d3.range(61).map(k => hi * k / 60), most = d3.max(vs, dens), x0 = X + step / 2 + 1;
      const at = v => `${(x0 + wide * dens(v) / most).toFixed(1)},${y(v).toFixed(1)}`;
      const area = (v1, v2) => `M${x0},${y(v1)}L${at(v1)}` + vs.filter(v => v > v1 && v < v2).map(v => 'L' + at(v)).join('') + `L${at(v2)}L${x0},${y(v2)}Z`;
      [area(0, U), area(U, hi), 'M' + vs.map(at).join('L')].forEach((d, k) => bell[k].attr('d', d));
      const mu = Math.pow(m, 1.5), x2 = x0 + wide + 3;
      [mu, U].forEach((v, k) => {
        level[k].attr('x1', x0 - 2.4).attr('x2', x2).attr('y1', y(v)).attr('y2', y(v));
        names[k].attr('x', x2 + 5).attr('y', y(v) + 4.5);
      });
      share[0].attr('x', x0 + 5).attr('y', y(mu) - 5);
      share[1].attr('x', x0 + wide * dens(U) / most + 5).attr('y', y(U) - 6);

      seen.attr('width', X + step / 2 - L + 0.8);          // just short of the step to the next week
      col.attr('x', X - step / 2 - 1);
      later.attr('x', (X + step / 2 + xr) / 2).attr('opacity', xr - X > laterW ? 1 : 0);      // in the empty part of the year
      const v = weeks[t].x, r = rise(Math.max(0, t - pos));
      count.attr('x', x(t)).attr('y', Math.min(y(v * r), y(weeks[t].mu)) - 6).attr('opacity', clamp(1 - 2.6 * Math.abs(t - pos), 0, 1));
    }
    function label(w) {                                    // what changes when another week is chosen
      now.attr('x', x(w)).text(w);
      ticks.forEach(k => k.el.classed('is-off', Math.abs(x(k.w) - x(w)) < 20));
      unit.classed('is-off', x(w) < unitW + 7);            // on a phone, the first weeks stand where this word is
      count.text(weeks[w].x).classed('is-alarm', weeks[w].signal);
      flag.classed('is-off', w < first);
    }
    return { draw, label, at: px => (px - L) / step + FIRST - 0.5 };
  }

  /* ---- the card ------------------------------------------------------- */
  let shown = REST;
  BAYES.figure('#viz-farr-watch', el => {
    if (typeof FARR === 'undefined' || typeof FARRPLOT === 'undefined') {
      el.innerHTML = '<div class="viz-missing">Figure did not load. Check the script list at the end of the chapter.</div>';
      return null;
    }
    el.classList.add('farr-fig');
    const T = TEXT[BAYES.lang()], q = v => BAYES.num(v, 1), weeks = {}, all = d3.range(FIRST, LAST + 1);
    all.forEach(w => { weeks[w] = FARR.week(FARR.index(2006, w)); });
    const first = all.find(w => weeks[w].signal), run = w => { let n = 0; while (weeks[w - n] && weeks[w - n].signal) n++; return n; };
    const card = VIZ.card(el, { title: T.title, status: ' ' });
    const strip = BAYES.strip(card.body), words = card.body.append('p').attr('class', 'farr-say');
    const chart = card.body.append('div').attr('class', 'bayes-chart is-pick');
    const svg = chart.append('svg').attr('role', 'img');
    const say = w => T.say[Math.min(run(w), 2)](w, weeks[w].x, q(weeks[w].U), run(w)), plain = w => say(w).replace(/<[^>]*>/g, '');
    let plot = null;
    const line = BAYES.timeline(card.body, {
      min: FIRST, max: LAST, at: shown, from: shown === REST ? FROM : null, speed: [360, 330], marks: all.filter(w => weeks[w].signal),
      say: plain,
      draw: pos => plot && plot.draw(pos),
      week(w) {
        const d = weeks[w], b = +d.mu.toFixed(1), U = +d.U.toFixed(1);            // from the numbers as shown, so every sum on screen adds up
        shown = w;
        if (plot) plot.label(w);
        strip([
          { k: T.k[0], v: q(b), u: T.u, s: T.s[0], c: 'is-ref' },
          { k: T.k[1], v: '+' + q(U - b), u: T.u, s: T.s[1] },
          { k: T.k[2], v: '= ' + q(U), u: T.u, s: T.s[2], c: 'is-thr' }
        ]);
        words.html(say(w));
        card.setStatus(T.state(w, d.signal), d.signal ? 'alarm' : 'idle');
        svg.attr('aria-label', plain(w));
      }
    });
    card.body.append('p').attr('class', 'bayes-hint').text(T.hint);

    // a click or a tap goes to a week, a sideways drag moves through the year (the page still scrolls up and down)
    const node = svg.node(), at = ev => plot.at(ev.clientX - node.getBoundingClientRect().left);
    let d = null, raf = 0;
    svg.on('pointerdown', ev => { if (!ev.button) { line.stop(); d = { id: ev.pointerId, x: ev.clientX, moved: false }; } })
      .on('pointermove', ev => {
        if (!d || ev.pointerId !== d.id) return;
        if (!d.moved) { if (Math.abs(ev.clientX - d.x) < 6) return; d.moved = true; node.setPointerCapture(ev.pointerId); }
        d.to = at(ev);
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (d) line.put(d.to); });
      })
      .on('pointerup', ev => { if (d && ev.pointerId === d.id) { line.to(d.moved ? d.to : at(ev), d.moved ? 160 : 0); d = null; } })
      .on('pointercancel', () => { if (d) { line.to(line.pos(), 160); d = null; } });

    CUSUM.onWidth(chart.node(), w => {
      if (!w) return;
      svg.selectAll('*').remove();
      plot = scene(svg, Math.max(236, w), weeks, first);
      CUSUM.fitBox(words, [first - 1, first, REST].map(say));                     // one height for all sentences
      line.again();
    });
    return line.stop;
  });
})();
