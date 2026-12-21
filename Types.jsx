import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Eye, EyeOff, Info } from 'lucide-react'
import { useAppData } from '../hooks/useAppData'
import { money } from '../hooks/calc'
import { db } from '../lib/db'
import PageHeader from '../components/PageHeader'
import TypeIcon, { ICON_KEYS } from '../components/TypeIcon'
import Modal from '../components/Modal'
import Field from '../components/Field'
import WhatsAppCard from '../components/WhatsAppCard'
import { showToast } from '../components/Toast'

export default function Types() {
  const { types, currency, ownerName, waNumber, dialCode } = useAppData()

  const [draft, setDraft] = useState({})
  const [currencyDraft, setCurrencyDraft] = useState('')
  const [open, setOpen] = useState(false)
  const [newType, setNewType] = useState({ name: '', price: '' })
  const [saving, setSaving] = useState(false)

  const timers = useRef({})
  const currencyTimer = useRef(null)
  const currencyReady = useRef(false)

  const [ownerDraft, setOwnerDraft] = useState('')
  const ownerTimer = useRef(null)
  const ownerReady = useRef(false)

  useEffect(() => {
    if (ownerReady.current || !ownerName) return
    ownerReady.current = true
    setOwnerDraft(ownerName)
  }, [ownerName])

  function updateOwnerName(value) {
    setOwnerDraft(value)
    clearTimeout(ownerTimer.current)
    ownerTimer.current = setTimeout(() => {
      db.upsert('prefs', { ownerName: value.trim() }, 'app').catch(() =>
        showToast('تعذّر حفظ الاسم', 'error')
      )
    }, 600)
  }

  // Fill the editor with each type once — never overwrite what is being typed.
  useEffect(() => {
    setDraft((prev) => {
      const next = { ...prev }
      let changed = false
      for (const t of types) {
        if (!next[t.id]) {
          next[t.id] = { name: t.name || '', price: t.price ?? 0, icon: t.icon || 'zap' }
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [types])

  useEffect(() => {
    if (currencyReady.current || !currency) return
    currencyReady.current = true
    setCurrencyDraft(currency)
  }, [currency])

  function updateType(id, patch, { immediate = false } = {}) {
    setDraft((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
    if (immediate) {
      db.update('pointTypes', id, patch).catch(() => showToast('تعذّر الحفظ', 'error'))
      return
    }
    clearTimeout(timers.current[id])
    timers.current[id] = setTimeout(() => {
      db.update('pointTypes', id, patch).catch(() => showToast('تعذّر الحفظ', 'error'))
    }, 600)
  }

  function updateCurrency(value) {
    setCurrencyDraft(value)
    clearTimeout(currencyTimer.current)
    currencyTimer.current = setTimeout(() => {
      db.upsert('prefs', { currency: value.trim() || 'د.ع' }, 'app').catch(() =>
        showToast('تعذّر حفظ العملة', 'error')
      )
    }, 600)
  }

  async function addType() {
    if (!newType.name.trim()) {
      showToast('اكتب اسم النوع', 'error')
      return
    }
    setSaving(true)
    try {
      const maxOrder = Math.max(0, ...types.map((t) => Number(t.order) || 0))
      await db.insert('pointTypes', {
        name: newType.name.trim(),
        price: Math.max(0, Number(newType.price) || 0),
        icon: 'zap',
        order: maxOrder + 1,
        hidden: false,
      })
      setNewType({ name: '', price: '' })
      setOpen(false)
      showToast('تمت إضافة النوع')
    } catch {
      showToast('تعذّر إضافة النوع', 'error')
    } finally {
      setSaving(false)
    }
  }

  const visibleCount = useMemo(() => types.filter((t) => !t.hidden).length, [types])

  return (
    <div className="pb-28 md:pb-12">
      <PageHeader
        title="الأنواع والأسعار"
        subtitle={`${visibleCount} نوع ظاهر — الأسعار هنا افتراضية لكل بيت`}
        right={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#10243A] px-3.5 py-2 text-[11px] font-bold text-white shadow-sm transition active:scale-95"
          >
            <Plus size={14} strokeWidth={2.8} /> نوع
          </button>
        }
      />

      <div className="mx-auto w-full max-w-3xl px-4 pt-4 md:px-8 md:pt-6">
        <div className="card p-4">
          <Field label="العملة" value={currencyDraft} placeholder="د.ع" onChange={updateCurrency} />
          <p className="text-[11px] leading-relaxed text-[#94A3AF]">
            تُستخدم مع كل الأسعار في التطبيق. الافتراضي دينار عراقي (د.ع).
          </p>
          <div className="mt-3 border-t border-[#10243A]/[0.07] pt-3">
            <Field
              label="اسمك (المستلم)"
              value={ownerDraft}
              placeholder="مثال: محمد الكهربائي"
              onChange={updateOwnerName}
            />
            <p className="text-[11px] leading-relaxed text-[#94A3AF]">
              يظهر في إشعار واتساب الذي ترسله لصاحب البيت بعد كل دفعة.
            </p>
          </div>

          <WhatsAppCard waNumber={waNumber} waCode={dialCode} />
        </div>

        <div className="mb-3 mt-6 flex items-center justify-between">
          <h2 className="font-display text-sm text-[#10243A]">أنواع النقاط</h2>
          <span className="text-[11px] text-[#94A3AF] tnum">{types.length}</span>
        </div>

        <div className="space-y-2">
          {types.map((type) => {
            const d = draft[type.id] || { name: type.name, price: type.price, icon: type.icon }
            const hidden = !!type.hidden
            return (
              <div
                key={type.id}
                className={`flex items-start gap-3 rounded-2xl border p-3 transition ${
                  hidden ? 'border-[#10243A]/[0.07] bg-white/50' : 'border-[#10243A]/[0.07] bg-white'
                }`}
              >
                <button
                  type="button"
                  title="تغيير الأيقونة"
                  onClick={() => {
                    const idx = ICON_KEYS.indexOf(d.icon)
                    const nextIcon = ICON_KEYS[(idx + 1) % ICON_KEYS.length]
                    updateType(type.id, { icon: nextIcon }, { immediate: true })
                  }}
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition active:scale-95 ${
                    hidden ? 'bg-[#10243A]/[0.05] text-[#9AA7B2]' : 'bg-[#F2A626]/18 text-[#B8791A]'
                  }`}
                >
                  <TypeIcon name={d.icon} />
                </button>

                <div className="min-w-0 flex-1">
                  <input
                    value={d.name}
                    onChange={(e) => updateType(type.id, { name: e.target.value })}
                    placeholder="اسم النوع"
                    className="w-full rounded-lg border border-transparent bg-transparent px-1 py-1 text-sm font-bold text-[#10243A] outline-none transition focus:border-[#F2A626]/60 focus:bg-[#F7F4EC]/60"
                  />
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      type="number"
                      inputMode="decimal"
                      value={d.price}
                      onChange={(e) => updateType(type.id, { price: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)) })}
                      className="w-24 rounded-lg border border-[#10243A]/[0.1] bg-[#F7F4EC]/70 px-2 py-1.5 text-xs font-semibold text-[#10243A] outline-none transition focus:border-[#F2A626] focus:bg-white tnum"
                    />
                    <span className="text-[11px] text-[#6B7B88]">/ نقطة · {money(Number(d.price) || 0, currency)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label={hidden ? 'إظهار النوع' : 'إخفاء النوع'}
                  onClick={() => updateType(type.id, { hidden: !hidden }, { immediate: true })}
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition active:scale-95 ${
                    hidden ? 'bg-[#10243A]/[0.05] text-[#9AA7B2]' : 'text-[#94A3AF] hover:bg-[#10243A]/[0.05]'
                  }`}
                >
                  {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            )
          })}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-[#10243A]/[0.04] p-3 text-[11px] leading-relaxed text-[#6B7B88]">
          <Info size={15} className="mt-0.5 shrink-0 text-[#B8791A]" />
          <p>
            الأسعار هنا افتراضية: تُستخدم في كل بيت لم تخصّص له سعره. لتغيير سعر بيت واحد فقط، افتح
            المشروع ثم اضغط «أسعار البيت». إخفاء النوع يزيله من شاشة العدّ لكنه يحفظ نقاط الغرف القديمة،
            والأيقونة تتغير بالضغط عليها.
          </p>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="نوع نقطة جديد"
        subtitle="مثال: نقطة شاحن سيارة، كاميرا، إنتركم"
        footer={
          <button type="button" onClick={addType} disabled={saving} className="btn-primary w-full">
            {saving ? 'جارٍ الإضافة…' : 'إضافة النوع'}
          </button>
        }
      >
        <Field
          label="اسم النوع"
          value={newType.name}
          autoFocus
          placeholder="نوع النقطة"
          onChange={(v) => setNewType({ ...newType, name: v })}
        />
        <Field
          label="سعر النقطة"
          type="number"
          inputMode="decimal"
          suffix={currency}
          value={newType.price}
          placeholder="0"
          onChange={(v) => setNewType({ ...newType, price: v })}
        />
      </Modal>
    </div>
  )
}
