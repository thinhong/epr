// Static frames of the three Serfling figures for the Vietnamese PDF.
// Run from the project root, with the Deno that comes with Quarto:
//   quarto run print/figures/serfling.ts
// Data and method come from js/serfling-core.js, the file behind the web figures, so both always show
// the same numbers. Run it again after a change there. It writes serfling-baseline.vi.svg,
// serfling-watch.vi.svg and serfling-cut.vi.svg next to this file.
//
// Drawn for paper: 1 unit is 1 pt and the width is the text width of the PDF (146 mm). Nothing can be
// pressed on paper, so what the web page shows on a click is printed: the sum for week 1 of 1970, the
// threshold worked out for that week, and three settings of the slider. Every colour has a second cue
// (line type, dot, label, or a darker tone), so the figures still work in black and white.

// deno-lint-ignore-file no-explicit-any
const SERF: any = new Function(Deno.readTextFileSync("js/serfling-core.js") + "\nreturn SERF;")();
const { PAST, N, CDC, SEASONS, Z } = SERF;
const fit = SERF.fit(0.15), year = SERF.monitor(fit), WEEK1 = CDC.from;      // 15% left out; week 1 of 1970

const W = 414;
const C = {
  head: "#002147", ink2: "#42566b", muted: "#647587", rule: "#cfe0f2", grid: "#e3edf9", edge: "#a9bfd8", next: "#f1f6fd",
  bar: "#bfd2ea", teal: "#0E9AAB", tealInk: "#0A6E7D", tealPale: "#d3ecef", cobaltTint: "#a4b8e9", column: "#d9e1f6",
  band: "#e6f0fb", red: "#E0574E", redInk: "#C1343F", redPale: "#eca29d", amber: "#E0960A", amberInk: "#9A5B00",
};

const r2 = (v: number) => Math.round(v * 100) / 100;
const vi = (v: number, dp = 0) => {                                  // 1234.5 -> 1.234,5 (− for a minus)
  const [a, b] = Math.abs(v).toFixed(dp).split(".");
  return (v < 0 ? "\u2212" : "") + a.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (b ? "," + b : "");
};
const range = (a: number, b: number, by = 1) => Array.from({ length: Math.ceil((b - a) / by - 1e-9) }, (_, i) => a + i * by);
type Attrs = Record<string, string | number>;
const tag = (name: string, a: Attrs, body = "") => {
  const s = Object.entries(a).map(([k, v]) => ` ${k}="${typeof v === "number" ? r2(v) : v}"`).join("");
  return body ? `<${name}${s}>${body}</${name}>` : `<${name}${s}/>`;
};
const rect = (x: number, y: number, width: number, height: number, fill: string, a: Attrs = {}) =>
  tag("rect", { x, y, width, height, fill, ...a });
const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, a: Attrs = {}) =>
  tag("line", { x1, y1, x2, y2, stroke, "stroke-width": 0.6, ...a });
const path = (d: string, stroke: string, a: Attrs = {}) => tag("path", { d, fill: "none", stroke, "stroke-width": 1, ...a });
const curve = (pts: number[][]) => pts.map((p, i) => `${i ? "L" : "M"}${r2(p[0])},${r2(p[1])}`).join("");
// Text: y is the baseline. halo: a white rim, for labels that cross a line.
const text = (x: number, y: number, s: string, a: Attrs & { halo?: boolean } = {}) => {
  const { halo, ...rest } = a;
  const base = { x, y, "font-size": 7.8, fill: C.muted, ...rest };
  return (halo ? tag("text", { ...base, stroke: "#fff", "stroke-width": 2.6, "stroke-linejoin": "round" }, s) : "") + tag("text", base, s);
};
const lines = (x: number, y: number, rows: string[], a: Attrs & { halo?: boolean } = {}, by = 9.8) => rows.map((s, i) => text(x, y + i * by, s, a)).join("");
const dot = (cx: number, cy: number, r: number, a: Attrs) => tag("circle", { cx, cy, r, ...a });
const knob = (x: number, y: number, stroke = C.tealInk) => dot(x, y, 2.1, { fill: "#fff", stroke, "stroke-width": 1.2 });
const bold = { "font-weight": 600 };
const end = { "text-anchor": "end" }, middle = { "text-anchor": "middle" };
const DOTTED = { "stroke-dasharray": "0.1 2.6", "stroke-linecap": "round" }, DASHED = { "stroke-dasharray": "3.4 1.8" };
const title = (x: number, y: number, letter: string, s: string) => text(x, y, `${letter}\u2002${s}`, { ...bold, "font-size": 8.8, fill: C.head });
// an arrow from a label to its mark
const arrow = (x1: number, y1: number, x2: number, y2: number, colour = C.head) => {
  const u = Math.hypot(x2 - x1, y2 - y1), a = (x2 - x1) / u, b = (y2 - y1) / u, p = (k: number, m: number) => `${r2(x2 - a * k - b * m)},${r2(y2 - b * k + a * m)}`;
  return line(x1, y1, x2 - a * 3, y2 - b * 3, colour, { "stroke-width": 0.7 }) + tag("path", { d: `M${r2(x2)},${r2(y2)}L${p(4.2, 1.7)}L${p(4.2, -1.7)}Z`, fill: colour });
};

function save(name: string, height: number, parts: string[]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}pt" height="${r2(height)}pt" viewBox="0 0 ${W} ${r2(height)}" ` +
    `font-family="Inter, sans-serif">\n${parts.join("\n")}\n</svg>\n`;
  Deno.writeTextFileSync(`print/figures/${name}.svg`, svg);
  console.log(`print/figures/${name}.svg`);
}

// The past years: axis, weeks kept and left out, the cut line and the baseline. last: the last week on the axis.
function past(out: string[], o: { l: number; r: number; top: number; h: number; last: number; f: any; years: boolean }) {
  const step = (o.r - o.l) / o.last, bottom = o.top + o.h, MAX = 1750, x = (t: number) => o.l + (t - 1) * step, y = (v: number) => bottom - v / MAX * o.h;
  for (const v of [0, 500, 1000, 1500]) out.push(line(o.l, y(v), o.r, y(v), v ? C.grid : C.rule), text(o.l - 5, y(v) + 2.8, vi(v), end));
  SEASONS.forEach((s: any, i: number) => {
    if (s.from > o.last) return;
    if (i) out.push(line(x(s.from), o.top, x(s.from), bottom + 3, C.rule));
    if (o.years) out.push(text((x(s.from) + x(s.to + 1)) / 2, bottom + 11, s.name, middle));
  });
  // one outline for each run of weeks, so that no gaps show between neighbours
  const area = (keep: (v: number) => boolean) => {
    let d = "", open = false;
    for (let t = 1; t <= PAST + 1; t++) {
      const on = t <= PAST && keep(SERF.y(t));
      if (on) { if (!open) d += `M${r2(x(t))},${r2(bottom)}`; d += `V${r2(y(SERF.y(t)))}H${r2(x(t + 1))}`; }
      if (open && !on) d += `V${r2(bottom)}Z`;
      open = on;
    }
    return d;
  };
  out.push(path(area((v) => v <= o.f.cut), "none", { fill: C.bar }));
  if (o.f.left) out.push(path(area((v) => v > o.f.cut), "none", { fill: C.amber }));
  const b = curve(range(0.5, o.last + 0.9, 2).concat(o.last + 0.5).map((t) => [x(t + 0.5), y(o.f.base(t))]));
  out.push(path(b, "#fff", { "stroke-width": 2.6 }), path(b, C.teal, { "stroke-width": 1.3 }));
  if (o.f.left) out.push(line(o.l, y(o.f.cut), x(PAST + 1), y(o.f.cut), C.amberInk, { "stroke-dasharray": "2.6 1.6", "stroke-width": 0.8 }));
  return { x, y, step, bottom };
}

// The year 1969/70: axis, bars, baseline and threshold. A week above the threshold has a dot.
function monitor(out: string[], o: { l: number; r: number; top: number; h: number; max: number; ticks: number[]; f: any; m: any; band?: boolean }) {
  const step = (o.r - o.l) / (N - PAST), bottom = o.top + o.h, x = (t: number) => o.l + (t - PAST - 0.5) * step, y = (v: number) => bottom - v / o.max * o.h;
  const e1 = x(CDC.from) - step / 2, e2 = x(CDC.to) + step / 2;
  if (o.band) out.push(rect(e1, o.top, e2 - e1, o.h, C.band));
  for (const v of o.ticks) out.push(line(o.l, y(v), o.r, y(v), v ? C.grid : C.rule), text(o.l - 5, y(v) + 2.8, vi(v), end));
  o.m.weeks.forEach((w: any) => out.push(rect(x(w.t) - step * 0.38, y(w.y), step * 0.76, bottom - y(w.y), w.over ? C.red : C.cobaltTint)));
  const c = (fn: (t: number) => number) => curve(range(PAST + 0.5, N + 0.6).map((t) => [x(t), y(fn(t))]));
  out.push(path(c(o.f.base), "#fff", { "stroke-width": 2.6 }), path(c(o.f.base), C.teal, { "stroke-width": 1.3 }),
    path(c(o.f.limit), "#fff", { "stroke-width": 2.4 }), path(c(o.f.limit), C.redInk, { ...DASHED, "stroke-width": 1.1 }));
  o.m.weeks.forEach((w: any) => { if (w.over) out.push(dot(x(w.t), y(w.y) - 2.6, 1, { fill: C.redInk })); });
  return {
    x, y, step, bottom, e1, e2,
    axis() {                                                         // the numbers of the weeks, and the two years under them
      out.push(text(o.l - 5, bottom + 11, "tuần", end));
      for (const [a, k] of [[1969, 40], [1969, 50], [1970, 1], [1970, 10], [1970, 20], [1970, 30]]) out.push(text(x(SERF.at(a, k)), bottom + 11, String(k), k === 1 ? { ...middle, ...bold, fill: C.head } : middle));
      out.push(line(e1, bottom + 15, e1, bottom + 23, C.rule), text(e1 - 4, bottom + 22, "1969", end), text(e1 + 4, bottom + 22, "1970"));
    },
    cdc() {                                                          // the epidemic that the CDC reported, as a bracket over its weeks
      out.push(path(`M${r2(e1)},${r2(o.top - 1)}v-3H${r2(e2)}v3`, C.ink2, { "stroke-width": 0.8 }), text((e1 + e2) / 2, o.top - 7.5, "đợt dịch theo CDC", { ...middle, fill: C.ink2 }));
    },
  };
}

// ---- Figure 1: the two parts of the baseline, and the data behind it --------------------------------
{
  const out: string[] = [], T = WEEK1, [b0, b1, b2, b3] = fit.b;
  const a = +fit.trend(T).toFixed(1), s = +fit.season(T).toFixed(1);                     // rounded first, so the printed sum adds up
  const pw = 114, ph = 58, top = 45, gap = (W - 3 * pw) / 2, LOW = [335, -125, 335], TICKS = [[400, 500], [-100, 0, 100], [400, 500]];
  const names = ["Xu hướng", "Thành phần theo mùa", "Mức nền"];
  const sums = [`${vi(b0, 1)} \u2212 ${vi(Math.abs(b1), 3)} × ${T} = `, `${vi(b2, 1)} sin θ \u2212 ${vi(Math.abs(b3), 1)} cos θ = `, `${vi(a, 1)} + ${vi(s, 1)} = `];
  out.push(title(0, 8, "a", "Mức nền của tuần 1 năm 1970 là tổng của hai phần"));
  [0, 1, 2].forEach((i) => {
    const x0 = i * (pw + gap), l = x0 + 22, r = x0 + pw, x = (t: number) => l + (t - 0.5) / N * (r - l), y = (v: number) => top + ph - (v - LOW[i]) / 250 * ph;
    const wave = (fn: (t: number) => number) => curve(range(0.5, N + 0.6, 2).map((t) => [x(t), y(fn(t))]));
    out.push(text(x0, 25, names[i], { ...bold, "font-size": 8.4, fill: C.head }),
      text(x0, 36, sums[i] + `<tspan font-weight="600" fill="${i === 2 ? C.tealInk : C.head}">${vi([a, s, a + s][i], 1)}</tspan>`, { fill: C.ink2 }));
    out.push(rect(x(T) - 1.6, top, 3.2, ph, C.column));
    TICKS[i].forEach((v) => out.push(line(l, y(v), r, y(v), v ? C.grid : C.edge), text(l - 4, y(v) + 2.8, (i === 1 && v > 0 ? "+" : "") + vi(v), end)));
    if (i !== 1) out.push(path(wave(fit.trend), C.tealInk, { ...DOTTED, "stroke-width": i ? 1.1 : 1.3 }));
    if (i) out.push(path(wave(i === 1 ? fit.season : fit.base), C.teal, { "stroke-width": 1.3 }));
    // the season of week 1, as long in the second chart as above the trend in the third
    const from = i === 1 ? 0 : fit.trend(T), to = i === 1 ? fit.season(T) : i ? fit.base(T) : from;
    if (i) out.push(line(x(T), y(from), x(T), y(to), C.tealInk, { "stroke-width": 2 }));
    out.push(knob(x(T), y(to)), text(l, top + ph + 10, "1964"), text(r, top + ph + 10, "1970", end));
    if (i < 2) out.push(text(x0 + pw + gap / 2, top + ph / 2 + 5, i ? "=" : "+", { ...middle, "font-size": 15, fill: C.head }));
  });

  const top2 = 149, next = SEASONS[5];
  out.push(title(0, top2 - 13, "b", "Số ca tử vong mỗi tuần và mức nền"));
  const region = out.length;
  const P = past(out, { l: 27, r: W, top: top2, h: 104, last: N, f: fit, years: true });
  out.splice(region, 0, rect(P.x(next.from), top2, W - P.x(next.from), 104, C.next));
  const mid = (P.x(SEASONS[2].from) + P.x(SEASONS[3].from)) / 2, peak = (i: number) => range(SEASONS[i].from, SEASONS[i].to + 1).reduce((p, t) => (SERF.y(t) > SERF.y(p) ? t : p));
  out.push(lines(mid, P.y(fit.cut) - 14, [`loại ${fit.left} tuần`, `có trên ${vi(fit.cut)} ca`], { ...middle, ...bold, fill: C.amberInk }),
    text(mid, P.y(170), `giữ lại ${fit.n} tuần`, { ...middle, fill: C.ink2 }),
    lines((P.x(next.from) + W) / 2, P.y(fit.base(WEEK1)) - 26, ["mức nền kéo dài", "sang năm cần", "theo dõi"], { ...middle, fill: C.tealInk }));
  for (const i of [3, 4]) out.push(text(P.x(peak(i)) + 5, P.y(SERF.y(peak(i))) + 6, `${vi(SERF.y(peak(i)))} ca`, { fill: C.amberInk }));
  out.push(knob(P.x(WEEK1 + 0.5), P.y(fit.base(WEEK1))));
  save("serfling-baseline.vi", top2 + 104 + 13, out);
}

// ---- Figure 2: step 3 for one week, and step 4 for the whole year ------------------------------------
{
  const out: string[] = [], top = 40, h = 160, bottom = top + h, m = fit.base(WEEK1), s = fit.err(WEEK1), U = fit.limit(WEEK1), now = SERF.y(WEEK1);
  // the normal curve of week 1 on its side, on an axis of its own
  const lo = 350, hi = 725, x0 = 24, wide = 53, r = 130, y = (v: number) => bottom - (v - lo) / (hi - lo) * h;
  const at = (z: number) => [x0 + wide * Math.exp(-z * z / 2), y(m + z * s)];
  const area = (a: number, b: number) => curve([[x0, y(m + a * s)], ...range(a, b, 0.05).map(at), at(b), [x0, y(m + b * s)]]) + "Z";
  out.push(title(0, 8, "a", "Bước 3: tính ngưỡng"), text(0, 19, "cho tuần 1 năm 1970"));
  for (const v of [400, 500, 600, 700]) out.push(line(x0 - 3, y(v), x0, y(v), C.edge), text(x0 - 5, y(v) + 2.8, vi(v), end));
  out.push(path(area(-3.2, Z), "none", { fill: C.tealPale }), path(area(Z, 3.2), "none", { fill: C.redPale }), path(curve(range(-3.2, 3.21, 0.05).map(at)), C.head, { "stroke-width": 1.1 }),
    line(x0, top, x0, bottom, C.edge), line(x0, y(m), r, y(m), C.teal, { "stroke-width": 1.3 }), line(x0, y(U), r, y(U), C.redInk, { ...DASHED, "stroke-width": 1.1 }));
  out.push(lines(x0 + 5, y(m) - 14, ["95%", "diện tích"], { ...bold, fill: C.tealInk }), text(x0 + 13, y(U) - 18, "5% diện tích", { ...bold, fill: C.redInk }),
    text(r, y(U) - 3.5, `ngưỡng ${vi(U)}`, { ...end, ...bold, fill: C.redInk }), text(r, y(m) + 9.5, `mức nền ${vi(m)}`, { ...end, ...bold, fill: C.tealInk }));
  out.push(arrow(r - 4, (y(m) + y(U)) / 2, r - 4, y(U) + 0.8), arrow(r - 4, (y(m) + y(U)) / 2, r - 4, y(m) - 0.8), text(r - 8, (y(m) + y(U)) / 2 + 2.8, `${vi(Z, 3)} × ${vi(s, 1)}`, { ...end, fill: C.head }));
  out.push(dot(x0, y(now), 2.4, { fill: C.redInk }), text(x0 + 7, y(now) + 2.8, `số ca thực tế ${now}`, { ...bold, fill: C.redInk }));

  const left = 158, M = [] as string[];
  out.push(title(left, 8, "b", "Bước 4: theo dõi từng tuần"), text(left, 19, "năm 1969/70"));
  const Y = monitor(M, { l: left + 24, r: W - 36, top, h, max: 900, ticks: [0, 200, 400, 600, 800], f: fit, m: year });
  Y.axis(); Y.cdc();
  const first = year.first.t, tip = (t: number) => [Y.x(t), Y.y(SERF.y(t)) - 4.6], lx = Y.x(first) - 20;
  M.push(text(W - 33.5, Y.y(fit.limit(N)) + 2.8, "ngưỡng", { ...bold, fill: C.redInk }), text(W - 33.5, Y.y(fit.base(N)) + 2.8, "mức nền", { ...bold, fill: C.tealInk }),
    lines(lx, Y.y(858), [`tuần 1: ${SERF.y(first)} ca`, "báo động"], { ...end, ...bold, fill: C.redInk }), arrow(lx + 2.5, Y.y(850), tip(first)[0] - 0.6, tip(first)[1], C.redInk),
    lines(lx, Y.y(728), [`tuần 53: ${SERF.y(first - 1)} ca`, "chưa báo động"], { ...end, fill: C.head }), arrow(lx + 2.5, Y.y(718), tip(first - 1)[0] - 1.2, tip(first - 1)[1] + 0.8));
  out.push(...M);
  save("serfling-watch.vi", bottom + 24, out);
}

// ---- Figure 3: three settings of the slider ---------------------------------------------------------
{
  const out: string[] = [], A = { l: 27, r: 246 }, B = { l: 276, r: W };                 // the 5 past years, and 1969/70
  const ph = 62, titleH = 19, gap = 10, first = 33, top = (i: number) => first + titleH + i * (ph + titleH + gap);

  // key, and the names of the two columns
  let kx = 0;
  const key = (mark: (x: number) => string, w: number, s: string, tw: number) => { out.push(mark(kx), text(kx + w + 4, 7.5, s, { fill: C.ink2 })); kx += w + 4 + tw + 15; };
  key((q) => rect(q, 1.4, 6.5, 6.5, C.bar), 6.5, "tuần giữ lại", 40.2);
  key((q) => rect(q, 1.4, 6.5, 6.5, C.amber), 6.5, "tuần bị loại", 40.1);
  key((q) => line(q, 4.8, q + 13, 4.8, C.teal, { "stroke-width": 1.5 }), 13, "mức nền", 32.1);
  key((q) => line(q, 4.8, q + 13, 4.8, C.redInk, { ...DASHED, "stroke-width": 1.2 }), 13, "ngưỡng", 28);
  key((q) => rect(q, 3.4, 6.5, 4.5, C.red) + dot(q + 3.25, 1.2, 1.1, { fill: C.redInk }), 6.5, "tuần vượt ngưỡng", 64.7);
  out.push(title(0, 27, "a", "5 năm trước"), title(B.l - 24, 27, "b", "Năm 1969/70"), text(W, 27, "ngưỡng của tuần 1", end));

  [
    { share: 0, name: "Không loại tuần nào", say: "Bỏ sót đợt dịch", colour: C.amberInk },
    { share: 0.15, name: "Loại 15% số tuần cao nhất", say: "Báo động ở tuần 1", colour: C.redInk },
    { share: 0.4, name: "Loại 40% số tuần cao nhất", say: "Báo động giả ở tuần 50", colour: C.amberInk },
  ].forEach((q, i) => {
    const f = SERF.fit(q.share), m = SERF.monitor(f), t0 = top(i);
    out.push(text(0, t0 - 8, q.name, { ...bold, fill: C.ink2, "font-size": 8.4 }), text(B.l - 24, t0 - 8, q.say, { ...bold, fill: q.colour, "font-size": 8.4 }),
      text(W, t0 - 8, `${vi(f.limit(WEEK1))} ca`, { ...end, ...bold, fill: C.redInk }));
    const P = past(out, { ...A, top: t0, h: ph, last: PAST, f, years: i === 2 });
    if (q.share) out.push(text((P.x(SEASONS[2].from) + P.x(SEASONS[3].from)) / 2, P.y(f.cut) - 4, `trên ${vi(Math.round(f.cut))} ca`, { ...middle, ...bold, fill: C.amberInk, halo: true }));
    const Y = monitor(out, { ...B, top: t0, h: ph, max: 1000, ticks: [0, 500, 1000], f, m, band: true });
    out.push(dot(Y.x(WEEK1), Y.y(f.limit(WEEK1)), 1.8, { fill: "#fff", stroke: C.redInk, "stroke-width": 1.1 }));
    if (m.first) {
      const X = Y.x(m.first.t), y0 = Y.y(m.first.y) - 5;
      out.push(line(X, y0, X, y0 - 8, q.colour, { "stroke-width": 1 }), text(X - 2.5, y0 - 3, `tuần ${m.first.week}`, { ...end, ...bold, fill: q.colour, halo: true }));
    }
    if (i === 2) Y.axis();
  });
  save("serfling-cut.vi", top(2) + ph + 24, out);
}
