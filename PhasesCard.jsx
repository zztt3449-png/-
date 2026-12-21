import { Ruler, Hammer, Cable, Sparkles, Check, ChevronLeft } from 'lucide-react'
import {
  PHASES,
  PHASE_META,
  phaseStatus,
  phasesDone,
  paidForPhase,
  phaseSetupCounts,
  money,
} from '../hooks/calc'

const ICONS = { ruler: Ruler, hammer: Hammer, cable: Cable, sparkles: Sparkles }

const TONE = {
  pending: {
    chip: 'bg-[#10243A]/[0.06] text-[#8A97A3]',
    box: 'bg-[#10243A]/[0.05] text-[#8A97A3]',
    bar: 'bg-[#10243A]/[0.1]',
  },
  active: {
    chip: 'bg-[#F2A626]/22 text-[#B8791A]',
    box: 'bg-[#F2A626]/18 text-[#B8791A]',
    bar: 'bg-[#F2A626]',
  },
  done: {
    chip: 'bg-[#2F8F6B]/15 text-[#257355]',
    box: 'bg-[#2F8F6B]/12 text-[#257355]',
    bar: 'bg-[#2F8F6B]',
  },
}

export default function PhasesCard({ project, currency, onOpen }) {
  const done = phasesDone(project)
  const interactive = typeof onOpen === 'function'

  return (
    <section className="card p-4 md:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-sm text-[#10243A]">مراحل البيت</h2>
          <p className="mt-0.5 text-[11px] text-[#6B7B88]">
            {interactive ? 'اضغط على المرحلة: الحالة وقائمة التجهيز' : 'تقدّم الشغل في هذا البيت'}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[#10243A] px-2.5 py-1 text-[11px] font-bold text-white tnum">
          {done} / {PHASES.length}
        </span>
      </div>

      <div className="mt-3 flex gap-1">
        {PHASES.map((phase) => {
          const status = phaseStatus(project, phase.id)
          return (
            <span
              key={phase.id}
              className={`h-1.5 flex-1 rounded-full transition ${TONE[status].bar}`}
            />
          )
        })}
      </div>

      <div className="mt-3 space-y-1.5">
        {PHASES.map((phase, index) => {
          const status = phaseStatus(project, phase.id)
          const tone = TONE[status]
          const Icon = ICONS[phase.icon] || Sparkles
          const paid = paidForPhase(project, phase.id)
          const setup = phaseSetupCounts(project, phase.id)
          const pendingSetup = setup.total - setup.done

          const body = (
            <>
              <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition ${tone.box}`}>
                {status === 'done' ? <Check size={18} strokeWidth={2.6} /> : <Icon size={18} strokeWidth={1.9} />}
              </div>
              <div className="min-w-0 flex-1 text-right">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-xs text-[#94A3AF] tnum">{index + 1}</span>
                  <span className="truncate text-sm font-bold text-[#10243A]">{phase.name}</span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-[#6B7B88]">
                  {paid > 0 ? `${money(paid, currency)} في هذه المرحلة` : phase.hint}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${tone.chip}`}
                >
                  {PHASE_META[status].label}
                </span>
                {setup.total > 0 ? (
                  <span className="text-[10px] font-semibold text-[#94A3AF] tnum">
                    تجهيز {setup.done}/{setup.total}
                  </span>
                ) : null}
              </div>
              {interactive ? <ChevronLeft size={15} className="shrink-0 text-[#C3CCD4]" /> : null}
            </>
          )

          if (!interactive) {
            return (
              <div key={phase.id} className="flex items-center gap-3 rounded-2xl px-1 py-2">
                {body}
              </div>
            )
          }

          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => onOpen(phase.id)}
              className="flex w-full items-center gap-3 rounded-2xl px-1 py-2 transition hover:bg-[#10243A]/[0.03] active:scale-[0.995]"
            >
              {body}
            </button>
          )
        })}
      </div>
    </section>
  )
}
