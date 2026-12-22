/* Simulated benchmark data: random numbers and the six data generators.
   Pure functions, no drawing, so the same code runs in Node for checks.
   Every generator takes a seed, so "New draw" is just the next seed. */
const SIMCORE = (function () {
  'use strict';
  const TAU = 2 * Math.PI;

  /* ---- random numbers -------------------------------------------------- */
  // mulberry32: a small, fast 32-bit generator; good enough for figures
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function normal(u) {                       // Box-Muller
    let a = u();
    while (a <= 1e-300) a = u();
    return Math.sqrt(-2 * Math.log(a)) * Math.cos(TAU * u());
  }
  // log Gamma(x), as in numpy's random_loggam (Stirling series)
  const LGA = [8.333333333333333e-02, -2.777777777777778e-03, 7.936507936507937e-04, -5.952380952380952e-04,
    8.417508417508418e-04, -1.917526917526918e-03, 6.410256410256410e-03, -2.955065359477124e-02,
    1.796443723688307e-01, -1.39243221690590e+00];
  function loggam(x) {
    if (x === 1 || x === 2) return 0;
    const n = x < 7 ? Math.floor(7 - x) : 0;
    let x0 = x + n;
    const x2 = 1 / (x0 * x0);
    let g = LGA[9];
    for (let k = 8; k >= 0; k--) g = g * x2 + LGA[k];
    let gl = g / x0 + 0.9189385332046727 + (x0 - 0.5) * Math.log(x0) - x0;
    for (let k = 1; k <= n; k++) { gl -= Math.log(x0 - 1); x0 -= 1; }
    return gl;
  }
  // Poisson: multiplication method below 10, PTRS (Hormann 1993) above, as numpy does
  function poisson(u, lam) {
    if (!(lam > 0)) return 0;
    if (lam < 10) {
      const L = Math.exp(-lam);
      let k = 0, p = u();
      while (p > L) { k++; p *= u(); }
      return k;
    }
    const sl = Math.sqrt(lam), ll = Math.log(lam), b = 0.931 + 2.53 * sl, a = -0.059 + 0.02483 * b;
    const inva = 1.1239 + 1.1328 / (b - 3.4), vr = 0.9277 - 3.6224 / (b - 2);
    for (;;) {
      const U = u() - 0.5, V = u(), us = 0.5 - Math.abs(U);
      const k = Math.floor((2 * a / us + b) * U + lam + 0.43);
      if (us >= 0.07 && V <= vr) return k;
      if (k < 0 || (us < 0.013 && V > us)) continue;
      if (Math.log(V) + Math.log(inva) - Math.log(a / (us * us) + b) <= -lam + k * ll - loggam(k + 1)) return k;
    }
  }
  // Gamma(shape, 1): Marsaglia and Tsang (2000)
  function gamma(u, shape) {
    if (shape < 1) return gamma(u, shape + 1) * Math.pow(u(), 1 / shape);
    const d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      let x, v;
      do { x = normal(u); v = 1 + c * x; } while (v <= 0);
      v = v * v * v;
      const w = u();
      if (w < 1 - 0.0331 * x * x * x * x) return d * v;
      if (Math.log(w) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  }
  // negative binomial with mean mu and variance phi * mu (Noufaily et al. 2013); phi = 1 is Poisson
  function negbin(u, mu, phi) {
    if (!(mu > 0)) return 0;
    if (phi <= 1) return poisson(u, mu);
    const size = mu / (phi - 1);
    return poisson(u, gamma(u, size) * (phi - 1));
  }
  // binomial: exact by inversion when n p is small, else the normal approximation
  // (n p (1 - p) is then at least about 20, far beyond what a figure can show)
  function binom(u, n, p) {
    n = Math.round(n);
    if (n <= 0 || p <= 0) return 0;
    if (p >= 1) return n;
    if (p > 0.5) return n - binom(u, n, 1 - p);
    if (n * p < 25) {
      const q = 1 - p, s = p / q, a = (n + 1) * s;
      let r = Math.exp(n * Math.log(q)), x = 0, w = u();
      while (w > r && x < n) { w -= r; x++; r *= a / x - s; }
      return x;
    }
    const m = n * p, sd = Math.sqrt(m * (1 - p));
    return Math.max(0, Math.min(n, Math.round(m + sd * normal(u))));
  }
  const lognormal = (u, ml, sl) => Math.exp(ml + sl * normal(u));
  // standard normal: cumulative probability (erfc series, |error| < 1.2e-7) and quantile (Acklam)
  function pnorm(z) {
    const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.5 * x);
    const e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
      t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return z >= 0 ? 1 - e / 2 : e / 2;
  }
  function qnorm(p) {
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    const lo = 0.02425;
    if (p < lo) { const q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - lo) return -qnorm(1 - p);
    const q = p - 0.5, r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1)); };

  /* ---- 1. additive injection: Noufaily et al. (2013) -------------------- */
  // The 42 scenarios: seven parameter blocks; in each block, m = 0, 1, 2 without a trend,
  // then m = 0, 1, 2 with a trend. Blocks: theta, gamma1, gamma2, phi, beta (when the trend is on).
  const NOUF = [[0.1, 0.6, 0.6, 1.5, 0.0025], [-2, 0.1, 0.3, 2, 0.005], [1.5, 0.2, -0.4, 1, 0.003],
    [0.5, 0.5, 0.5, 5, 0.002], [2.5, 1, 0.1, 3, 0.001], [3.75, 0.1, -0.1, 1.1, 0.001], [5, 0.05, 0.01, 1.2, 0.0001]];
  function scenario(s) {
    const r = NOUF[Math.floor((s - 1) / 6)], q = (s - 1) % 6;
    return { s, block: Math.floor((s - 1) / 6) + 1, theta: r[0], g1: r[1], g2: r[2], phi: r[3], m: q % 3, trend: q >= 3, beta: q >= 3 ? r[4] : 0, betaOn: r[4] };
  }
  function noufLogMu(sc, t) {
    let x = sc.theta + sc.beta * t;
    for (let j = 1; j <= sc.m; j++) x += sc.g1 * Math.cos(TAU * j * t / 52) + sc.g2 * Math.sin(TAU * j * t / 52);
    return x;
  }
  // P(floor(D) = d) for D ~ lognormal(0, 0.5): the share of an outbreak's cases d weeks after its start
  const delayProb = d => pnorm(Math.log(d + 1) / 0.5) - (d === 0 ? 0 : pnorm(Math.log(d) / 0.5));
  /* The series of Figure 1: the Noufaily design on T weeks (104 in the figure), with nOut
     outbreaks kept apart. Outbreak j starts at a random week of the j-th of nOut equal parts
     of the series, at least 4 weeks after the part begins and 6 weeks before it ends; the
     published design draws the start weeks independently. Each draw has its own random
     stream, so a new k keeps the counts, the start weeks and the delays, and a new scenario
     keeps the start weeks and the delays. Arrays are indexed by week, 1 to T. */
  function injectSeries(s, k, seed, T, nOut) {
    const sc = scenario(s), uY = rng(seed * 97 + 1), uS = rng(seed * 97 + 2);
    const lt = [NaN], lm = [NaN], mu = [NaN], Y = [NaN];
    for (let t = 1; t <= T; t++) {
      lt.push(sc.theta + sc.beta * t); lm.push(noufLogMu(sc, t)); mu.push(Math.exp(lm[t]));
      Y.push(negbin(uY, mu[t], sc.phi));
    }
    const part = T / nOut, obs = [];
    for (let j = 0; j < nOut; j++) {
      const a = Math.floor(j * part) + 4, b = Math.floor((j + 1) * part) - 6;
      const st = a + Math.floor(uS() * (b - a + 1));
      const sd = Math.sqrt(sc.phi * mu[st]), lam = k * sd;
      const uN = rng(seed * 97 + 11 + j), uD = rng(seed * 97 + 31 + j);
      const N = lam > 0 ? poisson(uN, lam) : 0, d = [];
      for (let i = 0; i < N; i++) d.push(Math.floor(lognormal(uD, 0, 0.5)));
      d.sort((p, q) => p - q);                   // the pile is stacked by delay: the cases with d = 0 at the bottom
      obs.push({ j, s: st, sd, lam, N, d });
    }
    const O = new Array(T + 1).fill(0), cases = [];
    obs.forEach(o => o.d.forEach((dd, i) => {
      const w = o.s + dd;                        // a case past the last week is lost
      cases.push({ j: o.j, i, d: dd, w, land: w <= T ? O[w]++ : -1 });
    }));
    const X = Y.map((y, t) => (t ? y + O[t] : NaN));
    return { sc, T, lt, lm, mu, Y, obs, O, X, truth: O.map(v => v > 0), cases };
  }

  /* ---- 2. latent state switching: surveillance::sim.pointSource --------- */
  // As in the package source (R/sim_pointSource.R): the chain starts at 0;
  // P(Z_t = 1 | Z_t-1 = 0) = 1 - p and P(Z_t = 1 | Z_t-1 = 1) = r.
  // mu_t = exp(A sin(frequency omega (t + phi)) + alpha + beta t + K Z_t), omega = 2 pi / 52; Y_t ~ Poisson(mu_t)
  function pointSource(o, seed) {
    // the hidden chain: week 1 has no outbreak; from week 2 on, a uniform draw U_t below the chance
    // P_t (1 - p after a week without an outbreak, r after an outbreak week) makes week t an outbreak week.
    // The chain and the counts have their own random streams, so K and A do not change the chain.
    const uZ = rng(seed * 97 + 5), uY = rng(seed * 97 + 6), T = o.length || 208, w = TAU / 52, f = o.frequency || 1;
    const Z = [0, 0], U = [NaN, NaN], P = [NaN, NaN];
    for (let t = 2; t <= T; t++) { const pr = Z[t - 1] === 1 ? o.r : 1 - o.p, uu = uZ(); U.push(uu); P.push(pr); Z.push(uu < pr ? 1 : 0); }
    const sn = [NaN], bg = [NaN], mu = [NaN], y = [NaN];
    for (let t = 1; t <= T; t++) {
      const a = o.A * Math.sin(f * w * (t + (o.phi || 0))), x = a + o.alpha + (o.beta || 0) * t;
      sn.push(a); bg.push(Math.exp(x)); mu.push(Math.exp(x + o.K * Z[t])); y.push(poisson(uY, mu[t]));
    }
    return { T, Z, U, P, sn, bg, mu, y };
  }

  /* ---- 3. change point --------------------------------------------------- */
  // mu_t = mu0 before week tau; from tau on, mu0 times a factor g(t - tau) above 1:
  // step 1 + delta, linear drift 1 + delta (t - tau + 1), growth exp(r (t - tau + 1)).
  function changeMu(o, t) {
    if (t < o.tau) return o.mu0;
    const d = t - o.tau + 1;
    return o.type === 'step' ? o.mu0 * (1 + o.delta) : o.type === 'drift' ? o.mu0 * (1 + o.delta * d) : o.mu0 * Math.exp(o.r * d);
  }

  /* ---- 4. seasonal wave --------------------------------------------------- */
  // A teaching design. Each season: a baseline b plus one wave, or one or two. Wave w has a peak
  // week P, a width W and a height H; it adds g(t) = H exp(-((t - P) / W)^2 / 2). Its truth, read
  // from its own curve: the epidemic weeks, where g(t) >= b, and its level, from F(H), the place
  // of H in the generator's own distribution of heights, cut at 0.4, 0.9 and 0.975.
  // Every number is kept at the rounding the figure shows, so its sums add up on screen:
  // z to 2 decimals, P to 3, W to 2, log H to 3, H to 2, the shape to 3 and g to 2.
  const WAVE_P = [18, 42];
  const r_ = (v, dp) => +(+v).toFixed(dp) || 0;
  // F(H): a mixture of lognormals, one for each year of the cycle of L years
  function waveF(o, H) {
    const m = r_(Math.log(o.Hbar), 3), x = Math.log(H);
    let a = 0; for (let k = 1; k <= o.L; k++) a += pnorm((x - m - o.cyc * r_(Math.sin(TAU * k / o.L), 3)) / o.sdH);
    return a / o.L;
  }
  function waveCuts(o) {      // the 40th, 90th and 97.5th percentiles of H, by bisection on F
    return [0.4, 0.9, 0.975].map(q => { let lo = Math.log(o.Hbar) - o.cyc - 12 * o.sdH, hi = Math.log(o.Hbar) + o.cyc + 12 * o.sdH;
      for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (waveF(o, Math.exp(mid)) < q) lo = mid; else hi = mid; }
      return Math.exp((lo + hi) / 2); });
  }
  const waveShape = (w, t) => r_(Math.exp(-0.5 * Math.pow((t - w.P) / w.W, 2)), 3);
  const waveG = (w, t) => r_(w.H * waveShape(w, t), 2);
  function waveSeries(o, seed) {
    // the waves and the counts have streams of their own, and every season draws both of its
    // possible waves, so a change of one setting keeps the other draws
    const uw = rng(seed * 97 + 21), uy = rng(seed * 97 + 22), T = o.years * 52, waves = [], lm = r_(Math.log(o.Hbar), 3);
    for (let y = 1; y <= o.years; y++) {
      const coin = uw(), two = o.mode === 2 || (o.mode === 1.5 && coin < o.q2), s = r_(Math.sin(TAU * y / o.L), 3);
      for (let j = 0; j < 2; j++) {
        const zP = r_(normal(uw), 2), uW = r_(uw(), 2), zH = r_(normal(uw), 2);
        if (j === 1 && !two) continue;
        const P = r_((y - 1) * 52 + WAVE_P[j] + o.sdP * zP, 3), W = r_(3 + 3 * uW, 2);
        const cs = r_(o.cyc * s, 3), sz = r_(o.sdH * zH, 3), lh = r_(lm + cs + sz, 3), H = r_(Math.exp(lh), 2);
        const F = r_(waveF(o, H), 3);
        waves.push({ y, j, zP, uW, zH, s, P, W, lm, cs, sz, lh, H, F, level: F > 0.975 ? 3 : F > 0.9 ? 2 : F > 0.4 ? 1 : 0 });
      }
    }
    const mu = [0], part = [0], truth = new Array(T + 1).fill(false);
    for (let t = 1; t <= T; t++) { let a = 0; waves.forEach(w => { a += waveG(w, t); }); part.push(r_(a, 2)); mu.push(r_(o.b + a, 2)); }
    waves.forEach((w, q) => {
      w.q = q; w.on = null; w.end = null;
      for (let t = Math.max(1, Math.floor(w.P - 6 * w.W)); t <= Math.min(T, Math.ceil(w.P + 6 * w.W)); t++)
        if (waveG(w, t) >= o.b) { if (w.on === null) w.on = t; w.end = t; }
      if (w.on !== null) for (let t = w.on; t <= w.end; t++) truth[t] = true;
    });
    const y = mu.map((m, t) => (t ? negbin(uy, m, o.phi) : 0));
    return { T, waves, cuts: waveCuts(o), mu, part, y, truth };
  }

  /* ---- 5. mechanistic: a seasonally forced chain-binomial SIR ------------- */
  // One-week generations: the infections of week t + 1 come from those of week t, plus iota imported
  // ones. Births at rate nu a year enter S, and S loses deaths at the same rate. C_t ~ Binomial(I_t, rho).
  // Infections, births and deaths, and reports have streams of their own, so a new rho changes only
  // the reports. beta, p and R are kept at the rounding the figure shows.
  const sig3 = v => +v.toPrecision(3);
  function sirSeries(o, seed) {
    const uI = rng(seed * 97 + 61), uB = rng(seed * 97 + 62), uC = rng(seed * 97 + 63);
    const N = o.N, wk = o.nu / 52, burn = o.burn * 52, T = o.years * 52;
    let S = Math.round(N / o.R0), I = Math.round(o.nu * N / 52 * (1 - 1 / o.R0));
    // index t = 0 is the last week of the burn-in; the arrays of the moves from week t to t + 1 run to T
    const out = { T, S: [], I: [], beta: [], cs: [], p: [], births: [], deaths: [] };
    for (let t = 1 - burn; t <= T; t++) {
      const cs = r_(Math.cos(TAU * (t - o.t0) / 52), 3), beta = r_(o.R0 * (1 + o.a * cs), 3);
      const p = sig3(1 - Math.exp(-beta * (I + o.iota) / N));
      const inf = binom(uI, S, p), bi = poisson(uB, wk * N), de = binom(uB, S - inf, wk);
      if (t >= 0) { out.S.push(S); out.I.push(I); out.beta.push(beta); out.cs.push(cs); out.p.push(p); out.births.push(bi); out.deaths.push(de); }
      S = S - inf + bi - de; I = inf;
    }
    out.S.push(S); out.I.push(I);                              // week T + 1
    out.sN = out.S.map(v => r_(v / N, 3));
    out.R = out.beta.map((b, t) => r_(b * out.sN[t], 3));
    out.C = out.I.map((v, t) => (t >= 1 && t <= T ? binom(uC, v, o.rho) : 0));
    out.Ibar = Math.round(mean(out.I.slice(1, T + 1)));
    out.growth = out.R.map((v, t) => t >= 1 && v > 1);
    out.excess = out.I.map((v, t) => t >= 1 && t <= T && v > out.Ibar);
    return out;
  }

  /* ---- 6. season resampling: Bracher and Littek (2025) -------------------- */
  // a pool of M seasons (33 weeks each), scaled so that the mean season peak is 100
  function seasonPool(M, seed) {
    const u = rng(seed), S = [];
    for (let j = 0; j < M; j++) {
      const P = 11 + 10 * u(), W = 2.2 + 2.3 * u(), H = Math.exp(Math.log(60) + 0.5 * normal(u)), b = 4 + 3 * u();
      const x = [];
      for (let t = 1; t <= 33; t++) x.push((b + H * Math.exp(-0.5 * Math.pow((t - P) / W, 2))) * Math.exp(0.12 * normal(u)));
      S.push(x);
    }
    const k = 100 / mean(S.map(x => Math.max(...x)));
    return S.map((x, j) => { const v = x.map(z => z * k), peak = Math.max(...v); return { j, x: v, peak, top: v.slice().sort((a, b) => b - a) }; });
  }
  const LEVELS = [0.4, 0.9, 0.975];
  // the truth of each pool season: the place of its peak among all M peaks, cut at the
  // type-1 empirical quantiles of the peaks, the ceil(a M)-th smallest peak for a = 0.4, 0.9, 0.975
  function trueCuts(pool) {
    const p = pool.map(s => s.peak).sort((a, b) => a - b), M = p.length;
    return LEVELS.map(a => p[Math.min(M - 1, Math.ceil(a * M) - 1)]);
  }
  function trueLevels(pool) {
    const c = trueCuts(pool);
    return pool.map(s => (s.peak > c[2] ? 3 : s.peak > c[1] ? 2 : s.peak > c[0] ? 1 : 0));
  }

  return { rng, normal, poisson, gamma, negbin, binom, lognormal, pnorm, qnorm, mean, sd, loggam,
           NOUF, scenario, noufLogMu, delayProb, injectSeries,
           pointSource, changeMu,
           waveSeries, waveCuts, waveF, waveShape, waveG, WAVE_P, sirSeries, seasonPool, trueCuts, trueLevels, LEVELS };
})();
if (typeof module !== 'undefined') module.exports = SIMCORE;
