# Bilingual pages (English | Tiếng Việt)

A translated page holds both languages in one `.qmd` file. Readers pick the language with the
switch under the page title. The choice is remembered, and `?lang=vi` in the address opens the
Vietnamese text directly (for example `https://thinhong.github.io/epr/cusum.html?lang=vi`).
Pages without Vietnamese text are not changed and show no switch.

## Translate a page

1. Wrap the English text in `::: {.lang-en}` and put the Vietnamese right after it in `::: {.lang-vi}`.
   For headings, captions and short lines, use `[English]{.lang-en}[Tiếng Việt]{.lang-vi}`.
   Keep the old heading anchor: `## [..]{.lang-en}[..]{.lang-vi} {#old-anchor}`.
   Put a callout inside each language block, with the title in that language
   (`::: {.callout-note title="Ý chính"}`). The switch translates its screen-reader label.
2. Leave figures, maths and code outside the language marks, so they are written once.
   Maths that contains words (for example `\text{signal when}`) goes inside each language block.
3. In Vietnamese text, cite figures as `Hình [-@fig-id]`, write decimals with a comma (3,05),
   and inside maths write decimals as `\text{0,05}` (Typst prints `0{,}05` as "0, 05").
   Avoid `\!` in maths that goes to the PDF: `\max\!\left(` printed "max" on top of "(".
   Use `\:` for a medium space, not `\;`: Pandoc turns `\;` into a zero-width space in Typst.
4. Put sentences about clicking or hovering in `[..]{.content-visible when-format="html"}` and give
   the printed wording in `[..]{.content-visible unless-format="html"}`.
5. Keep the YAML `title` in English or language-neutral (CUSUM, RKI, MEM). Spans in YAML titles
   break the sidebar and the browser tab. Put the translation in `title-vi: "..."`: the switch
   shows it as the page title (and in the top bar on phones), and the Vietnamese PDF uses it. The
   sidebar stays in English. Name the authors of the chapter in `author:` (one name, or a list):
   the web page and the PDF show them under the title. `_quarto.yml` gives no author for the whole
   book, because the preface names the group that wrote it.
   The home page (`index.qmd`) shows the book title, so `title-vi` translates its heading
   (`# Preface`) there.
6. Inside each figure div, add the static frame for the PDF:
   `::: {.content-visible unless-format="html"}` then `![](print/figures/<figure>.vi.png){.lang-vi}`.
7. Link other chapters as `[MEM](mem.qmd#sec-id)`, not with `@sec-id`: a PDF holds one page, so
   cross-chapter references cannot resolve there. In the PDF these links open the web page in
   the same language. In the PDF of the whole set they go to that place in the file.
8. Tables: put both languages in each cell, `[..]{.lang-en}[..]{.lang-vi}`, and in the caption.
   On phones, each row of a table on a bilingual page shows as a card, with the column name above
   each value. The card shows the column name as plain text, so write φ or ARL₀ as characters in the
   header row, not as maths.
9. Add the page to `project: render` in `_quarto-pdf-vi.yml`, above `nguong-dich.qmd`. It then gets
   its own PDF and also joins the PDF of the whole set.
10. Add new terms to `glossary.csv` (UTF-8; `status` is `draft` until a second reader checks it).
11. Cite as usual (`[@key]`). Vietnamese text says "và cộng sự" in full, not "và c.s." or "et al.":
    `chicago-vi.csl` does this in the PDF, and the switch does it on the web page.
12. Start each algorithm step (`::: {.algo-step}`) with its number and title in bold:
    `**Bước 1. Tính số ca kỳ vọng.** ...`. The PDF puts "Bước 1" in the margin.

## Build

```bash
quarto render --profile pdf-vi --to typst   # Vietnamese PDFs -> downloads/vi/, with the whole set in nguong-dich.pdf
quarto preview                               # the book; bilingual pages show the switch and PDF button
```

GitHub Actions runs both on every push (`.github/workflows/publish.yml`), so `downloads/` and
`_print/` are not committed.

## The whole set in one PDF

`downloads/vi/nguong-dich.pdf` holds all pages listed in `_quarto-pdf-vi.yml`: cover, contents, the
chapters in that order, and one reference list. The home page has a button for it.

- Before the build, `print/make-set.ts` joins the pages into `nguong-dich.qmd`, and Quarto renders
  this file like any other page. `print/copy-pdfs.ts` deletes it at the end, so it cannot be
  rendered alone: always build all PDFs with the command above.
- The words on the cover (title, subtitle, names) are at the top of `print/make-set.ts`. The date is
  the day of the build.
- `simulation.qmd` has no Vietnamese text yet, so it is not in the list. Links to it open the web page.

## PDF layout

`print/typst-template.typ` lays out the PDFs. The pages are white and plain: type, white space and
a few thin lines. Only callouts and the closing key points stand in a pale blue box.

- Opener with the chapter number, the title and the authors. The book title is not printed. Pages
  the book does not number, such as the part page `epithreshold.qmd`, get no chapter label and no
  section numbers.
- The web address stands at the foot of every page and links to the web page of the chapter. It
  comes from `site-url` in `_quarto.yml`.
- Source Serif 4 for the text, STIX Two Math for formulas, Inter for the small text around them
  (running head, captions, tables, labels) and JetBrains Mono for code. The web pages keep their
  Inter body.
- Section numbers and the labels of steps ("Bước 1") hang in the left margin. Sections, figures and tables are numbered like the web book (1.1, Hình 1.1).
- A figure or table with a caption stays where it is in the `.qmd` file, right after the text before
  it. When the page has no room left for it, the text goes on and the figure opens the next page. No
  `placement` setting is needed in the `.qmd` files. A table taller than 180 mm stays in the text and
  continues on the next page.
- Code stands between two thin lines, coloured by `print/harbor.tmTheme`. It continues on the next
  page at a blank line (a part taller than 70 mm may break inside).
- A pale blue box marks what to remember: callouts (their title, such as "Ý chính", is shown on the
  web only) and the closing key points (the heading id must contain `key-points`).
- A paragraph that introduces a formula, or that ends with a colon before a list, steps or code, is
  not left alone at the foot of a page. A line does not break between a number and the word before or
  after it ("tuần 25", "8 ca").
- The reference list is the last section ("Tài liệu tham khảo"), and citations link to it.

Settings:

- The chapter number comes from the page's place in `book: chapters` in `_quarto.yml`, counted like
  the web book (unnumbered pages such as `index.qmd` are skipped).
- Colours and fonts are set at the top of `print/typst-template.typ` and follow `DESIGN.md`
  (colours are the web tokens in `assets/tokens.css`).
- To keep the build the same everywhere, Typst uses the font files in `fonts/`. A new weight or
  style must be added there as a file; otherwise CI may fall back to another font.

## Files

| File | Job |
|---|---|
| `i18n/lang.lua` | Web: tags languages, adds the switch and PDF button, passes `title-vi` to the switch. PDF: keeps one language, uses `title-vi` as the title, passes the chapter number, the authors and the web address to the template, marks callouts, steps, code and key points for it, points chapter links to the web or, in the whole set, to their place in the file. |
| `i18n/lang-head.html` | Picks the language before the page is drawn; switch styles; table cards on phones. |
| `i18n/lang-switch.html` | Switch behaviour (text, title, captions, table labels, citations); sends the `epr:lang` event that figures can listen to. |
| `i18n/chicago-vi.csl` | Citation style of the Vietnamese PDFs: Chicago author-date (18th edition, from pandoc 3.10) with "et al." written as "và cộng sự". Licence: CC BY-SA 3.0. |
| `i18n/_language-vi.yml` | Vietnamese labels Quarto prints itself (Hình, Bảng, Mục lục ...). |
| `i18n/glossary.csv` | English to Vietnamese terms, with sources. |
| `_quarto-pdf-vi.yml` | Vietnamese PDF settings: Typst, A4, fonts, citations, template, page list. |
| `print/typst-template.typ` | Layout of the PDFs: cover, contents, opener, head and foot of the page, numbering, steps, code, captions, tables, references. |
| `print/typst-show.typ` | Passes the title, chapter number, authors and web address to the layout. |
| `print/harbor.tmTheme` | Colours of the R code in the PDFs. |
| `print/make-set.ts` | Joins the pages into `nguong-dich.qmd` for the PDF of the whole set. |
| `print/copy-pdfs.ts` | Copies `_print/vi/*.pdf` to `downloads/vi/` and deletes `nguong-dich.qmd`. |
| `print/figures/` | Static frames of the interactive figures for the PDF. |
| `print/figures/rki.ts`, `farrington.ts`, `serfling.ts` | Draw the print figures of the RKI, Farrington and Serfling chapters from `js/rki-core.js`, `js/farrington-core.js` and `js/serfling-core.js`. Run them from the project root after a change there: `quarto run print/figures/serfling.ts`. |
| `print/figures/mem-figures.R` | Draws the print figures of the MEM chapter from `js/mem-data.js`, 146 mm wide (the text width of the PDF). Run it from the project root after a change to the data or to that width: `Rscript print/figures/mem-figures.R`. |
| `fonts/` | Source Serif 4 (text and headings, with its Display cut for the title), STIX Two Math (formulas), Inter (small text) and JetBrains Mono (code), all under the SIL Open Font License 1.1 (`OFL-Inter.txt`, `OFL-SourceSerif4.txt`, `OFL-STIXTwoMath.txt`, `OFL-JetBrainsMono.txt`). |

## Still to do

- CUSUM figures: Vietnamese labels that switch with the page (listen for `epr:lang`), numbers with
  `Intl.NumberFormat("vi-VN")`, and a print mode for the static frames. The MEM, RKI, Bayes,
  Farrington and Serfling figures already do this (see `DESIGN.md`, sections 10, 11, 13, 14 and 15).
- The two CUSUM frames in `print/figures/` (`cusum-line.vi.svg`, `cusum-threshold.vi.svg`) have
  Vietnamese labels. They do not update by themselves: after a change to `js/cusum.js` or
  `js/cusum-epi.js`, make them again.
- The two RKI frames (`rki-steps.vi.svg`, `rki-versions.vi.svg`) are drawn by `print/figures/rki.ts`
  from the data and method in `js/rki-core.js`. After a change there, run
  `quarto run print/figures/rki.ts` from the project root. The three Serfling frames
  (`serfling-baseline.vi.svg`, `serfling-watch.vi.svg`, `serfling-cut.vi.svg`) work in the
  same way, with `print/figures/serfling.ts` and `js/serfling-core.js`, and so do the three
  Farrington frames (`farrington-line.vi.svg`, `farrington-watch.vi.svg`,
  `farrington-outbreak.vi.svg`), with `print/figures/farrington.ts` and `js/farrington-core.js`.
- The three Bayes frames (`bayes-predictive.vi.svg`, `bayes-boda.vi.svg`, `bayes-delay.vi.svg`) are
  drawn by the figures' own code (`BAYES.frames` in `js/bayes-*.js`) in a headless browser. After a
  change there, make them again.
