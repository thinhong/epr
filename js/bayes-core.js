/* ============================================================
   bayes-core.js: shared pieces for the figures of bayes.qmd.
   The numbers: the negative binomial distribution and its
   quantile, as in R's dnbinom() and qnbinom().
   The words: each figure is drawn in the language of the page
   and drawn again when the reader switches (epr:lang).
   The card: the strip of three numbers above a plot, and the
   timeline under it. A drag on the plot, the slider, the arrows
   and Play all move one number (the week), and the plot is drawn
   from that number alone, so every move is smooth and can be
   stopped or turned back anywhere.
   The chapter also loads viz-kit.js (card) and cusum-core.js
   (redrawing when the width changes).
   ============================================================ */

const BAYES = (function () {
  /* ---- the negative binomial ------------------------------------ */
  // pmf over 0..kMax for size r and probability p, by the recursion
  // P(0) = p^r,  P(k) = P(k-1) (k - 1 + r)/k (1 - p)
  function nbPmf(r, p, kMax) {
    const out = [Math.pow(p, r)];
    for (let k = 1; k <= kMax; k++) out.push(out[k - 1] * (k - 1 + r) / k * (1 - p));
    return out;
  }

  // smallest k with P(Y <= k) >= level
  function quantile(pmf, level) {
    let c = 0;
    for (let k = 0; k < pmf.length; k++) { c += pmf[k]; if (c >= level) return k; }
    return pmf.length - 1;
  }

  const upTo = (pmf, k) => pmf.slice(0, k + 1).reduce((s, v) => s + v, 0);         // P(Y <= k)

  // quantile q of a gamma with shape a and rate b (as qgamma): bisection on the
  // series for the incomplete gamma function. Fast enough for a few dozen calls.
  function gammaQ(q, a, b) {
    const lg = lgamma(a);
    const cdf = x => {                                     // P(X <= x) for shape a, rate 1
      let term = 1 / a, sum = term;
      for (let n = 1; n < 2000 && term > sum * 1e-12; n++) { term *= x / (a + n); sum += term; }
      return sum * Math.exp(-x + a * Math.log(x) - lg);
    };
    let lo = 1e-9, hi = a + 12 * Math.sqrt(a) + 12;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (cdf(m) < q) lo = m; else hi = m; }
    return (lo + hi) / 2 / b;
  }
  function lgamma(z) {                                     // Stirling's series, after shifting z above 8
    let s = 0;
    while (z < 8) { s -= Math.log(z); z += 1; }
    const i = 1 / (z * z);
    return s + (z - 0.5) * Math.log(z) - z + 0.5 * Math.log(2 * Math.PI) + (1 / 12 - i * (1 / 360 - i / 1260)) / z;
  }

  /* ---- language --------------------------------------------------- */
  const root = document.documentElement;
  const lang = () => (root.getAttribute('data-lang') === 'vi' ? 'vi' : 'en');

  // 1234.5 -> "1,234.5" in English, "1.234,5" in Vietnamese
  function num(v, dp = 0) {
    const s = Math.abs(v).toFixed(dp).split('.');
    const vi = lang() === 'vi';
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, vi ? '.' : ',');
    return (v < 0 ? '\u2212' : '') + s.join(vi ? ',' : '.');
  }

  const WORDS = {
    en: { play: 'Play', pause: 'Pause', back: 'Previous week', on: 'Next week', week: 'Week' },
    vi: { play: 'Chạy', pause: 'Dừng', back: 'Tuần trước', on: 'Tuần sau', week: 'Tuần' }
  };

  /* figure(mount, draw): check that the scripts arrived, then call
     draw(el) now and again whenever the language changes. draw may
     return a function that stops what is still moving. */
  function figure(mount, draw) {
    const el = document.querySelector(mount);
    if (!el) return;
    const missing = [];
    if (typeof d3 === 'undefined') missing.push('d3');
    if (typeof VIZ === 'undefined') missing.push('viz-kit.js');
    if (typeof CUSUM === 'undefined') missing.push('cusum-core.js');
    if (missing.length) {
      el.innerHTML = '<div class="viz-missing">Figure did not load. Not available: <b>' +
        missing.join('</b>, <b>') + '</b>. Check the script list at the end of the chapter.</div>';
      return;
    }
    let shown = lang(), stop = null;
    el.classList.add('bayes-fig');
    stop = draw(el);
    document.addEventListener('epr:lang', () => {
      if (lang() === shown) return;
      shown = lang();
      if (stop) stop();
      stop = draw(el);
    });
  }

  /* ---- drawing ------------------------------------------------------ */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };

  // a bar that stands on y0, with round upper corners
  function bar(x, y, w, y0, r = 3) {
    const h = y0 - y, q = Math.min(r, w / 2, h);
    if (h < 0.05) return '';
    return `M${x},${y0}V${y + q}Q${x},${y} ${x + q},${y}H${x + w - q}Q${x + w},${y} ${x + w},${y + q}V${y0}Z`;
  }

  /* Short helpers bound to one group: text(class, x, y, string), line(class, x1, x2, y1, y2), path(class, d). */
  const pen = g => ({
    text: (cls, x, y, s) => g.append('text').attr('class', cls).attr('x', x).attr('y', y).text(s == null ? '' : s),
    line: (cls, x1, x2, y1, y2) => g.append('line').attr('class', cls).attr('x1', x1).attr('x2', x2).attr('y1', y1).attr('y2', y2),
    path: (cls, d) => g.append('path').attr('class', cls).attr('d', d || null),
    group: cls => g.append('g').attr('class', cls || null)
  });

  let clips = 0;
  // keep a group that moves inside x1..x2
  function clip(svg, g, x1, x2, h) {
    const id = `bayes-clip-${++clips}`;
    svg.append('clipPath').attr('id', id).append('rect').attr('x', x1).attr('width', x2 - x1).attr('y', 0).attr('height', h);
    g.attr('clip-path', `url(#${id})`);
  }

  /* ---- the strip above a plot ---------------------------------------
     Three numbers, each with its name and where it comes from.
     set([{ k: name, v: number, u: unit, s: working, c: class }, ...]) */
  function strip(el) {
    const box = el.append('div').attr('class', 'bayes-strip'), cells = [];
    return function set(items) {
      items.forEach((d, i) => {
        if (!cells[i]) {
          const c = box.append('div').attr('class', 'cell');
          cells[i] = { c, k: c.append('span').attr('class', 'k'), v: c.append('span').attr('class', 'v'), s: c.append('span').attr('class', 's'), last: {} };
          cells[i].n = cells[i].v.append('b');
          cells[i].u = cells[i].v.append('i');
        }
        const m = cells[i], put = (key, fn) => { if (m.last[key] !== d[key]) { m.last[key] = d[key]; fn(d[key] || ''); } };
        put('c', v => m.c.attr('class', ('cell ' + v).trim()));
        put('k', v => m.k.html(v));
        put('v', v => m.n.text(v));
        put('u', v => m.u.text(v));
        put('s', v => m.s.html(v));
      });
    };
  }

  /* ---- the timeline under a plot -------------------------------------
     o: { min, max, at: first week shown, marks: weeks to mark on the track,
          speed: [ms to move one week, ms to rest there] while it plays,
          from: the week from which the first press of Play starts,
          say(w): the words for a screen reader,
          draw(pos): draw the plot at pos, which may lie between two weeks,
          week(w): the nearest whole week has changed }
     Returns { pos, to(v), put(v), stop }. */
  const ICON = {
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2.6v10.8a.7.7 0 0 0 1.07.6l8.3-5.4a.7.7 0 0 0 0-1.2L6.07 2A.7.7 0 0 0 5 2.6z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h2.6v11H4zM9.4 2.5H12v11H9.4z"/></svg>',
    back: '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="ln" d="M10 3 5 8l5 5"/></svg>',
    on: '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="ln" d="m6 3 5 5-5 5"/></svg>'
  };
  function timeline(el, o) {
    const T = WORDS[lang()], row = el.append('div').attr('class', 'bayes-time');
    const button = (cls, icon, name) => row.append('button').attr('type', 'button').attr('class', cls).attr('aria-label', name).attr('title', name).html(icon);
    const play = button('bt-play', ICON.play, T.play), back = button('bt-step', ICON.back, T.back);
    const track = row.append('div').attr('class', 'bt-track'), on = button('bt-step', ICON.on, T.on);
    const at = w => (w - o.min) / (o.max - o.min);
    (o.marks || []).forEach(w => track.append('span').attr('class', 'bt-mark').style('--f', at(w)));
    const input = track.append('input').attr('type', 'range').attr('min', o.min).attr('max', o.max).attr('step', 1).attr('aria-label', T.week);

    let pos = o.at, goal = o.at, near = null, raf = 0, timer = 0, playing = false, from = o.from;
    const [move, rest] = o.speed || [640, 420];
    function thumb() {                                     // the slider shows where the plot is going
      input.property('value', goal).style('--p', at(goal) * 100 + '%').attr('aria-valuetext', o.say(goal));
      back.property('disabled', goal <= o.min);
      on.property('disabled', goal >= o.max);
    }
    function put(v) {
      pos = clamp(v, o.min, o.max);
      const w = Math.round(pos);
      if (w !== near) { near = w; o.week(w); }
      o.draw(pos);
    }
    function to(v, ms, done) {
      cancelAnimationFrame(raf);
      from = null;                                         // the reader has moved: Play goes on from there
      goal = clamp(Math.round(v), o.min, o.max);
      thumb();
      const a = pos, d = goal - a, len = VIZ.dur(ms || Math.min(900, 380 + 70 * Math.abs(d))), t0 = performance.now();
      if (!len || !d) { put(goal); if (done) done(); return; }
      raf = requestAnimationFrame(function tick(t) {
        const k = clamp((t - t0) / len, 0, 1);
        put(k < 1 ? a + d * d3.easeCubicOut(k) : goal);
        if (k < 1) raf = requestAnimationFrame(tick); else if (done) done();
      });
    }
    function stop() {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      if (!playing) return;
      playing = false;
      play.html(ICON.play).attr('aria-label', T.play).attr('title', T.play);
    }
    function start() {
      playing = true;
      play.html(ICON.pause).attr('aria-label', T.pause).attr('title', T.pause);
      const next = () => {
        if (!playing) return;
        if (goal >= o.max) { stop(); return; }
        to(goal + 1, move, () => { timer = setTimeout(next, rest); });
      };
      const back = goal >= o.max ? o.min : from;
      if (back != null) to(back, 700, () => { timer = setTimeout(next, rest); }); else next();
    }
    play.on('click', () => (playing ? (stop(), to(goal)) : start()));
    back.on('click', () => { stop(); to(goal - 1); });
    on.on('click', () => { stop(); to(goal + 1); });
    input.on('input', function () { stop(); to(+this.value, 240); });
    // stop when the figure leaves the screen
    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(e => { if (playing && !e[e.length - 1].isIntersecting) { stop(); to(goal, 1); } }).observe(row.node());
    }
    thumb();
    return { pos: () => pos, to(v, ms) { stop(); to(v, ms); }, put(v) { stop(); goal = clamp(Math.round(v), o.min, o.max); thumb(); put(v); }, stop, again: () => { near = null; put(pos); } };
  }

  /* Drag the plot sideways to move through the weeks, with a mouse or a finger
     (the page still scrolls up and down). A short flick carries on a little.
     A click or a tap on a week goes to that week.
     o: { step(): px a week, weekAt(px): week under the pointer, or null } */
  function drag(svg, line, o) {
    const node = svg.node();
    let d = null, raf = 0;
    svg.on('pointerdown.drag', ev => {
      if (ev.button) return;
      line.stop();
      d = { id: ev.pointerId, x: ev.clientX, pos: line.pos(), moved: false, trail: [[ev.timeStamp, ev.clientX]] };
    }).on('pointermove.drag', ev => {
      if (!d || ev.pointerId !== d.id) return;
      if (!d.moved) {
        if (Math.abs(ev.clientX - d.x) < 5) return;
        d.moved = true;
        d.x = ev.clientX;
        node.setPointerCapture(ev.pointerId);
        svg.classed('is-drag', true);
      }
      d.now = ev.clientX;
      d.trail.push([ev.timeStamp, ev.clientX]);
      if (d.trail.length > 6) d.trail.shift();
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (d && d.moved) line.put(d.pos - (d.now - d.x) / o.step()); });
    });
    const end = ev => {
      if (!d || ev.pointerId !== d.id) return;
      const g = d;
      d = null;
      svg.classed('is-drag', false);
      if (g.moved) {
        const a = g.trail[0], b = g.trail[g.trail.length - 1], late = ev.timeStamp - b[0] > 80;
        const speed = late || b[0] === a[0] ? 0 : (b[1] - a[1]) / (b[0] - a[0]);                       // px per ms
        line.to(g.pos - ((g.now - g.x) + speed * 120) / o.step());
      } else {
        const w = ev.type === 'pointerup' ? o.weekAt(ev.clientX - node.getBoundingClientRect().left) : null;
        line.to(w == null ? line.pos() : w);
      }
    };
    svg.on('pointerup.drag', end).on('pointercancel.drag', end);
  }

  // frames: name -> (svg, W) => draws the static frame of that figure for the PDF
  return { nbPmf, quantile, upTo, gammaQ, lang, num, figure, clamp, mix, ease, bar, pen, clip, strip, timeline, drag, frames: {} };
})();
