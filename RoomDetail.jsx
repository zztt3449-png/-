import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Plus, Trash2, Pencil, Layers, DoorOpen } from 'lucide-react'
import { useAppData } from '../hooks/useAppData'
import { roomSummary, projectTypeMap, money, plainNumber } from '../hooks/calc'
import { db } from '../lib/db'
import PageHeader from '../components/PageHeader'
import Stepper from '../components/Stepper'
import TypeIcon from '../components/TypeIcon'
import Modal from '../components/Modal'
import Field from '../components/Field'
import { showToast } from '../components/Toast'

export default function RoomDetail() {
  const { projectId, roomId } = useParams()
  const navigate = useNavigate()
  const { rooms, projects, types, typeMap, currency, loading } = useAppData()

  const room = rooms.find((r) => r.id === roomId)
  const project = projects.find((p) => p.id === projectId)
  const [local, setLocal] = useState(null)
  const [extraForm, setExtraForm] = useState(null)
  const [extraIndex, setExtraIndex] = useState(null)

  // This house's own point prices.
  const effMap = useMemo(() => projectTypeMap(project, typeMap), [project, typeMap])

  const pending = useRef(null)
  const timer = useRef(null)
  const idRef = useRef(null)

  // Load the room's counts once per room (never clobber what the person is typing).
  useEffect(() => {
    if (!room || idRef.current === room.id) return
    idRef.current = room.id
    setLocal({
      points: { ...(room.points || {}) },
      extras: Array.isArray(room.extras) ? room.extras.map((e) => ({ ...e })) : [],
    })
  }, [room])

  // Save any pending change when leaving the screen.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
      const payload = pending.current
      const id = idRef.current
      if (payload && id) {
        db.update('rooms', id, { points: payload.points, extras: payload.extras }).catch(() => {})
      }
    },
    []
  )

  function commit(next) {
    setLocal(next)
    pending.current = next
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      const payload = pending.current
      if (!payload || !idRef.current) return
      pending.current = null
      try {
        await db.update('rooms', idRef.current, { points: payload.points, extras: payload.extras })
      } catch {
        showToast('تعذّر الحفظ — تحقّق من الاتصال', 'error')
      }
    }, 450)
  }

  const summary = useMemo(() => {
    if (!local) return { count: 0, value: 0, lines: [] }
    return roomSummary(local, effMap)
  }, [local, effMap])

  const visibleTypes = useMemo(() => {
    if (!local) return []
    return types.filter((t) => !t.hidden || Number(local.points[t.id]) > 0)
  }, [types, local])

  function setQty(typeId, qty) {
    if (!local) return
    const nextPoints = { ...local.points, [typeId]: Math.max(0, qty) }
    commit({ ...local, points: nextPoints })
  }

  function setExtraQty(index, qty) {
    if (!local) return
    const nextExtras = local.extras.map((e, i) => (i === index ? { ...e, qty: Math.max(0, qty) } : e))
    commit({ ...local, extras: nextExtras })
  }

  function saveExtra() {
    if (!local || !extraForm) return
    const name = (extraForm.name || '').trim() || 'بند إضافي'
    const item = {
      name,
      qty: Math.max(0, Math.floor(Number(extraForm.qty) || 0)),
      price: Math.max(0, Number(extraForm.price) || 0),
    }
    let nextExtras
    if (extraIndex === null) nextExtras = [...local.extras, item]
    else nextExtras = local.extras.map((e, i) => (i === extraIndex ? item : e))
    commit({ ...local, extras: nextExtras })
    setExtraForm(null)
    setExtraIndex(null)
  }

  function removeExtra(index) {
    if (!local) return
    commit({ ...local, extras: local.extras.filter((_, i) => i !== index) })
  }

  if (!room || !local) {
    return (
      <div className="pb-28 md:pb-12">
        <PageHeader title="الغرفة" onBack={() => navigate(`/project/${projectId}`)} />
        <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center md:px-8">
          {loading ? (
            <div className="mx-auto h-24 max-w-sm animate-pulse rounded-3xl bg-white/70" />
          ) : (
            <>
              <p className="text-sm text-[#6B7B88]">لم نجد هذه الغرفة.</p>
              <button type="button" onClick={() => navigate(`/project/${projectId}`)} className="btn-primary mt-4">
                رجوع إلى المشروع
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  const extrasTotal = local.extras.reduce((sum, e) => sum + (Number(e.qty) || 0) * (Number(e.price) || 0), 0)

  return (
    <div className="pb-28 md:pb-12">
      <PageHeader
        title={room.name}
        subtitle={project ? `مشروع ${project.name}` : 'الغرفة'}
        onBack={() => navigate(`/project/${projectId}`)}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-2 px-4 pb-3 md:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10243A] px-3 py-1.5 text-xs font-bold text-white">
            <span className="tnum">{plainNumber(summary.count)}</span> نقطة
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2A626] px-3 py-1.5 text-xs font-bold text-[#10243A] tnum">
            {money(summary.value, currency)}
          </span>
        </div>
      </PageHeader>

      <div className="mx-auto w-full max-w-3xl px-4 pt-4 md:px-8 md:pt-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-sm text-[#10243A]">نقاط الغرفة</h2>
          <span className="text-[11px] text-[#94A3AF]">اضغط + لكل نقطة</span>
        </div>

        <div className="space-y-2">
          {visibleTypes.map((type) => {
            const qty = Number(local.points[type.id]) || 0
            const price = Number(effMap[type.id]?.price) || 0
            const active = qty > 0
            return (
              <div
                key={type.id}
                className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                  active
                    ? 'border-[#F2A626]/50 bg-white shadow-[0_0_0_3px_rgba(242,166,38,0.08)]'
                    : 'border-[#10243A]/[0.07] bg-white/70'
                }`}
              >
                <div
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition ${
                    active ? 'bg-[#F2A626]/18 text-[#B8791A]' : 'bg-[#10243A]/[0.05] text-[#7C8B97]'
                  }`}
                >
                  <TypeIcon name={type.icon} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-[#10243A]">{type.name}</div>
                  <div className="mt-0.5 text-[11px] text-[#6B7B88] tnum">
                    {money(price, currency)} / نقطة
                    {active ? <span className="font-semibold text-[#B8791A]"> · {money(qty * price, currency)}</span> : null}
                  </div>
                </div>

                <Stepper value={qty} onChange={(v) => setQty(type.id, v)} />
              </div>
            )
          })}
        </div>

        {/* extras */}
        <div className="mb-2 mt-6 flex items-center justify-between">
          <h2 className="font-display text-sm text-[#10243A]">بنود إضافية</h2>
          <button
            type="button"
            onClick={() => {
              setExtraIndex(null)
              setExtraForm({ name: '', qty: 1, price: '' })
            }}
            className="inline-flex items-center gap-1 rounded-full bg-[#10243A]/[0.05] px-3 py-1.5 text-[11px] font-bold text-[#10243A] transition active:scale-95"
          >
            <Plus size={13} strokeWidth={2.8} /> إضافة بند
          </button>
        </div>

        {local.extras.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#10243A]/[0.12] bg-white/40 px-4 py-6 text-center">
            <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-[#10243A]/[0.05] text-[#7C8B97]">
              <Layers size={20} strokeWidth={1.8} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#6B7B88]">
              أي عمل غير مدرج في الأنواع (لوحة توزيع، تأريض، تمديدات…) أضفه هنا بسعره.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {local.extras.map((extra, index) => {
              const qty = Number(extra.qty) || 0
              const price = Number(extra.price) || 0
              return (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-2xl border border-[#10243A]/[0.07] bg-white p-3"
                >
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#10243A]/[0.05] text-[#10243A]">
                    <Layers size={18} strokeWidth={1.9} />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setExtraIndex(index)
                      setExtraForm({ name: extra.name || '', qty: extra.qty || 1, price: extra.price ?? '' })
                    }}
                    className="min-w-0 flex-1 text-right"
                  >
                    <div className="truncate text-sm font-bold text-[#10243A]">{extra.name || 'بند إضافي'}</div>
                    <div className="mt-0.5 text-[11px] text-[#6B7B88] tnum">
                      {money(price, currency)} × {qty} = {money(qty * price, currency)}
                    </div>
                  </button>
                  <Stepper value={qty} onChange={(v) => setExtraQty(index, v)} />
                  <button
                    type="button"
                    aria-label="حذف البند"
                    onClick={() => removeExtra(index)}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#C2503F] transition hover:bg-[#C2503F]/10"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )
            })}
            <div className="flex items-center justify-between px-1 pt-1 text-[11px] text-[#6B7B88]">
              <span>مجموع البنود الإضافية</span>
              <span className="font-semibold text-[#10243A] tnum">{money(extrasTotal, currency)}</span>
            </div>
          </div>
        )}

        {/* totals */}
        <div className="relative mt-6 overflow-hidden rounded-3xl bg-[#10243A] p-5 text-white">
          <div className="blueprint pointer-events-none absolute inset-0 opacity-60" />
          <div className="relative flex items-end justify-between gap-3">
            <div>
              <div className="text-[11px] text-white/55">مجموع الغرفة</div>
              <div className="mt-1 font-display text-3xl text-[#F2A626] tnum">
                {plainNumber(summary.count)} <span className="text-base text-white/60">نقطة</span>
              </div>
            </div>
            <div className="text-left">
              <div className="text-[11px] text-white/55">القيمة</div>
              <div className="mt-1 font-display text-lg tnum">{money(summary.value, currency)}</div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/project/${projectId}`)}
          className="btn-ghost mt-3 w-full"
        >
          <DoorOpen size={17} /> رجوع إلى الغرف
        </button>
      </div>

      <Modal
        open={!!extraForm}
        onClose={() => {
          setExtraForm(null)
          setExtraIndex(null)
        }}
        title={extraIndex === null ? 'بند إضافي' : 'تعديل البند'}
        subtitle="اسم العمل وعدد الوحدات وسعر الوحدة"
        footer={
          <button type="button" onClick={saveExtra} className="btn-primary w-full">
            حفظ البند
          </button>
        }
      >
        {extraForm ? (
          <>
            <Field
              label="اسم العمل"
              value={extraForm.name}
              autoFocus
              placeholder="مثال: لوحة توزيع"
              onChange={(v) => setExtraForm({ ...extraForm, name: v })}
            />
            <Field
              label="العدد"
              type="number"
              inputMode="numeric"
              value={extraForm.qty}
              onChange={(v) => setExtraForm({ ...extraForm, qty: v })}
            />
            <Field
              label="سعر الوحدة"
              type="number"
              inputMode="decimal"
              suffix={currency}
              value={extraForm.price}
              placeholder="0"
              onChange={(v) => setExtraForm({ ...extraForm, price: v })}
            />
            <p className="flex items-center gap-1.5 text-[11px] text-[#94A3AF]">
              <Pencil size={11} /> يمكنك تعديل السعر لاحقاً بالضغط على البند.
            </p>
          </>
        ) : null}
      </Modal>
    </div>
  )
}
