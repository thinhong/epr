/* ============================================================
   RKI figure 1: the three steps for one week (#viz-rki-steps).
   Hepatitis A in Germany; the week checked is in 2004.
   Top: one row a year, with the reference weeks in a box.
   Bottom: the same reference weeks enlarged and side by side, next
   to the week that is checked, all on one case axis. Their mean,
   the two standard deviations above it and the threshold are
   levels on that axis, so the comparison can be read off the plot.
   The slider moves the week. The plot is drawn from one number,
   pos, also between two weeks, so the boxes and the enlarged weeks
   slide with it. "Show each step" plays the steps for the chosen
   week, and pointing at a step brings its part forward.
   The numbers come from rki-core.js. Needs viz-kit.js (card),
   cusum-core.js (width) and bayes-core.js (strip, slider, redraw
   on a language switch).
   ============================================================ */

(function () {
  const MOUNT = '#viz-rki-steps', mount = document.querySelector(MOUNT);
  if (!mount) return;
  if (typeof RKI === 'undefined' || typeof BAYES === 'undefined') {
    mount.innerHTML = '<div class="viz-missing">Figure did not load. Check the script list at the end of the chapter.</div>';
    return;
  }
  const { VERSIONS, LIMIT, index, cases } = RKI, { mix, clamp, ease, bar } = BAYES;
  const NOW = 2004, YEARS = [2004, 2003, 2002], MIN = 7, MAX = 46, START = 33, LAST = 6;

  /* The reference weeks of each version as windows: the year, and the first and
     last week counted from the week that is checked. In the order of time. */
  const WINDOWS = [
    [{ year: 2004, a: -6, b: -1 }],
    [{ year: 2003, a: -6, b: 6 }, { year: 2004, a: -6, b: -1 }],
    [{ year: 2002, a: -4, b: 4 }, { year: 2003, a: -4, b: 4 }]
  ];
  // everything about week w of 2004 for version v; top is the end of the case axis
  const memo = {};
  function at(v, w) {
    const key = v + '-' + w;
    if (memo[key]) return memo[key];
    const e = RKI.evaluate(index(NOW, w), VERSIONS[v]);
    const refs = WINDOWS[v].flatMap((g, i) => d3.range(g.a, g.b + 1).map(k => ({ g: i, k: k - g.a, year: g.year, week: w + k, x: cases(index(g.year, w + k)) })));
    const high = Math.max(e.U, e.x, d3.max(refs, r => r.x)), r1 = q => Math.round(q * 10) / 10;
    return (memo[key] = Object.assign({
      w, refs, sum: d3.sum(refs, r => r.x), top: [60, 110, 142].find(t => t >= high * 1.05), row: w < 34 ? 75 : 104,
      eq: Math.abs(r1(e.m) + 2 * r1(e.s) - r1(e.U)) < 0.05 ? '=' : '≈'        // do the rounded numbers add up?
    }, e));
  }

  const cap = s => s[0].toUpperCase() + s.slice(1);
  const TEXT = {
    en: {
      title: 'How the threshold of one week is computed', version: 'version', how: 'Show each step', again: 'Show again', skip: 'Skip to the end',
      status: d => `Week ${d.w}: ${d.x} cases, ${d.signal ? 'signal' : 'no signal'}`, early: d => `Week ${d.w}: ${d.x} cases`,
      step: k => `Step ${k}`, k: ['Reference weeks', 'Normal level m', 'Threshold U<sub>t</sub>'], u: ['weeks', 'cases', 'cases'],
      s1: ['the 6 weeks just before', '13 weeks + 6 weeks', '2 years × 9 weeks'], s2: d => `${d.sum} cases / ${d.n} weeks`,
      s3: (d, f) => (d.table ? `from the table, m = ${Math.floor(d.m)}` : `m + 2s ${d.eq} ${f(d.m)} + 2 × ${f(d.s)}`),
      rows: 'Weekly cases', one: 'one row a year', ref: 'reference weeks', now: 'week checked', weeks: n => `${n} weeks`, wk: 'week', cases: 'cases', unit: 'cases',
      pool: (n, w) => `The ${n} reference weeks next to week ${w}`, span: (a, b, s) => (s ? `${a} to ${b}` : `weeks ${a} to ${b}`), one1: (w, s) => (s ? w : `week ${w}`),
      thr: 'threshold ', mean: 'mean m', look: 'from the table', lookS: 'table',
      table: 'When the mean is 20 or less, the threshold comes from this table (m rounded down)',
      hint: 'Move the slider to check another week (red marks are the weeks that signal). Point at or tap a step or a reference week to see more.',
      follow: (r, d, f) => `<b class="r">Week ${r.week} of ${r.year}: ${r.x} cases</b>, ${Math.abs(r.x - d.m) < 0.05 ? 'equal to the mean' : `${f(Math.abs(r.x - d.m))} ${r.x > d.m ? 'above' : 'below'} the mean of ${f(d.m)}`}.`
    },
    vi: {
      title: 'Cách tính ngưỡng của một tuần', version: 'phiên bản', how: 'Xem từng bước', again: 'Xem lại', skip: 'Đến kết quả',
      status: d => `Tuần ${d.w}: ${d.x} ca, ${d.signal ? 'báo động' : 'không báo động'}`, early: d => `Tuần ${d.w}: ${d.x} ca`,
      step: k => `Bước ${k}`, k: ['Tuần tham chiếu', 'Mức bình thường m', 'Ngưỡng U<sub>t</sub>'], u: ['tuần', 'ca', 'ca'],
      s1: ['6 tuần ngay trước', '13 tuần + 6 tuần', '2 năm × 9 tuần'], s2: d => `${d.sum} ca / ${d.n} tuần`,
      s3: (d, f) => (d.table ? `tra bảng với m = ${Math.floor(d.m)}` : `m + 2s ${d.eq} ${f(d.m)} + 2 × ${f(d.s)}`),
      rows: 'Số ca mỗi tuần', one: 'mỗi hàng là một năm', ref: 'tuần tham chiếu', now: 'tuần đang xét', weeks: n => `${n} tuần`, wk: 'tuần', cases: 'ca', unit: 'số ca',
      pool: (n, w) => `${n} tuần tham chiếu xếp cạnh tuần ${w}`, span: (a, b, s) => (s ? `${a} đến ${b}` : `tuần ${a} đến ${b}`), one1: (w, s) => (s ? w : `tuần ${w}`),
      thr: 'ngưỡng ', mean: 'trung bình m', look: 'tra bảng', lookS: 'tra bảng',
      table: 'Khi trung bình không quá 20, ngưỡng được tra từ bảng này (m làm tròn xuống)',
      hint: 'Kéo thanh trượt để xét tuần khác (vạch đỏ là những tuần báo động). Chỉ hoặc chạm vào một bước hay một tuần tham chiếu để xem kỹ hơn.',
      follow: (r, d, f) => `<b class="r">Tuần ${r.week} năm ${r.year}: ${r.x} ca</b>, ${Math.abs(r.x - d.m) < 0.05 ? 'bằng trung bình' : `${r.x > d.m ? 'cao' : 'thấp'} hơn trung bình ${f(d.m)} là ${f(Math.abs(r.x - d.m))} ca`}.`
    }
  };

  /* The words of each step (0 to 6) and of the figure at rest. */
  const SAY = {
    en: (f, v) => ({
      rest: d => `Week ${d.w} of 2004 has ${d.x} cases. ` + (d.table ? `The mean of the reference weeks is ${f(d.m)}, not above 20, so the threshold comes from the table: <b class="t">${f(d.U)} cases</b>.`
        : `The threshold is <span>${f(d.m)} + 2 × ${f(d.s)} ${d.eq} <b class="t">${f(d.U)} cases</b></span>.`) + ` ${d.signal ? 'The cases are above it, so' : 'The cases are not above it, so'} ${VERSIONS[v].name} <b>${d.signal ? 'signals' : 'does not signal'}</b>.`,
      0: d => `Week ${d.w} of 2004 has <b class="c">${d.x} cases</b>. RKI compares this number with the reference weeks.`,
      1: d => [`<b>Step 1.</b> The reference weeks are the <b class="r">6 weeks just before</b>: weeks ${d.w - 6} to ${d.w - 1}.`,
               `<b>Step 1.</b> Take week ${d.w} of last year with 6 weeks on each side (13 weeks), and the 6 weeks just before: <b class="r">19 reference weeks</b>.`,
               `<b>Step 1.</b> Take week ${d.w} of each of the 2 years before, with 4 weeks on each side: <span>2 × 9 =</span> <b class="r">18 reference weeks</b>.`][v],
      2: d => `Put the ${d.n} reference weeks side by side, on the same case axis as week ${d.w}.`,
      3: d => `<b>Step 2.</b> The normal level is the mean of the reference weeks: <span>m = ${d.sum} / ${d.n} = <b class="r">${f(d.m)} cases</b></span>.`,
      4: d => (d.table ? `<b>Step 3.</b> The mean is not above 20, so the threshold comes from the table. Round ${f(d.m)} down to <b class="r">${Math.floor(d.m)}</b>.`
                       : `<b>Step 3.</b> The reference weeks vary around the mean (amber lines). The standard deviation measures this variation: <b class="r">s = ${f(d.s)} cases</b>.`),
      5: d => (d.table ? `In the table, m = ${Math.floor(d.m)} goes with the threshold <span>U<sub>t</sub> = <b class="t">${f(d.U)} cases</b></span>.`
                       : `The mean is above 20, so the threshold lies two standard deviations above it: <span>U<sub>t</sub> = ${f(d.m)} + 2 × ${f(d.s)} ${d.eq} <b class="t">${f(d.U)} cases</b></span>.`),
      f3: d => `<b>Step 3.</b> ` + (d.table ? `The mean is not above 20, so the threshold comes from the table: m = ${Math.floor(d.m)} goes with <span>U<sub>t</sub> = <b class="t">${f(d.U)} cases</b></span>.` : SAY.en(f, v)[5](d)),
      6: d => `Week ${d.w} has ${d.x} cases, ${d.signal ? 'above' : 'not above'} the threshold of ${f(d.U)}, so ${VERSIONS[v].name} <b class="${d.signal ? 't' : 'r'}">${d.signal ? 'signals' : 'does not signal'}</b>.`
    }),
    vi: (f, v) => ({
      rest: d => `Tuần ${d.w} năm 2004 có ${d.x} ca. ` + (d.table ? `Trung bình của các tuần tham chiếu là ${f(d.m)}, không quá 20, nên ngưỡng được tra từ bảng: <b class="t">${f(d.U)} ca</b>.`
        : `Ngưỡng là <span>${f(d.m)} + 2 × ${f(d.s)} ${d.eq} <b class="t">${f(d.U)} ca</b></span>.`) + ` ${d.signal ? 'Số ca lớn hơn ngưỡng nên' : 'Số ca không lớn hơn ngưỡng nên'} ${VERSIONS[v].name} <b>${d.signal ? 'báo động' : 'không báo động'}</b>.`,
      0: d => `Tuần ${d.w} năm 2004 có <b class="c">${d.x} ca</b>. RKI so số ca này với các tuần tham chiếu.`,
      1: d => [`<b>Bước 1.</b> Tuần tham chiếu là <b class="r">6 tuần ngay trước</b>, tức là tuần ${d.w - 6} đến tuần ${d.w - 1}.`,
               `<b>Bước 1.</b> Lấy tuần ${d.w} của năm trước, thêm 6 tuần trước và 6 tuần sau (13 tuần), rồi thêm 6 tuần ngay trước tuần đang xét: <b class="r">19 tuần tham chiếu</b>.`,
               `<b>Bước 1.</b> Lấy tuần ${d.w} của mỗi năm trong 2 năm trước, thêm 4 tuần trước và 4 tuần sau: <span>2 × 9 =</span> <b class="r">18 tuần tham chiếu</b>.`][v],
      2: d => `Xếp ${d.n} tuần tham chiếu cạnh nhau, dùng chung trục số ca với tuần ${d.w}.`,
      3: d => `<b>Bước 2.</b> Mức bình thường là trung bình số ca của các tuần tham chiếu: <span>m = ${d.sum} / ${d.n} = <b class="r">${f(d.m)} ca</b></span>.`,
      4: d => (d.table ? `<b>Bước 3.</b> Trung bình không quá 20 nên ngưỡng được tra từ bảng. Làm tròn ${f(d.m)} xuống <b class="r">${Math.floor(d.m)}</b>.`
                       : `<b>Bước 3.</b> Số ca của các tuần tham chiếu dao động quanh trung bình (vạch màu cam). Độ lệch chuẩn đo mức dao động này: <b class="r">s = ${f(d.s)} ca</b>.`),
      5: d => (d.table ? `Trong bảng, m = ${Math.floor(d.m)} ứng với ngưỡng <span>U<sub>t</sub> = <b class="t">${f(d.U)} ca</b></span>.`
                       : `Trung bình lớn hơn 20 nên ngưỡng cao hơn trung bình hai độ lệch chuẩn: <span>U<sub>t</sub> = ${f(d.m)} + 2 × ${f(d.s)} ${d.eq} <b class="t">${f(d.U)} ca</b></span>.`),
      f3: d => `<b>Bước 3.</b> ` + (d.table ? `Trung bình không quá 20 nên ngưỡng được tra từ bảng: m = ${Math.floor(d.m)} ứng với <span>U<sub>t</sub> = <b class="t">${f(d.U)} ca</b></span>.` : SAY.vi(f, v)[5](d)),
      6: d => `Tuần ${d.w} có ${d.x} ca, ${d.signal ? 'lớn hơn' : 'không lớn hơn'} ngưỡng ${f(d.U)} ca, nên ${VERSIONS[v].name} <b class="${d.signal ? 't' : 'r'}">${d.signal ? 'báo động' : 'không báo động'}</b>.`
    })
  };

  /* ---- the plot -------------------------------------------------------- */
  let count = 0;
  function scene(svg, W, v) {
    const T = TEXT[BAYES.lang()], f = x => BAYES.num(x, 1), small = W < 520, wins = WINDOWS[v], uid = ++count;
    const L = small ? 38 : 46, R = 2, n = d3.sum(wins, q => q.b - q.a + 1), P = BAYES.pen;

    // rows, one a year
    const step = (W - L - R) / 52, bw = step * 0.74, rowH = small ? 36 : 42, gap = small ? 9 : 10, r0 = small ? 46 : 26;
    const rowBase = y => r0 + rowH + YEARS.indexOf(y) * (rowH + gap), rx = w => L + (w - 0.5) * step, axisY = rowBase(2002) + 17;

    // the enlarged weeks: fixed places, counted from the week that is checked
    const xe = W - (small ? 78 : 140), pad = small ? 5 : 11, gg = small ? 7 : 16, gn = small ? 13 : 22;
    const room = xe - L - 2 * pad - gg * (wins.length - 1) - gn, sw = Math.min(small ? 24 : 32, room / (n + 1)), pw = sw * 0.78;
    const gx = [];                                          // left edge of each window
    let x0 = L + pad + (room - sw * (n + 1)) / 2;
    wins.forEach((q, i) => { gx[i] = x0; x0 += (q.b - q.a + 1) * sw + gg; });
    const xt = x0 - gg + gn + sw / 2, values = pw > 14.5;
    const p0 = axisY + 58, H = small ? 172 : 190, p1 = p0 + H, Ht = p1 + 40;

    svg.attr('width', W).attr('height', Ht).attr('viewBox', `0 0 ${W} ${Ht}`);
    const defs = svg.append('defs'), g = svg.append('g');

    /* top part */
    const A = g.append('g').attr('class', 'r-rows'), a = P(A);
    const name = a.text('b-head', 0, 13, T.rows);
    a.text('b-sub', name.node().getComputedTextLength() + 9, 13, T.one);
    (() => {                                                // the key: on its own line on a phone
      const key = g.append('g'), k = P(key), y = small ? 34 : 13;
      let x = 0;
      [[T.ref, 'is-ref'], [T.now, 'is-now']].forEach(([s, c]) => {
        k.path('b-bar ' + c, `M${x},${y - 9.5}h11v11h-11z`);
        x += 16 + k.text('b-sub', x + 16, y, s).node().getComputedTextLength() + 14;
      });
      if (!small) key.attr('transform', `translate(${W - x + 14},0)`);
    })();
    const col = A.append('rect').attr('class', 'b-col').attr('y', rowBase(NOW) - rowH).attr('height', rowBase(2002) - rowBase(NOW) + rowH).attr('width', step + 3);
    // one box for windows that stand under each other
    const boxes = (v === 2 ? [{ a: -4, b: 4, y0: 2003, y1: 2002 }] : wins.map(q => ({ a: q.a, b: q.b, y0: q.year, y1: q.year })))
      .map(q => Object.assign(q, { el: A.append('rect').attr('class', 'r-box r-win').attr('y', rowBase(q.y0) - rowH - 4).attr('height', rowBase(q.y1) - rowBase(q.y0) + rowH + 8).attr('width', (q.b - q.a + 1) * step + 3).attr('rx', 5) }));
    let Dr = 75;
    const rh = x => Math.max(0.8, x / Dr * rowH);
    const rows = YEARS.map(y => {
      const b = rowBase(y);
      a.line('b-base', L, W - R, b + 0.5, b + 0.5);
      a.text('r-year', L - (small ? 6 : 10), b - rowH / 2 + 7, y);
      return d3.range(1, 53).map(w => ({ y, w, x: cases(index(y, w)), el: a.path('b-bar') }));
    });
    const drawRows = () => rows.forEach(r => r.forEach(k => { const b = rowBase(k.y); k.el.attr('d', bar(rx(k.w) - bw / 2, b - rh(k.x), bw, b, small ? 1.5 : 2)); }));
    const tags = wins.map(q => { const el = a.text('b-label is-ref is-halo r-win', 0, rowBase(q.year) - rowH + 9, T.weeks(q.b - q.a + 1)); return { q, el, w: el.node().getComputedTextLength() }; });
    const nowX = a.text('b-count is-start', 0, 0);
    a.text('b-tick is-unit', 0, axisY, T.wk);
    const ticks = [1, 10, 20, 30, 40, 52].map(w => ({ w, el: a.text('b-tick', rx(w), axisY, w) }));
    const far = { a: d3.min(boxes, q => q.a), b: d3.max(boxes, q => q.b) };
    const ends = [far.a, far.b].map(() => a.text('b-tick is-ref r-win', 0, axisY)), nowTick = a.text('b-tick is-now', 0, axisY);

    /* bottom part */
    const B = g.append('g'), b = P(B);
    const head = b.text('b-head r-st r-s2', 0, p0 - 30);
    b.text('b-sub r-st r-s2', 0, p0 - 10, T.unit);
    const grid = d3.range(0, 141, 20).map(q => ({ q, el: b.line(q ? 'b-grid' : 'b-base', L, xe, 0, 0), t: b.text('b-tick is-y', L - 7, 0, q) }));
    const band = [1, 2].map(k => B.append('rect').attr('class', `r-margin is-${k} r-st r-s5`).attr('x', L).attr('width', xe - L)), half = b.line('r-half r-st r-s5', L, xe, 0, 0);
    const lens = wins.map((q, i) => {                       // a belt with the whole year behind each window
      const wd = (q.b - q.a + 1) * sw, id = `rki-lens-${uid}-${i}`, xm = gx[i] + wd / 2;
      defs.append('clipPath').attr('id', id).append('rect').attr('x', gx[i]).attr('width', wd).attr('y', p0 - 22).attr('height', H + 24);
      const belt = B.append('g').attr('class', 'r-st r-s2').attr('clip-path', `url(#${id})`).append('g'), k = P(belt);
      const weeks = d3.range(1, 53).map(w => ({ w, x: cases(index(q.year, w)), el: k.path('b-bar is-ref').attr('transform', `translate(${w * sw - pw / 2},0)`), t: values ? k.text('r-val', w * sw, 0) : null }));
      weeks.forEach(o => o.t && o.t.text(o.x));
      b.text('r-year is-mid r-st r-s2', xm, p1 + 17, q.year);
      return { i, q, belt, weeks, t: b.text('b-tick is-ref r-st r-s2', xm, p1 + 34) };
    });
    if (small) b.text('b-tick is-unit r-st r-s2', 0, p1 + 34, T.wk);
    const devG = B.append('g').attr('class', 'r-devs'), devs = d3.range(n).map(() => P(devG).line('r-dev', 0, 0, 0, 0));
    const mean = ['r-mean is-under', 'r-mean'].map((c, i) => b.line(c + ' r-st r-s3', L, i ? W : xe, 0, 0));
    const nowBar = b.path('b-bar is-now'), over = b.path('b-bar is-alarm r-st r-s6'), nowW = b.text('b-tick is-now', xt, p1 + 34);
    b.text('r-year is-mid is-now', xt, p1 + 17, NOW);
    const limit = ['b-limit is-under', 'b-limit'].map((c, i) => b.line(c + ' r-st r-s5', L, i ? W : xe, 0, 0));
    const nowN = b.text('b-count', xt, 0);
    // brackets and names at the end of the lines
    const xk = xe + 4, lx = xe + 14;
    const tie = b.path('r-tie r-st r-s5'), names = {
      thr: b.text('b-label is-thr r-st r-s5', lx, 0), mean: b.text('b-label is-ref r-st r-s3', lx, 0),
      s: [1, 2].map(() => b.text('b-label is-ref is-soft r-st r-s5', lx, 0))
    };
    const ring = P(g.append('g').attr('class', 'r-ring')), ringA = ring.path(''), ringB = ring.path('');

    let D = 0, cur = null, hot = null;
    const y = x => p1 - x / D * H;
    const xref = r => gx[r.g] + (r.k + 0.5) * sw;

    function draw(pos) {
      const i = Math.floor(pos), m = ease(pos - i), p = at(v, i), q = at(v, Math.min(MAX, i + 1));
      const d0 = D, r1 = mix(p.row, q.row, m);
      D = mix(p.top, q.top, m);
      if (r1 !== Dr || !d0) { Dr = r1; drawRows(); }
      col.attr('x', rx(pos) - step / 2 - 1.5);
      boxes.forEach(k => k.el.attr('x', rx(pos + k.a) - step / 2 - 1.5));
      tags.forEach(k => {                                   // right of the box, or left of it when the week checked or the edge is there
        const last = k.q.b < 0, right = rx(pos + (last ? 0 : k.q.b)) + step / 2 + 6, left = rx(pos + k.q.a) - step / 2 - 6;
        const back = last ? left - k.w > -6 : right + k.w > W + 2;
        k.el.attr('x', back ? left : right).classed('is-end', back);
      });
      if (D !== d0) {
        const st = D > 115 ? 40 : 20;
        grid.forEach(k => { const on = k.q <= D && k.q % st === 0; k.el.attr('y1', y(k.q)).attr('y2', y(k.q)).classed('is-off', !on); k.t.attr('y', y(k.q) + 4).classed('is-off', !on); });
        lens.forEach(k => k.weeks.forEach(o => {
          o.el.attr('d', bar(0, y(o.x), pw, p1, small ? 2 : 3));
          if (o.t) { const inside = p1 - y(o.x) > 17; o.t.attr('y', inside ? p1 - 6 : y(o.x) - 5).classed('is-out', !inside); }
        }));
      }
      lens.forEach(k => k.belt.attr('transform', `translate(${gx[k.i] + sw / 2 - (pos + k.q.a) * sw},0)`));
      const M = mix(p.m, q.m, m), U = mix(p.U, q.U, m), X = mix(p.x, q.x, m), mid = (M + U) / 2;
      mean.forEach(k => k.attr('y1', y(M)).attr('y2', y(M)));
      limit.forEach(k => k.attr('y1', y(U)).attr('y2', y(U)));
      band[0].attr('y', y(mid)).attr('height', y(M) - y(mid)); band[1].attr('y', y(U)).attr('height', y(mid) - y(U));
      half.attr('y1', y(mid)).attr('y2', y(mid));
      nowBar.attr('d', bar(xt - pw / 2, y(X), pw, p1, 3));
      over.attr('d', X > U ? bar(xt - pw / 2, y(X), pw, y(U), 3) : null);
      nowN.attr('y', y(X) - 7);
      // the names stand over the threshold and under the mean, what lies between them in the middle
      const room = y(M) - y(U), two = !cur || !cur.table, each = two && room > 40;
      names.thr.attr('y', y(U) - 6); names.mean.attr('y', y(M) + 15.5);
      names.s.forEach((k, j) => k.attr('y', y(each ? (j ? (mid + U) / 2 : (M + mid) / 2) : mid) + 4.5).classed('is-off', room < 18 || (j === 1 && !each)));
      if (cur) names.s[0].text(cur.table ? (small ? T.lookS : T.look) : (each ? 's = ' : '2 × ') + f(cur.s));
      const nick = (u, o) => `M${xk + 4},${y(u) - 1}H${xk}V${y(o) + 1}H${xk + 4}`;
      tie.attr('d', two ? nick(M, mid) + nick(mid, U) : nick(M, U));
      if (hot) follow(hot);
    }

    // what changes when another week is chosen
    function week(w) {
      const d = at(v, w), ref = (year, k) => wins.some(q => q.year === year && k >= w + q.a && k <= w + q.b);
      cur = d;
      rows.forEach(r => r.forEach(k => {
        const c = 'b-bar' + (k.y !== NOW ? '' : k.w === w ? ' is-now' : k.w > w ? ' is-off' : '') + (ref(k.y, k.w) ? ' is-ref' : '');
        if (c !== k.c) k.el.attr('class', k.c = c);          // most weeks stay as they are
      }));
      nowX.text(`${d.x} ${T.cases}`).attr('y', rowBase(NOW) - 4);
      const flip = rx(w) + step / 2 + 5 + nowX.node().getComputedTextLength() > W + 2;
      nowX.attr('x', rx(w) + (flip ? -1 : 1) * (step / 2 + 5)).classed('is-start', !flip).classed('is-end', flip);
      const near = [w, w + far.a, w + far.b];
      ticks.forEach(k => k.el.classed('is-off', near.some(q => Math.abs(q - k.w) * step < 22)));
      nowTick.attr('x', rx(w)).text(w);
      ends.forEach((k, i) => { const q = near[i + 1]; k.attr('x', rx(q)).text(q).classed('is-off', Math.abs(q - w) * step < 19); });
      lens.forEach(k => k.t.text(T.span(w + k.q.a, w + k.q.b, small)));
      head.text(T.pool(d.n, w)); nowW.text(T.one1(w, small)); nowN.text(d.x).classed('is-alarm', d.signal);
      CUSUM.subLabel(names.thr, (small ? '' : T.thr) + 'U', 't', ` = ${f(d.U)}`); names.mean.text(`${small ? 'm' : T.mean} = ${f(d.m)}`);
      names.s[1].text(d.table ? '' : `s = ${f(d.s)}`);
      half.classed('is-off', d.table); band[1].classed('is-same', d.table);
      if (hot) follow(null);
    }

    // which parts are shown: 6 is everything
    function stage(k) {
      g.selectAll('.r-st').each(function () { this.classList.toggle('is-wait', +this.getAttribute('class').match(/r-s(\d)/)[1] > k); });
      g.selectAll('.r-win').classed('is-wait', k < 1);
      A.classed('is-plain', k < 1); B.classed('is-early', k < LAST);
    }
    // step 1: copies of the reference weeks move down to their places
    function fly(done) {
      const layer = B.append('g'), refs = cur.refs;
      let left = refs.length;
      refs.forEach((r, i) => {
        const b0 = rowBase(r.year);
        layer.append('rect').attr('class', 'b-bar is-ref').attr('rx', 2).attr('x', rx(r.week) - bw / 2).attr('width', bw).attr('y', b0 - rh(r.x)).attr('height', rh(r.x))
          .transition().delay(VIZ.dur(i * 45)).duration(VIZ.dur(850)).ease(d3.easeCubicInOut).attr('x', xref(r) - pw / 2).attr('width', pw).attr('y', y(r.x)).attr('height', p1 - y(r.x))
          .on('end', () => { if (--left === 0) { layer.remove(); done(); } });
      });
      return layer;
    }
    // step 3: how far each reference week is from the mean
    function deviations(on) {
      devG.classed('is-on', on);
      if (!on) return;
      devs.forEach((k, i) => { const r = cur.refs[i]; k.attr('x1', xref(r)).attr('x2', xref(r)).attr('y1', y(cur.m)).attr('y2', y(r.x)); });
    }
    // follow one reference week through the figure
    function follow(r) {
      hot = r;
      [ringA, ringB].forEach(k => k.style('opacity', r ? 1 : 0));
      if (!r) return;
      const b0 = rowBase(r.year), x1 = xref(r);
      ringA.attr('d', `M${rx(r.week) - step / 2 - 0.5},${b0 + 1.5}V${b0 - rh(r.x) - 2.5}h${step + 1}V${b0 + 1.5}Z`);
      ringB.attr('d', `M${x1 - pw / 2 - 2.5},${p1 + 2}V${y(r.x) - 2.5}h${pw + 5}V${p1 + 2}Z`);
    }
    function find(px, py) {
      if (py < axisY + 8) { const w = Math.round((px - L) / step + 0.5); return cur.refs.find(r => r.week === w && Math.abs(rowBase(r.year) - rowH / 2 - py) < (rowH + gap) / 2) || null; }
      return py < p0 - 20 ? null : cur.refs.find(r => Math.abs(xref(r) - px) <= sw / 2) || null;
    }
    return { W, draw, week, stage, fly, deviations, follow, find, weekAt: px => clamp((px - L) / step + 0.5, MIN, MAX), rowsEnd: axisY + 10, focus: k => g.attr('class', k ? 'is-focus f' + k : null) };
  }

  /* ---- the card --------------------------------------------------------- */
  const ICON = {
    go: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.6v10.8a.7.7 0 0 0 1.07.6l8.3-5.4a.7.7 0 0 0 0-1.2L5.07 2A.7.7 0 0 0 4 2.6z"/></svg>',
    skip: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 2.8 9.8 8l-7.3 5.2zM11 2.8h2.5v10.4H11z"/></svg>'
  };
  const S = { v: 2, w: START, seen: false };                // kept when the language changes

  BAYES.figure(MOUNT, el => {
    const T = TEXT[BAYES.lang()], f = x => BAYES.num(x, 1);
    el.classList.add('rki-fig');
    const card = VIZ.card(el, { title: T.title, status: ' ' }), body = card.body;
    let plot = null, width = 0, playing = 0, timer = 0, layer = null, pinned = 0;
    const cur = () => at(S.v, S.w), verdict = () => card.setStatus(T.status(cur()), cur().signal ? 'alarm' : 'ok'), tell = k => say.html(SAY[BAYES.lang()](f, S.v)[k](cur()));

    const top = body.append('div').attr('class', 'r-top');
    const seg = top.append('div').attr('class', 'r-seg').attr('role', 'group').attr('aria-label', T.version);
    const tabs = VERSIONS.map((q, i) => seg.append('button').attr('type', 'button').text(q.name).on('click', () => { finish(); S.v = i; build(); }));
    const how = top.append('button').attr('type', 'button').attr('class', 'r-how').on('click', () => (playing ? finish() : play()));
    const setStrip = BAYES.strip(body), say = body.append('p').attr('class', 'r-say').attr('aria-live', 'polite');
    const chart = body.append('div').attr('class', 'bayes-chart r-chart'), svg = chart.append('svg').attr('role', 'img');

    const line = BAYES.timeline(body, {
      min: MIN, max: MAX, at: S.w, say: w => T.status(at(S.v, w)),
      draw: pos => plot && plot.draw(pos),
      week(w) {
        S.w = w;
        const d = cur();
        if (plot) plot.week(w);
        setStrip([
          { k: `<em>${T.step(1)}</em>${T.k[0]}`, v: String(d.n), u: T.u[0], s: T.s1[S.v], c: 'is-ref' },
          { k: `<em>${T.step(2)}</em>${T.k[1]}`, v: f(d.m), u: T.u[1], s: T.s2(d), c: 'is-ref' },
          { k: `<em>${T.step(3)}</em>${T.k[2]}`, v: f(d.U), u: T.u[2], s: T.s3(d, f), c: 'is-thr' }
        ]);
        verdict();
        svg.attr('aria-label', T.status(d));
        table.classed('is-used', d.table);
        tds.forEach((c, i) => c.classed('is-on', d.table && i === Math.floor(d.m)));
        tell('rest');
      }
    });
    const bar3 = body.select('.bayes-time');
    ['pointerdown', 'keydown'].forEach(e => bar3.node().addEventListener(e, () => finish(), true));
    body.append('p').attr('class', 'bayes-hint').text(T.hint);

    // the table for small counts
    const table = body.append('div').attr('class', 'r-table');
    table.append('p').text(T.table);
    const list = table.append('div').attr('class', 'r-cells');
    const tds = LIMIT.map((u, i) => { const c = list.append('span'); c.append('b').text(i); c.append('i').text(f(u)); return c; });
    // the names of its two lines again where the table breaks: after 11 numbers on a tablet, after 7 on a phone
    const names = (node, cls) => { const c = list.insert('span', node).attr('class', 'is-name ' + cls); c.append('b').text('m'); c.append('i').html('U<sub>t</sub>'); };
    [[0, ''], [7, 'at-7'], [11, 'at-11'], [14, 'at-7']].forEach(([i, cls]) => names(() => tds[i].node(), cls));
    list.append('span').attr('class', 'is-name at-11').html('<b>&nbsp;</b><i>&nbsp;</i>');

    const cells = body.selectAll('.bayes-strip');           // filled by the first call of week()

    /* "Show each step" */
    const label = () => how.html(playing ? `${ICON.skip}<span>${T.skip}</span>` : `${ICON.go}<span>${S.seen ? T.again : T.how}</span>`);
    const tiles = () => cells.selectAll('.cell');
    function show(k) {                                      // steps 0 to 6 belong to tiles 1, 1, 1, 2, 3, 3, none
      const tile = [-1, 0, 0, 1, 2, 2, -1][k], got = [-1, 0, 0, 1, 1, 2, 2][k];
      plot.stage(k);
      tiles().classed('is-wait', (d, i) => i > got).classed('is-live', (d, i) => i === tile);
      table.classed('is-used', cur().table && k > 3).classed('is-half', k === 4);
      if (k < LAST) card.setStatus(T.early(cur()), 'idle'); else verdict();
    }
    function clear() { plot.stage(LAST); plot.deviations(false); plot.focus(0); tiles().classed('is-wait', false).classed('is-live', false); table.classed('is-used', cur().table).classed('is-half', false); pinned = 0; }
    function finish() {
      clearTimeout(timer);
      if (!playing) return;
      playing = 0;
      if (layer) { layer.selectAll('*').interrupt(); layer.remove(); layer = null; }
      clear(); label(); verdict(); tell('rest');
    }
    let runs = 0;
    function play() {
      line.stop(); clear(); plot.follow(null);
      chart.node().scrollIntoView({ block: 'nearest', behavior: VIZ.dur(1) ? 'smooth' : 'auto' });
      const id = playing = ++runs, d = cur();
      S.seen = true; label();
      const next = (ms, fn) => { timer = setTimeout(() => { if (playing === id) fn(); }, ms); };
      const act = [
        [2800, () => {}], [4800, () => {}],
        [2400, () => {}, true],
        [4200, () => {}],
        [5400, () => { if (!d.table) plot.deviations(true); }],
        [5000, () => {}],
        [4200, () => plot.deviations(false)]
      ];
      (function run(k) {
        if (k > LAST) { finish(); return; }
        tell(k);
        const go = () => { show(k); act[k][1](); next(act[k][0], () => run(k + 1)); };
        if (act[k][2]) layer = plot.fly(() => { layer = null; if (playing === id) go(); }); else go();
      })(0);
    }
    label();

    // a step that is pointed at, tapped or reached with the keyboard brings its part of the plot forward
    function focus(k) {
      if (playing || !plot) return;
      plot.focus(k); plot.deviations(k === 3 && !cur().table);
      tiles().classed('is-live', (d, i) => i === k - 1).attr('aria-pressed', (d, i) => pinned === i + 1);
      tell(k ? [1, 3, 'f3'][k - 1] : 'rest');
    }
    function wire() {
      tiles().attr('tabindex', 0).attr('role', 'button').each(function (d, i) {
        const c = d3.select(this), mine = i + 1, flip = () => { pinned = pinned === mine ? 0 : mine; focus(pinned); };
        c.on('pointerenter', ev => { if (ev.pointerType === 'mouse') focus(mine); })
          .on('pointerleave', ev => { if (ev.pointerType === 'mouse') focus(pinned); })
          .on('click', flip).on('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); flip(); } })
          .on('focus', function () { if (this.matches(':focus-visible')) focus(mine); }).on('blur', () => { if (pinned === mine) return; focus(pinned); });
      });
    }

    // drag sideways on the rows to choose the week; point at a reference week to follow it
    let grab = null, seenR = null;
    const xy = ev => { const r = svg.node().getBoundingClientRect(), k = plot.W / r.width; return [(ev.clientX - r.left) * k, (ev.clientY - r.top) * k]; };   // a very narrow screen shows the plot smaller
    const tip = r => {
      if (r === seenR || playing) return;
      seenR = r; plot.follow(r);
      if (r) say.html(T.follow(r, cur(), f)); else if (pinned) focus(pinned); else tell('rest');
    };
    svg.on('pointerdown', ev => {
      if (ev.button) return;
      const [x, y] = xy(ev);
      if (y <= plot.rowsEnd) grab = { id: ev.pointerId, x: ev.clientX, moved: false };
      else if (ev.pointerType !== 'mouse') tip(plot.find(x, y));
    }).on('pointermove', ev => {
      const [x, y] = xy(ev);
      if (grab && ev.pointerId === grab.id) {
        if (!grab.moved) {
          if (Math.abs(ev.clientX - grab.x) < 5) return;
          grab.moved = true; finish(); tip(null); svg.node().setPointerCapture(ev.pointerId);
        }
        line.put(plot.weekAt(x));
        return;
      }
      if (ev.pointerType === 'mouse') { tip(plot.find(x, y)); svg.classed('is-rows', y <= plot.rowsEnd); }
    }).on('pointerup pointercancel', ev => {
      if (!grab || ev.pointerId !== grab.id) return;
      const q = grab, [x, y] = xy(ev);
      grab = null;
      if (ev.type === 'pointercancel' && !q.moved) return;                      // the page took over to scroll
      const r = !q.moved && ev.pointerType !== 'mouse' ? plot.find(x, y) : null;
      if (r) { tip(r); return; }
      finish(); tip(null); line.to(Math.round(plot.weekAt(x)));
    }).on('pointerleave', ev => { if (ev.pointerType === 'mouse' && !grab) tip(null); });

    // room for the longest words of all versions, so the plot stays in place
    const fit = () => CUSUM.fitBox(say, [0, 1, 2].flatMap(v => { const q = SAY[BAYES.lang()](f, v); return [25, 33, 36].flatMap(w => Object.keys(q).map(k => q[k](at(v, w)))); }));
    function build() {
      if (!width) return;
      svg.selectAll('*').remove();
      plot = scene(svg, Math.max(290, width), S.v);
      seenR = null; pinned = 0;
      tabs.forEach((b, i) => b.attr('aria-pressed', i === S.v));
      const track = body.select('.bt-track');               // a red mark at each week that signals
      track.selectAll('.bt-mark').remove();
      d3.range(MIN, MAX + 1).filter(w => at(S.v, w).signal).forEach(w => track.insert('span', 'input').attr('class', 'bt-mark').style('--f', (w - MIN) / (MAX - MIN)));
      line.again(); wire(); clear();
    }
    CUSUM.onWidth(chart.node(), w => { if (!w) return; finish(); width = w; el.classList.toggle('is-mid', w < 590); fit(); build(); });
    if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver(e => { if (!e[e.length - 1].isIntersecting) finish(); }).observe(chart.node());
    return () => { finish(); line.stop(); };
  });
})();
