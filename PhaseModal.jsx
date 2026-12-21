import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  Plus,
  Trash2,
  CheckCircle2,
  Package,
  MessageCircle,
  Loader2,
  AlertTriangle,
  X,
} from 'lucide-react'
import Modal from './Modal'
import Stepper from './Stepper'
import { showToast } from './Toast'
import {
  PHASES,
  PHASE_META,
  PHASE_SETUP,
  PHASE_SETUP_HINT,
  phaseStatus,
  phaseSetupOf,
  hasSetupList,
  isDefaultSetupName,
  setupNeedsSize,
  setupNeedsMeters,
  setupMetersLabel,
  phaseSetupText,
  fullPhone,
  prettyPhone,
  waErrorText,
  newId,
} from '../hooks/calc'
import { setupImage, IMAGED_NAMES, normalizeItemName } from '../hooks/setupImages'
import { share } from '../lib/share'
import { whatsapp } from '../lib/whatsapp'

const STATUS_TABS = [
  { id: 'pending', label: 'لم تبدأ' },
  { id: 'active', label: 'جارية' },
  { id: 'done', label: 'تمّت' },
]

/** The little square at the start of a row: the item's own picture when it has
 *  one, otherwise an icon. Tapping it marks the item as bought. */
function ItemThumb({ name, done, wanted }) {
  const src = setupImage(name)
  const [broken, setBroken] = useState(false)
  const showImg = src && !broken

  return (
    <>
      {showImg ? (
        <>
          <img
            src={src}
            alt=""
            onError={() => setBroken(true)}
            className="h-full w-full object-cover"
          />
          {done ? (
            <span className="absolute inset-0 grid place-items-center bg-[#2F8F6B]/85 text-white">
              <Check size={20} strokeWidth={3} />
            </span>
          ) : null}
        </>
      ) : done ? (
        <Check size={20} strokeWidth={2.8} />
      ) : (
        <Package size={19} strokeWidth={1.8} />
      )}
    </>
  )
}

export default function PhaseModal({ open, phaseId, project, onClose, onStatus, onSaveList }) {
  const phase = PHASES.find((p) => p.id === phaseId)
  const [items, setItems] = useState([])
  const [openList, setOpenList] = useState(false)
  const [draft, setDraft] = useState('')
  const [sendOpen, setSendOpen] = useState(false)
  const [includeBought, setIncludeBought] = useState(false)
  const [sendStatus, setSendStatus] = useState(null)
  const [connected, setConnected] = useState(false)

  const clientNumber = project ? fullPhone(project.phone, project.phoneCode) : ''
  const clientPretty = project ? prettyPhone(project.phone, project.phoneCode) : ''

  useEffect(() => {
    let alive = true
    whatsapp.isConnected().then((s) => {
      if (alive) setConnected(!!s?.connected)
    })
    return () => {
      alive = false
    }
  }, [])

  const status = phaseStatus(project, phaseId)
  const withList = hasSetupList(phaseId)

  // Seed the list from the house each time the sheet opens on a phase.
  useEffect(() => {
    if (!open || !phaseId) return
    setItems(phaseSetupOf(project, phaseId))
    setOpenList(false)
    setDraft('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, phaseId, project?.id])

  const sendText = useMemo(
    () => phaseSetupText({ project, phaseId, items, includeBought }),
    [project, phaseId, items, includeBought]
  )

  const counts = useMemo(() => {
    const wanted = items.filter((it) => it.qty > 0)
    return {
      wanted: wanted.length,
      done: wanted.filter((it) => it.done).length,
      pieces: wanted.reduce((n, it) => n + it.qty, 0),
    }
  }, [items])

  // Quick-add choices: this phase's built-in items, plus anything that already
  // has a picture — leaving out whatever is already on the list.
  const suggestions = useMemo(() => {
    if (!withList) return []
    const present = new Set(items.map((it) => normalizeItemName(it.name)))
    const out = []
    const push = (name) => {
      const key = normalizeItemName(name)
      if (!key || present.has(key) || out.some((n) => normalizeItemName(n) === key)) return
      out.push(name)
    }
    for (const name of PHASE_SETUP[phaseId] || []) push(name)
    for (const name of IMAGED_NAMES) push(name)
    return out.slice(0, 24)
  }, [items, phaseId, withList])

  function openSend() {
    if (counts.wanted === 0) {
      showToast('حدّد عدد الأغراض المطلوبة أولاً', 'error')
      return
    }
    setSendStatus(null)
    setSendOpen(true)
  }

  async function sendAuto() {
    if (!sendText) {
      showToast('لا توجد أغراض في القائمة', 'error')
      return
    }
    if (!clientNumber) {
      showToast('أضف رقم واتساب صاحب البيت من «تعديل المشروع» أولاً', 'error')
      return
    }
    setSendStatus({ status: 'sending' })
    try {
      await whatsapp.send({
        to: clientNumber,
        text: sendText,
        idempotencyKey: `setup-${project?.id || ''}-${phaseId}-${Date.now()}`,
      })
      setSendStatus({ status: 'sent' })
    } catch (err) {
      setSendStatus({ status: 'failed', code: (err && err.code) || 'SEND_FAILED' })
    }
  }

  function sendManual() {
    if (!sendText) return
    if (!clientNumber) {
      showToast('أضف رقم واتساب صاحب البيت من «تعديل المشروع» أولاً', 'error')
      return
    }
    share.whatsapp(clientNumber, sendText)
    showToast('افتح واتساب واضغط إرسال')
  }

  function save(next) {
    setItems(next)
    if (typeof onSaveList === 'function') onSaveList(phaseId, next)
  }

  function setQty(id, raw) {
    const qty = Math.max(0, Math.floor(Number(raw) || 0))
    save(
      items.map((it) => (it.id === id ? { ...it, qty, done: qty > 0 ? it.done : false } : it))
    )
  }

  function addItem(nameArg) {
    const name = String(nameArg ?? draft).trim()
    if (!name) return
    if (items.some((it) => normalizeItemName(it.name) === normalizeItemName(name))) {
      if (nameArg === undefined) setDraft('')
      return
    }
    save([...items, { id: newId('pi'), name, qty: 1, done: false, w: '', h: '', m: '' }])
    setDraft('')
  }

  // The manual size of an item that has no fixed size (بنل بلاستك):
  // two numbers the electrician types himself, «عرض × طول».
  function setSize(id, key, raw) {
    const clean = String(raw ?? '')
      .replace(/[^\d.]/g, '')
      .replace(/(\..*)\./g, '$1')
    save(items.map((it) => (it.id === id ? { ...it, [key]: clean === '' ? '' : clean } : it)))
  }

  function toggleItem(id) {
    save(items.map((it) => (it.id === id ? { ...it, done: it.qty > 0 ? !it.done : false } : it)))
  }

  function removeItem(id) {
    save(items.filter((it) => it.id !== id))
  }

  if (!phase) return null

  const isDone = status === 'done'

  return (
    <>
    <Modal
      open={open}
      onClose={onClose}
      title={`مرحلة ${phase.name}`}
      subtitle={withList ? PHASE_SETUP_HINT[phase.id] || phase.hint : phase.hint}
      footer={
        <button type="button" onClick={onClose} className="btn-ghost w-full">
          إغلاق
        </button>
      }
    >
      {/* الحالة */}
      <div className="mb-3">
        <span className="label-xs">حالة المرحلة</span>
        <div className="mt-1.5 flex gap-1.5 rounded-xl bg-[#F7F4EC] p-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onStatus && onStatus(phase.id, tab.id)}
              className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition ${
                status === tab.id ? 'bg-[#10243A] text-white shadow-sm' : 'text-[#6B7B88]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* الخيار الأول: أكملت العملية */}
      <button
        type="button"
        onClick={() => onStatus && onStatus(phase.id, isDone ? 'active' : 'done')}
        className={`w-full rounded-2xl border-2 p-3.5 text-right transition active:scale-[0.995] ${
          isDone
            ? 'border-[#2F8F6B] bg-[#2F8F6B]/10'
            : 'border-[#10243A]/[0.1] bg-white hover:border-[#2F8F6B]/60'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
              isDone ? 'bg-[#2F8F6B] text-white' : 'bg-[#2F8F6B]/12 text-[#257355]'
            }`}
          >
            <CheckCircle2 size={21} strokeWidth={2.2} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-[#10243A]">
              {isDone ? 'أكملت هذه المرحلة' : 'أكملت العملية'}
            </div>
            <div className="mt-0.5 text-[11px] text-[#6B7B88]">
              {isDone ? 'اضغط لإرجاع المرحلة إلى «جارية»' : 'علّم المرحلة كمنتهية'}
            </div>
          </div>
          {isDone ? <Check size={18} className="shrink-0 text-[#257355]" strokeWidth={3} /> : null}
        </div>
      </button>

      {/* الخيار الثاني: قائمة التجهيز — بنفس شكل قائمة النقاط */}
      {withList ? (
        <div className="mt-2.5 rounded-2xl border-2 border-[#10243A]/[0.1] bg-white">
          <button
            type="button"
            onClick={() => setOpenList((v) => !v)}
            className="w-full p-3.5 text-right transition hover:bg-[#10243A]/[0.02]"
          >
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F2A626]/18 text-[#B8791A]">
                <Package size={21} strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-[#10243A]">قائمة التجهيز</div>
                <div className="mt-0.5 text-[11px] text-[#6B7B88]">
                  {counts.wanted === 0
                    ? 'حدّد عدد كل غرض تحتاجه في هذه المرحلة'
                    : `طلبت ${counts.wanted} غرضاً · ${counts.pieces} قطعة · تم شراء ${counts.done}`}
                </div>
              </div>
              {counts.wanted > 0 ? (
                <span className="shrink-0 rounded-full bg-[#2F8F6B]/15 px-2.5 py-1 text-[11px] font-bold text-[#257355] tnum">
                  {counts.done}/{counts.wanted}
                </span>
              ) : null}
            </div>
          </button>

          {openList ? (
            <div className="border-t border-[#10243A]/[0.07] px-3 pb-3.5 pt-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <h3 className="font-display text-xs text-[#10243A]">أغراض {phase.name}</h3>
                <span className="text-[11px] text-[#94A3AF]">اضغط + لكل غرض</span>
              </div>

              <button
                type="button"
                onClick={openSend}
                disabled={counts.wanted === 0}
                className="mb-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#257355] px-3 py-2.5 text-[12.5px] font-bold text-white transition active:scale-[0.98] disabled:opacity-45"
              >
                <MessageCircle size={15} /> إرسال القائمة على واتساب لصاحب البيت
              </button>
              <p className="mb-2.5 text-center text-[10px] leading-relaxed text-[#94A3AF]">
                {clientNumber
                  ? `تذهب إلى ${clientPretty} ليشتريها`
                  : 'لا يوجد رقم واتساب لصاحب البيت — أضفه من «تعديل المشروع»'}
              </p>

              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#10243A]/[0.12] bg-[#F7F4EC]/50 px-4 py-6 text-center">
                  <p className="text-xs leading-relaxed text-[#6B7B88]">
                    لا أغراض بعد في هذه المرحلة — اختر من الأزرار أدناه أو اكتب غرضاً.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {items.map((it) => {
                    const wanted = it.qty > 0
                    const custom = !isDefaultSetupName(phase.id, it.name)
                    return (
                      <div
                        key={it.id}
                        className={`flex items-center gap-2.5 rounded-2xl border p-2.5 transition ${
                          it.done
                            ? 'border-[#2F8F6B]/40 bg-[#2F8F6B]/[0.06]'
                            : wanted
                              ? 'border-[#F2A626]/50 bg-white shadow-[0_0_0_3px_rgba(242,166,38,0.08)]'
                              : 'border-[#10243A]/[0.07] bg-white/60'
                        }`}
                      >
                        <button
                          type="button"
                          aria-label={it.done ? 'إرجاع إلى المطلوب' : 'علّم كتم شرائه'}
                          onClick={() => toggleItem(it.id)}
                          disabled={!wanted}
                          className={`relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl transition active:scale-95 disabled:opacity-45 ${
                            it.done
                              ? 'bg-[#2F8F6B] text-white'
                              : wanted
                                ? 'bg-[#F2A626]/18 text-[#B8791A]'
                                : 'bg-[#10243A]/[0.05] text-[#7C8B97]'
                          }`}
                        >
                          <ItemThumb name={it.name} done={it.done} wanted={wanted} />
                        </button>

                        <div className="min-w-0 flex-1">
                          <div
                            className={`truncate text-sm font-bold ${
                              it.done ? 'text-[#94A3AF] line-through' : 'text-[#10243A]'
                            }`}
                          >
                            {it.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#6B7B88]">
                            {it.done ? 'تم شراؤه' : wanted ? 'مطلوب شراؤه' : 'غير مطلوب'}
                            {setupNeedsMeters(it.name) && setupMetersLabel(it)
                              ? ` · ${setupMetersLabel(it)}`
                              : ''}
                          </div>

                          {setupNeedsSize(it.name) ? (
                            <div className="mt-1.5 flex items-center gap-1">
                              <input
                                inputMode="decimal"
                                value={it.w === '' || it.w === undefined || it.w === null ? '' : String(it.w)}
                                onChange={(e) => setSize(it.id, 'w', e.target.value)}
                                placeholder="عرض"
                                aria-label="العرض"
                                className="min-w-0 flex-1 rounded-lg border border-[#10243A]/[0.12] bg-[#F7F4EC]/70 px-1.5 py-1 text-center text-[12px] font-bold text-[#10243A] outline-none transition tnum focus:border-[#F2A626] focus:bg-white"
                              />
                              <span className="shrink-0 text-[13px] font-bold text-[#94A3AF]">×</span>
                              <input
                                inputMode="decimal"
                                value={it.h === '' || it.h === undefined || it.h === null ? '' : String(it.h)}
                                onChange={(e) => setSize(it.id, 'h', e.target.value)}
                                placeholder="طول"
                                aria-label="الطول"
                                className="min-w-0 flex-1 rounded-lg border border-[#10243A]/[0.12] bg-[#F7F4EC]/70 px-1.5 py-1 text-center text-[12px] font-bold text-[#10243A] outline-none transition tnum focus:border-[#F2A626] focus:bg-white"
                              />
                              <span className="shrink-0 text-[10px] text-[#94A3AF]">سم</span>
                            </div>
                          ) : null}

                          {setupNeedsMeters(it.name) ? (
                            <div className="mt-1.5 flex items-center gap-1">
                              <input
                                inputMode="decimal"
                                value={it.m === '' || it.m === undefined || it.m === null ? '' : String(it.m)}
                                onChange={(e) => setSize(it.id, 'm', e.target.value)}
                                placeholder="الطول"
                                aria-label="طول البوري بالمتر"
                                className="w-20 rounded-lg border border-[#10243A]/[0.12] bg-[#F7F4EC]/70 px-1.5 py-1 text-center text-[12px] font-bold text-[#10243A] outline-none transition tnum focus:border-[#F2A626] focus:bg-white"
                              />
                              <span className="shrink-0 text-[10px] font-bold text-[#94A3AF]">متر</span>
                            </div>
                          ) : null}
                        </div>

                        {custom ? (
                          <button
                            type="button"
                            aria-label="حذف الغرض"
                            onClick={() => removeItem(it.id)}
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[#C3CCD4] transition hover:bg-[#C2503F]/10 hover:text-[#C2503F]"
                          >
                            <Trash2 size={14} />
                          </button>
                        ) : null}

                        <Stepper value={it.qty} onChange={(v) => setQty(it.id, v)} />
                      </div>
                    )
                  })}
                </div>
              )}

              {suggestions.length > 0 ? (
                <div className="mt-2.5">
                  <div className="mb-1.5 px-1 text-[10px] font-bold text-[#94A3AF]">إضافة سريعة</div>
                  <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {suggestions.map((name) => {
                      const img = setupImage(name)
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => addItem(name)}
                          className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#10243A]/[0.12] bg-white py-1 pl-2.5 pr-1 text-[11px] font-bold text-[#10243A] transition hover:border-[#F2A626] active:scale-95"
                        >
                          <span className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded-full bg-[#F2A626]/18 text-[#B8791A]">
                            {img ? (
                              <img src={img} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <Plus size={12} strokeWidth={3} />
                            )}
                          </span>
                          {name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ) : null}

              <div className="mt-2.5 flex gap-1.5">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addItem()
                  }}
                  placeholder="أضف غرضاً آخر…"
                  className="min-w-0 flex-1 rounded-xl border border-[#10243A]/[0.12] bg-[#F7F4EC]/70 px-3 py-2.5 text-[13px] font-semibold text-[#10243A] outline-none transition focus:border-[#F2A626] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => addItem()}
                  aria-label="إضافة"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#10243A] text-white transition active:scale-95"
                >
                  <Plus size={18} strokeWidth={2.6} />
                </button>
              </div>

              <p className="mt-2 text-center text-[10px] leading-relaxed text-[#94A3AF]">
                ارفع العدد بجانب كل غرض تحتاجه — ما يبقى على صفر لا يُحسب. واضغط صورة الغرض عند شرائه.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      <p className="mt-3 text-center text-[10px] text-[#94A3AF]">
        {PHASE_META[status]?.label} — التغييرات تُحفظ في هذا البيت فقط
      </p>
    </Modal>

    {/* إرسال قائمة التجهيز إلى واتساب صاحب البيت */}
    <Modal
      open={sendOpen}
      onClose={() => setSendOpen(false)}
      title={`إرسال قائمة ${phase.name}`}
      subtitle={clientPretty ? `إلى ${clientPretty}` : 'لا يوجد رقم لصاحب البيت'}
      footer={
        <div className="flex gap-2">
          {connected && clientNumber ? (
            <button
              type="button"
              onClick={sendAuto}
              disabled={sendStatus?.status === 'sending' || !sendText}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#257355] px-3 py-3 text-sm font-bold text-white transition active:scale-[0.98] disabled:opacity-60"
            >
              {sendStatus?.status === 'sending' ? (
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
            disabled={!sendText}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#10243A]/[0.12] bg-white px-3 py-3 text-sm font-bold text-[#10243A] transition active:scale-[0.98] disabled:opacity-50"
          >
            <MessageCircle size={16} /> من هاتفي
          </button>
        </div>
      }
    >
      {sendStatus?.status === 'sent' ? (
        <div className="mb-3 flex items-start gap-2 rounded-2xl border border-[#2F8F6B]/30 bg-[#2F8F6B]/[0.07] p-3">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#257355]" />
          <p className="text-[11.5px] leading-relaxed text-[#257355]">
            أُرسلت القائمة على واتساب إلى صاحب البيت.
          </p>
        </div>
      ) : null}
      {sendStatus?.status === 'failed' ? (
        <div className="mb-3 flex items-start gap-2 rounded-2xl border border-[#C2503F]/30 bg-[#FDF0EE] p-3">
          <AlertTriangle size={17} className="mt-0.5 shrink-0 text-[#C2503F]" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-[#C2503F]">لم تُرسل تلقائياً</div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#8A4034]">{waErrorText(sendStatus.code)}</p>
            <p className="mt-1 text-[10.5px] text-[#94A3AF]">يمكنك إرسالها من هاتفك بالزر أسفل.</p>
          </div>
          <button
            type="button"
            onClick={() => setSendStatus(null)}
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
        <span>تضمين الأغراض التي تم شراؤها</span>
        <span
          className={`grid h-5 w-5 place-items-center rounded-md border ${
            includeBought ? 'border-[#F2A626] bg-[#F2A626] text-[#10243A]' : 'border-[#10243A]/20 text-transparent'
          }`}
        >
          <Check size={13} strokeWidth={3} />
        </span>
      </button>

      <div className="mb-1.5 text-[11px] font-bold text-[#6B7B88]">نص الرسالة</div>
      <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-[#10243A]/[0.08] bg-[#F7F4EC]/70 p-3 font-sans text-[11.5px] leading-relaxed text-[#10243A]">
        {sendText || 'لا أغراض مطلوبة في هذه المرحلة.'}
      </pre>
    </Modal>
    </>
  )
}
