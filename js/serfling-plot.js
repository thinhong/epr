/* ============================================================
   serfling-plot.js: the parts that the three Serfling figures share.
   heading()  the name of a plot with its key, on one line or, on a
              phone, with the key on a line of its own
   past()     the past years, one narrow column a week: the weeks left
              out are amber, and the baseline runs through the others
   year()     1969/70 week by week, with the baseline and the threshold
   Everything is drawn in pixels of the real width, and all words come
   from the figure that calls. Loads after d3, bayes-core and
   serfling-core.
   ============================================================ */

const SERFPLOT = (function () {
  const { PAST, N, CDC, SEASONS } = SERF;
  const L = 42, R = 3;                                      // room for the case axis on the left, and the right edge

  // move marks to new values, all attributes of a mark in one transition
  const glide = (list, to, ms) => list.forEach(e => {
    const m = ms ? e.transition().duration(ms).ease(d3.easeCubicOut) : e.interrupt();
    Object.entries(to).forEach(([name, value]) => m.attr(name, value));
  });

  // the width of the longest of some words, set in a class of the figure
  function widest(g, cls, words) {
    const t = g.append('text').attr('class', cls), w = d3.max(words, s => t.text(s).node().getComputedTextLength());
    t.remove();
    return w;
  }

  /* items: [class, words], a line for a class that starts with s, else a swatch */
  function heading(g, W, y, name, soft, items) {
    const p = BAYES.pen(g), small = W < 520, yk = y + (small ? 20 : 0), t = p.text('b-head', 0, y, name);
    if (soft) t.append('tspan').attr('class', 'b-sub').attr('dx', 8).text(soft);
    const marks = items.map(([cls, s]) => ({ cls, t: p.text('b-sub is-key', 0, yk, s) }));
    marks.forEach(m => { m.w = (m.cls[0] === 's' ? 23 : 15) + m.t.node().getComputedTextLength(); });
    let x = small ? 0 : W - d3.sum(marks, m => m.w) - 15 * (marks.length - 1);
    marks.forEach(m => {
      if (m.cls[0] === 's') p.line(m.cls, x, x + 17, yk - 4.5, yk - 4.5);
      else g.append('rect').attr('class', m.cls).attr('x', x).attr('y', yk - 10).attr('width', 10).attr('height', 11).attr('rx', 2);
      m.t.attr('x', x + (m.cls[0] === 's' ? 23 : 15));
      x += m.w + (small ? 12 : 15);
    });
  }

  /* The past years. o: { W, top, h, last: the last week on the axis, cut(v): words for the cut line }
     fit(f, ms) shows a fit from serfling-core.js. */
  function past(g, o) {
    const p = BAYES.pen(g), small = o.W < 520, xr = o.W - R, end = o.top + o.h, step = (xr - L) / o.last, MAX = 1750;
    const x = t => L + (t - 1) * step, y = v => end - v / MAX * o.h;                     // x: left edge of week t
    const years = SEASONS.filter(s => s.from <= o.last);
    [0, 500, 1000, 1500].forEach(v => {
      p.line(v ? 'b-grid' : 'b-base', L, xr, y(v), y(v));
      p.text('b-tick is-y', L - 6, y(v) + 4, BAYES.num(v));
    });
    years.forEach((s, i) => {
      if (i) p.line('b-grid is-year', x(s.from), x(s.from), o.top, end + 6);
      if (step * 52 < 41 && (years.length - i) % 2 === 0) return;                        // a very narrow phone: every other year
      p.text('b-tick', (x(s.from) + x(s.to + 1)) / 2, end + 18, small ? s.name.replace('19', '') : s.name);
    });
    const kept = p.path('s-area'), left = p.path('s-area is-left'), base = [p.path('s-halo'), p.path('s-base')];
    const mid = (x(SEASONS[2].from) + x(SEASONS[3].from)) / 2, cut = p.line('s-cut', L, x(PAST + 1), 0, 0), name = p.text('b-label is-event is-mid is-halo', mid, 0);

    // the outline of the weeks that are kept (or left out), without gaps between neighbours
    function area(keep) {
      let d = '', open = false;
      for (let t = 1; t <= PAST; t++) {
        const on = keep(SERF.y(t));
        if (on) { if (!open) d += `M${x(t).toFixed(2)},${end}`; d += `V${y(SERF.y(t)).toFixed(2)}H${x(t + 1).toFixed(2)}`; }
        if (open && !on) d += `V${end}Z`;
        open = on;
      }
      return open ? d + `V${end}Z` : d;
    }
    const line = d3.line();
    return {
      x, y, step, end,
      at: px => BAYES.clamp(Math.floor((px - L) / step) + 1, 1, o.last),
      fit(f, ms) {
        kept.attr('d', area(v => v <= f.cut));
        left.attr('d', area(v => v > f.cut));
        glide(base, { d: line(d3.range(0.5, o.last + 1, 4).concat(o.last + 0.5).map(t => [x(t + 0.5), y(f.base(t))])) }, ms);
        const on = isFinite(f.cut), c = y(on ? f.cut : MAX);
        glide([cut], { y1: c, y2: c }, ms);
        glide([name], { y: c - 6 }, ms);
        cut.classed('is-off', !on);
        name.classed('is-off', !on).text(on ? o.cut(BAYES.num(Math.round(f.cut)), small) : '');
      },
      // the name of the cut line gives way to a number at X
      clear(X) { name.classed('is-off', Math.abs(X - mid) < name.node().getComputedTextLength() / 2 + 20); }
    };
  }

  /* The year 1969/70. o: { W, top, h, max, R: right edge, unit: the word week }
     Draws the axes and returns the scales, the path of a bar or a line, and tick() and cdc(). */
  function year(g, o) {
    const p = BAYES.pen(g), small = o.W < 520, xr = o.R || o.W - R, end = o.top + o.h, step = (xr - L) / (N - PAST), bw = step * 0.74;
    const x = t => L + (t - PAST - 0.5) * step, y = v => end - v / o.max * o.h;          // x: the middle of week t
    d3.range(0, o.max + 1, 200).forEach(v => {
      p.line(v ? 'b-grid' : 'b-base', L, xr, y(v), y(v));
      p.text('b-tick is-y', L - 6, y(v) + 4, BAYES.num(v));
    });
    p.text('b-tick is-unit', 0, end + 18, o.unit);
    const marks = small ? [[1969, 40], [1969, 50], [1970, 10], [1970, 20], [1970, 30]]
      : [[1969, 40], [1969, 45], [1969, 50], [1970, 5], [1970, 10], [1970, 15], [1970, 20], [1970, 25], [1970, 30]];
    const ticks = marks.map(([a, w]) => ({ t: SERF.at(a, w), el: p.text('b-tick', x(SERF.at(a, w)), end + 18, w) }));
    const now = p.text('b-tick is-now', 0, end + 18), ny = x(CDC.from) - step / 2;       // ny: new year
    p.line('b-grid is-year', ny, ny, end + 23, end + 37);
    p.text('b-tick is-end', ny - 6, end + 35, 1969);
    p.text('b-tick is-unit', ny + 6, end + 35, 1970);
    return {
      x, y, step, bw, xr,
      bar: (t, v) => BAYES.bar(x(t) - bw / 2, y(v), bw, end, 2),
      line: f => d3.line()(d3.range(PAST + 0.5, N + 0.6, 1).map(t => [x(t), y(f(t))])),
      // the number of the chosen week on the axis; the round numbers beside it give way
      tick(t) {
        now.attr('x', x(t)).text(SERF.when(Math.round(t)).week);
        ticks.forEach(k => k.el.classed('is-off', Math.abs(x(k.t) - x(t)) < 22));
      },
      // the epidemic that the CDC reported, as a bracket over its weeks
      cdc(words) {
        const a = x(CDC.from) - step / 2, b = x(CDC.to) + step / 2, yb = o.top - 5;
        p.path('s-bracket', `M${a},${yb + 5}V${yb}H${b}V${yb + 5}`);
        p.text('b-sub is-mid', (a + b) / 2, yb - 6, words);
      }
    };
  }
  return { L, glide, widest, heading, past, year };
})();
