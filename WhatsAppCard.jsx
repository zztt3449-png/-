import { useCallback, useEffect, useState } from 'react'
import { MessageCircle, ShieldCheck, ShieldAlert, RefreshCw, Info } from 'lucide-react'
import { whatsapp } from '../lib/whatsapp'
import { db } from '../lib/db'
import PhoneField from './PhoneField'
import { digitsOf, fullPhone, DIAL_DEFAULT } from '../hooks/calc'
import { showToast } from './Toast'

function last4(v) {
  return (digitsOf(v) || '').slice(-4)
}

/**
 * The electrician's own WhatsApp Business number + the connection check.
 * The app cannot connect a number by itself — this card saves the number,
 * then asks the server whether a number is connected and whether it is the
 * same one, so "مؤكَّد" only appears when it really is.
 */
export default function WhatsAppCard({ waNumber, waCode }) {
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState(waCode || DIAL_DEFAULT)
  const [seeded, setSeeded] = useState(false)
  const [status, setStatus] = useState({ loading: true, connected: false, number: '' })
  const [checking, setChecking] = useState(false)
  const [saving, setSaving] = useState(false)

  const check = useCallback(async () => {
    setChecking(true)
    try {
      const s = await whatsapp.isConnected()
      setStatus({ loading: false, connected: !!s?.connected, number: s?.number || '' })
      return { connected: !!s?.connected, number: s?.number || '' }
    } catch {
      setStatus({ loading: false, connected: false, number: '' })
      return { connected: false, number: '' }
    } finally {
      setChecking(false)
    }
  }, [])

  useEffect(() => {
    check()
  }, [check])

  // Fill the field once from the saved number — never overwrite typing.
  useEffect(() => {
    if (seeded || !waNumber) return
    setSeeded(true)
    const saved = digitsOf(waNumber)
    const c = waCode || DIAL_DEFAULT
    setCode(c)
    setPhone(saved.startsWith(c) ? saved.slice(c.length) : saved)
  }, [waNumber, waCode, seeded])

  const full = fullPhone(phone, code)
  const savedFull = fullPhone(waNumber, waCode)
  const matches = status.connected && !!full && !!status.number && last4(status.number) === last4(full)
  const savedMatches =
    status.connected && !!savedFull && !!status.number && last4(status.number) === last4(savedFull)

  async function save() {
    if (digitsOf(phone).length < 9) {
      showToast('اكتب رقم واتساب صحيح — مثال 7701234567', 'error')
      return
    }
    setSaving(true)
    try {
      await db.upsert('prefs', { waNumber: full, dialCode: code }, 'app')
      const s = await check()
      if (s.connected && last4(s.number) === last4(full)) showToast('تم تأكيد رقم واتساب')
      else if (s.connected) showToast('حُفظ الرقم — لكنه يختلف عن الرقم المتصل')
      else showToast('حُفظ الرقم — أكمل الربط ليصبح الإرسال تلقائياً')
    } catch {
      showToast('تعذّر حفظ الرقم', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-3 border-t border-[#10243A]/[0.07] pt-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <MessageCircle size={15} className="shrink-0 text-[#257355]" />
            <span className="font-display text-sm text-[#10243A]">إرسال واتساب التلقائي</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#94A3AF]">
            يدخل الكهربائي رقمه مرة واحدة ويؤكّده، فيصل إشعار كل دفعة إلى صاحب البيت من رقمه دون أن
            يرسله بنفسه.
          </p>
        </div>
        <button
          type="button"
          onClick={check}
          disabled={checking}
          aria-label="تحقق من الربط"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#5A6B78] transition hover:bg-[#10243A]/[0.05] active:scale-95"
        >
          <RefreshCw size={15} className={checking ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="mt-3">
        <PhoneField
          label="رقم واتساب أعمالك"
          code={code}
          phone={phone}
          onCode={setCode}
          onPhone={setPhone}
        />
        <button
          type="button"
          onClick={save}
          disabled={saving || checking}
          className="btn-primary w-full !py-2.5 text-xs"
        >
          {saving ? 'جارٍ الحفظ…' : 'حفظ الرقم وتأكيده'}
        </button>
      </div>

      <div
        className={`mt-3 flex items-start gap-2 rounded-xl border p-2.5 text-[11px] leading-relaxed ${
          matches
            ? 'border-[#2F8F6B]/30 bg-[#2F8F6B]/[0.07] text-[#257355]'
            : 'border-[#F2A626]/40 bg-[#FDF3E1] text-[#8A5E12]'
        }`}
      >
        {matches ? (
          <ShieldCheck size={15} className="mt-0.5 shrink-0" />
        ) : (
          <ShieldAlert size={15} className="mt-0.5 shrink-0" />
        )}
        <div className="min-w-0">
          {status.loading || checking ? (
            <p>جارٍ التحقق من الربط…</p>
          ) : matches ? (
            <>
              <p className="font-bold">مؤكَّد — الإرسال يعمل تلقائياً</p>
              <p className="mt-0.5">
                رقمك {status.number} مربوط، وسيُرسل إشعار كل دفعة لصاحب البيت تلقائياً بعد التسجيل.
              </p>
            </>
          ) : !status.connected ? (
            <>
              <p className="font-bold">غير مربوط بعد</p>
              <p className="mt-0.5">
                احفظ رقمك هنا، ثم أكمل ربط رقم واتساب أعمالك عبر بطاقة الربط المرسلة في المحادثة،
                وبعدها اضغط زر التحقق (↻) فيظهر «مؤكَّد».
              </p>
            </>
          ) : !savedFull ? (
            <>
              <p className="font-bold">الرقم مربوط — احفظ رقمك أنت أيضاً</p>
              <p className="mt-0.5">اكتب رقمك أعلاه واحفظه ليقارن التطبيق بينه وبين الرقم المتصل.</p>
            </>
          ) : (
            <>
              <p className="font-bold">الرقم المتصل مختلف</p>
              <p className="mt-0.5">
                الرقم المتصل ينتهي بـ {status.number}
                {savedMatches ? '' : ' — لا يطابق ما أدخلته'} . صحّح الرقم أو غيّر الربط ثم اضغط ↻.
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-2 flex items-start gap-2 text-[10.5px] leading-relaxed text-[#94A3AF]">
        <Info size={13} className="mt-0.5 shrink-0 text-[#C3CCD4]" />
        <p>
          الإرسال التلقائي يعمل من رقم واتساب أعمالك ومزوّده يحسب رسوماً لكل رسالة. ورسالة الدفعة
          الحرة تصل فقط إذا راسل صاحب البيت رقمك خلال آخر 24 ساعة — وإلا يلزم قالب معتمد مسبقاً.
          مشاركة يدوية متاحة دائماً كبديل.
        </p>
      </div>
    </div>
  )
}
