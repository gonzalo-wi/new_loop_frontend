import { useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { EXPORT_OPTIONS, type ExportFormat } from '@/shared/lib/exportRows'
import { useMenu } from '@/shared/hooks/useMenu'

type Props = {
  onSelect: (format: ExportFormat) => void
  /** Classes of the trigger button, so each place keeps its own look. */
  className: string
  disabled?: boolean
  /** Work in flight: the button looks disabled and ignores activation but keeps keyboard focus. */
  busy?: boolean
  title?: string
  describedBy?: string
  children: React.ReactNode
}

/** A button that asks which format to export in. The caller does the export in `onSelect`. */
export function ExportMenu({ onSelect, className, disabled, busy, title, describedBy, children }: Props) {
  const menuId = useId()
  const menu = useMenu(busy)

  const choose = (format: ExportFormat) => {
    menu.close(true)
    onSelect(format)
  }

  return (
    <>
      <button
        ref={menu.triggerRef}
        type="button"
        disabled={disabled}
        aria-disabled={busy || undefined}
        title={title}
        aria-describedby={describedBy}
        aria-haspopup="menu"
        aria-expanded={menu.open}
        aria-controls={menu.open ? menuId : undefined}
        onClick={() => {
          if (busy) return
          if (menu.open) menu.close(false)
          else menu.openMenu()
        }}
        onKeyDown={menu.onTriggerKeyDown}
        className={className}
      >
        {children}
        <ChevronDown size={12} aria-hidden className={`transition-transform duration-150 ${menu.open ? 'rotate-180' : ''}`} />
      </button>
      {menu.open && (
        <div
          ref={menu.menuRef}
          id={menuId}
          role="menu"
          aria-label="Formato de exportación"
          style={menu.style}
          onKeyDown={menu.onMenuKeyDown}
          className="min-w-36 overflow-hidden rounded-lg border border-zinc-200 bg-white p-1 shadow-lg"
        >
          {EXPORT_OPTIONS.map((option) => (
            <button
              key={option.format}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => choose(option.format)}
              className="flex w-full items-center rounded-sm px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500/40"
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
