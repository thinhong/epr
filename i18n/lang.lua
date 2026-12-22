-- Bilingual pages for the EPR book (English | Tiếng Việt). See i18n/README.md.
--
-- Mark text with a language class:
--   ::: {.lang-en} ... :::   and   ::: {.lang-vi} ... :::        (paragraphs, lists, maths)
--   [English]{.lang-en}[Tiếng Việt]{.lang-vi}                   (headings, captions, short text)
-- Figures, maths and code outside these marks are shared by both languages.
--
-- Web (HTML): both languages stay on the page. This filter tags them with lang="..",
--   and on pages that have Vietnamese text it adds the language switch, the PDF
--   button (only if downloads/<lang>/<page>.pdf exists when the page is built)
--   and the switch script (i18n/lang-head.html, i18n/lang-switch.html).
-- Print (Typst, DOCX, ...): only the language in the document's `lang` is kept.
--   The Vietnamese PDF profile (_quarto-pdf-vi.yml) sets lang: vi. For the layout
--   (print/typst-template.typ) the filter also passes the chapter number, the
--   authors of the chapter (author: in its YAML) and the web address, and marks
--   .algo-step, callouts, code and the closing "Key points" section so that the
--   template can style them.
--   Links to other chapters (cusum.qmd#sec-x) point to their web pages in the
--   same language, since the PDF of a chapter holds that chapter only. In the PDF
--   of the whole set (nguong-dich.qmd, written by print/make-set.ts) they point to
--   the chapter inside the same file.
-- Title: the YAML title stays English (it feeds the sidebar and the browser tab).
--   Put the translation in title-vi: the switch shows it on the web, and the
--   Vietnamese PDF uses it as its title. On the home page (index.qmd) the title is the
--   book title, so title-vi translates the first heading (# Preface) there.

local NAMES = { en = "English", vi = "Tiếng Việt" }
local PDF_LABEL = { en = "Download PDF", vi = "Tải bản PDF" }
local found = {}
local keep = nil -- language kept in non-HTML output
local root = "."
local site = nil -- book site-url, for links to other chapters in a PDF
local set = nil -- pages in the PDF of the whole set (epr-set in its YAML)
local chapters = nil -- book: chapters, from _quarto.yml
local title_vi = nil -- title-vi from the YAML

local function lang_of(el)
  for _, c in ipairs(el.classes) do
    local l = c:match("^lang%-(%a%a)$")
    if l then return l end
  end
end

local function mark(el)
  local l = lang_of(el)
  if not l then return nil end
  found[l] = true
  if keep then
    if l ~= keep then return {} end -- drop the other language
    return nil
  end
  el.attributes["lang"] = l -- correct pronunciation for screen readers
  return el
end

local function read(name)
  local f = io.open(quarto.utils.resolve_path(name), "r")
  if not f then return "" end
  local s = f:read("a")
  f:close()
  return s
end

local function read_file(path)
  local f = io.open(path, "r")
  if not f then return nil end
  local s = f:read("a")
  f:close()
  return s
end

local function exists(path)
  local f = io.open(path, "r")
  if f then f:close() return true end
  return false
end

local function file_size(path)
  local f = io.open(path, "rb")
  if not f then return nil end
  local n = f:seek("end")
  f:close()
  return n
end

local function attr(s)
  return (s:gsub("&", "&amp;"):gsub("\"", "&quot;"):gsub("<", "&lt;"):gsub(">", "&gt;"))
end

-- A chapter is unnumbered when its first level-1 heading has {.unnumbered} or {-}
-- (like index.qmd and references.qmd) or it sets number-sections: false.
local function unnumbered(file)
  local s = read_file(pandoc.path.join({ root, file }))
  if not s then return false end
  if s:match("number%-sections:%s*false") then return true end
  for line in s:gmatch("[^\r\n]+") do
    if line:match("^#%s") then
      return line:match("%.unnumbered") ~= nil or line:match("{%s*%-[%s}]") ~= nil
    end
  end
  return false
end

-- Chapter number of `target` in the book, counted the way the web book counts.
local function chapter_number(chapters, target)
  local n = 0
  local function visit(list)
    for _, item in ipairs(list) do
      local t = pandoc.utils.type(item)
      if t == "table" or t == "Meta" then
        if item.chapters then
          local r = visit(item.chapters)
          if r ~= nil then return r end
        end
      else
        local file = pandoc.utils.stringify(item)
        local un = unnumbered(file)
        if not un then n = n + 1 end
        if file == target then
          if un then return false end
          return n
        end
      end
    end
  end
  local r = visit(chapters or {})
  if r then return r end
  return nil
end

-- Web page of a chapter, in the language of the PDF.
local function web_page(name, anchor)
  return site .. name .. ".html?lang=" .. keep .. (anchor or "")
end

-- Text as a Typst string.
local function str(s)
  return '"' .. s:gsub("\\", "\\\\"):gsub('"', '\\"'):gsub("\n", "\\n") .. '"'
end

-- A list from the YAML as a Typst array of strings. For authors: author: "Name", author: {name: ..},
-- or a list of either.
local function array(list)
  if not list then return nil end
  if pandoc.utils.type(list) ~= "List" then list = { list } end
  local items = {}
  for _, a in ipairs(list) do items[#items + 1] = str(pandoc.utils.stringify(a.name or a)) .. ", " end
  return "(" .. table.concat(items) .. ")"
end

-- A value for print/typst-show.typ, as Typst code: Pandoc would escape the // of a web address.
local function typst(value)
  return value and pandoc.MetaInlines({ pandoc.RawInline("typst", value) })
end

local function meta(m)
  if m["title-vi"] then title_vi = pandoc.utils.stringify(m["title-vi"]) end
  if quarto.doc.is_format("html") then return nil end
  keep = pandoc.utils.stringify(m["lang"] or "en"):sub(1, 2)
  root = quarto.project.directory or "."
  if m["title-" .. keep] then m.title = m["title-" .. keep] end
  local book = m.book
  if not book then return m end
  local rel = pandoc.path.make_relative(quarto.doc.input_file, root):gsub("\\", "/")
  chapters = book.chapters
  local n = chapter_number(chapters, rel)
  if n then m["epr-chapter"] = typst(str(tostring(n))) end
  m["epr-authors"] = typst(array(m.author))
  if m["epr-set"] then
    set = {}
    for _, name in ipairs(m["epr-set"]) do set[pandoc.utils.stringify(name)] = true end
    m["epr-by"] = typst(array(m["epr-by"]))
    m["epr-date"] = typst(str(pandoc.utils.stringify(m["epr-date"])))
  end
  if book["site-url"] then
    site = pandoc.utils.stringify(book["site-url"]):gsub("/*$", "/")
    m["epr-site"] = typst(str((site:gsub("^%a+://", ""):gsub("/$", ""))))
    m["epr-url"] = typst(str(set and site or web_page((rel:gsub("%.qmd$", "")))))
  end
  return m
end

local function div(el)
  if lang_of(el) then
    local r = mark(el)
    -- Print: keep the text, drop the wrapper. Pandoc writes a div as a Typst block without a
    -- width, and Typst then ends every line of a paragraph a little short of the margin.
    if keep and r == nil then return el.content end
    return r
  end
end

-- Does paragraph `p` introduce `nxt`? "text" for a formula, or for a list after a colon.
-- "box" for steps or code after a colon.
local function leads_into(p, nxt)
  if p.t ~= "Para" or not nxt then return nil end
  if nxt.t == "Para" then
    local m = nxt.content[1]
    return #nxt.content == 1 and m.t == "Math" and m.mathtype == "DisplayMath" and "text" or nil
  end
  if not pandoc.utils.stringify(p):match(":$") then return nil end
  if nxt.t == "BulletList" or nxt.t == "OrderedList" then return "text" end
  if nxt.t == "Div" and nxt.classes:includes("algo-step") then return "box" end
  if nxt.t == "RawBlock" and nxt.text:match("^#epr%-code") then return "box" end
end

-- Print: the first words of an algorithm step, "**Bước 1. Tính số ca kỳ vọng.** ...", are split.
-- "Bước 1" becomes the label in the margin, the rest stays as the title of the step.
local function step(el, raw)
  local p = el.content[1]
  if p and p.t == "RawBlock" then p = el.content[2] end -- after "#epr-lead["
  local title = p and p.t == "Para" and p.content[1]
  local label
  if title and title.t == "Strong" then
    local rest = pandoc.utils.stringify(title)
    label = rest:match("^(%S+ %w+)%. ")
    if label then
      local inlines, dot = pandoc.Inlines({}), false
      for _, x in ipairs(title.content) do
        if dot then inlines:insert(x)
        elseif x.t == "Str" and x.text:match("%.$") then dot = true end
      end
      if inlines[1] and inlines[1].t == "Space" then inlines:remove(1) end
      title.content = inlines
    end
  end
  raw(label and "#epr-step[" .. label .. "][" or "#epr-callout[")
end

-- Print: algorithm steps (.algo-step) get their label in the margin. A figure or table with a
-- caption goes to epr-float, which finds its place on the page.
-- A paragraph stays on the same page as the list, formula or code it introduces.
local function layout(blocks)
  if not keep or not quarto.doc.is_format("typst") then return nil end
  local out, changed = pandoc.Blocks({}), false
  local function raw(text)
    out:insert(pandoc.RawBlock("typst", text))
    changed = true
  end
  for i, b in ipairs(blocks) do
    if b.t == "Div" and b.classes:includes("algo-step") then
      step(b, raw)
      out:extend(b.content)
      raw("]")
    else
      local open = b.t == "Div" and b.attributes.__quarto_custom_type == "FloatRefTarget" and "#epr-float["
      local lead = leads_into(b, blocks[i + 1])
      if lead == "text" then
        b.content:insert(pandoc.RawInline("typst", "#epr-tail"))
        open = "#epr-lead["
      elseif lead == "box" then
        open = "#epr-lead-box["
      end
      if open then raw(open) end
      out:insert(b)
      if open then raw("]") end
    end
  end
  return changed and out or nil
end

-- Print: code goes to the template (epr-code) in parts, cut at the blank lines, so that long code
-- continues on the next page between two parts. Typst colours it, in every version of Quarto.
local function code(el)
  if not keep or not quarto.doc.is_format("typst") then return nil end
  local parts, lines = {}, {}
  local function flush()
    if #lines > 0 then parts[#parts + 1] = str(table.concat(lines, "\n")) end
    lines = {}
  end
  for line in (el.text .. "\n"):gmatch("(.-)\n") do
    if line:match("^%s*$") then flush() else lines[#lines + 1] = line end
  end
  flush()
  if #parts == 0 then return {} end
  return pandoc.RawBlock("typst", "#epr-code(" .. str(el.classes[1] or "") .. ", " .. table.concat(parts, ", ") .. ")")
end

local function code_inline(el)
  if not keep or not quarto.doc.is_format("typst") then return nil end
  return pandoc.RawInline("typst", "#raw(" .. str(el.text) .. ")")
end

-- Print: no line break between a number and its neighbours ("tuần 25", "8 ca", "Hình 1.2"), so no
-- line starts or ends with a lone number. A sum such as "100 + 2 × 15 = 130" may break before "=".
local function is_number(s)
  return s:match("^%d$") or s:match("^%d[%d%.,]*%d$")
end
local SIGN = { ["+"] = true, ["−"] = true, ["×"] = true }
local function glue(inlines)
  for i = 2, #inlines - 1 do
    local a, b = inlines[i - 1], inlines[i + 1]
    if inlines[i].t == "Space" and a.t == "Str" then
      local x, y = a.text, b.t == "Str" and b.text or ""
      if (x:match("[^%p%d]$") and is_number((y:gsub("[%%%)%.,:;?]+$", ""))))        -- tuần 25
        or (is_number((x:gsub("^%(", ""))) and not x:match("^%d%d%d%d$") and y:match("^[^%p%d]"))   -- 8 ca
        or SIGN[x] or SIGN[y] or x == "="
        or ((x == "Hình" or x == "Bảng") and b.t == "Cite") then
        inlines[i] = pandoc.Str("\u{a0}")
      end
    end
  end
  return inlines
end

-- Print: a link to another chapter (mem.qmd#sec-x) becomes its web page, or its place in the PDF
-- of the whole set.
local function link(el)
  if not keep or not site then return nil end
  local file, anchor = el.target:match("^%.?/?([^:#?]+)%.qmd(#?.*)$")
  if not file then return nil end
  if set and set[file] then
    el.target = anchor ~= "" and anchor or "#ch-" .. file
  else
    el.target = web_page(file, anchor)
  end
  return el
end

-- Print: a callout becomes a plain box (epr-callout in print/typst-template.typ). Quarto's own
-- Typst callout imports the Font Awesome package, which Quarto 1.8 downloads at every new build.
local function callout(el)
  if not keep or not quarto.doc.is_format("typst") then return nil end
  local out = {}
  if el.title and pandoc.utils.stringify(el.title) ~= "" then
    out[1] = pandoc.RawBlock("typst", "#epr-callout(title: [")
    out[2] = pandoc.Plain(quarto.utils.as_inlines(el.title))
    out[3] = pandoc.RawBlock("typst", "])[")
  else
    out[1] = pandoc.RawBlock("typst", "#epr-callout[")
  end
  for _, b in ipairs(quarto.utils.as_blocks(el.content)) do out[#out + 1] = b end
  out[#out + 1] = pandoc.RawBlock("typst", "]")
  return out
end

-- Print: the closing "Key points" section (its id contains key-points) gets its own look, and in
-- the PDF of the whole set the first heading of a chapter becomes its opener.
local function sections(doc)
  doc.blocks = doc.blocks:walk({ Inlines = glue })
  local out, level = {}, nil
  local function raw(text) out[#out + 1] = pandoc.RawBlock("typst", text) end
  local function call(name, h, args)
    raw("#" .. name .. "([")
    out[#out + 1] = pandoc.Plain(h.content)
    raw("]" .. args)
  end
  for _, b in ipairs(doc.blocks) do
    local h = b.t == "Header"
    if h and level and b.level <= level then
      raw("]")
      level = nil
    end
    if h and b.classes:includes("epr-chapter") then
      local page = b.attributes.page
      local yaml = (read_file(pandoc.path.join({ root, page .. ".qmd" })) or ""):gsub("\r", ""):match("^%-%-%-\n.-\n%-%-%-\n")
      local m = pandoc.read(yaml, "markdown").meta
      local n, by = chapter_number(chapters, page .. ".qmd"), array(m.author)
      b.content = pandoc.Inlines(pandoc.utils.stringify(m["title-" .. keep] or m.title))
      call("epr-opener", b, (n and ", chapter: " .. str(tostring(n)) or "") .. (by and ", authors: " .. by or "") ..
        ", url: " .. str(web_page(page)) .. ", label: <" .. b.identifier .. ">)")
    elseif h and not level and b.identifier:match("key%-points") then
      call("epr-summary", b, ", label: <" .. b.identifier .. ">)[")
      level = b.level
    else
      out[#out + 1] = b
    end
  end
  if level then raw("]") end
  doc.blocks = out
  return doc
end

local function page(doc)
  if keep and quarto.doc.is_format("typst") then return sections(doc) end
  if keep or not found.vi then return nil end
  -- PDF links assume the page sits at the top of the book, like all EPR chapters.
  local stem = pandoc.path.split_extension(pandoc.path.filename(quarto.doc.input_file))
  local dir = quarto.project.directory or "."
  if stem == "index" and title_vi then
    for _, b in ipairs(doc.blocks) do
      if b.t == "Header" then
        b.content = {
          pandoc.Span(b.content, { class = "lang-en", lang = "en" }),
          pandoc.Span(pandoc.Inlines(title_vi), { class = "lang-vi", lang = "vi" }) }
        break
      end
    end
    title_vi = nil
  end
  local bar = '<div class="lang-bar"'
  if title_vi then bar = bar .. ' data-title-vi="' .. attr(title_vi) .. '"' end
  local html = { bar .. '><div class="lang-switch" role="group" aria-label="Language / Ngôn ngữ">' }
  for _, l in ipairs({ "en", "vi" }) do
    html[#html + 1] = string.format(
      '<button type="button" data-set-lang="%s" lang="%s" aria-pressed="false">%s</button>', l, l, NAMES[l])
  end
  html[#html + 1] = "</div>"
  for _, l in ipairs({ "en", "vi" }) do
    local pdf = "downloads/" .. l .. "/" .. stem .. ".pdf"
    if exists(pandoc.path.join({ dir, pdf })) then
      html[#html + 1] = string.format(
        '<a class="btn btn-outline-primary lang-pdf lang-%s" lang="%s" href="%s" download="EPR-%s-%s.pdf">' ..
        '<i class="bi bi-download" aria-hidden="true"></i> %s</a>',
        l, l, pdf, stem, l, PDF_LABEL[l])
    end
  end
  -- The home page offers the PDF of the whole set (print/make-set.ts). It is in Vietnamese only.
  if stem == "index" then
    local pdf = "downloads/vi/nguong-dich.pdf"
    local size = file_size(pandoc.path.join({ dir, pdf }))
    if size then
      local mb = string.format("%.1f", size / 1e6)
      html[#html + 1] = string.format(
        '<a class="btn btn-outline-primary lang-pdf" href="%s" download="EPR-nguong-dich-vi.pdf">' ..
        '<i class="bi bi-download" aria-hidden="true"></i> ' ..
        '<span class="lang-en" lang="en">Download all threshold chapters (PDF in Vietnamese, %s MB)</span>' ..
        '<span class="lang-vi" lang="vi">Tải toàn bộ phần ngưỡng dịch (PDF, %s MB)</span></a>',
        pdf, mb, (mb:gsub("%.", ",")))
    end
  end
  html[#html + 1] = "</div>"
  table.insert(doc.blocks, 1, pandoc.RawBlock("html", table.concat(html)))
  quarto.doc.include_text("in-header", read("lang-head.html"))
  if title_vi then
    -- no flash of the English title before the switch script swaps it
    quarto.doc.include_text("in-header",
      '<style>html[data-lang="vi"] h1.title:not([data-title-ready]){visibility:hidden}</style>')
  end
  quarto.doc.include_text("after-body", read("lang-switch.html"))
  return doc
end

return { { Meta = meta }, { Div = div, Span = mark, Image = mark, Link = link, CodeBlock = code, Code = code_inline, Callout = callout, Blocks = layout }, { Pandoc = page } }
