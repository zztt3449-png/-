import { ChevronRight } from 'lucide-react'

export default function PageHeader({ title, subtitle, onBack, right, children }) {
  return (
    <div className="sticky top-0 z-30 border-b border-[#10243A]/[0.07] bg-[#F7F4EC]/88 backdrop-blur-md pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 md:px-8">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[#10243A] shadow-sm transition active:scale-95"
          >
            <ChevronRight size={20} />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-lg text-[#10243A] md:text-xl">{title}</h1>
          {subtitle ? <p className="truncate text-[11px] text-[#6B7B88] md:text-xs">{subtitle}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </div>
  )
}
