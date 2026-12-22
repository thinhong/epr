/* ============================================================
   serfling-core.js: the Serfling method and the data behind the
   figures of serfling.qmd. No drawing here, so it also runs in Node
   and Deno (print/figures/serfling.ts).

   The method:
       baseline   Y(t) = b0 + b1 t + b2 sin(2 pi t/52.18) + b3 cos(2 pi t/52.18),
                  by least squares on the past weeks that are kept
       threshold  U(t) = Y(t) + 1.645 s(t), with s(t) the standard error of
                  the forecast (what predict() uses for a prediction interval)
       alarm      in the second of two weeks in a row above U(t)
   Checked against R 4.5 (lm and predict): the same coefficients, standard
   errors and thresholds for all nine shares of weeks left out.
   ============================================================ */

const SERF = (function () {
  /* ---- the data ---------------------------------------------------
     Weekly deaths from pneumonia and influenza in 122 US cities, week 35
     of 1964 to week 34 of 1970: the 122 Cities Mortality Reporting System
     of the CDC (data.cdc.gov, mr8w-325u). Same numbers as
     assets/data/us-pi-deaths.csv. A year has 52 weeks, 1964 and 1969 have 53. */
  const DEATHS = [
    // 1964/65
    348, 456, 353, 410, 397, 365, 431, 462, 548, 488, 475, 433, 527, 443, 513, 595, 542, 453, 635, 664, 696, 584, 652, 628, 687, 767, 650,
    716, 713, 681, 626, 626, 568, 515, 549, 492, 446, 431, 414, 393, 380, 433, 378, 392, 410, 380, 404, 390, 432, 379, 410, 453, 379,
    // 1965/66
    389, 312, 368, 358, 391, 380, 419, 475, 472, 477, 411, 562, 472, 540, 557, 584, 477, 600, 688, 638, 622, 549, 576, 640, 721, 631, 728,
    765, 704, 712, 663, 610, 663, 630, 581, 529, 541, 472, 490, 426, 507, 416, 376, 401, 525, 534, 484, 458, 363, 372, 363, 362,
    // 1966/67
    364, 378, 343, 375, 379, 448, 434, 464, 460, 439, 389, 500, 372, 456, 462, 457, 471, 466, 594, 574, 526, 543, 552, 470, 539, 507, 550,
    539, 530, 473, 476, 510, 460, 458, 425, 466, 411, 379, 412, 375, 440, 386, 347, 376, 290, 381, 298, 386, 345, 357, 327, 400,
    // 1967/68
    344, 318, 336, 366, 391, 381, 352, 445, 414, 391, 430, 456, 410, 477, 478, 486, 530, 611, 806, 1058, 1178, 1016, 865, 699, 644, 539, 597,
    548, 542, 458, 473, 468, 454, 421, 443, 427, 414, 400, 409, 325, 398, 449, 393, 403, 375, 452, 453, 428, 391, 385, 396, 404,
    // 1968/69
    440, 360, 368, 393, 415, 412, 385, 407, 441, 444, 445, 442, 510, 450, 674, 706, 1051, 1193, 1547, 1708, 1435, 1175, 902, 831, 670, 722,
    718, 677, 604, 616, 557, 504, 565, 523, 455, 498, 480, 439, 450, 366, 456, 429, 416, 410, 379, 482, 499, 427, 412, 389, 396, 421,
    // 1969/70, the year being monitored
    428, 367, 447, 396, 388, 413, 411, 475, 422, 487, 448, 473, 539, 426, 560, 566, 535, 427, 620, 696, 758, 674, 798, 781, 755, 818, 737,
    724, 579, 587, 528, 496, 503, 473, 482, 448, 451, 444, 439, 400, 411, 382, 424, 365, 345, 447, 374, 407, 430, 428, 386, 408, 385
  ];
  const N = DEATHS.length, PAST = 261, YEAR = 52.18, Z = 1.645;            // weeks 1 to PAST are the 5 past years
  const y = t => DEATHS[t - 1];                                            // t = 1 is week 35 of 1964

  // calendar: t -> { year, week }, and back
  const CAL = [];
  for (let i = 0, year = 1964, week = 35; i < N; i++) {
    CAL.push({ year, week });
    if (week === (year === 1964 || year === 1969 ? 53 : 52)) { year++; week = 1; } else week++;
  }
  const when = t => CAL[t - 1];
  const at = (year, week) => CAL.findIndex(d => d.year === year && d.week === week) + 1;
  const SEASONS = [1964, 1965, 1966, 1967, 1968, 1969].map(a => ({ name: `${a}/${a - 1899}`, from: at(a, 35), to: at(a + 1, 34) }));

  // The CDC reported deaths above the expected level from week 1 to week 9 of 1970
  const CDC = { from: at(1970, 1), to: at(1970, 9) };

  /* ---- the regression ------------------------------------------- */
  const row = t => [1, t, Math.sin(2 * Math.PI * t / YEAR), Math.cos(2 * Math.PI * t / YEAR)];
  const X = d => { const r = row(d); r[1] = (d - PAST / 2) / PAST; return r; };   // t is scaled inside, for a stable inverse

  // inverse of a small symmetric matrix, by Gauss-Jordan elimination
  function inverse(M) {
    const n = M.length, A = M.map((r, i) => r.concat(r.map((v, j) => (i === j ? 1 : 0))));
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      [A[i], A[p]] = [A[p], A[i]];
      const d = A[i][i];
      A[i] = A[i].map(v => v / d);
      for (let k = 0; k < n; k++) if (k !== i) { const f = A[k][i]; A[k] = A[k].map((v, j) => v - f * A[i][j]); }
    }
    return A.map(r => r.slice(n));
  }

  // quantile of the past weeks, as R's quantile()
  const SORTED = DEATHS.slice(0, PAST).sort((a, b) => a - b);
  function quantile(q) {
    const h = (PAST - 1) * q, i = Math.floor(h);
    return SORTED[i] + (h - i) * ((SORTED[i + 1] ?? SORTED[i]) - SORTED[i]);
  }

  /* fit(share): leave out this share of the past weeks, those with the most
     deaths, and fit the baseline to the rest. */
  function fit(share) {
    const cut = share > 0 ? quantile(1 - share) : Infinity;
    const kept = [];
    for (let t = 1; t <= PAST; t++) if (y(t) <= cut) kept.push(t);
    const A = [0, 1, 2, 3].map(() => [0, 0, 0, 0]), v = [0, 0, 0, 0];
    kept.forEach(t => {
      const x = X(t);
      for (let i = 0; i < 4; i++) { v[i] += x[i] * y(t); for (let j = 0; j < 4; j++) A[i][j] += x[i] * x[j]; }
    });
    const V = inverse(A), c = V.map(r => r.reduce((s, w, j) => s + w * v[j], 0));
    const base = t => X(t).reduce((s, w, i) => s + w * c[i], 0);
    const b = [c[0] - c[1] / 2, c[1] / PAST, c[2], c[3]];                  // b0, b1 (a week), b2, b3
    const s2 = kept.reduce((s, t) => s + (y(t) - base(t)) ** 2, 0) / (kept.length - 4);
    const err = t => { const x = X(t); return Math.sqrt(s2 * (1 + x.reduce((s, w, i) => s + w * V[i].reduce((q, u, j) => q + u * x[j], 0), 0))); };
    return {
      share, cut, n: kept.length, left: PAST - kept.length, s: Math.sqrt(s2),
      b, trend: t => b[0] + b[1] * t, season: t => base(t) - b[0] - b[1] * t,   // the two parts of the baseline
      base, err, margin: t => Z * err(t), limit: t => base(t) + Z * err(t)
    };
  }

  /* monitor(f): the year 1969/70 week by week, and its first alarm */
  function monitor(f) {
    const weeks = [];
    for (let t = PAST + 1; t <= N; t++) {
      const over = y(t) > f.limit(t), before = weeks.length ? weeks[weeks.length - 1].over : false;
      weeks.push({ t, ...when(t), y: y(t), base: f.base(t), limit: f.limit(t), over, alarm: over && before });
    }
    const first = weeks.find(w => w.alarm) || null;
    // missed: no alarm. early: an alarm before the epidemic. found: an alarm once it has begun
    const verdict = !first ? 'missed' : first.t < CDC.from ? 'early' : 'found';
    return { weeks, first, verdict, over: weeks.filter(w => w.over).length };
  }

  const SHARES = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4];
  return { DEATHS, N, PAST, YEAR, Z, y, when, at, SEASONS, CDC, SHARES, fit, monitor };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = SERF;
