// Layout of the EPR PDFs (A4). Used by _quarto-pdf-vi.yml, for one chapter and for the whole set.
//
// White pages: the order comes from type, white space and a few thin lines. Only the parts to remember
// (callouts and the closing key points) stand in a pale blue box. Source Serif 4 for reading, STIX Two Math for formulas, Inter for the small text (running
// head, captions, tables, labels), JetBrains Mono for code. Oxford blue for titles, cobalt only for
// links and small marks. Section numbers and the labels of steps hang in the left margin.
// Colours are the web tokens in assets/tokens.css.

#let epr-ink = rgb("#14263b")
#let epr-ink-2 = rgb("#42566b")
#let epr-ink-3 = rgb("#647587")
#let epr-blue = rgb("#002147")
#let epr-cobalt = rgb("#1B4DC7")
#let epr-line = rgb("#cfe0f2")
#let epr-surface = rgb("#f1f6fd")

#let epr-margin = 32mm // left and right
#let epr-foot = 28mm   // bottom
#let epr-hang = 16mm   // how far numbers and labels reach into the left margin
#let epr-sans = ("Inter",)
#let epr-display = ("Source Serif 4 Display", "Source Serif 4")
#let epr-mono = ("JetBrains Mono", "DejaVu Sans Mono")
#let epr-maths = ("STIX Two Math", "New Computer Modern Math")

// Space above and below a figure in the text, and between the text and a figure at the top of the
// page. The last one is the sum of the first two less the space between paragraphs (13pt), so a figure
// takes the same room in both places. Typst then needs fewer rounds to settle where the figures go.
#let epr-above = 20pt
#let epr-below = 22pt
#let epr-clearance = 29pt

#let epr-words = (
  vi: (chapter: "Chương", contents: "Mục lục", references: "Tài liệu tham khảo", updated: "Cập nhật ngày"),
  en: (chapter: "Chapter", contents: "Contents", references: "References", updated: "Updated on"),
)
#let epr-word(key) = epr-words.at(text.lang, default: epr-words.en).at(key) // call it inside `context`

// Small text around the page.
#let epr-small(size: 7.8pt, fill: epr-ink-3, ..style, body) = text(font: epr-sans, size: size, fill: fill, ..style, body)
#let epr-rule(paint: epr-line, thickness: 0.5pt) = line(length: 100%, stroke: thickness + paint)

// A number or label in the left margin, on the first line of what follows it.
#let epr-margin-label(body, dy: 0pt) = place(top + left, dx: -epr-hang, dy: dy, box(width: epr-hang - 3.5mm, align(right, body)))

// Steps, callouts and tables stay in one piece, unless they are taller than `limit`. Call it inside
// `context`.
#let epr-tall(body, limit: 180mm) = measure(body, width: page.width - 2 * epr-margin).height > limit

// i18n/lang.lua wraps callouts, algorithm steps (.algo-step), the closing "Key points" section and
// code in the four functions below.
#let epr-label(body) = epr-margin-label(dy: 0.24em, text(font: epr-sans, size: 7.8pt, weight: 600, fill: epr-cobalt, body))
// The pale blue box reaches a little into the margins, so the text in it keeps the edge of the text
// around it.
#let epr-box(above: 22pt, below: 22pt, body) = context block(
  width: 100%,
  fill: epr-surface,
  radius: 3pt,
  inset: (y: 13pt),
  outset: (x: 12pt),
  above: above,
  below: below,
  breakable: epr-tall(body),
  body,
)
#let epr-callout(body) = epr-box(body)
#let epr-step(label, body) = context block(width: 100%, above: 15pt, below: 15pt, breakable: epr-tall(body), {
  if label != none { epr-label(label) }
  body
})
#let epr-summary(title, label: none, body) = epr-box(above: 34pt, below: 34pt, {
  [#heading(level: 2, numbering: none, title)#label]
  body
})
#let epr-code(lang, ..parts) = context {
  let parts = parts.pos().map(part => {
    set par(justify: false, leading: 7pt)
    raw(part, lang: lang, block: true)
  })
  // Ask for room for the first part, so that the code does not start at the very foot of a page.
  let first = calc.min(measure(parts.first(), width: page.width - 2 * epr-margin).height + 11pt, 70mm)
  block(height: first, above: 18pt, below: 0pt, breakable: false)
  v(-first)
  block(width: 100%, stroke: (y: 0.5pt + epr-line), inset: (y: 10pt), above: 0pt, below: 18pt, {
    for (i, part) in parts.enumerate() {
      block(above: if i == 0 { 0pt } else { 14pt }, below: 0pt, breakable: epr-tall(part, limit: 70mm), part)
    }
  })
}

// A figure or table with a caption stays where it is in the text when the page still has room for it.
// Otherwise the text goes on and fills the page, and the figure opens the next page.
// Typst lays the document out several times. At first every figure floats, then this function reads
// where the text of the figure ended up and works out whether the figure fits below it.
#let epr-float(body) = {
  // A mark without height keeps the place in the text. The negative space takes back what the mark
  // adds, so the text after a figure that moved away keeps its normal distance.
  block(height: 0pt, above: epr-above)[#metadata(none)<epr-place>]
  v(-epr-above)
  context {
    let still = { set figure(placement: none); body }
    if epr-tall(still) { return still }
    let mark = query(selector(<epr-place>).before(here())).at(-1, default: none)
    let caption = query(selector(<epr-caption>).after(here())).at(0, default: none)
    if mark != none and caption != none {
      let (text, figure) = (mark, caption).map(m => m.location().position())
      let height = measure(still, width: page.width - 2 * epr-margin).height
      // Now at the top of this page: without it, the text would be higher up.
      let y = if figure.page == text.page and figure.y < text.y { text.y - height - epr-clearance } else { text.y }
      if y + height <= page.height - epr-foot { return still }
    }
    set figure(placement: top)
    body
  }
}
// No page break between a paragraph and what it introduces.
// Before a list or a formula: the last line of the paragraph (epr-tail stands at its end) asks for
// 38pt of room below it, enough for the first lines of what follows. epr-lead takes that room back.
#let epr-tail = box(width: 0pt, height: 38pt, baseline: 38pt)
#let epr-lead(body) = { body; v(-38pt) }
// Before code or steps, which start with a larger block: a paragraph of up to three lines goes along.
#let epr-lead-box(body) = context if epr-tall(body, limit: 40pt) { body } else { block(width: 100%, sticky: true, body) }

// The first page of a chapter: number, title, authors. In the whole set, the contents and the
// reference list open in the same way, with a title only.
#let epr-opener(title, chapter: none, authors: none, url: none, label: none) = context {
  pagebreak(weak: true)
  counter(figure.where(kind: "quarto-float-fig")).update(0)
  counter(figure.where(kind: "quarto-float-tbl")).update(0)
  counter(heading).update(if chapter != none { int(chapter) - 1 } else { 0 })
  [#metadata((chapter: chapter, title: title, authors: authors, url: url))<epr-opener>]
  v(14mm)
  block(width: 100%, below: 13mm, {
    if chapter != none {
      block(below: 12pt, epr-small(size: 9pt, fill: epr-cobalt, weight: 600)[#epr-word("chapter") #chapter])
    }
    [#heading(level: 1, numbering: if chapter != none { "1" } else { none }, title)#label]
    if authors != none { block(above: 19pt, epr-small(size: 10.5pt, fill: epr-ink-2, authors.join(", "))) }
  })
}

// The whole set in one file (nguong-dich.qmd): cover and list of contents.
#let epr-cover(title, subtitle, by: (), site: none, date: none) = page(header: none, footer: none, {
  v(50mm)
  block(below: 30pt, text(font: epr-display, size: 58pt, fill: epr-blue, title))
  text(font: epr-display, size: 18pt, fill: epr-ink-2, subtitle)
  place(bottom + left, block(width: 100%, {
    set par(leading: 0.85em)
    epr-rule()
    v(13pt, weak: true)
    epr-small(size: 9pt, fill: epr-ink, by.join(linebreak()))
    v(20pt, weak: true)
    if site != none { epr-small(size: 9pt, fill: epr-cobalt, link("https://" + site, site)) }
    h(1fr)
    if date != none { context epr-small(size: 9pt)[#epr-word("updated") #date] }
  }))
})
#let epr-contents = {
  context epr-opener(epr-word("contents"))
  context {
    let openers = query(<epr-opener>)
    // One line: number, title, dots, page. The titles of sections stand below the titles of chapters.
    let row(at, number, title, dots: true, ..style) = {
      set text(..style)
      let fill = if dots { box(width: 100%, inset: (x: 5pt), repeat(gap: 3pt, text(size: 7pt, fill: epr-line)[.])) }
      let page-number = align(right, text(number-width: "tabular", str(at.page())))
      let start = if number == false { () } else { (number,) }
      link(at, grid(columns: (..start.map(_ => 11mm), auto, 1fr, 8mm), align: bottom, ..start, title, fill, page-number))
    }
    for (i, m) in openers.enumerate() {
      let at = m.location()
      if at.page() == here().page() { continue } // the list itself
      let (chapter, title) = m.value
      let sections = selector(heading.where(level: 2)).after(at)
      if i + 1 < openers.len() { sections = sections.before(openers.at(i + 1).location()) }
      block(above: 20pt, below: 0pt, breakable: false, {
        row(at, if chapter == none { false } else { chapter }, title, dots: false, size: 12pt, weight: 600, fill: epr-blue)
        for h in query(sections) {
          let number = if h.numbering != none { numbering(h.numbering, ..counter(heading).at(h.location())) }
          block(above: 8pt, below: 0pt, row(h.location(), number, h.body, size: 10pt, fill: epr-ink-2))
        }
      })
    }
  }
}

#let epr-chapter(
  title: none,
  chapter: none, // chapter number in the book, set by i18n/lang.lua
  authors: none, // names of the authors of the chapter
  whole: false,  // true for the whole set in one file (nguong-dich.qmd), which calls the openers itself
  subtitle: none, // this and the next two are for the cover of the whole set
  by: (),
  date: none,
  site: none,    // web address of the book, without https://
  url: none,     // web page of this chapter
  lang: "vi",
  font: ("Source Serif 4",),
  fontsize: 10.5pt,
  doc,
) = {
  set document(title: title, author: if whole { by } else if authors != none { authors } else { () })
  set page(
    margin: (top: 30mm, bottom: epr-foot, x: epr-margin),
    header-ascent: 13mm,
    footer-descent: 11mm,
    header: context {
      let p = here().page()
      let openers = query(<epr-opener>)
      if openers.any(m => m.location().page() == p) { return }
      let now = openers.filter(m => m.location().page() < p)
      if now.len() == 0 { return }
      let (chapter, title) = now.last().value
      epr-small[#if chapter != none [#epr-word("chapter") #chapter#h(0.8em)]#title]
    },
    footer: context {
      let here-url = query(<epr-opener>).filter(m => m.location().page() <= here().page()).at(-1, default: none)
      let to = if here-url != none and here-url.value.url != none { here-url.value.url } else { url }
      if site != none { epr-small(link(to, text(fill: epr-ink-3, site))) }
      h(1fr)
      epr-small(size: 8.4pt, fill: epr-ink-2, counter(page).display("1"))
    },
  )

  // Reading text
  set text(font: font, size: fontsize, lang: lang, fill: epr-ink, hyphenate: false, costs: (runt: 400%))
  set par(justify: true, leading: 0.76em, spacing: 1.25em)
  set block(spacing: 1.25em)
  show strong: it => text(weight: 600, it.body)
  // Links are cobalt. Citations also link, to their entry in the reference list, but keep the colour
  // of the text. In the list itself the addresses are muted: a page of blue would shout.
  let link-fill = state("epr-link-fill", epr-cobalt)
  show link: it => if type(it.dest) == location { it } else {
    let inside = type(it.dest) == label
    context {
      // In its first round Typst does not know the labels yet and would leave the words of the link
      // out, so every line after it would move in the next round.
      let it-or-words = if inside and query(it.dest).len() == 0 { it.body } else { it }
      if inside and str(it.dest).starts-with("ref-") { return it-or-words }
      let fill = link-fill.get()
      set text(fill: fill)
      show raw: set text(fill: fill) // code inside a link, like algo.cusum
      it-or-words
    }
  }
  show ref: it => context if query(it.target).len() == 0 [0.0] else { it }
  set list(marker: text(fill: epr-cobalt)[•], body-indent: 0.7em, spacing: 1.08em)
  set enum(
    numbering: n => text(font: epr-sans, size: 0.86em, weight: 600, fill: epr-blue, number-width: "tabular")[#n],
    body-indent: 0.8em,
    spacing: 1.08em,
  )
  show math.equation.where(block: true): set block(above: 1.3em, below: 1.3em)
  show math.equation: set text(font: epr-maths)

  // Code. No ligatures: with them, Typst 0.13 stored "==" as "<=" in the PDF, so copied code was wrong.
  show raw: set text(font: epr-mono, features: (calt: 0), size: 1.04em)
  show raw.where(block: true): set text(size: 0.91em)
  show raw.where(block: true): set block(fill: none, inset: 0pt)
  set raw(theme: "print/harbor.tmTheme")

  // Section numbers follow the web book: 1.1, 1.2 ... inside chapter 1, and none on pages the book
  // does not number (part pages such as epithreshold.qmd). They hang in the left margin.
  let prefix(..n) = if n.pos().first() == 0 { none } else { n.pos().map(str).join(".") }
  set heading(numbering: prefix, offset: if whole { 0 } else { 1 })
  let titled(it, size) = {
    set text(size: size)
    if it.numbering != none {
      epr-margin-label(text(weight: 400, fill: epr-cobalt, context counter(heading).display(it.numbering)))
    }
    it.body
  }
  show heading: set text(weight: 600, fill: epr-blue)
  show heading: set par(justify: false, leading: 0.5em)
  show heading.where(level: 1): it => {
    set text(font: epr-display, weight: 400, size: 36pt)
    set par(leading: 0.42em)
    block(above: 0pt, below: 0pt, it.body)
  }
  show heading.where(level: 2): it => block(above: 28pt, below: 12pt, sticky: true, titled(it, 15pt))
  show heading.where(level: 3): it => block(above: 21pt, below: 10pt, sticky: true, titled(it, 12pt))
  show heading.where(level: 4): it => block(above: 16pt, below: 9pt, sticky: true, text(size: fontsize, it.body))

  // Figures and tables: numbered like the web book (Hình 1.1), label and caption in the small sans.
  // epr-float decides where they go.
  set figure(numbering: n => { let c = counter(heading).get().first(); if c == 0 [#n] else [#c.#n] }, gap: 12pt)
  set place(clearance: epr-clearance)
  show figure: set block(above: epr-above, below: epr-below)
  let maths-beside-inter(it) = { show math.equation: set text(size: 1.1em); it } // Inter runs larger
  show figure.caption: it => {
    show: maths-beside-inter
    set text(font: epr-sans, size: 8.2pt, fill: epr-ink-2)
    set par(justify: false, leading: 0.64em)
    align(left, block(width: 100%, {
      [#metadata(none)<epr-caption>]
      text(weight: 600, fill: epr-blue)[#it.supplement #context it.counter.display(it.numbering)]
      h(0.8em)
      it.body
    }))
  }

  // Tables: one strong rule above and below, hairlines between the rows.
  set table(
    inset: (x, _) => (left: if x == 0 { 0pt } else { 8pt }, right: 8pt, y: 6.5pt),
    stroke: (_, y) => (
      top: if y == 0 { 0.8pt + epr-blue } else { none },
      bottom: if y > 0 { 0.4pt + epr-line } else { none },
    ),
  )
  set table.hline(stroke: 0.4pt + epr-blue)
  show table: it => stack(dir: ttb, it, line(length: 100%, stroke: 0.8pt + epr-blue))
  show table: set text(font: epr-sans, size: 8.4pt)
  show table: maths-beside-inter
  show table: set par(justify: false, leading: 0.64em)
  show table: set align(start)
  show table.cell.where(y: 0): set text(weight: 600, fill: epr-blue)
  // A table too tall to move as one piece stays where it is and continues on the next page.
  show figure.where(kind: "quarto-float-tbl"): it => context {
    if not epr-tall(it.body) { return it }
    set block(breakable: true)
    block(above: epr-above, below: epr-below, { it.caption; v(12pt, weak: true); it.body })
  }

  // References: a titled section at the very end, with hanging indents.
  // A sticky title does not hold on to this list, so the title asks for room for the first entry too
  // (84pt). Taking that room back, with the 28pt above the title, leaves the usual distance.
  show <refs>: it => {
    if whole {
      epr-opener(epr-word("references"))
    } else {
      block(height: 84pt, above: 28pt, below: 0pt, breakable: false)
      v(-112pt)
      heading(level: 2, numbering: none, epr-word("references"))
    }
    link-fill.update(epr-ink-2)
    set text(size: 8.8pt)
    set par(justify: false, leading: 0.62em, hanging-indent: 1.6em)
    set block(spacing: 0.88em)
    it
  }

  if whole {
    epr-cover(title, subtitle, by: by, site: site, date: date)
  } else {
    epr-opener(title, chapter: chapter, authors: authors, url: url)
  }
  doc
}
