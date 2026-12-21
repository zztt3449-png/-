import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, AlertTriangle } from 'lucide-react'

const listeners = new Set()

export function showToast(message, kind = 'ok') {
  listeners.forEach((l) => l({ id: Math.random().toString(36).slice(2), message, kind }))
}

export default function ToastHost() {
  const [items, setItems] = useState([])

  useEffect(() => {
    const listener = (t) => {
      setItems((prev) => [...prev, t])
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== t.id)), 2800)
    }
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, [])

  const host = typeof document !== 'undefined' ? document.getElementById('app-shell') : null
  if (!host || items.length === 0) return null

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] z-[70] flex flex-col items-center gap-2 px-6 md:bottom-8">
      {items.map((t) => (
        <div
          key={t.id}
          className="sheet flex items-center gap-2 rounded-xl bg-[#10243A] px-4 py-2.5 text-sm text-white shadow-xl"
        >
          {t.kind === 'error' ? (
            <AlertTriangle size={16} className="shrink-0 text-[#F2A626]" />
          ) : (
            <Check size={16} className="shrink-0 text-[#F2A626]" />
          )}
          <span>{t.message}</span>
        </div>
      ))}
    </div>,
    host
  )
}
