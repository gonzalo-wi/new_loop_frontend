import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { nextMenuIndex } from './menuNavigation'

const GAP_PX = 4
const MENU_Z_INDEX = 9999

/**
 * Open/close state of a button menu: closes on outside click, Escape (focus goes back to the button),
 * Tab, scroll and resize; moves focus between items with the arrow keys. The menu is placed with
 * `fixed` so a panel with `overflow-hidden` does not clip it. It closes if `disabled` turns true.
 */
export function useMenu(disabled = false) {
  const [open, setOpen] = useState(false)
  const [style, setStyle] = useState<CSSProperties>({})
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const items = useCallback(
    () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []),
    [],
  )
  const focusItem = useCallback((index: number) => items()[index]?.focus(), [items])

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) triggerRef.current?.focus()
  }, [])

  const openMenu = useCallback(() => {
    if (disabled) return
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) setStyle({ position: 'fixed', top: rect.bottom + GAP_PX, right: window.innerWidth - rect.right, zIndex: MENU_Z_INDEX })
    setOpen(true)
  }, [disabled])

  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])

  // Keyboard users land on the first option.
  useEffect(() => {
    if (open) focusItem(0)
  }, [open, focusItem])

  useEffect(() => {
    if (!open) return
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) close(false)
    }
    const onDismiss = () => close(false)
    document.addEventListener('mousedown', onMouseDown)
    window.addEventListener('resize', onDismiss)
    window.addEventListener('scroll', onDismiss, true)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('resize', onDismiss)
      window.removeEventListener('scroll', onDismiss, true)
    }
  }, [open, close])

  const onTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' && !open) {
      e.preventDefault()
      openMenu()
    }
  }

  const onMenuKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close(true)
      return
    }
    if (e.key === 'Tab') {
      close(false)
      return
    }
    const list = items()
    const next = nextMenuIndex(e.key, list.indexOf(document.activeElement as HTMLElement), list.length)
    if (next !== null) {
      e.preventDefault()
      focusItem(next)
    }
  }

  return { open, style, triggerRef, menuRef, openMenu, close, onTriggerKeyDown, onMenuKeyDown }
}
