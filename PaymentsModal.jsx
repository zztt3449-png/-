import { useEffect, useMemo, useState } from 'react'
import { Trash2, Plus, Wallet, MessageCircle, CheckCircle2, X, Loader2, AlertTriangle } from 'lucide-react'
import Modal from './Modal'
import Field from './Field'
import {
  PHASES,
  paymentsOf,
  paidTotal,
  money,
  toNum,
  newId,
  prettyDate,
  fullPhone,
  receiptText,
  waErrorText,
} from '../hooks/calc'
import { share } from '../lib/share'
import { whatsapp } from '../lib/whatsapp'
import { showToast } from './Toast'

function today() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export default function PaymentsModal({
  open,
  onClose,
  project,
  currency,
  contractAmount,
  receiver,
  onAdd,
  onRemove,
  onUpdate,
}) {
  const [form, setForm] = useState(null)
  // The payment just saved, kept here until the live list catches up.
  const [justSaved, setJustSaved] = useState(null)
  const [sending, setSending] = useState('')
  // { id, status: 'sending' | 'sent' | 'failed', code }
  const [auto, setAuto] = useState(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (!open) {
      setForm(null)
      setJustSaved(null)
      setAuto(null)
      return
    }
    setForm({ amount: '', date: today(), phase: '', note: '' })
    setJustSaved(null)
    setAuto(null)
  }, [open])

  // Is the owner's WhatsApp Business number connected? (read-only check)
  useEffect(() => {
    if (!open) return undefined
    let alive = true
    whatsapp.isConnected().then((s) => {
      if (alive) setConnected(!!s?.connected)
    })
    return () => {
      alive = false
    }
  }, [open])

  const saved = paymentsOf(project)
  const payments = useMemo(() => {
    if (!justSaved) return saved
    if (saved.some((p) => p.id && p.id === justSaved.id)) return saved
    return [justSaved, ...saved]
  }, [saved, justSaved])

  const paid = paidTotal(project)
  const clientNumber = fullPhone(project?.phone, project?.phoneCode)

  function textFor(payment, list) {
    return receiptText({
      project,
      contractAmount,
      payments: list,
      targetId: payment.id,
      currency,
      receiver,
    })
  }

  async function autoSend(payment, list) {
    const text = textFor(payment, list)
    if (!text) return
    setAuto({ id: payment.id, status: 'sending' })
    try {
      await whatsapp.send({
        to: clientNumber,
        text,
        idempotencyKey: `pay-${payment.id}`,
      })
      setAuto({ id: payment.id, status: 'sent' })
      if (onUpdate) onUpdate(payment, { waStatus: 'sent', waError: '' })
    } catch (err) {
      const code = (err && err.code) || 'SEND_FAILED'
      setAuto({ id: payment.id, status: 'failed', code })
      if (onUpdate) onUpdate(payment, { waStatus: 'failed', waError: code })
    }
  }

  async function submit() {
    const amount = Math.max(0, toNum(form?.amount))
    if (amount <= 0) {
      showToast('اكتب مبلغ الدفعة', 'error')
      return
    }
    const payment = {
      id: newId('pay'),
      amount: Math.round(amount * 100) / 100,
      date: form.date || today(),
      phase: form.phase || '',
      note: (form.note || '').trim(),
    }
    await onAdd(payment)
    setJustSaved(payment)
    setForm({ amount: '', date: form.date || today(), phase: form.phase || '', note: '' })
    // The whole point: no extra tap — the notice leaves on its own when
    // WhatsApp is connected and the client's number is on the house.
    if (connected && clientNumber) {
      autoSend(payment, [payment, ...saved])
    }
  }

  function sendNotice(payment) {
    if (!payment) return
    if (!clientNumber) {
      showToast('أضف رقم واتساب العميل من «تعديل المشروع» أولاً', 'error')
      return
    }
    const text = textFor(payment, payments)
    if (!text) {
      showToast('لا توجد دفعة لإرسالها', 'error')
      return
    }
    setSending(payment.id)
    try {
      share.whatsapp(clientNumber, text)
      showToast('افتح واتساب واضغط إرسال')
    } catch {
      showToast('تعذّر فتح واتساب', 'error')
    } finally {
      setSending('')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="دفعات صاحب البيت"
      subtitle={`المدفوع حتى الآن ${money(paid, currency)}`}
    >
      {form ? (
        <>
          <div className="rounded-2xl border border-[#10243A]/[0.08] bg-[#F7F4EC]/70 p-3">
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="المبلغ"
                type="number"
                inputMode="decimal"
                value={form.amount}
                autoFocus
                placeholder="0"
                suffix={currency}
                onChange={(v) => setForm({ ...form, amount: v })}
              />
              <Field
                label="التاريخ"
                type="date"
                value={form.date}
                onChange={(v) => setForm({ ...form, date: v })}
              />
            </div>

            <div className="mb-3">
              <span className="label-xs">المرحلة</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, phase: '' })}
                  className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                    form.phase === ''
                      ? 'border-[#10243A] bg-[#10243A] text-white'
                      : 'border-[#10243A]/[0.12] bg-white text-[#5A6B78]'
                  }`}
                >
                  عام
                </button>
                {PHASES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setForm({ ...form, phase: form.phase === p.id ? '' : p.id })}
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                      form.phase === p.id
                        ? 'border-[#F2A626] bg-[#F2A626] text-[#10243A]'
                        : 'border-[#10243A]/[0.12] bg-white text-[#5A6B78]'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <Field
              label="ملاحظة"
              value={form.note}
              placeholder="اختياري — مثال: دفعة الحفر"
              onChange={(v) => setForm({ ...form, note: v })}
            />
            <button type="button" onClick={submit} className="btn-amber w-full">
              <Plus size={17} strokeWidth={2.6} /> تسجيل الدفعة
            </button>
            <p className="mt-2 text-center text-[10.5px] leading-relaxed text-[#94A3AF]">
              {connected && clientNumber
                ? 'سيُرسل إشعار الواتساب تلقائياً لصاحب البيت بعد التسجيل.'
                : !clientNumber
                  ? 'أضف رقم العميل من «تعديل المشروع» ليصل الإشعار إليه.'
                  : 'الإرسال التلقائي غير مفعّل — اربط رقم واتساب أعمالك من تبويب «الأنواع».'}
            </p>
          </div>

          {justSaved ? (
            <div
              className={`mt-3 rounded-2xl border p-3 ${
                auto?.status === 'failed'
                  ? 'border-[#C2503F]/30 bg-[#FDF0EE]'
                  : auto?.status === 'sent'
                    ? 'border-[#2F8F6B]/30 bg-[#2F8F6B]/[0.07]'
                    : 'border-[#10243A]/[0.1] bg-white'
              }`}
            >
              <div className="flex items-start gap-2">
                {auto?.status === 'failed' ? (
                  <AlertTriangle size={17} className="mt-0.5 shrink-0 text-[#C2503F]" />
                ) : auto?.status === 'sending' ? (
                  <Loader2 size={17} className="mt-0.5 shrink-0 animate-spin text-[#B8791A]" />
                ) : auto?.status === 'sent' ? (
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#257355]" />
                ) : (
                  <MessageCircle size={17} className="mt-0.5 shrink-0 text-[#5A6B78]" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[#10243A]">
                    {auto?.status === 'failed'
                      ? 'لم تُرسل رسالة واتساب'
                      : auto?.status === 'sent'
                        ? 'أُرسل الإشعار على واتساب تلقائياً'
                        : auto?.status === 'sending'
                          ? 'جارٍ إرسال الإشعار على واتساب…'
                          : 'سُجّلت الدفعة'}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#5A6B78]">
                    {auto?.status === 'failed' ? (
                      waErrorText(auto.code)
                    ) : auto?.status === 'sent' ? (
                      'خرجت الرسالة من رقم واتساب أعمالك إلى العميل — المبلغ والتاريخ والمحصّل والمتبقي وكل الدفعات السابقة.'
                    ) : auto?.status === 'sending' ? (
                      'لا تغلق النافذة حتى ينتهي الإرسال.'
                    ) : !clientNumber ? (
                      'لا يوجد رقم للعميل — أضفه من «تعديل المشروع».'
                    ) : (
                      'الإرسال التلقائي غير مفعّل. اربط رقم واتساب أعمالك من «الأنواع»، أو أرسل الآن من هاتفك.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="إخفاء"
                  onClick={() => setJustSaved(null)}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#6B7B88] transition hover:bg-[#10243A]/[0.06]"
                >
                  <X size={14} />
                </button>
              </div>

              {clientNumber && auto?.status !== 'sent' && auto?.status !== 'sending' ? (
                <button
                  type="button"
                  onClick={() => sendNotice(justSaved)}
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#257355] px-3 py-2.5 text-xs font-bold text-white transition active:scale-[0.98]"
                >
                  <MessageCircle size={15} />
                  {auto?.status === 'failed' ? 'إرسالها يدوياً من واتساب' : 'إرسال الإشعار على واتساب'}
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="mb-2 mt-5 flex items-center justify-between">
            <h3 className="font-display text-sm text-[#10243A]">الدفعات المسجّلة</h3>
            <span className="text-[11px] font-semibold text-[#6B7B88] tnum">{payments.length}</span>
          </div>

          {payments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#10243A]/[0.12] bg-white/50 px-4 py-8 text-center">
              <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-[#10243A]/[0.05] text-[#7C8B97]">
                <Wallet size={19} strokeWidth={1.8} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#6B7B88]">
                لا توجد دفعات بعد. سجّل كل مبلغ تستلمه لتعرف كم بقي لك عند صاحب البيت.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {payments.map((p) => {
                const phase = PHASES.find((x) => x.id === p.phase)
                return (
                  <div
                    key={p.id || `${p.date}-${p.amount}`}
                    className="flex items-center gap-2 rounded-2xl border border-[#10243A]/[0.07] bg-white px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-sm text-[#10243A] tnum">
                        {money(p.amount, currency)}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[#6B7B88]">
                        {prettyDate(p.date)}
                        {phase ? ` · ${phase.name}` : ''}
                        {p.note ? ` · ${p.note}` : ''}
                      </div>
                      {p.waStatus === 'sent' || p.waStatus === 'failed' ? (
                        <div
                          className={`mt-1 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold ${
                            p.waStatus === 'sent'
                              ? 'bg-[#2F8F6B]/12 text-[#257355]'
                              : 'bg-[#C2503F]/12 text-[#C2503F]'
                          }`}
                          title={p.waStatus === 'failed' ? waErrorText(p.waError) : ''}
                        >
                          <MessageCircle size={10} />
                          {p.waStatus === 'sent' ? 'أُرسل' : 'لم يُرسل'}
                        </div>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      aria-label="إرسال إشعار على واتساب"
                      onClick={() => sendNotice(p)}
                      disabled={sending === p.id}
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition active:scale-95 ${
                        clientNumber
                          ? 'text-[#257355] hover:bg-[#2F8F6B]/10'
                          : 'text-[#C3CCD4] hover:bg-[#10243A]/[0.04]'
                      }`}
                    >
                      <MessageCircle size={16} />
                    </button>
                    <button
                      type="button"
                      aria-label="حذف الدفعة"
                      onClick={() => onRemove(p.id)}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#C2503F] transition hover:bg-[#C2503F]/10"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {payments.length > 0 ? (
            <p className="mt-3 text-center text-[11px] leading-relaxed text-[#94A3AF]">
              {clientNumber
                ? 'زر واتساب يفتح محادثة العميل برسالة جاهزة — للاستعمال عند تعذّر الإرسال التلقائي.'
                : 'أضف رقم واتساب العميل من «تعديل المشروع» ليصلك زر الإرسال.'}
            </p>
          ) : null}
        </>
      ) : null}
    </Modal>
  )
}
