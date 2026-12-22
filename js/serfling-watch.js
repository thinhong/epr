/* ============================================================
   Serfling figure 2: 1969/70 week by week (#viz-serfling-watch).
   The baseline and the threshold are known for the whole year before it
   starts. The reports come in one by one, as bars. The curve on its side
   beside the chosen week shows where its count would fall if there were no
   epidemic: a normal distribution with its centre on the baseline and 5% of
   its area above the threshold. Two lamps count the weeks in a row above
   the threshold: Serfling signals when both are on.
   Play, the slider and a drag on the plot all move one number (the week).
   Data and fit come from js/serfling-core.js, 15% of the weeks left out.
   ============================================================ */

(function () {
  const mount = document.querySelector('#viz-serfling-watch');
  if (!mount) return;
  if (typeof BAYES === 'undefined' || typeof SERFPLOT === 'undefined') {
    mount.innerHTML = '<div class="viz-missing">Figure did not load. Check the script list at the end of the chapter.</div>';
    return;
  }
  const { PAST, N, Z } = SERF, F = SERF.fit(0.15), M = SERF.monitor(F), week = t => M.weeks[t - PAST - 1];
  const REST = M.first.t, FROM = SERF.at(1969, 48);        // at rest: the week of the signal. Play starts a few weeks before it
  // how many weeks in a row, up to week t, are above the threshold
  const run = t => { let n = 0; while (t - n > PAST && week(t - n).over) n++; return n; };

  const TEXT = {
    en: {
      title: '1969/70, week by week', when: w => `week ${w.week} of ${w.year}`, When: w => `Week ${w.week} of ${w.year}`,
      state: ['no signal', 'no signal yet', 'signal'], k: ['Baseline', 'Safety margin', 'Threshold'], u: 'deaths', sum: 'baseline + margin',
      say: [(w, v) => `${w}: ${v} deaths, not above the threshold.`,
            (w, v) => `${w}: ${v} deaths, <b>above the threshold</b>. One week is not enough for a signal.`,
            (w, v) => `${w}: ${v} deaths, also above the threshold. Two in a row: <b>Serfling signals</b>.`,
            (w, v, first) => `${w}: ${v} deaths, still above the threshold. Signal since ${first}.`],
      data: 'Deaths a week', hot: 'above the threshold', bell: ['distribution without an epidemic', 'without an epidemic', 'no epidemic'], later: 'no reports yet', base: 'baseline', limit: 'threshold', cdc: 'epidemic reported by CDC', alarm: 'signal', week: 'week',
      hint: 'Press Play, drag the chart sideways or use the slider to go through the year.'
    },
    vi: {
      title: 'Theo dõi từng tuần của năm 1969/70', when: w => `tuần ${w.week} năm ${w.year}`, When: w => `Tuần ${w.week} năm ${w.year}`,
      state: ['không báo động', 'chưa báo động', 'báo động'], k: ['Mức nền', 'Biên an toàn', 'Ngưỡng'], u: 'ca', sum: 'mức nền + biên an toàn',
      say: [(w, v) => `${w} có ${v} ca, không vượt ngưỡng.`,
            (w, v) => `${w} có ${v} ca, <b>vượt ngưỡng</b>. Mới có một tuần nên chưa báo động.`,
            (w, v) => `${w} có ${v} ca, cũng vượt ngưỡng. Đủ hai tuần liên tiếp: <b>Serfling báo động</b>.`,
            (w, v, first) => `${w} có ${v} ca, vẫn vượt ngưỡng. Báo động đã bắt đầu từ ${first}.`],
      data: 'Số ca tử vong mỗi tuần', hot: 'vượt ngưỡng', bell: ['phân phối nếu không có dịch', 'nếu không có dịch', 'nếu không có dịch'], later: 'chưa có báo cáo', base: 'mức nền', limit: 'ngưỡng', cdc: 'đợt dịch theo CDC', alarm: 'báo động', week: 'tuần',
      hint: 'Bấm Chạy, kéo ngang biểu đồ hoặc dùng thanh trượt để đi qua từng tuần trong năm.'
    }
  };

  /* ---- the plot ------------------------------------------------------ */
  function scene(svg, W) {
    const T = TEXT[BAYES.lang()], small = W < 520, top = small ? 70 : 52, h = small ? 196 : 250, H = top + h + 40;
    svg.attr('width', W).attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
    const g = svg.append('g'), p = BAYES.pen(g), room = Math.max(small ? 0 : 74, SERFPLOT.widest(g, 'b-label', [T.base, T.limit]) + 7);   // beside the plot: the names of the lines, and the curve of the last week
    SERFPLOT.heading(g, W, 13, T.data, '', [['b-key is-hot', T.hot], ['b-key is-bell', T.bell[W < 260 ? 2 : +small]]]);
    const col = g.append('rect').attr('class', 'b-col').attr('y', top - 4).attr('height', h + 4);
    const C = SERFPLOT.year(g, { W, top, h, max: 900, R: W - room, unit: T.week });
    C.cdc(T.cdc);
    col.attr('width', C.step + 2);

    const bars = M.weeks.map(w => ({ t: w.t, y: w.y, h: -1, el: p.path('b-bar is-week' + (w.over ? ' is-alarm' : '')) }));
    // the curve on its side: a white ground, the area below and above the threshold, the line
    const bell = ['s-bell is-under', 's-bell is-low', 's-bell is-high', 's-bell is-line'].map(c => p.path(c)), zs = d3.range(-3.1, 3.11, 0.1);
    [[F.base, 's-base'], [F.limit, 's-limit']].forEach(([f, cls]) => { p.path('s-halo', C.line(f)); p.path(cls, C.line(f)); });
    const names = [p.text('b-label is-thr', C.xr + 6, C.y(F.limit(N)) + 4, T.limit), p.text('b-label is-ref', C.xr + 6, C.y(F.base(N)) + 5, T.base)];
    const share = [p.text('b-label is-ref is-halo', 0, 0, '95%'), p.text('b-label is-thr is-halo', 0, 0, '5%')];
    const later = p.text('b-sub is-mid', 0, C.y(100) + 4, T.later), laterW = later.node().getComputedTextLength() + 24;
    const flag = p.group('s-flag'), X0 = C.x(REST) - C.bw / 2, y0 = C.y(week(REST).y);
    BAYES.pen(flag).line('s-pole', X0 - 10, X0 - 1, y0 + 4, y0 + 4);
    BAYES.pen(flag).text('b-label is-thr is-end is-halo', X0 - 14, y0 + 8.5, T.alarm);
    const count = p.text('b-count', 0, 0);

    const rise = d => 1 - BAYES.ease(d / 0.85);            // height of a bar d weeks before its report comes in
    function draw(pos) {
      const t = Math.round(pos), X = C.x(pos), m = F.base(pos), s = F.err(pos), x0 = X + C.bw / 2 + 2.5;
      bars.forEach(b => {
        const r = rise(Math.max(0, b.t - pos));
        if (r !== b.h) { b.h = r; b.el.attr('d', C.bar(b.t, b.y * r)); }
      });
      const wide = room - 8, at = z => `${(x0 + wide * Math.exp(-z * z / 2)).toFixed(1)},${C.y(m + z * s).toFixed(1)}`;
      const area = (a, b) => `M${x0},${C.y(m + a * s)}L${at(a)}` + zs.filter(z => z > a && z < b).map(z => 'L' + at(z)).join('') + `L${at(b)}L${x0},${C.y(m + b * s)}Z`;
      const all = area(-3.1, 3.1);
      [all, area(-3.1, Z), area(Z, 3.1), all].forEach((d, i) => bell[i].attr('d', d));
      share[0].attr('x', Math.min(x0 + wide * 0.62 + 5, W - 29)).attr('y', C.y(m - 1.05 * s) + 5);
      share[1].attr('x', x0 + (small ? 24 : 19)).attr('y', C.y(m + 2.15 * s));
      col.attr('x', X - C.step / 2 - 1);
      later.attr('x', (X + C.step / 2 + C.xr) / 2).attr('opacity', C.xr - X > laterW ? 1 : 0);      // in the empty part of the year
      const v = SERF.y(t), r = rise(Math.max(0, t - pos));
      count.attr('x', Math.max(C.x(t), SERFPLOT.L + 14)).attr('y', C.y(v * r) - 6).attr('opacity', BAYES.clamp(1 - 2.6 * Math.abs(t - pos), 0, 1));
    }
    function label(t) {                                    // what changes when another week is chosen
      const w = week(t);
      C.tick(t);
      count.text(w.y).classed('is-alarm', w.over);
      flag.classed('is-off', t < REST);
      names.forEach(n => n.classed('is-off', C.x(t) + C.bw / 2 + (room - 8) * 0.62 + 38 > C.xr + 4));   // they give way to the curve
    }
    return { draw, label, at: px => (px - SERFPLOT.L) / C.step + PAST + 0.5 };
  }

  /* ---- the card ------------------------------------------------------- */
  let now = REST;
  BAYES.figure('#viz-serfling-watch', el => {
    el.classList.add('serf-fig');
    const T = TEXT[BAYES.lang()], q = v => BAYES.num(v, 1);
    const card = VIZ.card(el, { title: T.title, status: ' ' });
    const strip = BAYES.strip(card.body);
    const line1 = card.body.append('p').attr('class', 'serf-say'), lamps = line1.append('span').attr('class', 'lamps').attr('aria-hidden', 'true');
    const lamp = [0, 1].map(() => lamps.append('i')), words = line1.append('span');
    const chart = card.body.append('div').attr('class', 'bayes-chart is-pick');
    const svg = chart.append('svg').attr('role', 'img');
    const say = t => { const n = run(t), w = week(t); return T.say[Math.min(n, 3)](T.When(w), BAYES.num(w.y), T.when(M.first)); };
    let plot = null;
    const line = BAYES.timeline(card.body, {
      min: PAST + 1, max: N, at: now, from: now === REST ? FROM : null, speed: [340, 240], marks: M.weeks.filter(w => w.alarm).map(w => w.t),
      say: t => say(t).replace(/<[^>]*>/g, ''),
      draw: pos => plot && plot.draw(pos),
      week(t) {
        const w = week(t), n = run(t), s = +F.err(t).toFixed(1), b = +w.base.toFixed(1), m = +(Z * s).toFixed(1);       // from the numbers as shown, so every sum on screen adds up
        now = t;
        if (plot) plot.label(t);
        strip([
          { k: T.k[0], v: q(b), u: T.u, s: T.when(w), c: 'is-ref' },
          { k: T.k[1], v: '+' + q(m), u: T.u, s: `${BAYES.num(Z, 3)} × ${q(s)}` },
          { k: T.k[2], v: '= ' + q(b + m), u: T.u, s: T.sum, c: 'is-thr' }
        ]);
        lamp.forEach((l, i) => l.classed('is-on', n > i));
        words.html(say(t));
        card.setStatus(`${T.When(w)}: ${T.state[Math.min(n, 2)]}`, n > 1 ? 'alarm' : 'idle');
        svg.attr('aria-label', say(t).replace(/<[^>]*>/g, ''));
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
      plot = scene(svg, Math.max(236, w));
      CUSUM.fitBox(words, [FROM, REST - 1, REST, REST + 3].map(say));     // one height for all four sentences
      line.again();
    });
    return line.stop;
  });
})();
