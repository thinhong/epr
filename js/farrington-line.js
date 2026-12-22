/* ============================================================
   Farrington figure 1: the regression line (#viz-farr-line).
   Salmonella Hadar in Germany from 2001 to 2006, on one time axis.
   Five windows hold the reference weeks: the same 7 weeks of the 5
   years before. The dotted line is their mean, the way of RKI. The
   regression line runs through the windows and on, dashed, to the
   chosen week, where it gives the expected count.
   At rest everything is shown. "Show how" builds it up in four steps.
   The slider picks another week of 2006, and the windows move together.
   The plot is drawn from two numbers: pos, a week of 2006 (or a point
   between two weeks), and stage, 0 to 4, how much of the build-up is
   done. Data and method come from js/farrington-core.js.
   ============================================================ */

(function () {
  const FIRST = 4, LAST = 35, DONE = 4, YEARS = [2001, 2002, 2003, 2004, 2005, 2006], PAST = 260;       // PAST: weeks before 2006
  const ICON = {
    play: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.8v8.4L10.2 6z"/></svg>',
    skip: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2h3v8H2zM7 2h3v8H7z"/></svg>'
  };
  const TEXT = {
    en: {
      title: 'The mean or a regression line?', state: w => `Week ${w} of 2006`, u: 'cases', data: 'Weekly cases', x: n => `${n} cases`,
      key: ['reference weeks', 'other weeks'], comb: (a, b) => `35 reference weeks: weeks ${a} to ${b} of the 5 years before`, short: (a, b) => `weeks ${a} to ${b} of the 5 years before`,
      mean: v => `mean ${v}`, mu: v => `expected ${v}`,
      k: ['Mean', 'Trend', 'Expected count'], s: ['the way of RKI', 'from the regression line'], year: 'a year', none: 'unclear',
      kept: p => `clear (${p})`, flat: p => p,
      show: 'Show how', skip: 'Skip to the end', again: 'Show again',
      idle: 'Press the button to see the working, or drag the slider to choose another week.',
      steps: (w, d, m, e, p) => [
        `Week ${w} of 2006 has <b>${d.x} ${d.x === 1 ? 'case' : 'cases'}</b>. How many cases are normal for this week?`,
        `<b>1 of 4.</b> Take the <span class="tl">35 reference weeks</span>: weeks ${w - 3} to ${w + 3} of the 5 years before.`,
        `<b>2 of 4.</b> RKI takes their mean, <b>${m} cases</b>.` + (d.trend ? ' Cases tended to fall over the years, so it is too high.' : ''),
        d.trend ? '<b>3 of 4.</b> Farrington fits a <span class="tl">regression line</span> through these weeks, so it follows the fall.'
          : `<b>3 of 4.</b> The trend is unclear (${p}), so the <span class="tl">regression line</span> is flat.`,
        d.trend ? `<b>4 of 4.</b> Extend the line to week ${w} of 2006: the expected count is <span class="tl">${e} cases</span>.`
          : `<b>4 of 4.</b> The expected count is <span class="tl">${e} cases</span>, a little below the mean, because unusually high weeks get less weight.`
      ],
      say: (w, d, m, e) => `Week ${w} of 2006. The mean of the reference weeks is ${m} cases, the expected count from the regression line ${e} cases.`
    },
    vi: {
      title: 'Trung bình hay đường hồi quy?', state: w => `Tuần ${w} năm 2006`, u: 'ca', data: 'Số ca mỗi tuần', x: n => `${n} ca`,
      key: ['tuần tham chiếu', 'các tuần khác'], comb: (a, b) => `35 tuần tham chiếu: tuần ${a} đến tuần ${b} của 5 năm trước`, short: (a, b) => `tuần ${a} đến tuần ${b} của 5 năm trước`,
      mean: v => `trung bình ${v}`, mu: v => `kỳ vọng ${v}`,
      k: ['Trung bình', 'Xu hướng', 'Số ca kỳ vọng'], s: ['theo cách của RKI', 'theo đường hồi quy'], year: 'mỗi năm', none: 'không rõ',
      kept: p => `rõ rệt (${p})`, flat: p => p,
      show: 'Xem từng bước', skip: 'Đến kết quả', again: 'Xem lại',
      idle: 'Bấm nút để xem cách tính, hoặc kéo thanh trượt để chọn tuần khác.',
      steps: (w, d, m, e, p) => [
        `Tuần ${w} năm 2006 có <b>${d.x}\u00a0ca</b>. Bình thường tuần này có bao nhiêu ca?`,
        `<b>1/4.</b> Lấy <span class="tl">35 tuần tham chiếu</span>, là tuần ${w - 3} đến tuần ${w + 3} của 5 năm trước.`,
        `<b>2/4.</b> RKI lấy trung bình của các tuần này, được <b>${m}\u00a0ca</b>.` + (d.trend ? ' Vì số ca có xu hướng giảm qua các năm, trung bình này quá cao.' : ''),
        d.trend ? '<b>3/4.</b> Farrington vẽ một <span class="tl">đường hồi quy</span> qua các tuần này, nên theo được xu hướng giảm.'
          : `<b>3/4.</b> Xu hướng không rõ (${p}) nên <span class="tl">đường hồi quy</span> nằm ngang.`,
        d.trend ? `<b>4/4.</b> Kéo dài đường hồi quy đến tuần ${w} năm 2006, ta được số ca kỳ vọng là <span class="tl">${e}\u00a0ca</span>.`
          : `<b>4/4.</b> Số ca kỳ vọng là <span class="tl">${e}\u00a0ca</span>, hơi thấp hơn trung bình vì những tuần cao bất thường được giảm trọng số.`
      ],
      say: (w, d, m, e) => `Tuần ${w} năm 2006. Trung bình của các tuần tham chiếu là ${m} ca, số ca kỳ vọng theo đường hồi quy là ${e} ca.`
    }
  };
  const pText = p => (p < 0.001 ? 'p < ' + BAYES.num(0.001, 3) : 'p = ' + BAYES.num(p, p < 0.1 ? 3 : 2));

  /* ---- the plot ------------------------------------------------------ */
  function scene(svg, W, weeks) {
    const T = TEXT[BAYES.lang()], f = BAYES.num, { mix, ease, clamp } = BAYES, small = W < 520;
    const L = small ? 22 : 28, room = small ? 30 : 104, top = small ? 80 : 64, H = small ? 168 : 200, end = top + H, Ht = end + 26, MAX = 21;
    const N = PAST + LAST, step = (W - L - room) / N, xr = L + N * step, half = 3.5 * step;
    const x = r => L + (r - 0.5) * step, y = v => end - v / MAX * H, cases = FARR.cases;                // x: the middle of week r
    svg.attr('width', W).attr('height', Ht).attr('viewBox', `0 0 ${W} ${Ht}`);
    const g = svg.append('g'), p = BAYES.pen(g), id = `farr-${Math.random().toString(36).slice(2, 8)}`;
    FARRPLOT.heading(g, W, 13, T.data, [['b-key is-ref', T.key[0]], ['b-key is-old', T.key[1]]]);

    g.append('rect').attr('class', 'f-next').attr('x', x(PAST + 1) - step / 2).attr('y', top).attr('width', LAST * step).attr('height', H);
    const tint = d3.range(5).map(() => g.append('rect').attr('class', 'f-win').attr('y', top).attr('height', H));
    FARRPLOT.axis(g, L, xr, y, [0, 5, 10, 15, 20]);
    YEARS.forEach((year, k) => {
      if (k) p.line('b-grid is-year', x(k * 52 + 1) - step / 2, x(k * 52 + 1) - step / 2, top, end + 6);
      p.text('b-tick' + (k === 5 ? ' is-now' : ''), L + (k * 52 + (k === 5 ? LAST : 52) / 2) * step, end + 18, year);
    });
    const col = g.append('rect').attr('class', 'b-col').attr('y', top).attr('height', H).attr('width', Math.max(step + 4, 9));

    // all weeks pale; the same weeks in teal, seen through the five windows; 2006 only up to the chosen week
    const clip = name => svg.append('clipPath').attr('id', `${id}-${name}`), box = c => c.append('rect').attr('y', 0).attr('height', Ht);
    p.path('b-bar', FARRPLOT.outline(1, PAST, cases, x, y, step));
    const win = clip('win'), holes = d3.range(5).map(() => box(win)), seen = box(clip('seen')).attr('x', x(PAST + 1) - step / 2);
    p.path('b-bar is-ref', FARRPLOT.outline(1, PAST, cases, x, y, step)).attr('clip-path', `url(#${id}-win)`);
    p.path('b-bar', FARRPLOT.outline(PAST + 1, N, cases, x, y, step)).attr('clip-path', `url(#${id}-seen)`);
    const bw = Math.max(step, 4.5), bar = g.append('rect').attr('class', 'f-pick').attr('width', bw).attr('rx', 1);

    // the comb over the plot: the same weeks in every year
    const comb = p.path('b-bracket'), combText = p.text('b-label is-ref is-mid', 0, top - 21);
    // the mean, and the regression line: solid through the reference weeks, dashed on to the chosen week
    const mean = p.line('f-mean', 0, 0, 0, 0), lines = p.group().attr('clip-path', `url(#${id}-cut)`), q = BAYES.pen(lines), cut = box(clip('cut')).attr('x', L - 4);
    const halo = q.path('f-line is-under'), solid = q.path('f-line'), dash = q.path('f-line is-on');
    const knob = g.append('circle').attr('class', 'b-knob').attr('r', small ? 3.4 : 4.2);
    const count = p.text('b-count', 0, 0), names = { mean: p.text('b-label is-raw', xr + (small ? 5 : 9), 0), mu: p.text('b-label is-ref', xr + (small ? 5 : 9), 0) };
    const show = (el, v) => el.style('opacity', v >= 1 ? null : Math.max(0, v));

    function draw(pos, s = DONE) {
      const part = k => clamp(s - k, 0, 1), i = Math.floor(pos), m = pos - i, a = weeks[i], b = weeks[Math.min(i + 1, LAST)];
      const t = PAST + pos, la = mix(Math.log(a.mu), Math.log(b.mu), m), lb = mix(a.slope, b.slope, m), mu = Math.exp(la), avg = mix(a.mean, b.mean, m);
      const X = x(t), xa = x(pos) - half, xb = x(208 + pos) + half;                                      // xa, xb: from the first to the last reference week

      // step 1: the windows open year by year
      const years = part(0) * 5;
      let last = 0;
      d3.range(5).forEach(k => {
        const v = ease(clamp(years - k, 0, 1)), c = x(k * 52 + pos);
        if (v > 0) last = k;
        tint[k].attr('x', c - half * v).attr('width', 2 * half * v);
        holes[k].attr('x', c - half * v).attr('width', 2 * half * v);
      });
      const yc = top - 12;
      comb.attr('d', years ? `M${x(pos)},${yc}H${x(last * 52 + pos)}` + d3.range(last + 1).map(k => `M${x(k * 52 + pos)},${yc}v6`).join('') : null);
      combText.attr('x', clamp((x(pos) + x(208 + pos)) / 2, combW / 2, W - combW / 2)).attr('opacity', clamp(years - 2, 0, 1));

      // step 2: the mean
      const e1 = ease(part(1) * 1.3);
      mean.attr('x1', xa).attr('x2', mix(xa, xr + 3, e1)).attr('y1', y(avg)).attr('y2', y(avg));
      show(mean, part(1) * 8);

      // steps 3 and 4: the line, then its extension
      const at = r => `${x(r).toFixed(1)},${y(Math.exp(la + lb * (r - t))).toFixed(1)}`, run = (r1, r2, n) => d3.range(n + 1).map(k => at(r1 + (r2 - r1) * k / n)).join('L');
      const d1 = 'M' + run(pos - 3.5, 208 + pos + 3.5, 20), d2 = 'M' + run(208 + pos + 3.5, t, 6);
      halo.attr('d', d1 + d2);
      solid.attr('d', d1);
      dash.attr('d', d2);
      cut.attr('width', Math.max(0, mix(mix(xa - 4, xb + 0.5, ease(part(2))), X + 1, ease(part(3) * 1.4)) - L + 4));
      const there = clamp(part(3) * 3.5 - 2.5, 0, 1);
      knob.attr('cx', X).attr('cy', y(mu));
      show(knob, there);

      // the chosen week
      const v = mix(a.x, b.x, m);
      seen.attr('width', Math.max(0, X - step / 2 - x(PAST + 1) + step / 2));
      col.attr('x', X - col.attr('width') / 2);
      bar.attr('x', X - bw / 2).attr('y', y(v)).attr('height', end - y(v));
      count.attr('x', X).attr('y', Math.min(y(v), y(mu) - 6) - 7).attr('opacity', clamp(1 - 2.6 * Math.abs(near - pos), 0, 1));

      // the two names beside the plot, never closer than a line of text
      const y2 = y(mu) + 4.5, y1 = mix(y(avg) + 4.5, Math.min(y(avg) + 4.5, y2 - 15.5), there);
      names.mu.attr('y', y2);
      names.mean.attr('y', y1);
      show(names.mu, there);
      show(names.mean, part(1) * 4 - 3);
    }
    let near = FIRST, combW = 0;
    function label(w) {                                    // what changes when another week is chosen
      const d = weeks[w];
      near = w;
      combText.text((small ? T.short : T.comb)(w - 3, w + 3));
      combW = combText.node().getComputedTextLength();
      count.text(small ? d.x : T.x(d.x));
      names.mean.text(small ? f(d.mean, 1) : T.mean(f(d.mean, 1)));
      names.mu.text(small ? f(d.mu, 1) : T.mu(f(d.mu, 1)));
    }
    return { draw, label };
  }

  /* ---- the card ---------------------------------------------------------- */
  let now = 26, played = false;
  BAYES.figure('#viz-farr-line', el => {
    if (typeof FARR === 'undefined' || typeof FARRPLOT === 'undefined') {
      el.innerHTML = '<div class="viz-missing">Figure did not load. Check the script list at the end of the chapter.</div>';
      return null;
    }
    el.classList.add('farr-fig', 'no-play');
    const T = TEXT[BAYES.lang()], f = BAYES.num, weeks = {};
    d3.range(FIRST, LAST + 1).forEach(w => { weeks[w] = FARR.week(FARR.index(2006, w)); });
    const card = VIZ.card(el, { title: T.title, status: ' ' });
    const strip = BAYES.strip(card.body);
    const row = card.body.append('div').attr('class', 'farr-play'), button = row.append('button').attr('type', 'button');
    const say = row.append('p').attr('aria-live', 'polite').append('span');
    const chart = card.body.append('div').attr('class', 'bayes-chart');
    const svg = chart.append('svg').attr('role', 'img');
    let plot = null, stage = DONE, run = 0, raf = 0, playing = false;

    // the numbers above the plot: a question mark until their step has come
    function numbers() {
      const d = weeks[now], wait = '\u00a0', on = k => stage > k - 0.1;
      strip([
        { k: T.k[0], v: on(2) ? f(d.mean, 1) : '?', u: on(2) ? T.u : '', s: on(2) ? T.s[0] : wait, c: 'is-raw' },
        { k: T.k[1], v: !on(3) ? '?' : d.trend ? f(d.rate * 100) + '%' : T.none, u: on(3) && d.trend ? T.year : '', s: !on(3) ? wait : (d.trend ? T.kept : T.flat)(pText(d.p)) },
        { k: T.k[2], v: on(4) ? f(d.mu, 1) : '?', u: on(4) ? T.u : '', s: on(4) ? T.s[1] : wait, c: 'is-ref' }
      ]);
    }
    const words = () => { const d = weeks[now]; return [now, d, f(d.mean, 1), f(d.mu, 1), pText(d.p)]; };
    const rest = () => { button.html(`${ICON.play}<span>${played ? T.again : T.show}</span>`); say.text(T.idle); };

    const line = BAYES.timeline(card.body, {
      min: FIRST, max: LAST, at: now, say: w => T.say(w, weeks[w], f(weeks[w].mean, 1), f(weeks[w].mu, 1)),
      draw: pos => plot && plot.draw(pos, stage),
      week(w) {
        if (playing && w !== now) finish();
        now = w;
        if (plot) plot.label(w);
        numbers();
        if (!playing) rest();
        card.setStatus(T.state(w), 'idle');
        svg.attr('aria-label', T.say(w, weeks[w], f(weeks[w].mean, 1), f(weeks[w].mu, 1)));
      }
    });

    /* the four steps, one after another */
    const pause = ms => new Promise(done => setTimeout(done, ms));
    const move = (to, ms) => new Promise(done => {
      const a = stage, len = VIZ.dur(ms), t0 = performance.now(), id = run;
      raf = requestAnimationFrame(function tick(t) {
        if (id !== run) return;
        const k = len ? BAYES.clamp((t - t0) / len, 0, 1) : 1;
        stage = a + (to - a) * k;
        plot.draw(line.pos(), stage);
        if (k < 1) raf = requestAnimationFrame(tick); else done();
      });
    });
    async function play() {
      const id = ++run, all = T.steps(...words());
      line.stop();
      line.put(now);
      playing = played = true;
      stage = 0;
      button.html(`${ICON.skip}<span>${T.skip}</span>`);
      plot.draw(now, 0);
      numbers();
      say.html(all[0]);
      const time = [0, 1700, 900, 1400, 900], read = [2100, 1500, weeks[now].trend ? 3400 : 1700, 2000, 0];
      for (let k = 1; k <= DONE; k++) {
        await pause(read[k - 1]);
        if (id !== run) return;
        say.html(all[k]);
        await move(k, time[k]);
        if (id !== run) return;
        numbers();
      }
      playing = false;
      button.html(`${ICON.play}<span>${T.again}</span>`);
    }
    function finish() {
      run++;
      cancelAnimationFrame(raf);
      playing = false;
      stage = DONE;
      plot.draw(line.pos(), DONE);
      numbers();
      rest();
    }
    button.on('click', () => (playing ? finish() : play()));

    CUSUM.onWidth(chart.node(), w => {
      if (!w) return;
      if (playing) finish();
      svg.selectAll('*').remove();
      plot = scene(svg, Math.max(270, w), weeks);
      line.again();
    });
    return () => { run++; cancelAnimationFrame(raf); line.stop(); };
  });
})();
