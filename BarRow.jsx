export default function BarRow({ label, valueLabel, pct, color = '#F2A626' }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="truncate font-medium text-[#10243A]">{label}</span>
        <span className="shrink-0 text-xs text-[#6B7B88] tnum">{valueLabel}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#10243A]/[0.07]">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.max(Math.min(pct, 100), 3)}%`, background: color }}
        />
      </div>
    </div>
  )
}
