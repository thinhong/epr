// Post-render step of the pdf-vi profile (Quarto runs it with its bundled Deno).
// Copies each new PDF from _print/ into downloads/, keeping the language folder:
//   _print/vi/cusum.pdf  ->  downloads/vi/cusum.pdf
// The book then publishes downloads/ and the PDF button on the page links to it.
const files = (Deno.env.get("QUARTO_PROJECT_OUTPUT_FILES") ?? "")
  .split("\n").map((f) => f.trim().replaceAll("\\", "/"))
  .filter((f) => f.toLowerCase().endsWith(".pdf"));
for (const f of files) {
  const cut = f.lastIndexOf("_print/");
  if (cut < 0) continue;
  const dest = "downloads/" + f.slice(cut + "_print/".length);
  Deno.mkdirSync(dest.slice(0, dest.lastIndexOf("/")), { recursive: true });
  Deno.copyFileSync(f, dest);
  console.log(`copied ${f} -> ${dest}`);
}

// The joined file of print/make-set.ts is only needed during the build.
try {
  Deno.removeSync("nguong-dich.qmd");
} catch { /* already gone */ }
