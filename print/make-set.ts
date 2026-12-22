// Pre-render step of the pdf-vi profile (Quarto runs it with its bundled Deno).
// Joins the pages listed under `render:` in _quarto-pdf-vi.yml into one file, nguong-dich.qmd.
// Quarto then renders it like any other page, so the whole set comes out as
// downloads/vi/nguong-dich.pdf. print/copy-pdfs.ts deletes nguong-dich.qmd at the end.
//
// The words on the cover:
const TITLE = "Ngưỡng dịch";
const SUBTITLE = "Khái niệm và các phương pháp tính";
const BY = [
  "TS. BS. Ong Phúc Thịnh",
  "TS. BS. Phùng Khánh Lâm",
  "Khoa Giám sát, cảnh báo, chuẩn bị và đáp ứng khẩn cấp dịch bệnh, HCDC",
];

const FILE = "nguong-dich.qmd";
const read = (f: string) => Deno.readTextFileSync(f).replaceAll("\r\n", "\n");
const body = (f: string) => read(f).replace(/^---\n[\s\S]*?\n---\n/, "");

const list = read("_quarto-pdf-vi.yml").match(/^ *render:.*\n((?: *- .*\n)+)/m)?.[1] ?? "";
const pages = [...list.matchAll(/- *([\w-]+)\.qmd/g)].map((m) => m[1]).filter((p) => p + ".qmd" !== FILE);

// The date in Viet Nam, whatever the clock of the computer that builds the file.
const date = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

// i18n/lang.lua turns each heading with .epr-chapter into the first page of a chapter. It takes the
// title and the authors from the YAML of the page, and the number from _quarto.yml.
const chapters = pages.map((p) => `# ${p} {#ch-${p} .epr-chapter page="${p}"}\n\n${body(p + ".qmd").trim()}\n`);

Deno.writeTextFileSync(FILE, `---
title: "${TITLE}"
subtitle: "${SUBTITLE}"
epr-set: [${pages.join(", ")}]
epr-by:
${BY.map((b) => `  - "${b}"`).join("\n")}
epr-date: "${date}"
---

\`\`\`{=typst}
#epr-contents
\`\`\`

${chapters.join("\n")}`);
