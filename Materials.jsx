import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Plus,
  Trash2,
  Package,
  Check,
  MessageCircle,
  Pencil,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  X,
  ShoppingBag,
} from 'lucide-react'
import { useAppData } from '../hooks/useAppData'
import {
  materialsOf,
  materialsText,
  MATERIAL_ROOMS,
  MATERIAL_SUGGESTIONS,
  newId,
  toNum,
  prettyPhone,
  fullPhone,
  waErrorText,
  plainNumber,
} from '../hooks/calc'
import { db } from '../lib/db'
import { share } from '../lib/share'
import { whatsapp } from '../lib/whatsapp'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import Field from '../components/Field'
import { showToast } from '../components/Toast'

export default function Materials() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { projects, rooms, loading } = useAppData()

  const project = projects.find((p) => p.id === projectId)
  const items = useMemo(() => materialsOf(project), [project])

  const [form, setForm] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [sendOpen, setSendOpen] = useState(false)
  const [includeBought, setIncludeBought] = useState(false)
  const [status, setStatus] = useState(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    let alive = true
    whatsapp.isConnected().then((s) => {
      if (alive) setConnected(!!s?.connected)
    })
    return () => {
      alive = false
    }
  }, [])

  // Rooms already on this house, then the usual room names, then a custom one.
  const roomChoices = useMemo(() => {
    const out = []
    const seen = new Set()
    const push = (name) => {
      const clean = String(name || '').trim()
      if (!clean || seen.has(clean)) return
      seen.add(clean)
      out.push(clean)
    }
    rooms.filter((r) => r.projectId === projectId).forEach((r) => push(r.name))
    MATERIAL_ROOMS.forEach(push)
    return out
  }, [rooms, projectId])

  const groups = useMemo(() => {
    const rank = (room) => {
      if (!room) return 900
      const roomIdx = roomChoices.indexOf(room)
      if (roomIdx >= 0) return roomIdx
      return 800
    }
    const order = []
    const map = new Map()
    for (const m of items) {
      const room = m.room || 'بدون غرفة'
      if (!map.has(room)) {
        map.set(room, [])
        order.push(room)
      }
      map.get(room).push(m)
    }
    return order
      .map((room) => ({ room, items: map.get(room) }))
      .sort((a, b) => rank(a.room) - rank(b.room) || a.room.localeCompare(b.room, 'ar'))
  }, [items, roomChoices])

  const pending = items.filter((m) => !m.bought).length
  const bought = items.length - pending

  const clientNumber = project ? fullPhone(project.phone, project.phoneCode) : ''
  const clientPretty = project ? prettyPhone(project.phone, project.phoneCode) : ''

  async function write(next) {
    setSaving(true)
    try {
      await db.update('projects', projectId, { materials: next })
      return true
    } catch {
      showToast('تعذّر الحفظ — تحقّق من الاتصال', 'error')
      return false
    } finally {
      setSaving(false)
    }
  }

  function openAdd() {
    setEditingId(null)
    setForm({ room: roomChoices[0] || 'غرفة', name: '', qty: '1', note: '' })
  }

  function openEdit(item) {
    setEditingId(item.id)
    setForm({ room: item.room, name: item.name, qty: String(item.qty), note: item.note || '' })
  }

  async function saveItem() {
    if (!form) return
    const name = (form.name || '').trim()
    if (!name) {
      showToast('اكتب اسم الأداة', 'error')
      return
    }
    const item = {
      id: editingId || newId('mat'),
      room: (form.room || '').trim() || 'بدون غرفة',
      name,
      qty: Math.max(1, Math.floor(toNum(form.qty)) || 1),
      note: (form.note || '').trim(),
      bought: false,
    }
    let next
    if (editingId) {
      next = items.map((m) => (m.id === editingId ? { ...m, ...item, bought: m.bought } : m))
    } else {
      next = [...items, item]
    }
    const ok = await write(next)
    if (ok) {
      setForm(null)
      setEditingId(null)
      showToast(editingId ? 'تم تعديل الأداة' : 'أُضيفت الأداة')
    }
  }

  async function toggleBought(item) {
    await write(items.map((m) => (m.id === item.id ? { ...m, bought: !m.bought } : m)))
  }

  async function removeItem(item) {
    const ok = await write(items.filter((m) => m.id !== item.id))
    if (ok) showToast('حُذفت الأداة')
  }

  const messageText = useMemo(
    () => materialsText({ project, materials: items, includeBought }),
    [project, items, includeBought]
  )

  function openSend() {
    if (items.length === 0) {
      showToast('أضف أدوات أولاً', 'error')
      return
    }
    setStatus(null)
    setSendOpen(true)
  }

  async function sendAuto() {
    if (!messageText) {
      showToast('لا توجد أدوات في القائمة', 'error')
      return
    }
    if (!clientNumber) {
      showToast('أضف رقم واتساب العميل من «تعديل المشروع» أولاً', 'error')
      return
    }
    setStatus({ status: 'sending' })
    try {
      await whatsapp.send({
        to: clientNumber,
        text: messageText,
        idempotencyKey: `mat-${projectId}-${Date.now()}`,
      })
      setStatus({ status: 'sent' })
    } catch (err) {
      setStatus({ status: 'failed', code: (err && err.code) || 'SEND_FAILED' })
    }
  }

  function sendManual() {
    if (!messageText) return
    if (!clientNumber) {
      showToast('أضف رقم واتساب العميل من «تعديل المشروع» أولاً', 'error')
      return
    }
    try {
      share.whatsapp(clientNumber, messageText)
      showToast('افتح واتساب واضغط إرسال')
    } catch {
      showToast('تعذّر فتح واتساب', 'error')
    }
  }

  if (!project) {
    return (
      <div className="pb-28 md:pb-12">
        <PageHeader title="أدوات البيت" onBack={() => navigate('/')} />
        <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center md:px-8">
          {loading ? (
            <div className="mx-auto h-24 max-w-sm animate-pulse rounded-3xl bg-white/70" />
          ) : (
            <>
              <p className="text-sm text-[#6B7B88]">لم نجد هذا المشروع.</p>
              <button type="button" onClick={() => navigate('/')} className="btn-primary mt-4">
                رجوع إلى المشاريع
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="pb-28 md:pb-12">
      <PageHeader
        title="أدوات البيت"
        subtitle={`${project.name}${project.client ? ` · ${project.client}` : ''}`}
        onBack={() => navigate(`/project/${projectId}`)}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-2 px-4 pb-3 md:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10243A] px-3 py-1.5 text-xs font-bold text-white">
            <Package size={12} /> <span className="tnum">{plainNumber(items.length)}</span> أداة
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2A626] px-3 py-1.5 text-xs font-bold text-[#10243A] tnum">
            <ShoppingBag size={12} /> بقي {plainNumber(pending)}
          </span>
          {bought > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F8F6B]/15 px-3 py-1.5 text-xs font-bold text-[#257355] tnum">
              <Check size={12} /> تم شراء {plainNumber(bought)}
            </span>
          ) : null}
        </div>
      </PageHeader>

      <div className="mx-auto w-full max-w-6xl px-4 pt-4 md:px-8 md:pt-6">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {/* the list */}
          <div className="order-2 lg:order-1">
            <div className="mb-3 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={openAdd} className="btn-amber w-full !py-3.5">
                <Plus size={18} strokeWidth={2.6} /> إضافة أداة
              </button>
              <button
                type="button"
                onClick={openSend}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#257355] px-4 py-3.5 text-sm font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
                disabled={items.length === 0}
              >
                <MessageCircle size={17} /> واتساب
              </button>
            </div>

            {items.length === 0 ? (
              <div className="rounded-3xl border-2 border-dashed border-[#10243A]/[0.12] bg-white/40 px-5 py-10 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#F2A626]/15 text-[#B8791A]">
                  <Package size={26} strokeWidth={1.7} />
                </div>
                <div className="mt-3 font-display text-base text-[#10243A]">القائمة فارغة</div>
                <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#6B7B88]">
                  سجّل الأدوات التي يحتاجها كل مكان — غرفة، صالة، بيتونة، استقبال، حمام، طرمة حمام خارجي —
                  ثم أرسل القائمة لصاحب البيت ليشتريها.
                </p>
                <button type="button" onClick={openAdd} className="btn-primary mt-4">
                  <Plus size={17} /> أضف أول أداة
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {groups.map((group) => (
                  <div key={group.room} className="card overflow-hidden p-0">
                    <div className="flex items-center justify-between border-b border-[#10243A]/[0.06] bg-[#F7F4EC]/70 px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#10243A]/[0.06] text-[#10243A]">
                          <Package size={14} />
                        </span>
                        <span className="text-sm font-bold text-[#10243A]">{group.room}</span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#6B7B88] tnum">
                        {plainNumber(group.items.length)} أداة
                      </span>
                    </div>

                    <div className="divide-y divide-[#10243A]/[0.05]">
                      {group.items.map((item, index) => (
                        <div key={`${item.id || item.name}-${index}`} className="flex items-center gap-2 px-3 py-2.5">
                          <button
                            type="button"
                            aria-label={item.bought ? 'إرجاع إلى المطلوب' : 'تم الشراء'}
                            onClick={() => toggleBought(item)}
                            className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border transition active:scale-95 ${
                              item.bought
                                ? 'border-[#2F8F6B] bg-[#2F8F6B] text-white'
                                : 'border-[#10243A]/[0.15] bg-white text-transparent hover:border-[#2F8F6B]/60'
                            }`}
                          >
                            <Check size={16} strokeWidth={3} />
                          </button>

                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="min-w-0 flex-1 text-right"
                          >
                            <div
                              className={`truncate text-sm font-bold ${
                                item.bought ? 'text-[#93A1AD] line-through' : 'text-[#10243A]'
                              }`}
                            >
                              {item.name}
                              {item.qty > 1 ? (
                                <span className="mr-1.5 rounded-full bg-[#10243A]/[0.06] px-1.5 py-0.5 text-[10px] font-bold text-[#5A6B78] tnum">
                                  ×{item.qty}
                                </span>
                              ) : null}
                            </div>
                            {item.note ? (
                              <div className="mt-0.5 truncate text-[11px] text-[#6B7B88]">{item.note}</div>
                            ) : null}
                          </button>

                          <button
                            type="button"
                            aria-label="تعديل"
                            onClick={() => openEdit(item)}
                            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#93A1AD] transition hover:bg-[#10243A]/[0.05] hover:text-[#10243A]"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            aria-label="حذف"
                            onClick={() => removeItem(item)}
                            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#C2503F] transition hover:bg-[#C2503F]/10"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* send panel */}
          <div className="order-1 lg:order-2">
            <div className="relative overflow-hidden rounded-3xl bg-[#10243A] p-4 text-white lg:sticky lg:top-4">
              <div className="blueprint pointer-events-none absolute inset-0 opacity-50" />
              <div className="relative">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#F2A626] text-[#10243A]">
                    <MessageCircle size={16} />
                  </span>
                  <div className="text-sm font-bold">إرسال القائمة</div>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-white/60">
                  {clientNumber
                    ? `تذهب إلى صاحب البيت على ${clientPretty}`
                    : 'لا يوجد رقم واتساب للعميل — أضفه من «تعديل المشروع».'}
                </p>

                <button
                  type="button"
                  onClick={openSend}
                  disabled={items.length === 0}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F2A626] px-3 py-3 text-sm font-bold text-[#10243A] transition active:scale-[0.98] disabled:opacity-40"
                >
                  <MessageCircle size={16} /> معاينة وإرسال
                </button>

                <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3 text-[10.5px] leading-relaxed text-white/45">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${connected ? 'bg-[#5BC79A]' : 'bg-white/30'}`} />
                  {connected
                    ? 'الإرسال التلقائي مفعّل من رقم واتساب أعمالك.'
                    : 'الإرسال التلقائي غير مفعّل — يمكنك الإرسال من هاتفك، أو ربط رقمك من «الأنواع».'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* add / edit item */}
      <Modal
        open={!!form}
        onClose={() => {
          setForm(null)
          setEditingId(null)
        }}
        title={editingId ? 'تعديل الأداة' : 'أداة جديدة'}
        subtitle="المكان الذي تحتاجها فيه، واسمها وعددها"
        footer={
          <button type="button" onClick={saveItem} disabled={saving} className="btn-primary w-full">
            {saving ? 'جارٍ الحفظ…' : 'حفظ الأداة'}
          </button>
        }
      >
        {form ? (
          <>
            <div className="mb-3">
              <span className="label-xs">المكان</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {roomChoices.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setForm({ ...form, room: name })}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      form.room === name
                        ? 'border-[#F2A626] bg-[#F2A626]/15 text-[#10243A]'
                        : 'border-[#10243A]/[0.1] bg-white text-[#5A6B78] hover:border-[#F2A626]/60'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <Field
              label="المكان (أو اكتب مكاناً آخر)"
              value={form.room}
              placeholder="مثال: غرفة النوم"
              onChange={(v) => setForm({ ...form, room: v })}
            />

            <Field
              label="اسم الأداة"
              value={form.name}
              autoFocus
              placeholder="مثال: سلك 2.5 مم"
              onChange={(v) => setForm({ ...form, name: v })}
            />
            <div className="mb-3 flex flex-wrap gap-1.5">
              {MATERIAL_SUGGESTIONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setForm({ ...form, name })}
                  className="rounded-full border border-[#10243A]/[0.08] bg-[#F7F4EC] px-2.5 py-1 text-[11px] font-semibold text-[#5A6B78] transition hover:border-[#F2A626]/60"
                >
                  {name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Field
                label="العدد"
                type="number"
                inputMode="numeric"
                value={form.qty}
                onChange={(v) => setForm({ ...form, qty: v })}
              />
              <Field
                label="ملاحظة"
                value={form.note}
                placeholder="لون، طول، نوع…"
                onChange={(v) => setForm({ ...form, note: v })}
              />
            </div>
          </>
        ) : null}
      </Modal>

      {/* send */}
      <Modal
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        title="إرسال قائمة الأدوات"
        subtitle={clientPretty ? `إلى ${clientPretty}` : 'لا يوجد رقم للعميل'}
        footer={
          <div className="flex gap-2">
            {connected && clientNumber ? (
              <button
                type="button"
                onClick={sendAuto}
                disabled={status?.status === 'sending' || !messageText}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#257355] px-3 py-3 text-sm font-bold text-white transition active:scale-[0.98] disabled:opacity-60"
              >
                {status?.status === 'sending' ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <MessageCircle size={16} />
                )}
                إرسال تلقائي
              </button>
            ) : null}
            <button
              type="button"
              onClick={sendManual}
              disabled={!messageText}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#10243A]/[0.12] bg-white px-3 py-3 text-sm font-bold text-[#10243A] transition active:scale-[0.98] disabled:opacity-50"
            >
              <MessageCircle size={16} /> من هاتفي
            </button>
          </div>
        }
      >
        {status?.status === 'sent' ? (
          <div className="mb-3 flex items-start gap-2 rounded-2xl border border-[#2F8F6B]/30 bg-[#2F8F6B]/[0.07] p-3">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#257355]" />
            <p className="text-[11.5px] leading-relaxed text-[#257355]">
              أُرسلت القائمة على واتساب إلى صاحب البيت.
            </p>
          </div>
        ) : null}
        {status?.status === 'failed' ? (
          <div className="mb-3 flex items-start gap-2 rounded-2xl border border-[#C2503F]/30 bg-[#FDF0EE] p-3">
            <AlertTriangle size={17} className="mt-0.5 shrink-0 text-[#C2503F]" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-[#C2503F]">لم تُرسل تلقائياً</div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#8A4034]">{waErrorText(status.code)}</p>
              <p className="mt-1 text-[10.5px] text-[#94A3AF]">يمكنك إرسالها من هاتفك بالزر أسفل.</p>
            </div>
            <button
              type="button"
              onClick={() => setStatus(null)}
              aria-label="إخفاء"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#6B7B88] hover:bg-[#10243A]/[0.06]"
            >
              <X size={14} />
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setIncludeBought((v) => !v)}
          className={`mb-3 flex w-full items-center justify-between rounded-2xl border px-3 py-2.5 text-xs font-semibold transition ${
            includeBought
              ? 'border-[#F2A626] bg-[#F2A626]/12 text-[#10243A]'
              : 'border-[#10243A]/[0.1] bg-white text-[#5A6B78]'
          }`}
        >
          <span>تضمين الأدوات التي تم شراؤها</span>
          <span
            className={`grid h-5 w-5 place-items-center rounded-md border ${
              includeBought ? 'border-[#F2A626] bg-[#F2A626] text-[#10243A]' : 'border-[#10243A]/20 text-transparent'
            }`}
          >
            <Check size={13} strokeWidth={3} />
          </span>
        </button>

        <div className="mb-1.5 text-[11px] font-bold text-[#6B7B88]">نص الرسالة</div>
        <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-[#10243A]/[0.08] bg-[#F7F4EC]/70 p-3 font-sans text-[11.5px] leading-relaxed text-[#10243A]">
          {messageText || 'لا توجد أدوات في القائمة.'}
        </pre>
      </Modal>
    </div>
  )
}
