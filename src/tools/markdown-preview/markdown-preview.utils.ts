import { marked, type Token } from 'marked'

marked.setOptions({ gfm: true, breaks: true })

export function markdownToHtml(md: string): string {
  return marked.parse(md) as string
}

export type Direction = 'ltr' | 'rtl'

const RTL_LETTER = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u
const HEBREW_LETTER = /\p{Script=Hebrew}/u
// Below 50% because RTL technical writing is full of Latin product names and terms.
const RTL_WORD_RATIO = 0.4

/** Drops code spans, link targets and HTML tags, which say nothing about the prose direction. */
function proseOf(raw: string): string {
  return raw
    .replace(/`[^`]*`/g, ' ')
    .replace(/\]\([^)]*\)/g, '] ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/<[^>]*>/g, ' ')
}

/** Dominant direction of the text, or null when it has no letters. */
export function detectDirection(text: string): Direction | null {
  const words = proseOf(text).match(/[\p{L}\p{M}]+/gu)
  if (!words) return null
  const rtlWords = words.filter((w) => RTL_LETTER.test(w)).length
  return rtlWords / words.length >= RTL_WORD_RATIO ? 'rtl' : 'ltr'
}

/** Direction for one top-level block, given the direction of the whole document. */
function blockDirection(token: Token, docDir: Direction): Direction {
  // Headings follow the document so a lone "FAQ" doesn't jump to the other side;
  // code is always LTR through CSS; raw HTML may be an unclosed fragment, so it can't be wrapped.
  if (token.type === 'code' || token.type === 'html' || token.type === 'space') return docDir
  if (token.type === 'heading' && docDir === 'rtl') return docDir
  // In an RTL document, any RTL letter means RTL prose that happens to be heavy on Latin terms.
  if (docDir === 'rtl' && RTL_LETTER.test(proseOf(token.raw))) return docDir
  return detectDirection(token.raw) ?? docDir
}

/** Renders Markdown, wrapping blocks whose direction differs from the document's in a `dir` container. */
function renderBody(tokens: Token[], docDir: Direction): string {
  let html = ''
  let pending: Token[] = []
  const flush = () => {
    if (pending.length > 0) html += marked.parser(pending)
    pending = []
  }
  for (const token of tokens) {
    const dir = blockDirection(token, docDir)
    if (dir === docDir) {
      pending.push(token)
    } else {
      flush()
      html += `<div dir="${dir}">\n${marked.parser([token])}</div>\n`
    }
  }
  flush()
  return html
}

export function buildMarkdownDoc(md: string): string {
  const tokens: Token[] = marked.lexer(md)
  const prose = tokens.filter((t) => t.type !== 'code').map((t) => t.raw).join('\n')
  const dir = detectDirection(prose) ?? 'ltr'
  // Only name a language we can tell from the script; Arabic script alone could be Arabic, Persian or Urdu.
  const lang = dir === 'ltr' ? 'en' : HEBREW_LETTER.test(prose) ? 'he' : ''
  const html = renderBody(tokens, dir)
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Markdown Preview</title>
<base target="_blank" rel="noopener noreferrer">
<style>
*,*::before,*::after{box-sizing:border-box}
body{margin:0;padding:2rem 2.5rem;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:15px;line-height:1.75;color:#1a1a2e;background:#ffffff;max-width:860px;margin-left:auto;margin-right:auto}
h1,h2,h3,h4,h5,h6{margin:1.5em 0 0.5em;font-weight:700;line-height:1.3;color:#0d0d1a}
h1{font-size:2em;border-bottom:2px solid #e2e8f0;padding-bottom:.4em}
h2{font-size:1.5em;border-bottom:1px solid #e2e8f0;padding-bottom:.3em}
h3{font-size:1.25em}
p{margin:0.75em 0}
a{color:#4f46e5;text-decoration:underline}
a:hover{color:#3730a3}
code{font-family:'SFMono-Regular',Consolas,monospace;font-size:.875em;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:4px;padding:.15em .4em;direction:ltr;unicode-bidi:isolate}
pre{background:#1e1e2e;color:#cdd6f4;border-radius:8px;padding:1.25em 1.5em;overflow-x:auto;margin:1em 0;direction:ltr;text-align:left}
pre code{background:none;border:none;padding:0;font-size:.875em;color:inherit}
blockquote{margin:1em 0;padding:.5em 1em;border-inline-start:4px solid #6366f1;background:#f8f7ff;color:#4b5563;border-start-end-radius:6px;border-end-end-radius:6px}
blockquote p{margin:0}
ul,ol{padding-inline-start:1.75em;margin:.75em 0}
li{margin:.3em 0}
li:has(>input[type=checkbox],>p>input[type=checkbox]){list-style:none}
table{border-collapse:collapse;width:100%;margin:1em 0}
th,td{border:1px solid #e2e8f0;padding:.5em .75em}
th:not([align]),td:not([align]){text-align:start}
th{background:#f8fafc;font-weight:600}
tr:nth-child(even){background:#fafafa}
img{max-width:100%;height:auto;border-radius:6px}
hr{border:none;border-top:1px solid #e2e8f0;margin:2em 0}
/* Filling a margin box on an edge makes Chromium drop its own date/title/URL there. */
@page{
margin:18mm 16mm;
@top-center{content:""}
@bottom-center{content:counter(page) " / " counter(pages);direction:ltr;font:9pt sans-serif;color:#64748b}
}
@media print{
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{max-width:none;padding:0;font-size:11pt;line-height:1.6}
h1,h2,h3,h4,h5,h6{break-after:avoid}
body>:first-child{margin-top:0}
pre{white-space:pre-wrap;overflow-wrap:anywhere}
tr,img,blockquote{break-inside:avoid}
}
</style>
</head>
<body>${html}</body>
</html>`
}
