// A tiny Markdown subset for assistant answers: paragraphs, bullet and numbered lists, headings
// (shown as bold) and **bold**. It returns data, never HTML, so nothing from the model is injected.

export type InlineSpan = { text: string; bold: boolean }
export type AnswerLine = InlineSpan[]

export type AnswerBlock =
  | { type: 'paragraph'; lines: AnswerLine[] }
  | { type: 'list'; ordered: boolean; items: AnswerLine[] }

const BULLET = /^\s*[-*•]\s+(.*)$/
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/
const HEADING = /^\s*#{1,6}\s+(.*)$/

export function parseInline(text: string): AnswerLine {
  const spans: AnswerLine = []
  const parts = text.split('**')
  // An odd count of ** means the last one is unclosed (often mid-stream): keep it as plain text.
  const closed = parts.length % 2 === 1
  parts.forEach((part, i) => {
    const bold = i % 2 === 1 && (closed || i < parts.length - 1)
    const value = !bold && i % 2 === 1 ? `**${part}` : part
    if (value !== '') spans.push({ text: value, bold })
  })
  return spans
}

export function formatAnswer(text: string): AnswerBlock[] {
  const blocks: AnswerBlock[] = []
  let current: AnswerBlock | null = null

  const close = () => {
    if (current) blocks.push(current)
    current = null
  }

  for (const rawLine of text.split(/\r?\n/)) {
    if (rawLine.trim() === '') {
      close()
      continue
    }
    const bullet = BULLET.exec(rawLine)
    const numbered = bullet ? null : NUMBERED.exec(rawLine)
    const listMatch = bullet ?? numbered
    if (listMatch) {
      const ordered = numbered !== null
      if (!current || current.type !== 'list' || current.ordered !== ordered) {
        close()
        current = { type: 'list', ordered, items: [] }
      }
      current.items.push(parseInline(listMatch[1]))
      continue
    }
    const heading = HEADING.exec(rawLine)
    if (heading) {
      close()
      blocks.push({ type: 'paragraph', lines: [[{ text: heading[1].replace(/\*\*/g, ''), bold: true }]] })
      continue
    }
    if (!current || current.type !== 'paragraph') {
      close()
      current = { type: 'paragraph', lines: [] }
    }
    current.lines.push(parseInline(rawLine.trim()))
  }
  close()
  return blocks
}
