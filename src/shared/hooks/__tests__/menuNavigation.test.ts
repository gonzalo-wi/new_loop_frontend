import { describe, expect, it } from 'vitest'
import { nextMenuIndex } from '../menuNavigation'

describe('nextMenuIndex', () => {
  it('moves down and wraps', () => {
    expect(nextMenuIndex('ArrowDown', 0, 2)).toBe(1)
    expect(nextMenuIndex('ArrowDown', 1, 2)).toBe(0)
  })
  it('moves up and wraps', () => {
    expect(nextMenuIndex('ArrowUp', 1, 2)).toBe(0)
    expect(nextMenuIndex('ArrowUp', 0, 2)).toBe(1)
  })
  it('starts from the ends when nothing is focused', () => {
    expect(nextMenuIndex('ArrowDown', -1, 3)).toBe(0)
    expect(nextMenuIndex('ArrowUp', -1, 3)).toBe(2)
  })
  it('jumps with Home and End', () => {
    expect(nextMenuIndex('Home', 2, 3)).toBe(0)
    expect(nextMenuIndex('End', 0, 3)).toBe(2)
  })
  it('ignores other keys and empty menus', () => {
    expect(nextMenuIndex('a', 0, 3)).toBeNull()
    expect(nextMenuIndex('ArrowDown', 0, 0)).toBeNull()
  })
})
