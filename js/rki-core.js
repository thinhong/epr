/* ============================================================
   rki-core.js: the RKI method, the data and the words shared by the
   two RKI figures. No drawing here, so it also runs in Node.

   The method is surveillance::algo.rki, version 1.27.0:
       m = mean of the reference weeks
       U = m + 2 sd                 when m > 20
       U = LIMIT[floor(m)]          when m <= 20
       signal when the cases x > U
   Checked against the package: the same threshold and the same signal
   in every week that each version can judge, 2001 to 2004.
   ============================================================ */

const RKI = (function () {
  /* Weekly hepatitis A cases in Germany, 2001 to 2004, 52 weeks a year:
     data set hepatitisA of the package (source: SurvStat@RKI). */
  const YEAR0 = 2001, FREQ = 52;
  const CASES = [
    24, 43, 51, 61, 76, 63, 53, 32, 47, 43, 39, 33, 50, 34, 27, 18, 38, 35, 30, 39, 27, 53, 25, 32, 27, 37,
    26, 26, 25, 22, 26, 34, 40, 36, 50, 57, 68, 69, 86, 58, 76, 83, 78, 49, 54, 51, 37, 43, 31, 40, 53, 17,
    19, 43, 42, 34, 34, 26, 36, 32, 29, 12, 32, 23, 12, 17, 24, 19, 21, 18, 15, 19, 15, 7, 22, 25, 13, 17,
    12, 7, 14, 19, 11, 10, 17, 36, 25, 38, 43, 40, 47, 41, 73, 49, 39, 32, 57, 41, 37, 47, 33, 38, 44, 24,
    19, 36, 33, 31, 36, 22, 35, 36, 22, 30, 35, 25, 28, 15, 24, 19, 20, 20, 24, 20, 20, 16, 36, 22, 13, 17,
    17, 15, 13, 16, 15, 16, 24, 10, 14, 25, 28, 27, 48, 31, 30, 37, 35, 36, 28, 45, 32, 32, 47, 46, 32, 15,
    17, 33, 31, 33, 36, 29, 35, 28, 20, 32, 22, 25, 21, 50, 36, 37, 39, 23, 22, 27, 30, 29, 27, 13, 26, 20,
    17, 23, 34, 19, 27, 22, 54, 99, 86, 99, 61, 82, 62, 69, 38, 50, 39, 38, 30, 37, 27, 33, 33, 26, 28, 27
  ];

  /* Upper 95% confidence limits for a Poisson mean, for counts of 0 to 20: the
     table CIdata of the package (Sachs 1991, p. 446). These are the intervals of
     Crow and Gardner (1959), a little below the exact ones of poisson.test(). */
  const LIMIT = [
    3.285, 5.323, 6.686, 8.102, 9.598, 11.177, 12.817, 13.765, 14.921, 16.768, 17.633,
    19.050, 20.335, 21.364, 22.945, 23.762, 25.400, 26.306, 27.735, 28.966, 30.017
  ];

  /* b years back, w weeks on each side; recent: also the w weeks just before. */
  const VERSIONS = [
    { name: 'RKI 1', b: 0, w: 6, recent: true },
    { name: 'RKI 2', b: 1, w: 6, recent: true },
    { name: 'RKI 3', b: 2, w: 4, recent: false }
  ];

  const index = (year, week) => (year - YEAR0) * FREQ + week;      // 1 is week 1 of 2001
  const cases = t => CASES[t - 1];

  /* The reference weeks of week t, or null if the series is too short
     (algo.rki stops with an error then). */
  function refWeeks(t, v) {
    if (t - v.b * FREQ - v.w < 1) return null;
    const out = [];
    if (v.recent) for (let k = v.w; k >= 1; k--) out.push(t - k);
    for (let i = 1; i <= v.b; i++) {
      for (let j = -v.w; j <= v.w; j++) out.push(t - i * FREQ + j);
    }
    return out;
  }

  function evaluate(t, v) {
    const weeks = refWeeks(t, v);
    if (!weeks) return null;
    const n = weeks.length;
    const m = weeks.reduce((a, i) => a + cases(i), 0) / n;
    const s = Math.sqrt(weeks.reduce((a, i) => a + (cases(i) - m) ** 2, 0) / (n - 1));
    const table = m <= 20;
    const U = table ? LIMIT[Math.floor(m)] : m + 2 * s;
    return { weeks, n, m, s, table, U, x: cases(t), signal: cases(t) > U };
  }

  /* The language chosen with the switch on the page, and numbers in it. */
  const lang = () =>
    (typeof document !== 'undefined' && document.documentElement.getAttribute('data-lang') === 'vi') ? 'vi' : 'en';
  function num(v, dp = 1) {
    const s = v.toFixed(dp);
    return lang() === 'vi' ? s.replace('.', ',') : s;
  }

  return { YEAR0, FREQ, CASES, LIMIT, VERSIONS, index, cases, refWeeks, evaluate, lang, num };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = RKI;
