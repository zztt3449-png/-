import { Minus, Plus } from 'lucide-react'

export default function Stepper({ value = 0, onChange }) {
  const v = Math.max(0, Math.floor(Number(value) || 0))
  return (
    <div className="flex items-center gap-1 rounded-2xl bg-[#F7F4EC] p-1">
      <button
        type="button"
        aria-label="إنقاص"
        onClick={() => onChange(Math.max(0, v - 1))}
        disabled={v === 0}
        className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#10243A] shadow-sm transition active:scale-90 disabled:opacity-35"
      >
        <Minus size={16} strokeWidth={2.6} />
      </button>
      <span className="w-8 text-center font-display text-lg text-[#10243A] tnum">{v}</span>
      <button
        type="button"
        aria-label="زيادة"
        onClick={() => onChange(v + 1)}
        className="grid h-10 w-10 place-items-center rounded-xl bg-[#10243A] text-white shadow-sm transition active:scale-90"
      >
        <Plus size={16} strokeWidth={2.6} />
      </button>
    </div>
  )
}
