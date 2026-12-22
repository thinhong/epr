/* ============================================================
   Bayes figure 2: BODA on real data (#viz-bayes-boda).
   Weekly reported campylobacteriosis cases in Germany, 2007 to 2011
   (campyDE in the surveillance package), with the thresholds of
       boda(control = list(trend = TRUE, season = TRUE,
                           prior = "rw1", alpha = 0.025))
   Both series are the results stored with the package's vignette
   "monitoringCounts" (Salmon et al. 2016); nothing is fitted here.
   A week signals when its count is above the threshold: 8 of 261.
   One row a year on a shared calendar axis, so that the same season
   stands in the same column in every year.
   ============================================================ */

(function () {
  const Y = [
    657, 1223, 1180, 978, 1022, 901, 924, 835, 929, 1026, 1015, 1026, 939, 877, 770, 1126, 1227, 974, 1304, 1201,
    1339, 1351, 1473, 1808, 2023, 1879, 1882, 1933, 1945, 1834, 1590, 1432, 1712, 1717, 1688, 1623, 1501, 1431, 1362,
    1155, 1356, 1372, 1274, 1156, 1247, 1320, 1133, 1078, 1035, 978, 941, 442, 479, 1037, 1062, 828, 827, 757, 832,
    837, 814, 792, 747, 643, 542, 798, 994, 963, 967, 936, 1071, 1013, 1329, 1528, 1649, 1801, 1652, 1468, 1680,
    1891, 1810, 1743, 1595, 1808, 1874, 1759, 1843, 1807, 1923, 1545, 1469, 1251, 1324, 1444, 1354, 1169, 1330, 1248,
    1302, 1157, 1213, 1088, 1092, 665, 454, 1005, 1426, 908, 713, 703, 765, 745, 710, 775, 816, 758, 924, 887, 825,
    680, 1041, 1021, 1098, 1165, 952, 1239, 1165, 1276, 1537, 1934, 1719, 1949, 1787, 1645, 1764, 1675, 1884, 1914,
    1850, 1825, 1644, 1548, 1370, 1391, 1323, 1154, 1106, 1168, 1186, 1090, 1019, 1112, 1048, 1021, 1004, 651, 459,
    1074, 1388, 897, 751, 687, 663, 652, 681, 794, 783, 856, 889, 752, 553, 909, 869, 863, 943, 863, 1041, 1036,
    1624, 1696, 1887, 1837, 1875, 2033, 2021, 2069, 2114, 1943, 1960, 2045, 1865, 1781, 1589, 1464, 1517, 1460, 1382,
    1450, 1266, 1359, 1265, 1354, 1395, 1212, 1104, 1029, 955, 690, 556, 878, 1249, 924, 745, 763, 860, 832, 754,
    812, 746, 743, 760, 746, 806, 895, 775, 625, 1010, 980, 1181, 1565, 2244, 2435, 2186, 2130, 2324, 2447, 2389,
    2288, 2079, 1908, 2120, 2082, 2098, 2160, 1975, 1821, 1700, 1385, 1196, 1482, 1550, 1435, 1188, 1336, 1217, 1052,
    998, 986, 872, 882, 514];
  const U = [
    1236, 1599, 1255, 1142, 1164, 1170, 1153, 1070, 1079, 1076, 1130, 1131, 1157, 1288, 1235, 1178, 1451, 1428, 1571,
    1614, 1665, 1894, 2048, 2159, 2426, 2519, 2585, 2508, 2526, 2460, 2468, 2260, 2163, 2209, 2102, 2027, 2011, 1799,
    1562, 1492, 1638, 1566, 1601, 1442, 1571, 1527, 1497, 1410, 1283, 1305, 988, 685, 997, 1303, 1080, 987, 1048,
    988, 983, 933, 1021, 1025, 989, 950, 856, 832, 890, 1154, 1345, 1181, 1420, 1372, 1440, 1683, 1983, 2271, 2505,
    2335, 2221, 2200, 2308, 2249, 2225, 2081, 2311, 2375, 2226, 2168, 2153, 2088, 1801, 1633, 1809, 1676, 1669, 1520,
    1624, 1630, 1486, 1482, 1371, 1418, 1148, 743, 1148, 1588, 1252, 1129, 1182, 1010, 993, 925, 941, 929, 919, 915,
    839, 1111, 1182, 1234, 1213, 1137, 1433, 1386, 1613, 1639, 1766, 1904, 1902, 1849, 2171, 2324, 2362, 2307, 2155,
    2219, 2350, 2333, 2350, 2260, 2291, 1963, 1818, 1557, 1802, 1783, 1607, 1360, 1528, 1502, 1406, 1274, 1269, 1226,
    1127, 719, 884, 1461, 1498, 1123, 1073, 997, 1005, 905, 856, 877, 904, 858, 951, 1103, 1099, 959, 1218, 1120,
    1271, 1288, 1243, 1510, 1523, 1851, 2135, 2370, 2317, 2583, 2499, 2419, 2493, 2533, 2759, 2661, 2584, 2458, 2308,
    2004, 1756, 1664, 1821, 1777, 1710, 1586, 1729, 1640, 1565, 1594, 1508, 1392, 1290, 803, 777, 1555, 1616, 1083,
    1020, 968, 984, 975, 992, 1043, 1000, 958, 980, 982, 899, 1124, 1243, 1137, 1164, 1153, 1282, 1466, 1942, 2467,
    3085, 3059, 2904, 3174, 3064, 2978, 2985, 2779, 2802, 2814, 2638, 2581, 2499, 2272, 2159, 2022, 1936, 1796, 1646,
    1767, 1801, 1704, 1650, 1509, 1365, 1246, 1168, 775, 789];
  const N = Y.length, DAY = 864e5, WEEK = 7 * DAY, START = Date.UTC(2007, 0, 1);      // Mondays
  const YEARS = [2007, 2008, 2009, 2010, 2011], MONTH = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365], SPAN = 371;
  const alarm = i => Y[i] > U[i];
  const weeks = Y.map((v, i) => {
    const d = new Date(START + i * WEEK), y = d.getUTCFullYear();
    return { i, d, k: y - YEARS[0], day: (d - Date.UTC(y, 0, 1)) / DAY };                  // k: row, day: days since 1 January
  });
  const rows = YEARS.map((y, k) => weeks.filter(w => w.k === k));
  const total = weeks.filter(w => alarm(w.i)).length;
  const BIG = weeks.map(w => w.i).filter(alarm).reduce((a, b) => (Y[b] - U[b] > Y[a] - U[a] ? b : a));      // the clearest signal: 30 May 2011
  const COLI = weeks.findIndex(w => alarm(w.i) && w.k === 4);                             // 23 May 2011

  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const TEXT = {
    en: {
      title: 'BODA: a seasonal threshold', status: `${total} signals in ${N} weeks`, cases: 'Weekly cases', summer: 'summer', unit: '', month: m => MON[m],
      thr: 'threshold', hot: 'week that signals', n: n => `${n} signal${n > 1 ? 's' : ''}`, coli: ['E. coli', ' O104:H4', ' outbreak'],
      week: d => `Week of ${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
      k: ['Threshold of this week', 'Above or below'], u: 'cases', got: 'cases reported', alpha: '\u03b1 = 0.025', signal: 'signal', quiet: 'no signal',
      hint: 'Point at a week, or tap or drag, to see its numbers.', aria: 'Week'
    },
    vi: {
      title: 'BODA: ngưỡng thay đổi theo mùa', status: `${total} tuần báo động trong ${N} tuần`, cases: 'Số ca mỗi tuần', summer: 'mùa hè', unit: 'tháng', month: m => m + 1,
      thr: 'ngưỡng', hot: 'tuần báo động', n: (n, small) => (small ? `${n} báo động` : `${n} tuần báo động`), before: 'dịch ', coli: ['E. coli', ' O104:H4'],
      week: d => `Tuần từ ${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`,
      k: ['Ngưỡng của tuần này', 'So với ngưỡng'], u: 'ca', got: 'số ca được báo cáo', alpha: '\u03b1 = 0,025', signal: 'báo động', quiet: 'không báo động',
      hint: 'Di chuột, chạm hoặc vuốt ngang để xem số liệu của từng tuần.', aria: 'Tuần'
    }
  };

  /* o: { H: height of a row, gap: space between rows }, for print */
  function scene(svg, W, o = {}) {
    const T = TEXT[BAYES.lang()], f = BAYES.num, small = W < 520;
    const L = 42, px = (W - L - 1) / SPAN, slot = 7 * px, bw = slot * (small ? 0.76 : 0.72);
    const H = o.H || (small ? 50 : 54), gap = o.gap || 16, A0 = small ? 56 : 50, end = A0 + 5 * H + 4 * gap, Ht = end + 24;
    const x = w => L + (w.day + 3.5) * px, y = (k, v) => A0 + k * (H + gap) + H - v / 3300 * H;
    svg.attr('width', W).attr('height', Ht).attr('viewBox', `0 0 ${W} ${Ht}`);
    const g = svg.append('g'), p = BAYES.pen(g);

    // summer, one light column through all years
    const sa = L + MONTH[5] * px, sb = L + MONTH[8] * px;
    g.append('rect').attr('class', 'b-season').attr('x', sa).attr('width', sb - sa).attr('y', A0 - 12).attr('height', end - A0 + 12).attr('rx', 5);
    p.text('b-sub is-mid', (sa + sb) / 2, A0 - 18, T.summer);
    const col = g.append('rect').attr('class', 'b-col').attr('y', A0 - 12).attr('height', end - A0 + 12).attr('width', Math.max(slot, 6)).attr('rx', 3).attr('x', -99);

    // heading and key
    p.text('b-head', 0, 15, T.cases);
    const ky = 15, key = [T.thr, T.hot].map(s => p.text('b-sub is-key', 0, ky, s)), kw = key.map(t => t.node().getComputedTextLength());
    let kx = W - kw[0] - kw[1] - 24 - (small ? 13 : 18) - 14;
    p.line('b-adj is-thin', kx, kx + 18, ky - 4.5, ky - 4.5);
    key[0].attr('x', kx + 24);
    kx += 24 + kw[0] + (small ? 13 : 18);
    g.append('rect').attr('class', 'b-key is-hot').attr('x', kx).attr('y', ky - 9).attr('width', 7).attr('height', 10).attr('rx', 1.5);
    g.append('circle').attr('class', 'b-past').attr('cx', kx + 3.5).attr('cy', ky - 13).attr('r', 2.4);
    key[1].attr('x', kx + 14);

    rows.forEach((list, k) => {
      [0, 1000, 2000, 3000].forEach(v => {
        p.line(v ? 'b-grid' : 'b-base', L, W, y(k, v), y(k, v));
        if (v % 2000 === 0) p.text('b-tick is-y', L - 6, y(k, v) + 4, f(v));
      });
      // two shapes a row, not 52, so that the page stays light
      const shape = keep => list.filter(w => alarm(w.i) === keep).map(w => BAYES.bar(+(x(w) - bw / 2).toFixed(2), +y(k, Y[w.i]).toFixed(2), +bw.toFixed(2), y(k, 0), 1.6)).join('');
      p.path('b-bar is-week', shape(false));
      p.path('b-bar is-week is-alarm', shape(true));
      const d = list.map((w, j) => `${j ? 'L' : 'M'}${(x(w) - slot / 2).toFixed(2)},${y(k, U[w.i]).toFixed(2)}H${(x(w) + slot / 2).toFixed(2)}`).join('');
      p.path('b-adj is-thin is-under', d);
      p.path('b-adj is-thin', d);
      const hot = list.filter(w => alarm(w.i));
      hot.forEach(w => g.append('circle').attr('class', 'b-past').attr('cx', x(w)).attr('cy', y(k, Math.max(Y[w.i], U[w.i])) - 6.5).attr('r', small ? 2.6 : 3));
      p.text('b-head is-halo', L + 4, y(k, 3000) + 5, YEARS[k]);
      if (hot.length) p.text('b-label is-thr is-end is-halo', W, y(k, 3000) + 5, T.n(hot.length, small));
    });
    // the outbreak that the text talks about, beside its two signals
    const note = p.text('b-label is-event is-end', x(weeks[COLI]) - slot * 0.8, y(4, small ? 1850 : 1750), small ? '' : T.before);
    T.coli.slice(0, small ? 2 : 3).forEach((s, j) => note.append('tspan').attr('font-style', j ? null : 'italic').text(s));

    if (T.unit) p.text('b-tick is-unit', 0, end + 18, T.unit);
    d3.range(12).forEach(m => { if (!small || T.unit || m % 2 === 0) p.text('b-tick', L + (MONTH[m] + MONTH[m + 1]) / 2 * px, end + 18, T.month(m)); });

    const ring = p.path('b-ring');
    return {
      show(i) {
        const w = weeks[i], a = x(w) - bw / 2 - 1, v = y(w.k, Y[i]) - 1;
        col.attr('x', x(w) - Math.max(slot, 6) / 2);
        ring.attr('d', `M${a},${y(w.k, 0)}V${v + 2}q0,-2 2,-2h${bw - 2}q2,0 2,2V${y(w.k, 0)}Z`);
      },
      // the week under the pointer; a finger that lands near a signal gets the signal
      at(mx, my, touch) {
        const k = BAYES.clamp(Math.floor((my - A0 + gap / 2) / (H + gap)), 0, 4), list = rows[k];
        const near = c => c.reduce((a, b) => (Math.abs(x(b) - mx) < Math.abs(x(a) - mx) ? b : a));
        const hot = touch ? list.filter(w => alarm(w.i) && Math.abs(x(w) - mx) < 9) : [];
        return near(hot.length ? hot : list).i;
      }
    };
  }

  BAYES.figure('#viz-bayes-boda', el => {
    const T = TEXT[BAYES.lang()], f = BAYES.num;
    const card = VIZ.card(el, { title: T.title, status: T.status });
    card.setStatus(T.status, 'alarm');
    const strip = BAYES.strip(card.body);
    const chart = card.body.append('div').attr('class', 'bayes-chart is-pick');
    const svg = chart.append('svg').attr('role', 'slider').attr('tabindex', 0).attr('aria-label', T.aria).attr('aria-valuemin', 1).attr('aria-valuemax', N);
    card.body.append('p').attr('class', 'bayes-hint').text(T.hint);
    let plot = null, now = BIG;
    function show(i) {
      const d = Y[i] - U[i], hot = alarm(i), name = T.week(weeks[i].d);
      now = i;
      plot.show(i);
      strip([
        { k: name, v: f(Y[i]), u: T.u, s: T.got },
        { k: T.k[0], v: f(U[i]), u: T.u, s: T.alpha, c: 'is-thr' },
        { k: T.k[1], v: (d > 0 ? '+' : '') + f(d), u: T.u, s: hot ? `<b>${T.signal}</b>` : T.quiet, c: hot ? 'is-thr' : '' }
      ]);
      svg.attr('aria-valuenow', i + 1).attr('aria-valuetext', `${name}: ${f(Y[i])} ${T.u}, ${T.thr} ${f(U[i])}, ${hot ? T.signal : T.quiet}`);
    }
    // a mouse points; a finger taps or drags sideways (the page still scrolls up and down); the arrow keys step by a week or a year
    let down = null, raf = 0, last = null;
    const pick = ev => {
      last = ev;
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        const r = svg.node().getBoundingClientRect(), i = plot.at(last.clientX - r.left, last.clientY - r.top, last.pointerType !== 'mouse');
        if (i !== now) show(i);
      });
    };
    svg.on('pointerdown', ev => { if (ev.pointerType !== 'mouse') down = { id: ev.pointerId, x: ev.clientX }; })
      .on('pointermove', ev => {
        if (ev.pointerType === 'mouse') pick(ev);
        else if (down && ev.pointerId === down.id && (down.on || Math.abs(ev.clientX - down.x) > 6)) { down.on = true; pick(ev); }
      })
      .on('pointerup', ev => { if (down && ev.pointerId === down.id) { if (!down.on) pick(ev); down = null; } })
      .on('pointercancel', () => { down = null; })
      .on('keydown', ev => {
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 52, ArrowUp: -52, Home: -N, End: N }[ev.key];
        if (!step && ev.key !== 'Escape') return;
        ev.preventDefault();
        const i = step ? now + step : BIG;
        show(Math.abs(step) === 52 && (i < 0 || i >= N) ? now : BAYES.clamp(i, 0, N - 1));
      });
    CUSUM.onWidth(chart.node(), w => {
      if (!w) return;
      svg.selectAll('*').remove();
      plot = scene(svg, Math.max(286, w));
      show(now);
    });
    return () => cancelAnimationFrame(raf);
  });

  BAYES.frames.boda = (svg, W) => scene(svg, W, { H: 42, gap: 14 });
})();
