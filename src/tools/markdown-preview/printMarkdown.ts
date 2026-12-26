import { buildMarkdownDoc } from './markdown-preview.utils'

const FRAME_ID = 'ss-markdown-print-frame'

/**
 * Opens the browser's print dialog for the rendered Markdown, where the user can pick "Save as PDF".
 * The browser does the text layout, so RTL scripts, emoji and mixed-direction text come out right.
 */
export async function printMarkdown(md: string): Promise<void> {
  // The frame stays in the DOM after printing: some browsers return from print() before they have
  // finished reading the document. The next export replaces it.
  document.getElementById(FRAME_ID)?.remove()

  const frame = document.createElement('iframe')
  frame.id = FRAME_ID
  frame.title = 'Print document'
  frame.tabIndex = -1
  frame.setAttribute('aria-hidden', 'true')
  // No allow-scripts: raw HTML in the Markdown must not run code on our origin.
  // allow-same-origin lets us call print() on the frame; allow-modals lets the dialog open.
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals')
  // Not display:none — Firefox prints a blank page for undisplayed frames.
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  frame.srcdoc = buildMarkdownDoc(md)

  await new Promise<void>((resolve) => {
    frame.addEventListener('load', () => resolve(), { once: true })
    document.body.appendChild(frame)
  })

  frame.contentWindow?.focus()
  frame.contentWindow?.print()
}
