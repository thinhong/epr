// Passes the page's metadata to epr-chapter() in print/typst-template.typ.
// i18n/lang.lua writes the epr-* values as Typst code, so they need no quotes here.
#show: doc => epr-chapter(
$if(title)$
  title: [$title$],
$endif$
$if(epr-chapter)$
  chapter: $epr-chapter$,
$endif$
$if(epr-authors)$
  authors: $epr-authors$,
$endif$
$if(epr-set)$
  whole: true,
  subtitle: [$subtitle$],
  by: $epr-by$,
  date: $epr-date$,
$endif$
$if(epr-site)$
  site: $epr-site$,
  url: $epr-url$,
$endif$
$if(lang)$
  lang: "$lang$",
$endif$
$if(mainfont)$
  font: ("$mainfont$",),
$endif$
$if(fontsize)$
  fontsize: $fontsize$,
$endif$
  doc,
)
