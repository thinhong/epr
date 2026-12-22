/* ============================================================
   Farrington figure 3: an old outbreak and the threshold of the next
   year (#viz-farr-outbreak).
   Salmonella Newport in Germany. The first panel holds the 4 peak weeks of
   the outbreak of 2011, all above the threshold of their time. The other
   panels ask what happens if the same 4 counts come back one year later,
   when the outbreak is among the reference weeks: with its full weight, and
   in the two versions of the method. A solid red bar is a week that
   signals, a hollow bar a week that does not.
   Everything is on show at once, so there is nothing to press.
   Data and thresholds come from NEWPORT in js/farrington-core.js.
   ============================================================ */

(function () {
  const MAX = 60, YEAR = 52;
  const TEXT = {
    en: {
      title: 'An old outbreak raises next year\u2019s threshold', lead: 'If the outbreak of 2011 came back one year later, how many weeks would signal?',
      years: ['2011', '2012, if the outbreak came back with the same counts', '2012'], names: ['the real outbreak', 'weight not reduced', 'original version', 'improved version'],
      limit: (a, b) => `threshold ${a === b ? a : `${a} to ${b}`}`, result: n => `${n} of 4 weeks signal`, week: 'week',
      say: (name, l, n) => `${name}: ${l}, ${n}.`
    },
    vi: {
      title: 'Đợt dịch cũ làm tăng ngưỡng năm sau', lead: 'Nếu đợt dịch năm 2011 lặp lại sau đúng một năm, bao nhiêu tuần sẽ báo động?',
      years: ['Năm 2011', 'Năm 2012, nếu dịch quay lại với số ca như cũ', 'Năm 2012'], names: ['đợt dịch thật', 'không giảm trọng số', 'bản gốc', 'bản cải tiến'],
      limit: (a, b) => `ngưỡng ${a === b ? a : `${a} đến ${b}`}`, result: n => `${n}/4 tuần báo động`, week: 'tuần',
      say: (name, l, n) => `${name}: ${l}, ${n}.`
    }
  };

  /* The four panels: the counts are the same, the thresholds differ. */
  function panels() {
    const N = FARR.NEWPORT, [a, b] = N.event, weeks = d3.range(a, b + 1), cases = weeks.map(i => N.cases[i]);
    return [[N.orig, 0], [N.none, YEAR], [N.orig, YEAR], [N.impr, YEAR]].map(([limits, shift]) => {
      const U = weeks.map(i => limits[i + shift]);
      return { weeks: weeks.map(i => i + 1), cases, U, over: cases.map((v, k) => v > U[k]), range: d3.extent(U).map(Math.round) };
    });
  }

  function draw(svg, W, data) {
    const T = TEXT[BAYES.lang()], small = W < 560, L = 28, first = 40, gap = small ? 13 : 18, H = small ? 158 : 200;
    const head = small ? 58 : 74, foot = small ? 60 : 48, row = head + H + foot, pw = small ? (W - L - gap) / 2 : (W - L - first - 2 * gap) / 4, Ht = small ? 2 * row + 8 : row;
    svg.attr('width', W).attr('height', Ht).attr('viewBox', `0 0 ${W} ${Ht}`);
    const g = svg.append('g'), p = BAYES.pen(g);
    data.forEach((d, k) => {
      const x0 = small ? L + (k % 2) * (pw + gap) : L + k * pw + (k ? first + (k - 1) * gap : 0), y0 = small ? Math.floor(k / 2) * (row + 8) : 0;
      const top = y0 + head, end = top + H, y = v => end - v / MAX * H, slot = pw / 4, bw = slot * 0.78, x = i => x0 + (i + 0.5) * slot;

      // the words over the panel: the year, the way of working, the threshold
      if (small || k < 2) p.text('b-head', x0, y0 + 13, T.years[small ? (k ? 2 : 0) : k]);
      p.text('b-label f-name', x0, top - (small ? 27 : 32), T.names[k]);
      const key = small ? 0 : 22;
      if (key) p.line('f-limit', x0, x0 + 17, top - 17.5, top - 17.5);
      p.text('b-label is-thr', x0 + key, top - (small ? 10 : 13), T.limit(...d.range.map(v => BAYES.num(v))));

      // the axis: numbers only beside the first panel of a row
      [0, 20, 40, 60].forEach(v => {
        p.line(v ? 'b-grid' : 'b-base', x0, x0 + pw, y(v), y(v));
        if (small ? k % 2 === 0 : !k) p.text('b-tick is-y', L - 6, y(v) + 4, v);
      });
      d.cases.forEach((v, i) => {
        p.path('f-case' + (d.over[i] ? ' is-alarm' : ''), BAYES.bar(x(i) - bw / 2, y(v), bw, end, 3));
        p.text('b-tick', x(i), end + 17, d.weeks[i]);
      });
      if (small ? k % 2 === 0 : !k) p.text('b-tick is-unit', 0, end + 17, T.week);
      const line = FARRPLOT.steps(0, 3, i => d.U[i], x, y, slot);
      p.path('f-halo', line);
      p.path('f-limit', line);
      d.cases.forEach((v, i) => p.text('f-num' + (d.over[i] ? ' is-alarm' : ''), x(i), y(v) + (d.over[i] ? -6 : 17), v));
      const n = d.over.filter(Boolean).length;
      p.text('b-label is-mid is-sum', x0 + pw / 2, end + 39, T.result(n));

      // from one year to the next
      if (!small && !k) {
        const xa = x0 + pw + 8, ya = top + H / 2;
        p.path('f-arrow', `M${xa},${ya}H${xa + first - 16}m-6,-5l6,5l-6,5`);
      }
    });
  }

  BAYES.figure('#viz-farr-outbreak', el => {
    if (typeof FARR === 'undefined' || typeof FARRPLOT === 'undefined') {
      el.innerHTML = '<div class="viz-missing">Figure did not load. Check the script list at the end of the chapter.</div>';
      return null;
    }
    el.classList.add('farr-fig');
    const T = TEXT[BAYES.lang()], data = panels(), card = VIZ.card(el, { title: T.title });
    card.body.append('p').attr('class', 'farr-say').text(T.lead);
    const chart = card.body.append('div').attr('class', 'bayes-chart');
    const svg = chart.append('svg').attr('role', 'img').attr('aria-label', T.lead + ' ' + data.map((d, k) =>
      T.say(`${T.years[k ? 2 : 0]}, ${T.names[k]}`, T.limit(...d.range), T.result(d.over.filter(Boolean).length))).join(' '));
    CUSUM.onWidth(chart.node(), w => {
      if (!w) return;
      svg.selectAll('*').remove();
      draw(svg, Math.max(250, w), data);
    });
    return null;
  });
})();
