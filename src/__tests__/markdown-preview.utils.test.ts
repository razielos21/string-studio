import { describe, it, expect } from 'vitest'
import { buildMarkdownDoc, detectDirection, markdownToHtml } from '../tools/markdown-preview/markdown-preview.utils'

describe('detectDirection', () => {
  it.each([
    ['Hello world', 'ltr'],
    ['שלום עולם', 'rtl'],
    ['مرحبا بالعالم', 'rtl'],
    ['## 1. מבוא', 'rtl'],
    ['הטמעת Azure OpenAI בארגון', 'rtl'],
    ['The word שלום means peace', 'ltr'],
    ['ראו `npm run build --watch now` כאן', 'rtl'],
    ['[תיעוד](https://docs.python.org/en/latest/index)', 'rtl'],
  ])('%s → %s', (text, expected) => {
    expect(detectDirection(text)).toBe(expected)
  })

  it('returns null without letters', () => {
    expect(detectDirection('123 — 45%')).toBeNull()
  })
})

describe('buildMarkdownDoc', () => {
  it('marks a Hebrew document as RTL', () => {
    expect(buildMarkdownDoc('# שלום\n\nטקסט רגיל')).toContain('<html lang="he" dir="rtl">')
  })

  it('does not claim a language for Arabic script', () => {
    expect(buildMarkdownDoc('مرحبا بالعالم')).toContain('<html lang="" dir="rtl">')
  })

  it('leaves the body of an English document unchanged', () => {
    const md = '# Title\n\nText with [ref][r]\n\n- a\n- b\n\n```js\nx\n```\n\n[r]: https://example.com'
    const doc = buildMarkdownDoc(md)
    expect(doc).toContain('<html lang="en" dir="ltr">')
    expect(doc).toContain(`<body>${markdownToHtml(md)}</body>`)
  })

  it('ignores code blocks when picking the direction', () => {
    const code = '```\n' + 'const value = compute(input)\n'.repeat(20) + '```'
    expect(buildMarkdownDoc(`שלום עולם\n\n${code}`)).toContain('dir="rtl">')
  })

  it('wraps only the blocks that go against the document direction', () => {
    const inHebrew = buildMarkdownDoc('שלום לכולם וברוכים הבאים\n\n## FAQ\n\nEnglish only.\n\nשימוש ב Azure OpenAI GPT Search')
    expect(inHebrew.match(/<div dir="ltr">/g)).toHaveLength(1)
    expect(inHebrew).toContain('<div dir="ltr">\n<p>English only.</p>')

    const inEnglish = buildMarkdownDoc('This is an English document\n\n- שלום\n- עולם')
    expect(inEnglish).toContain('<div dir="rtl">\n<ul>')
  })
})
