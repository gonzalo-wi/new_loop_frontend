import { describe, expect, it } from 'vitest'
import { formatAnswer, parseInline } from '../formatAnswer'

describe('parseInline', () => {
  it('splits bold spans', () => {
    expect(parseInline('La **Norte** tarda más')).toEqual([
      { text: 'La ', bold: false },
      { text: 'Norte', bold: true },
      { text: ' tarda más', bold: false },
    ])
  })

  it('keeps an unclosed ** as plain text (mid-stream)', () => {
    expect(parseInline('Total **42')).toEqual([
      { text: 'Total ', bold: false },
      { text: '**42', bold: false },
    ])
    expect(parseInline('**a** y **b')).toEqual([
      { text: 'a', bold: true },
      { text: ' y ', bold: false },
      { text: '**b', bold: false },
    ])
  })
})

describe('formatAnswer', () => {
  it('groups paragraphs and lists', () => {
    const blocks = formatAnswer('Resumen de la semana:\nTodo normal.\n\n- Norte: 42 min\n- Sur: 35 min\n\n1. Revisar R12\n2. Revisar R7')
    expect(blocks).toEqual([
      {
        type: 'paragraph',
        lines: [[{ text: 'Resumen de la semana:', bold: false }], [{ text: 'Todo normal.', bold: false }]],
      },
      {
        type: 'list',
        ordered: false,
        items: [[{ text: 'Norte: 42 min', bold: false }], [{ text: 'Sur: 35 min', bold: false }]],
      },
      {
        type: 'list',
        ordered: true,
        items: [[{ text: 'Revisar R12', bold: false }], [{ text: 'Revisar R7', bold: false }]],
      },
    ])
  })

  it('renders headings as bold paragraphs', () => {
    expect(formatAnswer('### **Tiempos**')).toEqual([{ type: 'paragraph', lines: [[{ text: 'Tiempos', bold: true }]] }])
  })

  it('starts a new block when a list follows a paragraph without a blank line', () => {
    expect(formatAnswer('Detalle:\n* uno').map((b) => b.type)).toEqual(['paragraph', 'list'])
  })

  it('returns no blocks for empty text', () => {
    expect(formatAnswer('')).toEqual([])
  })
})
