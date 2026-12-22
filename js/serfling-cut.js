/* ============================================================
   Serfling figure 3: how many weeks to leave out (#viz-serfling-cut).
   Top: the 5 past years of figure 1. Bottom: the year 1969/70 of figure 2.
   One slider changes the share of weeks left out. With too few, the
   threshold is above the whole epidemic and it is missed. With too many,
   there is a false alarm. The dot on the threshold is week 1 of 1970, the
   week in which the epidemic began according to the CDC.
   Every number comes from js/serfling-core.js, which fits the nine settings
   of the slider once, when the page loads.
   ============================================================ */

(function () {
  const mount = document.querySelector('#viz-serfling-cut');
  if (!mount) return;
  if (typeof BAYES === 'undefined' || typeof SERFPLOT === 'undefined') {
    mount.innerHTML = '<div class="viz-missing">Figure did not load. Check the script list at the end of the chapter.</div>';
    return;
  }
  const { PAST, CDC, SHARES } = SERF, WEEK1 = CDC.from;
  const FITS = SHARES.map(s => { const f = SERF.fit(s); return { ...f, ...SERF.monitor(f) }; });
  const PRESET = { missed: 0, found: 0.15, early: 0.4 };   // the three buttons under the slider

  const TEXT = {
    en: {
      title: 'How many weeks to leave out?',
      verdict: { missed: () => 'Epidemic missed', found: w => `Signal in week ${w.week} of ${w.year}`, early: w => `False alarm in week ${w.week} of ${w.year}` },
      past: 'The 5 past years', unit: 'deaths a week', kept: 'kept', left: 'left out', base: 'baseline', cut: (v, small) => (small ? `${v} deaths` : `left out above ${v} deaths`),
      year: 'The year to monitor, 1969/70', hot: 'above the threshold', limit: 'threshold', cdc: 'epidemic reported by CDC', week: 'week',
      alarm: 'signal', wrong: 'false alarm', at: v => `threshold of week 1 of 1970: <b>${v} deaths</b>`,
      share: (p, n) => `Leave out the highest ${p}% (${n} weeks)`, none: 'Leave out no weeks',
      zone: { missed: 'missed', found: 'in time', early: 'false alarm' },
      hint: 'Drag the slider, or press one of the three outcomes.', aria: 'Share of weeks left out'
    },
    vi: {
      title: 'Nên loại bao nhiêu tuần?',
      verdict: { missed: () => 'Bỏ sót đợt dịch', found: w => `Báo động ở tuần ${w.week} năm ${w.year}`, early: w => `Báo động giả ở tuần ${w.week} năm ${w.year}` },
      past: '5 năm trước', unit: 'số ca tử vong mỗi tuần', kept: 'giữ lại', left: 'bị loại', base: 'mức nền', cut: (v, small) => (small ? `${v} ca` : `loại tuần trên ${v} ca`),
      year: 'Năm cần theo dõi, 1969/70', hot: 'vượt ngưỡng', limit: 'ngưỡng', cdc: 'đợt dịch theo CDC', week: 'tuần',
      alarm: 'báo động', wrong: 'báo động giả', at: v => `ngưỡng của tuần 1 năm 1970: <b>${v} ca</b>`,
      share: (p, n) => `Loại ${p}% số tuần cao nhất (${n} tuần)`, none: 'Không loại tuần nào',
      zone: { missed: 'bỏ sót', found: 'kịp thời', early: 'báo động giả' },
      hint: 'Kéo thanh trượt, hoặc bấm vào một trong ba kết quả.', aria: 'Tỷ lệ tuần bị loại'
    }
  };

  /* ---- the plot ---------------------------------------------------- */
  function scene(svg, W) {
    const T = TEXT[BAYES.lang()], small = W < 520, key = small ? 20 : 0, { glide } = SERFPLOT;
    const A = { top: 30 + key, h: small ? 104 : 120 };
    const B = { top: A.top + A.h + 80 + key, h: small ? 176 : 196 }, H = B.top + B.h + 40;
    svg.attr('width', W).attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
    const g = svg.append('g'), p = BAYES.pen(g), room = SERFPLOT.widest(g, 'b-label', [T.base, T.limit]) + 7;
    SERFPLOT.heading(g, W, 13, T.past, small ? '' : T.unit, [['b-key is-kept', T.kept], ['b-key is-left', T.left], ['s-base is-key', T.base]]);
    const P = SERFPLOT.past(g, { W, top: A.top, h: A.h, last: PAST, cut: T.cut });
    SERFPLOT.heading(g, W, B.top - 34 - key, T.year, '', [['b-key is-hot', T.hot]]);
    const area = g.append('rect').attr('class', 's-epi');
    const C = SERFPLOT.year(g, { W, top: B.top, h: B.h, max: 1000, R: W - room, unit: T.week });
    area.attr('x', C.x(CDC.from) - C.step / 2).attr('width', C.step * (CDC.to - CDC.from + 1)).attr('y', B.top).attr('height', B.h);
    C.cdc(T.cdc);
    C.tick(WEEK1);
    const bars = FITS[0].weeks.map(w => p.path('b-bar is-week', C.bar(w.t, w.y)));
    const base = [p.path('s-halo'), p.path('s-base')], limit = [p.path('s-halo'), p.path('s-limit')];
    const names = [p.text('b-label is-thr', C.xr + 6, 0, T.limit), p.text('b-label is-ref', C.xr + 6, 0, T.base)];
    const knob = g.append('circle').attr('class', 'b-knob is-thr').attr('cx', C.x(WEEK1)).attr('r', small ? 3.2 : 3.8);
    const flag = p.group('s-flag'), pole = BAYES.pen(flag).line('s-pole', 0, 0, 0, 0), word = [0, 1].map(() => BAYES.pen(flag).text('b-label is-end is-halo', 0, 0));

    return function model(f, ms) {                          // the fit for the chosen share
      P.fit(f, ms);
      glide(base, { d: C.line(f.base) }, ms);
      glide(limit, { d: C.line(f.limit) }, ms);
      const last = f.weeks[f.weeks.length - 1], ends = [C.y(last.limit) + 4, C.y(last.base) + 5];
      if (ends[1] - ends[0] < 15) { const m = (ends[0] + ends[1]) / 2; ends[0] = m - 7.5; ends[1] = m + 7.5; }
      names.forEach((n, i) => glide([n], { y: ends[i] }, ms));
      glide([knob], { cy: C.y(f.limit(WEEK1)) }, ms);
      f.weeks.forEach((w, i) => bars[i].classed('is-alarm', w.over));
      flag.classed('is-off', !f.first);
      if (f.first) {
        const X = C.x(f.first.t), top = C.y(Math.max(f.first.y, f.first.limit));
        pole.attr('x1', X).attr('x2', X).attr('y1', top - 4).attr('y2', top - 22);
        // the words stand on the left of the pole, in two lines if there is no room for one
        const say = f.verdict === 'early' ? T.wrong : T.alarm, two = X - SERFPLOT.widest(g, 'b-label', [say]) < SERFPLOT.L + 8 && say.includes(' '), cut = say.lastIndexOf(' ');
        const rows = two ? [say.slice(0, cut), say.slice(cut + 1)] : ['', say], end = Math.max(X - 5, SERFPLOT.L + 3 + SERFPLOT.widest(g, 'b-label', rows));
        word.forEach((t, i) => t.attr('x', end).attr('y', top - 12 - (1 - i) * 14).text(rows[i]));
        flag.classed('is-wrong', f.verdict === 'early');
      }
    };
  }

  /* ---- the card ----------------------------------------------------- */
  let share = SHARES.indexOf(PRESET.found);                 // kept when the reader switches language
  BAYES.figure('#viz-serfling-cut', el => {
    el.classList.add('serf-fig');
    const T = TEXT[BAYES.lang()], f = v => BAYES.num(v);
    const card = VIZ.card(el, { title: T.title, status: ' ' });
    const chart = card.body.append('div').attr('class', 'bayes-chart');
    const svg = chart.append('svg').attr('role', 'img');

    // the slider, with the three outcomes under it
    const box = card.body.append('div').attr('class', 'serf-slide');
    const say = box.append('div').attr('class', 'say'), what = say.append('b'), result = say.append('span');
    const input = box.append('input').attr('type', 'range').attr('min', 0).attr('max', SHARES.length - 1).attr('step', 1).attr('aria-label', T.aria);
    const ticks = box.append('div').attr('class', 'ticks').attr('aria-hidden', 'true');
    SHARES.forEach((s, i) => ticks.append('span').style('--f', i / (SHARES.length - 1)).text(i % 2 ? '' : `${Math.round(s * 100)}%`));
    const zones = box.append('div').attr('class', 'zones');
    const zone = Object.keys(PRESET).map(v => {
      const is = d3.range(SHARES.length).filter(i => FITS[i].verdict === v);
      return { v, b: zones.append('button').attr('type', 'button').style('--n', is.length).text(T.zone[v]).on('click', () => go(SHARES.indexOf(PRESET[v]))) };
    });
    card.body.append('p').attr('class', 'bayes-hint').text(T.hint);

    let model = null;
    function go(i, still) {
      share = i;
      const m = FITS[i], pct = Math.round(m.share * 100), verdict = T.verdict[m.verdict](m.first);
      if (model) model(m, still ? 0 : VIZ.dur(260));
      const name = pct ? T.share(pct, m.left) : T.none, limit = T.at(f(m.limit(WEEK1)));
      what.text(name);
      result.html(limit);
      input.property('value', i).style('--p', i / (SHARES.length - 1) * 100 + '%').attr('aria-valuetext', `${pct}%. ${verdict}`);
      zone.forEach(z => z.b.attr('aria-pressed', String(z.v === m.verdict)));
      card.setStatus(verdict, m.verdict === 'found' ? 'alarm' : 'idle');
      card.el.select('.viz-status').classed('is-wrong', m.verdict !== 'found');
      svg.attr('aria-label', `${name}: ${limit.replace(/<[^>]*>/g, '')}. ${verdict}.`);
    }
    input.on('input', function () { go(+this.value); });
    CUSUM.onWidth(chart.node(), w => {
      if (!w) return;
      svg.selectAll('*').remove();
      model = scene(svg, Math.max(236, w));
      go(share, true);
    });
  });
})();
