import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Copy, BarChart3, DoorOpen, Layers } from 'lucide-react'
import { useAppData } from '../hooks/useAppData'
import { roomSummary, roomsSummary, projectTypeMap, projectMoney, phaseStatus, PHASE_META, PHASES, money, plainNumber } from '../hooks/calc'
import PageHeader from '../components/PageHeader'
import BarRow from '../components/BarRow'
import Chart from '../components/Chart'
import TypeIcon from '../components/TypeIcon'
import MoneyCard from '../components/MoneyCard'
import PhasesCard from '../components/PhasesCard'
import { showToast } from '../components/Toast'

export default function Summary() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { projects, rooms, typeMap, currency, loading } = useAppData()
  const [copied, setCopied] = useState(false)

  const project = projects.find((p) => p.id === projectId)
  const projectRooms = useMemo(() => rooms.filter((r) => r.projectId === projectId), [rooms, projectId])
  // Prices come from this house, not from the global defaults.
  const effMap = useMemo(() => projectTypeMap(project, typeMap), [project, typeMap])
  const totals = useMemo(() => roomsSummary(projectRooms, effMap), [projectRooms, effMap])
  const cash = useMemo(() => projectMoney(project, totals.value), [project, totals.value])

  const perRoom = useMemo(
    () => projectRooms.map((room) => ({ room, ...roomSummary(room, effMap) })),
    [projectRooms, effMap]
  )

  const maxType = Math.max(1, ...totals.byType.map((t) => t.qty))

  async function copySummary() {
    const lines = [
      `حصيلة مشروع: ${project?.name || ''}`,
      project?.client ? `العميل: ${project.client}` : null,
      project?.address ? `العنوان: ${project.address}` : null,
      `عدد الغرف: ${projectRooms.length}`,
      `مجموع النقاط: ${totals.count}`,
      `طريقة الحساب: ${cash.mode === 'lump' ? 'مقطوعة' : 'حساب النقاط'}`,
      `المبلغ المتفق عليه: ${money(cash.amount, currency)}`,
      `المدفوع: ${money(cash.paid, currency)}`,
      `المتبقي: ${money(cash.remaining, currency)}`,
      `المراحل: ${PHASES.map((p) => `${p.name} (${PHASE_META[phaseStatus(project, p.id)].label})`).join(' · ')}`,
      '',
      'التفصيل حسب الغرفة:',
      ...perRoom.map((row) => `• ${row.room.name}: ${row.count} نقطة — ${money(row.value, currency)}`),
      '',
      'التفصيل حسب النوع:',
      ...totals.byType.map((t) => `• ${t.name}: ${t.qty} — ${money(t.value, currency)}`),
    ].filter((line) => line !== null)

    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      showToast('تم نسخ الحصيلة')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast('تعذّر النسخ على هذا المتصفح', 'error')
    }
  }

  if (!project) {
    return (
      <div className="pb-28 md:pb-12">
        <PageHeader title="الحصيلة" onBack={() => navigate('/')} />
        <div className="mx-auto max-w-6xl px-4 py-16 text-center md:px-8">
          {loading ? (
            <div className="mx-auto h-24 max-w-sm animate-pulse rounded-3xl bg-white/70" />
          ) : (
            <p className="text-sm text-[#6B7B88]">لم نجد هذا المشروع.</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="pb-28 md:pb-12">
      <PageHeader
        title="الحصيلة"
        subtitle={project.name}
        onBack={() => navigate(`/project/${projectId}`)}
        right={
          <button
            type="button"
            onClick={copySummary}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[11px] font-bold text-[#10243A] shadow-sm transition active:scale-95"
          >
            <Copy size={14} /> {copied ? 'تم' : 'نسخ'}
          </button>
        }
      />

      <div className="mx-auto w-full max-w-6xl px-4 pt-4 md:px-8 md:pt-6">
        <section className="relative overflow-hidden rounded-[28px] bg-[#10243A] p-5 text-white md:p-7">
          <div className="blueprint pointer-events-none absolute inset-0 opacity-70" />
          <div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[#F2A626]/25 blur-3xl" />
          <div className="relative grid grid-cols-2 gap-4 md:grid-cols-4">
            <div>
              <div className="text-[11px] text-white/50">مجموع النقاط</div>
              <div className="mt-1 font-display text-3xl text-[#F2A626] tnum">{plainNumber(totals.count)}</div>
            </div>
            <div>
              <div className="text-[11px] text-white/50">القيمة التقديرية</div>
              <div className="mt-1 font-display text-lg tnum md:text-xl">{money(totals.value, currency)}</div>
            </div>
            <div>
              <div className="text-[11px] text-white/50">عدد الغرف</div>
              <div className="mt-1 font-display text-lg tnum md:text-xl">{plainNumber(projectRooms.length)}</div>
            </div>
            <div>
              <div className="text-[11px] text-white/50">متوسط الغرفة</div>
              <div className="mt-1 font-display text-lg tnum md:text-xl">
                {plainNumber(projectRooms.length ? Math.round(totals.count / projectRooms.length) : 0)} نقطة
              </div>
            </div>
          </div>
        </section>

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <MoneyCard project={project} pointsValue={totals.value} currency={currency} />
          <PhasesCard project={project} currency={currency} />
        </div>

        {projectRooms.length === 0 ? (
          <div className="mt-6 rounded-3xl border-2 border-dashed border-[#10243A]/[0.12] bg-white/40 px-5 py-12 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#F2A626]/15 text-[#B8791A]">
              <BarChart3 size={26} strokeWidth={1.7} />
            </div>
            <div className="mt-3 font-display text-base text-[#10243A]">لا توجد بيانات بعد</div>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#6B7B88]">
              أضف غرفة واحسب نقاطها، وستظهر الحصيلة هنا.
            </p>
            <button type="button" onClick={() => navigate(`/project/${projectId}`)} className="btn-primary mt-4">
              <DoorOpen size={17} /> إضافة غرفة
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="card p-4 md:p-5">
              <h2 className="font-display text-sm text-[#10243A]">التوزيع حسب النوع</h2>
              {totals.byType.length > 0 ? (
                <div className="mt-3 flex justify-center">
                  <div className="w-full max-w-[280px]">
                    <Chart
                      spec={{
                        kind: 'donut',
                        labels: totals.byType.map((t) => t.name),
                        series: [{ name: 'النقاط', data: totals.byType.map((t) => t.qty) }],
                      }}
                    />
                  </div>
                </div>
              ) : null}
              <div className="mt-4 space-y-2.5">
                {totals.byType.map((t) => (
                  <div key={t.name} className="flex items-center gap-2">
                    <TypeIcon name={t.icon} size={15} className="shrink-0 text-[#B8791A]" />
                    <div className="min-w-0 flex-1">
                      <BarRow
                        label={t.name}
                        valueLabel={`${t.qty} · ${money(t.value, currency)}`}
                        pct={(t.qty / maxType) * 100}
                      />
                    </div>
                  </div>
                ))}
                {totals.byType.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#94A3AF]">لم تُحسب أي نقطة بعد.</p>
                ) : null}
              </div>
            </div>

            <div className="card p-4 md:p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm text-[#10243A]">التفصيل حسب الغرفة</h2>
                <span className="text-[11px] text-[#94A3AF] tnum">{plainNumber(projectRooms.length)} غرفة</span>
              </div>
              <div className="mt-3 divide-y divide-[#10243A]/[0.07]">
                {perRoom.map((row) => (
                  <button
                    key={row.room.id}
                    type="button"
                    onClick={() => navigate(`/project/${projectId}/room/${row.room.id}`)}
                    className="flex w-full items-center gap-3 py-2.5 text-right transition hover:opacity-80"
                  >
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F2A626]/15 text-[#B8791A]">
                      <DoorOpen size={17} strokeWidth={1.9} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-[#10243A]">{row.room.name}</div>
                      <div className="truncate text-[11px] text-[#6B7B88]">
                        {row.lines.length === 0
                          ? 'بدون نقاط'
                          : row.lines.map((l) => `${l.qty} ${l.name}`).join(' · ')}
                      </div>
                    </div>
                    <div className="shrink-0 text-left">
                      <div className="font-display text-base text-[#10243A] tnum">{row.count}</div>
                      <div className="text-[10px] text-[#6B7B88] tnum">{money(row.value, currency)}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#F7F4EC] px-3 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#10243A]">
                  <Layers size={13} /> المجموع
                </span>
                <span className="text-xs font-bold text-[#10243A] tnum">
                  {plainNumber(totals.count)} نقطة · {money(totals.value, currency)}
                </span>
              </div>
            </div>
          </div>
        )}

        <p className="mx-auto mt-4 max-w-xl text-center text-[11px] leading-relaxed text-[#94A3AF]">
          القيم محسوبة بأسعار هذا البيت. يمكنك تعديلها من زر «أسعار البيت» داخل المشروع.
        </p>
      </div>
    </div>
  )
}
