// Static frames of the three Farrington figures for the Vietnamese PDF.
// Run from the project root, with the Deno that comes with Quarto:
//   quarto run print/figures/farrington.ts
// Data, method and thresholds come from js/farrington-core.js, the file behind the web figures, so
// both always show the same numbers. Run it again after a change there. It writes
// farrington-line.vi.svg, farrington-watch.vi.svg and farrington-outbreak.vi.svg next to this file.
//
// Drawn for paper: 1 unit is 1 pt and the width is the text width of the PDF (146 mm). Nothing can be
// pressed on paper, so what the web page shows on a click is printed: the working for week 26 of 2006,
// and the threshold worked out for that week. Every colour has a second cue (line type, dot, hollow
// bar, label, or a darker tone), so the figures still work in black and white.

// deno-lint-ignore-file no-explicit-any
const FARR: any = new Function(Deno.readTextFileSync("js/farrington-core.js") + "\nreturn FARR;")();

const W = 414;
const C = {
  head: "#002147", ink2: "#42566b", muted: "#647587", rule: "#cfe0f2", grid: "#e3edf9", edge: "#a9bfd8", next: "#f1f6fd",
  bar: "#c3d2e6", week: "#a4b8e9", teal: "#0E9AAB", tealInk: "#0A6E7D", tealPale: "#d3ecef", tint: "#e3f4f6",
  cobalt: "#1B4DC7", red: "#CD4245", redInk: "#C1343F", redPale: "#eca29d", column: "#d9e1f6",
};

const r2 = (v: number) => Math.round(v * 100) / 100;
const vi = (v: number, dp = 1) => v.toFixed(dp).replace(".", ",");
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
const bold = { "font-weight": 600 };
const end = { "text-anchor": "end" }, middle = { "text-anchor": "middle" };
const DOTTED = { "stroke-dasharray": "0.1 2.6", "stroke-linecap": "round" }, DASHED = { "stroke-dasharray": "3.4 1.8" };
const title = (x: number, y: number, s: string, letter = "") => text(x, y, (letter ? `${letter}\u2002` : "") + s, { ...bold, "font-size": 8.8, fill: C.head });
// an arrow from a label to its mark
const arrow = (x1: number, y1: number, x2: number, y2: number, colour = C.head) => {
  const u = Math.hypot(x2 - x1, y2 - y1), a = (x2 - x1) / u, b = (y2 - y1) / u, p = (k: number, m: number) => `${r2(x2 - a * k - b * m)},${r2(y2 - b * k + a * m)}`;
  return line(x1, y1, x2 - a * 3, y2 - b * 3, colour, { "stroke-width": 0.7 }) + tag("path", { d: `M${r2(x2)},${r2(y2)}L${p(4.2, 1.7)}L${p(4.2, -1.7)}Z`, fill: colour });
};
// a value for each week as a line with steps, over a white one
const steps = (a: number, b: number, value: (r: number) => number, x: (r: number) => number, y: (v: number) => number, step: number, stroke: string, a2: Attrs = {}) => {
  const d = range(a, b + 1).map((r) => `${r > a ? "V" : `M${r2(x(r) - step / 2)},`}${r2(y(value(r)))}H${r2(x(r) + step / 2)}`).join("");
  return path(d, "#fff", { "stroke-width": 2.6 }) + path(d, stroke, { "stroke-width": 1.2, ...a2 });
};

function save(name: string, height: number, parts: string[]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}pt" height="${r2(height)}pt" viewBox="0 0 ${W} ${r2(height)}" ` +
    `font-family="Inter, sans-serif">\n${parts.join("\n")}\n</svg>\n`;
  Deno.writeTextFileSync(`print/figures/${name}.svg`, svg);
  console.log(`print/figures/${name}.svg`);
}

const WEEK = 26, NOW = FARR.index(2006, WEEK), D = FARR.week(NOW);                  // the week worked out in the text

// ---- Figure 1: the mean of the reference weeks, and the regression line through them ------------------
{
  const out: string[] = [], PAST = 260, l = 18, r = 349, top = 44, H = 138, bottom = top + H;
  const step = (r - l) / NOW, x = (t: number) => l + (t - 0.5) * step, y = (v: number) => bottom - v / 21 * H, half = 3.5 * step;
  const refs = range(0, 5).map((k) => k * 52 + WEEK);                               // the same week of the 5 years before
  const area = (a: number, b: number) => `M${r2(x(a) - step / 2)},${bottom}` + range(a, b + 1).map((t) => `V${r2(y(FARR.cases(t)))}H${r2(x(t) + step / 2)}`).join("") + `V${bottom}Z`;

  // title and key
  out.push(title(0, 8, "Số ca mỗi tuần"));
  out.push(rect(266.5, 1.6, 6.5, 6.5, C.teal), text(277, 8, "tuần tham chiếu", { fill: C.ink2 }), rect(351, 1.6, 6.5, 6.5, C.bar), text(361.5, 8, "các tuần khác", { fill: C.ink2 }));

  // 2006, the five windows, the axis
  out.push(rect(x(PAST + 1) - step / 2, top, r - x(PAST + 1) + step / 2, H, C.next));
  refs.forEach((t) => out.push(rect(x(t) - half, top, 2 * half, H, C.tint)));
  for (const v of [0, 5, 10, 15, 20]) out.push(line(l, y(v), r, y(v), v ? C.grid : C.rule), text(l - 5, y(v) + 2.8, String(v), end));
  range(0, 6).forEach((k) => {
    const a = x(k * 52 + 1) - step / 2, b = k < 5 ? a + 52 * step : r;
    if (k) out.push(line(a, top, a, bottom + 3, C.rule));
    out.push(text((a + b) / 2, bottom + 11, String(2001 + k), k === 5 ? { ...middle, ...bold, fill: C.cobalt } : middle));
  });
  out.push(path(area(1, NOW - 1), "none", { fill: C.bar }));
  refs.forEach((t) => out.push(path(area(t - 3, t + 3), "none", { fill: C.teal })));

  // the comb over the plot: the same 7 weeks in every year
  const yc = top - 7;
  out.push(path(`M${r2(x(refs[0]))},${yc}H${r2(x(refs[4]))}` + refs.map((t) => `M${r2(x(t))},${yc}v4.5`).join(""), C.teal, { "stroke-width": 1 }),
    text((x(refs[0]) + x(refs[4])) / 2, yc - 5, `35 tuần tham chiếu: tuần ${WEEK - 3} đến tuần ${WEEK + 3} của 5 năm trước`, { ...middle, ...bold, fill: C.tealInk }));

  // the mean, and the regression line with its extension
  const pts = (a: number, b: number) => range(0, 21).map((i) => a + (b - a) * i / 20).map((t) => [x(t), y(D.line(t))]), last = refs[4] + 3.5;
  out.push(line(x(refs[0]) - half, y(D.mean), r + 2, y(D.mean), C.head, { ...DOTTED, "stroke-width": 1.3 }));
  out.push(path(curve(pts(refs[0] - 3.5, NOW)), "#fff", { "stroke-width": 3.4 }), path(curve(pts(refs[0] - 3.5, last)), C.tealInk, { "stroke-width": 1.7 }),
    path(curve(pts(last, NOW)), C.tealInk, { ...DASHED, "stroke-width": 1.7 }));
  const xl = 3 * 52 + 10, tip = [x(xl), y(D.line(xl)) - 2.4];                       // over 2004, a year with few cases
  out.push(lines(x(3 * 52 + 2), y(11.6), ["đường hồi quy:", `giảm ${vi(-100 * D.rate, 0)}% mỗi năm`], { ...bold, fill: C.tealInk, halo: true }), arrow(tip[0], y(9.7), tip[0], tip[1], C.tealInk));

  // week 26, the two numbers beside the plot, and how the mean is worked out
  out.push(rect(x(NOW) - 1.6, y(D.x), 3.2, bottom - y(D.x), C.cobalt), text(r + 3, y(D.x) - 4, `tuần ${WEEK}: ${D.x} ca`, { ...end, ...bold, fill: C.cobalt }));
  out.push(dot(x(NOW), y(D.mu), 2.2, { fill: "#fff", stroke: C.tealInk, "stroke-width": 1.2 }));
  const sum = D.y.reduce((a: number, v: number) => a + v, 0);
  out.push(text(r + 6, y(D.mean) + 2.8 - 9.8, `trung bình ${vi(D.mean)}`, { ...bold, fill: C.head }), text(r + 6, y(D.mean) + 2.8, `${sum} ca / 35 tuần`), text(r + 6, y(D.mu) + 5, `kỳ vọng ${vi(D.mu)}`, { ...bold, fill: C.tealInk }));
  save("farrington-line.vi", bottom + 13, out);
}

// ---- Figure 2: step 5 for one week, and the whole year --------------------------------------------------
{
  const out: string[] = [], top = 32, H = 140, bottom = top + H, mu = +D.mu.toFixed(1), U = +D.U.toFixed(1);          // as shown, so the printed sum adds up
  // the distribution of the count of week 26 on its side: the count to the power 2/3 is normal
  const x0 = 24, wide = 58, r = 132, y1 = (v: number) => bottom - v / 14.5 * H, { m, s } = D.root, hi = Math.pow(m + 3.3 * s, 1.5);
  const dens = (v: number) => { const q = Math.max(v, 0.12), z = (Math.pow(q, 2 / 3) - m) / s; return Math.exp(-z * z / 2) / Math.cbrt(q); };
  const vs = range(0, 81).map((i) => hi * i / 80), most = Math.max(...vs.map(dens)), at = (v: number) => [x0 + wide * dens(v) / most, y1(v)];
  const area = (a: number, b: number) => curve([[x0, y1(a)], at(a), ...vs.filter((v) => v > a && v < b).map(at), at(b), [x0, y1(b)]]) + "Z";
  out.push(title(0, 8, "Bước 5: tính ngưỡng", "a"), text(0, 19, `cho tuần ${WEEK} năm 2006`));
  for (const v of [0, 5, 10]) out.push(line(x0 - 3, y1(v), x0, y1(v), C.edge), text(x0 - 5, y1(v) + 2.8, String(v), end));
  out.push(line(x0, bottom, r, bottom, C.rule), path(area(0, D.U), "none", { fill: C.tealPale }), path(area(D.U, hi), "none", { fill: C.redPale }), path(curve(vs.map(at)), C.head, { "stroke-width": 1.1 }),
    line(x0, top, x0, bottom, C.edge), line(x0, y1(D.mu), r, y1(D.mu), C.tealInk, { "stroke-width": 1.3 }), line(x0, y1(D.U), r, y1(D.U), C.redInk, { ...DASHED, "stroke-width": 1.1 }));
  out.push(text(x0 + 5, y1(D.mu) - 5, "97,5%", { ...bold, fill: C.tealInk }), text(x0 + 10, y1(D.U) - 5, "2,5%", { ...bold, fill: C.redInk }),
    text(r, y1(D.U) - 4, `ngưỡng ${vi(U)}`, { ...end, ...bold, fill: C.redInk }), text(r, y1(D.mu) + 9.5, `kỳ vọng ${vi(mu)}`, { ...end, ...bold, fill: C.tealInk }));
  const ym = (y1(D.mu) + y1(D.U)) / 2;
  out.push(arrow(r - 4, ym, r - 4, y1(D.U) + 0.8), arrow(r - 4, ym, r - 4, y1(D.mu) - 0.8), lines(r - 8, ym - 2, ["biên an toàn", vi(U - mu)], { ...end, fill: C.head }));
  out.push(dot(x0, y1(D.x), 2.4, { fill: C.redInk }), text(x0 + 7, y1(D.x) + 2.8, `số ca thực tế ${D.x}`, { ...bold, fill: C.redInk }));

  const F = 4, L = 35, l = 178, e = W - 35, step = (e - l) / (L - F + 1), x = (w: number) => l + (w - F + 0.5) * step, y = (v: number) => bottom - v / 22 * H;
  const weeks = Object.fromEntries(range(F, L + 1).map((w) => [w, FARR.week(FARR.index(2006, w))]));
  out.push(title(160, 8, "Theo dõi từng tuần", "b"), text(160, 19, "số ca mỗi tuần, năm 2006"));
  out.push(rect(x(WEEK) - step / 2 - 0.6, top, step + 1.2, H, C.column));
  for (const v of [0, 5, 10, 15, 20]) out.push(line(l, y(v), e, y(v), v ? C.grid : C.rule), text(l - 5, y(v) + 2.8, String(v), end));
  for (const w of range(F, L + 1)) if (weeks[w].x) out.push(rect(x(w) - step * 0.38, y(weeks[w].x), step * 0.76, bottom - y(weeks[w].x), weeks[w].signal ? C.red : C.week));
  out.push(steps(F, L, (w) => weeks[w].mu, x, y, step, C.tealInk), steps(F, L, (w) => weeks[w].U, x, y, step, C.redInk, DASHED));
  for (const w of range(F, L + 1)) if (weeks[w].signal) out.push(dot(x(w), y(weeks[w].x) - 2.6, 1, { fill: C.redInk }));
  out.push(text(l - 5, bottom + 11, "tuần", end));
  for (const w of [5, 10, 15, 20, WEEK, 30, 35]) out.push(text(x(w), bottom + 11, String(w), w === WEEK ? { ...middle, ...bold, fill: C.cobalt } : middle));
  out.push(text(e + 3, y(weeks[L].U) + 2.8, "ngưỡng", { ...bold, fill: C.redInk }), text(e + 3, y(weeks[L].mu) + 2.8, "kỳ vọng", { ...bold, fill: C.tealInk }));
  const first = range(F, L + 1).find((w) => weeks[w].signal)!, lx = x(first) - 14;
  out.push(lines(lx, y(17.6), [`tuần ${first}: ${weeks[first].x} ca`, "bắt đầu báo động"], { ...end, ...bold, fill: C.redInk }), arrow(lx + 2.5, y(16.9), x(first) - 1.4, y(weeks[first].x) - 5, C.redInk));
  save("farrington-watch.vi", bottom + 13, out);
}

// ---- Figure 3: an old outbreak, and the threshold when it comes back one year later --------------------
{
  const N = FARR.NEWPORT, [a, b] = N.event, idx = range(a, b + 1), cases = idx.map((i) => N.cases[i]), out: string[] = [];
  const l = 18, first = 27, gap = 13, pw = (W - l - first - 2 * gap) / 4, top = 49, H = 128, bottom = top + H, y = (v: number) => bottom - v / 60 * H;
  const panels: [string, number[], number][] = [["đợt dịch thật", N.orig, 0], ["không giảm trọng số", N.none, 52], ["bản gốc", N.orig, 52], ["bản cải tiến", N.impr, 52]];
  panels.forEach(([name, limits, shift], k) => {
    const x0 = l + k * pw + (k ? first + (k - 1) * gap : 0), slot = pw / 4, bw = slot * 0.76, x = (i: number) => x0 + (i + 0.5) * slot;
    const U = idx.map((i) => limits[i + shift]), over = cases.map((v, i) => v > U[i]), lo = Math.round(Math.min(...U)), hi = Math.round(Math.max(...U));
    if (k < 2) out.push(title(x0, 8, k ? "Năm 2012, nếu dịch quay lại với số ca như cũ" : "Năm 2011"));
    out.push(text(x0, 25.5, name, { ...bold, fill: C.head }), line(x0, 34.2, x0 + 11, 34.2, C.redInk, { ...DASHED, "stroke-width": 1.1 }),
      text(x0 + 14, 37, `ngưỡng ${lo === hi ? lo : `${lo} đến ${hi}`}`, { ...bold, fill: C.redInk }));
    for (const v of [0, 20, 40, 60]) { out.push(line(x0, y(v), x0 + pw, y(v), v ? C.grid : C.rule)); if (!k) out.push(text(l - 5, y(v) + 2.8, String(v), end)); }
    cases.forEach((v, i) => {
      out.push(over[i] ? rect(x(i) - bw / 2, y(v), bw, bottom - y(v), C.red) : rect(x(i) - bw / 2, y(v), bw, bottom - y(v), "#fff", { stroke: C.ink2, "stroke-width": 0.8 }));
      out.push(text(x(i), bottom + 10.5, String(idx[i] + 1), middle));
    });
    out.push(steps(0, 3, (i) => U[i], x, y, slot, C.redInk, DASHED));
    cases.forEach((v, i) => out.push(text(x(i), y(v) + (over[i] ? -4 : 10.5), String(v), { ...middle, ...bold, fill: over[i] ? C.redInk : C.ink2 })));
    if (!k) out.push(text(0, bottom + 10.5, "tuần"), arrow(x0 + pw + 6, top + H / 2, x0 + pw + first - 6, top + H / 2, C.ink2));
    out.push(text(x0 + pw / 2, bottom + 23, `${over.filter(Boolean).length}/4 tuần báo động`, { ...middle, ...bold, fill: C.head }));
  });
  save("farrington-outbreak.vi", bottom + 26, out);
}
