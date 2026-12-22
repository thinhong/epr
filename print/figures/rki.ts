// Static frames of the two RKI figures for the Vietnamese PDF.
// Run from the project root, with the Deno that comes with Quarto:
//   quarto run print/figures/rki.ts
// Data and method come from js/rki-core.js, the file behind the web figures, so both always show
// the same numbers. Run it again after a change there. It writes rki-steps.vi.svg and
// rki-versions.vi.svg next to this file.
//
// Drawn for paper: 1 unit is 1 pt and the width is the text width of the PDF (146 mm). What the web
// page shows on a click is printed here: the three steps of one week in Figure 1, and the four
// situations, marked A to D, in Figure 2. Labels sit on the marks they name, and every colour has a
// second cue (box, dot, dashes, position), so the figures still work in black and white.

// deno-lint-ignore-file no-explicit-any
const RKI: any = new Function(Deno.readTextFileSync("js/rki-core.js") + "\nreturn RKI;")();

const W = 414;
const C = {
  head: "#002147", ink2: "#42566b", muted: "#647587", rule: "#cfe0f2", grid: "#e3edf9",
  bar: "#bfd2ea", teal: "#0E9AAB", tealInk: "#0A6E7D", box: "#eaf6f7", band1: "#e0f2f4", band2: "#c3e6ea",
  cobalt: "#1B4DC7", column: "#dfe6f8", alarm: "#cd4245", redInk: "#C1343F", amber: "#E0960A",
};

const r2 = (v: number) => Math.round(v * 100) / 100;
const vi = (v: number, dp = 1) => v.toFixed(dp).replace(".", ",");
const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);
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
// Text: y is the baseline. halo: a white rim, for labels that cross a line.
const text = (x: number, y: number, s: string, a: Attrs & { halo?: boolean } = {}) => {
  const { halo, ...rest } = a;
  const base = { x, y, "font-size": 7.8, fill: C.muted, ...rest };
  return (halo ? tag("text", { ...base, stroke: "#fff", "stroke-width": 2.6, "stroke-linejoin": "round" }, s) : "") + tag("text", base, s);
};
// U with a small t below, then the rest
const Ut = (rest = "") => `U<tspan font-size="72%" dy="1.8">t</tspan>` + (rest ? `<tspan dy="-1.8">${rest}</tspan>` : "");
const bold = { "font-weight": 600 };
const end = { "text-anchor": "end" }, middle = { "text-anchor": "middle" };

function save(name: string, height: number, parts: string[]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}pt" height="${r2(height)}pt" viewBox="0 0 ${W} ${r2(height)}" ` +
    `font-family="Inter, sans-serif">\n${parts.join("\n")}\n</svg>\n`;
  Deno.writeTextFileSync(`print/figures/${name}.svg`, svg);
  console.log(`print/figures/${name}.svg`);
}

// a bar that stands on y0, with slightly round upper corners
const bar = (x: number, y: number, w: number, y0: number, fill: string, r = 1) => {
  const q = Math.min(r, w / 2, y0 - y);
  return tag("path", { d: `M${r2(x)},${r2(y0)}V${r2(y + q)}q0,${r2(-q)} ${r2(q)},${r2(-q)}h${r2(w - 2 * q)}q${r2(q)},0 ${r2(q)},${r2(q)}V${r2(y0)}Z`, fill });
};
const DASHED = { "stroke-dasharray": "3.4 1.8" };

// ---- Figure 1: the three steps of RKI 3 for week 33 of 2004 ---------------------------------------
{
  const week = 33, out: string[] = [], r = RKI.evaluate(RKI.index(2004, week), RKI.VERSIONS[2]);
  const left = 28, step = (W - left - 1) / 52, rowH = 27, gap = 7, top = 19;
  const x = (w: number) => left + (w - 0.5) * step, years = [2004, 2003, 2002], base = (i: number) => top + rowH + i * (rowH + gap);
  const isRef = (year: number, w: number) => year < 2004 && Math.abs(w - week) <= 4;

  // step 1: one row a year, the reference weeks in a box
  out.push(text(0, 8.5, "Bước 1. Lấy các tuần tham chiếu", { ...bold, "font-size": 8.8, fill: C.head }),
    text(147, 8.5, "số ca mỗi tuần, mỗi hàng là một năm"),
    rect(W - 116, 2, 6.5, 6.5, C.tealInk), text(W - 106, 8.5, "tuần tham chiếu"), rect(W - 39, 2, 6.5, 6.5, C.cobalt), text(W, 8.5, `tuần ${week}`, end));
  const bx = x(week - 4) - step / 2 - 1, bw = 9 * step + 2;
  out.push(rect(bx, base(1) - rowH - 3, bw, base(2) - base(1) + rowH + 6, C.box, { rx: 3, stroke: C.teal, "stroke-width": 0.9 }),
    rect(x(week) - step / 2 - 0.8, base(0) - rowH, step + 1.6, base(2) - base(0) + rowH, C.column));
  years.forEach((year, i) => {
    out.push(line(left, base(i), W, base(i), C.rule), text(left - 6, base(i) - rowH / 2 + 5, String(year), { ...end, ...bold, "font-size": 8.4, fill: C.head }));
    for (const w of range(1, 53)) {
      if (year === 2004 && w > week) continue;                // not known yet in week 33
      const h = RKI.cases(RKI.index(year, w)) / 75 * rowH;
      out.push(bar(x(w) - step * 0.37, base(i) - h, step * 0.74, base(i), year === 2004 && w === week ? C.cobalt : isRef(year, w) ? C.tealInk : C.bar));
    }
    if (i) out.push(text(bx + bw + 4, base(i) - rowH + 6, "9 tuần", { ...bold, fill: C.tealInk, halo: true }));
  });
  out.push(text(x(week) + step / 2 + 3.5, base(0) - 3, `${r.x} ca`, { ...bold, "font-size": 9, fill: C.cobalt }));
  const ya = base(2) + 11.5;
  out.push(text(0, ya, "tuần"));
  for (const w of [1, 10, 20, 29, 33, 37, 45, 52]) {
    out.push(text(x(w), ya, String(w), w === week ? { ...middle, ...bold, fill: C.cobalt } : w === 29 || w === 37 ? { ...middle, ...bold, fill: C.tealInk } : middle));
  }

  // steps 2 and 3: the same weeks side by side, next to week 33
  const p0 = ya + 41, H = 118, p1 = p0 + H, y = (v: number) => p1 - v / 60 * H, xe = W - 92;
  out.push(text(0, p0 - 19, "Bước 2 và 3. Tính trung bình và ngưỡng", { ...bold, "font-size": 8.8, fill: C.head }),
    text(178, p0 - 19, `${r.n} tuần tham chiếu xếp cạnh tuần ${week}, ${Ut(" = m + 2s")}`), text(0, p0 - 6, "số ca"));
  for (const v of [0, 20, 40, 60]) out.push(line(left, y(v), xe, y(v), v ? C.grid : C.rule), text(left - 5, y(v) + 2.8, String(v), end));
  const mid = r.m + r.s, sw = (xe - left - 9 - 12 - 16 - 8) / 19, pw = sw * 0.78;
  out.push(rect(left, y(mid), xe - left, y(r.m) - y(mid), C.band1), rect(left, y(r.U), xe - left, y(mid) - y(r.U), C.band2),
    line(left, y(mid), xe, y(mid), C.tealInk, { "stroke-dasharray": "1 1.8", "stroke-width": 0.7 }));
  let px = left + 9;
  for (const year of [2002, 2003]) {
    for (const w of range(week - 4, week + 5)) {
      const v = RKI.cases(RKI.index(year, w));
      out.push(bar(px + (sw - pw) / 2, y(v), pw, p1, C.tealInk, 1.6), text(px + sw / 2, p1 - 3.6, String(v), { ...middle, ...bold, fill: "#fff" }));
      px += sw;
    }
    out.push(text(px - 4.5 * sw, p1 + 11, String(year), { ...middle, ...bold, "font-size": 8.4, fill: C.head }),
      text(px - 4.5 * sw, p1 + 21.5, `tuần ${week - 4} đến ${week + 4}`, { ...middle, ...bold, fill: C.tealInk }));
    px += 12;
  }
  const xn = px - 12 + 16 + sw / 2, wide = { "stroke-width": 1.4 };
  out.push(line(left, y(r.m), xe, y(r.m), "#fff", { "stroke-width": 3 }), line(left, y(r.m), W, y(r.m), C.tealInk, wide),
    bar(xn - pw / 2, y(r.x), pw, p1, C.cobalt, 1.6), tag("path", { d: `M${r2(xn - pw / 2)},${r2(y(r.U))}V${r2(y(r.x) + 1.6)}q0,-1.6 1.6,-1.6h${r2(pw - 3.2)}q1.6,0 1.6,1.6V${r2(y(r.U))}Z`, fill: C.alarm }),
    line(left, y(r.m), xe, y(r.m), C.tealInk, wide),
    line(left, y(r.U), xe, y(r.U), "#fff", { "stroke-width": 2.8 }), line(left, y(r.U), W, y(r.U), C.redInk, { "stroke-width": 1.3, ...DASHED }),
    text(xn, y(r.x) - 4, `${r.x} ca`, { ...middle, ...bold, "font-size": 9, fill: C.redInk }),
    text(xn, p1 + 11, "2004", { ...middle, ...bold, "font-size": 8.4, fill: C.cobalt }), text(xn, p1 + 21.5, `tuần ${week}`, { ...middle, ...bold, fill: C.cobalt }));
  // names at the end of the lines
  const xb = xe + 3, lx = xe + 11, nick = (a: number, b: number) => path(`M${r2(xb + 3)},${r2(y(a) - 0.8)}H${r2(xb)}V${r2(y(b) + 0.8)}h3`, C.tealInk, { "stroke-width": 0.8 });
  out.push(nick(r.m, mid), nick(mid, r.U),
    text(lx, y(r.U) - 4, `ngưỡng ${Ut(` = ${vi(r.U)}`)}`, { ...bold, "font-size": 8.4, fill: C.redInk }),
    text(lx, y(mid + r.s / 2) + 2.8, `s = ${vi(r.s)}`, { fill: C.tealInk }), text(lx, y(r.m + r.s / 2) + 2.8, `s = ${vi(r.s)}`, { fill: C.tealInk }),
    text(lx, y(r.m) + 10, `trung bình m = ${vi(r.m)}`, { ...bold, "font-size": 8.4, fill: C.tealInk }));

  // the table for small counts
  let yt = p1 + 40;
  out.push(text(0, yt, "Khi trung bình không quá 20, ngưỡng được tra từ bảng này (m làm tròn xuống):", { fill: C.ink2 }));
  yt += 5;
  const cw = (W - 14) / 21, rh = 11.5;
  out.push(rect(0.4, yt, W - 0.8, rh, C.grid), rect(0.4, yt, W - 0.8, 2 * rh, "none", { stroke: C.rule, "stroke-width": 0.8 }),
    text(7.5, yt + 8.4, "m", { ...middle, ...bold, fill: C.tealInk }), text(7.5, yt + rh + 8, Ut(), { ...middle, ...bold, fill: C.redInk }));
  RKI.LIMIT.forEach((u: number, i: number) => out.push(text(14 + (i + 0.5) * cw, yt + 8.4, String(i), { ...middle, ...bold, fill: C.tealInk }),
    text(14 + (i + 0.5) * cw, yt + rh + 8.4, vi(u), { ...middle, fill: C.redInk })));
  save("rki-steps.vi", yt + 2 * rh + 1, out);
}

// ---- Figure 2: the three versions on the same weeks -----------------------------------------------
{
  const FIRST = RKI.index(2003, 1), LAST = RKI.index(2004, 52), out: string[] = [];
  const left = 22, px = (W - left - 1) / LAST, bw = px * 0.78, k = 0.5, tops = [138, 106, 106], head = 16, foot = 13, gap = 11;
  const x = (t: number) => left + (t - 0.5) * px, edge = (t: number) => left + (t - 1) * px;
  const at = (t: number, v: any) => (t < FIRST ? null : RKI.evaluate(t, v));
  const D = RKI.index(2004, 35);                              // the week whose reference weeks are shown
  const story = [
    { t: RKI.index(2003, 39), a: middle, dx: 0, name: "Tăng theo mùa (tuần 39 năm 2003).", say: "Chỉ RKI 1 báo động, vì 6 tuần ngay trước còn ít ca." },
    { t: RKI.index(2004, 21), a: middle, dx: 0, name: "Năm nhiều ca hơn (tuần 21 năm 2004).", say: "Chỉ RKI 3 báo động, vì hai năm trước ít ca hơn." },
    { t: RKI.index(2004, 33), a: end, dx: 0.2, name: "Dịch bắt đầu (tuần 33 năm 2004).", say: "Cả ba phiên bản đều báo động." },
    { t: D, a: {}, dx: -0.4, name: "Dịch kéo dài (tuần 35 năm 2004).", say: "RKI 1 không báo động, vì các tuần có dịch đã làm ngưỡng tăng." },
  ];
  const windows = [[[-6, -1]], [[-58, -46], [-6, -1]], [[-108, -100], [-56, -48]]];
  const uses = ["6 tuần ngay trước", "6 tuần ngay trước và 13 tuần của năm trước", "9 tuần của mỗi năm trong 2 năm trước"];

  // key
  const kx = [0, 38, 113, 173, 229, 303];
  out.push(rect(kx[0], 2.5, 6, 6, C.bar), text(kx[0] + 9, 8.5, "số ca"), rect(kx[1], 2.5, 6, 6, C.tealInk), text(kx[1] + 9, 8.5, "tuần tham chiếu"),
    line(kx[2], 5.6, kx[2] + 10, 5.6, C.tealInk, { "stroke-width": 1.5 }), text(kx[2] + 13, 8.5, "trung bình"),
    path(`M${kx[3]},7.6h3.4v-4h3.6v2.2h3`, C.redInk, { "stroke-width": 0.95 }), text(kx[3] + 13, 8.5, "ngưỡng"),
    rect(kx[4], 3.4, 2.6, 5.1, C.alarm), tag("circle", { cx: kx[4] + 1.3, cy: 1.2, r: 1.2, fill: C.redInk }), text(kx[4] + 6, 8.5, "tuần báo động"),
    line(kx[5], 1, kx[5], 9, C.amber, { "stroke-width": 1.1, "stroke-dasharray": "1.4 1.8" }), text(kx[5] + 4, 8.5, "dịch bắt đầu"));

  let y0 = 0, y1 = 19;
  RKI.VERSIONS.forEach((v: any, p: number) => {
    y0 = y1 + head + (p ? 0 : 9);                              // the letters A to D stand on the first panel
    y1 = y0 + k * tops[p];
    const y = (c: number) => y1 - k * c, e = at(D, v)!, sig = (t: number) => !!at(t, v)?.signal, isRef = (t: number) => windows[p].some(([a, b]) => t >= D + a && t <= D + b);
    const yh = y0 - (p ? 7 : 14);
    out.push(text(0, yh, v.name, { ...bold, "font-size": 8.8, fill: C.head }), text(30, yh, uses[p]),
      tag("text", { x: W, y: yh, "font-size": 7.8, fill: C.ink2, ...end }, `D: trung bình ${vi(e.m)}; ngưỡng ${vi(e.U)}: ` + tag("tspan", { ...bold, fill: e.signal ? C.redInk : C.tealInk }, e.signal ? "báo động" : "không báo động")));
    for (const c of [0, 50, 100]) out.push(line(left, y(c), W, y(c), c ? C.grid : C.rule), text(left - 4, y(c) + 2.8, String(c), end));
    for (const i of [1, 2, 3]) out.push(line(edge(i * 52 + 1), y0 - 1, edge(i * 52 + 1), y1 + 4, C.rule));
    // the four situations as light columns through the panels
    for (const s of story) out.push(rect(x(s.t) - 1.7, y0 - 1, 3.4, y1 - y0 + 1, C.column));
    for (const [a, b] of windows[p]) out.push(rect(edge(D + a) - 0.7, y0, (b - a + 1) * px + 1.4, y1 - y0 + 2, C.box, { rx: 1.8, stroke: C.teal, "stroke-width": 0.8 }));
    for (const t of range(1, LAST + 1)) out.push(bar(x(t) - bw / 2, y(RKI.cases(t)), bw, y1, isRef(t) ? C.tealInk : sig(t) ? C.alarm : C.bar, 0.4));
    for (const w of [14, 33]) out.push(line(edge(RKI.index(2004, w)) - 0.2, y0, edge(RKI.index(2004, w)) - 0.2, y1, C.amber, { "stroke-width": 1, "stroke-dasharray": "1.4 1.8" }));
    const m0 = edge(D + windows[p][0][0]);
    out.push(line(m0, y(e.m), x(D), y(e.m), "#fff", { "stroke-width": 2.8 }), line(m0, y(e.m), x(D), y(e.m), C.tealInk, { "stroke-width": 1.5 }));
    const ts = range(FIRST, LAST + 1).filter((t) => at(t, v));
    let d = `M${r2(edge(ts[0]))},${r2(y(at(ts[0], v).U))}`;
    for (const t of ts) d += `V${r2(y(at(t, v).U))}H${r2(edge(t + 1))}`;
    out.push(path(d, "#fff", { "stroke-width": 2.2 }), path(d, C.redInk, { "stroke-width": 0.95 }));
    for (const t of ts.filter(sig)) out.push(tag("circle", { cx: x(t), cy: y(RKI.cases(t)) - 2.8, r: 1.15, fill: C.redInk }));
    out.push(bar(x(D) - 1.5, y(e.x), 3, y1, C.cobalt, 0.6), e.signal ? bar(x(D) - 1.5, y(e.x), 3, y(e.U), C.alarm, 0.6) : "",
      tag("circle", { cx: x(D), cy: y(e.U), r: 2.1, fill: "#fff", stroke: C.redInk, "stroke-width": 1.1 }));
    // years, with the number of weeks that signal
    for (const i of [0, 1, 2, 3]) {
      const c = edge(i * 52 + 1) + 26 * px, n = range(i * 52 + 1, i * 52 + 53).filter(sig).length;
      out.push(tag("text", { x: c, y: y1 + 9.5, "font-size": 7.8, fill: C.muted, ...middle },
        i < 2 ? String(2001 + i) : `${2001 + i}: ` + tag("tspan", { ...bold, fill: n ? C.redInk : C.ink2 }, `${n} tuần báo động`)));
    }
    if (!p) story.forEach((s, i) => out.push(text(x(s.t) + s.dx, y0 - 3, "ABCD"[i], { ...s.a, ...bold, "font-size": 8.4, fill: C.cobalt })));
    y1 += foot + gap;
  });
  // what happens in the four situations
  let ys = y1 + 7;
  story.forEach((s, i) => {
    out.push(tag("text", { x: 0, y: ys, "font-size": 7.8, fill: C.ink2 }, tag("tspan", { ...bold, fill: C.cobalt }, "ABCD"[i]) + tag("tspan", { x: 10, ...bold, fill: C.head }, s.name) + " " + s.say));
    ys += 10.8;
  });
  save("rki-versions.vi", ys - 6, out);
}
