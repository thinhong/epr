/* ============================================================
   RKI figure 2: the three versions on the same weeks
   (#viz-rki-versions). One panel a version, all on one time axis
   and one case scale. 2001 and 2002 are past data; the thresholds
   and the signals are those of 2003 and 2004. For the chosen week,
   each panel shows its own reference weeks in a box and their mean,
   carried on to that week. The four buttons go to the four
   situations that the text describes. Hovering over, tapping or
   dragging picks any other week, and so do the arrow keys.
   The numbers come from rki-core.js. Needs viz-kit.js (card),
   cusum-core.js (width) and bayes-core.js (bars, redraw on a
   language switch).
   ============================================================ */

(function () {
  const MOUNT = '#viz-rki-versions', mount = document.querySelector(MOUNT);
  if (!mount) return;
  if (typeof RKI === 'undefined' || typeof BAYES === 'undefined') {
    mount.innerHTML = '<div class="viz-missing">Figure did not load. Check the script list at the end of the chapter.</div>';
    return;
  }
  const { VERSIONS, FREQ, index, cases } = RKI, { clamp, mix, ease, bar } = BAYES;
  const FIRST = index(2003, 1), LAST = index(2004, 52), ALL = d3.range(1, LAST + 1);
  const TOP = [138, 106, 106];                              // end of the case axis in each panel, same scale
  const R = VERSIONS.map(v => ALL.map(t => (t < FIRST ? null : RKI.evaluate(t, v))));
  const at = (j, t) => R[j][t - 1];
  // reference weeks as windows, counted from the chosen week
  const WINDOWS = [[[-6, -1]], [[-FREQ - 6, -FREQ + 6], [-6, -1]], [[-2 * FREQ - 4, -2 * FREQ + 4], [-FREQ - 4, -FREQ + 4]]];
  const COUNT = R.map(r => [2003, 2004].map(y => r.filter((e, i) => e && e.signal && i + 1 >= index(y, 1) && i + 1 <= index(y, 52)).length));
  const STORY = [index(2003, 39), index(2004, 21), index(2004, 33), index(2004, 35)];
  const year = t => 2001 + Math.floor((t - 1) / FREQ), wk = t => (t - 1) % FREQ + 1;

  const TEXT = {
    en: {
      title: 'The three versions on the same weeks', status: t => `Week ${wk(t)} of ${year(t)}: ${cases(t)} cases`,
      story: ['Seasonal rise', 'A higher year', 'Outbreak starts', 'Outbreak lasts'], when: t => `week ${wk(t)} of ${year(t)}`,
      from: ['6 weeks just before', '6 weeks just before and 13 weeks of last year', '9 weeks of each of the last 2 years'],
      key: ['cases', 'reference weeks', 'their mean', 'threshold', 'signal', 'outbreak starts'],
      n: k => `${k} signal${k === 1 ? '' : 's'}`, nS: 'weeks with a signal', sep: ', ', none: 'no threshold yet', mean: 'mean', thr: 'threshold', yes: 'signal', no: 'no signal', aria: 'Week',
      hint: 'Point at a week, or tap or drag sideways, to compare the three versions in that week.'
    },
    vi: {
      title: 'Ba phiên bản trên cùng số liệu', status: t => `Tuần ${wk(t)} năm ${year(t)}: ${cases(t)} ca`,
      story: ['Tăng theo mùa', 'Năm nhiều ca hơn', 'Dịch bắt đầu', 'Dịch kéo dài'], when: t => `tuần ${wk(t)} năm ${year(t)}`,
      from: ['6 tuần ngay trước', '6 tuần ngay trước và 13 tuần của năm trước', '9 tuần của mỗi năm trong 2 năm trước'],
      key: ['số ca', 'tuần tham chiếu', 'trung bình', 'ngưỡng', 'tuần báo động', 'dịch bắt đầu'],
      n: k => `${k} tuần báo động`, nS: 'số tuần báo động', sep: '; ', none: 'chưa đủ số liệu', mean: 'trung bình', thr: 'ngưỡng', yes: 'báo động', no: 'không báo động', aria: 'Tuần',
      hint: 'Chỉ, chạm hoặc kéo ngang trên hình để so sánh ba phiên bản ở một tuần khác.'
    }
  };

  /* What happens in the four situations, and in any other week. */
  const STORIES = {
    en: U => [
      'Cases rise every autumn. RKI 1 compares only with the 6 weeks just before, when cases were still low, so it signals. RKI 2 and RKI 3 also use past autumns, so they do not.',
      'Cases are higher in 2004 than in the two years before. RKI 3 compares only with those years, so it signals. RKI 1 and RKI 2 also use the weeks just before, which are high too, so they do not.',
      'Cases jump above both the weeks just before and the same time of past years, so all three versions signal.',
      `The first two weeks of the outbreak are now reference weeks of RKI 1 and raise its threshold to ${U} cases, so it does not signal, although cases are still very high. RKI 2 and RKI 3 do.`
    ],
    vi: U => [
      'Mùa thu năm nào số ca cũng tăng. RKI 1 chỉ so với 6 tuần ngay trước, lúc số ca còn thấp, nên báo động. RKI 2 và RKI 3 có so với mùa thu các năm trước nên không báo động.',
      'Số ca năm 2004 cao hơn hai năm trước. RKI 3 chỉ so với hai năm đó nên báo động. RKI 1 và RKI 2 có so với các tuần ngay trước, vốn cũng nhiều ca, nên không báo động.',
      'Số ca tăng vọt so với cả các tuần ngay trước lẫn cùng thời điểm của các năm trước, nên cả ba phiên bản đều báo động.',
      `Hai tuần đầu của đợt dịch đã nằm trong 6 tuần tham chiếu của RKI 1 và làm ngưỡng tăng lên ${U} ca. Vì vậy, RKI 1 không báo động, dù số ca vẫn rất cao. RKI 2 và RKI 3 vẫn báo động.`
    ]
  };
  const stories = () => STORIES[BAYES.lang()](BAYES.num(at(0, STORY[3]).U, 1));
  function tell(t) {
    const i = STORY.indexOf(t), yes = VERSIONS.filter((v, j) => at(j, t) && at(j, t).signal).map(v => v.name), n = yes.length;
    if (i >= 0) return stories()[i];
    if (BAYES.lang() === 'vi') {
      return `Tuần ${wk(t)} năm ${year(t)} có ${cases(t)} ca. ` + (n === 3 ? 'Cả ba phiên bản đều báo động.' : n ? `Chỉ ${yes.join(' và ')} báo động.` : 'Không phiên bản nào báo động.');
    }
    return `Week ${wk(t)} of ${year(t)} has ${cases(t)} cases. ` + (n === 3 ? 'All three versions signal.' : n ? `Only ${yes.join(' and ')} signal${n > 1 ? '' : 's'}.` : 'No version signals.');
  }

  /* ---- the plot -------------------------------------------------------- */
  let count = 0;
  function scene(svg, W) {
    const T = TEXT[BAYES.lang()], f = v => BAYES.num(v, 1), small = W < 520, uid = ++count, P = BAYES.pen;
    const L = small ? 28 : 34, px = (W - L - 2) / LAST, bw = px * 0.78, x = t => L + (t - 0.5) * px, edge = t => L + (t - 1) * px;
    const k = small ? 0.66 : 0.8, head = small ? 38 : 24, foot = small ? 36 : 21, gap = small ? 14 : 14, wide = Math.max(px, small ? 4 : 5);
    svg.attr('width', W);
    const defs = svg.append('defs'), g = svg.append('g');
    let top = 0;
    const panels = VERSIONS.map((v, j) => {
      const G = g.append('g'), p = P(G), y0 = top + head, y1 = y0 + k * TOP[j], y = c => y1 - k * c;
      top = y1 + foot + gap;
      p.text('b-head', 0, y0 - (small ? 25 : 10), v.name);
      const nameW = 48;
      p.text('b-sub', small ? 0 : nameW, y0 - (small ? 8 : 10), T.from[j]);
      const said = p.text('r-verdict', W, y0 - (small ? 25 : 10));
      [0, 50, 100].forEach(c => { p.line(c ? 'b-grid' : 'b-base', L, W - 1, y(c), y(c)); p.text('b-tick is-y', L - 6, y(c) + 4, c); });
      // years, with the number of signals of the two that are compared
      d3.range(4).forEach(i => {
        const a = edge(i * FREQ + 1), c = a + FREQ * px / 2;
        if (i) p.line('b-grid is-year', a, a, y0 - 2, y1 + 6);
        const t = p.text('b-tick is-year', c, y1 + 16, 2001 + i);
        if (i > 1) {
          const n = COUNT[j][i - 2];
          if (small) p.text('b-tick is-count', c, y1 + 31, n).classed('is-none', !n);
          else { t.text(`${2001 + i}: `); t.append('tspan').attr('class', n ? 'is-count' : 'is-none').text(T.n(n)); }
        }
      });
      if (small) p.text('b-tick is-end', edge(FIRST) - 6, y1 + 31, T.nS);
      const col = G.append('rect').attr('class', 'b-col').attr('y', y0 - 4).attr('height', y1 - y0 + 4).attr('width', wide + 3);
      const boxes = WINDOWS[j].map(q => ({ q, el: G.append('rect').attr('class', 'r-box').attr('y', y0).attr('height', y1 - y0 + 3).attr('width', (q[1] - q[0] + 1) * px + 2).attr('rx', 3) }));
      // the bars as a few shapes: ordinary weeks, weeks that signal, and the same bars in teal, seen only through the boxes
      const shape = keep => ALL.filter(keep).map(t => bar(+(x(t) - bw / 2).toFixed(2), +y(cases(t)).toFixed(2), +bw.toFixed(2), +y1.toFixed(2), small ? 0.4 : 0.8)).join('');
      const sig = t => !!(at(j, t) && at(j, t).signal), id = `rki-win-${uid}-${j}`;
      p.path('b-bar', shape(t => !sig(t)));
      p.path('b-bar is-alarm', shape(sig));
      const holes = WINDOWS[j].map(q => defs.append('clipPath').attr('id', `${id}-${q[0]}`).append('rect').attr('y', y0 - 20).attr('height', y1 - y0 + 24).attr('width', (q[1] - q[0] + 1) * px));
      WINDOWS[j].forEach(q => p.path('b-bar is-ref', shape(() => true)).attr('clip-path', `url(#${id}-${q[0]})`));
      [[14], [33]].forEach(([w]) => p.line('r-event', edge(index(2004, w)) - 0.5, edge(index(2004, w)) - 0.5, y0, y1));
      // mean of the reference weeks, carried on to the chosen week
      const mean = ['r-mean is-under', 'r-mean'].map(c => p.line(c, 0, 0, 0, 0));
      const d = ALL.filter(t => at(j, t)).map((t, i) => `${i ? 'L' : 'M'}${edge(t).toFixed(2)},${y(at(j, t).U).toFixed(2)}H${edge(t + 1).toFixed(2)}`).join('');
      p.path('b-adj is-thin is-under', d); p.path('b-adj is-thin', d);
      ALL.filter(sig).forEach(t => G.append('circle').attr('class', 'b-past').attr('cx', x(t)).attr('cy', y(cases(t)) - (small ? 4 : 5)).attr('r', small ? 1.7 : 2.1));
      const now = p.path('b-bar is-now'), over = p.path('b-bar is-alarm'), knob = G.append('circle').attr('class', 'b-knob is-thr').attr('r', small ? 3 : 3.6);
      return { j, y, y1, col, boxes, holes, mean, now, over, knob, said };
    });
    const H = top - gap;
    svg.attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);

    return {
      W,
      // the plot at pos, which may lie between two weeks
      draw(pos) {
        const i = Math.floor(pos), m = ease(pos - i), xc = x(pos);
        panels.forEach(o => {
          const p = at(o.j, i), q = at(o.j, Math.min(LAST, i + 1)), ok = p && q;
          o.col.attr('x', xc - (wide + 3) / 2);
          o.boxes.forEach((b, n) => { const a = edge(pos + b.q[0]); b.el.attr('x', a - 1); o.holes[n].attr('x', a); });
          o.mean.concat([o.over, o.knob]).forEach(e => e.classed('is-off', !ok));
          const X = mix(cases(i), cases(Math.min(LAST, i + 1)), m), x0 = xc - wide / 2;
          o.now.attr('d', bar(x0, o.y(X), wide, o.y1, 1));
          if (!ok) return;
          const M = mix(p.m, q.m, m), U = mix(p.U, q.U, m);
          o.mean.forEach(e => e.attr('x1', edge(pos + o.boxes[0].q[0])).attr('x2', xc).attr('y1', o.y(M)).attr('y2', o.y(M)));
          o.over.attr('d', X > U ? bar(x0, o.y(X), wide, o.y(U), 1) : null);
          o.knob.attr('cx', xc).attr('cy', o.y(U));
        });
      },
      week(t) {
        panels.forEach(o => {
          const e = at(o.j, t);
          o.said.text('');
          if (!e) { o.said.text(T.none); return; }
          o.said.append('tspan').text(`${small ? '' : `${T.mean} ${f(e.m)}${T.sep}`}${T.thr} ${f(e.U)}: `);
          o.said.append('tspan').attr('class', e.signal ? 'is-yes' : 'is-no').text(e.signal ? T.yes : T.no);
        });
      },
      weekAt: mx => clamp(Math.round((mx - L) / px + 0.5), FIRST, LAST)
    };
  }

  /* ---- the card --------------------------------------------------------- */
  let now = STORY[0];                                       // kept when the language changes
  BAYES.figure(MOUNT, el => {
    const T = TEXT[BAYES.lang()];
    el.classList.add('rki-fig');
    const card = VIZ.card(el, { title: T.title, status: ' ' }), body = card.body;
    const story = body.append('div').attr('class', 'r-story').attr('role', 'group');
    const tabs = STORY.map((t, i) => {
      const b = story.append('button').attr('type', 'button').on('click', () => to(t));
      b.append('b').text(T.story[i]); b.append('span').text(T.when(t));
      return b;
    });
    const say = body.append('p').attr('class', 'r-say').attr('aria-live', 'polite');
    const key = body.append('p').attr('class', 'r-key');
    ['bar', 'ref', 'mean', 'thr', 'hot', 'event'].forEach((c, i) => { const s = key.append('span'); const k = s.append('i').attr('class', c); if (c === 'thr') k.html('<svg width="18" height="11" aria-hidden="true"><path d="M1,8.5H6.5V3H12V6H17"/></svg>'); s.append('span').text(T.key[i]); });
    const chart = body.append('div').attr('class', 'bayes-chart is-pick');
    const svg = chart.append('svg').attr('role', 'slider').attr('tabindex', 0).attr('aria-label', T.aria).attr('aria-valuemin', FIRST).attr('aria-valuemax', LAST);
    body.append('p').attr('class', 'bayes-hint').text(T.hint);

    let plot = null, pos = now, raf = 0, near = null;
    function put(v) {
      pos = v;
      const t = Math.round(v);
      if (t !== near) {
        near = now = t;
        plot.week(t);
        card.setStatus(T.status(t), VERSIONS.some((_, j) => at(j, t) && at(j, t).signal) ? 'alarm' : 'ok');
        svg.attr('aria-valuenow', t).attr('aria-valuetext', `${T.status(t)}. ${VERSIONS.map((q, j) => `${q.name}: ${!at(j, t) ? T.none : at(j, t).signal ? T.yes : T.no}`).join(', ')}`);
      }
      plot.draw(v);
    }
    const settle = t => { say.text(tell(t)); tabs.forEach((b, i) => b.attr('aria-pressed', STORY[i] === t)); };
    function to(t, ms = 650) {                              // slide to week t
      cancelAnimationFrame(raf);
      settle(t);
      const a = pos, len = VIZ.dur(ms), t0 = performance.now();
      if (!len || a === t) { put(t); return; }
      raf = requestAnimationFrame(function tick(s) {
        const u = clamp((s - t0) / len, 0, 1);
        put(u < 1 ? a + (t - a) * d3.easeCubicInOut(u) : t);
        if (u < 1) raf = requestAnimationFrame(tick);
      });
    }
    const jump = t => { if (t === now && pos === t) return; cancelAnimationFrame(raf); settle(t); put(t); };

    // a mouse points; a finger taps or drags sideways (the page still scrolls up and down); the arrow keys step
    let down = null;
    const pick = ev => { const r = svg.node().getBoundingClientRect(); jump(plot.weekAt((ev.clientX - r.left) * plot.W / r.width)); };   // a very narrow screen shows the plot smaller
    svg.on('pointerdown', ev => { if (ev.pointerType !== 'mouse') down = { id: ev.pointerId, x: ev.clientX }; })
      .on('pointermove', ev => {
        if (ev.pointerType === 'mouse') pick(ev);
        else if (down && ev.pointerId === down.id && (down.on || Math.abs(ev.clientX - down.x) > 6)) { down.on = true; pick(ev); }
      })
      .on('pointerup', ev => { if (down && ev.pointerId === down.id) { if (!down.on) pick(ev); down = null; } })
      .on('pointercancel', () => { down = null; })
      .on('keydown', ev => {
        const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -LAST, End: LAST }[ev.key];
        if (!step) return;
        ev.preventDefault();
        jump(clamp(now + step, FIRST, LAST));
      });
    CUSUM.onWidth(chart.node(), w => {
      if (!w) return;
      cancelAnimationFrame(raf);
      el.classList.toggle('is-mid', w < 590);
      svg.selectAll('*').remove();
      plot = scene(svg, Math.max(286, w));
      CUSUM.fitBox(say, stories());                         // room for the longest text, so the plot stays in place
      near = null; settle(now); put(now);
    });
    return () => cancelAnimationFrame(raf);
  });
})();
