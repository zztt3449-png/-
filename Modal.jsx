import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, subtitle, children, footer }) {
  if (!open) return null
  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') : null
  if (!host) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
    >
      <div className="absolute inset-0 bg-[#0B1C2C]/45 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className="sheet relative flex w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl md:max-w-md md:rounded-[26px]"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1.25rem)' }}
      >
        <div className="flex shrink-0 items-start gap-3 border-b border-[#10243A]/[0.07] px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="font-display text-base text-[#10243A]">{title}</div>
            {subtitle ? <div className="mt-0.5 text-[11px] text-[#6B7B88]">{subtitle}</div> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#10243A]/[0.05] text-[#6B7B88] transition active:scale-95"
          >
            <X size={17} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer ? (
          <div className="shrink-0 border-t border-[#10243A]/[0.07] px-5 py-3 pb-[calc(env(safe-area-inset-bottom)+0.9rem)] md:pb-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    host
  )
}
