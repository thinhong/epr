/* ============================================================
   farrington-plot.js: the parts that the Farrington figures share.
   heading()  the name of a plot with its key, on one line or, on a
              phone, with the key on a line of its own
   axis()     grid lines and the numbers of the case axis
   outline()  weekly counts as one shape, without gaps between weeks
   steps()    a value for each week as a line with steps
   Everything is drawn in pixels of the real width, and all words come
   from the figure that calls. Loads after d3 and bayes-core.
   ============================================================ */

const FARRPLOT = (function () {
  // the width of the longest of some words, set in a class of the figure
  function widest(g, cls, words) {
    const t = g.append('text').attr('class', cls), w = d3.max(words, s => t.text(s).node().getComputedTextLength());
    t.remove();
    return w;
  }

  /* items: [class, words]. A class that starts with f is drawn as a line, any other as a swatch. */
  function heading(g, W, y, name, items) {
    const p = BAYES.pen(g), small = W < 520, yk = y + (small ? 20 : 0);
    p.text('b-head', 0, y, name);
    const marks = items.map(([cls, s]) => ({ cls, line: cls[0] === 'f', t: p.text('b-sub is-key', 0, yk, s) }));
    marks.forEach(m => { m.w = (m.line ? 23 : 15) + m.t.node().getComputedTextLength(); });
    let x = small ? 0 : W - d3.sum(marks, m => m.w) - 15 * (marks.length - 1);
    marks.forEach(m => {
      if (m.line) p.line(m.cls, x, x + 17, yk - 4.5, yk - 4.5);
      else g.append('rect').attr('class', m.cls).attr('x', x).attr('y', yk - 10).attr('width', 10).attr('height', 11).attr('rx', 2);
      m.t.attr('x', x + (m.line ? 23 : 15));
      x += m.w + (small ? 12 : 15);
    });
  }

  function axis(g, x1, x2, y, ticks) {
    const p = BAYES.pen(g);
    ticks.forEach(v => {
      p.line(v ? 'b-grid' : 'b-base', x1, x2, y(v), y(v));
      p.text('b-tick is-y', x1 - 6, y(v) + 4, v);
    });
  }

  // weeks a to b; x(r) is the middle of week r and step the width of a week
  function outline(a, b, value, x, y, step) {
    let d = `M${(x(a) - step / 2).toFixed(2)},${y(0)}`;
    for (let r = a; r <= b; r++) d += `V${y(value(r)).toFixed(2)}H${(x(r) + step / 2).toFixed(2)}`;
    return d + `V${y(0)}Z`;
  }

  const steps = (a, b, value, x, y, step) => {
    let d = '';
    for (let r = a; r <= b; r++) d += `${r > a ? 'V' : `M${(x(r) - step / 2).toFixed(2)},`}${y(value(r)).toFixed(2)}H${(x(r) + step / 2).toFixed(2)}`;
    return d;
  };
  return { widest, heading, axis, outline, steps };
})();
