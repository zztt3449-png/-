import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart3, FolderOpen, ChevronLeft } from 'lucide-react'
import { useAppData } from '../hooks/useAppData'
import { roomSummary, roomsSummary, roomsSummaryFor, projectTypeMap, projectMoney, money, plainNumber } from '../hooks/calc'
import PageHeader from '../components/PageHeader'
import BarRow from '../components/BarRow'
import TypeIcon from '../components/TypeIcon'

export default function Totals() {
  const { projects, rooms, typeMap, currency } = useAppData()
  const navigate = useNavigate()

  // Each house prices its own points, so totals resolve prices per project.
  const mapByProject = useMemo(() => {
    const map = {}
    for (const project of projects) map[project.id] = projectTypeMap(project, typeMap)
    return map
  }, [projects, typeMap])

  const totals = useMemo(
    () => roomsSummaryFor(rooms, (room) => mapByProject[room.projectId] || typeMap),
    [rooms, mapByProject, typeMap]
  )

  const perProject = useMemo(() => {
    return projects
      .map((project) => {
        const own = rooms.filter((r) => r.projectId === project.id)
        let count = 0
        let value = 0
        for (const room of own) {
          const s = roomSummary(room, mapByProject[project.id] || typeMap)
          count += s.count
          value += s.value
        }
        return { project, points: count, value, rooms: own.length, cash: projectMoney(project, value) }
      })
      .sort((a, b) => b.points - a.points)
  }, [projects, rooms, mapByProject, typeMap])

  const maxProject = Math.max(1, ...perProject.map((p) => p.points))
  const maxType = Math.max(1, ...totals.byType.map((t) => t.qty))

  const cashTotals = useMemo(() => {
    let contract = 0
    let paid = 0
    for (const row of perProject) {
      contract += row.cash.amount
      paid += row.cash.paid
    }
    return { contract, paid, remaining: Math.max(0, contract - paid) }
  }, [perProject])

  return (
    <div className="pb-28 md:pb-12">
      <PageHeader title="الحصيلة العامة" subtitle="كل المشاريع في مكان واحد" />

      <div className="mx-auto w-full max-w-6xl px-4 pt-4 md:px-8 md:pt-6">
        <section className="relative overflow-hidden rounded-[28px] bg-[#10243A] p-5 text-white md:p-7">
          <div className="blueprint pointer-events-none absolute inset-0 opacity-70" />
          <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-[#F2A626]/25 blur-3xl" />
          <div className="relative">
            <div className="text-[11px] font-semibold tracking-wide text-white/55">إجمالي النقاط في كل المشاريع</div>
            <div className="mt-1 flex items-end gap-2">
              <span className="font-display text-5xl leading-none text-[#F2A626] tnum md:text-6xl">
                {plainNumber(totals.count)}
              </span>
              <span className="mb-1 text-sm text-white/55">نقطة</span>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
              <div>
                <div className="text-[11px] text-white/50">قيمة النقاط</div>
                <div className="mt-1 font-display text-base tnum md:text-lg">{money(totals.value, currency)}</div>
              </div>
              <div>
                <div className="text-[11px] text-white/50">المشاريع</div>
                <div className="mt-1 font-display text-base tnum md:text-lg">{plainNumber(projects.length)}</div>
              </div>
              <div>
                <div className="text-[11px] text-white/50">الغرف</div>
                <div className="mt-1 font-display text-base tnum md:text-lg">{plainNumber(rooms.length)}</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
              <div>
                <div className="text-[11px] text-white/50">المتفق عليه</div>
                <div className="mt-1 truncate font-display text-sm tnum md:text-base">
                  {Number(cashTotals.contract).toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-white/40">{currency}</div>
              </div>
              <div className="border-r border-white/10 pr-3">
                <div className="text-[11px] text-white/50">المحصّل</div>
                <div className="mt-1 truncate font-display text-sm tnum text-[#8FD8B8] md:text-base">
                  {Number(cashTotals.paid).toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-white/40">{currency}</div>
              </div>
              <div className="border-r border-white/10 pr-3">
                <div className="text-[11px] text-white/50">المتبقي لك</div>
                <div className="mt-1 truncate font-display text-sm tnum text-[#F2A626] md:text-base">
                  {Number(cashTotals.remaining).toLocaleString('en-US')}
                </div>
                <div className="text-[10px] text-white/40">{currency}</div>
              </div>
            </div>
          </div>
        </section>

        {projects.length === 0 ? (
          <div className="mt-6 rounded-3xl border-2 border-dashed border-[#10243A]/[0.12] bg-white/40 px-5 py-12 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#F2A626]/15 text-[#B8791A]">
              <BarChart3 size={26} strokeWidth={1.7} />
            </div>
            <div className="mt-3 font-display text-base text-[#10243A]">لا توجد بيانات بعد</div>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#6B7B88]">
              أنشئ مشروعاً واحسب نقاط غرفه، وستجد هنا حصيلة كل أعمالك.
            </p>
            <button type="button" onClick={() => navigate('/')} className="btn-primary mt-4">
              <FolderOpen size={17} /> إنشاء مشروع
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="card p-4 md:p-5">
              <h2 className="font-display text-sm text-[#10243A]">مقارنة المشاريع</h2>
              <div className="mt-3 space-y-3">
                {perProject.map((row) => (
                  <button
                    key={row.project.id}
                    type="button"
                    onClick={() => navigate(`/project/${row.project.id}/summary`)}
                    className="block w-full text-right transition hover:opacity-80"
                  >
                    <div className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <BarRow
                          label={row.project.name}
                          valueLabel={`${row.points} نقطة · ${money(row.cash.amount, currency)}`}
                          pct={(row.points / maxProject) * 100}
                        />
                      </div>
                      <ChevronLeft size={15} className="mt-2 shrink-0 text-[#C3CCD4]" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="card p-4 md:p-5">
              <h2 className="font-display text-sm text-[#10243A]">التوزيع حسب النوع</h2>
              {totals.byType.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#94A3AF]">لم تُحسب أي نقطة بعد.</p>
              ) : (
                <div className="mt-3 space-y-3">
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
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
