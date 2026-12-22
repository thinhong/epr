# EPR design guide

The house style for the **Epidemic Preparedness and Response** book and every
interactive illustration in it. Read this before adding or changing any figure
so the whole book stays visually consistent.

The book shares its design system, **"Harbor"**, with the companion book
*Infectious disease modelling for babies* (idm4b): Oxford blue and cobalt on
white, Source Serif 4 headings over an Inter body, and every semantic colour
split into a vivid *line* tone (for strokes and fills) and a darker *ink* tone
(for text). Keeping the two books on one system means a value learned in one
place holds in the other.

The single source of truth for values is code, not this file:

- `_quarto.yml` -> theme is `[cosmo, assets/theme.scss]`, with fonts from `assets/head-fonts.html` and runtime tokens from `assets/tokens.css`
- `assets/theme.scss` -> Bootstrap/Quarto SCSS: the Harbor design tokens, type, and page component rules
- `assets/tokens.css` -> CSS custom properties read by the figures at run time: the Harbor core (`--ox-blue`, `--cobalt`, ...) plus the EPR semantic and illustration tokens (`--epr-*`)
- `assets/js/_tokens.js` -> the same tokens as an ES module, kept for parity with idm4b
- `js/viz-kit.js` -> the shared figure scaffolding every chapter loads after D3: the card with its title and status pill, axes, reference lines and buttons
- `js/epr-viz.js` -> legacy. The first CUSUM figures were built on it; no chapter loads it now

This document explains *what the values mean and how to use them*. If a value
here ever disagrees with the code, the code wins; fix this file.

---

## 1. Principles

1. **Clinical calm.** White canvas, soft slate ink, cool accents (Oxford blue, cobalt). No gradients, no drop shadows beyond a faint contact shadow, no clutter. Flat, modern, quiet.
2. **The metaphor is the lesson.** An "illustration" here is a playable cartoon or game that builds intuition (the bottle filling line for CUSUM), not an abstract chart in nice colours.
3. **One honest scale.** When a picture encodes a quantity, the measuring element uses one pixels-per-unit ruler. Never fudge it to make a value readable.
4. **Simple over detailed.** Prefer a clean silhouette to fussy realism. Add detail only where it teaches something; drop it everywhere else.
5. **Mobile first, gesture friendly.** Big type, big tap targets, smooth on a phone. Time always flows left to right.
6. **Design before code.** Agree a storyboard and a static mockup before building. Prefer a single screen where everything is visible and live over a Next/Back wizard.
7. **Never use the em dash.** Use a comma, a colon, or "->".

---

## 2. Colour

Harbor. Colour-blind safe: meaning is carried by blue vs amber/teal (not red/green), plus position and shape. Red and amber are always backed by a second cue (a lit lamp, a dashed line, the word "OVERFLOW").

**Two tones per role.** Every semantic colour has a *line* tone and an *ink*
tone. Use the line tone for strokes, fills and markers; use the ink tone for any
**text**, so small labels stay WCAG AA on white. In the figure scripts these are
`EPR.color("expected")` (line) and `EPR.color("expectedInk")` (text).

### Core tokens

| Token | Hex | Role |
|---|---|---|
| `ink` | `#14263b` | Foreground text, chart labels |
| `heading` | `#002147` | Headings, in-figure panel titles (Oxford blue) |
| `muted` | `#647587` | Secondary labels, axes, ticks, rim |
| `grid` | `#e3edf9` | Hairlines, card borders, faint fills |
| `surface` | `#ffffff` | Page and card background |
| `surfaceAlt` | `#f1f6fd` | Inset panels, chips, code blocks |

### Semantic roles (line / ink)

| Role | line | ink | Where |
|---|---|---|---|
| `expected` (teal) | `#0E9AAB` | `#0A6E7D` | In-control baseline, in-spec liquid, target line and its label |
| `accent` (cobalt) | `#1B4DC7` | `#1B4DC7` | The live statistic, primary buttons, the current vial ring |
| `alarm` (amber) | `#E0960A` | `#9A5B00` | Overfill above the line (wasted dose), over-target bars |
| `alarmStrong` (red) | `#E0574E` | `#C1343F` | Threshold H, overflow liquid, STOP stamp, lit alarm |
| `inactive` | `#aab8cc` | `#647587` | Pre-monitoring / reference bars |

Cobalt is dark enough to be AA as text, so `accent` uses one value for both line
and ink. `accentSoft` = `rgba(27,77,199,.13)` for the area under the live
statistic and the focus ring; `band` = `rgba(14,154,171,.14)` for the expected
range.

### Illustration tokens (vial + conveyor)

Neutral machine greys, unchanged by Harbor (idm4b has no such parts).

| Token | Hex | Use |
|---|---|---|
| `glass` | `#eef3f8` | Glass body and neck fill |
| `glassStroke` | `#9aa7b5` | Glass outline |
| `cap` | `#8b95a1` | Aluminium cap base |
| `capHi` | `#b9c1ca` | Cap highlight |
| `belt` | `#8b98a8` | Conveyor belt |
| `roller` | `#b6c0cc` | Belt rollers |
| `capEdge` `crimp` | `#6f7882` `#7e8893` | Optional cap detail, for larger vials only |

Read tokens at run time with `EPR.color("expected")` or `EPR.colors()`; never
hard-code a hex in a chapter script except pure white highlights (`#ffffff`).

---

## 3. Typography

- **Body:** Inter (Google), weights 400/500/600/700.
- **Headings:** Source Serif 4 (Google), weights 600/700, in Oxford blue. This is the one place the book reads as "serif". The printed PDFs are the exception: their body text is Source Serif 4 too, formulas are in STIX Two Math, and Inter is kept for small text. Their pages are white and plain, and only callouts and the closing key points stand in a pale blue box (see "PDF layout" in `i18n/README.md`).
- **Monospace:** JetBrains Mono, for code blocks, inline code and figure formulas.
- **Base:** root 15px, line-height 1.62.
- **In SVG figures:** figure text stays sans (Inter), even though page headings are serif. Keep a clear hierarchy in the 760-wide viewBox: panel titles about 16px in `heading`, axis and tick numbers about 13 to 14px in `muted`, threshold labels about 14px in the role's **ink** tone. Nothing the learner must read should be smaller than 12px. Use `font-variant-numeric: tabular-nums` for changing numbers.

---

## 4. The vaccine vial (signature component)

Every vial in the book is the same object: a small, **squat** glass vaccine vial
with a grey aluminium cap. It is drawn directly on the conveyor belt; there is no
separate enlarged "hero" vial. Code: `drawVial` in `js/cusum.js`, styles under
"CUSUM chapter figures" in `assets/theme.scss`.

### Anatomy

1. **Grey aluminium cap** (`cap`) with a thin lighter highlight strip (`capHi`). The cap goes on only when the vial is full, so the filler nozzle pours into an open neck.
2. **Short neck** (`glass`), narrower than the body.
3. **Squat glass body** (`glass`, outline `glassStroke`), about 1.4 times taller than wide, with softly rounded corners. Keep it squat; a tall narrow body reads as a test tube.
4. **One gloss highlight:** a single thin white streak on the left of the body. This is what makes flat glass read as glass; do not use gradients or multiple streaks.
5. **Teal liquid** (`expected`) at about 38% opacity, up to the fill line for a vial on target.
6. **Amber top** (`alarm`) only when the vial went over the line, drawn as a band above the liquid.

No label or barcode: at belt size that detail is noise. Keep the vial clean.

### The chosen vial

The vial being read gets a cobalt **ring** and a faint cobalt **column** that runs
down through its bar and its CUSUM point, so one glance links all three rows. By
default this is the newest vial; hovering or tapping another moves it. Everything
earlier stays on the belt in order, so the learner sees the whole run.

### Sizing and honest scale

Each vial sits in its own slot of the shared vial axis, directly above its bar and
its CUSUM point, and its width comes from the slot (about half of it on a desktop,
a little more on a phone). Inside a vial the fill uses one ruler: the space above
the fill line holds +0.5 mL, so every fill the game can make (2.70 to 3.48 mL) is
drawn to scale, under-filled vials below the line, over-filled ones in amber above
it. The exact running total lives in the CUSUM row, not in the vial.

### Do / don't

- Do keep the body squat and the cap grey. Don't make it tall, and don't use a black or coloured cap.
- Do show teal fill, amber only when over. Don't add labels, barcodes, or a second gloss streak.
- Do ring one vial at a time. Don't highlight more than one.

---

## 5. The CUSUM figures

Both figures in `cusum.qmd` have the same parts: a
`.viz-card` made by `VIZ.card` with a title and a status pill, a monospace
**readout box above the plot**, an SVG laid out in pixels from the card width
(section 10, so a 13px label stays 13px on a phone), and a foot with a hint and any buttons.
Each sits in a Quarto figure (`::: {#fig-cusum-line}`, `::: {#fig-cusum-threshold}`)
with a caption, and the text points to it with `@fig-...`. Shared code is in
`js/cusum-core.js`; styles are the `.cusum-*` rules in `assets/theme.scss`.

### Figure 1: the vaccine line (`js/cusum.js`)

Three rows on one vial axis, so every vial lines up above its bar and its point:

1. **Belt.** It starts with 3 vials. Each click on **Fill next vial** brings the next one: a nozzle pours, the liquid rises, then the cap goes on. **New batch** starts again with a fresh hidden drift.
2. **Fill volume (mL).** Each vial's fill as a bar from the 3.0 target (amber over, teal under), on a fixed axis of 2.68 to 3.52 mL. A dotted amber line marks **3.05 = 3.0 + K**, the value the CUSUM actually subtracts, so a learner can see why a vial a little over target still pulls the sum down.
3. **CUSUM (mL).** The statistic with the dashed `H = 0.5` line. The bar grows and the CUSUM segment draws while the vial fills, so the three rows move together.

The rule is the exact one-sided CUSUM, kept in hundredths of a mL so every sum
in the readout adds up: `S_t = max(0, S_(t-1) + (x_t - 3.05))`, signal when
`S_t >= 0.5` (target 3.0, sd 0.1, K = 0.05 = 0.5 sd, H = 0.5 = 5 sd). The chapter
uses `>=` for both figures. From the 4th, 5th or 6th vial the filler overfills
by 0.18 mL; fills are normal with the noise cut at 3 sd. Over many batches the
signal comes at about vial 8 (6 to 10 for most batches), about 3 vials after the
drift starts, and about 1 batch in 50 has no signal within 12 vials.

At the signal the line stops: a red **STOP** stamp lands on the vial, the point
turns red with the word "signal", the pill reads **Line stopped**, and **New
batch** becomes the primary button. Then the figure reveals where the overfill
began, with a dashed amber line through rows 2 and 3 and a hint such as "Signal
at vial 8. The overfill began at vial 5." That gap is the detection delay, the
idea the game is there to teach.

The readout shows, for the chosen vial, the rule, the numbers put in, and the
result: `S5 = max(0, S4 + (x5 - 3.05))`, `= max(0, 0.15 + (3.16 - 3.05))`,
`= max(0, 0.26) = 0.26 < H`.

### Figure 2: the epidemic threshold (`js/cusum-epi.js`)

`surveillance::algo.cusum` exactly, with its defaults (k = 1.04, h = 2.26,
`trans = "standard"`, no reset), checked against the package source. Two panels
on one week axis: weekly cases with the expected count `m` (teal dashed) and the
case threshold `U_t` (red dashed step), and the standardised CUSUM `S_t` with
its `h` line. Weeks 1 to 13 are the reference weeks: teal bars on a shaded band,
because they are the baseline whose mean is `m` (the same teal as the `m` line).
Monitored weeks are cobalt, and weeks that signal are red.

The package does not round `m`, so the reference weeks are chosen to average
exactly 8 (104/13). The counts are also chosen so that every sum in the readout
adds up at two decimals. If you change the data, rerun that check.

At rest the readout works through the first signal week; hovering or tapping
another week shows its `z`, `S`, `U` and verdict, with `h + k` kept as
`2.26 + 1.04` and the value inside the ceiling shown before rounding up.

### Interaction (both figures)

- A mouse hovers. A finger taps, or drags sideways to scrub; the SVG has `touch-action: pan-y`, so dragging up or down still scrolls the page. A tap elsewhere goes back to the default.
- The SVG is a keyboard slider (`role="slider"`): Left and Right step, Home and End jump, Escape resets.
- The readout box gets the height of its tallest state at the current width (`CUSUM.fitBox`), so nothing below it jumps while the reader explores.
- Under `prefers-reduced-motion` the fill is instant.

## 6. Shared chart grammar

Every quantitative chart in the book uses the same conventions:

- Time / sequence on the x axis, left to right.
- The expected level is teal; a muted teal band shows the expected range.
- The live statistic is the cobalt line with a soft cobalt area fill under it.
- The threshold is a dashed line (amber for a soft limit, red for a hard stop H).
- An alarm is a red dot or a short pulse, never colour alone.
- Strokes and fills use a role's line tone; any text uses its ink tone.

---

## 7. Motion and gestures

- **One pointer model.** Use Pointer Events (`pointerdown` / `pointermove` / `pointerup`) for any drag, with `setPointerCapture` and CSS `touch-action: none` on the draggable element so a phone does not scroll the page while dragging. Do not ship separate mouse and touch code paths.
- **Tap targets** are at least 44px tall on touch screens (`pointer: coarse`).
- **Animate with** `EPR.tween` (requestAnimationFrame, cubic ease). Keep transitions short (about 240ms) so the line never feels laggy.
- **Respect `prefers-reduced-motion`.** `EPR.tween`, the alarm pulse and the leak drip already fall back to an instant state; anything new must do the same.
- **Immediate feedback:** on the same click, fill the vial, grow its bar and step the CUSUM.

---

## 8. Accessibility

- Each figure `<svg>` has `role="img"` and a plain-language `aria-label` (or `<title>` + `<desc>`) describing what it shows.
- Text and meaningful marks meet WCAG AA contrast on white. This is why text uses the **ink** tone, not the line tone. Buttons have a visible `:focus-visible` ring (`accentSoft`).
- Never rely on colour alone; pair it with shape, position or a word.

---

## 9. Adding a new illustration

1. Storyboard the metaphor, mock it up, and get sign-off first.
2. In the chapter `.qmd`, put a mount inside a Quarto figure with a caption: `::: {#fig-my-fig}`, then a raw HTML block with `<div id="viz-my-fig"></div>`, then the caption, then `:::`.
3. Write `js/my-fig.js` as an IIFE: build the card with `VIZ.card`, lay the SVG out in pixels from the card width and redraw on resize, and put the styles in `assets/theme.scss` under a chapter section (marks in a role's line tone, text in its ink tone).
4. Load the scripts at the end of the `.qmd`: D3, then `js/viz-kit.js`, then your files.
5. `js/` and `assets/` are already Quarto resources in `_quarto.yml`, so files are copied to the build.

### Editor gotcha (important)

A formatter / watcher on the author's machine reformats `.js` files on save and
has **truncated** them mid-write when edited through the normal file tools. Write
JS files in full with a shell heredoc (`cat > js/file.js <<'EOF' ... EOF`), then
run `node --check js/file.js` in the same step. Verify rendering before moving on
(headless chromium + a screenshot, or the live Quarto preview).

---

## 10. Farrington figures

Two rules started with this chapter and hold for every figure:

- **Pixel layout, not a fixed viewBox.** Each SVG is drawn at the card's real width and redrawn when the width changes (`CUSUM.onWidth`). A 13px label stays 13px on a phone instead of shrinking with the viewBox. Prefer this for any new figure with small labels.
- **Tap targets.** On touch screens (`pointer: coarse`) buttons and sliders are at least 44px tall.

The three figures in `farrington.qmd` follow the MEM figures: one idea a figure, real
data, the marks that are used dark and the rest pale, and each number beside the mark
it belongs to. They share the card, the strip of three numbers, the slider and the
timeline of the Bayes figures (section 14). The chapter loads D3, `viz-kit`,
`cusum-core` (`CUSUM.onWidth`, `CUSUM.fitBox`), `bayes-core`, then its own five files.
The mounts have the classes `bayes-fig farr-fig`. The few new styles are in
`assets/theme.scss` under "Farrington chapter figures", and every rule starts with
`.farr-fig`.

- **Files.** `js/farrington-core.js` holds the data and the method (a port of
  `surveillance::farrington()`), with no drawing, so it also runs in Node and Deno.
  `js/farrington-plot.js` has the parts that the figures share. `js/farrington-line.js`,
  `js/farrington-watch.js` and `js/farrington-outbreak.js` draw Figures 1, 2 and 3.
- **Data.** Weekly cases in Germany from the `surveillance` package: *Salmonella* Hadar
  (`shadar`) in Figures 1 and 2 and *Salmonella* Newport (`salmNewport`) in Figure 3. The
  thresholds of Figure 3 were worked out in R (surveillance 1.27.0) and are stored in
  the file, so work them out again if the data change.
- **Figure 1, the mean or a regression line.** One time axis from 2001 to 2006, with the
  same 7 weeks of the 5 past years in teal. The dotted line is their mean (the way of
  RKI). The regression line is solid through these weeks and dashed from there to the
  chosen week, where it gives the expected count. At rest everything is shown. The button
  **Show how** builds it up in four steps, with one sentence for each. Pressing it again
  goes to the end, and moving the slider stops it. The slider picks another week, and the
  five windows move together. The plot is drawn from two numbers, `pos` (the week) and
  `stage` (0 to 4, how much of the build-up is done).
- **Figure 2, week by week.** The expected count (teal) and the threshold (red, dashed)
  have a step for each week, because each week has its own regression. The lines and the
  bars go on as far as the chosen week. The curve on its side beside this week is the
  distribution of its count if there is no outbreak. The strip is a sum: expected count +
  safety margin = threshold. Each number is rounded before it is used, so the sum on
  screen adds up. Play, the slider, a tap and a sideways drag on the plot all move the week.
- **Figure 3, an old outbreak.** Nothing to press: the four panels answer one question side
  by side. The first has the outbreak of 2011. The other three suppose that the same 4
  counts come back one year later, and show the threshold without reduced weights, in the
  original version and in the improved version. A solid red bar is a week that signals, a
  hollow bar a week that does not. The question can be asked because neither version uses
  the last half year before the week, so the 4 counts do not change their own threshold.
  On a phone the panels stand two by two.
- **Checks.** For weeks 4 to 35 of 2006 the port gives the same trend decisions and signals
  as the package, and thresholds that differ by at most 0.0001. The signals of Figure 3
  were checked with the package on a series that has the 4 counts again in 2012. If the
  data or the method change, check the numbers in the text again, in both languages.
- **Print.** `print/figures/farrington.ts` draws the three Vietnamese frames from
  `js/farrington-core.js`, on the same rules as the RKI frames (1 unit is 1 pt, 146 mm
  wide, smallest text 7.8 pt). What the web page shows on a click is printed: the working
  of the mean in Figure 1, and the threshold of week 26 as panel (a) of Figure 2. In black
  and white, lines differ by their type, and a week that signals has a dot or a solid bar.

---

## 11. MEM figures

The Moving Epidemic Method chapter (`mem.qmd`) has six figures that follow the
steps of Vega et al. (2013), built from real ERVISS data for Croatia.

- **Files.** `js/mem-data.js` (the ERVISS series and the four seasons),
  `js/mem-core.js` (the method itself, no drawing; it also runs in Node),
  `js/mem-shared.js` (the model, the language, the card, steppers and sliders),
  `js/mem-explore.js` (formula strips with live symbols), `js/mem-stage.js`
  (season cells, pooled bars and the histogram on its side), then one file per
  figure: `mem-series`, `mem-map`, `mem-opt`, `mem-threshold`, `mem-intensity`,
  `mem-monitor`.
- **Styles** are in `assets/theme.scss` under "MEM chapter figures". Every
  selector starts with `.mem-fig` (the mount, which is also its `.viz-card`),
  and the short colour names there map onto the `--epr-*` tokens.
  Write every declaration as `property: value`, with a space after the colon:
  Quarto's SCSS analyser reads `opacity:1` as a selector with a pseudo-class,
  and the render then warns that it could not export the colour variables.
- **Roles.** Pre-epidemic weeks and the expected level are teal. Epidemic weeks
  and the live statistic are cobalt. The epidemic threshold is a red dashed
  line. The intensity thresholds are amber (dotted, dashed and solid for I50,
  I90 and I95). An illustrative week, which is not data, is an outlined bar
  with a labelled band under the axis.
- **Formula strips.** Every symbol marked `\class{t-KEY}{...}` in the TeX is
  live: point at it or tap it to light up its marks, and the line under the
  strip explains it. This works with MathJax CHTML (the book) and SVG. A line
  that is wider than its strip, on a phone, is set smaller to fit.
- **Two languages.** The figures speak the language of the page. Each file calls
  `MEM.figure('#viz-...', (mount, keep) => ...)`: the figure is built once, and
  again when the reader switches language (`epr:lang`). `keep(state, keys)`
  carries the reader's choices over. Write each text as `tr(English,
  Vietnamese)` and format each number with `f0` to `f3` or `num(format)`, which
  give a decimal comma in Vietnamese. MathJax's font has no Vietnamese letters, so a
  strip line with words is `{ html }` in Vietnamese, with the words in
  `<span class="mx-w">` (add `t-KEY` to make a word live).
- **Show how.** Figures 4 and 5 play their steps in order: zoom in, rank, fly
  to the pool, slide into the histogram, add the curve, draw the thresholds.
  Pressing the button again skips to the end. In Figure 6, Play goes on from
  the week shown. With reduced motion, every move is instant.
- **Levels** follow Vega et al. (2015): baseline (not above t\*), low, medium,
  high and very high.
- **Week 53.** 2026 has 53 weeks, so in Figure 6 the 2026/27 season is weeks 40
  to 53 and 1 to 19: 33 weeks, in the same part of the year as the other seasons.
- **Print.** `print/figures/mem-figures.R` draws the six figures again for the
  Vietnamese PDF, from the same `js/mem-data.js`. They are 146 mm wide, the text
  width of the PDF, so the text in them keeps its size (6.4 to 8.5 pt). There
  are no buttons: every step is shown at once, values and thresholds are written
  on the plot, and line types and labels still work in black and white. The
  script stops if its numbers differ from the `mem` package.
- **Data** are the ERVISS snapshot of 18 December 2026 (week 26 of 2022 to week
  50 of 2026). After a new snapshot, change `js/mem-data.js`, run the print
  script, and check the numbers in the text, in both languages.
- **Numbers** (thresholds, alert weeks, levels) were checked against R, with
  the `mem` package (2.19) and `sm` for the smoothing. The figures choose the
  smoothing window by AICc, because the paper says it is chosen automatically;
  the package uses a fixed window. With these data both give the same epidemics
  at the default delta. Check again if the data change.

---

## 12. Simulation figures

The chapter on simulated benchmark data (`simulation.qmd`) has six figures, one
per design: additive injection, latent state switching, change point, seasonal
wave, a mechanistic SIR model and season resampling. Every series is simulated
in the browser, so no figure uses real surveillance data.

- **Simulators only.** The figures show how each design makes its data and its
  truth. They run no detection or threshold method: no CUSUM, no MEM or WHO
  thresholds. The text says in a sentence or two how studies used a design.

- **Files.** `js/sim-core.js` holds the random samplers and the six generators,
  with no drawing, so it also runs in Node. `js/sim-shared.js` holds the card,
  the play row, the controls (`SIM.range`, `SIM.seg`), the step rows
  (`SIM.weekRows`) and their drawing helpers (`linePath`, `lineTop`, `stepTop`,
  `barsPath`, `stripPath`, `outlineBar`, `pLabel`, `rowAxis`, `stripLabel`).
  Then there is one file per figure: `sim-inject`, `sim-switch`, `sim-change`,
  `sim-wave`, `sim-sir`, `sim-resample`. The formula strips use
  `js/mem-explore.js` from the MEM chapter, so the chapter loads D3, `sim-core`,
  `sim-shared`, `mem-explore`, then the six figure files.
- **Styles.** Each mount has the classes `mem-fig sim-fig`, so it reuses the
  MEM figure rules: the card, formula strips, legend, play row and the short
  colour names. The new rules are in `assets/theme.scss` under "Simulation
  chapter figures", and every selector there starts with `.sim-fig`. As in the
  MEM rules, write `property: value` with a space after the colon.
- **Tables on phones.** Below 576 px, a table of text inside a
  `::: {.sim-stack}` block shows one block per row: the first cell is its
  title, and every other cell starts with its column name. The rules are in
  `assets/theme.scss` under "Simulation chapter tables", and a short script at
  the end of `simulation.qmd` copies the column names from the header into
  `data-label`. Keep maths out of the header of such a table: the script reads
  the header before MathJax draws it. A table of numbers inside
  `::: {.sim-tight}` keeps its columns with less padding, and scrolls inside its
  own box if it is still too wide.
- **Step rows.** Every figure builds its data in steps, one row per step: the
  step's number and title, its formula strip, the live line under the strip,
  the controls of that step, then its plot, always in that order. The card is
  as wide as the book column, so the rows stay in one column. In the first five
  figures all rows share the week axis and one selected week, the blue line;
  each live line works its row's formula for that week. The resampling figure
  follows one selected season instead, through rows whose axes differ: the
  pool, the draw and the truth. It has its own copy of the row loop, built like
  `SIM.weekRows`.
- **Numbers as shown.** Each live line works its equation with the numbers it
  shows, and each number is rounded as shown before it is used, so the
  arithmetic on screen adds up. Where a rounded number decides something (an
  epidemic week, a level), the generator itself keeps the number at that
  rounding: the wave generator keeps P to 3 decimals, W and H to 2, log H and
  the bell shape to 3 and the wave's term g to 2; the SIR model keeps β, S/N
  and R to 3 decimals and the chance of infection p to 3 significant digits;
  the resampling pool keeps its values to 1 decimal.
- **Controls.** A slider (`SIM.range`) has a filled track, a white thumb, ticks
  with values, the value in a pill, and a line under it that says what the
  value means; it redraws at most once per animation frame. A small choice is a
  segmented control (`SIM.seg`); the arrow keys move between its buttons. Each
  control sits in the row of the formula it changes. On a touch screen the
  thumb grows and every target is at least 44 px tall.
- **Interaction.** A mouse hovers to preview a week and clicks to keep it. A
  finger taps, or drags sideways to scrub. The SVGs have `touch-action: pan-y`,
  so a vertical swipe still scrolls the page. With the rows in focus, the arrow
  keys, Home and End move the week. While the pointer scrubs, a live line may
  grow but not shrink, so the plots do not jump under it. No plot has a drag
  handle: a drag on a plot always picks a week, so the change week τ is a
  slider. Pointing at a blue symbol in a formula keeps its marks (`.dimmable`
  with `data-k`) and dims the rest; a symbol with no marks dims nothing.
- **Show how.** In every figure, **Show how** adds the rows in order, and
  pressing it again skips to the end. **New draw** or a control stops it. Under
  `prefers-reduced-motion`, `SIM.tween` is instant and pauses are capped at
  0.4 s.
- **Roles.** Teal is the baseline: counts without an outbreak or before the
  change, the baseline b and the mean as a dark teal line. Amber is what the
  generator adds or switches on: outbreak cases and weeks, the waves, the
  infections and the mean after a change. The truth strip of the injection,
  switching and change-point figures is amber ink. Cobalt is the selected week
  or season, the controls, and the epidemic weeks of a truth that a rule reads
  from the model (the wave and SIR figures, as in the MEM chapter). Model
  quantities (β, S/N, R) are dark ink, and the line they are compared with is
  dashed. Cuts between intensity levels are amber, dotted, dashed and solid for
  0.4, 0.9 and 0.975, as in the MEM chapter. The levels are grey (low), pale
  amber (medium), amber (high) and amber ink (very high).
- **Seeds and streams.** Each figure starts from a fixed seed, so every reader
  first sees the same draw, and **New draw** moves to the next seed. Each part
  of a draw has its own random stream (`seed * 97` plus an offset), so a control
  changes only what it should: a new k keeps the counts and the start weeks;
  every season draws both of its possible waves, so "1 or 2" and "2" share
  their first waves; a new ρ in the SIR model changes the reports, not the
  epidemic. The resampling figure draws 15 seasons and uses the first m, so a
  larger m adds seasons to the same draw.
- **Layout.** Each SVG is drawn in pixels from the card width (section 10).
  Keep every label and mark inside its SVG: on a phone, shorten a label, widen
  a margin, or move it into the label of the selected item. The wave figure
  hides its level names on phones for this reason.
- **Checks.** The samplers were checked in Node against their means and
  variances (negative binomial: variance/mean 2.003 at φ = 2). Simulation
  checked the delay shares (50%, 42%, 7% and 1% of cases in weeks s to s + 3);
  the mean outbreak size of the injection figure (N/λ = 1.00 over 12,000
  outbreaks); and the wave levels (60.3%, 9.9% and 2.5% of 19,219 waves above
  the three cuts). The meaning of `p` and `r` in `sim.pointSource()` was checked
  by running the package's own R source (version 1.27.0) in webR, and the SIR R
  code was run in webR. The resampling truth puts 16, 20, 3 and 1 of the 40
  seasons in the four levels, as the cuts at the 16th, 36th and 39th smallest
  peak require. In headless Chrome at 1280, 390 and 360 px, no formula
  line overflows, no label or mark leaves its SVG, labels do not overlap, a tap
  picks a week, a sideways drag scrubs without scrolling, a vertical swipe
  scrolls, and a pointer move redraws within one frame. Rerun these checks if
  you change a generator.

---

## 13. RKI figures

The two figures in `rki.qmd` use the weekly hepatitis A counts that come with
the `surveillance` package (Germany, 2001 to 2004). They share the look and the
parts of the Bayes figures (section 14): the card, the strip of three numbers, pale
ordinary weeks and the slider. The steps are played as in the MEM figures (section 11).
The mounts have the classes `bayes-fig rki-fig`. The styles are in `assets/theme.scss`
under "RKI figures", and every rule starts with `.rki-fig`.

- **Files.** `js/rki-core.js` holds the data and the method (a port of
  `surveillance::algo.rki`, checked against the package in every week it can
  judge), with no drawing, so it also runs in Node and Deno.
  `js/rki-steps.js` draws Figure 1 and `js/rki-versions.js` Figure 2. They also need
  `js/viz-kit.js`, `js/cusum-core.js` (`onWidth`, `fitBox`, `subLabel`) and
  `js/bayes-core.js` (`figure`, `strip`, `timeline`, `bar`, `num`).
- **Colours.** Dark teal is the reference weeks and what is computed from them (the
  mean and the standard deviation), cobalt the week being checked, red the threshold and
  the part of a week above it, amber the start of an outbreak. A teal box marks a window
  of reference weeks. The teal is the dark one, as in the MEM figures, because the counts
  are written on the bars in white.
- **Figure 1, one week.** The strip names the three steps of the text. The upper plot has
  one row a year, so the same week of each year is in one column. The lower plot puts the
  reference weeks next to the week being checked on one case axis, with their counts
  written on the bars, so the mean, the two standard deviations and the threshold are
  levels that can be compared by eye. The table for a mean of 20 or less is under the
  slider and is pale when it is not used. "Show each step" plays seven stages
  (`plot.stage(k)`), with the numbers of the chosen week and version. Pointing at a step
  brings its part forward, and pointing at a reference week marks it in both plots.
  Later weeks of the current year are not drawn.
- **Moving between weeks.** `scene().draw(pos)` draws the plot at any `pos`, also between
  two weeks: the boxes slide along the rows, and the enlarged weeks are belts that slide
  behind fixed windows. `week(w)` changes the words when the nearest week changes.
- **Rounded numbers.** The strip writes `m + 2s = ...` when the rounded numbers add up
  to the rounded threshold and `m + 2s ≈ ...` when they do not. The threshold is always
  that of the package.
- **Figure 2, the three versions.** One panel a version, on one time axis and one case
  scale. 2001 and 2002 are past data, 2003 and 2004 are compared. Each panel shows the
  reference weeks of the chosen week and carries their mean on to that week. The four
  buttons go to the four situations of the text, each with a short text that says why the
  versions agree or differ (`STORIES`). If the data change, check these sentences again.
- **Two languages.** All words are in the tables `TEXT`, `SAY` and `STORIES` (`en`, `vi`).
  The figures are drawn again on `epr:lang` and keep the chosen week and version.
- **Print.** `print/figures/rki.ts` draws the two Vietnamese frames for the PDF from
  `js/rki-core.js`. They are drawn for paper, not copied from the screen: 1 unit is 1 pt at
  the text width (146 mm) and the smallest text is 7.8 pt. Figure 1 names the steps on the
  plot itself. Figure 2 marks the four situations with the letters A to D, explains them
  under the panels, and shows the reference weeks of situation D. Every colour has a second
  cue (box, dot, dashes, position), so the figures work in black and white.

---

## 14. Bayes figures

The three figures in `bayes.qmd` share one look and one set of parts, in
`js/bayes-core.js`. The chapter loads D3, `viz-kit` (the card), `cusum-core`
(redrawing when the width changes), `bayes-core`, then one file per figure. Styles
are in `assets/theme.scss` under "Bayes chapter figures", and every rule starts
with `.bayes-fig`, the class that `BAYES.figure()` gives to the mount.

- **Look.** Ordinary weeks are pale, so the few marks that matter stand out: teal
  for the weeks behind the expected count, cobalt for the week being checked, red
  for a threshold and for a week that signals. A week that signals is a full red
  bar, never a paler one. Light grid lines run through the whole plot. Names sit at
  the free end of each line, in the ink tone of its role.
- **Strip.** `BAYES.strip` shows three numbers above every plot, each with its
  name and where it comes from. On a phone it becomes three rows.
- **Timeline.** Figures 1 and 3 have a play button, one week back or on, and a
  slider with a red mark at each week that signals. The plot can also be dragged
  sideways with a mouse or a finger. All of these move one number, `pos`, and the
  plot is drawn from `pos` alone (`scene().draw(pos)`), also between two weeks, so
  every move is smooth and can stop or turn back anywhere. `label(week)` changes the
  words when the nearest week changes. Play stops when the figure leaves the screen.
  Two options, used by the Serfling chapter: `speed` sets how long Play takes for a week,
  and `from` is the week from which it starts the first time.
- **Figure 1, the predictive distribution (`js/bayes-predictive.js`).** Weekly cases
  on the left and the distribution of the chosen week upright on the right share one
  case axis. The distribution is a quantile dotplot (Kay et al. 2016,
  doi:10.1145/2858036.2858558): 100 dots at the quantiles 0.5%, 1.5%, ..., 99.5%, so
  each dot is 1% and at most 5 dots lie above the threshold. A dot is as high as one
  case. The teal bar beside the week is the 95% range of the expected count. The
  chosen week always stands at the same place, and later weeks are not drawn. The
  numbers are those of `surveillance::bayes()` with its defaults, checked for weeks
  7 to 30.
- **Figure 2, BODA (`js/bayes-boda.js`).** Real data: `campyDE` and the `boda()`
  thresholds stored with the package's vignette (8 signals in 261 weeks). Nothing is
  fitted in the browser. One row a year on a shared calendar axis puts the same
  season in the same column. A mouse points at a week, a finger taps or drags
  sideways (a tap near a signal gets the signal), and the arrow keys move by a week
  or a year.
- **Figure 3, reporting delay (`js/bayes-delay.js`).** Filled bars are cases already
  reported, outlined bars are cases still to come, and they fill up as the weeks
  pass. The solid red line is `bodaDelay()` with `delay = TRUE`, the dashed grey line
  with `delay = FALSE`, and the tint between them is what the delay changes. Both
  were worked out in R (surveillance 1.22.1) at the end of each week from 21 to 28
  and are stored in the file, so work them out again if the data change. A phone
  shows 9 weeks instead of 12.
- **Language.** Each figure keeps its words in a `TEXT` object with `en` and `vi`,
  writes numbers with `BAYES.num` (8.1 or 8,1), and is drawn again when the reader
  switches language (`epr:lang`). The chosen week stays the same.
- **Print.** `BAYES.frames.predictive`, `.boda` and `.delay` draw the static frame of
  each figure with the same code, 640 px wide. At 146 mm, the text width of the PDF,
  the smallest text prints at 8 pt. The SVG files in `print/figures/` were made from
  them. In black and white the thresholds still differ from each other (solid and
  dashed), and a week that signals has a dot or a number.

---

## 15. Serfling figures

The three figures in `serfling.qmd` follow the way of the MEM figures (section 11): one
set of real data from the first step to the signal, one figure for each group of steps,
the numbers of the text on the plot, and a year that is watched week by week. They keep
the look of the Bayes figures (section 14): the card, the strip of three numbers, pale
ordinary weeks, the slider and the timeline. The chapter loads D3, `viz-kit`,
`cusum-core` (`CUSUM.pick`, `CUSUM.onWidth`), `bayes-core` (`BAYES.figure`,
`BAYES.strip`, `BAYES.timeline`, `BAYES.num`), then its own five files. The mounts have
the classes `bayes-fig serf-fig`. The new styles are in `assets/theme.scss` under
"Serfling chapter figures", and every rule starts with `.serf-fig`.

- **Files.** `js/serfling-core.js` holds the data and the method (least squares, the
  standard error of the forecast, the two-week rule), with no drawing, so it also runs
  in Node and Deno. `js/serfling-plot.js` draws the parts that the figures share: the
  past years (`past`), the year 1969/70 (`year`) and a heading with its key. Then one
  file per figure: `serfling-baseline` (steps 1 and 2), `serfling-watch` (steps 3 and 4)
  and `serfling-cut` (how many weeks to leave out).
- **Data.** Weekly deaths from pneumonia and influenza in 122 US cities, week 35 of 1964
  to week 34 of 1970. The same numbers are in `assets/data/us-pi-deaths.csv`, which the R
  code of the chapter reads from the web site.
- **The strip is a sum.** Trend + season = baseline in Figure 1, baseline + safety
  margin = threshold in Figure 2. Every number is worked out from the numbers as shown,
  so each sum on screen adds up, and both figures show the same baseline for a week. In
  Figure 1 the season is the baseline minus the trend.
- **Roles.** Teal is the baseline and its two parts (the trend is dotted), amber the
  weeks left out and a wrong result, red the threshold (dashed) and the weeks above it,
  cobalt the chosen week.
- **Figure 1, the baseline.** Each number of the strip has a small chart under it. The
  three small charts have one scale (px per death), so the dark teal bar is as long in the
  season chart as from the trend to the baseline in the last one. Below are the 5 past
  years, with the weeks left out in amber, and the baseline goes on into 1969/70. At rest
  the figure shows week 1 of 1970, the example of step 2.
- **Figure 2, week by week.** The baseline and the threshold are drawn for the whole year,
  and the reports come in as bars, because Serfling works out the threshold in advance.
  The normal curve stands on its side beside the chosen week, with its peak on the baseline
  and 5% of its area (red) above the threshold. It moves along the baseline with the week.
  Two lamps count the weeks in a row above the threshold, and one sentence says what
  follows from them. Play starts at week 48 the first time, a few weeks before the signal.
  A tap or a click goes to a week, and a sideways drag moves through the year.
- **Figure 3, the share left out.** The past years of Figure 1 above the year of Figure 2.
  The slider (0% to 40%) is the only control and sits under both plots, so a hand on a
  phone hides neither. The three buttons under it are the three outcomes, each as wide as
  its part of the slider, and each goes to a typical setting (0%, 15%, 40%). All nine fits
  are worked out once when the page loads.
- **Checks.** Coefficients, standard errors, baselines and thresholds are the same as
  those of `lm()` and `predict()` in R 4.5 for all nine shares (largest relative
  difference 5e-14). With 15% left out, the weeks above the threshold are week 53 of 1969
  to week 9 of 1970, and the signal is in week 1. The CDC reported weeks 1 to 9 at the
  time (Influenza-respiratory disease surveillance report no. 86). Check the numbers in
  the text again, in both languages, if the data change.
- **Print.** `print/figures/serfling.ts` draws the three Vietnamese frames from
  `js/serfling-core.js`, on the same rules as the RKI frames (1 unit is 1 pt, 146 mm
  wide, smallest text 7.8 pt). Figure 1 prints the sum for week 1 of 1970. Figure 2 puts
  step 3 (the curve of week 1, on an axis of its own so that its parts can be named) beside
  step 4 (the whole year, with arrows to weeks 53 and 1). Figure 3 shows three settings of
  the slider one below the other. In black and white, the weeks left out are darker and
  above the cut line, and a week above the threshold has a dot.
