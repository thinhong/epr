/* ============================================================
   farrington-core.js: the data and the method behind the three
   figures of farrington.qmd. No drawing here, so it also runs in
   Node and in Deno (print/figures/farrington.ts).

   week(t) is the original algorithm, surveillance::farrington()
   (version 1.27.0) with b = 5, w = 3, alpha = 0.05 (two-sided, so
   2.5% above the threshold):
     1. reference weeks: weeks t-3 to t+3 of the 5 years before, 35 in all
     2. log(mu) = b0 + b1 x week, variance phi mu, phi at least 1
     3. weeks with an Anscombe residual s > 1 get the weight 1/s^2
        (scaled so that all weights add up to 35), then fit again
     4. without a clear trend (p >= 0.05), or when the expected count is
        above the largest reference count, steps 2 and 3 without b1
     5. U = (mu^(2/3) + 1.96 sqrt(4/9 mu^(1/3) (phi + se^2/mu)))^(3/2):
        the count to the power 2/3 is close to normal
   A week signals when y > U and the last 4 weeks have at least 5 cases.
   Checked against the package for weeks 4 to 35 of 2006: the same
   weights, trend decision, expected count, phi and threshold.
   ============================================================ */

const FARR = (function () {
  const YEAR0 = 2001, FREQ = 52, B = 5, W = 3, Z = 1.959963984540054, CUT = 1, LEVEL = 0.05;

  /* Weekly cases of Salmonella Hadar in Germany, week 1 of 2001 to week 35 of
     2006, 52 weeks a year: data set shadar of the package (SurvStat@RKI). */
  const HADAR = [
    1, 6, 3, 3, 15, 5, 2, 7, 4, 3, 4, 4, 3, 3, 2, 2, 4, 1, 6, 5, 1, 4, 6, 11, 6, 4, 12, 20, 11, 6, 4, 3, 2, 8,
    11, 7, 12, 5, 5, 7, 9, 11, 7, 7, 5, 3, 5, 0, 1, 3, 3, 2, 1, 1, 2, 3, 1, 3, 3, 5, 2, 0, 2, 3, 0, 1, 5, 2, 0,
    0, 1, 2, 2, 5, 5, 2, 2, 3, 9, 6, 4, 7, 3, 5, 7, 3, 5, 3, 15, 3, 3, 2, 4, 2, 3, 3, 2, 2, 3, 1, 1, 3, 0, 0,
    0, 2, 3, 4, 0, 2, 2, 0, 0, 2, 1, 2, 4, 3, 2, 3, 0, 6, 4, 9, 4, 2, 6, 2, 3, 4, 6, 6, 6, 7, 12, 2, 4, 10, 5,
    5, 4, 10, 5, 2, 3, 2, 6, 2, 6, 2, 0, 1, 2, 0, 3, 0, 0, 1, 4, 2, 1, 1, 2, 0, 3, 2, 2, 1, 0, 1, 3, 2, 1, 6,
    2, 1, 2, 2, 1, 2, 3, 2, 3, 4, 3, 2, 2, 6, 3, 2, 3, 0, 1, 0, 3, 2, 2, 1, 0, 0, 0, 3, 1, 0, 0, 1, 0, 2, 0, 1,
    3, 1, 2, 0, 1, 1, 2, 2, 2, 0, 1, 0, 3, 1, 1, 4, 11, 0, 3, 3, 5, 3, 2, 1, 6, 4, 2, 5, 5, 4, 4, 6, 2, 8, 0,
    1, 4, 2, 4, 3, 2, 3, 1, 2, 2, 1, 1, 0, 2, 0, 2, 0, 0, 0, 1, 1, 0, 3, 0, 1, 2, 1, 1, 2, 0, 1, 4, 1, 3, 13,
    10, 11, 13, 9, 9, 13, 12, 9, 9, 10, 16, 21, 8, 12, 6];

  const index = (year, week) => (year - YEAR0) * FREQ + week;      // 1 is week 1 of 2001
  const cases = t => HADAR[t - 1];

  /* ---- quasi-Poisson regression ------------------------------------
     Fit log(mu) = b0 + b1 x to the counts y with prior weights w, by
     iteratively reweighted least squares, as glm() does. x is counted from
     the week being checked, so exp(b0) is its expected count.
     Without a trend, b1 = 0. */
  function fit(x, y, w, trend) {
    const n = y.length, sum = f => { let s = 0; for (let i = 0; i < n; i++) s += f(i); return s; };
    let mu = y.map(v => v + 0.1), b0 = 0, b1 = 0, cov = null;
    for (let step = 0; step < 60; step++) {
      const v = mu.map((m, i) => w[i] * m), z = mu.map((m, i) => Math.log(m) + (y[i] - m) / m);
      const a = sum(i => v[i]), b = trend ? sum(i => v[i] * x[i]) : 0, c = trend ? sum(i => v[i] * x[i] * x[i]) : 1;
      const p = sum(i => v[i] * z[i]), q = trend ? sum(i => v[i] * x[i] * z[i]) : 0, det = a * c - b * b;
      const n0 = (c * p - b * q) / det, n1 = (a * q - b * p) / det;
      const still = Math.abs(n0 - b0) + 260 * Math.abs(n1 - b1) < 1e-12;
      b0 = n0; b1 = n1;
      cov = { aa: c / det, ab: -b / det, bb: a / det };            // inverse of X'VX
      mu = x.map(u => Math.exp(b0 + b1 * u));
      if (still) break;
    }
    const df = n - (trend ? 2 : 1), raw = sum(i => w[i] * (y[i] - mu[i]) ** 2 / mu[i]) / df;
    const lever = mu.map((m, i) => w[i] * m * (cov.aa + (trend ? 2 * cov.ab * x[i] + cov.bb * x[i] * x[i] : 0)));
    return { b0, b1, mu, raw, phi: Math.max(1, raw), df, cov, lever };
  }

  // Anscombe residuals, standardised
  const residuals = (y, m) => y.map((v, i) =>
    1.5 * (Math.pow(v, 2 / 3) * Math.pow(m.mu[i], -1 / 6) - Math.sqrt(m.mu[i])) / Math.sqrt(m.phi * (1 - m.lever[i])));

  // weight 1/s^2 above the cut-off, 1 below, scaled to add up to n
  function weights(s) {
    const w = s.map(v => (v > CUT ? 1 / (v * v) : 1)), k = s.length / w.reduce((a, v) => a + v, 0);
    return w.map(v => v * k);
  }

  // two-sided p value of a t statistic, from the incomplete beta function (continued fraction)
  function pValue(t, df) {
    const x = df / (df + t * t), a = df / 2, b = 0.5;
    const lg = z => {
      let s = 0;
      while (z < 8) { s -= Math.log(z); z += 1; }
      const i = 1 / (z * z);
      return s + (z - 0.5) * Math.log(z) - z + 0.5 * Math.log(2 * Math.PI) + (1 / 12 - i * (1 / 360 - i / 1260)) / z;
    };
    const cf = (a, b, x) => {
      let c = 1, d = 1 / (1 - (a + b) * x / (a + 1)), h = d;
      for (let m = 1; m < 300; m++) {
        const e = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m));
        d = 1 / (1 + e * d); c = 1 + e / c; h *= d * c;
        const f = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1));
        d = 1 / (1 + f * d); c = 1 + f / c; h *= d * c;
        if (Math.abs(d * c - 1) < 1e-13) break;
      }
      return h;
    };
    const front = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? front * cf(a, b, x) / a : 1 - front * cf(b, a, 1 - x) / b;
  }

  /* ---- the original algorithm for week t ---------------------------- */
  function week(t) {
    const ref = [];
    for (let i = B; i >= 1; i--) for (let j = -W; j <= W; j++) ref.push(t - i * FREQ + j);
    const y = ref.map(cases), x = ref.map(r => r - t), one = y.map(() => 1);
    const twice = trend => {                                        // fit, down-weight, fit again
      const first = fit(x, y, one, trend), s = residuals(y, first), w = weights(s);
      return { first, s, w, m: fit(x, y, w, trend) };
    };
    const full = twice(true);                                       // with a trend; the final fit unless the trend is dropped
    let r = full;
    const p = pValue(r.m.b1 / Math.sqrt(r.m.raw * r.m.cov.bb), r.m.df), trend = p < LEVEL && Math.exp(r.m.b0) <= Math.max(...y);
    if (!trend) r = twice(false);
    const { m, first, s, w } = r, mu = Math.exp(m.b0), se = mu * Math.sqrt(m.phi * m.cov.aa), V = m.phi * mu + se * se;
    const root = { m: Math.pow(mu, 2 / 3), s: Math.sqrt(4 / 9 * Math.pow(mu, 1 / 3) * V / mu) };       // centre and sd of count^(2/3)
    const U = Math.pow(root.m + Z * root.s, 1.5);
    const last4 = cases(t) + cases(t - 1) + cases(t - 2) + cases(t - 3);
    return {
      t, ref, y, s, w, p, trend, slope: m.b1, rate: Math.exp(FREQ * m.b1) - 1,      // rate: change in a year
      mean: y.reduce((a, v) => a + v, 0) / y.length,                                // the plain mean, as RKI would take it
      phi1: first.phi, phi: m.phi, mu, se, V, U, root, x: cases(t), last4,
      signal: cases(t) > U && last4 >= 5,
      line: r => Math.exp(m.b0 + m.b1 * (r - t))                                    // the regression line in week r
    };
  }

  /* ---- both versions on Salmonella Newport ----------------------------
     Weekly cases in Germany from 3 January 2011 to 24 December 2012 (data set
     salmNewport, all states together), and the thresholds from the package,
     with 2.5% above the threshold:
       orig  farrington(control = list(b = 5, w = 3, alpha = 0.05))
       none  the same with reweight = FALSE
       impr  farringtonFlexible(control = list(b = 5, w = 3, alpha = 0.025,
             noPeriods = 10, pastWeeksNotIncluded = 26, pThresholdTrend = 1,
             weightsThreshold = 2.58, thresholdMethod = "nbPlugin"))
     For an unbroken line, they were worked out in every week, also where the
     last 4 weeks have fewer than 5 cases (limit54 = c(0, 4)). No count is above
     a threshold in such a week, so the signals are those of the package.
     event: the 4 peak weeks of the outbreak linked to bean sprouts, 31 October to 27
     November 2011. No threshold uses weeks of its own last half year, so those
     of November 2012 stay the same if the outbreak comes back then. */
  const NEWPORT = {
    start: Date.UTC(2011, 0, 3), event: [43, 46],
    cases: [
      1, 0, 3, 3, 3, 1, 0, 0, 0, 1, 3, 0, 2, 2, 3, 3, 0, 3, 2, 1, 2, 1, 1, 0, 3, 1, 2, 0, 0, 2, 5, 2, 0, 3, 6, 1,
      2, 1, 2, 0, 2, 0, 3, 9, 41, 45, 17, 3, 3, 5, 11, 5, 4, 5, 2, 6, 3, 0, 5, 3, 3, 4, 1, 1, 3, 0, 0, 1, 1, 2,
      2, 0, 1, 0, 2, 4, 1, 6, 3, 3, 0, 3, 6, 1, 5, 1, 2, 3, 7, 2, 7, 3, 2, 4, 8, 1, 2, 4, 3, 2, 4, 3, 0, 0],
    orig: [
      4.98, 4.92, 5.13, 4.91, 4.73, 4.56, 4.57, 4.39, 3.03, 4.11, 3.05, 3.06, 3.22, 4.78, 4.51, 4.66, 3.38, 3.67,
      3.98, 3.84, 3.54, 3.9, 3.88, 3.88, 4.18, 3.66, 4.1, 5.07, 5.05, 4.94, 5.1, 5.16, 7.26, 5.43, 5.18, 4.36,
      4.36, 4.5, 4.76, 5.65, 7.37, 7.3, 7.16, 7.33, 7.28, 7.53, 4.8, 4.01, 3.33, 3.39, 2.96, 3.94, 3.22, 3.46,
      3.26, 3.58, 4.74, 4.76, 4.58, 4.33, 2.24, 3.99, 4, 4.4, 4.57, 4.55, 4.84, 4.67, 4.44, 4.75, 4.67, 4.84,
      3.84, 3.57, 3.29, 3.98, 4.98, 3.52, 3.77, 4.23, 6.61, 5.89, 6.13, 6.26, 6.86, 7.2, 6.54, 4.38, 3.91, 3.73,
      3.5, 4.07, 6.98, 10.36, 15.08, 16.96, 17.02, 17.7, 17.75, 18.26, 14.19, 8.5, 7.61, 7.27],
    none: [
      6.1, 5.9, 6.1, 5.6, 5.3, 5.4, 5.4, 5.1, 4.9, 4.4, 3.4, 5.3, 3.5, 5.6, 5.5, 5.6, 5.7, 5.6, 5.6, 5.7, 3.7,
      4.3, 4.2, 4.1, 4.4, 4, 4.7, 5.9, 5.9, 5.8, 5.9, 8.5, 8.4, 8.3, 5.3, 4.6, 4.6, 4.9, 5.3, 8.6, 8.3, 8.2, 7.6,
      7.7, 8.3, 9.7, 6, 5.1, 4.5, 4.5, 3.9, 4.8, 3.8, 3.9, 3.8, 3.9, 5.5, 5.6, 3.5, 5.1, 2.8, 4.5, 4.8, 5.2, 5.2,
      5.1, 5.7, 5.4, 5.4, 5.5, 5.2, 5.2, 5.3, 3.7, 3.5, 4, 3.9, 3.7, 3.9, 5, 8, 7.4, 7.5, 7.6, 8.2, 8.4, 7.7, 7,
      4.8, 4.6, 3.7, 4.3, 8.2, 23.1, 48.8, 53.5, 52.6, 51.3, 52, 55.7, 27.2, 12.9, 10.3, 10.2],
    impr: [
      4, 4, 4, 4, 4, 4, 4, 3, 3, 3, 3, 3, 4, 4, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5,
      5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 5, 5, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 5,
      5, 5, 5, 6, 6, 6, 6, 6, 7, 7, 7, 8, 8, 9, 9, 8, 8, 8, 8, 8, 9, 9, 9, 11, 11, 11, 11, 10, 9, 7, 8, 8]
  };

  return { YEAR0, FREQ, B, W, Z, HADAR, index, cases, week, NEWPORT };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = FARR;
